import { useTres } from '@tresjs/core'
import type { TresRenderer } from '@tresjs/core'
import type { MaybeRefOrGetter } from 'vue'
import { computed, toValue, watch } from 'vue'
import type { Fog, FogExp2, Scene, Texture, WebGLCubeRenderTarget } from 'three'
import { CubeCamera as ThreeCubeCamera } from 'three'
import { tryOnScopeDispose } from '@vueuse/core'
import { createCubeRenderTarget } from '../../../utils/createCubeRenderTarget'

export interface CubeCameraOptions {
  /** Resolution of the FBO, 255 */
  resolution?: MaybeRefOrGetter<number>
  /** Camera near, 0.1 */
  near?: MaybeRefOrGetter<number>
  /** Camera far, 1000 */
  far?: MaybeRefOrGetter<number>
  /** Custom environment map that is temporarily set as the scene's background */
  envMap?: MaybeRefOrGetter<Texture>
  /** Custom fog that is temporarily set as the scene's fog */
  fog?: MaybeRefOrGetter<Fog | FogExp2>
  /** Renderer */
  renderer?: MaybeRefOrGetter<TresRenderer>
  /** Scene */
  scene?: MaybeRefOrGetter<Scene>
}

export function useCubeCamera(props: CubeCameraOptions) {
  const context = useTres()

  const fbo = computed(() => createCubeRenderTarget(toValue(props.resolution) ?? 255))

  const disposeTarget = (target: WebGLCubeRenderTarget) => {
    target.dispose()
    // WebGPURenderer releases the PMREM only on the dispose event of the texture.
    target.texture.dispose()
  }

  const replacedTargets: WebGLCubeRenderTarget[] = []
  // Without `sync`, an unmount in the same tick stops this watcher before it records the target.
  watch(fbo, (_, previous) => { replacedTargets.push(previous) }, { flush: 'sync' })

  // Call it only after the meshes have the new texture. Another CubeCamera can render them before that,
  // and WebGPURenderer re-creates a disposed texture that a material still uses.
  const disposeReplacedTargets = () => replacedTargets.splice(0).forEach(disposeTarget)

  tryOnScopeDispose(() => {
    disposeReplacedTargets()
    disposeTarget(fbo.value)
  })

  const camera = computed(() => new ThreeCubeCamera(toValue(props.near) ?? 0.1, toValue(props.far) ?? 1000, fbo.value))

  const update = () => {
    const scene = toValue(props.scene) ?? context.scene.value
    const originalFog = scene.fog
    const originalBackground = scene.background
    scene.background = toValue(props.envMap) || originalBackground
    scene.fog = toValue(props.fog) || originalFog
    camera.value.update(toValue(props.renderer) ?? context.renderer, scene)
    scene.fog = originalFog
    scene.background = originalBackground
  }

  return {
    fbo,
    camera,
    update,
    disposeReplacedTargets,
  }
}
