<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import AccumulativeShadows from '../../light-shadow/AccumulativeShadows/index.vue'
import ContactShadows from '../../light-shadow/ContactShadows/index.vue'
import { useWebGPUSupportWarning } from '../../../utils/useWebGPUSupportWarning'
import type { StageProps } from './props'
import { stageDefaults } from './props'
import StageShell from './StageShell.vue'

const props = withDefaults(defineProps<StageProps>(), stageDefaults)

// Only the shadows are GLSL, so `shadows: false` stays silent. The setup-time read is enough:
// if shadows are turned on later, the child component logs its own warning.
if (props.shadows) {
  useWebGPUSupportWarning(
    'Stage',
    'uses the GLSL versions of ContactShadows and AccumulativeShadows, which WebGPURenderer cannot compile. Import Stage from @tresjs/cientos/webgpu instead',
  )
}

const shellRef = shallowRef<InstanceType<typeof StageShell>>()

defineExpose({ instance: computed(() => shellRef.value?.instance), update: () => {} })
</script>

<template>
  <StageShell
    ref="shellRef"
    v-bind="props"
    :contact-shadows="ContactShadows"
    :accumulative-shadows="AccumulativeShadows"
  >
    <slot></slot>
  </StageShell>
</template>
