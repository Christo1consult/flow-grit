import * as T from 'three'
import type { Ground } from '../sim/ground'
import {
  bends, crests, drops, gap, jumps, LENGTH, POP_ZONE, rocks, sections, sectionAt,
  SHOULDER, station, stations, STEP, table, type Station,
} from '../tracks/track'
import { exposure, foothills, hillside } from './hillside'
import { horizon } from './sierra'
import { noise } from './sierra/relief'
import { verge as createVerge } from './verge'
import { sign } from './signs'
import { Posts } from './markers'
import { forest } from './forest'
import { boughs, sequence } from './forest-textures'
import { fallenWood, type LitterSite } from './fallen-wood'
import { barkMaps, trailSoil, vergeShadows } from './soil'

const ink = '#17262e'
const white = '#fffbe9'
const colorAt = (s: number) => sections[sectionAt(s)].color
const warnings = [
  [170, -1, 'ROCKS'], [table.start - 5, 1, 'TABLETOP'], [228, -1, 'ROOTS'],
  [302, 1, 'SLABS'], [gap.start - 10, 1, 'GAP  ' + (gap.knuckle - gap.lip) + ' m'],
] as const

class Surface {
  private positions: number[] = []
  private colors: number[] = []
  triangle(a: T.Vector3, b: T.Vector3, c: T.Vector3, tint: string, light = 1) {
    const col = new T.Color(tint).multiplyScalar(light)
    for (const point of [a, b, c]) {
      this.positions.push(point.x, point.y, point.z)
      this.colors.push(col.r, col.g, col.b)
    }
  }
  quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, tint: string, light = 1) {
    this.triangle(a, b, c, tint, light)
    this.triangle(a, c, d, tint, light)
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    return g
  }
}

// Match the release cue on the HUD. Keep the worn center line visible
// between the arrows and leave room for the orange lip stripes.
function paintPopZone(surface: Surface, lip: number) {
  const lime = '#a8ef29'
  const start = lip - POP_ZONE
  const paint = (side: number, s: number) => {
    const row = station(Math.floor(s / STEP) * STEP)
    return row.point(side, .018).lerp(station(row.s + STEP).point(side, .018), (s - row.s) / STEP)
  }
  surface.quad(paint(-1.6, start), paint(1.6, start), paint(1.6, start + .21), paint(-1.6, start + .21), lime)
  for (let s = start + .6; s < lip - 1; s++) {
    for (const x of [-1.18, 1.18]) {
      for (const wing of [x - .4, x + .4]) {
        surface.quad(paint(wing, s), paint(x, s + .43), paint(x, s + .72), paint(wing, s + .29), lime)
      }
    }
  }
}

