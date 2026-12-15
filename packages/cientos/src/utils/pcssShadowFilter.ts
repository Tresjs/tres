import { NearestFilter } from 'three/webgpu'
import type { DepthTexture, LightShadow, Node, NodeBuilder } from 'three/webgpu'
import { cos, dot, float, Fn, fract, If, int, Loop, max, reference, renderGroup, screenCoordinate, select, sin, sqrt, step, texture, uniform, vec2 } from 'three/tsl'
import { softShadowsDefaults } from '../core/light-shadow/SoftShadows/props'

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

// Local copies: three exports vogelDiskSample and interleavedGradientNoise only from r182, and the /webgpu entry supports r171.
const interleavedGradientNoise = (position: Node<'vec2'>) =>
  fract(float(52.9829189).mul(fract(dot(position, vec2(0.06711056, 0.00583715)))))

const vogelDiskSample = (index: Node<'int'>, count: Node<'int'>, phi: Node<'float'>) => {
  const r = sqrt(float(index).add(0.5).div(float(count)))
  const theta = float(index).mul(2.399963229728653).add(phi)
  return vec2(cos(theta), sin(theta)).mul(r)
}

const PCF_SAMPLES = 5

const createPCSS = () => {
  // Shadow filter uniforms in the default object group never update, so they use renderGroup as three's own filters do.
  const uniforms = {
    size: uniform(softShadowsDefaults.size).setGroup(renderGroup),
    samples: uniform(softShadowsDefaults.samples, 'int').setGroup(renderGroup),
    focus: uniform(softShadowsDefaults.focus).setGroup(renderGroup),
    mounted: uniform(1).setGroup(renderGroup),
  }

  const filter = Fn(({ depthTexture, shadowCoord, shadow, depthLayer }: ShadowFilterInputs, builder: NodeBuilder) => {
    // The blocker search reads raw depth. WebGL2 needs compare mode off for that, and a float depth
    // texture without compare mode is incomplete (reads 0) unless its filter is nearest.
    depthTexture.compareFunction = null
    depthTexture.minFilter = NearestFilter
    depthTexture.magFilter = NearestFilter

    const { size, samples, focus, mounted } = uniforms
    const reversedDepth = (builder.renderer as { reversedDepthBuffer?: boolean }).reversedDepthBuffer === true

    const sampleDepth = (uv: Node) => {
      const node = texture(depthTexture, uv)
      const depth = depthTexture.isArrayTexture ? node.depth(depthLayer) : node
      return reversedDepth ? float(1).sub(depth.x) : depth.x
    }

    const mapSize = shadowReference('mapSize', 'vec2', shadow)
    const radius = shadowReference('radius', 'float', shadow)
    const texelSize = vec2(1).div(mapSize).x
    const uv = shadowCoord.xy
    const zReceiver = reversedDepth ? float(1).sub(shadowCoord.z) : shadowCoord.z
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

  return { uniforms, filter }
}

export type PCSS = ReturnType<typeof createPCSS>

const pcssByRenderer = new WeakMap<object, PCSS>()

// One per canvas, shared by its <SoftShadows> as the GLSL version shares one global shader chunk.
export const pcssFor = (renderer: object) => {
  let pcss = pcssByRenderer.get(renderer)
  if (!pcss) {
    pcss = createPCSS()
    pcssByRenderer.set(renderer, pcss)
  }
  return pcss
}
