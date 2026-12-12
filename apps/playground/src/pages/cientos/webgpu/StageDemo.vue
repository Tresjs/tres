<script setup lang="ts">
import { TresCanvas } from '@tresjs/core/webgpu'
import { OrbitControls, Stage } from '@tresjs/cientos/webgpu'
// WebGLRenderer cannot run node materials, so `renderer: webgl` shows the Stage with GLSL shadows.
import { Stage as GlslStage } from '@tresjs/cientos'
import { TresLeches, useControls } from '@tresjs/leches'
import { NoToneMapping } from 'three'
import { computed } from 'vue'
import BlenderCube from '@/components/BlenderCube.vue'
import { useBackendControl } from '@/composables/useBackendControl'
import { useRendererSwitch } from '@/composables/useRendererSwitch'

const uuid = 'webgpu-stage'
const onReady = useBackendControl(uuid)
const rendererFactory = useRendererSwitch(uuid)
const StageComponent = rendererFactory ? GlslStage : Stage

const {
  lighting,
  intensity,
  shadows,
  shadowOffset,
  environment,
  adjustCamera,
  cameraOffset,
  alignTop,
  model,
  enabled,
} = useControls({
  lighting: { value: 'rembrandt', options: ['rembrandt', 'portrait', 'upfront', 'soft', 'custom', 'none'] },
  intensity: { value: 0.5, min: 0, max: 5, step: 0.1 },
  shadows: { value: 'contact', options: ['contact', 'accumulative', 'none'] },
  shadowOffset: { value: 0, min: 0, max: 1, step: 0.05 },
  environment: { value: 'city', options: ['city', 'sunset', 'studio', 'night', 'forest', 'umbrellas', 'none'] },
  adjustCamera: true,
  cameraOffset: { value: 0.3, min: 0, max: 5, step: 0.1 },
  alignTop: true,
  model: true,
  enabled: true,
}, { uuid })

const lightingProp = computed(() => {
  if (lighting.value === 'none') { return null }
  return lighting.value === 'custom' ? { main: [-2, 1, 2], fill: [2, 0, -1] } : lighting.value
})

const stageProps = computed(() => ({
  lighting: lightingProp.value,
  intensity: intensity.value,
  shadows: shadows.value === 'none' ? false : { type: shadows.value, offset: shadowOffset.value },
  environment: environment.value === 'none' ? null : environment.value,
  adjustCamera: adjustCamera.value && cameraOffset.value,
  align: { top: alignTop.value },
}))

const checks = [
  'The camera frames the objects. It frames them again when the Blender cube loads',
  '`shadows: contact`: soft shadows on the ground, directly below the objects',
  '`shadows: accumulative`: soft shadows build up on the ground and point away from the main light',
  '`shadows: none`: no shadows on the ground and no shadow from one object on another',
  'A change from one `shadows` type to the other shows the new shadows, with no errors',
  '`lighting` moves the light on the objects and, with accumulative shadows, the shadow direction',
  '`environment` changes the reflections on the metal sphere',
  '`adjustCamera: false` stops the automatic framing. `cameraOffset` changes the distance',
  '`shadowOffset` moves the shadows down',
  '`enabled` removes and adds the stage with no errors',
  'The result matches `renderer: webgl`. Soft shadows are lighter under WebGPU',
  'No errors and no WebGPU warning in the console',
]
</script>

<template>
  <TresLeches :uuid="uuid">
    <ul class="list-disc pl-4 text-xs">
      <li v-for="check in checks" :key="check">{{ check }}</li>
    </ul>
  </TresLeches>
  <TresCanvas :renderer="rendererFactory" shadows clear-color="#82DBC5" :tone-mapping="NoToneMapping" @ready="onReady">
    <TresPerspectiveCamera :position="[0, 3, 8]" />
    <OrbitControls make-default />

    <component :is="StageComponent" v-if="enabled" v-bind="stageProps">
      <TresMesh cast-shadow receive-shadow :position="[1.5, 0.5, 0]">
        <TresBoxGeometry />
        <TresMeshStandardMaterial color="#fbb03b" />
      </TresMesh>
      <TresMesh cast-shadow receive-shadow :position="[-1.5, 0.75, 0]">
        <TresSphereGeometry :args="[0.75, 64, 32]" />
        <TresMeshStandardMaterial :metalness="1" :roughness="0.1" />
      </TresMesh>
      <!-- Not gated on purpose: the model loads after the stage mounts. -->
      <BlenderCube v-if="model" :position="[0, 0, -1.5]" />
    </component>
  </TresCanvas>
</template>
