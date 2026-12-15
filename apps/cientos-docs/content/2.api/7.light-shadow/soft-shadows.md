---
title: Soft Shadows
description: Injects percent closer soft shadows (PCSS) into THREE's shader chunk.
---

::SceneControlsWrapper
  ::LightShadowSoftShadows
  ::
::

Injects percent closer soft shadows (pcss) into THREE's shader chunk. Mounting/unmounting this component or changing its props will cause all shaders to be recompiled.

## Usage

```vue{2,18}
<script setup lang="ts">
import { SoftShadows, Levioso, TorusKnot, Plane } from "@tresjs/cientos";
import { TresCanvas } from "@tresjs/core";
</script>

<template>
  <TresCanvas shadows clear-color="#82DBC5">
    <Levioso :speed="4" :range="[0, 0.7]" :rotation-factor="9">
      <TorusKnot cast-shadow :scale="0.45">
        <TresMeshStandardMaterial color="orange" />
      </TorusKnot>
    </Levioso>
    <Plane :position="[0, -2, 0]" receive-shadow :args="[10, 10]">
      <TresMeshStandardMaterial />
    </Plane>
    <TresDirectionalLight cast-shadow :position="[0, 3, 0]" />
    <TresAmbientLight :intensity="0.5" />
    <SoftShadows />
  </TresCanvas>
</template>
```

## Props

| Name | Description | Default |
| :--- | :--- | ------- |
| size | Size of the light source (the larger the softer the light) | `25` |
| samples | Number of samples (more samples less noise but more expensive) | `10` |
| focus | Depth focus, use it to shift the focal point (where the shadow is the sharpest) | `0` (the beginning) |

## WebGPU

Import `SoftShadows` from `@tresjs/cientos/webgpu` on a `TresCanvas` from `@tresjs/core/webgpu`. It has the same props. It does not patch shader chunks. It sets a TSL PCSS filter as the `shadow.filterNode` of each light that casts shadows. See [WebGPU](/getting-started/webgpu).

::prose-warning
**Limit:** `SoftShadows` changes only the lights that are in the scene when it mounts and that did not render a shadow yet. `WebGPURenderer` builds the shadow filter of a light once, at the first shadow render of that light. Thus these lights keep hard shadows:

- a light that rendered its shadow before `SoftShadows` mounted, for example when you show `SoftShadows` with `v-if` later. `SoftShadows` logs a warning that names the light.
- a light that you add after `SoftShadows` mounted, for example a light in a model that loads later or a light with `v-if`.

Mount `SoftShadows` in the same render as the lights. To change the lights, remount the `TresCanvas`.
::

Three other things are different from `WebGLRenderer`:

- When `SoftShadows` unmounts, the lights change to a PCF filter. Changing props or mounting again does not recompile shaders.
- `SoftShadows` does not work with `VSMShadowMap`. It logs a warning and the lights keep their VSM shadows.
- Point lights keep their default filter, as in the root entry.
