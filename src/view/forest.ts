import * as T from 'three'
import type { Ground } from '../sim/ground'
import { SHOULDER, station, stations, STEP, type Station } from '../tracks/track'
import { boughs, needleCoverage, sequence } from './forest-textures'
import { closeNeedles, trailRange } from './close-needles'
import { needleMap } from './needle-tuft'
import { hillside } from './hillside'
import { barkMaps } from './soil'
import { noise, sunDirection } from './sierra/relief'

class Batch {
  positions: number[] = []
  normals: number[] = []
  colors: number[] = []
  uv: number[] = []
  indices: number[] = []
  moisture: number[] = []

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number,
    tint: T.Color, light: number, u: number, v: number) {
    this.positions.push(x, y, z)
    this.normals.push(nx, ny, nz)
    this.colors.push(tint.r * light, tint.g * light, tint.b * light)
    this.uv.push(u, v)
  }

  mesh(material: T.Material) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    if (this.moisture.length) geo.setAttribute('moisture', new T.Float32BufferAttribute(this.moisture, 1))
    geo.setIndex(this.indices)
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

type Tree = {
  base: T.Vector3, height: number, radius: number, grade: T.Vector3,
  old?: boolean,
  opening?: number,
  stones?: { dx: number, dz: number, radius: number }[],
}

// Leave irregular holes through several layers of branches at once.
// A point in the sky and its shadow share these two coordinates.
const sunX = sunDirection[0] / sunDirection[1], sunZ = sunDirection[2] / sunDirection[1]
function openings(trees: Tree[]) {
  const random = sequence(721)
  const gaps: { x: number, z: number, radius: number }[] = []
  let next = 6
  for (const row of stations) {
    if (row.s < next) continue
    next = row.s + 11 + random() * 14
    // Find daylight between the stems. Keep the trees themselves intact.
    let best = -Infinity
    let point = row.center
    for (let j = 0; j < 9; j++) {
      const candidate = station(row.s + 7 * random()).point(5 * random() - 2)
      let light = 0
      for (const { base, height, radius } of trees) {
        const h = (base.x - candidate.x) / sunX
        if (h < 0 || h < base.y - candidate.y || h > base.y + height - candidate.y) continue
        const d = Math.abs(base.z - candidate.z - h * sunZ) - radius
        if (d < 1.7) light -= (1.7 - d) ** 2
      }
      if (light > best) {
        best = light
        point = candidate
      }
    }
    gaps.push({ x: point.x - point.y * sunX, z: point.z - point.y * sunZ, radius: 1.1 + 1.1 * random() })
  }
  return gaps
}

// Measure the nearest edge in plan and the highest bank within reach.
// The stations already include grade and bank. A tree below the edge of
// a switchback can have its crown at rider height.
function spaceForBranches(base: T.Vector3) {
  let room = 10, bank = 0
  for (const row of stations) {
    if (Math.abs(row.center.z - base.z) > 14) continue
    const dx = base.x - row.center.x, dz = base.z - row.center.z
    const x = T.MathUtils.clamp(dx * row.right.x + dz * row.right.z, -row.width, row.width)
    const d = Math.hypot(dx - row.right.x * x, dz - row.right.z * x)
    room = Math.min(room, d)
    if (d < 9) bank = Math.max(bank, row.point(x).y - base.y)
  }
  return { room: Math.max(.4, room - .33), bank }
}

// Fit the collar to the planting strip once, including the along-track
// fall across a drop. Limit the tilt where neighbouring strips fold over.
function rootGrade(row: Station, side: number, d: number) {
  const inside = d < .3 ? row.point(side * (SHOULDER + d - .3)) : hillside(row, side, d - .3)
  const across = hillside(row, side, d + .3).sub(inside)
  const along = hillside(station(row.s + STEP), side, d)
    .sub(hillside(station(row.s - STEP), side, d))
  const normal = across.cross(along)
  if (Math.abs(normal.y) < .001) return normal.set(0, 0, 0)
  return normal.divideScalar(-normal.y).setY(0).clampLength(0, 1.45)
}

