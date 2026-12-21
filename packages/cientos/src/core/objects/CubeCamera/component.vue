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

const forEachMaterial = (callback: (material: MaterialWithEnvMap) => void) => {
  groupRef.value?.traverse((obj) => {
    if ('material' in obj && typeof obj.material === 'object' && obj.material && 'envMap' in obj.material) {
      callback(obj.material as MaterialWithEnvMap)
    }
  })
}

let assignedTexture: Texture | undefined
const trackedMaterials = new WeakSet<Material>()
// Weak references, so that a removed material does not stay in memory until this component unmounts.
const materialRefs = new Set<WeakRef<MaterialWithEnvMap>>()
const freedMaterials = new FinalizationRegistry<WeakRef<MaterialWithEnvMap>>(ref => materialRefs.delete(ref))

const trackMaterial = (material: MaterialWithEnvMap) => {
  if (trackedMaterials.has(material)) { return }
  trackedMaterials.add(material)
  const materialRef = new WeakRef(material)
  materialRefs.add(materialRef)
  freedMaterials.register(material, materialRef)
}

const setEnvMap = (material: MaterialWithEnvMap, texture: Texture | null) => {
  material.envMap = texture
  material.needsUpdate = true
}

// A tracked material can be outside the group, and with a finite `frames` the group can have an untracked one.
const clearAssignedTexture = () => {
  forEachMaterial(trackMaterial)
  materialRefs.forEach((ref) => {
    const material = ref.deref()
    if (material && assignedTexture && material.envMap === assignedTexture) { setEnvMap(material, null) }
  })
}

const assignTexture = (texture: Texture) => {
  if (texture !== assignedTexture) { clearAssignedTexture() }
  assignedTexture = texture

  forEachMaterial((material) => {
    trackMaterial(material)
    if (isWebGPU.value) { keyProgramByEnvMap(material) }
    if (material.envMap !== texture) { setEnvMap(material, texture) }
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
