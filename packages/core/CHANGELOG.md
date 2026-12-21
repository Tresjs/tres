## 5.13.0 (2026-12-18)

### 🚀 Features

- **core:** add overrideShadowMapType to the renderer context ([#1590](https://github.com/Tresjs/tres/pull/1590))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu

## 5.12.0 (2026-11-17)

### 🚀 Features

- **core:** add extend assign option, keep user vectors unchanged ([#1560](https://github.com/Tresjs/tres/pull/1560))
- **postprocessing:** add HDR / LDR effect stages to the WebGPU composer ([#1557](https://github.com/Tresjs/tres/pull/1557))
- **core:** add a default attach option to extend ([#1558](https://github.com/Tresjs/tres/pull/1558))

### 🩹 Fixes

- **core:** sort useLoop priorities across components ([#1559](https://github.com/Tresjs/tres/pull/1559))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu

## 5.11.0 (2026-11-13)

### 🚀 Features

- **core:** add TSL composables to @tresjs/core/webgpu ([#1545](https://github.com/Tresjs/tres/pull/1545))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu

## 5.10.1 (2026-10-28)

### 🩹 Fixes

- **core:** avoid tracking frame state during prop patches ([#1499](https://github.com/Tresjs/tres/pull/1499))
- **core:** resolve awaited useLoader with the full return object ([#1548](https://github.com/Tresjs/tres/pull/1548))
- **core:** skip automatic devtools registration in production ([#1498](https://github.com/Tresjs/tres/pull/1498))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu
- Felix Schwämmle @felixschwamm

## 5.10.0 (2026-10-22)

### 🚀 Features

- add /webgpu entries to core, cientos and nuxt ([#1543](https://github.com/Tresjs/tres/pull/1543))

### 🩹 Fixes

- **core:** recompile node materials when a node prop is patched ([#1540](https://github.com/Tresjs/tres/pull/1540))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu

## 5.9.3 (2026-10-06)

### 🩹 Fixes

- **core:** default to PCFShadowMap on WebGPU since three r186 ([#1508](https://github.com/Tresjs/tres/pull/1508))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu

## 5.9.2 (2026-09-29)

### 🧱 Updated Dependencies

- Updated @tresjs/eslint-config to 1.7.0

## 5.9.1 (2026-09-25)

### 🩹 Fixes

- **core:** restore math prop types with @types/three 0.186 ([#1504](https://github.com/Tresjs/tres/pull/1504))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu

## 5.9.0 (2026-09-14)

### 🚀 Features

- MeshPortalMaterial (MVP) + TresPortal ([#1445](https://github.com/Tresjs/tres/pull/1445))
- **core:** expose isWebGPURenderer guard and reactive isWebGPU flag ([#1440](https://github.com/Tresjs/tres/pull/1440))

### 🩹 Fixes

- **core:** default shadowMapType to PCFShadowMap ([#1483](https://github.com/Tresjs/tres/pull/1483))
- **core:** apply customRendererOptions default in TresCanvas ([#1479](https://github.com/Tresjs/tres/pull/1479))
- **useCamera:** shallow ref ([#1453](https://github.com/Tresjs/tres/pull/1453))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu
- Claude Opus 4.8
- Eduardo San Martin Morote @posva
- Jaime A Torrealba C @JaimeTorrealba
- Jungzl

## 5.8.3 (2026-06-18)

### 🩹 Fixes

- **core:** drop three-stdlib dependency to cut install size ([#1439](https://github.com/Tresjs/tres/pull/1439))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu
- Claude Opus 4.8 (1M context)

## 5.8.2 (2026-06-18)

This was a version bump only for @tresjs/core to align it with other projects, there were no code changes.

## 5.8.1 (2026-05-11)

### 🚀 Features

- **core:** add ref import to Context.vue for improved reactivity ([9992480a](https://github.com/Tresjs/tres/commit/9992480a))
- **core:** update hmrTick to use ref and adjust spacing in Context.vue ([d3683526](https://github.com/Tresjs/tres/commit/d3683526))
- **core:** add _roots map for per-canvas renderer state ([f0123dea](https://github.com/Tresjs/tres/commit/f0123dea))

### 🩹 Fixes

- **core:** add WebGLRenderer import to Context.vue ([cde12d5e](https://github.com/Tresjs/tres/commit/cde12d5e))
- **core:** restore TresCanvasInstance.dispose WebGL teardown ([2a9f9866](https://github.com/Tresjs/tres/commit/2a9f9866))
- **core:** clean up _roots entry and vite hmr listener on unmount ([a516f30e](https://github.com/Tresjs/tres/commit/a516f30e))
- **core:** bump hmrTick on vite:afterUpdate to trigger slot diff ([d4d78313](https://github.com/Tresjs/tres/commit/d4d78313))
- **core:** reuse custom renderer per canvas via _roots map ([128907cc](https://github.com/Tresjs/tres/commit/128907cc))
- **useLoader:** correct formatting of the extensions prop type definition ([d077cd67](https://github.com/Tresjs/tres/commit/d077cd67))
- The useLoader component has added the "extensions" parameter. ([12d325ec](https://github.com/Tresjs/tres/commit/12d325ec))

### 🧱 Updated Dependencies

- Updated @tresjs/eslint-config to 1.6.0

### ❤️ Thank You

- alvarosabu @alvarosabu
- dalei @daLeiStrive

## 5.8.0 (2026-03-30)

### 🚀 Features

- add fpsLimit prop to Context and related composables ([e1e0c37a](https://github.com/Tresjs/tres/commit/e1e0c37a))

### ❤️ Thank You

- Tino Koch @tinoooo

## 5.7.0 (2026-03-10)

### 🚀 Features

- add backward compatibility for three.js <r179 (`Timer` fallback to `Clock`) ([13c20dc8](https://github.com/Tresjs/tres/commit/13c20dc8))

### 🩹 Fixes

- simplify time retrieval ([1eb6a805](https://github.com/Tresjs/tres/commit/1eb6a805))

### ❤️ Thank You

- Jungzl

## 5.6.0 (2026-03-05)

### 🚀 Features

- **tests:** add console warning mock to suppress specific messages during tests ([e359e4ba](https://github.com/Tresjs/tres/commit/e359e4ba))
- added basic hierarchy tests ([52c03609](https://github.com/Tresjs/tres/commit/52c03609))
- added first test and mocking fns ([cc1ede79](https://github.com/Tresjs/tres/commit/cc1ede79))

### 🩹 Fixes

- **core:** update delta calculation in useCreateRafLoop to prevent incorrect values ([#1323](https://github.com/Tresjs/tres/issues/1323))
- **core:** migrate Clock to Timer for three.js r183 compatibility ([73a1fa43](https://github.com/Tresjs/tres/commit/73a1fa43))

### ❤️ Thank You

- alvarosabu @alvarosabu
- Claude Sonnet 4.6
- Tino Koch @tinoooo

## 5.5.0 (2026-02-16)

### 🚀 Features

- **core:** export `Context` component ([5919f887](https://github.com/Tresjs/tres/commit/5919f887))

### ❤️ Thank You

- Jungzl

## 5.4.1 (2026-02-09)

### 🩹 Fixes

- **core:** fixed clock delta bug ([21a813ae](https://github.com/Tresjs/tres/commit/21a813ae))

### ❤️ Thank You

- Tino Koch @tinoooo

## 5.4.0 (2026-02-02)

### 🚀 Features

- **core:** initialize __tres.objects in context and update nodeOps for text node handling ([d9d5893a](https://github.com/Tresjs/tres/commit/d9d5893a))

### 🩹 Fixes

- **core:** fixed endless loop in renderer when handling fragment instances ([d9ade7eb](https://github.com/Tresjs/tres/commit/d9ade7eb))
- **core:** fixed dependent watcher position in initialization order ([b58b785b](https://github.com/Tresjs/tres/commit/b58b785b))
- **core:** fixed text and comment node handling ([c54c6d6f](https://github.com/Tresjs/tres/commit/c54c6d6f))

### ❤️ Thank You

- Tino Koch @tinoooo

## 5.3.3 (2026-01-26)

### 🩹 Fixes

- **core:** replace queueMicrotask with nextTick for ready event trigger ([50aa91f0](https://github.com/Tresjs/tres/commit/50aa91f0))
- **core:** defer ready event trigger to fix window-size black screen ([#1285](https://github.com/Tresjs/tres/issues/1285), [#1286](https://github.com/Tresjs/tres/issues/1286))

### ❤️ Thank You

- alvarosabu @alvarosabu

## 5.3.2 (2026-01-22)

### 🩹 Fixes

- **core:** fixed active camera check ([13b62e25](https://github.com/Tresjs/tres/commit/13b62e25))
- **core:** improve error handling for renderer initialization ([69be33da](https://github.com/Tresjs/tres/commit/69be33da))
- **core:** enhance camera registration and renderer initialization ([5dac8915](https://github.com/Tresjs/tres/commit/5dac8915))
- **core:** improve renderer initialization for WebGPU support ([06d06093](https://github.com/Tresjs/tres/commit/06d06093))

### ❤️ Thank You

- alvarosabu @alvarosabu
- Tino Koch @tinoooo

## 5.3.1 (2026-01-15)

This was a version bump only for @tresjs/core to align it with other projects, there were no code changes.

## 5.3.0 (2026-01-14)

### 🚀 Features

- **core:** moved types to context component and introduced Prettify helper ([77258a63](https://github.com/Tresjs/tres/commit/77258a63))
- **core:** integrate useForwardPropsEmits in TresCanvas for streamlined event handling ([bb46d603](https://github.com/Tresjs/tres/commit/bb46d603))

### 🩹 Fixes

- **core:** add prefix option for primitives ([#1262](https://github.com/Tresjs/tres/pull/1262))
- removed Prettify helper to avoid build errors ([dc17faca](https://github.com/Tresjs/tres/commit/dc17faca))

### ❤️ Thank You

- Alvaro Saburido @alvarosabu
- Tino Koch @tinoooo

## 5.2.1 (2025-12-26)

### 🩹 Fixes

- **core:** expose pixelRatio ([a2cbf4c3](https://github.com/Tresjs/tres/commit/a2cbf4c3))
- move types to setup block ([72139230](https://github.com/Tresjs/tres/commit/72139230))
- move types back to TresCanvas ([5a8f90c1](https://github.com/Tresjs/tres/commit/5a8f90c1))

### ❤️ Thank You

- alvarosabu @alvarosabu
- Jungzl

## 5.2.0 (2025-12-10)

### 🚀 Features

- export TresCanvasEmits type from TresCanvas.vue ([2466da39](https://github.com/Tresjs/tres/commit/2466da39))
- export TresCanvasProps type from TresCanvas.vue ([a15ba89a](https://github.com/Tresjs/tres/commit/a15ba89a))

### 🩹 Fixes

- use import attributes ([18acb535](https://github.com/Tresjs/tres/commit/18acb535))
- **core:** reuse TresPointerEvent ([3d026935](https://github.com/Tresjs/tres/commit/3d026935))
- **core:** import version directly from package.json for data-tres attribute ([55ecb136](https://github.com/Tresjs/tres/commit/55ecb136))
- **core:** move typescript to devDependencies ([d1d27d7e](https://github.com/Tresjs/tres/commit/d1d27d7e))

### ❤️ Thank You

- Jungzl

## 5.1.1 (2025-11-18)

### 🩹 Fixes

- **logger:** remove unnecessary eslint directive for explicit any in runtime mode resolution ([5b06cc1d](https://github.com/Tresjs/tres/commit/5b06cc1d))
- **core:** enhance runtime mode resolution for both browser and Node environments ([2f9c55c2](https://github.com/Tresjs/tres/commit/2f9c55c2))

### 🧱 Updated Dependencies

- Updated @tresjs/eslint-config to 1.5.1

### ❤️ Thank You

- alvarosabu @alvarosabu

## 5.1.0 (2025-10-10)

### 🚀 Features

- linter fixes ([2632eb90](https://github.com/Tresjs/tres/commit/2632eb90))
- add documentation and remove console log ([88c7abc9](https://github.com/Tresjs/tres/commit/88c7abc9))
- support components written in kebab-case ([be92464d](https://github.com/Tresjs/tres/commit/be92464d))

### 🩹 Fixes

- **utils:** update import paths for types in index.ts and tres.ts ([42f9e914](https://github.com/Tresjs/tres/commit/42f9e914))

### 🧱 Updated Dependencies

- Updated @tresjs/eslint-config to 1.5.0

### ❤️ Thank You

- alvarosabu @alvarosabu
- colinscz @colinscz

## 5.0.3 (2025-10-04)

### 🧱 Updated Dependencies

- Updated @tresjs/eslint-config to 1.4.1
- Updated @tresjs/leches to 1.0.0