// Seeded only for decorative geometry. Collisions are always the ribbon.
function randomSource() {
  let seed = 173
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function course(scene: T.Scene, ground: Ground, maxTextureSize: number) {
  scene.fog = new T.FogExp2('#899eb5', 0.0071)
  const sky = horizon(scene)
  const posts = new Posts()
  const props = createVerge(scene)
  const surface = new Surface()
  const random = randomSource()

  const atlas = boughs()
  const updateValley = foothills(scene, atlas, barkMaps().map)
  const trees = forest(scene, ground, atlas)
  const litter: LitterSite[] = []
  function pine(row: Station, side: number, d: number, height: number, radius: number) {
    const trunk = trees.add(row, side, d, height, radius)
    if (trunk && d < 6) shadows.stamp(side * (SHOULDER + d), row.s, Math.min(2.2 + .65 * d, trunk * 4.5))
    if (trunk && d < 2.8) litter.push({ x: side * (SHOULDER + d), s: row.s, radius: trunk * 1.8 })
    // Tree geometry has its own seed now. Advance past the old tree's
    // random draws to retain existing positions for the rest of the verge.
    for (let i = 0; i < 7; i++) random()
  }

  const shadows = vergeShadows(maxTextureSize)
  const trail = trailSoil(shadows.texture)
  scene.add(trail)

  // Reserve the rim for mature trees before planting the smaller stems
  // and fitting the boulders between them. Stagger the two sides, leaving
  // occasional runs of open sky over the sunward bank.
  const grove = sequence(9406)
  for (const side of [-1, 1]) {
    let next = 1 + 3 * grove()
    for (const row of stations) {
      if (row.s < next || row.s > LENGTH - 2) continue
      const stand = noise(row.s * .064, side * 12.4)
      const open = exposure(row.s, side)
      const clearing = side < 0 && stand < -.21
      next = row.s + 4.2 + 5.7 * grove() + open * 3.2 + (clearing ? 5.4 : 0)
      if (jumps.some(jump => row.s >= jump.lip && row.s <= jump.knuckle)) continue
      const radius = .89 + .55 * grove()
      // Leave the outer ends of the warning boards visible on approach.
      const bySign = warnings.some(([s, edge]) => side === edge && row.s >= s - 5 && row.s <= s + 1.5)
      const distance = Math.max(.04, row.width + 1.83 * radius - SHOULDER) + .4 * grove() ** 2 + (bySign ? 1.21 : 0)
      const trunk = trees.redwood(row, side, distance, radius, 31 + 14 * grove())
      if (!trunk) continue
      const x = side * (SHOULDER + distance)
      shadows.stamp(x, row.s, 2.48 * trunk, .96)
      litter.push({ x, s: row.s, radius: trunk * 1.85 })
    }
  }
  // Loose chips at the feet of the embedded blocks. Only the fine
  // fragments are decorative. The large faces are in the riding mesh.
  const debris = randomSource()
  const still = new T.Vector3()
  for (const [at, side, length, width] of rocks) {
    for (let i = 0; i < 23; i++) {
      const angle = debris() * Math.PI * 2
      const radius = .87 + debris() * .63
      const s = at + radius * length * Math.sin(angle)
      const x = side + radius * width * Math.cos(angle)
      const a = station(Math.floor(s / STEP) * STEP)
      const b = station(a.s + STEP)
      // The half-metre rows locate the chip in plan only. Query the actual
      // refined rock face once at startup, including its tilt at the edge.
      const hit = ground.probe(a.point(x).lerp(b.point(x), (s - a.s) / STEP), still)
      const size = .024 + debris() ** 2 * .107
      const tint = debris() > .5 ? '#857967' : '#6c665b'
      const yaw = debris() * 6
      if (!hit) continue
      shadows.chip(x, s, size)
      props.add(hit.point, size, size * .41, size * .69, tint, yaw, 'rock',
        new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, hit.normal))
    }
  }
  const verge = randomSource()
  const scree: LitterSite[] = []
  const cover: LitterSite[] = []
  const outcrops: { point: T.Vector3, x: number, s: number, radius: number, height: number, yaw: number }[] = []
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1]
    const b = stations[i]
    for (const side of [-1, 1]) {
      const open = exposure(a.s, side)
      if (random() < 0.23 * (1 - open)) pine(a, side, 0.45 + random() * 2.6, 7 + random() * 8, 0.13 + random() * 0.19)
      if (random() < 0.54) pine(a, side, 3 + 6 * open + random() * (14 - 6 * open), 5 + random() * 12, 0.2)
      if (random() < 0.4) {
        const d = 0.3 + random() * 3
        outcrops.push({
          point: hillside(a, side, d), x: side * (SHOULDER + d), s: a.s,
          radius: .37 + random() * 1.22, height: .52 + random() * .55, yaw: random(),
        })
      }
      for (let j = 0; j < 4; j++) {
        const offset = side * (a.width + 0.15 + random() * (SHOULDER - a.width - 0.15))
        const foot = a.point(offset)
        const size = 0.07 + random() * 0.31
        if (random() < 0.30) {
          if (size > .13) litter.push({ x: offset, s: a.s, radius: size })
          // On a cut bank only the broken edges of buried plates show.
          // Use the triangle for both depth and orientation. Preserve the
          // original seed sequence for all the other roadside placements.
          const hit = ground.probe(foot, still)
          const up = hit?.normal ?? T.Object3D.DEFAULT_UP
          const slope = 1 - T.MathUtils.smoothstep(up.y, .39, .9)
          const patch = T.MathUtils.smoothstep(noise(foot.x * .77, foot.z * .85), -.57, .32)
          const cluster = T.MathUtils.smoothstep(patch, .17, .72)
          const r = size * (1 - (.19 + .57 * slope) * (1 - cluster))
          const yaw = random() * 6
          const h = r * (.48 + .26 * verge() - .17 * slope)
          const depth = T.MathUtils.clamp(.14 + .27 * slope + .17 * Math.sin(yaw * 3) - .065 * patch, .05, .54)
          const base = (hit?.point ?? foot).addScaledVector(up, -h * depth)
          shadows.stamp(offset, a.s, r * 1.62, .96 - .12 * slope)
          props.add(base, r, h, r * (.84 + .19 * Math.cos(3 * yaw) - .20 * slope),
            verge() < .45 ? '#938773' : '#776555', yaw, 'rock',
            new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, up))
          if (r > .16 && up.y > .47) scree.push({ x: offset, s: a.s, radius: r })
        } else {
          // Loose earth on the steepest faces offers few footholds.
          // Keep growth in patches just above the line the tires polish.
          const grade = Math.abs(a.point(offset + .1).y - a.point(offset - .1).y) * 5
          const habitat = .52 + .62 * noise(foot.x * .65, foot.z * .57) - .45 * T.MathUtils.smoothstep(grade, .48, 1.8)
          if (verge() > habitat) continue
          cover.push({ x: offset, s: a.s, radius: size })
          shadows.stamp(offset, a.s, size * .74, .51)
          const tint = verge() < .35 ? '#c1ad6e' : verge() < .5 ? '#849153' : '#9ea359'
          props.add(foot, size * 1.4, size, size * 1.4, tint, verge() * 6, 'grass')
        }
      }
      if (crests.has(a.s) || sections.some(section => section.start === a.s && a.s > 0)) {
        const x = side * (a.width + 0.25)
        posts.add(a.point(x, 0.31), 0.075, 0.62, 0.075, '#60432b', a.yaw)
        posts.add(a.point(x, 0.56), 0.09, 0.17, 0.09, colorAt(a.s), a.yaw)
      }
    }
    if ([0, LENGTH, -0.5, LENGTH - 0.5].includes(a.s)) {
      for (let k = -6; k < 6; k++) {
        const x = k * 0.3
        surface.quad(a.point(x, 0.025), a.point(x + 0.3, 0.025),
          b.point(x + 0.3, 0.025), b.point(x, 0.025), (k + i) % 2 ? white : ink)
      }
    }
  }
  // Let granite crop out in patches. Plant the whole forest first so a
  // boulder cannot swallow a trunk from the next cross section.
  for (const { point, x, s, radius, height, yaw } of outcrops) {
    const patch = noise(point.x * .085, point.z * .112)
    const span = radius * T.MathUtils.smoothstep(patch + .21 * yaw, -.45, .38)
    const r = trees.clearance(point, span * 1.14) / 1.14
    if (r < .21) continue
    if (Math.abs(x) < 6.5) litter.push({ x, s, radius: r })
    point.y -= r * height * (.12 + .38 * Math.sin(yaw * 19) ** 2)
    shadows.stamp(x, s, r * 1.84)
    props.add(point, r, r * height, r * .91, '#716858', yaw * Math.PI, 'rock')
  }
  // Low brush below the eaves of the pines. Keep open granite faces bare.
  for (const row of stations) {
    for (const side of [-1, 1]) {
      if (exposure(row.s, side) > .65 || verge() > .68) continue
      const d = .3 + verge() * 7
      const p = hillside(row, side, d)
      const growth = noise(p.x * .31, p.z * .35)
      if (growth < -.44) continue
      for (let i = 0; i < 4; i++) {
        const at = Math.max(.1, d + verge() * 2.4 - 1.2)
        const sample = station(row.s + (Math.floor(verge() * 5) - 2) * STEP)
        const foot = hillside(sample, side, at)
        const size = .22 + (.48 + growth * .35) * verge()
        shadows.stamp(side * (SHOULDER + at), sample.s, size * 1.1, .67)
        props.add(foot, size * 1.71, size, size * 1.71, '#6b7c44', verge() * 6.28, 'grass')
      }
    }
  }
  // On exposed cuts, scrub can take root on the rim above the bare face.
  // Leave breaks in the silhouette so the rider can see down the valley.
  for (const row of stations) {
    for (const side of [-1, 1]) {
      if (exposure(row.s, side) <= .65) continue
      const patch = noise(row.s * .38, side * 3)
      if (patch < -.16 || verge() > .48 + .22 * patch) continue
      const d = .02 + .35 * verge()
      const h = .27 + .56 * verge()
      shadows.stamp(side * (SHOULDER + d), row.s, h * 1.1, .64)
      props.add(hillside(row, side, d), h * 1.61, h, h * 1.61, '#687638', verge() * 6.28, 'grass')
    }
  }
  // Finish the original placements first to preserve their seeded variation.
  fillShoulder(ground, props, shadows, cover, scree, debris)

  // Ferns spread in colonies from the damp floor onto the quieter edges
  // of the shoulder. Stay clear of the line and skip the steep cut faces.
  const fern = sequence(2127)
  const shoulder = shoulderProbe(ground)
  const colonies: LitterSite[] = []
  for (const row of stations) {
    for (const side of [-1, 1]) {
      const open = exposure(row.s, side)
      for (let i = -2; i < 4; i++) {
        const u = i + fern()
        const d = u < 0 ? u * .74 : .1 + .71 * u + .39 * u * u
        const x = side * (SHOULDER + d)
        const h = (d < 0 ? .21 : .27) + fern() * (d < 0 ? .26 : .46)
        const hit = d < 0 ? shoulder(x, row.s, .16 + h * 1.96) : undefined
        if (d < 0 && (!hit || hit.normal.y < .65)) continue
        const at = hit?.point ?? hillside(row, side, d)
        const bed = noise(at.x * .26, at.z * .21) + .35 * noise(at.x * .62, at.z * .4)
        if (bed < -.72 + .84 * fern() + .6 * open) continue
        const yaw = fern() * 6.28
        const frond = bed > .24 || Math.sin(yaw * 5 + row.s) > .18
        const size = h * (.86 + .14 * Math.sin(yaw * 3 + at.x))
        if (trees.clearance(at, size, false) < size * .43) continue
        if (bed > -.28 && d < 1.8) colonies.push({ x, s: row.s, radius: size })
        shadows.stamp(x, row.s, (frond ? 1.28 : .93) * size, .58)
        if (frond) props.add(at, 1.88 * size, size, 1.67 * size, '#72914b', yaw, 'fern')
        else props.add(at, 1.44 * size, size, 1.26 * size, '#908741', yaw, 'grass')
      }
    }
  }

  // Small sedges and young ferns break up the gap between tall fronds
  // and the bare shoulder. Let them follow the edge of each colony,
  // including the hollows between the exposed roots of a big tree.
  const fringe = sequence(58712)
  for (const { x, s, radius } of colonies) {
    const side = Math.sign(x)
    const count = Math.floor(2 + 5 * fringe())
    const bearing = fringe() * Math.PI * 2
    for (let i = 0; i < count; i++) {
      const yaw = bearing + (fringe() - .5) * 3
      const spread = radius * (.75 + 1.9 * fringe())
      const dx = x + Math.cos(yaw) * spread - side * .31
      const at = s + Math.sin(yaw) * spread
      const d = Math.abs(dx) - SHOULDER
      const h = (.08 + .16 * fringe()) * (.83 + .64 * radius)
      const hit = d < 0 ? shoulder(dx, at, .18 + h * 1.73) : undefined
      if (d < 0 && (!hit || hit.normal.y < .59)) continue
      const foot = hit?.point ?? hillside(station(Math.round(at / STEP) * STEP), side, d)
      if (trees.clearance(foot, h, false) < .51 * h) continue
      foot.y -= .08 * h
      const young = h > .18 && fringe() > .59
      shadows.stamp(dx, at, h * 1.06, .44)
      props.add(foot, h * (young ? 1.74 : 1.42), h, h * 1.45,
        young ? '#63804a' : '#82984d', yaw, young ? 'fern' : 'grass')
    }
  }

  // Sorrel forms low mats in sheltered pockets around existing clumps.
  // Probe each new root separately so the mat follows the bank.
  const seeds = sequence(41264)
  for (const { x, s } of cover) {
    const damp = noise(x * .41, s * .23) + .48 * noise(x, s * .74)
    if (damp < -.16 || seeds() > .42 + .45 * damp) continue
    const direction = seeds() * Math.PI * 2
    const count = 3 + Math.floor(5 * seeds())
    for (let i = 0; i < count; i++) {
      const angle = direction + (seeds() - .5) * 3.7
      const r = .12 + .56 * seeds()
      const dx = x + Math.cos(angle) * r, at = s + Math.sin(angle) * r
      const h = .17 + .19 * seeds()
      const hit = shoulder(dx, at, .14 + h)
      if (!hit || hit.normal.y < .78 || trees.clearance(hit.point, h, false) < .45 * h) continue
      const size = h * (.97 + .21 * seeds())
      shadows.stamp(dx, at, .77 * size, .65)
      props.add(hit.point, size, h, size, damp > .37 ? '#74945e' : '#7b8443', angle, 'sorrel')
    }
  }

  const banners = [0, LENGTH].map(s => {
    const gate = station(s)
    for (const side of [-1, 1]) {
      const x = side * 2.28
      posts.add(gate.point(x, 1.65), 0.16, 3.68, 0.16, '#60422e', gate.yaw, 'trunk')
      posts.add(gate.point(x, 1.38), 0.166, 0.24, 0.166, colorAt(s), gate.yaw, 'trunk')
    }
    const panel = sign(scene, gate, 0, 3.08, 4.62, 0.66, s ? 'FINISH' : 'START')
    return { gate, panel }
  })
  for (const [start, end] of bends) {
    const row = station(start + (end - start) * 0.32)
    const side = Math.sign(row.right.y) * (row.width + 0.46)
    posts.add(row.point(side, 0.54), 0.09, 1.08, 0.09, '#755438')
    sign(scene, row, side, 0.98, 0.82, 0.46, side < 0 ? '❯❯' : '❮❮')
  }
  for (const { lip } of drops) {
    const row = station(lip)
    for (const side of [-1, 1]) {
      const x = side * (row.width + 0.3)
      posts.add(row.point(x, 0.5), 0.1, 1, 0.1, ink, row.yaw)
      for (const height of [0.68, 0.93]) {
        posts.add(row.point(x, height), 0.11, 0.14, 0.11, '#ffc04d', row.yaw)
      }
    }
    sign(scene, row, row.width + 0.3, 1.16, 1, 0.36, 'DROP')
  }
  for (const [s, side, label] of warnings) {
    const row = station(s)
    const x = side * (row.width + 0.48)
    posts.add(row.point(x, .62), .1, 1.24, .1, '#54392b', row.yaw)
    sign(scene, row, x, 1.21, 1.58, .44, label)
  }
  for (const jump of jumps) {
    paintPopZone(surface, jump.lip)
    for (const edge of [jump.lip, jump.knuckle]) {
      const row = station(edge)
      const dir = edge === jump.lip ? 1 : -1
      const color = dir === 1 ? '#ff852b' : white
      // Paint on the packed side of each edge, clear of the cut face.
      const back = station(edge - dir * STEP)
      for (let i = -5; i < 5; i++) {
        const x = i * .32
        const stripe = (x: number, t: number) => row.point(x, .018).lerp(back.point(x, .018), t)
        surface.quad(stripe(x, 0), stripe(x + .24, 0), stripe(x + .24, .36), stripe(x, .36), color)
      }
      for (const side of [-1, 1]) {
        const x = side * (row.width + .22)
        posts.add(row.point(x, .53), .12, 1.14, .12, ink, row.yaw)
        for (const h of [.56,.8,1.04]) posts.add(row.point(x, h), .13, .14, .13, color, row.yaw)
      }
      if (jump !== gap) continue
      // Timber retaining boards follow the two actual faces of the gully.
      const bed = station(edge + dir * STEP)
      const timber = (x: number, t: number) => row.point(x).lerp(bed.point(x), t)
        .addScaledVector(row.forward, dir * .08)
      // Let the sun catch the lip of the wall. Recess uprights and tie
      // plates beneath the top course so the landing line stays visible.
      const face = (x: number, t: number, depth: number) => timber(x, t).addScaledVector(row.forward, dir * depth)
      // Follow the cross-section up the shoulders. A single chord would
      // appear above the middle of the jump, like a raised curb.
      const boards = Array.from({ length: 18 }, (_, i) => (1 - i / 18 * .63) * (.72 + .52 * random()))
      for (let l = -3; l < 3; l += .25) {
        const r = l + .25
        surface.quad(timber(l, 0), timber(r, 0), face(r, 0, .14), face(l, 0, .14), color)
        boards.forEach((light, i) => {
          const a = i / 18, b = (i + .93) / 18
          surface.quad(timber(l, a), timber(r, a), timber(r, b), timber(l, b), i ? '#946f50' : color, light)
        })
      }
      for (const x of [-2.82, -1.41, 0, 1.41, 2.82]) {
        const edge = (x: number, t: number) => face(x, t, .15)
        const l = x - .105, r = x + .105
        surface.quad(timber(l, .054), timber(r, .054), edge(r, .054), edge(l, .054), '#a7875e')
        surface.quad(edge(l, .054), edge(r, .054), edge(r, 1), edge(l, 1), '#9f7852')
        for (const f of [l, r]) {
          surface.quad(timber(f, .054), edge(f, .054), edge(f, 1), timber(f, 1), '#735132')
        }
        for (const t of [.09, .48, .87]) {
          posts.add(face(x, t, .165), .095, .095, .038, '#5f6662', row.yaw)
        }
      }
    }
  }
  scene.add(posts.markings(surface.geometry(), trail.material.map!))
  posts.finish(scene)
  trees.finish()
  props.finish()
  const updateWood = fallenWood(scene, trail.geometry, litter, shadows.stamp, trees.barkMaterial)
  return (eye: T.Vector3, rider: T.Vector3) => {
    updateWood(eye)
    props.update(eye)
    trees.update(eye)
    updateValley(eye)
    sky.position.copy(eye)
    // Once the rider passes underneath, clear the banner before the
    // higher eye flies through it. Keep both gate posts in view.
    for (const { gate, panel } of banners) {
      const past = rider.dot(gate.forward) - gate.center.dot(gate.forward)
      panel.material.opacity = 1 - T.MathUtils.smoothstep(past, 0, 1)
      panel.visible = panel.material.opacity > 0
    }
  }
}

