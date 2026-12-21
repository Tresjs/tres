import { shaderMaterial } from '../../../utils/shaderMaterial'
import type { Texture } from 'three'
import { Color, MeshLambertMaterial } from 'three'
import { MeshDiscardMaterial } from '../../materials/meshDiscardMaterial/MeshDiscardMaterial'
import type { LightMapMaterial, LightMapMaterialFactory } from './props'
import { accumulativeShadowsDefaults } from './props'

export const SoftShadowMaterial = /* @__PURE__ */ shaderMaterial(
  {
    color: new Color(accumulativeShadowsDefaults.color),
    blend: accumulativeShadowsDefaults.colorBlend,
    alphaTest: accumulativeShadowsDefaults.alphaTest,
    opacity: accumulativeShadowsDefaults.opacity,
    map: null,
  },
  `varying vec2 vUv;
   void main() {
     gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.);
     vUv = uv;
   }`,
  `varying vec2 vUv;
   uniform sampler2D map;
   uniform vec3 color;
   uniform float opacity;
   uniform float alphaTest;
   uniform float blend;
   void main() {
     vec4 sampledDiffuseColor = texture2D(map, vUv);
     gl_FragColor = vec4(color * sampledDiffuseColor.r * blend, max(0.0, (1.0 - (sampledDiffuseColor.r + sampledDiffuseColor.g + sampledDiffuseColor.b) / alphaTest)) * opacity);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
)

export class LightMapGlslMaterial extends MeshLambertMaterial implements LightMapMaterial {
  private readonly previousShadowMapUniform: { value: Texture }
  private readonly averagingWindowUniform = { value: 100 }

  constructor(previousMap: Texture) {
    super({ fog: false })
    this.previousShadowMapUniform = { value: previousMap }

    this.onBeforeCompile = (shader) => {
      // NOTE: Vertex Shader: Set Vertex Positions to the Unwrapped UV Positions
      shader.vertexShader
        = `varying vec2 vUv;
        ${shader.vertexShader.slice(0, -1)}
        vUv = uv; 
        gl_Position = vec4((uv - 0.5) * 2.0, 1.0, 1.0); }`

      // NOTE: Fragment Shader: Set Pixels to average in the Previous frame's Shadows
      const bodyStart = shader.fragmentShader.indexOf('void main() {')
      shader.fragmentShader
        = `
        varying vec2 vUv;
        ${shader.fragmentShader.slice(0, bodyStart)}
        uniform sampler2D previousShadowMap;
        uniform float averagingWindow;
        ${shader.fragmentShader.slice(bodyStart - 1, -1)}
        vec3 texelOld = texture2D(previousShadowMap, vUv).rgb;
        gl_FragColor.rgb = mix(texelOld, gl_FragColor.rgb, 1.0 / averagingWindow);
      }`

      shader.uniforms.previousShadowMap = this.previousShadowMapUniform
      shader.uniforms.averagingWindow = this.averagingWindowUniform
    }
  }

  get previousMap() { return this.previousShadowMapUniform.value }
  set previousMap(value: Texture) { this.previousShadowMapUniform.value = value }

  get averagingWindow() { return this.averagingWindowUniform.value }
  set averagingWindow(value: number) { this.averagingWindowUniform.value = value }
}

export const glslMaterials: LightMapMaterialFactory = {
  createLightMapMaterial: previousMap => new LightMapGlslMaterial(previousMap),
  createDiscardMaterial: () => new MeshDiscardMaterial(),
}
