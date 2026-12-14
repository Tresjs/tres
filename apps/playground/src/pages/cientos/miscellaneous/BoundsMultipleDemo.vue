<script setup lang="ts">
import { TresCanvas } from '@tresjs/core'
import { Bounds, Grid, OrbitControls } from '@tresjs/cientos'
import { TresLeches, useControls } from '@tresjs/leches'
import { shallowRef } from 'vue'

const uuid = 'misc-bounds-multiple'

const leftRef = shallowRef<InstanceType<typeof Bounds>>()
const rightRef = shallowRef<InstanceType<typeof Bounds>>()

const { cancels, showRight } = useControls({
  showRight: true,
  left: { type: 'button', label: 'Look at left', onClick: () => leftRef.value?.instance.lookAt() },
  right: { type: 'button', label: 'Look at right', onClick: () => rightRef.value?.instance.lookAt() },
  cancels: 0,
}, { uuid })

const onCancel = () => { cancels.value++ }

const checks = [
  'The page loads with no "Maximum recursive updates exceeded" error in the console',
  'The buttons move the camera to the orange box (left) or the blue sphere (right)',
  'A drag during the camera animation stops it, and `cancels` goes up',
  '`showRight` removes and adds the second Bounds with no errors',
]
</script>

<template>
  <TresLeches :uuid="uuid">
    <ul class="list-disc pl-4 text-xs">
      <li v-for="check in checks" :key="check">{{ check }}</li>
    </ul>
  </TresLeches>
  <TresCanvas clear-color="#82DBC5">
    <TresPerspectiveCamera :position="[0, 4, 12]" />
    <OrbitControls make-default />
    <Bounds ref="leftRef" use-mounted clip :duration="2" @cancel="onCancel">
      <TresMesh :position="[-3, 1, 0]">
        <TresBoxGeometry />
        <TresMeshStandardMaterial color="#fbb03b" />
      </TresMesh>
    </Bounds>
    <Bounds v-if="showRight" ref="rightRef" use-mounted clip :duration="2" @cancel="onCancel">
      <TresMesh :position="[3, 1, 0]">
        <TresSphereGeometry />
        <TresMeshStandardMaterial color="#5672CD" />
      </TresMesh>
    </Bounds>
    <Grid :args="[20, 20]" :cell-size="1" :section-size="5" />
    <TresAmbientLight :intensity="1" />
    <TresDirectionalLight :position="[2, 5, 3]" :intensity="2" />
  </TresCanvas>
</template>
