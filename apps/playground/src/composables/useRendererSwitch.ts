import type { TresRendererSetupContext } from '@tresjs/core'
import { useControls } from '@tresjs/leches'
import type { WebGLRendererParameters } from 'three'
import { WebGLRenderer } from 'three'
import { toValue, watch } from 'vue'

function reloadWithQuery(key: string, value: string) {
  const url = new URL(location.href)
  url.searchParams.set(key, value)
  location.href = url.toString()
}

const createWebGLRenderer = (parameters: WebGLRendererParameters) => (ctx: TresRendererSetupContext) => new WebGLRenderer({
  canvas: toValue(ctx.canvas),
  antialias: true,
  ...parameters,
})

/**
 * Adds a `renderer` control (webgpu / webgl) to the Leches panel, so a WebGPU page can render the
 * same scene with WebGLRenderer for comparison. Returns the value for the `renderer` prop of the
 * `/webgpu` TresCanvas: undefined keeps its WebGPURenderer default. `parameters` go to the
 * WebGLRenderer, for a page that needs `alpha`, for example.
 *
 * A change reloads the page, so each renderer starts with a new canvas and a new scene.
 */
export function useRendererSwitch(uuid: string, parameters: WebGLRendererParameters = {}) {
  const initial = new URLSearchParams(location.search).get('renderer') === 'webgl' ? 'webgl' : 'webgpu'
  const { renderer } = useControls({ renderer: { value: initial, options: ['webgpu', 'webgl'] } }, { uuid })

  watch(renderer, value => reloadWithQuery('renderer', value))

  return initial === 'webgl' ? createWebGLRenderer(parameters) : undefined
}
