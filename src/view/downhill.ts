// Original Flow/Grit downhill chassis. Axles are supplied by the contact model.
// All the small parts in a rigid assembly share a single vertex-coloured mesh.
import * as T from 'three'
import { FORK_SAG, REAR_SAG } from '../sim/suspension'
import { bikeUV, enamel, machined, rollingRubber, spokeFinish, treadDust, type Finish } from './bike-finish'
import type { ModelPose, WheelContact } from './rider'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const up = v(0, 1), right = v(1), back = v(0, 0, 1)
const pi = Math.PI
const sides = [-1, 1]
export const tireRadius = 0.365
const coat = (tile: Finish, color = '#ffffff') => ({ tile, color })
type Tint = string | ReturnType<typeof coat>
const black = '#15191e', carbon = '#272e35', type = '#e4e4d8'
const alloy = coat('alloy', '#99a3ab'), steel = coat('alloy', '#ebeff0')
const paint = coat('paint'), stay = coat('stay'), gold = coat('slider')
const composite = coat('composite')
const box = new T.BoxGeometry()
const shaft = new T.CylinderGeometry(1, 1, 1, 12)
const axis = (n: T.Vector3, radians: number) => new T.Quaternion().setFromAxisAngle(n, radians)
const align = (a: T.Vector3, b: T.Vector3) =>
  new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())

// Bake transforms once at assembly time. No objects per spoke, bolt or tread block.
class Parts {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private uv: number[] = []
  private indices: number[] = []

  part(g: T.BufferGeometry, color: Tint, at = v(), size = v(1, 1, 1), rotation = new T.Quaternion()) {
    const tint = new T.Color(typeof color === 'string' ? color : color.color)
    const surface = typeof color === 'string' ? 'plain' : color.tile
    const matrix = new T.Matrix4().compose(at, rotation, size)
    const normal = new T.Matrix3().getNormalMatrix(matrix)
    const point = v()
    const start = this.positions.length / 3
    const { position, normal: normals, uv } = g.attributes
    const knob = surface === 'tread' || surface === 'shoulder'
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(matrix)
      this.positions.push(point.x, point.y, point.z)
      const dust = knob ? treadDust(point) : 1
      this.colors.push(tint.r * dust, tint.g * dust, tint.b * dust)
      point.fromBufferAttribute(normals, i)
      let tile = surface
      if (knob && i < g.userData.crownStart) tile = 'wall'
      if (surface === 'axle' && Math.abs(point.y) < 1) tile = 'alloy'
      point.applyNormalMatrix(normal)
      this.normals.push(point.x, point.y, point.z)
      bikeUV(this.uv, tile, uv.getX(i), uv.getY(i))
    }
    for (let i = 0; i < (g.index?.count ?? position.count); i++) {
      this.indices.push(start + (g.index?.getX(i) ?? i))
    }
  }

  rod(a: T.Vector3, b: T.Vector3, radius: number, tint: Tint, endRadius = radius) {
    const g = radius === endRadius ? shaft : new T.CylinderGeometry(endRadius / radius, 1, 1, 12)
    this.part(g, tint, a.clone().lerp(b, 0.5), v(radius, a.distanceTo(b), radius), align(a, b))
  }

  axle(at: T.Vector3, radius: number, width: number, tint: Tint) {
    if (typeof tint !== 'string' && tint.tile === 'alloy' && radius > .004 && radius < .02) {
      tint = coat('axle', tint.color)
    }
    this.part(shaft, tint, at, v(radius, width, radius), axis(back, pi / 2))
  }

  ring(radius: number, thickness: number, x: number, tint: Tint, start = 0, sweep = 2 * pi) {
    const g = new T.TorusGeometry(radius, thickness, 8, Math.max(4, Math.ceil(radius * sweep * 54)), sweep)
    g.rotateY(pi / 2).rotateX(start)
    this.part(g, tint, v(x))
  }

  hose(path: T.Vector3[], radius: number, color: Tint = black) {
    this.part(new T.TubeGeometry(new T.CatmullRomCurve3(path), 22, radius, 6), color)
  }

  // A variable section along a sagittal path. Width & depth are radii.
  loft(color: Tint, sections: [number, number, number, number, number][], yaw = 0) {
    const verts = [], faces = [], uv = []
    const n = 16
    const decal = typeof color !== 'string' && color.tile === 'downTube'
    // Run the artwork along the tube, in metres of arc length. The two
    // sides of the down tube read in opposite directions in local space.
    const distance = [0]
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1], b = sections[i]
      distance.push(distance[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
    }
    for (const [i, [x, y, z, width, depth]] of sections.entries()) {
      const a = sections[Math.max(i - 1, 0)]
      const b = sections[Math.min(i + 1, sections.length - 1)]
      const pitch = Math.atan2(b[1] - a[1], b[2] - a[2])
      const along = distance[i] / distance[distance.length - 1]
      // Spend more texels on the straight, lettered span between the joints.
      const u = decal ? T.MathUtils.lerp(along, T.MathUtils.smoothstep(along, 0, 1), .31) : along
      for (let j = 0; j < n; j++) {
        const t = 2 * pi * j / n
        const d = Math.sin(t) * depth
        verts.push(x + Math.cos(t) * width, y + Math.cos(pitch) * d, z - Math.sin(pitch) * d)
        const across = .5 + .5 * Math.sin(t)
        uv.push(u, decal ? T.MathUtils.smoothstep(across, 0, 1) : across)
        if (!i) continue
        const e = (i - 1) * n + j, f = (i - 1) * n + (j + 1) % n
        faces.push(e, f, e + n, f, f + n, e + n)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(faces)
    g.computeVertexNormals()
    if (yaw) g.rotateY(yaw)
    if (!decal) return this.part(g, color)
    // Split only the UVs after smoothing. A triangle crossing the change
    // of reading direction otherwise stretches the full graphic into a seam.
    const tube = g.toNonIndexed()
    const { position, uv: artwork } = tube.attributes
    for (let i = 0; i < position.count; i += 3) {
      if (position.getX(i) + position.getX(i + 1) + position.getX(i + 2) <= 0) continue
      for (let j = i; j < i + 3; j++) artwork.setX(j, 1 - artwork.getX(j))
    }
    this.part(tube, color)
  }

  mesh(parent: T.Object3D, material = machined) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.indices)
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}

