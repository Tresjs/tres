import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- `test:ci` runs `node --test`, and this package has no vitest
import { it } from 'node:test'
import { MeshStandardMaterial, Texture } from 'three'
import { keyProgramByEnvMap } from './keyProgramByEnvMap.ts'

it('equal materials get a different key for a different envMap, and the same key for the same one', () => {
  const [first, second] = [new Texture(), new Texture()]
  const a = new MeshStandardMaterial({ envMap: first })
  const b = new MeshStandardMaterial({ envMap: second })
  assert.equal(a.customProgramCacheKey(), b.customProgramCacheKey())

  keyProgramByEnvMap(a)
  keyProgramByEnvMap(b)
  assert.notEqual(a.customProgramCacheKey(), b.customProgramCacheKey())

  b.envMap = first
  assert.equal(a.customProgramCacheKey(), b.customProgramCacheKey())
})

it('keeps the key that the material already has and adds the envMap only once', () => {
  const envMap = new Texture()
  const material = new MeshStandardMaterial({ envMap })
  material.customProgramCacheKey = () => 'custom-'

  keyProgramByEnvMap(material)
  keyProgramByEnvMap(material)
  assert.equal(material.customProgramCacheKey(), `custom-${envMap.uuid}`)
})

it('keys a clone of a keyed material, and compiles it again', () => {
  const material = new MeshStandardMaterial({ envMap: new Texture() })
  keyProgramByEnvMap(material)

  const clone = material.clone()
  const { version } = clone
  assert.notEqual(clone.customProgramCacheKey(), material.customProgramCacheKey())

  keyProgramByEnvMap(clone)
  assert.equal(clone.customProgramCacheKey(), material.customProgramCacheKey())
  assert.equal(clone.version, version + 1)

  keyProgramByEnvMap(clone)
  assert.equal(clone.version, version + 1)
})
