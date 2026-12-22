import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- `test:ci` runs `node --test`, and this package has no vitest
import { it } from 'node:test'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import EnvironmentScene from './EnvironmentScene.ts'

const createMesh = () => new Mesh(new BoxGeometry(), new MeshBasicMaterial())

it('disposes every mesh, nested ones too, and leaves the virtual scene empty', () => {
  const scene = new EnvironmentScene()
  const meshes = [createMesh(), createMesh(), createMesh()]
  const group = new Group().add(meshes[2])
  scene.add(meshes[0], meshes[1], group)

  const disposed: string[] = []
  for (const { geometry, material } of meshes) {
    geometry.addEventListener('dispose', () => disposed.push(geometry.uuid))
    material.addEventListener('dispose', () => disposed.push(material.uuid))
  }

  scene.dispose()

  assert.deepEqual(disposed.sort(), meshes.flatMap(mesh => [mesh.geometry.uuid, mesh.material.uuid]).sort())
  assert.equal(scene.virtualScene.children.length, 0)
})

it('can be disposed twice', () => {
  const scene = new EnvironmentScene()
  scene.add(createMesh())
  scene.dispose()
  assert.doesNotThrow(() => scene.dispose())
})
