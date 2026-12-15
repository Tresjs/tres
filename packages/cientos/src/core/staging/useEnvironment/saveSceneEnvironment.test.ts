import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- `test:ci` runs `node --test`, and this package has no vitest
import { it } from 'node:test'
import { Color, Euler, Scene, Texture } from 'three'
import { saveSceneEnvironment } from './saveSceneEnvironment.ts'

it('puts back the values that the scene had before', () => {
  const scene = new Scene()
  const [userEnvironment, userBackground, userRotation] = [new Texture(), new Color('red'), new Euler(1, 2, 3)]
  Object.assign(scene, {
    environment: userEnvironment,
    background: userBackground,
    backgroundRotation: userRotation,
    environmentIntensity: 0.3,
  })

  const restore = saveSceneEnvironment(scene)
  const own = new Texture()
  Object.assign(scene, {
    environment: own,
    background: own,
    backgroundRotation: new Euler(),
    environmentIntensity: 2,
  })
  restore([own])

  assert.equal(scene.environment, userEnvironment)
  assert.equal(scene.background, userBackground)
  assert.deepEqual(scene.backgroundRotation.toArray(), userRotation.toArray())
  assert.equal(scene.environmentIntensity, 0.3)
})

it('puts back a background that it cleared, and keeps a texture that something else set', () => {
  const scene = new Scene()
  const userBackground = new Color('red')
  scene.background = userBackground

  const restore = saveSceneEnvironment(scene)
  const [own, foreign] = [new Texture(), new Texture()]
  scene.background = null
  scene.environment = foreign
  restore([own], true)

  assert.equal(scene.background, userBackground)
  assert.equal(scene.environment, foreign)
})

it('gives the saved values to the next owner when two owners overlap', () => {
  const scene = new Scene()
  const userBackground = new Color('red')
  scene.background = userBackground
  scene.environmentIntensity = 0.3
  const [first, second] = [new Texture(), new Texture()]

  const restoreFirst = saveSceneEnvironment(scene)
  Object.assign(scene, { environment: first, background: first, environmentIntensity: 1 })
  const restoreSecond = saveSceneEnvironment(scene)
  Object.assign(scene, { environment: second, background: second, environmentIntensity: 2 })

  restoreFirst([first])
  assert.equal(scene.environment, second)
  assert.equal(scene.background, second)
  assert.equal(scene.environmentIntensity, 2)

  restoreSecond([second])
  assert.equal(scene.environment, null)
  assert.equal(scene.background, userBackground)
  assert.equal(scene.environmentIntensity, 0.3)
})

it('takes its own texture off the scene while the next owner still loads', () => {
  const scene = new Scene()
  const own = new Texture()
  const restoreFirst = saveSceneEnvironment(scene)
  Object.assign(scene, { environment: own, background: own })
  saveSceneEnvironment(scene)

  restoreFirst([own])
  assert.equal(scene.environment, null)
  assert.equal(scene.background, null)
})

it('keeps a null that the user set while mounted', () => {
  const scene = new Scene()
  Object.assign(scene, { environment: new Texture(), background: new Color('red') })

  const restore = saveSceneEnvironment(scene)
  const own = new Texture()
  Object.assign(scene, { environment: null, background: null })
  restore([own])

  assert.equal(scene.environment, null)
  assert.equal(scene.background, null)
})

it('puts back the rotation values when the caller changed the scene\'s own Euler in place', () => {
  const scene = new Scene()
  scene.backgroundRotation.set(1, 2, 3)
  scene.environmentRotation.set(1, 2, 3)

  const restore = saveSceneEnvironment(scene)
  scene.backgroundRotation.set(4, 5, 6)
  scene.environmentRotation.set(4, 5, 6)
  restore([])

  assert.deepEqual(scene.backgroundRotation.toArray(), [1, 2, 3, 'XYZ'])
  assert.deepEqual(scene.environmentRotation.toArray(), [1, 2, 3, 'XYZ'])
})

it('does not give a disposed texture back to any later owner', () => {
  const scene = new Scene()
  const userEnvironment = new Texture()
  scene.environment = userEnvironment
  const [first, second, third] = [new Texture(), new Texture(), new Texture()]

  const restoreFirst = saveSceneEnvironment(scene)
  scene.environment = first
  const restoreSecond = saveSceneEnvironment(scene)
  const restoreThird = saveSceneEnvironment(scene)

  restoreFirst([first])
  scene.environment = second
  restoreSecond([second])
  scene.environment = third
  restoreThird([third])

  assert.equal(scene.environment, userEnvironment)
})

it('keeps the background null of a later owner on the scene', () => {
  const scene = new Scene()
  scene.background = new Color('red')
  const [first, second] = [new Texture(), new Texture()]

  const restoreFirst = saveSceneEnvironment(scene)
  Object.assign(scene, { environment: first, background: null })
  saveSceneEnvironment(scene)
  scene.environment = second
  restoreFirst([first], true)

  assert.equal(scene.background, null)
})

it('passes a background clear to the next owner, so the last one to leave restores it', () => {
  const scene = new Scene()
  const userBackground = new Color('red')
  scene.background = userBackground
  const first = new Texture()

  const restoreFirst = saveSceneEnvironment(scene)
  Object.assign(scene, { environment: first, background: null })
  const restoreSecond = saveSceneEnvironment(scene)
  restoreFirst([first], true)
  restoreSecond([])

  assert.equal(scene.background, userBackground)
})
