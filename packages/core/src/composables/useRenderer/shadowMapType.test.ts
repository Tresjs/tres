import { mount } from '@vue/test-utils'
import { BasicShadowMap, DepthTexture, DirectionalLight, PCFShadowMap, Scene, SpotLight, VSMShadowMap, WebGLRenderTarget } from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive } from 'vue'
import type { TresScene } from '../../types'
import { createStubRenderer } from '../../utils/test/tresContext'
import type { TresContext } from '../useTresContextProvider'
import { useBaseTresContextProvider } from '../useTresContextProvider'
import type { RendererOptions, TresRenderer } from './useRendererManager'

vi.mock('@pmndrs/pointer-events', async () => {
  const { Object3D } = await import('three')
  return { forwardHtmlEvents: () => ({ update: () => {}, destroy: () => {} }), getVoidObject: () => new Object3D() }
})

const webglStub = () => createStubRenderer({ isRenderer: undefined, isWebGLRenderer: true, getContext: () => ({}), shadowMap: { enabled: true, type: PCFShadowMap, needsUpdate: false } })

const mountCanvas = async (initial: Partial<RendererOptions> = {}, renderer: Record<string, unknown> = webglStub()) => {
  const scene = new Scene() as TresScene
  const options = reactive<RendererOptions>({ renderMode: 'manual', renderer: () => renderer as unknown as TresRenderer, ...initial })
  let ctx!: TresContext
  mount(defineComponent({
    setup() {
      ctx = useBaseTresContextProvider({ scene, canvas: document.createElement('canvas'), windowSize: false, rendererOptions: options })
      return () => null
    },
  }))
  await nextTick()
  return { ctx, scene, options, shadowMap: renderer.shadowMap as { type: number, needsUpdate: boolean } }
}

const addLightWithShadowTarget = (scene: Scene, light: DirectionalLight | SpotLight) => {
  const target = new WebGLRenderTarget(4, 4)
  target.depthTexture = new DepthTexture(4, 4)
  light.shadow.map = target
  light.shadow.needsUpdate = false
  scene.add(light)
  return { target, disposeTarget: vi.spyOn(target, 'dispose'), disposeDepth: vi.spyOn(target.depthTexture, 'dispose') }
}

