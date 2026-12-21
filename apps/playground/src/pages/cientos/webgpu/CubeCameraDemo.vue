<script setup lang="ts">
import { TresCanvas } from '@tresjs/core/webgpu'
import type { TresContextWithClock } from '@tresjs/core'
import { CubeCamera, OrbitControls } from '@tresjs/cientos/webgpu'
import { TresLeches, useControls } from '@tresjs/leches'
import { CanvasTexture, EquirectangularReflectionMapping, Fog, NoToneMapping, SRGBColorSpace } from 'three'
import { computed, onUnmounted, shallowRef } from 'vue'
import { useBackendControl } from '@/composables/useBackendControl'
import { useRendererSwitch } from '@/composables/useRendererSwitch'

const uuid = 'webgpu-cube-camera'
const onReady = useBackendControl(uuid)
const rendererFactory = useRendererSwitch(uuid)

const { resolution, near, far, freeze, fog, envMap, roughness, mounted, animate } = useControls({
  resolution: { value: 256, options: [16, 64, 128, 256, 512, 1024] },
  near: { value: 0.1, min: 0.1, max: 20, step: 0.1 },
  far: { value: 1000, min: 1, max: 1000, step: 1 },
  freeze: false,
  fog: false,
  envMap: false,
  roughness: { value: 0.05, min: 0, max: 1, step: 0.05 },
  mounted: true,
  animate: true,
}, { uuid })

const whiteFog = new Fog('white', 1, 30)

function createSkyTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const context = canvas.getContext('2d')!
  context.fillStyle = 'orange'
  context.fillRect(0, 0, 256, 64)
  context.fillStyle = 'purple'
  context.fillRect(0, 64, 256, 64)
  const texture = new CanvasTexture(canvas)
  texture.mapping = EquirectangularReflectionMapping
  texture.colorSpace = SRGBColorSpace
  return texture
}
const skyTexture = createSkyTexture()
onUnmounted(() => skyTexture.dispose())

const cubeCameraProps = computed(() => ({
  resolution: resolution.value,
  near: near.value,
  far: far.value,
  frames: freeze.value ? 1 : Infinity,
  fog: fog.value ? whiteFog : undefined,
  envMap: envMap.value ? skyTexture : undefined,
}))

const boxX = shallowRef(0)
let time = 0
const onLoop = ({ delta }: TresContextWithClock) => {
  if (!animate.value) { return }
  time += delta
  boxX.value = Math.sin(time) * 8
}

const checks = [
  'The torus knot and the sphere reflect the pink box, the green box and the grid. The green box is on the left in both',
  'The reflection of the pink box follows the box, also with `roughness` at 0.4',
  'The small sphere at the front has its own CubeCamera: its reflections are different from those in the big sphere',
  '`resolution` makes the reflections sharper or blockier. They never turn black',
  '`far` at 3 or `near` at 20 removes the two boxes from the reflections',
  '`freeze` sets `frames: 1`: the reflections stop. A change of `resolution`, `near`, `far`, `fog` or `envMap` renders them one more time',
  '`fog` fades only the reflections to white. `envMap` puts an orange and purple sky only in the reflections',
  '`mounted` off and on again brings the reflections back',
  'The result matches `renderer: webgl` (same reflections, not mirrored left/right), on WebGPU and on the WebGL2 fallback',
  'No errors in the console',
]
</script>

<template>
  <TresLeches :uuid="uuid">
    <ul class="list-disc pl-4 text-xs">
      <li v-for="check in checks" :key="check">{{ check }}</li>
    </ul>
  </TresLeches>
  <TresCanvas
    :renderer="rendererFactory"
    clear-color="#222"
    :tone-mapping="NoToneMapping"
    @ready="onReady"
    @loop="onLoop"
  >
    <TresPerspectiveCamera :position="[0, 8, 24]" :look-at="[0, 4, 0]" />
    <OrbitControls />

    <template v-if="mounted">
      <CubeCamera :position-y="4" v-bind="cubeCameraProps">
        <TresMesh :position-x="-5" :scale="2">
          <TresTorusKnotGeometry />
          <TresMeshPhysicalMaterial :roughness="roughness" :metalness="1" />
        </TresMesh>
        <TresMesh :position-x="5" :scale="3">
          <TresSphereGeometry :args="[1, 64, 32]" />
          <TresMeshPhysicalMaterial :roughness="roughness" :metalness="1" />
        </TresMesh>
      </CubeCamera>

      <CubeCamera :position="[0, 1.5, 3]" v-bind="cubeCameraProps">
        <TresMesh :scale="1.5">
          <TresSphereGeometry :args="[1, 64, 32]" />
          <TresMeshPhysicalMaterial :roughness="roughness" :metalness="1" />
        </TresMesh>
      </CubeCamera>
    </template>

    <TresMesh :position="[boxX, 2.5, 8]">
      <TresBoxGeometry :args="[2, 2, 2]" />
      <TresMeshStandardMaterial color="hotpink" />
    </TresMesh>
    <TresMesh :position="[-9, 2.5, 4]">
      <TresBoxGeometry :args="[3, 3, 3]" />
      <TresMeshStandardMaterial color="limegreen" />
    </TresMesh>

    <TresAmbientLight :intensity="3.14" />
    <TresPointLight :intensity="500" :position="[20, 20, 0]" />
    <TresGridHelper :args="[40, 20]" />
  </TresCanvas>
</template>
