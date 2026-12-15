<script setup lang="ts">
import { logWarning, useTres } from '@tresjs/core'
import type { LightShadow } from 'three'
import { onMounted, onUnmounted, watch } from 'vue'
import { shadowCastingLights } from '../../../utils/shadowCastingLights'
import { PCSSShadowFilter, pcssUniforms } from './PCSSShadowFilter'
import type { SoftShadowsProps } from './props'
import { softShadowsDefaults } from './props'

const props = withDefaults(defineProps<SoftShadowsProps>(), softShadowsDefaults)

type FilteredShadow = LightShadow & { filterNode?: unknown }

const { renderer, scene } = useTres()

watch(props, () => {
  pcssUniforms.size.value = props.size
  pcssUniforms.samples.value = props.samples
  pcssUniforms.focus.value = props.focus
}, { immediate: true })

// Mounted hooks run after the whole patch, so sibling lights are in the scene by then.
onMounted(() => {
  renderer.shadowMap.enabled = true
  pcssUniforms.mounted.value = 1

  const lateLights: string[] = []
  for (const light of shadowCastingLights(scene.value)) {
    // The GLSL version replaces only the 2D shadow lookup, so point lights keep their filter.
    if ('isPointLight' in light) { continue }
    const shadow = light.shadow as FilteredShadow
    if (shadow.filterNode === PCSSShadowFilter) { continue }
    // WebGPURenderer builds the shadow filter of a light once, at its first shadow render.
    if (shadow.map) {
      lateLights.push(light.name || light.type)
      continue
    }
    shadow.filterNode = PCSSShadowFilter
  }

  if (lateLights.length) {
    logWarning(`<SoftShadows> mounted after these lights rendered their shadows, so they keep hard shadows: ${lateLights.join(', ')}. Under WebGPURenderer, mount <SoftShadows> in the same render as the lights.`)
  }
})

onUnmounted(() => {
  pcssUniforms.mounted.value = 0
})
</script>

<template>
  <TresGroup />
</template>