// Sweep ribs out of the trunk and bend them along the bank. Keep the
// bark running down each rib as its upper surface rolls towards the sun.
function buttresses(tree: Tree, wood: Batch, yaw: number, tint: T.Color, phase: number,
  ridges: number[], room: number, ground: Ground) {
  const { base, radius, grade, stones } = tree
  if (!stones) return
  const foot = new T.Vector3(), still = new T.Vector3()
  for (let j = 0; j < ridges.length; j += 2) {
    const strength = ridges[j] + .5
    if (strength < .09) continue
    const bend = ridges[j + 1]
    const a = yaw + j * Math.PI * 2 / ridges.length + .43 * bend
    const x = Math.sin(a), z = Math.cos(a)
    // Stop early in front of a rock. The outcrops have already measured
    // their clearance, so the trees can adapt without moving any stone.
    let reach = Math.min(1.81 + .9 * strength, room / radius)
    for (const stone of stones) {
      const along = (stone.dx * x + stone.dz * z) / radius
      const across = (stone.dx * z - stone.dz * x) / radius
      const rim = stone.radius / radius + .54
      if (along <= 0 || Math.abs(across) >= rim) continue
      reach = Math.min(reach, along - Math.sqrt(rim * rim - across * across))
    }
    if (reach < 1.55) continue
    const size = .73 + strength * .57
    const lift = .7 + .64 * (ridges[(j + 3) % ridges.length] + .5)
    const u = phase + j / ridges.length
    // Each cross section is an ellipse in the tilted frame of the root.
    // Distance, lateral sweep, elevation, turn, half-width and depth in radii.
    function rib(sections: number[][]) {
      let length = 0
      for (const [k, [d, side, h, turn, width, depth]] of sections.entries()) {
        if (k) {
          const last = sections[k - 1]
          length += Math.hypot(d - last[0], side - last[1], h - last[2])
        }
        const tilt = 1 - .64 * T.MathUtils.smoothstep(h, .4, 3.3)
        const radial = Math.cos(turn), up = Math.sin(turn)
        for (let n = 0; n <= 6; n++) {
          const t = (n - 3) * Math.PI / 3
          const crown = Math.cos(t), edge = Math.sin(t)
          const r = d + radial * depth * crown
          const across = side + width * edge
          const dx = r * x + across * z, dz = r * z - across * x
          let offset = grade.x * dx + grade.z * dz
          // The rim can turn sharply down into a berm within one root.
          // Sink its outer sections into the actual shoulder triangles.
          if (h < .8) {
            foot.set(base.x + radius * dx, base.y, base.z + radius * dz)
            const hit = ground.probe(foot, still)
            if (hit) offset = (hit.point.y - base.y) / radius - .1
          }
          const y = h + up * depth * crown + tilt * offset
          const ny = up * crown
          const light = (.44 + .16 * lift + .22 * crown) * (.52 + .48 * T.MathUtils.smoothstep(h, -.14, .84))
          const i = wood.positions.length / 3
          wood.vertex(base.x + radius * dx, base.y + radius * y, base.z + radius * dz,
            x * radial * crown + z * edge - grade.x * tilt * ny, ny,
            z * radial * crown - x * edge - grade.z * tilt * ny, tint, light,
            u + (n - 3) * .043 * size, phase + radius * (sections[0][2] - length) / 2.7)
          if (k && n) wood.indices.push(i - 8, i - 1, i, i - 8, i, i - 7)
        }
      }
    }
    const knee = 1.11 + .24 * (reach - 1)
    rib([
      [.72, 0, 3.52 * lift, 0, .17, .08],
      [1, -.13 * bend, 1.67 * lift, .23, .27 * size, .25 * size],
      [knee, .26 * bend, .39 * lift, .72, .38 * size, .29 * size],
      [(knee + reach) / 2, .97 * bend, .12 * strength - .062, 1.13, .27 * size, .19 * size],
      [reach, .68 * bend, -.46, 1.31, .04, .04],
    ])
    if (strength > .46 && reach > 2.1) {
      const fork = bend > 0 ? -1 : 1
      rib([
        [knee, .26 * bend, .42 * lift, .76, .15, .14],
        [knee + .24, .37 * fork, .13, 1.12, .16, .13],
        [reach - .25, .67 * fork, -.24, 1.39, .02, .02],
      ])
    }
  }
}

// Broken limbs below the canopy need a solid silhouette even when viewed
// along their length. Bend the splintered end up from a swollen collar.
function snag(wood: Batch, x: number, y: number, z: number, angle: number, span: number,
  girth: number, rise: number, tint: T.Color, phase: number) {
  const dx = Math.sin(angle), dz = Math.cos(angle)
  const curve = .24 * Math.sin(7 * angle)
  for (const f of [0, .37, 1]) {
    const width = girth * (f === 0 ? 1.42 : f === 1 ? .48 : .75)
    for (let j = 0; j <= 5; j++) {
      const a = 2 * Math.PI * j / 5
      const h = Math.sin(a), side = Math.cos(a)
      const length = f * span + (f === 1 ? width * .87 * Math.sin(3 * a + angle) : 0)
      const across = side * width + span * curve * f * f
      const i = wood.positions.length / 3
      wood.vertex(x + dx * length + dz * across, y + h * width + rise * f - (f === .37 ? girth * .43 : 0),
        z + dz * length - dx * across, dz * side, h, -dx * side, tint, .53 + .23 * h + .26 * f,
        phase + .15 * j / 5, phase + length * .54)
      if (j && f) wood.indices.push(i - 7, i - 6, i, i - 7, i, i - 1)
    }
  }
  const i = wood.positions.length / 3 - 6
  for (let j = 1; j < 4; j++) wood.indices.push(i, i + j, i + j + 1)
}

