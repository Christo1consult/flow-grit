import { MathUtils, Vector3 } from 'three'

export const REVISION = 'Flow trail 10'
export const LENGTH = 480
export const SPAWN = -5
export const SHOULDER = 4.1
export const STEP = 0.5
const BEGIN = -18
const END = LENGTH + 60
const UP = new Vector3(0, 1, 0)
export const TURN_IN = 40
export const S_EXIT = 120
export const BANK_EXIT = 148
export const rollers = [155, 168, 298, 469]
export const table = { start: 201, lip: 210, knuckle: 215, end: 232 }
export const gap = { retry: 280, start: 340, lip: 351, knuckle: 357, end: 376 }
export const jumps = [table, gap]
export const POP_ZONE = 5 // metres before each marked takeoff
export const drops = [
  { lip: 32, depth: 0.8, landing: 4 },
  { lip: 142, depth: 1, landing: 5 },
  { lip: 450, depth: 1.35, landing: 7.8 },
]
export const DESCENT = 88
export const BANK_MID = (S_EXIT + drops[1].lip) / 2
export const crests = new Set([...rollers, table.lip, table.knuckle, gap.lip, gap.knuckle])
const tech = '#ffb442'
const berm = '#66bdff'
export const sections = [
  { start: 0, name: 'Opening sweep', color: '#46e5cc' },
  { start: TURN_IN, name: 'Linked turns', color: berm },
  { start: S_EXIT, name: 'Banked exit', color: '#bf9aff' },
  { start: BANK_EXIT, name: 'Rollers', color: '#ffc04d' },
  { start: 175, name: 'Rock weave', color: tech },
  { start: table.start, name: 'Tabletop', color: '#ff8052' },
  { start: 230, name: 'Root chute', color: tech },
  { start: 256, name: 'Switchbacks', color: berm },
  { start: 307, name: 'Granite steps', color: tech },
  { start: 332, name: 'Gap jump', color: '#ff6479' },
  { start: gap.end, name: 'Lower berms', color: berm },
  { start: 446, name: 'Last drop', color: '#bf9aff' },
  { start: 462, name: 'Runout', color: '#c5fa57' },
]
export const sectionAt = (s: number) => Math.max(0, sections.findLastIndex(section => section.start <= s))
const blend = (s: number, a: number, b: number) => MathUtils.smoothstep(s, a, b)
const bump = (s: number, a: number, b: number) =>
  s > a && s < b ? Math.sin(Math.PI * (s - a) / (b - a)) ** 2 : 0

// Keep the opening rhythm, then let the trail fall away after the table.
// Integrate the change of grade over 16 m to avoid a lip at the transition.
const upper = 0.14875
const lower = (DESCENT - drops.reduce((sum, d) => sum + d.depth, 0) - upper * 228) / (LENGTH - 228)
// Ease into a landing and progressively steepen it to meet the falling wheels.
function backside(s: number, jump: typeof table, lift: number, tangent: number) {
  const length = jump.end - jump.knuckle
  const d = s - jump.knuckle
  // Join two parabolas with matching slopes. Finish parallel to the hill.
  const split = length * 0.7
  const curvature = (2 * lift + tangent * (length + split)) / (length * split)
  if (d <= split) return lift + tangent * d - curvature * d * d / 2
  return (curvature * split - tangent) * (length - d) ** 2 / (2 * (length - split))
}

function elevation(s: number) {
  const run = Math.min(s, LENGTH)
  const transition = MathUtils.clamp(run - 220, 0, 16)
  const extra = transition ** 2 / 32 + Math.max(0, run - 236)
  let height = -upper * run - (lower - upper) * extra
  height -= 1.25 * (blend(s, 0, 24) - blend(s, 25, 73))
  height -= 1.15 * (blend(s, 111, 149) - blend(s, 158, 197))
  height -= 1.4 * (blend(s, 232, 252) - blend(s, 254, 300))
  height -= 2.3 * (blend(s, 302, 331) - blend(s, 376, 435))
  for (const crest of rollers) height += (crest < 200 ? 0.62 : 0.28) * bump(s, crest - 6.5, crest + 6.5)
  for (const { lip, depth, landing } of drops) {
    const d = s - lip
    height -= depth * (0.55 * blend(d, 0, 2) + 0.45 * blend(d, landing - 2, landing + 2))
  }

  // A shaped takeoff, a nearly level dirt deck, then a sloping backside.
  if (s >= table.start && s < table.end) {
    const lift = 1.38
    if (s < table.lip) height += lift * ((s - table.start) / (table.lip - table.start)) ** 2
    else if (s < table.knuckle) height += lift + 0.10 * (s - table.lip)
    else height += backside(s, table, lift + 0.10 * (table.knuckle - table.lip), 0.055)
  }
  // Two distinct lips above a deep gully. Its bed and both cut faces are
  // part of the mesh so wheel probes continue below the flight path.
  if (s >= gap.start && s < gap.end) {
    const lift = 1.41
    const catchLift = lift + lower * (gap.knuckle - gap.lip) - 1.02
    if (s <= gap.lip) height += lift * ((s - gap.start) / (gap.lip - gap.start)) ** 2
    else if (s < gap.knuckle) height -= 2.4
    else height += backside(s, gap, catchLift, 0.070)
  }
  return height
}

