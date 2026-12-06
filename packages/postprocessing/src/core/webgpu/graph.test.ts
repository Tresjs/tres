import { describe, expect, it } from 'vitest'
import type { ComposedEffect, MrtBuffer } from './context'
import { collectMrtBuffers, createSceneMrt } from './graph'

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
