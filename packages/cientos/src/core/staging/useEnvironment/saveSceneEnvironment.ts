import { Euler } from 'three'
import { toRaw } from 'vue'
import type { Scene, Texture } from 'three'

const TEXTURE_KEYS = ['environment', 'background'] as const
const SETTING_KEYS = [
  'environmentIntensity',
  'environmentRotation',
  'backgroundBlurriness',
  'backgroundIntensity',
  'backgroundRotation',
] as const

type SceneEnvironment = Pick<Scene, typeof TEXTURE_KEYS[number] | typeof SETTING_KEYS[number]>

const savedByScene = new WeakMap<Scene, SceneEnvironment[]>()

function copy<K extends keyof SceneEnvironment>(from: SceneEnvironment, to: SceneEnvironment, key: K) {
  to[key] = from[key]
}

// <Suspense> sets up the next <Environment> before it unmounts the previous one,
// so the first owner to leave hands its saved values to the later owners.
export function saveSceneEnvironment(scene: Scene) {
  const stack = savedByScene.get(scene) ?? []
  savedByScene.set(scene, stack)

  const saved = {} as SceneEnvironment
  for (const key of [...TEXTURE_KEYS, ...SETTING_KEYS]) { copy(scene, saved, key) }
  // Clone the rotations, because the caller can pass the scene's own Euler and change it in place.
  if (saved.environmentRotation instanceof Euler) { saved.environmentRotation = saved.environmentRotation.clone() }
  if (saved.backgroundRotation instanceof Euler) { saved.backgroundRotation = saved.backgroundRotation.clone() }
  stack.push(saved)

  return (ownTextures: Texture[], clearedBackground = false) => {
    const isOwn = (value: unknown) => ownTextures.some(texture => toRaw(texture) === toRaw(value))
    const index = stack.indexOf(saved)
    stack.splice(index, 1)
    const later = stack.slice(index)

    for (const key of SETTING_KEYS) { copy(saved, later[0] ?? scene, key) }
    for (const target of [...later, scene]) {
      // While a later owner is mounted, a null background on the scene is its own.
      const ownsNull = clearedBackground && (target !== scene || later.length === 0)
      if (isOwn(target.environment)) { copy(saved, target, 'environment') }
      if (isOwn(target.background) || (ownsNull && target.background === null)) { copy(saved, target, 'background') }
    }
  }
}
