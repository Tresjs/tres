---
title: Sampler
description: Distribute instances on mesh surfaces using MeshSurfaceSampler.
---

::SceneControlsWrapper
  ::AbstractionsSampler
  ::
::

Declarative abstraction around MeshSurfaceSampler & InstancedMesh. It samples points from the passed mesh and transforms an InstancedMesh's matrix to distribute instances on the points.

## Usage

```vue{2,11-20}
<script setup lang="ts">
import { OrbitControls, Sampler } from '@tresjs/cientos'
import { TresCanvas } from '@tresjs/core'
</script>

<template>
  <TresCanvas clear-color="#82DBC5">
    <TresPerspectiveCamera :position="[0, 0.5, 5]" />
    <OrbitControls />

    <Sampler :count="50">
      <TresMesh>
        <TresTorusGeometry />
      </TresMesh>

      <TresInstancedMesh :args="[null!, null!, 1000]">
        <TresBoxGeometry :args="[0.1, 0.1, 0.1]" />
        <TresMeshNormalMaterial />
      </TresInstancedMesh>
    </Sampler>
    <TresGridHelper :args="[10, 10]" />
  </TresCanvas>
</template>

```

## Props

| Props        | Description                                                        |
|--------------|--------------------------------------------------------------------|
| mesh         | **Mesh** Surface mesh from which to sample                         |
| count        | **Number** Number of samples                                       |
| instanceMesh | **InstanceMesh** InstanceMesh to scatter                           |
| weight       | **String** A vertex attribute to be used as a weight when sampling |
| transform    | **Function** A function that can be used as a custom sampling      |

## useSurfaceSampler

A hook to obtain the result of the <Sampler /> as a buffer. Useful for driving anything other than InstancedMesh via the Sampler.

It takes a single options object with the same fields as the `<Sampler />` props. `count` defaults to 16 when omitted.

- To re-sample when `mesh`, `count`, `instanceMesh` or `weight` change after setup, pass a `shallowReactive` object and assign the new values on it.
- A plain object is read at setup only: use it for values that are already set and never change.
- `transform` is always read once, at setup.
- Avoid `reactive`, which would deep-proxy the Three.js objects.

```vue{2,9,16}
<script setup lang="ts">
import { OrbitControls, useSurfaceSampler } from '@tresjs/cientos'
import type { SurfaceSamplerOptions } from '@tresjs/cientos'
import { TresCanvas } from '@tresjs/core'
import { ref, shallowReactive, watchEffect } from 'vue'

const torusRef = ref()
const instancesRef = ref()

const samplerOptions = shallowReactive<SurfaceSamplerOptions>({ count: 50, weight: 'color' })

watchEffect(() => {
  samplerOptions.mesh = torusRef.value
  samplerOptions.instanceMesh = instancesRef.value
})

const { buffer } = useSurfaceSampler(samplerOptions)
</script>

<template>
  <TresCanvas clear-color="#82DBC5">
    <TresPerspectiveCamera :position="[0, 0.5, 5]" />
    <OrbitControls />

    <TresMesh ref="torusRef">
      <TresTorusGeometry />
    </TresMesh>

    <TresInstancedMesh
      ref="instancesRef"
      :args="[null!, null!, 1_000]"
    >
      <TresSphereGeometry :args="[0.1, 32, 32]" />
      <TresMeshNormalMaterial />
    </TresInstancedMesh>

    <TresGridHelper :args="[10, 10]" />
  </TresCanvas>
</template>
```
