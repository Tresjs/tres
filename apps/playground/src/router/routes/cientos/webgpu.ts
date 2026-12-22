// Smoke tests for `@tresjs/cientos/webgpu`. Most pages cover exported components that have no GLSL
// but may still depend on WebGL renderer behavior. The "not exported yet" pages import a left-out
// component from the root entry to see how it behaves. Each page lists what must look right.
export const webgpuRoutes = [
  {
    path: '/cientos/webgpu/stats-gl',
    name: 'StatsGl (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/StatsGlDemo.vue'),
  },
  {
    path: '/cientos/webgpu/mask',
    name: 'Mask (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/MaskDemo.vue'),
  },
  {
    path: '/cientos/webgpu/smoke',
    name: 'Smoke (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/SmokeDemo.vue'),
  },
  {
    path: '/cientos/webgpu/decal',
    name: 'Decal (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/DecalDemo.vue'),
  },
  {
    path: '/cientos/webgpu/marching-cubes',
    name: 'MarchingCubes (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/MarchingCubesDemo.vue'),
  },
  {
    path: '/cientos/webgpu/text-3d',
    name: 'Text3D (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/Text3DDemo.vue'),
  },
  {
    path: '/cientos/webgpu/animated-sprite',
    name: 'AnimatedSprite (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/AnimatedSpriteDemo.vue'),
  },
  {
    path: '/cientos/webgpu/grid',
    name: 'Grid (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/GridDemo.vue'),
  },
  {
    path: '/cientos/webgpu/holographic-material',
    name: 'HolographicMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/HolographicMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/mesh-discard-material',
    name: 'MeshDiscardMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/MeshDiscardMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/mesh-portal-material',
    name: 'MeshPortalMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/MeshPortalMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/contact-shadows',
    name: 'ContactShadows (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/ContactShadowsDemo.vue'),
  },
  {
    path: '/cientos/webgpu/mesh-transmission-material',
    name: 'MeshTransmissionMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/MeshTransmissionMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/mesh-reflection-material',
    name: 'MeshReflectionMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/MeshReflectionMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/mesh-wobble-material',
    name: 'MeshWobbleMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/MeshWobbleMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/point-material',
    name: 'PointMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/PointMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/mesh-glass-material',
    name: 'MeshGlassMaterial (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/MeshGlassMaterialDemo.vue'),
  },
  {
    path: '/cientos/webgpu/stars',
    name: 'Stars (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/StarsDemo.vue'),
  },
  {
    path: '/cientos/webgpu/precipitation',
    name: 'Precipitation (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/PrecipitationDemo.vue'),
  },
  {
    path: '/cientos/webgpu/html',
    name: 'Html (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/HtmlDemo.vue'),
  },
  {
    path: '/cientos/webgpu/image',
    name: 'Image (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/ImageDemo.vue'),
  },
  {
    path: '/cientos/webgpu/outline',
    name: 'Outline (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/OutlineDemo.vue'),
  },
  {
    path: '/cientos/webgpu/sparkles',
    name: 'Sparkles (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/SparklesDemo.vue'),
  },
  {
    path: '/cientos/webgpu/accumulative-shadows',
    name: 'AccumulativeShadows (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/AccumulativeShadowsDemo.vue'),
  },
  {
    path: '/cientos/webgpu/bake-shadows',
    name: 'BakeShadows (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/BakeShadowsDemo.vue'),
  },
  {
    path: '/cientos/webgpu/soft-shadows',
    name: 'SoftShadows (WebGPU, TSL port)',
    component: () => import('@/pages/cientos/webgpu/SoftShadowsDemo.vue'),
  },
  {
    path: '/cientos/webgpu/stage',
    name: 'Stage (WebGPU, TSL shadows)',
    component: () => import('@/pages/cientos/webgpu/StageDemo.vue'),
  },
  {
    path: '/cientos/webgpu/cube-camera',
    name: 'CubeCamera (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/CubeCameraDemo.vue'),
  },
  {
    path: '/cientos/webgpu/fbo',
    name: 'Fbo (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/FboDemo.vue'),
  },
  {
    path: '/cientos/webgpu/environment',
    name: 'Environment (WebGPU)',
    component: () => import('@/pages/cientos/webgpu/EnvironmentDemo.vue'),
  },
]
