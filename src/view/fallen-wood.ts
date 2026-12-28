import * as T from 'three'
import { LENGTH, station, stations, STEP } from '../tracks/track'
import { sequence } from './forest-textures'
import { exposure } from './hillside'
import { noise } from './sierra/relief'
import type { vergeShadows } from './soil'

// Locate a point on the rendered triangles, including the refined gardens
// and the forest outside the shoulder. Index the faces by half-metre row.
function floorSampler(ground: T.BufferGeometry) {
  const { uv, position } = ground.attributes
  const faces = ground.index!.array
  const rows = stations.map(() => [] as number[])
  const row = (s: number) => Math.floor((s - stations[0].s) / STEP)
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2]
    const s = Math.min(uv.getY(a), uv.getY(b), uv.getY(c))
    rows[row(s)].push(i)
  }
  const a = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3()
  return (x: number, s: number) => {
    if (s < stations[0].s || s >= stations.at(-1)!.s || Math.abs(x) < station(s).width + .12) return
    for (const i of rows[row(s)]) {
      const ia = faces[i], ib = faces[i + 1], ic = faces[i + 2]
      const ax = uv.getX(ia), ay = uv.getY(ia)
      const bx = uv.getX(ib) - ax, by = uv.getY(ib) - ay
      const cx = uv.getX(ic) - ax, cy = uv.getY(ic) - ay
      const det = bx * cy - cx * by
      if (!det) continue
      const b = ((x - ax) * cy - (s - ay) * cx) / det
      const c = ((s - ay) * bx - (x - ax) * by) / det
      if (b < 0 || c < 0 || b + c > 1) continue
      a.fromBufferAttribute(position, ia)
      u.fromBufferAttribute(position, ib).sub(a)
      v.fromBufferAttribute(position, ic).sub(a)
      const up = new T.Vector3().crossVectors(u, v).normalize()
      if (up.y < .68) return
      return { x, s, up, at: a.clone().addScaledVector(u, b).addScaledVector(v, c) }
    }
  }
}

export type LitterSite = { x: number, s: number, radius: number }