// Round the bend over two wood rings. Interpolate along the same three
// segments for each fork so it stays attached even on a deep hanging limb.
function arc(t: number) {
  if (t < .42) return .8 * t / .42
  if (t < .6) return .8 + .1 * (t - .42) / .18
  return .9 * (1 - t) / .4
}

function limb(wood: Batch, ox: number, oy: number, oz: number, x: number, z: number,
  length: number, rise: number, sweep: number, sag: number, tint: T.Color, phase: number) {
  for (const t of [0, .42, .6, 1]) {
    const f = arc(t)
    const r = length * .028 * Math.max(.09, 1 - t)
    const i = wood.positions.length / 3
    for (let j = 0; j <= 4; j++) {
      const a = Math.PI * (.18 + .5 * j)
      const side = Math.cos(a), up = Math.sin(a)
      const w = sweep * f + side * r
      wood.vertex(ox + x * length * t + z * w, oy + rise * t - sag * f + up * r,
        oz + z * length * t - x * w, z * side, up, -x * side, tint, .57 + .2 * up,
        phase + j * .045, phase + length * t * .35)
      if (j && t) {
        const n = i + j
        wood.indices.push(n - 6, n - 5, n, n - 6, n, n - 1)
      }
    }
  }
}

// A secondary stem follows the center of the bent spray. Its last
// section is also the attachment line for the individual needle shoots.
function twig(wood: Batch, a: T.Vector3, knee: T.Vector3, b: T.Vector3, c: T.Vector3,
  width: number, tint: T.Color, phase: number) {
  const forward = c.clone().sub(a).normalize()
  const side = new T.Vector3(forward.z, 0, -forward.x).normalize()
  const sky = forward.clone().cross(side)
  const widths = [1, .72, .55, .17]
  for (const [k, p] of [a, knee, b, c].entries()) {
    const r = width * widths[k]
    const start = wood.positions.length / 3
    for (let j = 0; j < 3; j++) {
      const angle = j * (2 * Math.PI / 3) + phase
      const n = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(sky, Math.sin(angle))
      wood.vertex(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r, n.x, n.y, n.z,
        tint, .61 + .17 * n.y, phase + j * .02, phase + k * .2)
      if (k) {
        const u = start + j, v = start + (j + 1) % 3
        wood.indices.push(u - 3, v - 3, u, u, v - 3, v)
      }
    }
  }
}

