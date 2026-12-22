import type { Light, LightShadow, Object3D } from 'three'

export type ShadowCastingLight = Light & { shadow: LightShadow }

export const shadowCastingLights = (scene: Object3D) => {
  const lights: ShadowCastingLight[] = []
  scene.traverse((object) => {
    const light = object as Partial<ShadowCastingLight>
    if (light.isLight && light.castShadow && light.shadow) {
      lights.push(light as ShadowCastingLight)
    }
  })
  return lights
}
