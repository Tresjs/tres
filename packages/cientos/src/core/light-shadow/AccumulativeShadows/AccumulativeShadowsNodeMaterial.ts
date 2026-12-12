import type { Texture } from 'three/webgpu'
import { Color, MeshLambertNodeMaterial, NodeMaterial } from 'three/webgpu'
import { float, materialOpacity, max, mix, output, texture, uniform, uv, vec4 } from 'three/tsl'
import { MeshDiscardNodeMaterial } from '../../materials/meshDiscardMaterial/MeshDiscardNodeMaterial'
import type { LightMapMaterial, LightMapMaterialFactory } from './props'
import { accumulativeShadowsDefaults } from './props'

// `LightMapNodeMaterial` draws the plane at its UVs, so v = 0 is the bottom of the target. A TSL
// texture node samples a render target from the top, so each read of the lightmap flips v.
const lightMapUv = () => uv().flipY()

export class LightMapNodeMaterial extends MeshLambertNodeMaterial implements LightMapMaterial {
  private readonly previousMapNode
  private readonly averagingWindowUniform = uniform(100)

  constructor(previousMap: Texture) {
    super()
    this.fog = false
    // Only the plane draws into the lightmap, and the sign of its depth depends on the renderer.
    this.depthTest = false
    this.previousMapNode = texture(previousMap)

    this.vertexNode = vec4(uv().sub(0.5).mul(2), 0.5, 1)
    this.outputNode = vec4(
      mix(this.previousMapNode.sample(lightMapUv()).rgb, output.rgb, float(1).div(this.averagingWindowUniform)),
      output.a,
    )
  }

  get previousMap() { return this.previousMapNode.value }
  set previousMap(value: Texture) { this.previousMapNode.value = value }

  get averagingWindow() { return this.averagingWindowUniform.value }
  set averagingWindow(value: number) { this.averagingWindowUniform.value = value }
}

export class SoftShadowNodeMaterial extends NodeMaterial {
  private readonly mapNode = texture()
  private readonly colorUniform = uniform(new Color(accumulativeShadowsDefaults.color))
  private readonly blendUniform = uniform(accumulativeShadowsDefaults.colorBlend)
  private readonly alphaTestUniform = uniform(accumulativeShadowsDefaults.alphaTest)

  constructor() {
    super()
    this.transparent = true
    this.fog = false

    const light = this.mapNode.sample(lightMapUv())
    // `alphaTest` is 0 until the first bake. The lower limit prevents 0 / 0.
    const shadow = float(1).sub(light.r.add(light.g).add(light.b).div(max(this.alphaTestUniform, 1e-6)))
    this.fragmentNode = vec4(this.colorUniform.mul(light.r).mul(this.blendUniform), max(shadow, 0).mul(materialOpacity))
  }

  get map() { return this.mapNode.value }
  set map(value: Texture) { this.mapNode.value = value }

  // Only a getter: Tres calls `.set()` on the returned uniform `Color`.
  get color() { return this.colorUniform.value }

  get blend() { return this.blendUniform.value }
  set blend(value: number) { this.blendUniform.value = value }

  // Hides the `alphaTest` of Material, which compiles the shader again on each change from or to 0.
  get alphaTest() { return this.alphaTestUniform.value }
  set alphaTest(value: number) { this.alphaTestUniform.value = value }
}

export const nodeMaterials: LightMapMaterialFactory = {
  createLightMapMaterial: previousMap => new LightMapNodeMaterial(previousMap),
  createDiscardMaterial: () => new MeshDiscardNodeMaterial(),
}