// Station, offset, half length, half width and exposed height in metres.
// The upper garden alternates clusters. The lower one has broader ledges
// with broken edges. Each group leaves a rideable channel on one side.
export const rocks = [
  [177, -1.6, .65, .51, .14], [178, -.82, .77, .64, .11],
  [179, -1.41, .71, .56, .17], [180, -.44, .88, .7, .15],
  [181, -1.18, .94, .60, .20], [182, -.70, .56, .48, .10],
  [183, .02, .70, .48, .09], [183.5, -1.21, .81, .66, .13],
  [186, 1.53, .84, .65, .13], [187, .65, .86, .72, .13],
  [188, 1.18, .67, .61, .16], [189, .13, .83, .57, .12],
  [190, .93, .87, .72, .19], [191.5, .48, .95, .52, .13],
  [192, 1.39, .78, .6, .16], [193, .91, .66, .61, .11],
  [309, 1.55, 1.10, .89, .13], [310, .52, .85, .68, .10],
  [311, 1.16, 1.17, .84, .2], [312.5, .12, .89, .89, .12],
  [313, 1.43, 1.05, .64, .15], [314, .70, .65, .56, .11],
  [315.5, .12, 1.04, .71, .15], [316, 1.34, .85, .75, .19],
  [319, -1.36, 1.17, .74, .16], [320, -.52, .80, .66, .12],
  [321.5, -1.29, 1.10, .86, .21], [322, -.12, .83, .6, .10],
  [323, -.77, .93, .69, .16], [324, -1.62, .70, .60, .12],
  [325.5, -.44, .86, .76, .12], [326, -1.44, 1.11, .69, .16],
] as const
const gardens = [[175, 195], [307, 329]] as const
const inGarden = (s: number) => gardens.some(([start, end]) => s >= start && s < end)
const blocks = rocks.flatMap(([s, x, length, width, height], i) => {
  const block = (at: number, offset: number, a: number, b: number, h: number, angle: number) =>
    ({ at, offset, a, b, h, cos: Math.cos(angle), sin: Math.sin(angle) })
  // Fractured cap plus smaller pieces scattered along its edges.
  const sign = i % 2 ? 1 : -1
  const angle = .48 * Math.sin(7.74 * i)
  return [
    block(s, x, length, width, height, angle),
    block(s + length * .76, x + sign * width * .74, .36, .28, .077, -angle),
    block(s - length * .70, x - sign * width * .74, .26, .37, .061, angle + .8),
    block(s + length * .17, x - sign * width * 1.09, .19, .21, .043, 3 * angle),
  ]
})
function granite(s: number, side: number) {
  if (!inGarden(s)) return 0
  let stone = 0
  for (const rock of blocks) {
    const along = s - rock.at, across = side - rock.offset
    if (Math.abs(along) > 1.6 || Math.abs(across) > 1.4) continue
    const u = (along * rock.cos + across * rock.sin) / rock.a
    const v = (across * rock.cos - along * rock.sin) / rock.b
    const rim = Math.max(Math.abs(u + .1 * v), Math.abs(v - .12 * u), .73 * Math.abs(u + v), .65 * Math.abs(u - v))
    const cap = 1 - .21 * Math.abs(u + .4 * v) - .12 * Math.abs(v)
    stone = Math.max(stone, rock.h * Math.min(cap, (1 - rim) * 2.35))
  }
  return stone
}
export const roots = [235, 238.5, 244, 249]
export function relief(s: number, side: number) {
  const stone = granite(s, side)
  let root = 0
  for (const at of roots) {
    const direction = at === roots[0] || at === roots[2] ? -1 : 1
    const distance = s - at - side * 0.36 * direction
    root += 0.068 * bump(distance, -0.85, 0.85) * blend(direction * side, -1.6, 0.6)
  }
  return { stone, root }
}

