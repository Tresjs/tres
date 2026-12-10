<script setup lang="ts">
import { useControls } from '@tresjs/leches'
import { defineEffect, EffectComposer } from '@tresjs/post-processing/webgpu'
import { smoothstep, uv, vec2, vec4 } from 'three/tsl'
import type { Node } from 'three/webgpu'

const Vignette = defineEffect({
  name: 'Vignette',
  stage: 'ldr',
  props: { offset: 0.5, darkness: 0.5 },
  create: (input, { uniforms }) => {
    const color = input as Node<'vec4'>
    const distance = uv().distance(vec2(0.5)).mul(uniforms.darkness.add(uniforms.offset))
    const factor = smoothstep(uniforms.offset.mul(0.799), 0.8, distance).oneMinus()
    return vec4(color.rgb.mul(factor), color.a)
  },
})

const uuid = inject<string>('uuid')

const { offset, darkness } = useControls({
  offset: { value: 0.5, min: 0, max: 1, step: 0.01 },
  darkness: { value: 1.2, min: 0, max: 2, step: 0.01 },
}, { uuid })
</script>

<template>
  <WebgpuDemoCanvas>
    <EffectComposer>
      <Vignette :offset="offset" :darkness="darkness" />
    </EffectComposer>
  </WebgpuDemoCanvas>
</template>
