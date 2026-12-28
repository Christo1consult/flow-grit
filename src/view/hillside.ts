import * as T from 'three'
import { ForestCell } from './forest-cell'
import { SHOULDER, stations, type Station } from '../tracks/track'
import { noise, sunDirection } from './sierra/relief'
import { needleCoverage, sequence } from './forest-textures'

// All distances are measured *outside* the last collision vertex. Use the
// same sections to place every stone, trunk and stand of distant trees.
export const slopeBands = [1.5, 3, 5, 7, 9, 12, 15, 19, 24, 30, 37, 46, 58, 75, 100, 135]
// Use distance from the eye so a stand keeps its haze as the rider turns.
// The ground already has view coordinates. Crown vertices supply the range.
export const valleyHaze = /* glsl */ `
  #ifdef STANDARD
    float valleyDistance = length(vViewPosition);
  #elif defined(USE_FOG)
    float valleyDistance = vFogDepth;
  #else
    float valleyDistance = 0.;
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.074, .098, .125),
    .54 * smoothstep(16., 144., valleyDistance));
`
const { smoothstep, lerp } = T.MathUtils

export function exposure(s: number, side: number) {
  const open = (a: number, b: number) => smoothstep(s, a, a + 12) * (1 - smoothstep(s, b - 12, b))
  return side > 0 ? open(0, 53) + open(299, 395) : open(136, 239) + open(432, 495)
}

function slope(row: Station, side: number, d: number) {
  const p = row.point(side * SHOULDER)
  if (!d) return p
  // Carry the verge out along the normal, then turn the more distant
  // sections east/west. Extended turn normals cross on the inside bank.
  const outer = smoothstep(d, 2, 14)
  p.x = lerp(p.x + side * d * row.right.x, row.center.x + side * (d + SHOULDER), outer)
  p.z = lerp(p.z + side * d * row.right.z, row.center.z, outer)
  const s = row.s
  const open = exposure(s, side)
  const weather = noise(p.x * .056, p.z * .051) + .39 * noise(p.x * .16, p.z * .18)
  const grade = .12 + .37 * Math.sin(s * .044 + side * 1.6) + .09 * Math.cos(s * .35)
  // Broader gullies drain the foot of the ledge. Keep the cut face
  // fractured all the way down instead of ending the forest on a plane.
  const spread = .64 * d
  const ravine = (open + exposure(s - spread, side) + exposure(s + spread, side)
    + exposure(s - .5 * spread, side) + exposure(s + .5 * spread, side)) * .2
  const ledge = open * (1.08 + .064 * d) * d
  // A short trail feature must not project a knife-edge 100 m down the
  // valley. Ease the relief into a continuous hillside below the ledge.
  const far = smoothstep(d, 12, 65)
  const contour = lerp(row.center.y, .195 * p.z, far)
  const flank = .16 * d - Math.min(33, d + 8) * ravine - Math.max(0, d - 15) * .86
  p.y = lerp(p.y + grade * d - ledge, contour + flank, outer)
  p.y += far * 12 * noise(p.x * .018, p.z * .016)
  p.y += Math.min(5, d * .18) * weather + Math.min(1.25, d * .07) * noise(p.x * .32, p.z * .42)
  return p
}

export function hillside(row: Station, side: number, distance: number) {
  let prev = 0
  for (const band of slopeBands) {
    if (distance === band) return slope(row, side, band)
    if (distance < band) {
      return slope(row, side, prev).lerp(slope(row, side, band), (distance - prev) / (band - prev))
    }
    prev = band
  }
  return slope(row, side, prev)
}

// Broad stands punctuated by rock and smaller gaps in the canopy. The ground
// uses the same field for shade below the trees beyond the sun's shadow map.
export function woodland(p: T.Vector3) {
  return smoothstep(noise(p.x * .06, p.z * .04) + .46 * noise(p.x * .17, p.z * .13), -.72, .48)
}