// Entry and exit station, heading on exit, peak crossfall. The takeoff
// and landing of each jump share a heading.
export const bends = [
  [6, 32, 0.44, 0.20],
  [TURN_IN, 59, -0.79, 0.67],
  [59, 80, 0.62, 0.70],
  [80, 100, -0.68, 0.68],
  [100, S_EXIT, 0.65, 0.70],
  [S_EXIT, drops[1].lip, -0.66, 0.73],
  [BANK_EXIT, 183, 0.24, 0.29],
  [183, 202, -0.05, 0.15],
  [232, 256, -0.76, 0.32],
  [256, 280, 0.48, 0.73],
  [280, 305, -0.65, 0.70],
  [305, 335, -0.15, 0.26],
  [gap.end, 400, 0.88, 0.64],
  [400, 425, -0.26, 0.71],
  [425, 447, 0.53, 0.59],
  [462, 475, 0.30, 0.18],
] as const

function heading(s: number) {
  let angle = 0
  for (const [start, end, next, slope] of bends) {
    if (s < start) break
    // Spread the extra turning over the whole bank. Keep curvature zero
    // at each switch, with a broader arc through the middle.
    const q = blend(s, start, end)
    const turn = slope >= 0.5 ? q + 0.65 * (q - MathUtils.smootherstep(s, start, end)) : q
    angle = MathUtils.lerp(angle, next, turn)
  }
  return angle
}

// Carry camber through linked turns, crossing level only at the switch.
// Ease onto and off the bank more gradually beside jumps and drops.
const switches: number[] = bends.slice(1).filter(([start], i) => start === bends[i][1]).map(([start]) => start)
const crossovers = bends.slice(1).filter(([start, , , slope], i) =>
  start === bends[i][1] && slope >= .5 && bends[i][3] >= .5).map(([start]) => start)
function bank(s: number) {
  let previous = 0
  for (const [start, end, yaw, slope] of bends) {
    if (s <= start) return 0
    if (s < end) {
      const t = (s - start) / (end - start)
      const arc = Math.sin(Math.PI * t)
      const linked = switches.includes(t < 0.5 ? start : end)
      const profile = linked ? arc : arc * arc
      const wall = slope >= 0.5 ? profile * (1 + 0.16 * (1 - profile * profile)) : profile
      return Math.sign(previous - yaw) * slope * wall
    }
    previous = yaw
  }
  return 0
}

// Sample a horizontal arc, then lift each cross-section. The same stations
// supply the visible ribbon, Rapier mesh, race gates and recovery poses.
let x = 0
let z = -BEGIN
export const stations = Array.from({ length: (END - BEGIN) / STEP + 1 }, (_, i) => {
  const s = BEGIN + i * STEP
  const yaw = heading(s)
  if (i) {
    x += Math.sin(heading(s - STEP / 2)) * STEP
    z -= Math.cos(heading(s - STEP / 2)) * STEP
  }
  const center = new Vector3(x, elevation(s), z)
  const right = new Vector3(Math.cos(yaw), bank(s), Math.sin(yaw))
  // Leave room to change edges without pinching the trail at zero camber.
  const transition = switches.reduce((w, at) => Math.max(w, 0.48 * bump(s, at - 5, at + 5)), 0)
  // A shallow U joins the outgoing wall to the next one through the switch.
  const trough = crossovers.reduce((t, at) => Math.max(t, bump(s, at - 8, at + 8)), 0)
  const width = 1.8 + 0.10 * Math.sin(s * 0.25) + Math.min(1, Math.hypot(right.y * 3.1, transition))
    + 0.65 * blend(s, LENGTH, LENGTH + 10)
  const forward = new Vector3(Math.sin(yaw), 0, -Math.cos(yaw))
  // Bowl the turning surface up into the outside wall. The rough shoulder
  // beyond the packed trail gives both tires room to recover.
  const point = (side: number, up = 0) => {
    const span = Math.min(width, Math.abs(side))
    const rise = Math.abs(right.y) * 0.7 * span * (Math.abs(side) - span / 2) / width
    const margin = Math.max(0, Math.abs(side) - width)
    // Fold only the upper half of the outside line into a steeper wall.
    // Carry the tangent onto the shoulder without a sharp seam at the rim.
    const outside = side * Math.sign(right.y)
    const high = Math.max(0, Math.min(outside, width) - width * 0.45)
    const wall = blend(Math.abs(right.y), 0.18, 0.65) * high * (high / 2 + margin) * 1.35 / width
    const flank = Math.max(0, span - .72)
    const bowl = trough * .36 * flank * (flank + 2 * margin)
    const { stone, root } = relief(s, side)
    const verge = margin ** 2 * (0.09 + 0.06 * Math.sin(s * 0.17)) * (1 - Math.abs(right.y)) ** 2
    return center.clone().addScaledVector(right, side).addScaledVector(UP, up + rise + wall + bowl + verge + stone + root)
  }
  return { s, width, yaw, center, right, forward, point }
})
export const station = (s: number) => stations[Math.round((MathUtils.clamp(s, BEGIN, END) - BEGIN) / STEP)]
export type Station = ReturnType<typeof station>

