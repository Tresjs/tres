<script setup lang="ts">
import { useLoop, useTresContext } from '@tresjs/core'
import { BackSide, BoxGeometry, CubeCamera, Mesh, MeshBasicMaterial } from 'three'
import { onBeforeUnmount, ref, shallowRef, toRaw, useSlots, watch } from 'vue'
import type { CubeTexture, Texture, WebGLCubeRenderTarget } from 'three'
import type { Ref } from 'vue'
import { useEnvironment } from '.'
import EnvironmentScene from './EnvironmentScene'
import { saveSceneEnvironment } from './saveSceneEnvironment'
import type { EnvironmentOptions } from './const'
import { createCubeRenderTarget } from '../../../utils/createCubeRenderTarget'

const props = withDefaults(defineProps<EnvironmentOptions>(), {
  background: false,
  blur: 0,
  files: () => [],
  path: '',
  preset: undefined,
  quality: '1k',
  resolution: 256,
  near: 1,
  far: 1000,
  frames: Number.POSITIVE_INFINITY,
  backgroundIntensity: 1,
  environmentIntensity: 1,
})

const texture: Ref<Texture | CubeTexture | null> = ref(null)
defineExpose({ texture })

const { extend, renderer, scene } = useTresContext()
extend({ EnvironmentScene })

let slots = null as any
const fbo = shallowRef<WebGLCubeRenderTarget | null>(null)
let cubeCamera: CubeCamera | null = null
const environmentScene = ref<EnvironmentScene | null>(null)

const restoreScene = saveSceneEnvironment(scene.value)
const useEnvironmentTexture = await useEnvironment(props, fbo)

const { onBeforeRender } = useLoop()
let count = 1

onBeforeRender(() => {
  if (cubeCamera && environmentScene.value && fbo.value) {
    if (props.frames === Number.POSITIVE_INFINITY || count < props.frames) {
      // Update cube camera
      const autoClear = renderer.instance.autoClear
      renderer.instance.autoClear = true
      // Use raw scene to avoid proxy issues
      const rawScene = toRaw(environmentScene.value).virtualScene
      cubeCamera.update(renderer.instance, rawScene)
      renderer.instance.autoClear = autoClear
      count++
    }
  }
}, -1)

// Add environment map to virtual scene when available
watch([useEnvironmentTexture, environmentScene], ([texture, scene]) => {
  if (texture && scene?.virtualScene) {
    const rawScene = toRaw(scene).virtualScene

    // Find existing environment mesh or create a new one
    let envMesh = rawScene.children.find(
      child => child instanceof Mesh && child.userData.isEnvironment,
    ) as Mesh | undefined

    if (!envMesh) {
      // Create new environment mesh if none exists
      envMesh = new Mesh(
        new BoxGeometry(1, 1, 1),
        new MeshBasicMaterial({ side: BackSide }),
      )
      envMesh.userData.isEnvironment = true
      rawScene.add(envMesh)
    }

    // Update the environment map
    rawScene.background = texture
    rawScene.backgroundBlurriness = props.blur
  }
}, { immediate: true })

const setTextureEnvAndBG = (fbo?: WebGLCubeRenderTarget) => {
  if (fbo && slots?.length) {
    // If we have lightformers, use FBO texture for both environment and background
    scene.value.environment = fbo.texture
    if (props.background) {
      scene.value.background = fbo.texture
    }
  }
  else if (useEnvironmentTexture.value) {
    // Otherwise use the original environment texture
    scene.value.environment = useEnvironmentTexture.value
    if (props.background) {
      scene.value.background = useEnvironmentTexture.value
    }
  }
}

watch(useEnvironmentTexture, () => {
  if (fbo.value) {
    setTextureEnvAndBG(fbo.value)
  }
}, { immediate: true, deep: true })

watch(() => useSlots().default, (value) => {
  if (value) {
    slots = value()
    if (Array.isArray(slots) && slots.length > 0) {
      extend({ EnvironmentScene })
      fbo.value = createCubeRenderTarget(props.resolution)
      // The first cube render makes this 0. WebGLRenderer releases the PMREM on dispose only if it starts at 0.
      fbo.value.texture.pmremVersion = -1
      cubeCamera = new CubeCamera(props.near, props.far, fbo.value)
      setTextureEnvAndBG(fbo.value)
      return
    }
  }
  fbo.value?.dispose()
  fbo.value = null
  setTextureEnvAndBG()
}, { immediate: true, deep: true })

texture.value = useEnvironmentTexture.value

// TresEnvironmentScene is not disposed here, because Tres does it when it removes the node.
onBeforeUnmount(() => {
  const ownTextures = [fbo.value?.texture, useEnvironmentTexture.value].filter(texture => !!texture)
  // Restore before dispose: WebGPURenderer re-creates a disposed texture that the scene still uses.
  restoreScene(ownTextures, !props.background)
  // TresCanvas disposes the renderer before its children, and WebGLRenderer then throws on a cube target.
  if (!scene.value.__tres.isUnmounting) { fbo.value?.dispose() }
  // WebGPURenderer releases the PMREM only on the dispose event of the texture.
  ownTextures.forEach(texture => texture.dispose())
  renderer.invalidate()
})
</script>

<template>
  <TresEnvironmentScene
    v-if="fbo"
    ref="environmentScene"
  >
    <slot></slot>
  </TresEnvironmentScene>
</template>