// Interpolate in plan, then sample the actual triangle under the decoration.
// Reject fragments beyond either end before station() can clamp their row.
export function shoulderProbe(ground: Ground) {
  const still = new T.Vector3()
  return (x: number, s: number, margin: number) => {
    if (s < stations[0].s || s >= stations.at(-1)!.s) return
    if (Math.abs(x) < station(s).width + margin || Math.abs(x) >= SHOULDER) return
    const row = station(Math.floor(s / STEP) * STEP)
    const anchor = row.point(x).lerp(station(row.s + STEP).point(x), (s - row.s) / STEP)
    return ground.probe(anchor, still)
  }
}

function fillShoulder(ground: Ground, props: ReturnType<typeof createVerge>, shadows: ReturnType<typeof vergeShadows>,
  cover: LitterSite[], scree: LitterSite[], debris: () => number) {
  const shoulder = shoulderProbe(ground)
  // Small fragments wash down in fans beside the exposed stones.
  for (const { x, s, radius } of scree) {
    const count = Math.floor(1 + 6 * debris() ** 1.6)
    const angle = (x < 0 ? 0 : Math.PI) + 3.3 * (debris() - .5)
    for (let i = 0; i < count; i++) {
      const a = angle + (debris() - .5) * 1.4
      const reach = radius * (.81 + 1.32 * debris() ** 2)
      const at = s + Math.sin(a) * reach
      const dx = x + Math.cos(a) * reach
      const hit = shoulder(dx, at, .14)
      if (!hit || hit.normal.y < .46) continue
      const r = .022 + radius * (.10 + .196 * debris() ** 2)
      const base = hit.point.addScaledVector(hit.normal, -.14 * r)
      shadows.chip(dx, at, r)
      props.add(base, r, r * .45, r * .64, '#83705a', debris() * 6, 'rock',
        new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, hit.normal))
    }
  }
  // Short grass spreads in islands around the stones and older plants.
  // Leave bare gaps between patches and below the steeper walls.
  const seed = sequence(5895)
  for (const { x, s, radius } of cover.concat(scree)) {
    const moisture = noise(s * .61, x * .96)
    if (seed() > .46 + .62 * moisture) continue
    const count = Math.ceil(2 + seed() * 5)
    const angle = seed() * Math.PI * 2
    const colour = seed() + moisture > .45 ? '#94a655' : '#ba975c'
    for (let i = 0; i < count; i++) {
      const a = angle + (seed() - .5) * 3.3
      const reach = radius * (.72 + seed() ** 2 * 1.13)
      const at = s + Math.sin(a) * reach
      const dx = x + Math.cos(a) * reach
      const hit = shoulder(dx, at, .10)
      if (!hit || hit.normal.y < .65) continue
      const r = .050 + .53 * radius * seed()
      hit.point.y -= .064 * r
      shadows.stamp(dx, at, r * .95, .37)
      props.add(hit.point, r * 1.51, r, r * 1.27, colour, seed() * 6.28, 'grass')
    }
  }
}
