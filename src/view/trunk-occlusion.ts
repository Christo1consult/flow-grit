import type { Sphere, Vector3 } from 'three'

// March around a diamond in the XZ plane. Nearby directions share a bin,
// including at the wrap. Only the exact plane tests below reject a shoot.
const count = 1024
function bearing(x: number, z: number) {
  const u = x / (Math.abs(x) + Math.abs(z))
  return Math.floor((z < 0 ? 3 - u : 1 + u) * (count / 4)) & (count - 1)
}

type Blocker = {
  x: number, z: number, lo: number, hi: number, width: number,
  fx: number, fz: number, depth: number,
  side: number, bottom: number, top: number,
  sideScale: number, bottomScale: number, topScale: number,
}

type Trunk = {
  base: Vector3, height: number, radius: number, leanX: number, leanZ: number,
  blockers: Blocker[],
}

// Each rectangle stays inside the bark at every eye angle. A shoot is
// hidden only when *one* rectangle covers its entire bounding sphere.
export class TrunkOcclusion {
  private readonly trunks: Trunk[] = []
  private readonly bins = Array.from({ length: count }, () => ({ items: [] as Blocker[], size: 0 }))
  private eyeX = 0
  private eyeY = 0
  private eyeZ = 0

  add(base: Vector3, height: number, radius: number, leanX: number, leanZ: number, old: boolean) {
    if (radius < .2 || height < Math.max(5, 6 * radius)) return
    const lean = Math.hypot(leanX, leanZ)
    const blockers: Blocker[] = []
    function section(lo: number, hi: number, fraction: number) {
      // Center on the leaning axis and inset both sides by the maximum
      // displacement from the center over this section.
      const width = fraction * radius - lean * (hi - lo) / 2
      if (width <= 0) return
      const mid = (lo + hi) / 2
      blockers.push({
        x: base.x + leanX * mid, z: base.z + leanZ * mid,
        lo: base.y + lo, hi: base.y + hi, width,
        fx: 0, fz: 0, depth: 0, side: 0, bottom: 0, top: 0,
        sideScale: 0, bottomScale: 0, topScale: 0,
      })
    }
    // Match the 38% and 68% rings in forest.grow. Allow for the deepest
    // bark ridge and the chord between adjacent angular samples.
    section(0, .38 * height, old ? .72 : .66)
    section(.38 * height, .68 * height, old ? .51 : .395)
    if (blockers.length) this.trunks.push({ base, height, radius, leanX, leanZ, blockers })
  }

  update(eye: Vector3) {
    this.eyeX = eye.x
    this.eyeY = eye.y
    this.eyeZ = eye.z
    for (const bin of this.bins) bin.size = 0
    for (const trunk of this.trunks) {
      const { base, height, radius, leanX, leanZ } = trunk
      const y = eye.y - base.y
      // The trunk mesh is open at its ends. Only use nearby trunks,
      // with the entire near plane outside even the flared collar.
      if (y < -2.6 || y > height) continue
      const dx = base.x + leanX * y - eye.x, dz = base.z + leanZ * y - eye.z
      const limit = 1.66 * radius + .45
      if (dx * dx + dz * dz < limit * limit || dx * dx + dz * dz > 65 * 65) continue
      for (const b of trunk.blockers) {
        const x = b.x - eye.x, z = b.z - eye.z
        const depth = b.depth = Math.sqrt(x * x + z * z)
        b.fx = x / depth
        b.fz = z / depth
        b.side = b.width / depth
        b.bottom = (b.lo - eye.y) / depth
        b.top = (b.hi - eye.y) / depth
        b.sideScale = Math.sqrt(1 + b.side * b.side)
        b.bottomScale = Math.sqrt(1 + b.bottom * b.bottom)
        b.topScale = Math.sqrt(1 + b.top * b.top)
        const first = bearing(x - b.fz * b.width, z + b.fx * b.width)
        const last = bearing(x + b.fz * b.width, z - b.fx * b.width)
        const span = (last - first) & (count - 1)
        for (let i = 0; i <= span; i++) {
          const bin = this.bins[(first + i) & (count - 1)]
          bin.items[bin.size++] = b
        }
      }
    }
  }

  hides(bounds: Sphere) {
    const { center, radius } = bounds
    const x = center.x - this.eyeX, z = center.z - this.eyeZ, y = center.y - this.eyeY
    const bin = this.bins[bearing(x, z)]
    for (let i = 0; i < bin.size; i++) {
      const b = bin.items[i]
      const d = x * b.fx + z * b.fz
      // Signed distances to the rectangle and the four planes through
      // its edges and the eye. Scale the radius by each normal's length.
      if (d > b.depth + radius &&
          Math.abs(x * b.fz - z * b.fx) + radius * b.sideScale < d * b.side &&
          y - radius * b.bottomScale > d * b.bottom &&
          y + radius * b.topScale < d * b.top) return true
    }
    return false
  }
}
