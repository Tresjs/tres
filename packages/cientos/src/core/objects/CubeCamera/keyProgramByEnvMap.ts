import type { Material, Texture } from 'three'

export interface MaterialWithEnvMap extends Material {
  envMap: Texture | null
}

const keyedMaterials = new WeakSet<Material>()

// WebGPURenderer compiles the PMREM of `envMap` into the program, but its cache key ignores which texture it is.
// Without the uuid, equal materials in two CubeCameras share one reflection, and a new texture has no effect.
export function keyProgramByEnvMap(material: MaterialWithEnvMap) {
  if (keyedMaterials.has(material)) { return }
  keyedMaterials.add(material)
  const getKey = material.customProgramCacheKey
  material.customProgramCacheKey = () => `${getKey.call(material)}${material.envMap?.uuid}`
  material.needsUpdate = true
}
