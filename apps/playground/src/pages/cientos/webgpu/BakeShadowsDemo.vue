<script setup lang="ts">
import { TresCanvas } from '@tresjs/core/webgpu'
import { BakeShadows, OrbitControls } from '@tresjs/cientos/webgpu'
import { TresLeches, useControls } from '@tresjs/leches'
import { NoToneMapping } from 'three'
import { shallowRef } from 'vue'
import { useBackendControl } from '@/composables/useBackendControl'
import { useRendererSwitch } from '@/composables/useRendererSwitch'

const uuid = 'webgpu-bake-shadows'
const onReady = useBackendControl(uuid)
const rendererFactory = useRendererSwitch(uuid)

const { bake } = useControls({ bake: true }, { uuid })

const cubeRef = shallowRef()

function onLoop({ elapsed }: { elapsed: number }) {
  if (cubeRef.value) {
    cubeRef.value.rotation.y = elapsed * 0.5
    cubeRef.value.rotation.x = elapsed * 0.5
  }
}

const checks = [
  'The cube turns, and its shadow on the ground does not move',
  '`bake: false` makes the shadow follow the cube again. `bake: true` freezes it at the current pose',
  'The same result with `renderer: webgl` and with the WebGL2 fallback',
  'No errors and no <BakeShadows> WebGPU warning in the console',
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
    shadows
    clear-color="#82DBC5"
    :tone-mapping="NoToneMapping"
    @ready="onReady"
    @loop="onLoop"
  >
    <TresPerspectiveCamera :position="[0, 2, 5]" :look-at="[0, -1, 0]" />
    <OrbitControls />
    <BakeShadows v-if="bake" />
    <TresMesh ref="cubeRef" cast-shadow>
      <TresBoxGeometry />
      <TresMeshStandardMaterial color="#00FF00" />
    </TresMesh>
    <TresMesh receive-shadow :position="[0, -2, 0]" :rotation-x="-Math.PI / 2">
      <TresPlaneGeometry :args="[5, 5]" />
      <TresMeshStandardMaterial color="#F7F7F7" />
    </TresMesh>
    <TresAmbientLight :intensity="0.5" />
    <TresDirectionalLight cast-shadow :position="[0, 10, 0]" :intensity="2" />
  </TresCanvas>
</template>
