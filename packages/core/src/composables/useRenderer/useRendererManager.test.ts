import type { RendererOptions, RenderMode, TresRenderer } from './useRendererManager'
import type { TresScene } from '../../types'
import { mount } from '@vue/test-utils'
import { PerspectiveCamera, Scene } from 'three'
import { computed, defineComponent, h, nextTick, reactive, ref, shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setupMocks } from '../../utils/test/mocking'
import { createStubRenderer } from '../../utils/test/tresContext'
import { useCameraManager } from '../useCamera'
import { useBaseRendererManager } from './useRendererManager'

const cleanups: Array<() => void> = []

const createHarness = (renderMode: RenderMode) => {
  const sizes = {
    width: ref(800),
    height: ref(600),
    pixelRatio: ref(1),
    aspectRatio: computed(() => 800 / 600),
  }
  const camera = useCameraManager({ sizes })
  camera.registerCamera(new PerspectiveCamera())

  const scene = shallowRef(new Scene() as TresScene)
  const canvas = ref(document.createElement('canvas'))
  const renderer = createStubRenderer({ isRenderer: false })
  const options = reactive<RendererOptions>({
    renderMode,
    renderer: () => renderer as unknown as TresRenderer,
  })

  const manager = useBaseRendererManager({
    scene,
    canvas,
    options,
    contextParts: { sizes, camera },
  })

  return { manager, options, renderer }
}

const mountHarness = async (renderMode: RenderMode) => {
  let harness!: ReturnType<typeof createHarness>
  const wrapper = mount(defineComponent({
    setup() {
      harness = createHarness(renderMode)
      return () => h('div')
    },
  }))
  cleanups.push(() => wrapper.unmount())

  await nextTick()
  await nextTick()
  await nextTick()

  return harness
}

