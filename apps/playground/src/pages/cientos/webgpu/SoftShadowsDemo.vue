<script setup lang="ts">
import { TresCanvas } from '@tresjs/core/webgpu'
import { OrbitControls, SoftShadows } from '@tresjs/cientos/webgpu'
// WebGLRenderer cannot run node materials, so `renderer: webgl` shows the GLSL SoftShadows.
import { SoftShadows as GlslSoftShadows } from '@tresjs/cientos'
import { TresLeches, useControls } from '@tresjs/leches'
import { Group, MeshPhongMaterial, NoToneMapping, SphereGeometry, Vector3 } from 'three'
import { shallowRef } from 'vue'
import { useBackendControl } from '@/composables/useBackendControl'
import { useRendererSwitch } from '@/composables/useRendererSwitch'

const uuid = 'webgpu-soft-shadows'
const onReady = useBackendControl(uuid)
const rendererFactory = useRendererSwitch(uuid)
const SoftShadowsComponent = rendererFactory ? GlslSoftShadows : SoftShadows

const { enabled, size, samples, focus } = useControls({
  enabled: true,
  size: { value: 25, min: 1, max: 100, step: 1 },
  samples: { value: 10, min: 1, max: 20, step: 1 },
  focus: { value: 0, min: 0, max: 2, step: 0.1 },
}, { uuid })

const sphereGeo = new SphereGeometry(0.3, 20, 20)
const sphereMat = new MeshPhongMaterial({ color: '#82dbc5' })
const spherePositions = Array.from({ length: 10 }, (_, i) => new Vector3(i * 0.5 - 2.5, 0, 0))

const spheres = shallowRef(new Group())

function onLoop({ delta }: { delta: number }) {
  for (const sphere of spheres.value.children) {
    sphere.userData.phase += delta * 0.3
    sphere.position.y = Math.sin(sphere.userData.phase) ** 2 * 3 + 0.5
  }
}

const checks = [
  'Shadows are sharp near the contact point and soft far from it: the column base is sharp, the high spheres cast wide soft shadows',
  '`enabled: false` gives the default hard PCF shadows. `enabled: true` brings the soft shadows back',
  '`size` makes the far shadows softer or sharper. `samples` trades noise for cost. `focus` shifts the sharp point',
  '`renderer: webgl` shows the GLSL SoftShadows, which does not compile on three r186 (shader errors in the console). That is a known bug of the root entry',
  'The same result on the WebGL2 fallback',
  'No errors and no <SoftShadows> WebGPU warning in the console (backend webgpu and the WebGL2 fallback)',
]
</script>

<template>
  <TresLeches :uuid="uuid">
    <ul class="list-disc pl-4 text-xs">
      <li v-for="check in checks" :key="check">{{ check }}</li>
    </ul>
  </TresLeches>
  <TresCanvas
    :renderer="rendererFactory"
    shadows
    clear-color="#FFFFFF"
    :tone-mapping="NoToneMapping"
    @ready="onReady"
    @loop="onLoop"
  >
    <TresFog :args="['#FFFFFF', 5, 100]" />
    <OrbitControls />
    <TresPerspectiveCamera :position="[5, 9, -5]" :fov="60" :look-at="[0, 0, 0]" />

    <TresAmbientLight color="#AAAAAA" :intensity="2" />
    <TresDirectionalLight
      color="#F0F6FF"
      :intensity="6"
      :position="[2, 8, 4]"
      cast-shadow
      :shadow-mapSize-width="1024"
      :shadow-mapSize-height="1024"
      :shadow-camera-far="20"
    />

    <component
      :is="SoftShadowsComponent"
      v-if="enabled"
      :size="size"
      :samples="samples"
      :focus="focus"
    />

    <TresMesh :position="[0, 1.5, 1]" :scale-y="3" cast-shadow receive-shadow>
      <TresBoxGeometry />
      <TresMeshPhongMaterial color="#82dbc5" />
    </TresMesh>

    <TresMesh :rotation-x="-Math.PI / 2" receive-shadow>
      <TresPlaneGeometry :args="[100, 100, 8, 8]" />
      <TresMeshPhongMaterial color="#fbb03b" />
    </TresMesh>

    <TresGroup ref="spheres">
      <TresMesh
        v-for="p, i of spherePositions"
        :key="i"
        :material="sphereMat"
        :geometry="sphereGeo"
        :position="p"
        cast-shadow
        receive-shadow
        :user-data="{ phase: i * 0.3 }"
      />
    </TresGroup>
  </TresCanvas>
</template>
