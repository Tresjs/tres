<script setup lang="ts">
import { useLoop, useTres } from '@tresjs/core'
import type { Group, Material, Texture } from 'three'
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

let assignedTexture: Texture | undefined
const assignedMaterials = new Set<MaterialWithEnvMap>()
const forgetMaterial = ({ target }: { target: Material }) => { assignedMaterials.delete(target as MaterialWithEnvMap) }

const setEnvMap = (material: MaterialWithEnvMap, texture: Texture | null) => {
  material.envMap = texture
  material.needsUpdate = true
}

// A material can leave the group or outlive this component, so the group does not contain all of them.
const clearAssignedTexture = () => assignedMaterials.forEach((material) => {
  if (material.envMap === assignedTexture) { setEnvMap(material, null) }
  material.removeEventListener('dispose', forgetMaterial)
  assignedMaterials.delete(material)
})

const assignTexture = (texture: Texture) => {
  if (texture !== assignedTexture) { clearAssignedTexture() }
  assignedTexture = texture

  groupRef.value?.traverse((obj) => {
    if ('material' in obj && typeof obj.material === 'object' && obj.material && 'envMap' in obj.material) {
      const material = obj.material as MaterialWithEnvMap
      if (material.envMap === texture) { return }
      if (isWebGPU.value) { keyProgramByEnvMap(material) }
      setEnvMap(material, texture)
      assignedMaterials.add(material)
      material.addEventListener('dispose', forgetMaterial)
    }
  })
}

onBeforeUnmount(clearAssignedTexture)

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
