<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import AccumulativeShadows from '../../light-shadow/AccumulativeShadows/webgpu.vue'
import ContactShadows from '../../light-shadow/ContactShadows/webgpu.vue'
import type { StageProps } from './props'
import { stageDefaults } from './props'
import StageShell from './StageShell.vue'

const props = withDefaults(defineProps<StageProps>(), stageDefaults)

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
