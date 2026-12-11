<script setup lang="ts">
import { extend } from '@tresjs/core'
import type { Mesh, PlaneGeometry } from 'three'
import { Group, WebGLRenderTarget } from 'three'
import { shallowRef } from 'vue'
import { useWebGPUSupportWarning } from '../../../utils/useWebGPUSupportWarning'
import RandomizedLights from '../RandomizedLights/component.vue'
import { glslMaterials, SoftShadowMaterial } from './AccumulativeShadowsMaterial'
import type { AccumulativeShadowsProps, ShadowPlaneMaterial } from './props'
import { accumulativeShadowsDefaults } from './props'
import { useAccumulativeShadows } from './useAccumulativeShadows'

const props = withDefaults(defineProps<AccumulativeShadowsProps>(), accumulativeShadowsDefaults)

useWebGPUSupportWarning(
  'AccumulativeShadows',
  'renders to a texture with GLSL materials, which WebGPURenderer cannot compile. Import AccumulativeShadows from @tresjs/cientos/webgpu instead',
)

extend({ SoftShadowMaterial })

const gOuter = shallowRef<Group>()
const gPlane = shallowRef<Mesh<PlaneGeometry, ShadowPlaneMaterial>>()
const gLights = shallowRef(new Group())
const { materialProps, update } = useAccumulativeShadows(props, { gPlane, gLights }, {
  ...glslMaterials,
  createTarget: (size, options) => new WebGLRenderTarget(size, size, options),
  forWebGPURenderer: false,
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
      <TresSoftShadowMaterial v-bind="materialProps" />
    </TresMesh>
  </TresGroup>
</template>
