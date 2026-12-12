// Imports nothing from `three/webgpu`: the root entry reaches this file.
import { useLoop, useTres } from '@tresjs/core'
import type { Group, Mesh, PlaneGeometry } from 'three'
import type { ShallowRef } from 'vue'
import { computed, onUnmounted, watch, watchEffect } from 'vue'
import { ProgressiveLightMap } from './ProgressiveLightMap'
import type { ProgressiveLightMapOptions } from './ProgressiveLightMap'
import type { AccumulativeShadowsProps, ShadowPlaneMaterial } from './props'

interface AccumulativeShadowsRefs {
  /** The plane that receives the shadows. */
  gPlane: ShallowRef<Mesh<PlaneGeometry, ShadowPlaneMaterial> | undefined>
  /** The group of the accumulative lights. */
  gLights: ShallowRef<Group>
}

export function useAccumulativeShadows(
  props: Required<AccumulativeShadowsProps>,
  { gPlane, gLights }: AccumulativeShadowsRefs,
  options: ProgressiveLightMapOptions,
) {
  const { renderer, scene, camera, invalidate, isWebGPU } = useTres()
  const progressiveLightMap = computed(() => new ProgressiveLightMap(renderer, scene.value, props.resolution, options))

  watch(progressiveLightMap, (_, previous) => previous.dispose())
  onUnmounted(() => progressiveLightMap.value.dispose())

  const materialProps = computed(() => ({
    alphaTest: props.alphaTest,
    blend: props.colorBlend,
    color: props.color,
    depthWrite: false,
    map: progressiveLightMap.value.latestMap,
    opacity: props.opacity,
    toneMapped: props.toneMapped,
    transparent: true,
  }))

  let frameCount = 0
  let frameLimitRemaining = props.limit

  function reset() {
    progressiveLightMap.value.clear()
    if (gPlane.value) {
      const material = gPlane.value.material
      material.opacity = 0
      material.alphaTest = 0
    }
    frameCount = 0
    frameLimitRemaining = props.limit
  }

  function update(frames = 1) {
    // Each material compiles only on its own renderer. Only the GLSL entry warns, through useWebGPUSupportWarning.
    if (isWebGPU.value !== options.forWebGPURenderer) { return }

    if (gPlane.value) {
      const material = gPlane.value.material
      if (props.accumulate) {
        material.opacity = Math.min(props.opacity, material.opacity + props.opacity / Math.max(2, props.blend))
        material.alphaTest = Math.min(props.alphaTest, material.alphaTest + props.alphaTest / Math.max(2, props.blend))
      }
      else {
        material.opacity = props.opacity
        material.alphaTest = props.alphaTest
      }
    }

    progressiveLightMap.value.bake(() => {
      for (let i = 0; i < frames; i++) {
        gLights.value.children.forEach((light) => {
          if ('update' in light && typeof light.update === 'function') {
            light.update()
          }
        })
        if (camera.value) {
          const blend = Math.max(2, props.accumulate ? props.blend : props.frames)
          progressiveLightMap.value.update(camera.value, blend)
        }
      }
    })
    if (gPlane.value) { gPlane.value.material.map = progressiveLightMap.value.latestMap }
  }

  watchEffect(() => {
    if (gPlane.value) { progressiveLightMap.value.configure(gPlane.value, gLights.value) }
  })

  watch(() => [props.frames, props.once, props.accumulate, props.scale, props.limit], reset)
  watchEffect(reset)

  useLoop().onBeforeRender(() => {
    if (!props.once) { frameCount = 0 }

    frameLimitRemaining--
    if (frameLimitRemaining < 0) { return }

    if (props.accumulate && props.once) {
      if (frameCount < props.frames || frameCount < props.blend) {
        invalidate()
        update()
        frameCount++
      }
    }
    else if (frameCount < props.frames) {
      invalidate()
      update(props.frames - frameCount)
      frameCount = props.frames
    }
  })

  watchEffect(() => gLights.value.traverse = () => null)

  return { materialProps, update: () => { reset(); update() } }
}
