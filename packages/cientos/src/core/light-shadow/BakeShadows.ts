import { useTres } from '@tresjs/core'
import type { LightShadow } from 'three'
import { WebGLRenderer } from 'three'
import { defineComponent, onMounted, onUnmounted } from 'vue'
import { shadowCastingLights } from '../../utils/shadowCastingLights'

export const BakeShadows = defineComponent({
  name: 'BakeShadows',

  setup() {
    const { renderer, scene, invalidate } = useTres()
    let previousRendererAutoUpdate = true
    const previousShadowAutoUpdate = new Map<LightShadow, boolean>()

    // WebGPURenderer has no renderer-wide shadowMap.autoUpdate: it reads the flags of each light.
    // Mounted hooks run after the whole patch, so sibling lights are in the scene by then.
    onMounted(() => {
      if (renderer instanceof WebGLRenderer) {
        previousRendererAutoUpdate = renderer.shadowMap.autoUpdate
        renderer.shadowMap.autoUpdate = false
        renderer.shadowMap.needsUpdate = true
      }
      else {
        for (const { shadow } of shadowCastingLights(scene.value)) {
          previousShadowAutoUpdate.set(shadow, shadow.autoUpdate)
          shadow.autoUpdate = false
          shadow.needsUpdate = true
        }
      }
      invalidate()
    })

    onUnmounted(() => {
      if (renderer instanceof WebGLRenderer) {
        renderer.shadowMap.autoUpdate = previousRendererAutoUpdate
        renderer.shadowMap.needsUpdate = true
      }
      else {
        for (const [shadow, autoUpdate] of previousShadowAutoUpdate) {
          shadow.autoUpdate = autoUpdate
          shadow.needsUpdate = true
        }
        previousShadowAutoUpdate.clear()
      }
      invalidate()
    })

    return () => null
  },
})