describe('shadow map type override', () => {
  it('applies the override and puts the canvas type back on release', async () => {
    const { ctx, shadowMap } = await mountCanvas({ shadowMapType: VSMShadowMap })
    expect(shadowMap.type).toBe(VSMShadowMap)

    const release = ctx.renderer.overrideShadowMapType(BasicShadowMap)
    await nextTick()
    expect(shadowMap.type).toBe(BasicShadowMap)

    release()
    await nextTick()
    expect(shadowMap.type).toBe(VSMShadowMap)
  })

  it('falls back to the default type when the canvas sets none', async () => {
    const { ctx, shadowMap } = await mountCanvas()
    const release = ctx.renderer.overrideShadowMapType(BasicShadowMap)
    await nextTick()
    release()
    await nextTick()
    expect(shadowMap.type).toBe(PCFShadowMap)
  })

  it.each([
    ['first', 'second'],
    ['second', 'first'],
  ] as const)('keeps the override of two holders of the same type until both release (%s released first)', async (firstOut, secondOut) => {
    const { ctx, shadowMap } = await mountCanvas({ shadowMapType: PCFShadowMap })
    const releases = {
      first: ctx.renderer.overrideShadowMapType(BasicShadowMap),
      second: ctx.renderer.overrideShadowMapType(BasicShadowMap),
    }
    await nextTick()

    releases[firstOut]()
    await nextTick()
    expect(shadowMap.type).toBe(BasicShadowMap)

    releases[secondOut]()
    await nextTick()
    expect(shadowMap.type).toBe(PCFShadowMap)
  })

  it('uses the newest active override when holders release in any order', async () => {
    const { ctx, shadowMap } = await mountCanvas({ shadowMapType: PCFShadowMap })
    const releaseBasic = ctx.renderer.overrideShadowMapType(BasicShadowMap)
    const releaseVsm = ctx.renderer.overrideShadowMapType(VSMShadowMap)
    await nextTick()
    expect(shadowMap.type).toBe(VSMShadowMap)

    releaseBasic()
    await nextTick()
    expect(shadowMap.type).toBe(VSMShadowMap)

    releaseVsm()
    await nextTick()
    expect(shadowMap.type).toBe(PCFShadowMap)
  })

  it('ignores a second call of the same release function', async () => {
    const { ctx, shadowMap } = await mountCanvas({ shadowMapType: PCFShadowMap })
    const releaseFirst = ctx.renderer.overrideShadowMapType(BasicShadowMap)
    ctx.renderer.overrideShadowMapType(BasicShadowMap)
    releaseFirst()
    releaseFirst()
    await nextTick()
    expect(shadowMap.type).toBe(BasicShadowMap)
  })

  it('keeps the override when the canvas type changes, and applies the new canvas type on release', async () => {
    const { ctx, options, shadowMap } = await mountCanvas({ shadowMapType: PCFShadowMap })
    const release = ctx.renderer.overrideShadowMapType(BasicShadowMap)
    await nextTick()

    options.shadowMapType = VSMShadowMap
    await nextTick()
    expect(shadowMap.type).toBe(BasicShadowMap)

    release()
    await nextTick()
    expect(shadowMap.type).toBe(VSMShadowMap)
  })

  it('rebuilds the shadow targets of frozen lights when the type changes', async () => {
    const { ctx, scene, shadowMap } = await mountCanvas({ shadowMapType: PCFShadowMap })
    const light = new DirectionalLight()
    light.shadow.autoUpdate = false
    const { disposeTarget, disposeDepth } = addLightWithShadowTarget(scene, light)

    ctx.renderer.overrideShadowMapType(BasicShadowMap)
    await nextTick()

    expect(disposeDepth).toHaveBeenCalledOnce()
    expect(disposeTarget).toHaveBeenCalledOnce()
    expect(light.shadow.map).toBeNull()
    expect(light.shadow.needsUpdate).toBe(true)
    expect(shadowMap.needsUpdate).toBe(true)
  })

  it('keeps the shadow targets when the effective type does not change', async () => {
    const { ctx, scene, options } = await mountCanvas({ shadowMapType: PCFShadowMap })
    ctx.renderer.overrideShadowMapType(BasicShadowMap)
    await nextTick()
    const { target } = addLightWithShadowTarget(scene, new SpotLight())

    options.shadowMapType = VSMShadowMap
    await nextTick()

    expect(scene.children[0]).toBeInstanceOf(SpotLight)
    expect((scene.children[0] as SpotLight).shadow.map).toBe(target)
  })

  describe('in on-demand render mode', () => {
    afterEach(() => { vi.useRealTimers() })

    it('draws a frame when the type changes on an idle canvas', async () => {
      vi.useFakeTimers()
      const { ctx } = await mountCanvas({ renderMode: 'on-demand', shadowMapType: PCFShadowMap })
      const draw = vi.fn((notifyFrameRendered: () => void) => notifyFrameRendered())
      ctx.renderer.replaceRenderFunction(draw)
      await vi.advanceTimersByTimeAsync(100)
      const drawsWhenIdle = draw.mock.calls.length
      expect(drawsWhenIdle).toBeGreaterThan(0)

      ctx.renderer.overrideShadowMapType(BasicShadowMap)
      await vi.advanceTimersByTimeAsync(100)

      expect(draw.mock.calls.length).toBe(drawsWhenIdle + 1)
    })
  })

  it('does not rebuild shadow targets under a WebGPU renderer', async () => {
    const { ctx, scene, shadowMap } = await mountCanvas({ shadowMapType: PCFShadowMap }, createStubRenderer({ shadowMap: { enabled: true, type: PCFShadowMap } }))
    const { target } = addLightWithShadowTarget(scene, new DirectionalLight())

    ctx.renderer.overrideShadowMapType(BasicShadowMap)
    await nextTick()

    expect(shadowMap.type).toBe(BasicShadowMap)
    expect((scene.children[0] as DirectionalLight).shadow.map).toBe(target)
  })
})
