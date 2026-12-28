import * as T from 'three'
import { sequence } from './forest-textures'

// A unit terminal shoot, rooted at the origin, growing along +Z with +Y
// towards the sky. Build each prototype once and share it across branches.
export function needleSpray(fir: boolean, seed: number): T.BufferGeometry {
  // Consecutive prototype numbers should not all lean to the same side.
  const random = sequence(Math.imul(seed, 0x9e3779b1))
  const xyz: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = []
  const up = new T.Vector3(0, 1, 0)
  const bark = new T.Color('#6e5b34')
  const old = new T.Color(fir ? '#40604c' : '#475c33')
  const fresh = new T.Color(fir ? '#97b86f' : '#a9bd60')
  function vertex(p: T.Vector3, n: T.Vector3, c: T.Color, light: number) {
    xyz.push(p.x, p.y, p.z)
    normals.push(n.x, n.y, n.z)
    colors.push(c.r * light, c.g * light, c.b * light)
  }

  function shoot(stem: T.Vector3[], radius: number, count: number) {
    const steps = stem.length - 1
    // Use the same bent stem for the bark and every needle attachment.
    // A three-sided cross section stays solid when viewed edge-on.
    for (let i = 0; i <= steps; i++) {
      const axis = stem[Math.min(steps, i + 1)].clone().sub(stem[Math.max(0, i - 1)]).normalize()
      const across = up.clone().cross(axis).normalize()
      const sky = axis.clone().cross(across)
      const start = xyz.length / 3
      for (let j = 0; j < 3; j++) {
        const a = j * Math.PI * 2 / 3
        const n = across.clone().multiplyScalar(Math.cos(a)).addScaledVector(sky, Math.sin(a))
        vertex(stem[i].clone().addScaledVector(n, radius * (1 - .76 * i / steps)), n, bark, .6 + .23 * n.y)
        if (i) {
          const u = start + j, v = start + (j + 1) % 3
          indices.push(u - 3, v - 3, u, u, v - 3, v)
        }
      }
    }

    // Redwood needles lie in two staggered ranks. Fir needles spiral
    // around the twig. Both fold forwards as they approach the bud.
    const roll = (random() - .5) * (fir ? 6.28 : .72)
    const phase = random() * 6.28
    for (let j = 0; j < count; j++) {
      const t = .026 + .96 * (j + .77 * random()) / count
      const segment = Math.floor(t * steps)
      const root = stem[segment].clone().lerp(stem[segment + 1], t * steps - segment)
      const axis = stem[segment + 1].clone().sub(stem[segment]).normalize()
      // Small runs of needles share a curl and tilt.
      const curl = Math.sin(t * 15 + phase)
      const angle = roll + j * (fir ? 2.4 : Math.PI) + (random() - .5) * .84 + .53 * curl
      const outward = up.clone().cross(axis).normalize().applyAxisAngle(axis, angle)
      const normal = axis.clone().cross(outward)
      if (normal.y < 0) normal.negate()
      const reach = (steps === 4 ? .217 : .156) * (.74 + random() * .47 + .16 * curl) * (1 - .47 * t ** 4)
      const advance = .39 + .54 * t ** 2 + random() * .29 + .12 * curl
      const length = outward.clone().addScaledVector(axis, advance).normalize().multiplyScalar(reach)
      length.y += reach * (.24 * random() - .046 + .09 * curl)
      const width = (.013 + .006 * random()) * (steps === 4 ? 1 : .82) * (1 - .24 * t ** 3)
      const edge = normal.clone().cross(length).normalize()
      normal.copy(length).cross(edge).normalize()
      const fold = root.clone().addScaledVector(length, .29 + .23 * random()).addScaledVector(normal, -width * (.48 + .24 * curl))
      const tint = old.clone().lerp(fresh, .06 + .27 * random() + .47 * t * t)
      const light = .8 + .16 * outward.y + .16 * random()
      // Both faces meet on the central ridge. Sweep one edge farther
      // towards the tip so the silhouette breaks up on the brighter side.
      const i = xyz.length / 3
      vertex(root, normal, tint, light * .55)
      vertex(fold.clone().addScaledVector(edge, -width), normal.clone().addScaledVector(edge, -.52).normalize(), tint, light)
      vertex(root.clone().add(length), normal, tint, light * 1.32)
      vertex(fold.addScaledVector(edge, width).addScaledVector(length, .13),
        normal.clone().addScaledVector(edge, .52).normalize(), tint, light * 1.09)
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
  }

  // The leader dips before its newest growth rises into the light. Side
  // shoots start at the joints, spreading and lifting at different angles.
  const lean = .12 * (random() - .5)
  const sag = .036 + random() * .068
  const leader = Array.from({ length: 5 }, (_, i) => {
    const t = i / 4
    return new T.Vector3(lean * Math.sin(t * Math.PI), .052 * t * t - sag * Math.sin(t * Math.PI), .9 * t)
  })
  shoot(leader, .0076, fir ? 74 : 64)
  let side = random() < .5 ? 1 : -1
  for (let i = 1; i <= 2; i++) {
    const base = leader[i]
    const x = side * (.163 + .044 * random())
    const y = (random() - .46) * .21
    const z = .28 + .086 * random()
    shoot([base, base.clone().add(new T.Vector3(.64 * x, .47 * y - .033, .42 * z)),
      base.clone().add(new T.Vector3(x, y, z))], .0052, fir ? 30 : 26)
    side *= -1
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}