describe('useRendererManager render-mode lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanups.splice(0).forEach(cleanup => cleanup())
    vi.useRealTimers()
  })

  it('on-demand renders the initial frame and then idles', async () => {
    const { manager, renderer } = await mountHarness('on-demand')
    expect(manager.loop.isActive.value).toBe(true)

    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(1)

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(1)
  })

  it('resumes rendering when renderMode switches from on-demand to always after draining', async () => {
    const { options, renderer } = await mountHarness('on-demand')

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(1)

    options.renderMode = 'always'
    await nextTick()

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(4)
  })

  it('resumes rendering when renderMode switches from manual to always after draining', async () => {
    const { manager, options, renderer } = await mountHarness('manual')

    manager.advance()
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(1)
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(1)

    options.renderMode = 'always'
    await nextTick()

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(3)
  })

  it('drains to idle when renderMode switches from always to on-demand', async () => {
    const { options, renderer } = await mountHarness('always')

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(2)

    options.renderMode = 'on-demand'
    await nextTick()

    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(3)
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(3)
  })

  it('on-demand settles when the custom render function does not declare notifySuccess', async () => {
    const { manager } = await mountHarness('on-demand')

    const customRender = vi.fn(() => {})
    manager.replaceRenderFunction(customRender)

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(customRender).toHaveBeenCalledTimes(1)
  })

  it('always keeps calling a custom render function without notifySuccess every frame', async () => {
    const { manager } = await mountHarness('always')

    const customRender = vi.fn(() => {})
    manager.replaceRenderFunction(customRender)

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(customRender).toHaveBeenCalledTimes(3)
  })

  it('waits for a custom render promise before rendering again', async () => {
    const { manager } = await mountHarness('on-demand')

    const { promise, resolve } = Promise.withResolvers<void>()
    const customRender = vi.fn(() => promise)
    const onRender = vi.fn()
    manager.onRender(onRender)
    manager.replaceRenderFunction(customRender)

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(customRender).toHaveBeenCalledTimes(1)
    expect(onRender).not.toHaveBeenCalled()

    resolve()
    await promise
    expect(onRender).toHaveBeenCalledTimes(1)

    vi.advanceTimersToNextFrame()
    expect(customRender).toHaveBeenCalledTimes(1)
    manager.invalidate()
    vi.advanceTimersToNextFrame()
    expect(customRender).toHaveBeenCalledTimes(2)
  })

  it('preserves the pending frame for the restored render function', async () => {
    const { manager, renderer } = await mountHarness('on-demand')
    const { promise, resolve } = Promise.withResolvers<void>()
    const restore = manager.replaceRenderFunction(() => promise)

    vi.advanceTimersToNextFrame()
    restore()
    resolve()
    await promise
    vi.advanceTimersToNextFrame()
    expect(renderer.render).toHaveBeenCalledTimes(1)
  })

  it('allows another render after a rejected promise', async () => {
    const { manager } = await mountHarness('on-demand')
    const customRender = vi.fn().mockRejectedValueOnce(new Error('render failed'))
    manager.replaceRenderFunction(customRender)

    vi.advanceTimersToNextFrame()
    await Promise.resolve()
    expect(manager.canBeInvalidated.value).toBe(true)
    manager.invalidate()
    vi.advanceTimersToNextFrame()
    expect(customRender).toHaveBeenCalledTimes(2)
  })

  it('passes notifySuccess to a default parameter and counts the frame once', async () => {
    const { manager } = await mountHarness('on-demand')

    const customRender = vi.fn((notifySuccess: () => void = () => {}) => {
      notifySuccess()
    })
    const onRender = vi.fn()
    manager.onRender(onRender)
    manager.replaceRenderFunction(customRender)

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(customRender).toHaveBeenCalledTimes(1)
    expect(customRender).toHaveBeenCalledWith(expect.any(Function))
    expect(onRender).toHaveBeenCalledTimes(1)
  })

  it('counts a rest parameter notification and promise settlement only once', async () => {
    const { manager } = await mountHarness('on-demand')
    const onRender = vi.fn()
    manager.onRender(onRender)
    manager.replaceRenderFunction((...[notifySuccess]) => {
      notifySuccess()
      return Promise.resolve()
    })

    vi.advanceTimersToNextFrame()
    await Promise.resolve()
    expect(onRender).toHaveBeenCalledTimes(1)
  })

  it('keeps the explicit notifySuccess contract for render functions that declare it', async () => {
    const { manager } = await mountHarness('on-demand')

    const notifyingRender = vi.fn((notifySuccess: () => void) => {
      notifySuccess()
    })
    manager.replaceRenderFunction(notifyingRender)

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(notifyingRender).toHaveBeenCalledTimes(1)

    const nonNotifyingRender = vi.fn((_notifySuccess: () => void) => {})
    manager.replaceRenderFunction(nonNotifyingRender)
    manager.invalidate()

    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(nonNotifyingRender).toHaveBeenCalledTimes(2)
  })
})

describe('tres-canvas render-mode switching (integration)', () => {
  it('switching render-mode on-demand to always resumes the loop', async () => {
    vi.resetModules()
    await setupMocks()
    const TresCanvas = (await import('../../components/TresCanvas.vue')).default

    const renderMode = ref<'always' | 'on-demand'>('on-demand')
    let renderCount = 0

    const wrapper = mount(defineComponent({
      setup: () => () => h(TresCanvas, {
        windowSize: true,
        renderMode: renderMode.value,
        onRender: () => {
          renderCount++
        },
      }),
    }), { attachTo: document.body })

    await vi.waitFor(() => expect(renderCount).toBeGreaterThan(0))
    const idleCount = renderCount

    await new Promise(resolve => setTimeout(resolve, 100))
    expect(renderCount).toBe(idleCount)

    renderMode.value = 'always'
    await nextTick()

    await vi.waitFor(() => expect(renderCount).toBeGreaterThan(idleCount))

    wrapper.unmount()
  })
})
