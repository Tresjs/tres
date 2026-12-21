<script setup lang="ts">
import { TresCanvas } from '@tresjs/core/webgpu'
import { OrbitControls } from '@tresjs/cientos/webgpu'
import { TresLeches, useControls } from '@tresjs/leches'
import { EffectComposer } from '@tresjs/post-processing/webgpu'
import { useBackendControl } from '@/composables/useBackendControl'
import { EmissiveGlow, FacingTint, NormalView } from './effects'

const uuid = 'postprocessing-webgpu-mrt'
const onReady = useBackendControl(uuid)

const { normalView, facingTint, emissiveGlow, amount, strength } = useControls({
  normalView: true,
  facingTint: true,
  emissiveGlow: true,
  amount: { value: 0.5, min: 0, max: 1, step: 0.01, label: 'normal amount' },
  strength: { value: 1.5, min: 0, max: 4, step: 0.01, label: 'glow strength' },
}, { uuid })
</script>

<template>
  <TresLeches :uuid="uuid" />
  <TresCanvas clear-color="#0b0b12" @ready="onReady">
    <TresPerspectiveCamera :position="[0, 2, 7]" :look-at="[0, 0, 0]" />
    <OrbitControls />
    <TresAmbientLight :intensity="0.4" />
    <TresDirectionalLight :position="[3, 4, 5]" :intensity="2" />

    <TresMesh :position-x="-2.2">
      <TresTorusKnotGeometry :args="[0.6, 0.2, 128, 16]" />
      <TresMeshStandardNodeMaterial color="#cccccc" />
    </TresMesh>
    <TresMesh>
      <TresSphereGeometry :args="[0.9, 64, 32]" />
      <TresMeshStandardNodeMaterial color="#222233" emissive="#ff3366" :emissive-intensity="2" />
    </TresMesh>
    <TresMesh :position-x="2.2">
      <TresBoxGeometry :args="[1.3, 1.3, 1.3]" />
      <TresMeshStandardNodeMaterial color="#88aa88" />
    </TresMesh>

    <EffectComposer>
      <NormalView v-if="normalView" :amount="amount" />
      <FacingTint v-if="facingTint" />
      <EmissiveGlow v-if="emissiveGlow" :strength="strength" />
    </EffectComposer>
  </TresCanvas>
</template>
