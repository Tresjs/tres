import { NearestFilter } from 'three/webgpu'
import type { DepthTexture, LightShadow, Node } from 'three/webgpu'
import { float, Fn, If, int, interleavedGradientNoise, Loop, max, reference, renderGroup, screenCoordinate, select, step, texture, uniform, vec2, vogelDiskSample } from 'three/tsl'
import { softShadowsDefaults } from './props'

interface ShadowFilterInputs {
  [key: string]: unknown
  depthTexture: DepthTexture
  shadowCoord: Node<'vec3'>
  shadow: LightShadow
  depthLayer: Node
}

// ReferenceNode has setGroup at runtime, but @types/three does not declare it.
const shadowReference = <T extends 'vec2' | 'float'>(name: string, type: T, shadow: LightShadow) =>
  (reference(name, type, shadow) as ReturnType<typeof reference<T, LightShadow>> & { setGroup: (group: typeof renderGroup) => Node<T> }).setGroup(renderGroup)

// Shared by every light and every <SoftShadows>, as the GLSL version patches one global shader chunk.
// Shadow filter uniforms in the default object group never update, so they use renderGroup as three's own filters do.
export const pcssUniforms = {
  size: uniform(softShadowsDefaults.size).setGroup(renderGroup),
  samples: uniform(softShadowsDefaults.samples, 'int').setGroup(renderGroup),
  focus: uniform(softShadowsDefaults.focus).setGroup(renderGroup),
  mounted: uniform(1).setGroup(renderGroup),
}

const PCF_SAMPLES = 5

export const PCSSShadowFilter = Fn(({ depthTexture, shadowCoord, shadow, depthLayer }: ShadowFilterInputs) => {
  // The blocker search reads raw depth. WebGL2 needs compare mode off for that, and a float depth
  // texture without compare mode is incomplete (reads 0) unless its filter is nearest.
  depthTexture.compareFunction = null
  depthTexture.minFilter = NearestFilter
  depthTexture.magFilter = NearestFilter

  const { size, samples, focus, mounted } = pcssUniforms

  const sampleDepth = (uv: Node) => {
    const node = texture(depthTexture, uv)
    return depthTexture.isArrayTexture ? node.depth(depthLayer) : node
  }

  const mapSize = shadowReference('mapSize', 'vec2', shadow)
  const radius = shadowReference('radius', 'float', shadow)
  const texelSize = vec2(1).div(mapSize).x
  const uv = shadowCoord.xy
  const zReceiver = shadowCoord.z
  const angle = interleavedGradientNoise(screenCoordinate.xy).mul(Math.PI * 2)
  const lit = float(0).toVar()

  If(mounted.greaterThan(0.5), () => {
    const blockerDepthSum = float(focus).toVar()
    const blockers = float(0).toVar()

    Loop({ start: int(0), end: samples, type: 'int', condition: '<' }, ({ i }) => {
      const offset = vogelDiskSample(i, samples, angle).mul(texelSize).mul(2).mul(size)
      const depth = sampleDepth(uv.add(offset)).toVar()
      If(depth.lessThan(zReceiver), () => {
        blockerDepthSum.addAssign(depth)
        blockers.addAssign(1)
      })
    })

    const avgBlockerDepth = blockerDepthSum.div(max(blockers, 1))
    const penumbraRatio = zReceiver.sub(avgBlockerDepth).div(avgBlockerDepth)
    const filterRadius = penumbraRatio.mul(1.25)

    Loop({ start: int(0), end: samples, type: 'int', condition: '<' }, ({ i }) => {
      const offset = vogelDiskSample(i, samples, angle).mul(texelSize).mul(filterRadius.mul(size).add(1))
      lit.addAssign(step(zReceiver, sampleDepth(uv.add(offset))))
    })

    // Not an early return: WGSL needs the samples above in uniform control flow.
    lit.assign(select(blockers.greaterThan(0), lit.div(float(samples)), float(1)))
  }).Else(() => {
    Loop({ start: int(0), end: int(PCF_SAMPLES), type: 'int', condition: '<' }, ({ i }) => {
      const offset = vogelDiskSample(i, int(PCF_SAMPLES), angle).mul(radius.mul(texelSize))
      lit.addAssign(step(zReceiver, sampleDepth(uv.add(offset))))
    })
    lit.divAssign(PCF_SAMPLES)
  })

  return lit
})
