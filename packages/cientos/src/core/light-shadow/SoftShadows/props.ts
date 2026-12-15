export interface SoftShadowsProps {
  /**
   * Size of the light source. The larger, the softer the shadows.
   *
   * @default 25
   */
  size?: number
  /**
   * Number of samples. More samples give less noise but cost more.
   *
   * @default 10
   */
  samples?: number
  /**
   * Depth focus. Use it to shift the point where the shadow is the sharpest.
   *
   * @default 0
   */
  focus?: number
}

export const softShadowsDefaults = {
  size: 25,
  samples: 10,
  focus: 0,
} satisfies SoftShadowsProps