export function locate(position: Vector3, previous: number) {
  // Local search is sufficient even at maximum speed in a fixed step.
  let closest = station(previous)
  let best = Infinity
  for (let d = -2; d <= 2; d += STEP) {
    const row = station(previous + d)
    const dist = (position.x - row.center.x) ** 2 + (position.z - row.center.z) ** 2
    if (dist < best) {
      best = dist
      closest = row
    }
  }
  const delta = position.clone().sub(closest.center).setY(0)
  return { s: closest.s + delta.dot(closest.forward), side: delta.dot(closest.right) }
}

export const lanes = [-1.6, -1.25, -1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1, 1.25, 1.6]
function laneOffset(f: number, width: number) {
  return Math.abs(f) <= 1 ? f * width :
    Math.sign(f) * MathUtils.mapLinear(Math.abs(f), 1, 1.6, width, SHOULDER)
}
export function ribbon() {
  const points: number[] = []
  const indices: number[] = []
  const detail: { lane: number, bank: number, offset: number, s: number, stone: number }[] = []
  const quad = (a: number, b: number, c: number, d: number) => indices.push(a, b, c, c, d, a)
  stations.forEach((row, i) => {
    lanes.forEach((offset, j) => {
      const n = points.length / 3
      points.push(...row.point(laneOffset(offset, row.width)).toArray())
      if (i && j && !inGarden(row.s - STEP)) quad(n - lanes.length - 1, n - lanes.length, n, n - 1)
    })
  })

  // Refine only the two gardens. Keep the original grid corners and
  // interpolate bare ground between rows, then sample each stone at ~8 cm.
  const steps = 6
  for (const [start, end] of gardens) {
    let previous: number[] = []
    const last = (end - start) / STEP * steps
    for (let k = 0; k <= last; k++) {
      const strip: number[] = []
      const i = (start - BEGIN) / STEP + Math.floor(k / steps)
      const a = stations[i], b = stations[i + 1]
      const t = (k % steps) / steps
      const s = a.s + t * STEP
      for (let j = 0; j <= (lanes.length - 1) * steps; j++) {
        const l = Math.floor(j / steps)
        // Collapse subdivisions along each join to the original vertices.
        // The first and last rows then meet the coarse ribbon edge for edge.
        if (k === 0 || k === last || (k % steps === 0 && j % steps === 0)) {
          strip.push(i * lanes.length + l)
        } else {
          const lane = MathUtils.lerp(lanes[l], lanes[l + 1] ?? lanes[l], (j % steps) / steps)
          const x = laneOffset(lane, a.width), y = laneOffset(lane, b.width)
          const offset = MathUtils.lerp(x, y, t)
          const stone = granite(s, offset)
          const point = a.point(x, -granite(a.s, x)).lerp(b.point(y, -granite(b.s, y)), t)
          point.y += stone
          strip.push(points.length / 3)
          points.push(...point.toArray())
          detail.push({ lane, bank: MathUtils.lerp(a.right.y, b.right.y, t), offset, s, stone })
        }
        if (k && j) {
          if (previous[j - 1] === previous[j]) indices.push(previous[j], strip[j], strip[j - 1])
          else if (strip[j - 1] === strip[j]) indices.push(previous[j - 1], previous[j], strip[j])
          else quad(previous[j - 1], previous[j], strip[j], strip[j - 1])
        }
      }
      previous = strip
    }
  }
  return { points: new Float32Array(points), indices: new Uint32Array(indices), detail }
}
// Repeated passes compact the upper wall and displace loam toward the
// inside. Stamp the soil in world space once. Wheel hits and shading sample
// the same signed material, including where two banks overlap.
const patches = new Map<number, { x: number, z: number, weight: number }[]>()
for (const row of stations) {
  const bank = blend(Math.abs(row.right.y), .27, .58)
  if (!bank) continue
  for (const side of [-1, 1]) {
    const { x, z } = row.point(side * Math.sign(row.right.y) * (side < 0 ? 2.6 : 2))
    for (let i = Math.floor(z - 2.1); i <= Math.floor(z + 2.1); i++) {
      if (!patches.has(i)) patches.set(i, [])
      patches.get(i)!.push({ x, z, weight: side * bank })
    }
  }
}
export function bermSoil(x: number, z: number) {
  const nearby = patches.get(Math.floor(z))
  if (!nearby) return 0
  let soil = 0
  for (const p of nearby) {
    const d2 = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d2 < 4.41) {
      const value = p.weight * (1 - blend(Math.sqrt(d2), p.weight > 0 ? .9 : 1.25, p.weight > 0 ? 1.8 : 2.08))
      if (Math.abs(value) > Math.abs(soil)) soil = value
    }
  }
  return soil
}
