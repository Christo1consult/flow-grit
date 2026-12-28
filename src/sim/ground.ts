import RAPIER from '@dimforge/rapier3d-compat'
import { Vector3 } from 'three'
import { bermSoil, DESCENT, ribbon } from '../tracks/track'

export class Ground {
  private readonly world = new RAPIER.World({ x: 0, y: 0, z: 0 })

  static async create() {
    await RAPIER.init()
    return new Ground()
  }

  private constructor() {
    const { points, indices } = ribbon()
    this.world.createCollider(RAPIER.ColliderDesc.trimesh(points, indices))
    this.world.step() // Build Rapier's spatial index. The bike owns all movement.
  }

  probe(position: Vector3, velocity: Vector3, rolling?: Vector3) {
    const ray = new RAPIER.Ray({ x: position.x, y: 15, z: position.z }, { x: 0, y: -1, z: 0 })
    const hit = this.world.castRayAndGetNormal(ray, DESCENT + 30, false)
    if (!hit) return null
    const normal = new Vector3().copy(hit.normal)
    const point = position.clone().setY(15 - hit.timeOfImpact)
    // Span the tire's footprint across triangle seams. Keep the central
    // height exact, and never bridge a missing surface or a sharp ledge.
    if (rolling) {
      normal.multiplyScalar(2)
      for (const side of [-0.09, 0.09]) {
        ray.origin.x = position.x + side * rolling.x
        ray.origin.z = position.z + side * rolling.z
        const sample = this.world.castRayAndGetNormal(ray, DESCENT + 30, false)
        if (sample && Math.abs(sample.timeOfImpact - hit.timeOfImpact) < 0.09) normal.add(sample.normal)
      }
      normal.normalize()
    }
    const firmness = bermSoil(point.x, point.z)
    return { point, normal, firmness, normalSpeed: velocity.dot(normal), compression: 0, touching: false }
  }

  boomLength(anchor: Vector3, direction: Vector3, length: number, radius = 0) {
    if (radius > 0) {
      // A center ray can miss a bank grazing the edge of the near plane.
      const hit = this.world.castShape(anchor, { x: 0, y: 0, z: 0, w: 1 }, direction,
        new RAPIER.Ball(radius), 0, length, true)
      return hit ? hit.time_of_impact : length
    }
    const hit = this.world.castRay(new RAPIER.Ray(anchor, direction), length, false)
    return hit ? Math.max(0.5, hit.timeOfImpact - 0.25) : length
  }
}
export type Contact = NonNullable<ReturnType<Ground['probe']>>
