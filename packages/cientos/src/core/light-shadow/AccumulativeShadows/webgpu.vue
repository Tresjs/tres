<script setup lang="ts">
import { extend } from '@tresjs/core'
import type { Mesh, PlaneGeometry } from 'three'
import { Group, RenderTarget } from 'three'
import { shallowRef } from 'vue'
import RandomizedLights from '../RandomizedLights/component.vue'
import { nodeMaterials, SoftShadowNodeMaterial } from './AccumulativeShadowsNodeMaterial'
import type { AccumulativeShadowsProps, ShadowPlaneMaterial } from './props'
import { accumulativeShadowsDefaults } from './props'
import { useAccumulativeShadows } from './useAccumulativeShadows'

const props = withDefaults(defineProps<AccumulativeShadowsProps>(), accumulativeShadowsDefaults)

extend({ SoftShadowNodeMaterial })

const gOuter = shallowRef<Group>()
const gPlane = shallowRef<Mesh<PlaneGeometry, ShadowPlaneMaterial>>()
const gLights = shallowRef(new Group())
const { materialProps, update } = useAccumulativeShadows(props, { gPlane, gLights }, {
  ...nodeMaterials,
  createTarget: (size, options) => new RenderTarget(size, size, options),
  forWebGPURenderer: true,
})

defineExpose({ instance: gOuter, update })
</script>

<template>
  <TresGroup ref="gOuter">
    <TresGroup ref="gLights">
      <slot>
        <RandomizedLights
          :ambient="0.25"
          :bias="0.001"
          :count="8"
          :intensity="Math.PI"
          :map-size="1024"
          :position="[5, 5, -10]"
          :radius="2"
        />
      </slot>
    </TresGroup>

    <TresMesh ref="gPlane" :receive-shadow="true" :scale="scale" :rotation="[-Math.PI / 2, 0, 0]">
      <TresPlaneGeometry />
      <!-- WebGPURenderer tone-maps the whole frame, so it ignores `toneMapped`. -->
      <TresSoftShadowNodeMaterial v-bind="materialProps" />
    </TresMesh>
  </TresGroup>
</template>