// A broad braking edge with clipped corners and a ramp on the leading side.
// Keep the worn crest at the original height. Split its UVs from the skirt.
function treadBlock() {
  const outline = [[-.5, -.46], [.5, -.46], [.5, .21], [.28, .5], [-.28, .5], [-.5, .21]]
  const vertices = [], normals = [], uv = [], faces = []
  const n = outline.length
  const crownStart = 3 * n, root = -1.1
  for (const [level, scale, tilt] of [[root, 1.07, .16], [.31, .98, .51], [.5, .83, 1], [.5, .83, 1]]) {
    for (const [i, [x, z]] of outline.entries()) {
      const k = vertices.length / 3
      const next = k + (i + 1) % n - i
      vertices.push(x * scale, level, z * scale - .09 * level)
      const side = level === .5 ? .54 : 1.8
      normals.push(side * x, tilt, side * z)
      if (k < crownStart) {
        uv.push(.5 + x, (level - root) / (.5 - root))
        if (level < .5) faces.push(k, k + n, next, next, k + n, next + n)
      } else {
        uv.push(.5 + x, .5 - z)
        if (i > 0 && i < n - 1) faces.push(crownStart, k + 1, k)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.userData.crownStart = crownStart
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  return g
}

// A flat friction band with swept cooling slots. Both sides share the
// same cutouts. The pad wear runs around the disc, across all the slots.
function brakeDisc(metal: Parts) {
  const segments = 96
  const band = new T.RingGeometry(.085, .101, segments, 3)
  const { position, uv } = band.attributes
  const indices = []
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / (segments + 1)), step = i % (segments + 1)
    const r = .085 + row * .016 / 3, angle = 2 * pi * step / segments + row * .041
    position.setXY(i, r * Math.cos(angle), r * Math.sin(angle))
    uv.setXY(i, step / segments, row / 3)
    if (row === 3 || step === segments || (row === 1 && step % 4 === 0)) continue
    const j = i + segments + 1
    indices.push(i, j, i + 1, j, j + 1, i + 1)
  }
  band.setIndex(indices)
  for (const s of sides) {
    const g = band.clone().rotateY(s * pi / 2)
    if (s < 0) {
      g.scale(1, 1, -1)
      g.setIndex(indices.slice().reverse())
    }
    metal.part(g, coat('rotor'), v(-.055 + s * .001))
  }
  metal.ring(.1, .0012, -.055, alloy)
  metal.axle(v(-.055), .026, .005, carbon)
  for (let i = 0; i < 6; i++) {
    const point = (r: number, d: number) => v(-.055, r).applyAxisAngle(right, i * pi / 3 + d)
    metal.rod(point(.018, -.57), point(.086, 0), .008, carbon, .004)
    metal.rod(point(.049, -.14), point(.086, -.28), .004, carbon, .003)
    metal.axle(point(.021, -.48), .004, .008, alloy)
    metal.axle(point(.085, 0), .0055, .007, carbon)
    metal.axle(point(.085, 0), .003, .008, alloy)
  }
}

// Keep the original crossed lacing. Thin wires are often narrower than a
// pixel in chase, so draw their coverage instead of hard cylinder edges.
function spokes() {
  const positions = [], axes = [], uv = [], faces = []
  for (const s of sides) {
    for (let i = 0; i < 16; i++) {
      const a = i * pi / 8 + s * pi / 32
      const end = v(0, .293).applyAxisAngle(right, a)
      const start = v(s * .035, .023).applyAxisAngle(right, a + (i % 2 ? 1.03 : -1.03))
      const direction = end.clone().sub(start).normalize()
      // Subdivide where the wire sweeps a wider arc. Widen the last
      // nine millimetres into the ferrule underneath the rim.
      for (const t of [0, .12, .36, .65, .95, .967, 1]) {
        const k = positions.length / 3
        const p = start.clone().lerp(end, t)
        for (const side of sides) {
          positions.push(p.x, p.y, p.z)
          axes.push(direction.x, direction.y, direction.z)
          uv.push(side, t >= .967 ? .0042 : .0025)
        }
        if (t) faces.push(k - 2, k, k - 1, k - 1, k, k + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('spokeAxis', new T.Float32BufferAttribute(axes, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  return new T.Mesh(g, spokeFinish())
}

function wheels() {
  const tire = new Parts()
  tire.part(new T.TorusGeometry(0.328, 0.0315, 20, 104).rotateY(pi / 2), coat('casing'))
  const tread = coat('tread', '#fffaf5'), shoulder = coat('shoulder', '#dfdcd6')
  const block = treadBlock()
  // Alternating chevron center lugs and staggered shoulder knobs.
  for (let i = 0; i < 64; i++) {
    const a = pi * i / 32
    const roll = axis(right, a)
    for (const s of sides) {
      const stagger = i % 2 ? 1 : -1
      tire.part(block, tread, v(s * (.0095 + stagger * .002), .36, 0).applyQuaternion(roll),
        v(.014, .009, .022), roll.clone().multiply(axis(up, s * stagger * .32)))
      tire.part(block, shoulder, v(s * .026, .348, .013).applyQuaternion(roll),
        v(.015, .011, .024), roll.clone().multiply(axis(back, -s * .73)).multiply(axis(up, s * stagger * .15)))
    }
  }
  const metal = new Parts()
  metal.ring(0.302, 0.013, 0, coat('rim'))
  metal.axle(v(), 0.017, 0.112, carbon)
  metal.axle(v(), 0.009, 0.158, alloy)
  for (const s of sides) {
    tire.ring(0.325, 0.0014, s * 0.031, '#635443')
    tire.ring(0.315, 0.0016, s * 0.029, '#423b34')
    metal.axle(v(s * 0.035), 0.027, 0.006, black)
    metal.axle(v(s * 0.04), 0.021, 0.003, paint)
    for (let i = 0; i < 3; i++) {
      const a = i * 2 * pi / 3
      metal.ring(0.302, 0.003, 0.012 * s, type, a, 0.28)
      for (let j = 0; j < 3; j++) metal.ring(0.302, 0.003, 0.012 * s, paint, a + 0.3 + j * 0.048, 0.028)
      tire.ring(0.338, 0.003, 0.029 * s, '#60564d', a + 0.69, 0.125)
      tire.ring(0.338, 0.003, 0.029 * s, '#e5b15c', a + 0.84, 0.04)
    }
  }
  brakeDisc(metal)
  // Each wheel shares its angle of exposure across rubber and spokes.
  // Both wheel assemblies still reuse the same buffers and maps.
  const front = new T.Group(), rear = new T.Group()
  const frontWires = spokes(), rearWires = frontWires.clone()
  rearWires.material = frontWires.material.clone()
  const frontSweep = frontWires.material.uniforms.sweep, rearSweep = rearWires.material.uniforms.sweep
  const frontPatch = new T.Vector4(), rearPatch = new T.Vector4()
  const frontTire = tire.mesh(front, rollingRubber(frontSweep, frontPatch))
  const rearTire = frontTire.clone()
  rearTire.material = rollingRubber(rearSweep, rearPatch)
  const hub = metal.mesh(front)
  front.add(frontWires)
  rear.add(rearTire, hub.clone(), rearWires)
  return { front, rear, frontSweep, rearSweep, frontPatch, rearPatch }
}

const bb = v(0, 0.36, 0.146)
const pivot = v(0, 0.465, 0.171)
const rockerPivot = v(0, 0.648, 0.195)
const shockBase = v(0, 0.464, 0.008)
const head = v(0, 0.904, -0.34)
const seat = v(0, 0.895, 0.25)

// Inner and outer plates straddle the rollers. Each run supplies its first
// pin and meets the next run at the last point, independent of crank angle.
const roller = new T.CylinderGeometry(1, 1, 1, 6).rotateZ(pi / 2)
function chain(parts: Parts, path: T.Vector3[]) {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], q = align(a, b)
    const mid = a.clone().lerp(b, .5)
    // Oily steel has a broad highlight. Keep the pin heads close to the
    // plates in value so the entire strand reads at a few pixels wide.
    parts.part(roller, '#716e6a', a, v(.008, .004, .004))
    parts.part(roller, '#bfbbb1', a, v(.010, .0021, .0021))
    for (const s of sides) {
      const x = mid.x + s * (i % 2 ? .0037 : .0022)
      parts.part(box, i % 2 ? '#9b968d' : '#858177', v(x, mid.y, mid.z), v(.0016, a.distanceTo(b), .0066), q)
    }
  }
}

function triangle(parent: T.Group) {
  const tubes = new Parts()
  tubes.loft(coat('downTube'), [
    [0, 0.896, -0.334, 0.038, 0.034], [0, 0.786, -0.218, 0.04, 0.045],
    [0, 0.473, -0.059, 0.043, 0.043], [0, 0.403, -0.008, 0.046, 0.046],
    [0, 0.359, 0.115, 0.051, 0.046], [0, 0.364, 0.156, 0.048, 0.04],
  ])
  tubes.loft(paint, [
    [0, 0.944, -0.32, 0.037, 0.043], [0, 0.893, -0.257, 0.036, 0.04],
    [0, 0.665, 0.105, 0.025, 0.023], [0, 0.637, 0.191, 0.034, 0.031],
  ])
  tubes.loft(paint, [
    [0, 0.361, 0.145, 0.044, 0.041], [0, 0.47, 0.171, 0.04, 0.044],
    [0, 0.607, 0.189, 0.027, 0.025], [0, 0.687, 0.206, 0.025, 0.023],
    [0, 0.77, 0.226, 0.021, 0.021],
  ])
  tubes.rod(v(0, 0.85, -0.367), v(0, 0.974, -0.306), 0.038, paint, 0.033)
  tubes.axle(bb, 0.045, 0.09, paint)
  tubes.axle(pivot, 0.033, 0.08, paint)
  // High-contrast enamel stripes under the top tube.
  for (let i = 0; i < 3; i++) {
    const at = v(0, 0.74 - i * 0.023, -0.195 + i * 0.0117)
    tubes.rod(at, at.clone().add(v(0, 0.014, -0.0071)), 0.045, i === 0 ? type : carbon)
  }
  tubes.mesh(parent, enamel)
  const fittings = new Parts()
  // Upper and lower headset cups seat against the welded head tube.
  const lower = v(0, .85, -.367), upper = v(0, .974, -.306)
  const headset = upper.clone().sub(lower).normalize()
  for (const [at, sign] of [[lower, -1], [upper, 1]] as const) {
    const lip = at.clone().addScaledVector(headset, .003 * sign)
    const end = lip.clone().addScaledVector(headset, .006 * sign)
    fittings.rod(at, lip, .04, carbon)
    fittings.rod(lip, end, .0385, composite, .032)
  }
  chain(fittings, Array.from({ length: 18 }, (_, i) =>
    v(.061, .069).applyAxisAngle(right, (i / 17 - 1) * pi).add(bb)))
  fittings.rod(v(0, 0.746, 0.22), v(0, 0.841, 0.242), 0.016, carbon)
  fittings.rod(v(0, 0.755, 0.222), v(0, 0.78, 0.228), 0.024, black)
  fittings.rod(v(0, .776, .227), v(0, .782, .228), .0245, composite, .021)
  fittings.axle(v(0, .766, .246), .008, .031, carbon)
  fittings.axle(v(0, .766, .246), .005, .033, alloy)
  fittings.axle(v(0, .837, .243), .014, .055, composite)
  fittings.axle(v(0, .837, .243), .008, .058, alloy)
  // A swept shell under the flared saddle tail, with the rails tucked into it.
  fittings.loft('#45484b', [
    [0, .868, .12, .013, .005], [0, .868, .21, .02, .008],
    [0, .866, .257, .031, .008], [0, .867, .314, .065, .009],
    [0, .874, .351, .058, .009], [0, .887, .377, .026, .004],
  ])
  fittings.loft(coat('saddle'), [
    [0, 0.872, 0.105, 0.007, 0.005], [0, 0.875, 0.122, 0.021, 0.014],
    [0, .878, .223, .025, .016], [0, .877, .26, .036, .017],
    [0, .876, .301, .066, .018], [0, .88, .326, .071, .019],
    [0, .887, .353, .063, .019], [0, .891, .372, .045, .012],
    [0, .891, .379, .027, .007], [0, .89, .381, .002, .001],
  ])
  for (const s of sides) {
    fittings.hose([v(.013*s, .871, .148), v(.019*s, .842, .19), v(.021*s, .837, .213),
      v(.021*s, .837, .27), v(.03*s, .844, .313), v(.041*s, .876, .343)], .004, alloy)
    fittings.rod(v(0.029*s, 0.418, -0.018), v(0.022*s, shockBase.y, shockBase.z), 0.016, carbon)
  }
  for (const pin of [pivot, rockerPivot, shockBase]) {
    fittings.axle(pin, 0.019, 0.097, carbon)
    fittings.axle(pin, 0.011, 0.1, steel)
    fittings.axle(pin, 0.006, 0.102, black)
  }
  fittings.rod(v(0, 0.322, 0.141), v(0, 0.37, 0.005), 0.025, black)
  fittings.mesh(parent)
}

// Place a positive-Y assembly between moving pins. Only the axial scale changes.
function between(mesh: T.Mesh, length: number) {
  const delta = v()
  return (a: T.Vector3, b: T.Vector3) => {
    delta.subVectors(b, a)
    mesh.position.copy(a)
    mesh.scale.y = delta.length() / length
    mesh.quaternion.setFromUnitVectors(up, delta.normalize())
  }
}

function swingarm(parent: T.Group, frame: T.Group) {
  const lower = new Parts(), upper = new Parts(), lever = new Parts(), shock = new Parts()
  for (const s of sides) {
    // Drop the protected drive-side arm under the upper run of chain.
    lower.loft(s > 0 ? '#384149' : stay, [
      [.038*s, 0, 0, .012, .022], [.042*s, .051, .006, .011, .021],
      [.052*s, .123, s > 0 ? .054 : .013, .011, .019],
      [.057*s, .157, s > 0 ? .062 : .016, .012, .017],
      [.066*s, .293, s > 0 ? .038 : .009, .011, .015],
      [.072*s, .411, .012, .01, .014], [.072*s, .46, 0, .012, .019],
    ])
    lower.axle(v(.039*s), .024, .026, composite)
    lower.axle(v(.053*s), .016, .005, alloy)
    lower.axle(v(.056*s), .010, .003, carbon)
    lower.axle(v(.058*s), .006, .003, steel)
    lower.axle(v(0.072*s, 0.46), 0.021, 0.025, carbon)
    lower.axle(v(0.072*s, 0.46), 0.012, 0.03, steel)
    lower.axle(v(.072*s, .46), .008, .031, carbon)
    upper.loft(stay, [
      [.042*s, 0, 0, .012, .018], [.052*s, .042, -.01, .012, .016],
      [.059*s, .093, -.014, .012, .015], [.067*s, .195, -.009, .01, .012],
      [.071*s, .332, -.006, .01, .012], [.072*s, .404, -.004, .009, .013],
      [.072*s, .45, 0, .01, .018],
    ])
    upper.axle(v(.043*s), .02, .025, composite)
    upper.axle(v(.055*s), .013, .006, alloy)
    upper.axle(v(.059*s), .007, .004, carbon)
    lever.rod(v(s*0.034, 0.004, 0.081), v(s*0.034), 0.018, carbon, 0.026)
    lever.rod(v(s*0.034), v(s*0.024, 0.014, -0.115), 0.026, carbon, 0.017)
    lever.axle(v(s * .035, .004, .081), .02, .025, composite)
    lever.axle(v(s * .035), .027, .024, composite)
    lever.axle(v(s * .046), .019, .004, alloy)
  }
  // Ribbed chain-slap pad and the shift housing share the moving arm.
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    lower.axle(v(.058 + .008*t, .17 + .126*t, .046 - .022*t), .006, .021, composite)
  }
  lower.hose([v(.058, .163, .071), v(.075, .198, .059), v(.078, .277, .046),
    v(.083, .39, .018), v(.083, .432, .006), v(.076, .46)], .003)
  for (const [y, z] of [[.198, .059], [.277, .046], [.39, .018]]) {
    lower.axle(v(.066 + (y - .198) * .042, y, z), .006, .027, carbon)
  }
  const stayPin = v(0, 0.004, 0.081), shockPin = v(0, 0.014, -0.115)
  for (const pin of [stayPin, shockPin]) {
    lever.axle(pin, 0.014, 0.099, alloy)
    lever.axle(pin, 0.008, 0.101, black)
  }
  // A rear caliper clamped to the left seatstay next to the disc.
  upper.loft(composite, [
    [-.056, .365, -.037, .012, .009], [-.056, .359, -.023, .017, .022],
    [-.056, .355, .009, .018, .023], [-.056, .359, .03, .013, .016],
    [-.056, .363, .039, .006, .005],
  ])
  for (const z of [-.019, .017]) {
    upper.axle(v(-.065, .359, z), .014, .036, carbon)
    upper.axle(v(-.083, .359, z), .006, .004, alloy)
  }
  upper.hose([v(-.049), v(-.071, .08, -.014), v(-.083, .275), v(-.077, .322, .012), v(-.061, .345, .017)], .003)
  for (const y of [.16, .275]) upper.axle(v(-.077, y), .006, .018, carbon)
  const rocker = lever.mesh(frame)
  rocker.position.copy(rockerPivot)
  const lowerArm = between(lower.mesh(parent, enamel), 0.46)
  const seatStay = between(upper.mesh(parent, enamel), 0.45)

  shock.rod(v(), v(0, 0.15), 0.021, carbon)
  shock.rod(v(0, 0.15), v(0, 0.24), 0.011, coat('chrome'))
  for (const y of [0.026, 0.213]) shock.rod(v(0, y), v(0, y + 0.011), 0.034, black)
  const turns = Array.from({length: 113}, (_, i) => {
    const a = i * pi / 8
    return v(0.028 * Math.cos(a), 0.036 + i * 0.177 / 112, 0.028 * Math.sin(a))
  })
  shock.part(new T.TubeGeometry(new T.CatmullRomCurve3(turns), 132, 6e-3, 8), coat('spring'))
  const coil = between(shock.mesh(frame, enamel), 0.24)
  const axlePin = v(), lowerPin = v(), eye = v()
  return (compression: number, rearHub: T.Vector3) => {
    rocker.rotation.x = (REAR_SAG - compression) * 3.3
    eye.copy(shockPin).applyQuaternion(rocker.quaternion).add(rockerPivot)
    coil(shockBase, eye)
    axlePin.copy(stayPin).applyQuaternion(rocker.quaternion).add(rockerPivot)
      .applyQuaternion(frame.quaternion).add(frame.position)
    lowerPin.copy(pivot).applyQuaternion(frame.quaternion).add(frame.position)
    seatStay(axlePin, rearHub)
    lowerArm(lowerPin, rearHub)
  }
}

// Two windows leave a solid bridge across the spindle. Chamfer all the
// edges, including the inside of the cage where the alloy catches the sun.
function platform() {
  const cage = new Parts()
  const deck = new T.Shape()
  deck.moveTo(-40, -51).lineTo(40, -51).lineTo(53, -34).lineTo(53, 34)
    .lineTo(40, 51).lineTo(-40, 51).lineTo(-53, 34).lineTo(-53, -34).closePath()
  for (const s of sides) {
    const slot = new T.Path()
    slot.moveTo(-39, 9 * s).lineTo(-33, 35 * s).lineTo(33, 35 * s).lineTo(39, 9 * s).closePath()
    deck.holes.push(slot)
  }
  const plate = new T.ExtrudeGeometry(deck, {
    depth: 9, bevelThickness: 1.7, bevelSize: 1.7, bevelSegments: 1,
  })
  plate.translate(0, 0, -4.5).rotateX(-pi / 2)
  cage.part(plate, coat('alloy', '#64656a'), v(), v(.001, .001, .001))
  cage.axle(v(), .009, .111, carbon)
  cage.axle(v(), .0062, .114, alloy)
  // The teeth rise 3.8 mm above either face. On the loaded side the
  // last millimetre beds into the soft rubber below the ball of the foot.
  const pin = new T.CylinderGeometry(.002, .002, .020, 6)
  const tooth = coat('alloy', '#84817a')
  for (const s of sides) {
    for (const x of [-.036, -.021, 0, .021, .036]) cage.part(pin, tooth, v(x, 0, .043 * s))
    for (const z of [-.019, .019]) cage.part(pin, tooth, v(.046 * s, 0, z))
  }
  return cage
}

// Each cog has a polished flank and a narrower tooth tip. Keep
// the original pitch diameter so the chain still feeds onto the sixth.
function sprocket(r: number) {
  const teeth = Math.round(2 * pi * r / .0127)
  const cog = new T.CylinderGeometry(r, r, .0025, teeth * 4)
  const p = cog.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const phase = Math.round(Math.atan2(x, z) * 2 * teeth / pi) & 3
    const tip = phase === 1 || phase === 2
    const scale = 1 + (tip ? .0016 : -.0019) / r
    p.setXYZ(i, x * scale, p.getY(i), z * scale)
  }
  cog.computeVertexNormals()
  return cog.rotateZ(pi / 2)
}

function drivetrain(parent: T.Group, frame: T.Group) {
  const gear = new Parts()
  for (let i = 0; i < 7; i++) {
    const r = 0.057 - i * 0.0053, x = 0.041 + i * 0.004
    // Dull, oily teeth share a broader highlight than the polished flank.
    gear.part(sprocket(r), i % 2 ? '#999185' : '#74716e', v(x))
    gear.ring(r - .0035, .0014, x, coat('rotor', '#ada9a4'))
  }
  gear.axle(v(.067), .016, .007, carbon)
  gear.axle(v(.071), .011, .003, alloy)
  const guide = v(.061, -.065, .016), tension = v(.061, -.137, -.011)
  gear.loft(composite, [
    [.084, 0, 0, .011, .014], [.089, -.022, .025, .015, .018],
    [.091, -.038, .033, .017, .021], [.088, -.052, .026, .015, .019],
    [.079, guide.y, guide.z, .012, .016],
  ])
  gear.axle(v(.081), .014, .032, carbon)
  gear.axle(v(.098), .009, .004, alloy)
  gear.axle(v(.09, -.038, .033), .018, .041, '#393f43')
  gear.axle(v(.111, -.038, .033), .013, .004, carbon)
  gear.axle(v(.113, -.038, .033), .007, .004, alloy)
  gear.hose([v(.073), v(.077, -.009, .054), v(.085, -.034, .075), v(.092, -.05, .041)], .003)
  for (const at of [guide, tension]) {
    gear.axle(at, .02, .007, black)
    gear.axle(at, .013, .021, composite)
    gear.axle(at, .006, .034, alloy)
  }
  for (const x of [.052, .071]) {
    for (const s of sides) {
      gear.loft('#343b42', [
        [x, guide.y, guide.z + .009*s, .004, .007],
        [x, -.092, .005 + .01*s, .003, .004],
        [x, -.118, -.007 + .008*s, .003, .004],
        [x, tension.y, tension.z + .006*s, .004, .005],
      ])
    }
  }
  // Thread the return strand over the cassette and around both pulleys.
  // Reverse the bend at the guide so the straight sections leave tangentially.
  const wrap = (at: T.Vector3, r: number, start: number, end: number) =>
    Array.from({ length: 7 }, (_, i) => v(0, r).applyAxisAngle(right, start + (end - start) * i / 6).add(at))
  gear.hose([...wrap(v(.061), .031, 0, 2.22), ...wrap(guide, .021, 2.22 - pi, 1.35 - pi),
    ...wrap(tension, .021, 1.35, pi)], .0037, '#787976')
  const mech = gear.mesh(parent)
  const cranks = new Parts()
  cranks.axle(v(), 0.024, 0.183, carbon)
  cranks.ring(.064, .004, .061, alloy)
  cranks.ring(.059, .006, .061, black)
  for (let i = 0; i < 5; i++) {
    const lug = v(0.061, 0.061).applyAxisAngle(right, i * 2 * pi / 5)
    cranks.rod(v(0.061), lug, 0.009, carbon)
    cranks.axle(lug, .008, .019, carbon)
    cranks.axle(lug, .004, .021, steel)
  }
  const pedals = sides.map(s => {
    cranks.rod(v(0.081*s), v(0.09*s, 0, 0.165*s), 0.019, composite, 0.014)
    cranks.axle(v(0.094*s, 0, 0.165*s), 0.013, 0.034, alloy)
    return platform().mesh(parent)
  })
  const drive = cranks.mesh(frame)
  drive.position.copy(bb)
  const chains = sides.map(s => {
    const strand = new Parts()
    const path = Array.from({ length: 37 }, (_, i) => v(0, .466 * i / 36))
    chain(strand, s < 0 ? path.reverse() : path)
    return between(strand.mesh(parent), 0.466)
  })
  const ring = v(), cog = v()
  return (crank: number, rearHub: T.Vector3) => {
    mech.position.copy(rearHub)
    drive.rotation.x = -crank
    for (let i = 0; i < 2; i++) {
      const s = sides[i]
      const pedal = pedals[i].position
      pedal.set(0.147*s, 0, 0.165*s).applyQuaternion(drive.quaternion).add(bb)
        .applyQuaternion(frame.quaternion).add(frame.position)
      ring.set(0.061, s*0.069, 0).add(bb).applyQuaternion(frame.quaternion).add(frame.position)
      cog.set(.061, s > 0 ? .031 : tension.y - .021, s > 0 ? 0 : tension.z).add(rearHub)
      chains[i](ring, cog)
    }
    return pedals
  }
}

// A split clamp carries the master cylinder ahead of the bar. Nest
// the reach of the curved blade in the hooked forefinger on each hand.
function controls(parts: Parts, side: number) {
  const p = (x: number, y = .15, z = -.013) => v(side * x, y, z)
  const bar = [v(0, .122, -.046), p(.081, .122, -.046), p(.154, .15, -.028), p(.291)]
  parts.hose(bar, .014, carbon)
  parts.axle(p(.344), .016, .122, '#1e2021')
  parts.axle(p(.286), .017, .011, alloy)
  parts.axle(p(.293), .0177, .003, black)
  parts.axle(p(.402), .017, .01, black)
  parts.axle(p(.407), .016, .005, paint)
  parts.axle(p(.41), .012, .003, carbon)
  parts.axle(p(.412), .0065, .002, alloy)

  parts.axle(p(.26, .15, -.016), .019, .017, composite)
  parts.rod(p(.26), p(.252, .123, -.062), .013, carbon, .011)
  parts.axle(p(.241, .124, -.057), .011, .04, black)
  parts.axle(p(.222, .124, -.057), .007, .008, alloy)
  parts.part(box, composite, p(.243, .132, -.057), v(.036, .007, .019))
  parts.rod(p(.262, .112, -.065), p(.262, .132, -.065), .008, carbon)
  parts.rod(p(.262, .131, -.065), p(.262, .134, -.065), .005, alloy)
  parts.rod(p(.262, .134, -.065), p(.262, .135, -.065), .0025, black)
  // Flatten the finger pad and flare the tip past the knuckle. Turn
  // this loft across the bike so its long axis follows the handlebar.
  parts.loft('#81878a', [
    [.065 * side, .122, .259, .006, .006], [.066 * side, .122, .265, .009, .008],
    [.075 * side, .119, .278, .007, .007], [.078 * side, .117, .293, .005, .007],
    [.077 * side, .114, .306, .004, .0075], [.0765 * side, .113, .316, .004, .0075],
    [.077 * side, .112, .325, .0045, .0065], [.081 * side, .111, .331, .006, .006],
    [.083 * side, .111, .335, .004, .0045], [.084 * side, .111, .337, .0003, .0003],
  ], side * pi / 2)
  // Brake hoses cross in front of the cockpit, leaving slack for steering.
  parts.hose([p(.222, .124, -.057), p(.178, .097, -.109), p(-.082, .027, -.141),
    p(-.123, -.063, -.087), p(-.021, -.054, -.022)], .003)
}

function fork(parent: T.Group) {
  const lowers = new Parts(), crowns = new Parts()
  for (const s of sides) {
    const x = s * 0.079
    lowers.axle(v(x), 0.024, 0.034, black)
    lowers.axle(v(x), 0.013, 0.04, steel)
    lowers.axle(v(x), 0.009, 0.042, carbon)
    lowers.rod(v(x), v(x, 0.344), 0.021, composite, 0.026)
    lowers.rod(v(x, 0.107), v(x, 0.289), 0.024, coat('lower'), 0.0255)
    for (let i = 0; i < 3; i++) {
      const y = 0.214 + i * 0.021
      lowers.rod(v(x, y), v(x, y + 0.011), 0.026, type)
    }
    lowers.rod(v(x, 0.327), v(x, 0.35), 0.028, black)
    // The seal moves with the lower. A thin retaining band catches
    // light just below the tapered rubber wiper.
    lowers.rod(v(x, 0.345), v(x, 0.352), 0.0285, carbon, 0.026)
    lowers.rod(v(x, 0.352), v(x, 0.362), 0.0255, black, 0.021)
    lowers.rod(v(x, 0.353), v(x, 0.356), 0.0255, alloy, 0.024)
    // At full extension the crown can sit 663 mm from the axle.
    // Leave the stanchion inside the 350 mm lower even at that reach.
    crowns.rod(v(x, -0.33), v(x, 0.104), 0.019, gold)
    for (const y of [-0.077, 0.088]) {
      crowns.rod(v(0, y), v(x, y), 0.022, black, 0.016)
      crowns.rod(v(x, y - 0.012), v(x, y + 0.012), 0.025, carbon)
    }
    crowns.rod(v(x, .101), v(x, .106), .018, alloy, .016)
    crowns.rod(v(x, .106), v(x, .112), .013, s > 0 ? '#eb3c24' : '#3999da', .011)
    crowns.rod(v(x, .112), v(x, .113), .005, carbon)
  }
  lowers.hose([v(-0.079, 0.274), v(-0.066, 0.379), v(0, 0.403),
    v(0.066, 0.379), v(0.079, 0.274)], 0.014, carbon)
  lowers.loft(composite, [
    [-.056, .093, .009, .003, .002], [-.056, .09, .018, .016, .017],
    [-.056, .081, .043, .019, .023], [-.056, .065, .065, .016, .017],
    [-.056, .054, .074, .002, .003],
  ])
  for (const a of [.31, .68]) {
    const piston = v(-.063, .093).applyAxisAngle(right, a)
    lowers.axle(piston, .014, .038, carbon)
    lowers.axle(piston, .006, .041, alloy)
  }
  lowers.hose([v(-0.063, 0.069, 0.05), v(-0.064, 0.113, 0.045),
    v(-0.095, 0.238, 0.028), v(-0.1, 0.33, 0.01)], 0.003)
  const sliders = lowers.mesh(parent, enamel)
  const yoke = crowns.mesh(parent)
  const cockpit = new Parts()
  cockpit.rod(v(0, 0.071, 0.04), v(0, 0.124, -0.045), 0.021, carbon)
  cockpit.axle(v(0, 0.122, -0.046), 0.023, 0.056, black)
  for (const s of sides) {
    controls(cockpit, s)
    cockpit.axle(v(s*.024, .122, -.046), .024, .012, composite)
    for (const h of [.107, .137]) {
      cockpit.rod(v(s*.023, h, -.058), v(s*.023, h, -.069), .005, alloy)
      cockpit.rod(v(s*.023, h, -.069), v(s*.023, h, -.070), .0027, black)
    }
  }
  const bars = cockpit.mesh(parent)
  const axisEnd = v(), offset = v(), steer = new T.Quaternion()
  const hands = [v(), v()]
  const grips = { hands, orientation: bars.quaternion }
  return (frame: T.Group, frontHub: T.Vector3, angle: number) => {
    axisEnd.copy(head).applyQuaternion(frame.quaternion).add(frame.position)
    offset.subVectors(axisEnd, frontHub).normalize()
    steer.setFromAxisAngle(up, -angle)
    sliders.position.copy(frontHub)
    sliders.quaternion.setFromUnitVectors(up, offset).multiply(steer)
    yoke.position.copy(axisEnd)
    yoke.quaternion.copy(sliders.quaternion)
    bars.position.copy(axisEnd)
    bars.quaternion.copy(frame.quaternion).multiply(steer)
    for (let i = 0; i < 2; i++) {
      hands[i].set(sides[i]*0.351, 0.15, -0.013).applyQuaternion(bars.quaternion).add(axisEnd)
    }
    return grips
  }
}

export function downhill(parent: T.Group) {
  const frame = new T.Group()
  parent.add(frame)
  triangle(frame)
  const { front, rear, frontSweep, rearSweep, frontPatch, rearPatch } = wheels()
  parent.add(front, rear)
  const cockpit = fork(parent)
  const suspension = swingarm(parent, frame)
  const crankset = drivetrain(parent, frame)
  const normal = v(), delta = v(), inverse = new T.Quaternion()
  // The shader works in rotating wheel coordinates. Estimate loading
  // from the drawn suspension stroke and fade the footprint at lift-off.
  function footprint(out: T.Vector4, wheel: T.Group, p: ModelPose, contact: WheelContact, stroke: number) {
    if (!contact.touching) {
      out.set(0, 0, 0, 1)
      return
    }
    normal.copy(contact.normal).applyQuaternion(inverse.copy(parent.quaternion).invert())
    delta.subVectors(p.position, contact.point)
    const height = delta.dot(contact.normal) + wheel.position.dot(normal)
    // The edge of a vertical ledge is not the tire's support plane.
    if (normal.y < .5) {
      out.set(0, 0, 0, 1)
      return
    }
    normal.applyQuaternion(inverse.copy(wheel.quaternion).invert())
    // Encode pressure in the length of the normal.
    const pressure = (.42 + .58 * T.MathUtils.smoothstep(stroke, .01, .14))
      * (1 - T.MathUtils.smoothstep(height, tireRadius + .001, tireRadius + .015))
    out.set(normal.x * pressure, normal.y * pressure, normal.z * pressure, height)
  }
  const saddle = v(), neutral = v(0, tireRadius)
  return (p: ModelPose, hubs: T.Vector3[]) => {
    const [a, b] = hubs
    front.position.copy(a)
    rear.position.copy(b)
    front.rotation.set(-p.rotation, -p.steerAngle, 0, 'YXZ')
    rear.rotation.x = -p.rearRotation
    footprint(frontPatch, front, p, p.contacts.front, p.front)
    footprint(rearPatch, rear, p, p.contacts.rear, p.rear)
    // Experimental shutter of 5% of a 60 Hz tick. A locked rear wheel
    // stays sharp even when the bike is sliding at full speed.
    const tick = 'interval' in p ? p.interval : null
    frontSweep.value = tick ? Math.abs(tick.b.rotation - tick.a.rotation) * .05 : 0
    rearSweep.value = tick ? Math.abs(tick.b.rearRotation - tick.a.rearRotation) * .05 : 0
    // The triangle stays rigid. Differential travel pitches it about the
    // midpoint between the axles. Contact and yaw belong to the simulation.
    // Keep the sprung frame on the simulated stroke. Only the fork lowers
    // and rear linkage follow the small tire-to-surface corrections.
    const frontY = tireRadius + FORK_SAG - p.front
    const rearY = tireRadius + REAR_SAG - p.rear
    frame.rotation.x = Math.atan2(frontY - rearY, b.z - a.z)
    frame.position.set(0, (frontY + rearY) / 2, 0)
      .sub(neutral.set(0, tireRadius, 0).applyQuaternion(frame.quaternion))
    suspension(p.rear + b.y - tireRadius, b)
    saddle.copy(seat).applyQuaternion(frame.quaternion).add(frame.position)
    return { grips: cockpit(frame, a, p.steerAngle), pedals: crankset(p.crank, b), saddle }
  }
}
