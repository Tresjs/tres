<script setup lang="ts">
import { logWarning, useTres } from '@tresjs/core'
import type { TresRenderer } from '@tresjs/core'
import type { Camera, LightShadow, Material, Scene, ShadowMapType } from 'three'
import { BasicShadowMap, ShaderChunk, WebGLRenderer } from 'three'
import { onUnmounted, watch } from 'vue'
import { useWebGPUSupportWarning } from '../../../utils/useWebGPUSupportWarning'
import type { SoftShadowsProps } from './props'
import { softShadowsDefaults } from './props'

// NOTE: Sources
// https://github.com/mrdoob/three.js/blob/master/examples/webgl_shadowmap_pcss.html
// https://github.com/pmndrs/drei/blob/master/src/core/softShadows.tsx

const props = withDefaults(defineProps<SoftShadowsProps>(), softShadowsDefaults)

useWebGPUSupportWarning('SoftShadows', 'patches three\'s GLSL shader chunks. Import SoftShadows from @tresjs/cientos/webgpu instead')

const getPcss = ({ focus = 0, size = 25, samples = 10 }: SoftShadowsProps, packedDepth: boolean) => {
  const depthSample = packedDepth
    ? 'unpackRGBAToDepth( texture2D( shadowMap, uv + offset ) )'
    : 'texture2D( shadowMap, uv + offset ).r'

  return `
#define PENUMBRA_FILTER_SIZE float(${size})
#define RGB_NOISE_FUNCTION(uv) (randRGB(uv))
vec3 randRGB(vec2 uv) {
  return vec3(
    fract(sin(dot(uv, vec2(12.75613, 38.12123))) * 13234.76575),
    fract(sin(dot(uv, vec2(19.45531, 58.46547))) * 43678.23431),
    fract(sin(dot(uv, vec2(23.67817, 78.23121))) * 93567.23423)
  );
}

vec3 lowPassRandRGB(vec2 uv) {
  // 3x3 convolution (average)
  vec3 result = vec3(0);
  result += RGB_NOISE_FUNCTION(uv + vec2(-1.0, -1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(-1.0,  0.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(-1.0, +1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2( 0.0, -1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2( 0.0,  0.0));
  result += RGB_NOISE_FUNCTION(uv + vec2( 0.0, +1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(+1.0, -1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(+1.0,  0.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(+1.0, +1.0));
  result *= 0.111111111; // 1.0 / 9.0
  return result;
}
vec3 highPassRandRGB(vec2 uv) {
  // hp(x) = x - lp(x)
  return RGB_NOISE_FUNCTION(uv) - lowPassRandRGB(uv) + 0.5;
}

// Prefixed: three r182+ defines its own vogelDiskSample in this chunk.
vec2 pcssVogelDiskSample(int sampleIndex, int sampleCount, float angle) {
  const float goldenAngle = 2.399963f; // radians
  float r = sqrt(float(sampleIndex) + 0.5f) / sqrt(float(sampleCount));
  float theta = float(sampleIndex) * goldenAngle + angle;
  float sine = sin(theta);
  float cosine = cos(theta);
  return vec2(cosine, sine) * r;
}
float penumbraSize( const in float zReceiver, const in float zBlocker ) { // Parallel plane estimation
  return (zReceiver - zBlocker) / zBlocker;
}
float findBlocker(sampler2D shadowMap, vec2 uv, float compare, float angle) {
  float texelSize = 1.0 / float(textureSize(shadowMap, 0).x);
  float blockerDepthSum = float(${focus});
  float blockers = 0.0;

  int j = 0;
  vec2 offset = vec2(0.);
  float depth = 0.;

  #pragma unroll_loop_start
  for(int i = 0; i < ${samples}; i ++) {
    offset = (pcssVogelDiskSample(j, ${samples}, angle) * texelSize) * 2.0 * PENUMBRA_FILTER_SIZE;
    depth = ${depthSample};
    if (depth < compare) {
      blockerDepthSum += depth;
      blockers++;
    }
    j++;
  }
  #pragma unroll_loop_end

  if (blockers > 0.0) {
    return blockerDepthSum / blockers;
  }
  return -1.0;
}

float vogelFilter(sampler2D shadowMap, vec2 uv, float zReceiver, float filterRadius, float angle) {
  float texelSize = 1.0 / float(textureSize(shadowMap, 0).x);
  float shadow = 0.0f;
  int j = 0;
  vec2 vogelSample = vec2(0.0);
  vec2 offset = vec2(0.0);
  #pragma unroll_loop_start
  for (int i = 0; i < ${samples}; i++) {
    vogelSample = pcssVogelDiskSample(j, ${samples}, angle) * texelSize;
    offset = vogelSample * (1.0 + filterRadius * float(${size}));
    shadow += step( zReceiver, ${depthSample} );
    j++;
  }
  #pragma unroll_loop_end
  return shadow * 1.0 / ${samples}.0;
}

float PCSS (sampler2D shadowMap, vec4 coords) {
  vec2 uv = coords.xy;
  float zReceiver = coords.z; // Assumed to be eye-space z in this code
  float angle = highPassRandRGB(gl_FragCoord.xy).r * PI2;
  float avgBlockerDepth = findBlocker(shadowMap, uv, zReceiver, angle);
  if (avgBlockerDepth == -1.0) {
    return 1.0;
  }
  float penumbraRatio = penumbraSize(zReceiver, avgBlockerDepth);
  return vogelFilter(shadowMap, uv, zReceiver, 1.25 * penumbraRatio, angle);
}`
}

