import type { ColorRepresentation, Material, Texture } from 'three'

// Imports `three` only: the root entry reaches this file.

export interface AccumulativeShadowsProps {
  /** Whether shadow creation only happens once (resets after props change), true */
  once?: boolean
  /** Whether shadows accumulate progressively over several frames, true */
  accumulate?: boolean
  /**
   * Number of frames to render. More yields cleaner results but takes more time.
   * If `accumulate && once`, 1 frame will be consumed every update for `frames` updates.
   * Otherwise, `frames` frames are consumed for every update.
   * 40
   */
  frames?: number
  /** If `accumulate`, controls the refresh ratio, 20 */
  blend?: number
  /** If less than `Infinity`, limits the amount of frames rendered. Use this to increase performance once a movable scene has settled, Infinity */
  limit?: number
  /** Scale of the plane, 10 */
  scale?: number
  /** Opacity of the plane, 1 */
  opacity?: number
  /** Discards alpha pixels, 0.65 */
  alphaTest?: number
  /** Shadow color, black */
  color?: ColorRepresentation
  /** Colorblend, amount of `color` in shadow, 0 is black, 2 */
  colorBlend?: number
  /** Buffer resolution, 1024 */
  resolution?: number
  /** Texture tonemapping, true. `WebGPURenderer` ignores it, because it tone-maps the whole frame */
  toneMapped?: boolean
}

export const accumulativeShadowsDefaults = {
  once: true,
  accumulate: true,
  frames: 40,
  limit: Infinity,
  blend: 20,
  scale: 10,
  opacity: 1,
  alphaTest: 0.65,
  color: 'black',
  colorBlend: 2,
  resolution: 1024,
  toneMapped: true,
} satisfies AccumulativeShadowsProps

/** The material of the visible shadow plane. */
export interface ShadowPlaneMaterial extends Material {
  /** The lightmap to show. */
  map: Texture | null
}

/** The material that renders the lit shadow plane into the lightmap, mixed with the previous pass. */
export interface LightMapMaterial extends Material {
  /** The lightmap of the previous pass. */
  previousMap: Texture
  /** The pass adds `1 / averagingWindow` of its light to the lightmap. */
  averagingWindow: number
}

/** The materials of one entry, so `ProgressiveLightMap` works with GLSL or TSL. */
export interface LightMapMaterialFactory {
  createLightMapMaterial: (previousMap: Texture) => LightMapMaterial
  /** Draws nothing, but its mesh still casts shadows. */
  createDiscardMaterial: () => Material
}
