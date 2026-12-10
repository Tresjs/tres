<script setup lang="ts">
import { useLoop, useTres } from '@tresjs/core'
import type { Group, Texture } from 'three'
import type { CubeCameraOptions } from './useCubeCamera'
import { useCubeCamera } from './useCubeCamera'
import { keyProgramByEnvMap } from './keyProgramByEnvMap'
import type { MaterialWithEnvMap } from './keyProgramByEnvMap'
import type { MaybeRefOrGetter } from 'vue'
import { onBeforeUnmount, shallowRef, toValue, watch } from 'vue'

type Props = {
  /** Number of frames to render, Infinity */
  frames?: MaybeRefOrGetter<number>
} & CubeCameraOptions

const props = withDefaults(defineProps<Props>(), {
  frames: Infinity,
})

const groupRef = shallowRef<Group>()
const { isWebGPU } = useTres()

const { fbo, camera, update, disposeReplacedTargets } = useCubeCamera(props)

const forEachMaterial = (callback: (material: MaterialWithEnvMap) => void) => {
  groupRef.value?.traverse((obj) => {
    if ('material' in obj && typeof obj.material === 'object' && obj.material && 'envMap' in obj.material) {
      callback(obj.material as MaterialWithEnvMap)
    }
  })
}

let assignedTexture: Texture | undefined

const assignTexture = (texture: Texture) => {
  forEachMaterial((material) => {
    if (material.envMap === texture) { return }
    if (isWebGPU.value) { keyProgramByEnvMap(material) }
    material.envMap = texture
    material.needsUpdate = true
  })
  assignedTexture = texture
}

// A material can outlive this component, and its texture is disposed with it.
onBeforeUnmount(() => forEachMaterial((material) => {
  if (!assignedTexture || material.envMap !== assignedTexture) { return }
  material.envMap = null
  material.needsUpdate = true
}))

let count = 0

// A finite `frames` starts again when the reflection changes.
watch([camera, () => toValue(props.envMap), () => toValue(props.fog)], () => { count = 0 })

useLoop().onBeforeRender(() => {
  if (groupRef.value && (props.frames === Infinity || (count < toValue(props.frames)))) {
    groupRef.value.visible = false
    update()
    groupRef.value.visible = true

    assignTexture(fbo.value.texture)
    disposeReplacedTargets()
    count++
  }
})

defineExpose({ instance: groupRef, fbo, camera, update })
</script>

<template>
  <TresGroup ref="groupRef">
    <primitive :object="camera" />
    <slot></slot>
  </TresGroup>
</template>