const originalShadowsFragment = ShaderChunk.shadowmap_pars_fragment
// three r182+ reads PCF maps through sampler2DShadow, which hides the raw depth the blocker search needs.
const packedDepth = !originalShadowsFragment.includes('sampler2DShadow')
// The last sampler2D overload is the only one before r182, and the BasicShadowMap path after.
const getShadowStart = originalShadowsFragment.lastIndexOf('float getShadow( sampler2D shadowMap')
const frustumTestOpen = 'if ( frustumTest ) {'
const frustumTestIndex = originalShadowsFragment.indexOf(frustumTestOpen, getShadowStart)
const hasShadowIntensity = originalShadowsFragment.slice(getShadowStart, frustumTestIndex).includes('shadowIntensity')
const isKnownShadowChunk = getShadowStart >= 0 && frustumTestIndex >= 0
if (!isKnownShadowChunk) {
  logWarning('SoftShadows: this three version has an unknown shadow shader, so soft shadows are off.')
}

const { renderer, scene, camera } = useTres()
const originalShadowMapType = renderer.shadowMap.type
const isWebGLRenderer = renderer instanceof WebGLRenderer
const switchesToBasicShadowMap = !packedDepth && isWebGLRenderer
let isInjected = false

// three rebuilds a shadow target for a new type only in the frame of the change, which frozen or hidden lights miss.
// A null map makes three build a target for the current type whenever the light next renders.
function setShadowMapType(type: ShadowMapType) {
  if (!(renderer instanceof WebGLRenderer) || renderer.shadowMap.type === type) { return }
  renderer.shadowMap.type = type
  renderer.shadowMap.needsUpdate = true
  scene.value.traverse((object) => {
    const shadow = (object as { shadow?: LightShadow }).shadow
    if (!shadow?.map) { return }
    shadow.map.depthTexture?.dispose()
    shadow.map.dispose()
    shadow.map = null
    shadow.needsUpdate = true
  })
}

function injectSoftShadowsFragment(renderer: TresRenderer, props: SoftShadowsProps) {
  const injectAt = frustumTestIndex + frustumTestOpen.length
  const pcssReturn = hasShadowIntensity
    ? 'return mix( 1.0, PCSS( shadowMap, shadowCoord ), shadowIntensity );'
    : 'return PCSS( shadowMap, shadowCoord );'

  ShaderChunk.shadowmap_pars_fragment = `${originalShadowsFragment.slice(0, injectAt)}\n${pcssReturn}${originalShadowsFragment.slice(injectAt)}`
    .replace('#ifdef USE_SHADOWMAP', `#ifdef USE_SHADOWMAP\n${getPcss(props, packedDepth)}`)

  if (isWebGLRenderer) {
    renderer.shadowMap.enabled = true
  }
  if (switchesToBasicShadowMap) {
    setShadowMapType(BasicShadowMap)
  }
}

function reset(renderer: TresRenderer, scene: Scene, camera: Camera) {
  if (renderer instanceof WebGLRenderer) {
    scene.traverse((object) => {
      if (!('material' in object) || !object.material) { return }
      const materials = (Array.isArray(object.material) ? object.material : [object.material]) as Material[]
      for (const material of materials) {
        renderer.properties.remove(material)
        material.dispose()
        material.needsUpdate = true
      }
    })
    if (renderer.info.programs) {
      renderer.info.programs.length = 0
    }
  }
  renderer.compile(scene, camera)
}

onUnmounted(() => {
  if (!isInjected) { return }
  ShaderChunk.shadowmap_pars_fragment = originalShadowsFragment
  // A type other than Basic means TresCanvas changed shadowMapType after mount, so that newer type stays.
  if (switchesToBasicShadowMap && renderer.shadowMap.type === BasicShadowMap) {
    setShadowMapType(originalShadowMapType)
  }
  if (camera.value) {
    reset(renderer, scene.value, camera.value)
  }
})

watch(props, () => {
  if (isKnownShadowChunk && camera.value) {
    injectSoftShadowsFragment(renderer, props)
    isInjected = true
    reset(renderer, scene.value, camera.value)
  }
}, { immediate: true })
</script>

<template>
  <TresGroup />
</template>
