import { emissive, float, metalness, mrt, normalView, output, renderOutput, roughness, vec2, velocity } from 'three/tsl'
import { RGFormat } from 'three/webgpu'
import type { MRTNode, Node, PassNode } from 'three/webgpu'
import type { ComponentInternalInstance, VNode } from 'vue'
import { isVNode } from 'vue'
import type { ComposedEffect, EffectCreateState, MrtBuffer } from './context'

export function orderEffectsBySlot(root: VNode | null | undefined, effects: Iterable<ComposedEffect>): ComposedEffect[] {
  const byInstance = new Map<ComponentInternalInstance, ComposedEffect>()
  for (const effect of effects) { byInstance.set(effect.instance, effect) }

  const ordered: ComposedEffect[] = []
  const visit = (vnode: VNode | null | undefined) => {
    if (!vnode) { return }
    if (vnode.component) {
      const effect = byInstance.get(vnode.component)
      if (effect) { ordered.push(effect) }
      visit(vnode.component.subTree)
      return
    }
    if (vnode.suspense) {
      visit(vnode.suspense.activeBranch)
      return
    }
    if (Array.isArray(vnode.children)) {
      for (const child of vnode.children) {
        if (isVNode(child)) { visit(child) }
      }
    }
  }
  visit(root)
  return ordered
}

export const isSameOrder = (a: readonly ComposedEffect[], b: readonly ComposedEffect[]) =>
  a.length === b.length && a.every((effect, index) => effect === b[index])

export const hasLdrBeforeHdr = (effects: readonly ComposedEffect[]) => {
  const firstLdr = effects.findIndex(effect => effect.stage === 'ldr')
  return firstLdr !== -1 && effects.slice(firstLdr).some(effect => effect.stage === 'hdr')
}

const mrtNodes: Record<MrtBuffer, Node> = {
  normal: normalView,
  velocity,
  emissive,
  metalrough: vec2(metalness, roughness),
}

export const isMrtBuffer = (name: string): name is MrtBuffer => Object.hasOwn(mrtNodes, name)

// A fixed order, so the slot order of the effects never changes the MRT layout.
export function collectMrtBuffers(effects: readonly ComposedEffect[]): MrtBuffer[] {
  const needed = new Set(effects.flatMap(effect => effect.mrt))
  return (Object.keys(mrtNodes) as MrtBuffer[]).filter(name => needed.has(name))
}

export function createSceneMrt(buffers: readonly MrtBuffer[]): MRTNode | null {
  if (buffers.length === 0) { return null }
  return mrt({ output, ...Object.fromEntries(buffers.map(name => [name, mrtNodes[name]])) })
}

// RG targets keep `output` plus all four buffers inside the 32 bytes per sample that WebGPU gives by default.
const twoChannelBuffers: ReadonlySet<MrtBuffer> = new Set(['velocity', 'metalrough'])

export function applySceneMrt(scenePass: PassNode, buffers: readonly MrtBuffer[]) {
  scenePass.setMRT(createSceneMrt(buffers))
  for (const name of buffers) {
    if (twoChannelBuffers.has(name)) { scenePass.getTexture(name).format = RGFormat }
  }
}

export interface BuiltOutput {
  output: Node
  outputColorTransform: boolean
}

export function buildOutput(input: Node, effects: readonly ComposedEffect[], state: Omit<EffectCreateState<unknown>, 'uniforms'>): BuiltOutput {
  const chain = (node: Node, stageEffects: readonly ComposedEffect[]) =>
    stageEffects.reduce((current, effect) => effect.create(current, { ...state, uniforms: effect.uniforms }), node)

  const hdr = chain(input, effects.filter(effect => effect.stage === 'hdr'))
  const ldrEffects = effects.filter(effect => effect.stage === 'ldr')
  if (ldrEffects.length === 0) {
    return { output: hdr, outputColorTransform: true }
  }
  // No arguments: with `outputColorTransform` off, three reads the renderer's tone mapping and color space from the pipeline context.
  return { output: chain(renderOutput(hdr), ldrEffects), outputColorTransform: false }
}

// three gives each node an increasing `id`, so nodes with a higher id than this one did not exist before the call.
export const nextNodeId = () => float(0).id + 1

// No visited set in `Node.traverse`: a node used twice (`input.add(blur(input))`) would be walked twice.
function collectNodes(root: Node | undefined, into = new Set<Node>()) {
  if (!root || into.has(root)) { return into }
  into.add(root)
  for (const child of root.getChildren()) { collectNodes(child as Node, into) }
  return into
}

// Only nodes a build created are owned, so a module-scope node or the scene pass is never disposed.
export function collectOwnedNodes(output: Node, firstId: number, previous: ReadonlySet<Node>, keep: Iterable<Node | undefined>) {
  const owned = new Set<Node>()
  for (const node of collectNodes(output)) {
    if (node.id >= firstId || previous.has(node)) { owned.add(node) }
  }
  for (const node of keep) {
    if (node) { owned.delete(node) }
  }
  return owned
}

// Frees the render targets of replaced nodes (`BloomNode`, blurs).
export function disposeUnused(previous: ReadonlySet<Node>, next: ReadonlySet<Node>) {
  for (const node of previous) {
    if (!next.has(node)) { node.dispose() }
  }
}
