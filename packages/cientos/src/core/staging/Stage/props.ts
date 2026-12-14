import type { AlignProps } from '../../abstractions/Align.vue'
import type { AccumulativeShadowsProps } from '../../light-shadow/AccumulativeShadows/props'
import type { ContactShadowsProps } from '../../light-shadow/ContactShadows/props'
import type { RandomizedLightsProps } from '../../light-shadow/RandomizedLights/component.vue'
import type { EnvironmentOptions, EnvironmentPresetsType } from '../useEnvironment/const'

export type StageShadows = Partial<AccumulativeShadowsProps>
  & Partial<RandomizedLightsProps>
  & Partial<ContactShadowsProps> & {
    type: 'contact' | 'accumulative'
    /** Distance of the shadow plane below the content, default: 0 */
    offset?: number
    /** Shadow bias, inverted for the accumulative lights, default: -0.0001 */
    bias?: number
    /** Shadow normal bias, default: 0 */
    normalBias?: number
    /** Shadow map size, default: 1024 */
    size?: number
  }

export interface StageProps {
  /** Lighting setup, default: "rembrandt" */
  lighting?:
    | null | undefined | false
    | 'rembrandt'
    | 'portrait'
    | 'upfront'
    | 'soft'
    | { main: [x: number, y: number, z: number], fill: [x: number, y: number, z: number] }
  /** Controls the ground shadows, default: "contact" */
  shadows?: boolean | 'contact' | 'accumulative' | StageShadows | null
  /** Optionally wraps and thereby centers the models using <Bounds>, can also be a camera offset, default: true */
  adjustCamera?: boolean | number
  /** The default environment, default: { preset: "city" } */
  environment?: EnvironmentPresetsType | Partial<EnvironmentOptions> | null
  /** Lighting intensity, `0` removes lights, default: 0.5 */
  intensity?: number
  /** To adjust alignment, default: undefined */
  align?: Partial<AlignProps>
}

export const stageDefaults = {
  adjustCamera: true,
  intensity: 0.5,
  shadows: 'contact',
  environment: (): Partial<EnvironmentOptions> => ({ preset: 'city' }),
  lighting: 'rembrandt',
} as const
