---
title: Camera Controls
description: Is similar to OrbitControls yet supports smooth transitions and more features.
---

::SceneControlsWrapper
  ::ControlsCameraControls
  ::
::

[CameraControls](https://github.com/yomotsu/camera-controls) is a camera controller similar to [OrbitControls](/api/controls/orbit-controls) yet supports smooth transitions and more features.

It is a third-party library for Three.js. [`camera-controls`](https://www.npmjs.com/package/camera-controls) ships as a dependency of `@tresjs/cientos`, so there is nothing extra to install.

## Usage

```vue{7}
<script setup>
import { CameraControls } from "@tresjs/cientos"
</script>
<template>
  <TresCanvas clear-color="#82DBC5">
    <TresPerspectiveCamera :position="[3, 3, 3]" />
    <CameraControls />
    <Box :scale="2">
      <TresMeshToonMaterial color="orange" />
    </Box>
    <TresAmbientLight />
    <TresDirectionalLight :position="[0, 2, 4]" />
    <TresGridHelper />
  </TresCanvas>
</template>
```

::prose-warning
Is really important that the Perspective camera is set first in the canvas. Otherwise might break.
::

## Props

| Prop                      | Description                                                                                                                                                                               | Default                                                   |
| :------------------------ |:------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------| --------------------------------------------------------- |
| **makeDefault**           | Whether to make this the default controls.                                                                                                                                                | `false`                                                   |
| **camera**                | The camera to control.                                                                                                                                                                    | `undefined`                                               |
| **domElement**            | The DOM element to listen to.                                                                                                                                                             | `undefined`                                               |
| **minPolarAngle**         | Minimum vertical angle in radians.                                                                                                                                                        | `0`                                                       |
| **maxPolarAngle**         | Maximum vertical angle in radians.                                                                                                                                                        | `Math.PI`                                                 |
| **minAzimuthAngle**       | Minimum horizontal angle in radians.                                                                                                                                                      | `-Infinity`                                               |
| **maxAzimuthAngle**       | Maximum horizontal angle in radians.                                                                                                                                                      | `Infinity`                                                |
| **distance**              | Current distance.                                                                                                                                                                         | `camera.position.z`                                       |
| **minDistance**           | Minimum distance for dolly. PerspectiveCamera only.                                                                                                                                       | `Number.EPSILON`                                          |
| **maxDistance**           | Maximum distance for dolly. PerspectiveCamera only.                                                                                                                                       | `Infinity`                                                |
| **infinityDolly**         | `true` to enable Infinity Dolly for wheel and pinch.                                                                                                                                      | `false`                                                   |
| **minZoom**               | Minimum camera zoom.                                                                                                                                                                      | `0.01`                                                    |
| **maxZoom**               | Maximum camera zoom.                                                                                                                                                                      | `Infinity`                                                |
| **smoothTime**            | Approximate time in seconds to reach the target. A smaller value will reach the target faster.                                                                                            | `0.25`                                                    |
| **draggingSmoothTime**    | The smoothTime while dragging.                                                                                                                                                            | `0.125`                                                   |
| **maxSpeed**              | Max transition speed in units per second.                                                                                                                                                 | `Infinity`                                                |
| **azimuthRotateSpeed**    | Speed of azimuth (horizontal) rotation.                                                                                                                                                   | `1.0`                                                     |
| **polarRotateSpeed**      | Speed of polar (vertical) rotation.                                                                                                                                                       | `1.0`                                                     |
| **dollySpeed**            | Speed of mouse-wheel dollying.                                                                                                                                                            | `1.0`                                                     |
| **dollyDragInverted**     | `true` to invert direction when dollying or zooming via drag.                                                                                                                             | `false`                                                   |
| **truckSpeed**            | Speed of drag for truck and pedestal.                                                                                                                                                     | `2.0`                                                     |
| **dollyToCursor**         | `true` to enable Dolly-in to the mouse cursor coords.                                                                                                                                     | `false`                                                   |
| **dragToOffset**          | Has no effect in `camera-controls` v3. To drag the focal offset, assign the `OFFSET` / `TOUCH_OFFSET` action in `mouseButtons` / `touches`.                                                | `false`                                                   |
| **verticalDragToForward** | Removed in `camera-controls` v3. Assign the `SCREEN_PAN` / `TOUCH_SCREEN_PAN` action in `mouseButtons` / `touches` instead.                                                               | `undefined`                                               |
| **boundaryFriction**      | Friction ratio of the boundary.                                                                                                                                                           | `0.0`                                                     |
| **restThreshold**         | Controls how soon the `rest` event fires as the camera slows.                                                                                                                             | `0.01`                                                    |
| **colliderMeshes**        | An array of Meshes to collide with the camera. Be aware colliderMeshes may decrease performance. The collision test uses 4 raycasters from the camera since the near plane has 4 corners. | `[]`                                                      |
| **mouseButtons**          | Configuration of actions on mouse input.                                                                                                                                                  | See [`User input config`](#user-input-config) for details |
| **touches**               | Configuration of actions on touch.                                                                                                                                                        | See [`User input config`](#user-input-config) for details |

## User input config

You can easily override the default user input config by defining `mouseButtons` and/or `touches` props that correspond to [`camera-controls` settings](https://github.com/yomotsu/camera-controls?#user-input-config). For ease of use, we're re-exporting the `CameraControls` class as `BaseCameraControls` which gives you access to the `ACTION` enum.

```vue
<script lang="ts" setup>
import { BaseCameraControls, CameraControls } from '@tresjs/cientos'
</script>

<template>
  ...
  <CameraControls
    :mouse-buttons="{ left: BaseCameraControls.ACTION.DOLLY }"
    :touches="{ one: BaseCameraControls.ACTION.TOUCH_TRUCK }"
  />
  ...
</template>
```

### Mouse buttons

| Button to assign        | Options                                                        | Default                                                         |
| ----------------------- | -------------------------------------------------------------- | --------------------------------------------------------------- |
| `mouseButtons.left`     | `ROTATE` \| `TRUCK` \| `SCREEN_PAN` \| `OFFSET` \| `DOLLY` \| `ZOOM` \| `NONE` | `ROTATE`                                                        |
| `mouseButtons.right`    | `ROTATE` \| `TRUCK` \| `SCREEN_PAN` \| `OFFSET` \| `DOLLY` \| `ZOOM` \| `NONE` | `TRUCK`                                                         |
| `mouseButtons.wheel` ¹  | `ROTATE` \| `TRUCK` \| `SCREEN_PAN` \| `OFFSET` \| `DOLLY` \| `ZOOM` \| `NONE` | `DOLLY` for Perspective camera, `ZOOM` for Orthographic camera. |
| `mouseButtons.middle` ² | `ROTATE` \| `TRUCK` \| `SCREEN_PAN` \| `OFFSET` \| `DOLLY` \| `ZOOM` \| `NONE` | `DOLLY`                                                         |

1. Mouse wheel event for scroll "up/down", on mac "up/down/left/right".
2. Mouse wheel "button" click event.

### Touches

| Fingers to assign | Options                                                                                                                                                                                                                                 | Default                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `touches.one`     | `TOUCH_ROTATE` \| `TOUCH_TRUCK` \| `TOUCH_SCREEN_PAN` \| `TOUCH_OFFSET` \| `DOLLY` \| `ZOOM` \| `NONE`                                                                                                                                                        | `TOUCH_ROTATE`                                                                         |
| `touches.two`     | `TOUCH_DOLLY_TRUCK` \| `TOUCH_DOLLY_SCREEN_PAN` \| `TOUCH_DOLLY_OFFSET` \| `TOUCH_DOLLY_ROTATE` \| `TOUCH_ZOOM_TRUCK` \| `TOUCH_ZOOM_SCREEN_PAN` \| `TOUCH_ZOOM_OFFSET` \| `TOUCH_ZOOM_ROTATE` \| `TOUCH_DOLLY` \| `TOUCH_ZOOM` \| `TOUCH_ROTATE` \| `TOUCH_TRUCK` \| `TOUCH_SCREEN_PAN` \| `TOUCH_OFFSET` \| `NONE` | `TOUCH_DOLLY_TRUCK` for Perspective camera, `TOUCH_ZOOM_TRUCK` for Orthographic camera. |
| `touches.three`   | `TOUCH_DOLLY_TRUCK` \| `TOUCH_DOLLY_SCREEN_PAN` \| `TOUCH_DOLLY_OFFSET` \| `TOUCH_DOLLY_ROTATE` \| `TOUCH_ZOOM_TRUCK` \| `TOUCH_ZOOM_SCREEN_PAN` \| `TOUCH_ZOOM_OFFSET` \| `TOUCH_ZOOM_ROTATE` \| `TOUCH_ROTATE` \| `TOUCH_TRUCK` \| `TOUCH_SCREEN_PAN` \| `TOUCH_OFFSET` \| `NONE`                                  | `TOUCH_TRUCK`                                                                          |

## Events

```vue
<CameraControls @change="onChange" @start="onStart" @end="onEnd" />
```

Each event receives the `camera-controls` instance as its argument.

| Event      | Description                                   |
| :--------- | :-------------------------------------------- |
| **start**  | Dispatched when the control starts to change. |
| **change** | Dispatched when the control changes.          |
| **end**    | Dispatched when the control ends to change.   |

::prose-note
`camera-controls` dispatches more events than these three, such as `transitionstart`, `wake`, `rest` and `sleep`. Listen to them on the [exposed instance](#exposed-properties) with `instance.addEventListener('rest', callback)`.
::

## Exposed properties

| Property     | Description                                                                                             |
| :----------- | :------------------------------------------------------------------------------------------------------ |
| **instance** | The [`camera-controls`](https://github.com/yomotsu/camera-controls) instance driving the camera. Use it to call the methods below. |

```vue{4,14}
<script setup>
import { CameraControls } from '@tresjs/cientos'

const controlsRef = shallowRef(null)

function lookFromAbove() {
  controlsRef.value?.instance?.setLookAt(0, 10, 0, 0, 0, 0, true)
}
</script>

<template>
  <TresCanvas>
    <TresPerspectiveCamera :position="[3, 3, 3]" />
    <CameraControls ref="controlsRef" />
  </TresCanvas>
</template>
```

::prose-note
`instance` is `null` until both the camera and the renderer exist. Call methods from event handlers or after mount, and guard them with `?.`.
::

::prose-note
- Angles are in radians and distances are in world units.
- Every method with an `enableTransition` argument moves smoothly when it is `true` and jumps when it is `false`. There is no duration argument: the speed of the transition comes from the `smoothTime` prop.
- Methods that return a `Promise` resolve when the camera comes to rest, so you can `await` them to chain movements.
::

### Rotate

| Method | Description |
| :----- | :---------- |
| `rotate(azimuthAngle, polarAngle, enableTransition?)` | Rotates the azimuth (horizontal) and polar (vertical) angles by the given amounts. |
| `rotateTo(azimuthAngle, polarAngle, enableTransition?)` | Rotates the azimuth and polar angles to the given values. |
| `rotateAzimuthTo(azimuthAngle, enableTransition?)` | Rotates the azimuth angle to the given value, keeping the polar angle. |
| `rotatePolarTo(polarAngle, enableTransition?)` | Rotates the polar angle to the given value, keeping the azimuth angle. |

### Dolly and zoom

Dolly moves a `PerspectiveCamera` closer to or further from the target. Zoom changes the `zoom` of an `OrthographicCamera`.

| Method | Description |
| :----- | :---------- |
| `dolly(distance, enableTransition?)` | Moves the camera in (positive) or out (negative) by `distance`. |
| `dollyTo(distance, enableTransition?)` | Moves the camera to `distance` from the target. Clamped by `minDistance` and `maxDistance`. |
| `dollyInFixed(distance, enableTransition?)` | Moves in by `distance` without changing the distance to the target: the target moves instead. |
| `zoom(zoomStep, enableTransition?)` | Adds `zoomStep` to the camera zoom. |
| `zoomTo(zoom, enableTransition?)` | Sets the camera zoom. Clamped by `minZoom` and `maxZoom`. |

### Move

| Method | Description |
| :----- | :---------- |
| `truck(x, y, enableTransition?)` | Moves the camera and target sideways (`x`) and up or down (`y`) relative to the current view. |
| `forward(distance, enableTransition?)` | Moves the camera and target forward or backward on the horizontal plane. |
| `elevate(height, enableTransition?)` | Moves the camera and target up or down. |
| `moveTo(x, y, z, enableTransition?)` | Moves the target to the given point, keeping the camera's angle and distance. |
| `lookInDirectionOf(x, y, z, enableTransition?)` | Rotates the camera to look in the direction of the given point, keeping the distance. |

### Fit to an object

| Method | Description |
| :----- | :---------- |
| `fitToBox(box3OrObject, enableTransition, options?)` | Frames a `Box3`, or the bounding box of an `Object3D`, along its nearest axis. `options` takes `cover` (fill the screen instead of fitting, default `false`) and `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft` (world units, default `0`). |
| `fitToSphere(sphereOrObject, enableTransition)` | Frames a `Sphere`, or the bounding sphere of an `Object3D`. |
| `getDistanceToFitBox(width, height, depth, cover?)` | Returns the distance needed to fit a box of the given size for a `PerspectiveCamera`. Does not move the camera. For an `OrthographicCamera`, it returns the current distance without calculating a fit; use `fitToBox()` instead. |
| `getDistanceToFitSphere(radius)` | Returns the distance needed to fit a sphere of the given radius for a `PerspectiveCamera`. Does not move the camera. For an `OrthographicCamera`, it returns the current distance without calculating a fit; use `fitToSphere()` instead. |

### Position and target

| Method | Description |
| :----- | :---------- |
| `setLookAt(positionX, positionY, positionZ, targetX, targetY, targetZ, enableTransition?)` | Places the camera at the position and looks at the target. |
| `lerpLookAt(positionAX, positionAY, positionAZ, targetAX, targetAY, targetAZ, positionBX, positionBY, positionBZ, targetBX, targetBY, targetBZ, t, enableTransition?)` | Like `setLookAt`, but interpolates between two position and target pairs by `t` (`0` to `1`). |
| `setPosition(positionX, positionY, positionZ, enableTransition?)` | Moves the camera to the position, keeping the target. |
| `setTarget(targetX, targetY, targetZ, enableTransition?)` | Moves the target, keeping the camera position. |
| `setFocalOffset(x, y, z, enableTransition?)` | Shifts the view in screen-parallel coordinates without moving the target. |
| `setOrbitPoint(targetX, targetY, targetZ)` | Sets the point to orbit around without moving the camera. |

### Limits

| Method | Description |
| :----- | :---------- |
| `setBoundary(box3?)` | Keeps the target inside the given `Box3`. Call it without an argument to remove the boundary. Use with the `boundaryFriction` prop. |
| `setViewport(viewportOrX, y, width, height)` | Sets the viewport the controls use, as a `Vector4` or four numbers. Pass `null` to unset. |

### Read the current state

Each getter writes into the `out` object you pass and returns it. When `receiveEndValue` is `true` (the default), it returns where the camera is heading at the end of a transition rather than where it is right now.

| Method | Description |
| :----- | :---------- |
| `getTarget(out, receiveEndValue?)` | Returns the target position as a `Vector3`. |
| `getPosition(out, receiveEndValue?)` | Returns the camera position as a `Vector3`. |
| `getSpherical(out, receiveEndValue?)` | Returns the orbit as a `Spherical` (radius, polar and azimuth angles). |
| `getFocalOffset(out, receiveEndValue?)` | Returns the focal offset as a `Vector3`. |

### Save and restore

| Method | Description |
| :----- | :---------- |
| `saveState()` | Stores the position, target, zoom, focal offset and camera up as the state `reset()` goes back to. During a transition such as `moveTo(10, 0, 0, true)`, position and target are the destination values, not the currently visible values. Wait for the transition to complete before saving a settled view. |
| `reset(enableTransition?)` | Goes back to the last saved state. |
| `toJSON()` | Returns the full controls state as a JSON string. |
| `fromJSON(json, enableTransition?)` | Restores a state returned by `toJSON()`. |
| `normalizeRotations()` | Wraps the azimuth angle to between -180° and 180°. Useful before `rotateTo` after many full turns. |
| `stop()` | Stops all transitions. |

### Camera up

| Method | Description |
| :----- | :---------- |
| `updateCameraUp()` | Syncs the controls after you change `camera.up`. |
| `applyCameraUp()` | Applies the current up direction to the camera. |

::prose-warning
Do not call `update()`, `connect()`, `disconnect()` or `dispose()` yourself. `<CameraControls>` calls `update()` every frame and `disconnect()` when it unmounts.
::

### Example

Frame an object when it is clicked:

```vue
<script setup>
import { CameraControls } from '@tresjs/cientos'

const controlsRef = shallowRef(null)
const boxRef = shallowRef(null)

function focusBox() {
  controlsRef.value?.instance?.fitToBox(boxRef.value, true, {
    paddingTop: 0.5,
    paddingBottom: 0.5,
  })
}
</script>

<template>
  <TresCanvas>
    <TresPerspectiveCamera :position="[3, 3, 3]" />
    <CameraControls ref="controlsRef" />
    <TresMesh ref="boxRef" @click="focusBox">
      <TresBoxGeometry />
      <TresMeshNormalMaterial />
    </TresMesh>
  </TresCanvas>
</template>
```

Chain movements by awaiting them, then go back to the starting view:

```ts
async function tour() {
  const controls = controlsRef.value?.instance
  if (!controls) { return }

  controls.saveState()
  await controls.rotateTo(Math.PI / 2, Math.PI / 3, true)
  await controls.dollyTo(4, true)
  await controls.reset(true)
}
```

See the [`camera-controls` documentation](https://github.com/yomotsu/camera-controls#readme) for everything the instance offers.
