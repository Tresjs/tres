import { NodeMaterial } from 'three/webgpu'
import { Discard, Fn, screenCoordinate, vec4 } from 'three/tsl'

export class MeshDiscardNodeMaterial extends NodeMaterial {
  constructor() {
    super()

    this.fog = false
    // Every vertex lands on the same clip-space point, so no triangle covers a pixel.
    this.vertexNode = vec4(0)
    this.fragmentNode = Fn(() => {
      // Always true. After a plain `Discard()`, WebGL2 removes the color output and then rejects each draw call.
      Discard(screenCoordinate.x.greaterThanEqual(0))
      return vec4(0)
    })()
    // Shadow passes ignore `vertexNode` and `fragmentNode`, so the mesh still casts shadows as in
    // WebGL. A `positionNode`, `colorNode` or `maskNode` here would change the shadow.
  }
}
