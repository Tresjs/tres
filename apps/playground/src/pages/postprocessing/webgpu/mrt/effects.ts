import { defineEffect } from '@tresjs/post-processing/webgpu'
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js'
import { mix, vec4 } from 'three/tsl'

export const NormalView = defineEffect({
  name: 'NormalView',
  mrt: ['normal'],
  props: { amount: 0.5 },
  create: (input, { passes, uniforms }) => {
    const normal = passes.scenePass.getTextureNode('normal')
    return vec4(mix(input.rgb, normal.rgb.mul(0.5).add(0.5), uniforms.amount), input.a)
  },
})

// Reads the same buffer as NormalView, so the scene pass still has one normal target.
export const FacingTint = defineEffect({
  name: 'FacingTint',
  mrt: ['normal'],
  props: { color: '#3366ff' },
  create: (input, { passes, uniforms }) => {
    const facing = passes.scenePass.getTextureNode('normal').z.clamp(0, 1)
    return vec4(mix(input.rgb, uniforms.color, facing.oneMinus().mul(0.6)), input.a)
  },
})

export const EmissiveGlow = defineEffect({
  name: 'EmissiveGlow',
  mrt: ['emissive'],
  props: { strength: 1.5 },
  create: (input, { passes, uniforms }) => {
    const glow = bloom(passes.scenePass.getTextureNode('emissive'))
    glow.strength = uniforms.strength
    return vec4(input.rgb.add(glow.rgb), input.a)
  },
})
