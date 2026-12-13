import { HalfFloatType, WebGLCubeRenderTarget } from 'three'

export function createCubeRenderTarget(resolution: number): WebGLCubeRenderTarget {
  const target = new WebGLCubeRenderTarget(resolution)
  target.texture.type = HalfFloatType
  // The WebGL2 backend of WebGPURenderer attaches the cube faces only if the target has this flag.
  return Object.assign(target, { isCubeRenderTarget: true })
}
