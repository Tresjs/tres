import { useTres } from '@tresjs/core'
import type { LightShadow } from 'three'
import { WebGLRenderer } from 'three'
import { defineComponent, onMounted, onUnmounted } from 'vue'
import { shadowCastingLights } from '../../utils/shadowCastingLights'

export const BakeShadows = defineComponent({
  name: 'BakeShadows',

  setup() {
    const { renderer, scene } = useTres()
    let bakedShadows: LightShadow[] = []

    // WebGPURenderer has no renderer-wide shadowMap.autoUpdate: it reads the flags of each light.
    // Mounted hooks run after the whole patch, so sibling lights are in the scene by then.
    onMounted(() => {
      if (renderer instanceof WebGLRenderer) {
        renderer.shadowMap.autoUpdate = false
        renderer.shadowMap.needsUpdate = true
        return
      }
      bakedShadows = shadowCastingLights(scene.value).map(light => light.shadow)
      for (const shadow of bakedShadows) {
        shadow.autoUpdate = false
        shadow.needsUpdate = true
      }
    })

    onUnmounted(() => {
      if (renderer instanceof WebGLRenderer) {
        renderer.shadowMap.autoUpdate = true
        renderer.shadowMap.needsUpdate = true
        return
      }
      for (const shadow of bakedShadows) {
        shadow.autoUpdate = true
      }
      bakedShadows = []
    })

    return () => null
  },
})