// Build a small library of radial crowns. The unit axis is vertical, and
// each planting stretches the radius and height independently. The broad
// sprays carry the silhouette. Shorter side branches tuck into their gaps.
function crown(fir: boolean, variant: number) {
  const random = sequence(7431 + variant * 239)
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const foot = fir ? .12 + .16 * random() : .36 + .18 * random()
  const girth = fir ? .069 : .113
  const sides = 6
  const phase = random() * Math.PI * 2
  for (const h of [0, .09, .57, .994]) {
    const start = positions.length / 3
    for (let i = 0; i <= sides; i++) {
      const theta = phase + (i % sides) * Math.PI * 2 / sides
      const r = girth * (1 - .98 * h) * (h ? 1 : 1.55)
      positions.push(r * Math.cos(theta), h, r * Math.sin(theta))
      const grain = 1 + .16 * Math.cos(theta * 2 + phase)
      colors.push(grain, grain * .92, grain * .83)
      // Keep bark UVs negative to route these triangles to the shared scan.
      uv.push(-1 - i / sides * (fir ? 1 : 2), h * (fir ? 4 : 8))
      if (h && i) {
        const j = start + i, k = j - sides - 1
        indices.push(k - 1, k, j - 1, j - 1, k, j)
      }
    }
  }

  // A spiral leaves a gap on a different side of each tier. Fold the
  // broad sprays so one edge catches sky and the other hangs.
  const tiers = fir ? 12 : 10
  let angle = phase
  for (let tier = 0; tier < tiers; tier++) {
    const count = 5 + Math.floor(random() * 2)
    for (let j = 0; j < count; j++) {
      angle += (5.15 + random() * 2.3) / count
      const t = (tier + .93 * random()) / tiers
      const h = foot + (1 - foot) * t
      const x = Math.cos(angle), z = Math.sin(angle)
      const gap = Math.max(0, Math.sin(phase + angle + t * 6))
      const radius = (1 - t) ** (fir ? .73 : .46)
      const reach = (.094 + radius * (.63 + .44 * random())) * (1 - .41 * gap ** 3)
      const rise = Math.min(1 - h, reach * (.1 * t * t + .083 * random() - .067))
      const roll = (random() - .5) * 1.55
      const tilt = Math.sin(roll) * (fir ? .39 : .27)
      const width = (.34 + random() * .22) * reach
      const side = Math.cos(roll)
      const cell = Math.floor(random() * 6)
      const u = (cell % 2) * .5, v = .875 - Math.floor(cell / 2) * .25
      const light = .69 + .51 * random()
      const short = j % 2 === 1 && tier < tiers - 1
      const start = positions.length / 3
      for (const f of [0, 1]) {
        const w = width * (f ? .91 : .61)
        for (let edge = -1; edge <= 1; edge += short ? 2 : 1) {
          const drop = edge ? .26 : 0
          const lateral = w * (edge * side + drop * Math.sin(roll))
          const y = h + rise * f + w * (tilt * edge - drop * (fir ? .39 : .27))
          positions.push(x * reach * f + z * lateral, y, z * reach * f - x * lateral)
          const value = light * (.57 + .54 * f + tilt * edge * .59 - drop * .6)
          colors.push(value * (fir ? .83 : 1), value, value * (fir ? .94 : .72))
          uv.push(u + .002 + .496 * f, v + .123 * edge)
        }
      }
      const stride = short ? 2 : 3
      for (let i = start; i < start + stride - 1; i++) {
        indices.push(i, i + 1, i + stride, i + stride, i + 1, i + stride + 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  return geometry
}

const fogLimit = 235

export function foothills(scene: T.Scene, atlas: T.Texture, bark: T.Texture) {
  const random = sequence(99157)
  const sun = new T.Vector2(sunDirection[0], sunDirection[2]).normalize()
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide, map: atlas, vertexColors: true, alphaTest: .23, alphaToCoverage: true,
  })
  material.onBeforeCompile = shader => {
    shader.uniforms.sunAxis = { value: sun }
    shader.uniforms.valleyBark = { value: bark }
    shader.vertexShader = 'uniform vec2 sunAxis; flat varying vec2 tile;\n' + shader.vertexShader
      .replace('#include <color_vertex>', `
        tile = floor(uv * vec2(2.,4.)) * vec2(.5,.25);
        // Each tree stores the brightness and the height of the adjacent
        // shadow line. Apply it to individual boughs on the sunward side.
        vec2 radial = mat2(instanceMatrix[0].xz, instanceMatrix[2].xz) * position.xz;
        float height = instanceMatrix[1].y;
        float beam = dot(sunAxis, radial) / max(.01, length(radial));
        float direct = smoothstep(-3., 4., position.y * height - instanceColor.y);
        float sky = (.22 + .41 * position.y) * (1. + .17 * beam);
        float sunlit = direct * (.19 + .78 * position.y) * (1. + .72 * beam);
        vec3 light = vec3(.77, 1., 1.18) * sky + vec3(1.27, 1., .65) * sunlit;
        float range = length(cameraPosition - instanceMatrix[3].xyz) - height;
        float mist = smoothstep(176., ${fogLimit.toFixed(1)}, range);
        vColor = vec4(color * instanceColor.x * light, 1. - mist);
      `)
      .replace('#include <fog_vertex>', `
        #ifdef USE_FOG
          vFogDepth = length(mvPosition.xyz);
        #endif
      `)
    shader.fragmentShader = 'uniform sampler2D valleyBark; flat varying vec2 tile;\n' + shader.fragmentShader
      .replace('#include <alphatest_fragment>', needleCoverage)
      .replace('#include <map_fragment>', `
        if (tile.x < 0.) {
          diffuseColor.rgb *= texture2D(valleyBark, vMapUv).rgb;
        } else {
          vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
          vec2 span = (abs(dx) + abs(dy)) * vec2(2., 4.);
          float area = max(span.x, span.y);
          float facing = abs(dx.x*dy.y - dx.y*dy.x) / max(1e-10, dot(dx,dx) + dot(dy,dy));
          float width = max(length(dx), length(dy));
          float scale = min(1.474, .0625 / max(1e-8, width));
          float pad = width * scale;
          vec2 uv = clamp(vMapUv, tile + pad, tile + vec2(.5,.25) - pad);
          vec4 spray = textureGrad(map, uv, dx * scale, dy * scale);
          diffuseColor.rgb *= spray.rgb / max(.28, spray.a);
          diffuseColor.a *= spray.a * (1.18 + .93 * smoothstep(.009, .09, area));
          diffuseColor.a *= smoothstep(.017, .12, facing);
        }
      `)
      .replace('#include <fog_fragment>', `
        ${valleyHaze}
        float veil = smoothstep(3., 39., valleyDistance) * (1. - smoothstep(45., 119., valleyDistance));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.132,.184,.163), .22 * veil);
      `)
  }
  // Keep the planting sites from the original stand. Tall redwoods share
  // sheltered gullies with younger firs. The ledges still have low crowns
  // and breaks to see the next landing and the valley beyond.
  type Tree = {
    p: T.Vector3, height: number, width: number, fir: boolean, yaw: number,
    cell: number, alternate: number, light: number, along: number, shade: number
  }
  const groves: Tree[][] = []
  for (let start = 0; start < stations.length; start += 120) {
    const grove: Tree[] = []
    for (const row of stations.slice(start, start + 120)) {
      for (const side of [-1, 1]) {
        const open = exposure(row.s, side)
        for (let j = 0; j < 6; j++) {
          const d = 10 + random() ** 1.3 * 99
          const p = hillside(row, side, d)
          const grade = Math.abs(hillside(row, side, d + 1).y - p.y)
          const stand = woodland(p)
          const cliff = smoothstep(grade, 1.05, 3.5)
          if (random() > (.23 + stand * 1.3) * (1 - .76 * cliff)) continue
          const age = random(), girth = random()
          const light = .84 + random() * .44 + noise(p.x * .07, p.z * .07) * .22
          const yaw = random() * Math.PI
          const cell = Math.floor(random() * 8)
          const alternate = (cell + 1 + Math.floor(random() * 7)) % 8
          const shelter = (.46 + .54 * stand) * (1 - .73 * open) * (1 - .82 * cliff)
          const fir = age < .58 || shelter < .39
          const young = (3.4 + 7.5 * age + stand * 3.1) * (1 - .47 * cliff)
          const height = young + shelter * (fir ? age * 14 : 8 + 19 * age ** 3)
          // Tuck the widest fans in near the outside of a switchback.
          const width = Math.min(.41 * d, height * (fir ? .23 + .11 * girth : .146 + .064 * girth))
          const along = p.x * sun.x + p.z * sun.y
          grove.push({ p, height, width, fir, yaw, cell, alternate, light, along, shade: 0 })
        }
      }
    }
    groves.push(grove)
  }

  // Sweep from the sun toward the shaded side of the valley. Each crown
  // raises the shadow line in one-metre strips perpendicular to the light.
  // Store that height at each trunk once. This catches tall trees shading
  // their neighbours across batch boundaries without extending the sun map.
  const tangent = sunDirection[1] / Math.hypot(sunDirection[0], sunDirection[2])
  const skyline = new Map<number, number>()
  for (const tree of groves.flat().sort((a, b) => b.along - a.along)) {
    const { p, height, width, along } = tree
    const center = p.z * sun.x - p.x * sun.y
    const base = p.y - along * tangent
    tree.shade = (skyline.get(Math.round(center)) ?? -Infinity) - base
    const spread = width * .74
    for (let i = Math.ceil(center - spread); i <= center + spread; i++) {
      const radius = Math.abs(center - i) / spread
      const top = base + height * (.97 - (tree.fir ? .71 : .49) * radius ** 1.35)
      skyline.set(i, Math.max(skyline.get(i) ?? -Infinity, top))
    }
  }

  const shapes = Array.from({ length: 4 }, (_, i) => crown(i < 2, i))
  const batches: { bounds: T.Box3, mesh: T.InstancedMesh }[] = []
  const transform = new T.Matrix4()
  for (const grove of groves) {
    const cells = new Map<number, Tree[]>()
    for (const tree of grove) {
      const kind = (tree.fir ? 0 : 2) + ((tree.cell + tree.alternate) % 2)
      const key = kind + 4 * Math.floor(tree.p.x / 64)
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key)!.push(tree)
    }
    for (const [key, trees] of cells) {
      // Every patch shares a complete crown, including the side branches.
      const stand = new ForestCell(shapes[key & 3], material, trees.length)
      const bounds = new T.Box3()
      let tallest = 0
      const lighting = new T.Color()
      for (const [i, { p, height, width, fir, yaw, light, shade }] of trees.entries()) {
        const lean = height * (fir ? .032 : .017)
        transform.makeRotationY(yaw).scale(new T.Vector3(width, height, width))
        transform.elements[4] = lean * Math.sin(yaw * 4)
        transform.elements[6] = lean * Math.cos(yaw * 6)
        transform.setPosition(p.x, p.y - .5, p.z)
        stand.setMatrixAt(i, transform)
        stand.setColorAt(i, lighting.setRGB(light, Math.max(-5, shade), 1))
        bounds.expandByPoint(p)
        tallest = Math.max(tallest, height)
      }
      stand.renderOrder = 2
      stand.computeBoundingBox()
      stand.computeBoundingSphere()
      scene.add(stand)
      batches.push({ bounds: bounds.expandByScalar(tallest + .51), mesh: stand })
    }
  }
  return (eye: T.Vector3) => {
    for (const { bounds, mesh } of batches) mesh.visible = bounds.distanceToPoint(eye) < fogLimit
  }
}
