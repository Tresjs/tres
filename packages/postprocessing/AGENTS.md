# @tresjs/post-processing

Post-processing effects library for TresJS built on pmndrs/postprocessing.

## Overview

This package provides a collection of ready-made post-processing effects as Vue components for TresJS. It allows you to build visual effects using declarative Vue components without writing shader code.

## Organization

Effects are organized in [src/core/](src/core/) by implementation:

### pmndrs Effects (`src/core/pmndrs/`)
Effects powered by the pmndrs/postprocessing library:

- **EffectComposerPmndrs.vue**: Main composer for pmndrs effects
- **Bloom Effects**: BloomPmndrs, BarrelBlurPmndrs
- **Color Effects**: BrightnessContrastPmndrs, ChromaticAberrationPmndrs, ColorAveragePmndrs, ColorDepthPmndrs, HueSaturationPmndrs, SepiaPmndrs, ToneMappingPmndrs
- **Distortion Effects**: FishEyePmndrs, LensDistortionPmndrs, ShockWavePmndrs
- **Artistic Effects**: ASCIIPmndrs, DotScreenPmndrs, GridPmndrs, KuwaharaPmndrs, LinocutPmndrs, PixelationPmndrs, ScanlinePmndrs
- **Depth Effects**: DepthOfFieldPmndrs, DepthPickingPassPmndrs, N8AOPmndrs (ambient occlusion)
- **Quality Effects**: FXAAPmndrs, SMAAPmndrs
- **Special Effects**: GlitchPmndrs, GodRaysPmndrs, NoisePmndrs, OutlinePmndrs, TexturePmndrs, TiltShiftPmndrs, VignettePmndrs

### Three.js Effects (`src/core/three/`)
Effects using Three.js native post-processing:

- **EffectComposer.vue**: Main composer for Three.js effects
- **Glitch.vue**: Glitch distortion effect
- **Halftone.vue**: Halftone print effect
- **N8AO.vue**: Ambient occlusion. Renders the scene itself, so use it with `<EffectComposer without-render-pass>`
- **Output.vue**: Output pass for final rendering
- **Pixelation.vue**: Pixelation effect
- **SMAA.vue**: SMAA anti-aliasing
- **UnrealBloom.vue**: Unreal-style bloom effect

### WebGPU Effects (`src/core/webgpu/`)
The `@tresjs/post-processing/webgpu` entry ([src/webgpu.ts](src/webgpu.ts)), built on `useRenderPipeline` from `@tresjs/core/webgpu`:

- **EffectComposer.vue**: Collects the effects in slot order and provides them to `RenderPipelineHost`. It also sorts after updates of the components between itself and an effect, so a wrapper that moves its own effects is seen.
- **RenderPipelineHost.ts**: Calls `useRenderPipeline` and builds `outputNode` from the scene pass. An effect change calls `rebuild()`, so the `setup` and `main` callbacks run again in a new session. `enabled: false` unmounts it, so core restores the default render function.
- **defineEffect.ts**: Returns an effect component. Each prop is a uniform of that instance; a prop change writes `.value` and never rebuilds the graph. The `mrt` option lists the MRT buffers the effect reads.
- **graph.ts**: Slot order (a walk of the composer's rendered tree), the chain build, and disposal. The build chains the `hdr` effects, then `renderOutput()`, then the `ldr` effects. It also holds the MRT logic: `collectMrtBuffers` returns the union of the effects' buffers in a fixed order, and `createSceneMrt` turns it into the `mrt()` node, or `null` when no effect needs a buffer. `applySceneMrt` sets it on the scene pass in the `setup` callback of `RenderPipelineHost`, and gives `velocity` and `metalrough` RG targets. With RGBA16 targets, `output` plus all four buffers need 40 bytes per sample, but WebGPU gives 32 by default. A rebuild creates a new scene pass, so a changed union is always applied. It sets `outputColorTransform` to `false` only when an `ldr` effect exists, because then the chain applies `renderOutput()` itself. Core resets the flag to `true` before each configuring callback. A build owns only the nodes it created (node `id` is higher than before the build), so shared nodes and the scene pass are never disposed.

- **effects/**: The built-in effects, each a `defineEffect` around a three TSL display node (`three/examples/jsm/tsl/display`). `Bloom`, `DepthOfField` and `ChromaticAberration` are `hdr`; `FXAA`, `SMAA` and `Film` are `ldr`. The anti-aliasing effects are `ldr` because their luma edge thresholds expect tone-mapped colors. Prop names and defaults follow the TSL node's parameters, not the WebGL components. `DepthOfField` reads `passes.scenePass.getViewZNode()`.

The tests run against core's source (aliases in [vitest.config.ts](vitest.config.ts)) and core's test utils, so they use the real `useRenderPipeline`.

The `/webgpu` entry needs three r183+ (core imports `RenderPipeline` from `three/webgpu`) and `@tresjs/core` 5.11+ (`useRenderPipeline`). The `three` peer stays `>=0.169` because the root entry still supports r169. On an older three, the import of `RenderPipeline` fails before any code of this package runs, so a revision check here cannot warn.

Code that the root entry reaches must not import `three/webgpu`, `three/tsl` or `@tresjs/core/webgpu`. [scripts/check-entries.mjs](scripts/check-entries.mjs) fails the build if it does. Only `src/webgpu.ts` imports `src/core/webgpu/`.

### Custom Effects (`src/core/pmndrs/custom/`)
Custom shader-based effects for specialized use cases

### Composables
Both pmndrs and three implementations include composables for effect management in their respective `composables/` directories.

`src/util/n8ao.ts` holds the logic shared by `N8AOPmndrs` and `N8AO`: types for the untyped `n8ao` package, its lazy loader, and the `useN8AO` composable that adds, configures and disposes the pass. `n8ao` is loaded with a dynamic `import()`, because a static import puts its neural model in every app bundle. A disabled placeholder pass holds the position in the chain while it loads.

## Key Features

- **Vue component-based**: Build effects using declarative Vue components
- **Type-safe**: Full TypeScript support
- **Dual implementation**: Choose between pmndrs/postprocessing or Three.js native
- **Composable API**: Use composables for programmatic control

## Usage Pattern

```vue
<script setup lang="ts">
import { BloomPmndrs, EffectComposerPmndrs } from '@tresjs/post-processing'
</script>

<template>
  <TresCanvas>
    <!-- Your 3D scene -->
    <EffectComposerPmndrs>
      <BloomPmndrs :intensity="1.5" />
    </EffectComposerPmndrs>
  </TresCanvas>
</template>
```

## Development

```bash
# Development mode (runs playground)
pnpm --filter @tresjs/post-processing dev

# Build library
pnpm --filter @tresjs/post-processing build
```

## Documentation

Full documentation available at [post-processing.tresjs.org](https://post-processing.tresjs.org/)
