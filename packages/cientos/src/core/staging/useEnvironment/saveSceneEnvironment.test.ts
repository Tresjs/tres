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
  assert.equal(scene.backgroundRotation, userRotation)
  assert.equal(scene.environmentIntensity, 0.3)
})

it('puts back a background that was cleared, and keeps a texture that something else set', () => {
  const scene = new Scene()
  const userBackground = new Color('red')
  scene.background = userBackground

  const restore = saveSceneEnvironment(scene)
  const [own, foreign] = [new Texture(), new Texture()]
  scene.background = null
  scene.environment = foreign
  restore([own])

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
