<script setup lang="ts">
import { logWarning, useTres } from '@tresjs/core'
import type { LightShadow } from 'three'
import { VSMShadowMap } from 'three'
import { onMounted, onUnmounted, watch } from 'vue'
import { pcssFor } from '../../../utils/pcssShadowFilter'
import { shadowCastingLights } from '../../../utils/shadowCastingLights'
import type { SoftShadowsProps } from './props'
import { softShadowsDefaults } from './props'

const props = withDefaults(defineProps<SoftShadowsProps>(), softShadowsDefaults)

type FilteredShadow = LightShadow & { filterNode?: unknown }

const { renderer, scene, invalidate } = useTres()
const { uniforms, filter } = pcssFor(renderer)

watch(props, () => {
  uniforms.size.value = props.size
  uniforms.samples.value = props.samples
  uniforms.focus.value = props.focus
  invalidate()
}, { immediate: true })

// Mounted hooks run after the whole patch, so sibling lights are in the scene by then.
onMounted(() => {
  renderer.shadowMap.enabled = true
  uniforms.mounted.value = 1
  invalidate()

  // Under VSM the filter gets the blurred moments texture, not depth.
  if (renderer.shadowMap.type === VSMShadowMap) {
    logWarning('<SoftShadows> does not work with VSMShadowMap. The lights keep their VSM shadows.')
    return
  }

  const lateLights: string[] = []
  for (const light of shadowCastingLights(scene.value)) {
    // The GLSL version replaces only the 2D shadow lookup, so point lights keep their filter.
    if ('isPointLight' in light) { continue }
    const shadow = light.shadow as FilteredShadow
    if (shadow.filterNode === filter) { continue }
    // WebGPURenderer builds the shadow filter of a light once, at its first shadow render.
    if (shadow.map) {
      lateLights.push(light.name || light.type)
      continue
    }
    shadow.filterNode = filter
  }

  if (lateLights.length) {
    logWarning(`<SoftShadows> mounted after these lights rendered their shadows, so they keep hard shadows: ${lateLights.join(', ')}. Under WebGPURenderer, mount <SoftShadows> in the same render as the lights.`)
  }
})

onUnmounted(() => {
  uniforms.mounted.value = 0
  invalidate()
})
</script>

<template>
  <TresGroup />
</template>
