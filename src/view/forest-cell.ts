import * as T from 'three'

// WebGL builds one render list for the two halves of the wide lens.
// Test our static world-space bounds against each half so the other
// half never submits the same branches unless they straddle the seam.
export class ForestCell extends T.InstancedMesh {
  override intersectsFrustum(view: T.Frustum | T.FrustumArray) {
    if (view instanceof T.FrustumArray) {
      const left = view.getFrustum(0)!.intersectsBox(this.boundingBox!)
      const right = view.getFrustum(1)!.intersectsBox(this.boundingBox!)
      this.layers.set(left === right ? 0 : left ? 1 : 2)
      return left || right
    }
    this.layers.set(0)
    return view.intersectsBox(this.boundingBox!)
  }
}