// Sample a branch along its length, including both sides of a ground
// seam. Draw only the arc above the soil and cap the two snapped ends.
export function fallenWood(scene: T.Scene, ground: T.BufferGeometry, sites: LitterSite[],
  stamp: ReturnType<typeof vergeShadows>['stamp'], barkMaterial: T.MeshLambertMaterial) {
  const random = sequence(76384), sample = floorSampler(ground)
  const positions: number[] = [], colors: number[] = [], indices: number[] = [], uv: number[] = []
  const bands: { z: number, start: number }[] = []
  const bark = [[-.88,-.19],[-1,.67],[-.63,1.39],[.06,1.60],[.72,1.31],[1,.66],[.84,-.19]]
  const splinter = [[-.82,-.19],[-.59,.62],[.38,.81],[1,-.19]]
  function stem(x: number, s: number, angle: number, length: number, radius: number,
    tint: T.Color, main = false) {
    const count = Math.max(2, Math.ceil(length / .124)), path = []
    const section = main ? bark : splinter, n = section.length
    const phase = random(), endWidth = main ? .26 + .36 * random() : .16 + .18 * random()
    for (let j = 0; j <= count; j++) {
      const p = sample(x, s)
      if (!p) return
      path.push({ ...p, angle })
      angle += (random() - .5) * (main ? .64 : .68)
      x += Math.cos(angle) * length / count
      s += Math.sin(angle) * length / count
    }
    for (let j = 0; j <= count; j++) {
      const { at, up, x, s } = path[j], t = j / count
      const tangent = path[Math.min(count, j + 1)].at.clone()
        .sub(path[Math.max(0, j - 1)].at).normalize()
      const side = new T.Vector3().crossVectors(up, tangent).normalize()
      const w = radius * (1 - (1 - endWidth) * t) * (.77 + .42 * random())
      const k = positions.length / 3
      const light = .79 + random() * .35
      for (let i = 0; i < n; i++) {
        const [f, h] = section[i]
        const p = at.clone().addScaledVector(side, f * w).addScaledVector(up, h * w)
        if (!j || j === count) p.addScaledVector(tangent, (random() - .5) * w * 1.18)
        positions.push(p.x, p.y, p.z)
        const l = light * (h < 0 ? .27 : .52 + h * .36)
        colors.push(tint.r * l, tint.g * l, tint.b * l)
        uv.push(phase + i * radius * .65, t * length * .39)
      }
      if (j) {
        // The extra vertex in the first ring closes the broken face.
        const stride = main && j === 1 ? n + 1 : n
        for (let i = k; i < k + n - 1; i++) indices.push(i - stride, i, i + 1, i + 1, i - stride + 1, i - stride)
      }
      // A lighter, uneven core exposes the grain at each snapped end.
      if (main && (!j || j === count)) {
        const p = at.clone().addScaledVector(up, w * .65)
        positions.push(p.x, p.y, p.z)
        colors.push(2.35, 1.85, 1.1)
        uv.push(phase + radius * 2, t * length * .39 + .067)
        for (let i = 0; i < n; i++) {
          const a = k + i, b = k + (i + 1) % n
          indices.push(k + n, j ? b : a, j ? a : b)
        }
      }
      if (main || w > .008) stamp(x, s, .086 + w * 2.47, Math.min(.81, .28 + 9 * w))
    }
    return path
  }

  // Detached limbs lie mostly across the fall line. Use a separate seed
  // for their locations so adding another fork never moves the next limb.
  const scatter = sequence(1938)
  for (const side of [-1, 1]) {
    for (let s = -7; s < LENGTH + 8; s += .77 + 2.26 * scatter() + Math.max(0, noise(s * .17, side * 3)) * 3.84) {
      const reach = 2.78 - 1.52 * exposure(s, side)
      const x = side * (station(s).width + .43 + reach * scatter())
      sites.push({ x, s, radius: 0 })
    }
  }
  // Sort once so the entire nearby strip needs just one draw call.
  sites.sort((a, b) => station(a.s).center.z - station(b.s).center.z)
  for (const { x, s, radius } of sites) {
    if (radius && random() > .27 + .15 * noise(x, s * .49)) continue
    const z = 10 * Math.floor(station(s).center.z / 10)
    if (bands.at(-1)?.z !== z) bands.push({ z, start: indices.length })
    const angle = random() * 4.4 - 3.77
    const dx = radius ? x + Math.cos(angle) * (radius + .1) : x
    const ds = radius ? s + Math.sin(angle) * (radius + .1) : s
    if (!radius) {
      const yaw = (x < 0 ? Math.PI : 0) + (random() < .5 ? 1 : -1) * (.66 + 1.37 * random())
      const span = .56 + .99 * random() ** 1.2
      const width = .011 + (.013 + .023 * random()) * span
      const wood = new T.Color(random() < .53 ? '#dec8b0' : '#fee4ca')
      const path = stem(dx, ds, yaw, span, width, wood, true)
      if (!path) continue
      const forks = random() < .62 ? 2 : 3
      const side = random() < .5 ? -1 : 1
      for (let i = 0; i < forks; i++) {
        const t = .17 + (i + random()) * .69 / forks
        const fork = path[Math.round((path.length - 1) * t)]
        const turn = (.57 + .68 * random()) * (i % 2 ? side : -side)
        stem(fork.x, fork.s, fork.angle + turn, span * (.13 + .31 * random()), width * (.75 - .28 * t), wood)
      }
    }
    const chips = Math.floor(4 * random())
    for (let i = 0; i < chips; i++) {
      const tint = new T.Color(random() < .46 ? '#faead4' : '#cbbcaa')
      stem(dx + (random() - .5) * .46, ds + (random() - .5) * .46,
        angle + (random() - .5) * 4.7, .095 + random() * .26, .014 + .019 * random(), tint)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  // Share the maps with the standing trees. Keep a separate shader for the fade.
  const material = barkMaterial.clone()
  material.normalScale.setScalar(.55)
  // Settle the tiny fragments back into the bed before they go subpixel.
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 delta = position - cameraPosition;
      transformed.y -= .22 * smoothstep(100., 400., dot(delta, delta));
    `)
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  scene.add(mesh)
  return (eye: T.Vector3) => {
    const start = bands.find(b => b.z >= eye.z - 39)?.start ?? geometry.index!.count
    const end = bands.find(b => b.z > eye.z + 29)?.start ?? geometry.index!.count
    geometry.setDrawRange(start, end - start)
  }
}
