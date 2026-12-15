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
// so the first owner to leave hands its saved values to the next owner.
export function saveSceneEnvironment(scene: Scene) {
  const stack = savedByScene.get(scene) ?? []
  savedByScene.set(scene, stack)

  const saved = {} as SceneEnvironment
  for (const key of [...TEXTURE_KEYS, ...SETTING_KEYS]) { copy(scene, saved, key) }
  stack.push(saved)

  return (ownTextures: Texture[]) => {
    const isOwn = (value: unknown) => ownTextures.some(texture => toRaw(texture) === toRaw(value))
    const index = stack.indexOf(saved)
    const next = stack[index + 1]
    const restoreInto = next ?? scene
    stack.splice(index, 1)

    for (const key of SETTING_KEYS) { copy(saved, restoreInto, key) }
    for (const key of TEXTURE_KEYS) {
      if (restoreInto[key] === null || isOwn(restoreInto[key])) { copy(saved, restoreInto, key) }
      if (next && isOwn(scene[key])) { copy(saved, scene, key) }
    }
  }
}
