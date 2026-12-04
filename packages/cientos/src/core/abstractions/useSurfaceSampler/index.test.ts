import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
} from 'three'
import { effectScope, nextTick, shallowReactive } from 'vue'
import type { EffectScope } from 'vue'
import { useSurfaceSampler } from '.'
import type { SurfaceSamplerOptions, TransformFn } from '.'

// A 1x1 plane in the XY plane. Non-indexed, so the sampler does not warn and
// vertices 0-2 form the first triangle (y >= x) and 3-5 the second (y <= x).
function createPlane() {
  const geometry = new PlaneGeometry(1, 1).toNonIndexed()
  return new Mesh(geometry, new MeshBasicMaterial())
}

function createInstances(count: number) {
  return new InstancedMesh(new PlaneGeometry(), new MeshBasicMaterial(), count)
}

function positionsOf(array: ArrayLike<number>) {
  const positions: Vector3[] = []
  const matrix = new Matrix4()
  for (let i = 0; i < array.length / 16; i++) {
    matrix.fromArray(array, i * 16)
    positions.push(new Vector3().setFromMatrixPosition(matrix))
  }
  return positions
}

function expectOnPlane(positions: Vector3[]) {
  for (const p of positions) {
    expect(Math.abs(p.x)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(p.y)).toBeLessThanOrEqual(0.5)
    expect(p.z).toBeCloseTo(0)
  }
}

let scope: EffectScope | undefined

function setup(options: SurfaceSamplerOptions) {
  scope = effectScope()
  return scope.run(() => useSurfaceSampler(options))!
}

afterEach(() => {
  scope?.stop()
  scope = undefined
})

describe('useSurfaceSampler', () => {
  it('samples `count` points on the mesh surface at setup', () => {
    const { buffer } = setup({ mesh: createPlane(), count: 8 })

    expect(buffer.value.count).toBe(8)
    expect(buffer.value.array).toHaveLength(8 * 16)
    expect(buffer.value.version).toBeGreaterThan(0)
    expectOnPlane(positionsOf(buffer.value.array))
  })

  it('takes 16 samples when count is omitted', () => {
    const { buffer } = setup({ mesh: createPlane() })

    expect(buffer.value.count).toBe(16)
  })

  it('keeps an explicit count of 0', () => {
    const transform = vi.fn()
    const { buffer } = setup({ mesh: createPlane(), count: 0, transform })

    expect(buffer.value.count).toBe(0)
    expect(transform).not.toHaveBeenCalled()
  })

  it('does not sample until a mesh is assigned', async () => {
    const options = shallowReactive<SurfaceSamplerOptions>({ count: 4 })
    const { buffer } = setup(options)

    expect(buffer.value.version).toBe(0)

    options.mesh = createPlane()
    await nextTick()

    expect(buffer.value.version).toBeGreaterThan(0)
    expectOnPlane(positionsOf(buffer.value.array))
  })

  it('resizes the buffer and re-samples when count changes', async () => {
    const options = shallowReactive<SurfaceSamplerOptions>({ mesh: createPlane(), count: 2 })
    const { buffer } = setup(options)
    const first = buffer.value

    options.count = 5
    await nextTick()

    expect(buffer.value).not.toBe(first)
    expect(buffer.value.count).toBe(5)
    expectOnPlane(positionsOf(buffer.value.array))
  })

  it('writes the samples into the instanced mesh', () => {
    const instanceMesh = createInstances(6)
    const { buffer } = setup({ mesh: createPlane(), count: 6, instanceMesh })

    expect(instanceMesh.instanceMatrix.version).toBeGreaterThan(0)
    const matrix = new Matrix4()
    for (let i = 0; i < 6; i++) {
      instanceMesh.getMatrixAt(i, matrix)
      expect(matrix.toArray()).toEqual(Array.from(buffer.value.array.slice(i * 16, i * 16 + 16)))
    }
  })

  it('re-samples into an instanced mesh assigned later', async () => {
    const options = shallowReactive<SurfaceSamplerOptions>({ mesh: createPlane(), count: 3 })
    setup(options)
    const instanceMesh = createInstances(3)

    options.instanceMesh = instanceMesh
    await nextTick()

    expect(instanceMesh.instanceMatrix.version).toBeGreaterThan(0)
  })

  it('uses the weight attribute and re-samples when it changes', async () => {
    const mesh = createPlane()
    // Only the first triangle (y >= x) has weight.
    mesh.geometry.setAttribute('density', new BufferAttribute(new Float32Array([1, 1, 1, 0, 0, 0]), 1))
    const options = shallowReactive<SurfaceSamplerOptions>({ mesh, count: 64, weight: 'density' })
    const { buffer } = setup(options)

    for (const p of positionsOf(buffer.value.array)) {
      expect(p.y).toBeGreaterThanOrEqual(p.x - 1e-6)
    }

    const version = buffer.value.version
    options.weight = undefined
    await nextTick()

    expect(buffer.value.version).toBeGreaterThan(version)
    // Without weights both triangles are sampled.
    expect(positionsOf(buffer.value.array).some(p => p.y < p.x)).toBe(true)
  })

  it('calls transform once per sample with the sampled mesh', () => {
    const mesh = createPlane()
    const transform = vi.fn<TransformFn>(({ dummy, position }) => {
      dummy.position.copy(position)
      dummy.scale.setScalar(2)
    })
    const { buffer } = setup({ mesh, count: 4, transform })

    expect(transform).toHaveBeenCalledTimes(4)
    transform.mock.calls.forEach(([payload, i], call) => {
      expect(i).toBe(call)
      expect(payload.sampledMesh).toBe(mesh)
      expect(payload.dummy).toBeDefined()
      expect(payload.position).toBeInstanceOf(Vector3)
      expect(payload.normal).toBeInstanceOf(Vector3)
      expect(payload.color).toBeDefined()
    })

    const scale = new Vector3().setFromMatrixScale(new Matrix4().fromArray(buffer.value.array, 0))
    expect(scale.x).toBeCloseTo(2)
  })

  it('reads transform once at setup', async () => {
    const transform = vi.fn()
    const options = shallowReactive<SurfaceSamplerOptions>({ mesh: createPlane(), count: 2, transform })
    setup(options)

    const replacement = vi.fn()
    options.transform = replacement
    options.count = 3
    await nextTick()

    expect(replacement).not.toHaveBeenCalled()
    expect(transform).toHaveBeenCalledTimes(2 + 3)
  })

  it('does not react to changes on a plain options object', async () => {
    const options: SurfaceSamplerOptions = { mesh: createPlane(), count: 2 }
    const { buffer } = setup(options)

    options.count = 5
    await nextTick()

    expect(buffer.value.count).toBe(2)
  })

  it('stops re-sampling once its scope is disposed', async () => {
    const options = shallowReactive<SurfaceSamplerOptions>({ mesh: createPlane(), count: 2 })
    const { buffer } = setup(options)

    scope!.stop()
    options.count = 5
    await nextTick()

    expect(buffer.value.count).toBe(2)
  })
})
