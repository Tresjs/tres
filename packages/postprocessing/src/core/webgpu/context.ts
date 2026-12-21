import type { Camera } from 'three'
import type { Node, WebGPURenderer } from 'three/webgpu'
import type { RenderPipelinePasses, TslScene } from '@tresjs/core/webgpu'
import type { ComponentInternalInstance, InjectionKey } from 'vue'

export interface EffectCreateState<U> {
  /** One uniform per prop of this effect instance. A prop change writes its `.value`. */
  uniforms: U
  passes: RenderPipelinePasses
  scene: TslScene
  camera: Camera | undefined
  renderer: WebGPURenderer
}

/** `hdr` effects run on linear scene colors, before tone mapping. `ldr` effects run on display colors, after it. */
export type EffectStage = 'hdr' | 'ldr'

/**
 * An extra buffer of the scene pass, written through MRT. Read it with `passes.scenePass.getTextureNode(name)`.
 * - `normal`: view-space normals, in [-1, 1].
 * - `velocity`: the motion since the last frame, in NDC units. Multiply it by `(0.5, -0.5)` for a UV offset.
 * - `emissive`: the emissive color of the materials.
 * - `metalrough`: metalness in `x`, roughness in `y`.
 */
export type MrtBuffer = 'normal' | 'velocity' | 'emissive' | 'metalrough'

export interface ComposedEffect {
  instance: ComponentInternalInstance
  stage: EffectStage
  mrt: readonly MrtBuffer[]
  create: (input: Node, state: EffectCreateState<any>) => Node
  uniforms: Record<string, unknown>
}

export interface ComposerEffects {
  add: (effect: ComposedEffect) => void
  remove: (effect: ComposedEffect) => void
}

export const effectComposerInjectionKey: InjectionKey<ComposerEffects> = Symbol('effectComposerWebGPU')