// Keep the trunk and its branches on the same slightly leaning axis.
function grow(tree: Tree, wood: Batch, foliage: Batch, random: () => number,
  holes: ReturnType<typeof openings>, giants: Tree[], ground: Ground, detail: ReturnType<typeof closeNeedles>) {
  const { base, height, radius, grade, old, opening = 0 } = tree
  const { room, bank } = spaceForBranches(base)
  const gaps = holes.filter(p => Math.abs(p.z - base.z + sunZ * (base.y + height / 2)) < 13 + height * sunZ / 2)
  const neighbors = giants.filter(t => t !== tree && Math.hypot(t.base.x - base.x, t.base.z - base.z) < 10)
  const startWood = wood.positions.length / 3
  const leanX = (random() - .5) * (old ? .042 : .087)
  const leanZ = (random() - .5) * (old ? .042 : .087)
  detail.trunks.add(base, height, radius, leanX, leanZ, !!old)
  const yaw = random() * Math.PI * 2
  // Older cinnamon boles have longer strips of bark than the cooler,
  // scaly trunks. Vary grain length and twist without moving the tree.
  const warmth = random()
  const tint = new T.Color(warmth < .29 ? '#ffded0' : warmth < .72 ? '#f0ebdb' : '#d3e1d3')
    .multiplyScalar(.94 + .68 * random())
  const phase = random()
  const grainLength = (old ? 3.1 : 1.92) + 1.4 * (1 - warmth)
  const wraps = Math.max(1, Math.round(radius * 2.9))
  const grainTwist = .032 * (phase - .5)
  const young = height < 3.3
  const sides = young ? 6 : old ? 22 : 12
  // The flutes follow the slope into the earth, fading to a vertical bole
  // over a few trunk radii. Near the trail the larger flutes split into roots.
  // Height, girth, light, flare, fraction of local grade.
  const rings = [[-2.6, 1.14, .17, .38, 0], [-.14 * radius, 1.14, .25, .38, 1],
    [.86 * radius, 1.04, .57, .23, .8], [Math.max(3.7 * radius, height * .085), 1, .96, .05, .15],
    [height * .38, old ? .89 : .81, .91, 0, 0], [height * .68, old ? .61 : .48, .73, 0, 0], [height, .026, .82, 0, 0]]
  const ridges = Array.from({ length: sides }, () => random() - .5)
  for (const [r, [level, width, light, flare, tilt]] of rings.entries()) {
    for (let j = 0; j <= sides; j++) {
      const side = j % sides
      const ridge = ridges[side]
      const a = yaw + j * Math.PI * 2 / sides + flare * ridges[(side + 1) % sides]
      const x = Math.sin(a), z = Math.cos(a)
      const root = (side % 2 ? .18 : .71) + .56 * ridge
      const scale = radius * (width * (1 + ridge * (old ? .19 : .11)) + flare * root)
      const y = level + tilt * scale * (grade.x * x + grade.z * z)
      const rise = .03 + flare * (.32 + .72 * root)
      const shade = light * (1 + ridge * .53 + flare * (root - .38))
      // Keep the fissures running down each flute as it spreads over
      // the bank. The below-ground skirt stays vertical under the collar.
      const axis = r ? y : -radius * .14
      const i = wood.positions.length / 3
      wood.vertex(base.x + leanX * axis + x * scale, base.y + y, base.z + leanZ * axis + z * scale,
        x - grade.x * tilt * rise, rise, z - grade.z * tilt * rise, tint, shade,
        wraps * j / sides + phase + flare * ridge * .11 + axis * grainTwist, phase + (y - flare * radius * root) / grainLength)
      if (r && j) {
        const below = i - sides - 1
        wood.indices.push(below - 1, below, i, below - 1, i, i - 1)
      }
    }
  }

  buttresses(tree, wood, yaw, tint, phase, ridges, room, ground)
  const fir = !old && (random() < .63 || young)
  const crown = old ? .23 + .25 * random() : fir ? .09 + .22 * random() : .26 + .23 * random()
  const spread = Math.min(7.24, height * ((old ? .145 : .178) + .071 * random())) * (1 - .42 * opening)
  const green = new T.Color(fir ? '#d2ebe4' : '#f6eec8').multiplyScalar(.97 + .54 * random())
  const root = new T.Vector3(), knee = new T.Vector3(), elbow = new T.Vector3(), tip = new T.Vector3()
  const levels = young ? 8 : Math.floor((old ? 18 : 14) + random() * 7)
  let angle = yaw
  // Older trees have broken limbs below the live crown. Above it, younger
  // stems reach up towards the light. Roll fans around each stem, so there
  // are branches visible from underneath, from the side and in the sun map.
  for (let ring = young ? 0 : -3; ring < levels; ring++) {
    const bare = ring < 0
    const t = (ring + random() * .89) / levels
    const level = bare ? crown * (1 + ring * .23) : crown + t * (1 - crown)
    // A fir tapers to a spire. Older pines hold broader crowns near the top.
    const reach = spread * (bare ? .42 : (1.08 - .14 * t) * (1 - t) ** (fir ? .62 : .42))
    // Keep the highest sprays visible from the next bank.
    const leader = young ? 0 : T.MathUtils.smoothstep(t, .64, 1)
    const crownReach = reach + leader * .097 * spread
    const count = bare ? 2 : Math.floor(4 + 3 * random())
    for (let j = 0; j < count; j++) {
      angle += 2 * Math.PI * (.84 + .32 * random()) / count
      const x = Math.sin(angle), z = Math.cos(angle)
      // Gaps persist on the same side for several years of growth.
      // Stagger the stems so the silhouette doesn't form regular shelves.
      const gap = Math.max(0, Math.sin(angle + phase * 6 + t * 5))
      const extension = crownReach * (.64 + .63 * random()) * (1 - .45 * gap ** 3)
      const y = height * (level + random() * Math.min(.054, (1 - level) * .75))
      // Prune the longest low limbs so even the bottom edge of a spray
      // clears a rider on the high bank.
      const clear = T.MathUtils.smoothstep(y - bank, 6, 14)
      let length = Math.min(extension, T.MathUtils.lerp(.51 * room, 7.2, clear))
      const originX = base.x + leanX * y, originZ = base.z + leanZ * y
      // Shorten a shoot before its tips emerge out of the far side of
      // another redwood. Leave the occasional overlap at the near edge.
      if (room < 8 && y - bank < 17) for (const other of neighbors) {
        const h = base.y + y - other.base.y
        if (h < 0 || h > other.height) continue
        const dx = other.base.x - originX, dz = other.base.z - originZ
        const along = dx * x + dz * z
        if (along > 0 && Math.abs(dx * z - dz * x) < other.radius + .3 * along) {
          length = Math.min(length, Math.max(.18, .88 * along - other.radius))
        }
      }
      const incline = (bare ? .05 : -.16 + .47 * t * t + .18 * t ** 4) + (random() - .5) * .45
      if (!bare) for (const gap of gaps) {
        const dx = originX - (base.y + y) * sunX - gap.x
        const dz = originZ - (base.y + y) * sunZ - gap.z
        const u = x - incline * sunX, v = z - incline * sunZ
        const along = T.MathUtils.clamp(-(dx * u + dz * v) / (u * u + v * v), 0, length)
        const shade = (dx + u * along) ** 2 + (dz + v * along) ** 2
        const margin = gap.radius + .32 * along + .39 * Math.sin(angle * 17)
        if (shade < margin * margin) length = Math.min(length, Math.max(.27, along - Math.sqrt(margin * margin - shade)))
      }
      const rise = length * incline
      const roll = (random() - .5) * 1.98
      // Broader sprays high in the canopy catch light between the crowns.
      const fullness = bare ? 1 : 1 + .18 * T.MathUtils.smoothstep(y - bank, 3, 11)
      const wide = length * (.23 + random() * .21) * fullness
      const cell = bare ? 6 + Math.floor(random() * 2) : Math.floor(random() * 6)
      const light = (.67 + random() * .58) * (.7 + level * .5)
      if (!bare && length < radius * .78) continue
      if (bare && y > 2.65 && radius > .19) {
        const broken = .29 + .23 * Math.sin(angle * 15.3)
        const start = radius * .74
        if (broken > .25) {
          const span = radius * .46 + length * broken
          const lift = rise * .68 + radius * .29 * Math.sin(angle * 12.9)
          const girth = Math.min(.14, .22 * radius) * (.77 + .23 * Math.sin(angle))
          snag(wood, originX + x * start, base.y + y, originZ + z * start, angle, span, girth, lift, tint, phase)
          // A few of the old collars carry fresh growth below the crown.
          if (old && broken > .39 && y - bank > 3.6) {
            const offset = .24 * Math.sin(7 * angle) * span
            tip.set(originX + x * (start + span) + z * offset,
              base.y + y + lift, originZ + z * (start + span) - x * offset)
            root.set(originX + x * (start + .37 * span) + z * offset * .37 ** 2,
              base.y + y + lift * .37 - girth * .43, originZ + z * (start + .37 * span) - x * offset * .37 ** 2)
            detail.tuft(false, root, tip, .63, green, light * 1.14)
            if (trailRange(tip) < 14) detail.tip(false, root, tip, .51, green, light * 1.21, 10)
          }
        }
        continue
      }
      // The oldest branches on mature trees carry short hanging shoots.
      // Spare the saplings and any low limbs over the edge of the track.
      const weight = bare ? 0 : (1 - t) * T.MathUtils.smoothstep(y, 3, 6)
      // Grow lateral shoots from different points on the drooping spine.
      // On older limbs the last fork cascades below the upper sprays.
      const bend = !bare && length > .85
      const twist = bare ? 0 : 1.15 * Math.sin(angle * 17 + cell)
      const sag = bend ? Math.min(.13 * y, length * (.09 + .035 * twist + .071 * weight)) : 0
      const sweep = bend ? length * .12 * Math.sin(angle * 5.1 + cell) : 0
      // Give the visible boughs a central spine and two drooping sides.
      // Smaller shoots turn outwards from that spine at different depths.
      const close = bend && room < 6.9 && y - bank < 14
      const live = !bare && length > .44
      const low = live && y - bank < 17
      const woody = length > 1.95 && !bare
      let hasSpine = false
      const shoots = bare || young ? 1 : close && length > 1.61 ? 7 :
        length > 1.75 && opening < .55 ? 5 : length > .77 ? 3 : 2
      for (let k = 0; k < shoots; k++) {
        const split = k ? (k % 2 ? 1 : -1) : 0
        const rotation = roll + split * (1.04 + .88 * Math.sin(angle * 4 + k))
        const side = Math.cos(rotation), up = Math.sin(rotation)
        const joint = k ? .14 + .099 * k + .083 * Math.sin(angle * 7 + 3 * k) : 0
        const run = k ? length * (.52 - .24 * joint + .11 * up - .071 * weight) : length
        const fork = split * wide * (.94 + .39 * side) * (k > 4 ? .57 : k > 2 ? .81 : 1)
        const lift = k ? rise * .39 + wide * (split * .38 + up * .58 - (k > 2 ? .75 : .17) * weight) : rise
        const bendAt = low || woody ? arc(joint) : Math.min(joint / .58, (1 - joint) / .42)
        const at = (p: T.Vector3, end: number) => {
          const curve = low || woody ? arc(end) : end === .58 ? 1 : 0
          const bend = k ? bendAt : curve, bow = k ? curve : 0
          const forward = length * joint + run * end
          const across = fork * end + sweep * bend + split * bow * .09 * wide
          return p.set(originX + x * forward + z * across,
            base.y + y + rise * joint + lift * end - sag * bend - bow * .19 * wide,
            originZ + z * forward - x * across)
        }
        const tuft = !bare && (!k || (k <= 2 && length > 1.28) || (k > 2 && length > 3.2))
        if (low || tuft) at(tip, 1)
        const range = low ? trailRange(tip) : Infinity
        const modeled = range < 14 && (!k || length > 1.02)
        if (tuft) {
          // Use the straight centerline of a small spray, or the final
          // bend of its wood. This also anchors edge-on growth.
          if (k && !modeled) at(elbow, 0).lerp(tip, .58)
          else at(elbow, low || woody ? .6 : .58)
          detail.tuft(fir, elbow, tip, Math.min(k ? .56 : .78, .11 + .28 * length), green, light)
          // A hanging fork can turn edge-on. Grow side shoots higher
          // along the stem so the tip still reads as part of the bough.
          if (k && lift < -1 && lift < -.63 * run) {
            at(root, 0)
            if (modeled) at(knee, .42)
            else knee.copy(root).lerp(tip, .42)
            detail.tuft(fir, root, knee, .46, green, light * .79)
            detail.tuft(fir, knee, elbow, .52, green, light * .91)
          }
        }
        if (!hasSpine && length > .95 && (close || modeled || woody)) {
          limb(wood, originX, base.y + y, originZ, x, z, length, rise, sweep, sag, tint, phase)
          hasSpine = true
        }
        if (modeled) {
          at(elbow, .6)
          if (k || !hasSpine) {
            at(root, 0)
            at(knee, .42)
            twig(wood, root, knee, elbow, tip, Math.min(.026, .016 * root.distanceTo(tip)), tint, phase)
          }
          const size = T.MathUtils.clamp(.34 * length, .19, k ? .42 : .54)
          const count = range < 6.8 ? (k ? 5 : 8) : (k || range > 10 ? 1 : 3)
          detail.tip(fir, elbow, tip, size, green, light, count)
        }
        // Orient the pendant side of the atlas towards the ground.
        const flip = !bare && up < 0 ? -1 : 1
        const fan = k ? (cell + k) % 6 : cell
        const u = (fan % 2) * .5, v = .75 - Math.floor(fan / 2) * .25
        // The center ridge twists with the leader. Dropping each edge
        // away from it gives the top and underside different silhouettes.
        const ridged = modeled || (!k && bend) || (close && k < 3 && length > 2.1)
        const stride = ridged ? 3 : 2
        const angleChange = modeled ? .57 * twist : twist
        for (const end of modeled || (!k && bend) ? [0, .58, 1] : [0, 1]) {
          const i = foliage.positions.length / 3
          const middle = end === .58
          const center = at(root, end)
          const taper = modeled ? (middle ? .98 : end ? .55 : .67) : (middle ? 1.1 : end ? .82 + .27 * twist : .7)
          const span = wide * (k ? k > 4 ? .39 : .55 : .91) * taper
          const xz = Math.cos(rotation + angleChange * (end - .5))
          const vertical = Math.sin(rotation + angleChange * (end - .5))
          for (let edge = -1; edge <= 1; edge += ridged ? 1 : 2) {
            const fall = ridged && edge ? .48 + .12 * edge * twist : 0
            const sky = bare ? 1 : 1 + .29 * vertical * edge + .08 * split - .28 * fall
            const outward = xz * edge + fall * vertical * flip
            foliage.vertex(
              center.x + z * span * outward,
              center.y + span * (vertical * edge - fall * Math.abs(xz)),
              center.z - x * span * outward,
              x + z * outward * .78, .38 + .35 * end + vertical * edge * .44 - .67 * fall, z - x * outward * .78,
              green, light * sky * (middle ? .79 : end ? .98 : .31 + joint * .61),
              u + .002 + .496 * end, v + .125 + flip * edge * .123)
          }
          if (end) for (let a = i; a < i + stride - 1; a++) {
            foliage.indices.push(a - stride, a - stride + 1, a, a, a - stride + 1, a + 1)
          }
        }
      }
    }
  }
  // A mossy skirt follows the roots up the cool side of the trunk.
  for (let i = startWood; i < wood.positions.length / 3; i++) {
    const h = wood.positions[i * 3 + 1] - base.y
    const aspect = .27 * wood.normals[i * 3] + .09 * wood.normals[i * 3 + 2]
    wood.moisture.push(.66 + .42 * phase + aspect - .82 * T.MathUtils.smoothstep(h, -.2, 1.4 + 2.8 * phase))
  }
}

