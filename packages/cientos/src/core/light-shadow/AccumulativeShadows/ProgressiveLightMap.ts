// Imports nothing from `three/webgpu`: the root entry reaches this file.
import type { TresRenderer } from '@tresjs/core'
// `RenderTarget` must stay a type-only import: three exports the class only from r155, and the root entry supports r133.
import type { Camera, Group, Light, Material, Mesh, RenderTarget, RenderTargetOptions, Scene, WebGLRenderTarget } from 'three'
import { Color, HalfFloatType, NearestFilter } from 'three'
import type { LightMapMaterial, LightMapMaterialFactory } from './props'

function isLight(object: any): object is Light {
  return object.isLight
}

function isGeometry(object: any): object is Mesh {
  return !!object.geometry
}

export interface ProgressiveLightMapOptions extends LightMapMaterialFactory {
  createTarget: (size: number, options: RenderTargetOptions) => RenderTarget
  /** Whether the materials run on `WebGPURenderer` (node materials) or on `WebGLRenderer` (GLSL). */
  forWebGPURenderer: boolean
}

// Far more than the passes of one frame, and low enough to limit the keys that three keeps.
const PASS_CAMERA_NAMES = 1000

// `backgroundNode` and `environmentNode` exist only for `WebGPURenderer`.
type BakeScene = Scene & { backgroundNode?: unknown, environmentNode?: unknown }

// NOTE: Based on "Progressive Light Map Accumulator", by [zalo](https://github.com/zalo/)
export class ProgressiveLightMap {
  private readonly progressiveLightMap1: RenderTarget
  private readonly progressiveLightMap2: RenderTarget
  private latestTarget: RenderTarget
  private readonly discardMat: Material
  private readonly targetMat: LightMapMaterial
  private readonly forWebGPURenderer: boolean
  private object: Mesh | null = null
  private lightsGroup: Group | null = null
  private buffer1Active = false
  private passCount = 0
  private lights: { object: Light, intensity: number, layers: number }[] = []
  private meshes: { object: Mesh, material: Material | Material[] }[] = []

  constructor(
    private readonly renderer: TresRenderer,
    private readonly scene: BakeScene,
    res: number,
    { createTarget, createLightMapMaterial, createDiscardMaterial, forWebGPURenderer }: ProgressiveLightMapOptions,
  ) {
    const textureParams = {
      type: HalfFloatType,
      magFilter: NearestFilter,
      minFilter: NearestFilter,
    }
    this.progressiveLightMap1 = createTarget(res, textureParams)
    this.progressiveLightMap2 = createTarget(res, textureParams)
    this.latestTarget = this.progressiveLightMap2

    this.discardMat = createDiscardMaterial()
    this.targetMat = createLightMapMaterial(this.progressiveLightMap1.texture)
    this.forWebGPURenderer = forWebGPURenderer
  }

  // The renderer type is a union, so its parameter types intersect. Both renderers accept either target class.
  private setTarget(target: RenderTarget | null) {
    this.renderer.setRenderTarget(target as WebGLRenderTarget | null)
  }

  /** The lightmap that the last pass drew. */
  get latestMap() { return this.latestTarget.texture }

  clear() {
    const clearColor = this.renderer.getClearColor(new Color() as Parameters<TresRenderer['getClearColor']>[0])
    const clearAlpha = this.renderer.getClearAlpha()
    const initialTarget = this.renderer.getRenderTarget()
    this.renderer.setClearColor('black', 1)
    this.setTarget(this.progressiveLightMap1)
    this.renderer.clear()
    this.setTarget(this.progressiveLightMap2)
    this.renderer.clear()
    this.setTarget(initialTarget)
    this.renderer.setClearColor(clearColor, clearAlpha)
  }

  /** Runs `passes` with only the accumulative lights on and all meshes set to cast shadows without drawing. */
  bake(passes: () => void) {
    this.prepare()
    try {
      passes()
    }
    finally {
      this.finish()
    }
  }

  private prepare() {
    // Collects on each bake: a mesh that loads later and keeps its material draws a hard black shape into the lightmap.
    this.lights = []
    this.meshes = []
    this.scene.traverse((object) => {
      if (object === this.lightsGroup) { return false }
      if (isGeometry(object)) {
        this.meshes.push({ object, material: object.material })
      }
      else if (isLight(object)) {
        this.lights.push({ object, intensity: object.intensity, layers: object.layers.mask })
      }
    })

    // WebGPURenderer reads the intensity once per frame, so 0 also makes the main render dark.
    // WebGLRenderer must see the lights, or the bake uses up `shadowMap.needsUpdate` without their shadow maps.
    this.lights.forEach(({ object }) => {
      if (this.forWebGPURenderer) { object.layers.mask = 0 }
      else { object.intensity = 0 }
    })
    this.meshes.forEach(mesh => (mesh.object.material = this.discardMat))
    if (this.lightsGroup) { this.lightsGroup.visible = true }
  }

  private finish() {
    this.lights.forEach(({ object, intensity, layers }) => {
      object.intensity = intensity
      object.layers.mask = layers
    })
    this.meshes.forEach(mesh => (mesh.object.material = mesh.material))
    if (this.lightsGroup) { this.lightsGroup.visible = false }
  }

  configure(object: Mesh, lightsGroup: Group) {
    this.object = object
    this.lightsGroup = lightsGroup
  }

  // WebGPURenderer draws a shadow map once per camera and frame, so each pass needs a camera of its own.
  // three r174 to r185 compare the cameras by their string value, so that must differ too.
  private createPassCamera(camera: Camera): Camera {
    this.passCount = (this.passCount + 1) % PASS_CAMERA_NAMES
    const name = `AccumulativeShadows pass ${this.passCount}`
    return Object.assign(Object.create(camera), { toString: () => name })
  }

  /** Renders one pass. Call it inside `bake`. */
  update(camera: Camera, blendWindow = 100) {
    if (!this.object) { return }
    const { renderer, scene, targetMat } = this
    targetMat.averagingWindow = blendWindow
    this.object.material = targetMat
    // A pass cannot read the target that it draws into, so the two targets alternate.
    const activeMap = this.buffer1Active ? this.progressiveLightMap1 : this.progressiveLightMap2
    const inactiveMap = this.buffer1Active ? this.progressiveLightMap2 : this.progressiveLightMap1
    targetMat.previousMap = inactiveMap.texture
    this.buffer1Active = !this.buffer1Active

    // The environment also lights the Lambert material, so it makes the lightmap too bright.
    const { background, environment, backgroundNode, environmentNode } = scene
    const initialTarget = renderer.getRenderTarget()
    const passCamera = this.forWebGPURenderer ? this.createPassCamera(camera) : camera

    try {
      scene.background = null
      scene.environment = null
      if (backgroundNode) { scene.backgroundNode = null }
      if (environmentNode) { scene.environmentNode = null }
      this.setTarget(activeMap)
      renderer.render(scene, passCamera)
      this.latestTarget = activeMap
    }
    finally {
      this.setTarget(initialTarget)
      scene.background = background
      scene.environment = environment
      if (backgroundNode) { scene.backgroundNode = backgroundNode }
      if (environmentNode) { scene.environmentNode = environmentNode }
    }
  }

  dispose() {
    this.progressiveLightMap1.dispose()
    this.progressiveLightMap2.dispose()
    this.discardMat.dispose()
    this.targetMat.dispose()
  }
}
