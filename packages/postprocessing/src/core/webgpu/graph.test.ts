import { PerspectiveCamera, RGFormat, Scene } from 'three/webgpu'
import { pass } from 'three/tsl'
import { describe, expect, it } from 'vitest'
import type { ComposedEffect, MrtBuffer } from './context'
import { applySceneMrt, collectMrtBuffers, createSceneMrt } from './graph'

const effect = (...mrt: MrtBuffer[]) => ({ mrt }) as unknown as ComposedEffect

describe('collectMrtBuffers', () => {
  it('returns no buffer when no effect needs one', () => {
    expect(collectMrtBuffers([])).toEqual([])
    expect(collectMrtBuffers([effect(), effect()])).toEqual([])
  })

  it('lists a buffer that several effects need once', () => {
    expect(collectMrtBuffers([effect('normal'), effect('normal', 'velocity'), effect('velocity')])).toEqual(['normal', 'velocity'])
  })

  it('returns the same order whatever the order of the effects', () => {
    const forward = collectMrtBuffers([effect('metalrough', 'emissive'), effect('velocity'), effect('normal')])
    const backward = collectMrtBuffers([effect('normal'), effect('velocity'), effect('emissive', 'metalrough')])

    expect(forward).toEqual(['normal', 'velocity', 'emissive', 'metalrough'])
    expect(backward).toEqual(forward)
  })
})

describe('createSceneMrt', () => {
  it('returns null without buffers', () => {
    expect(createSceneMrt([])).toBeNull()
  })

  it('writes the color to output and adds one entry per buffer', () => {
    const node = createSceneMrt(['normal', 'metalrough'])!

    expect(Object.keys(node.outputNodes)).toEqual(['output', 'normal', 'metalrough'])
  })
})

describe('applySceneMrt', () => {
  const allBuffers: MrtBuffer[] = ['normal', 'velocity', 'emissive', 'metalrough']

  it('keeps output and all buffers inside the default 32 bytes per sample of WebGPU', () => {
    const scenePass = pass(new Scene(), new PerspectiveCamera())
    applySceneMrt(scenePass, allBuffers)
    for (const name of allBuffers) { scenePass.getTexture(name) }

    const halfFloatBytes = (format: number) => (format === RGFormat ? 2 : 4) * 2
    const bytes = scenePass.renderTarget.textures.reduce((sum, texture) => sum + halfFloatBytes(texture.format), 0)

    expect(scenePass.renderTarget.textures).toHaveLength(5)
    expect(bytes).toBeLessThanOrEqual(32)
  })

  it('uses RG targets only for the two-channel buffers', () => {
    const scenePass = pass(new Scene(), new PerspectiveCamera())
    applySceneMrt(scenePass, allBuffers)

    expect(scenePass.getTexture('velocity').format).toBe(RGFormat)
    expect(scenePass.getTexture('metalrough').format).toBe(RGFormat)
    expect(scenePass.getTexture('normal').format).not.toBe(RGFormat)
    expect(scenePass.getTexture('emissive').format).not.toBe(RGFormat)
  })
})