export function forest(scene: T.Scene, ground: Ground, atlas: T.Texture = boughs(), shoots: T.Texture = needleMap()) {
  const detail = closeNeedles()
  const random = sequence(6043)
  const seedlings = sequence(792)
  const age = sequence(5256)
  const trees: Tree[] = []
  const batches: { bounds: T.Sphere, trunks: T.Mesh, branches: T.Mesh }[] = []
  const barkMaterial = new T.MeshLambertMaterial({ vertexColors: true, ...barkMaps(), normalScale: new T.Vector2(1.43, 1.22) })
  barkMaterial.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float moisture; varying float damp;\n' + shader.vertexShader
      .replace('#include <color_vertex>', '#include <color_vertex>\n damp = moisture;')
    shader.fragmentShader = 'varying float damp;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        // The coarse sample breaks the mat into colonies. The bark grain
        // remains visible in the fissures and through the outer patches.
        vec3 patchTint = texture2D(map, vMapUv * vec2(.69,.86) + .312).rgb;
        float grain = dot(sampledDiffuseColor.rgb, vec3(.43,.48,.09));
        float moss = smoothstep(.78,1.13,damp + 1.8 * patchTint.g - .74 * grain);
        vec3 growth = vec3(.46,.74,.25) * (.031 + .94 * grain + .29 * patchTint.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, growth, moss * .85);
      `)
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        // Warm the side of the trunk exposed to direct sun.
        // Underneath the crown most of the fill comes from the sky.
        reflectedLight.directDiffuse *= vec3(1.13,1.19,1.06);
        reflectedLight.indirectDiffuse *= vec3(.97,1.08,1.13);
      `)
      .replace('#include <fog_fragment>', `
        #include <fog_fragment>
        float veil = smoothstep(3., 39., length(vViewPosition));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.132,.184,.163), .24 * veil);
      `)
  }
  const needles = new T.MeshLambertMaterial({
    vertexColors: true, map: atlas, side: T.DoubleSide, alphaTest: .24, alphaToCoverage: true,
  })
  needles.onBeforeCompile = shader => {
    // Light both faces as a cluster of needles. Restore the edge color
    // lost to transparent black when the GPU downsamples the branch atlas.
    shader.vertexShader = 'flat varying vec2 tile;\n' + shader.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n tile = floor(uv * vec2(2.,4.)) * vec2(.5,.25);')
    shader.fragmentShader = 'flat varying vec2 tile;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        // Keep the same sprays on the limb at every distance. Limit the
        // texture footprint so fine branches sample their own atlas cell.
        vec2 x = dFdx(vMapUv);
        vec2 y = dFdy(vMapUv);
        vec2 footprint = (abs(x) + abs(y)) * vec2(2.,4.);
        // Area relative to squared edge length tends to zero when a
        // branch projects to a line, independent of its distance.
        float facing = abs(x.x * y.y - y.x * x.y) / max(1e-10,dot(x,x) + dot(y,y));
        float span = max(footprint.x, footprint.y);
        float width = max(length(x), length(y));
        float bias = exp2(.51 + .76 * smoothstep(.008, .064, span));
        float scale = min(bias, .0625 / max(1e-8, width));
        float pad = width * scale;
        vec2 cellSize = vec2(.5, .25);
        vec2 uv = clamp(vMapUv, tile + pad, tile + cellSize - pad);
        vec4 branch = textureGrad(map, uv, x * scale, y * scale);
        diffuseColor *= branch;
        diffuseColor.rgb /= max(.28, branch.a);
        diffuseColor.a *= 1. + .94 * smoothstep(.009, .082, span);
        diffuseColor.a *= smoothstep(.044, .246, facing);
      `)
      .replace('#include <alphatest_fragment>', needleCoverage)
      .replace('#include <fog_fragment>', `
        #include <fog_fragment>
        // Scatter a little skylight through distant canopies. Partially
        // covered texels catch the most light near the open ends of a spray.
        float veil = smoothstep(3., 39., length(vViewPosition));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.132,.184,.163), veil * (.34 - .152 * branch.a));
      `)
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        // Sunlight filters through sprays facing away from the light.
        // The directional light already includes the forest shadow map.
        #if NUM_DIR_LIGHTS == 1
          // Young growth is brighter on the sun side of a bough.
          reflectedLight.directDiffuse *= vec3(1.125,1.096,1.018);
          reflectedLight.indirectDiffuse *= vec3(.88,.93,1.);
          float through = saturate(.46 - dot(directLight.direction, geometryNormal));
          float sunward = saturate(-dot(geometryViewDir, directLight.direction));
          float scatter = through * (.131 + .35 * sunward * sunward);
          reflectedLight.directDiffuse += BRDF_Lambert(diffuseColor.rgb) * directLight.color
            * vec3(1.12,1.06,.74) * scatter;
        #endif
      `)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection;')
  }
  return {
    barkMaterial,
    // Large, established redwoods get first choice of the rim. Leave
    // enough room for their flared collars on the tight side of a turn.
    redwood(row: Station, side: number, d: number, radius: number, height: number) {
      const base = hillside(row, side, d)
      const { room } = spaceForBranches(base)
      const trunk = Math.min(radius, room / 1.65)
      if (trunk < .72 || trees.some(t => Math.hypot(t.base.x - base.x, t.base.z - base.z)
        < 1.56 * (trunk + t.radius))) return 0
      trees.push({ base, height, radius: trunk, grade: rootGrade(row, side, d), stones: [], old: true })
      return trunk
    },
    // Return the actual planted radius in metres for the terrain contact stamp.
    add(row: Station, side: number, d: number, height: number, radius: number): number {
      const base = hillside(row, side, d)
      // Leave light between stems where the inside of a bend compresses
      // the planting positions, with a few young trees under the canopy.
      if (trees.some(t => t.base.distanceToSquared(base) < 2.4)) {
        if (seedlings() > .43 || trees.some(t =>
          Math.hypot(t.base.x - base.x, t.base.z - base.z) < Math.max(.77, t.radius * 1.58))) return 0
        const sapling = { base, height: .85 + 1.9 * seedlings(), radius: .024 + .035 * seedlings(), grade: rootGrade(row, side, d) }
        trees.push(sapling)
        return sapling.radius
      }
      const scale = random() < .12 ? .42 : 1 + random() * .27
      // Large old trees stand in loose groups. Leave space between their
      // flared bases and keep the root fans outside the riding shoulder.
      const stand = noise(base.x * .043, base.z * .046)
      const old = scale > 1 && height > 7 && age() < .46 + .4 * stand
      const girth = old ? .69 + .74 * age() : radius * scale * (1.04 + .49 * age())
      let trunk = Math.min(girth, Math.max(.32, (.42 + d) / 2.64))
      for (const t of trees) {
        const gap = Math.hypot(t.base.x - base.x, t.base.z - base.z)
        trunk = Math.min(trunk, gap * .70 - t.radius)
      }
      if (trunk < .075) return 0
      const tall = old && trunk > .52
      // Open gaps on the sunward slope, leaving shaded groups between.
      const opening = side > 0 ? 0 : T.MathUtils.smoothstep(Math.cos(row.s * .195) + .84 * stand, -1.08, .57)
      const top = (tall ? 19 + .54 * height + trunk * 10 + age() * 9 : height * scale * (1 + .43 * age()))
        * (1 - .17 * opening)
      // Only mature trees close to the shoulder need exposed roots.
      const stones = d < 5.8 && trunk > .12 && top >= 3.3 ? [] : undefined
      trees.push({ base, height: top, radius: trunk, grade: rootGrade(row, side, d), stones, old: tall, opening })
      return trunk
    },
    // The verge queries this once all trees are planted. Measure in the
    // horizontal plane so a tall stone on a bank also clears the trunk.
    clearance(point: T.Vector3, maxRadius: number, reserveStone = true) {
      let free = maxRadius
      for (const { base, radius, height, stones } of trees) {
        const dx = point.x - base.x, dz = point.z - base.z
        if (reserveStone && stones && dx * dx + dz * dz < (radius * 3.5 + maxRadius) ** 2) {
          stones.push({ dx, dz, radius: maxRadius })
        }
        const trunk = radius * 1.4
        if (Math.abs(dx) >= free + trunk || Math.abs(dz) >= free + trunk) continue
        if (point.y > base.y + height + free || point.y < base.y - free) continue
        free = Math.min(free, Math.sqrt(dx * dx + dz * dz) - trunk)
        if (free <= 0) return 0
      }
      return free
    },
    finish() {
      // Bring the reserved trees back into the local culling groups.
      trees.sort((a, b) => b.base.z - a.base.z)
      const gaps = openings(trees)
      const giants = trees.filter(t => t.old)
      // Course order groups nearby trees. Share buffers within each group
      // so the two projections and the sun can cull them independently.
      for (let i = 0; i < trees.length; i += 40) {
        const wood = new Batch(), foliage = new Batch()
        for (const tree of trees.slice(i, i + 40)) {
          grow(tree, wood, foliage, tree.height < 3.3 ? seedlings : random, gaps, giants, ground, detail)
        }
        const trunks = wood.mesh(barkMaterial), branches = foliage.mesh(needles)
        const bounds = trunks.geometry.boundingSphere!.clone().union(branches.geometry.boundingSphere!)
        // Write opaque terrain and trunk depth before shading the cutouts.
        branches.renderOrder = 1
        batches.push({ bounds, trunks, branches })
        scene.add(trunks, branches)
        detail.finish(branches, shoots)
      }
    },
    update(eye: T.Vector3) {
      detail.trunks.update(eye)
      for (const { bounds, trunks, branches } of batches) {
        const near = bounds.distanceToPoint(eye)
        trunks.visible = branches.visible = near < 177
        if (!trunks.visible) continue
        trunks.castShadow = trunks.receiveShadow = near < 68
        branches.castShadow = branches.receiveShadow = near < 68
      }
    },
  }
}
