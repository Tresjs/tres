<script setup lang="ts">
import { TresCanvas } from '@tresjs/core/webgpu'
import { AccumulativeShadows, Box, Environment, Icosahedron, OrbitControls, RandomizedLights, Sphere } from '@tresjs/cientos/webgpu'
// WebGLRenderer cannot run node materials, so `renderer: webgl` shows the GLSL AccumulativeShadows.
import { AccumulativeShadows as GlslAccumulativeShadows } from '@tresjs/cientos'
import { TresLeches, useControls } from '@tresjs/leches'
import { NoToneMapping } from 'three'
import { shallowRef, watch } from 'vue'
import BlenderCube from '@/components/BlenderCube.vue'
import { useBackendControl } from '@/composables/useBackendControl'
import { useRendererSwitch } from '@/composables/useRendererSwitch'

const uuid = 'webgpu-accumulative-shadows'
const onReady = useBackendControl(uuid)
const rendererFactory = useRendererSwitch(uuid)
const ShadowsComponent = rendererFactory ? GlslAccumulativeShadows : AccumulativeShadows

const shadowsRef = shallowRef<InstanceType<typeof AccumulativeShadows>>()

const {
  frames,
  once,
  accumulate,
  limit,
  blend,
  alphaTest,
  color,
  colorBlend,
  opacity,
  resolution,
  scale,
  customLights,
  environment,
  enabled,
} = useControls({
  frames: { value: 100, min: 2, max: 200, step: 1 },
  once: true,
  accumulate: true,
  limit: { value: 1000, min: 0, max: 1000, step: 10 },
  blend: { value: 100, min: 2, max: 200, step: 1 },
  alphaTest: { value: 0.75, min: 0.01, max: 4, step: 0.01 },
  color: { type: 'color', value: '#ffa500' },
  colorBlend: { value: 2, min: 0, max: 5, step: 0.1 },
  opacity: { value: 1, min: 0, max: 2, step: 0.1 },
  resolution: { value: 1024, min: 16, max: 2048, step: 16 },
  scale: { value: 12, min: 1, max: 24, step: 1 },
  customLights: false,
  environment: true,
  enabled: true,
  update: { type: 'button', label: 'Call update()', onClick: () => shadowsRef.value?.update() },
}, { uuid })

// AccumulativeShadows does not see a slot change, so it needs a new bake.
watch(customLights, () => shadowsRef.value?.update(), { flush: 'post' })

const checks = [
  'Soft orange shadows build up under the box, the icosahedron, the sphere and the Blender cube',
  'The Blender cube loads during the bake. It leaves no hard black shape on the ground',
  'The shadows stay when the environment loads. The box and the sphere keep their light during the bake',
  '`accumulate: false` and `once: false` show the shadows at once, with soft edges and not with one hard edge per light',
  '`limit` stops the bake after that number of frames. `0` shows no shadows',
  '`resolution` bakes the shadows again, sharper or blockier, with no errors',
  '`customLights` puts RandomizedLights in the slot. The shadows point to the other side',
  '`Call update()` bakes the shadows again',
  'The result matches `renderer: webgl` (the GLSL AccumulativeShadows). Soft edges are a little different under WebGPU, which blends in linear color space',
  'No errors and no <AccumulativeShadows> WebGPU warning in the console',
]
</script>

<template>
  <TresLeches :uuid="uuid">
    <ul class="list-disc pl-4 text-xs">
      <li v-for="check in checks" :key="check">{{ check }}</li>
    </ul>
  </TresLeches>
  <TresCanvas :renderer="rendererFactory" shadows clear-color="orange" :tone-mapping="NoToneMapping" @ready="onReady">
    <TresPerspectiveCamera :args="[50]" :position="[0, 0.6, 2]" :look-at="[0, 0.5, 0]" />
    <OrbitControls />
    <TresDirectionalLight :position="[5, 10, -10]" :intensity="3.14" cast-shadow />

    <Box :args="[0.4, 0.4, 0.4]" cast-shadow receive-shadow :position="[-0.5, 0.2, -0.3]">
      <TresMeshStandardMaterial color="orange" />
    </Box>
    <Icosahedron :args="[0.3]" cast-shadow :position="[0, 0.3, 0.4]">
      <TresMeshNormalMaterial />
    </Icosahedron>
    <Sphere :scale="0.2" :position="[0.5, 0.4, -0.3]" cast-shadow>
      <TresMeshStandardMaterial color="lightblue" />
    </Sphere>
    <!-- Not gated on purpose: the model loads during the bake. -->
    <BlenderCube :position="[0, 2, 0]" />

    <component
      :is="ShadowsComponent"
      v-if="enabled"
      ref="shadowsRef"
      :frames="frames"
      :once="once"
      :accumulate="accumulate"
      :limit="limit"
      :blend="blend"
      :alpha-test="alphaTest"
      :color="color"
      :color-blend="colorBlend"
      :opacity="opacity"
      :resolution="resolution"
      :scale="scale"
    >
      <template v-if="customLights" #default>
        <RandomizedLights :position="[-5, 5, -5]" :radius="4" :ambient="0.5" :count="4" :bias="0.001" :map-size="1024" />
      </template>
    </component>
    <Suspense v-if="environment">
      <Environment preset="city" />
    </Suspense>
  </TresCanvas>
</template>
