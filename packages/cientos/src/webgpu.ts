/**
 * `@tresjs/cientos/webgpu`: the components that work under `WebGPURenderer`.
 *
 * A component that writes GLSL (alone or with a render target) or calls WebGL-only renderer APIs
 * is left out until its TSL port lands here with the same name and props. Importing it from this
 * entry then fails at build time and names the component, instead of rendering wrong at runtime.
 * Render targets alone are fine: `WebGLRenderTarget` and `WebGLCubeRenderTarget` hold no WebGL
 * code, and WebGPURenderer renders into them. Create a cube target with `createCubeRenderTarget`
 * (`src/utils`), or the WebGL2 fallback of WebGPURenderer leaves it black.
 *
 * `scripts/check-entries.mjs` lists the left-out names and fails the build when a root export is
 * in neither place.
 */

export {
  Align,
  Billboard,
  CameraShake,
  Decal,
  DecalDebugUI,
  Edges,
  ensureTextureNames,
  Fit,
  getTextureAspect,
  getTextureName,
  invalidateDecalGeometry,
  Levioso,
  Mask,
  Sampler,
  ScreenSizer,
  ScreenSpace,
  useDecalEditor,
  useMask,
} from './core/abstractions'
export type {
  AlignCallbackOptions,
  AlignProps,
  DecalEditorSession,
  DecalEntry,
  DecalEntryActions,
  DecalImperativeApi,
  DecalJsonEntry,
  DecalLayout,
  EditMode,
} from './core/abstractions'
export * from './core/abstractions/Instances'
export { default as Outline } from './core/abstractions/Outline/webgpu.vue'
export * from './core/abstractions/useSurfaceSampler'
export * from './core/controls'
export * from './core/debug-performance'
export { BakeShadows, CircleShadow, RandomizedLights } from './core/light-shadow'
export { default as AccumulativeShadows } from './core/light-shadow/AccumulativeShadows/webgpu.vue'
export { default as ContactShadows } from './core/light-shadow/ContactShadows/webgpu.vue'
export { default as SoftShadows } from './core/light-shadow/SoftShadows/webgpu.vue'

export * from './core/loaders'
export { default as HolographicMaterial } from './core/materials/holographicMaterial/webgpu.vue'
export { default as MeshDiscardMaterial } from './core/materials/meshDiscardMaterial/webgpu.vue'
export { default as MeshGlassMaterial } from './core/materials/meshGlassMaterial/webgpu.vue'
export { default as MeshPortalMaterial } from './core/materials/meshPortalMaterial/webgpu.vue'
export { default as MeshReflectionMaterial } from './core/materials/meshReflectionMaterial/webgpu.vue'
export { default as MeshTransmissionMaterial } from './core/materials/meshTransmissionMaterial/webgpu.vue'
export { default as MeshWobbleMaterial } from './core/materials/meshWobbleMaterial/webgpu.vue'
export { default as PointMaterial } from './core/materials/pointMaterial/webgpu.vue'
export * from './core/miscellaneous'
export {
  AnimatedSprite,
  CubeCamera,
  GradientTexture,
  MarchingCube,
  MarchingCubes,
  MarchingPlane,
  Text3D,
} from './core/objects'
export { default as Html } from './core/objects/Html/webgpu.vue'
export { default as Image } from './core/objects/Image/webgpu.vue'
export * from './core/objects/useFBO/useFBO.webgpu'
export { default as Fbo } from './core/objects/useFBO/webgpu.vue'

export {
  Box,
  Circle,
  Cone,
  Cylinder,
  Dodecahedron,
  Icosahedron,
  Octahedron,
  Plane,
  Ring,
  RoundedBox,
  RoundedPlane,
  ScreenQuad,
  Sphere,
  Superformula,
  Tetrahedron,
  Torus,
  TorusKnot,
  Tube,
} from './core/shapes'
export { default as Grid } from './core/shapes/Grid/webgpu.vue'

export { Backdrop, Environment, Lightformer, Smoke } from './core/staging'
export { default as Precipitation } from './core/staging/Precipitation/webgpu.vue'
export { default as Sparkles } from './core/staging/Sparkles/webgpu.vue'
export { default as Stage } from './core/staging/Stage/webgpu.vue'
export { default as Stars } from './core/staging/Stars/webgpu.vue'

export * from './core/staging/useEnvironment'

export * from './utils'
