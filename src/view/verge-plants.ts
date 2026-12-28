import * as T from 'three'
import { needleCoverage, sequence } from './forest-textures'

export const foliageRange = 68
const bladeRange = 23
export const sorrelRange = 22
const frondRange = 47

// Four sprays each of sedge, berry shrub and sword fern. Bake the fine stems and
// leaf veins only once, at a higher resolution than they reach in the ride.
function sprays(random: () => number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 768
  const ctx = canvas.getContext('2d')!
  function stroke(x: number, y: number, u: number, v: number, width: number, tint: string) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.lineWidth = width
    ctx.strokeStyle = tint
    ctx.stroke()
  }
  function grass(cell: number) {
    // Each group grows from a separate crown. The outer, older blades
    // fold over and lie against the litter below the upright seed stalks.
    for (let i = 0; i < 68; i++) {
      const root = [0, -29, 22, -42, 39][Math.floor(i / 14)]
      const x = 128 + root + (random() - .5) * 23
      const run = (random() - .5) * 134 + root * .43
      const arc = Math.min(1, Math.abs(x + run - 128) / 105)
      const y = 23 + arc * 118 + random() * 77
      const bend = 12 + (47 + random() * 58) * arc
      const width = 1.35 + random() * 3.1
      const elbow = x + run * (.23 + .33 * random())
      const tone = ctx.createLinearGradient(0, 255, 0, y - 12)
      tone.addColorStop(0, '#664c3a')
      tone.addColorStop(.5, random() < .45 ? '#cdc399' : '#aabc91')
      tone.addColorStop(1, random() < .55 ? '#c2c2b4' : '#e7d9c0')
      // Both edges taper to the same curled tip.
      ctx.fillStyle = tone
      ctx.beginPath()
      ctx.moveTo(x, 255)
      ctx.quadraticCurveTo(elbow, y - bend, x + run, y)
      ctx.quadraticCurveTo(elbow + width, y - bend, x + width, 255)
      ctx.fill()
    }
    if (cell % 2) return
    for (let i = 0; i < 3; i++) {
      const x = 128 + (random() - .5) * 158, y = 12 + random() * 83
      const root = 128 + (random() - .5) * 52
      stroke(root, 247, x, y, 1.45, '#b9a78f')
      for (let j = 0; j < 6; j++) {
        const u = x + (root - x) * j * .021, v = y + (247 - y) * j * .021
        stroke(u, v, u + (j % 2 ? -1 : 1) * (1 + random() * 4), v - 6, .8 + random(), '#dccdac')
      }
    }
  }
  // Side shoots alternate on red stems. Paint the two halves of each
  // blade separately so a small sliver can catch the light on a folded leaf.
  function berry() {
    const slant = (random() - .5) * 42
    const spine = (t: number) => 128 + slant * t + 9 * Math.sin(t * 6)
    for (let i = 0; i < 10; i++) {
      const t = i / 10, side = i % 2 ? 1 : -1
      let x = spine(t), y = 256 - t * 209
      stroke(x, y, spine(t + .1), y - 21, 8 - 5 * t, '#b5653a')
      if (i < 2) continue
      const reach = (94 - Math.abs(x - 128)) * (.78 + random() * .29) * (1 - .5 * t * t)
      const lift = 28 + random() * 20
      const light = 81 + random() * 57 + 42 * t
      for (let j = 0; j < 7; j++) {
        const u = x + side * reach / 7, v = y - lift * (.06 + .026 * j)
        stroke(x, y, u, v, 4 - .35 * j, '#bb8652')
        const a = side * (.57 + (j % 2 ? 1 : -1) * (.73 + random() * .58) + random() * .33)
        const l = light + j * 7 + random() * 40
        ctx.save()
        ctx.translate(u, v)
        ctx.rotate(a)
        ctx.scale(.44 + random() * .68, .56 + random() * .67)
        for (const sign of [-1, 1]) {
          const c = l * (sign > 0 ? 1 : .68)
          ctx.fillStyle = `rgb(${c},${c * 1.03},${c * .89})`
          ctx.beginPath()
          ctx.moveTo(0, 1)
          ctx.bezierCurveTo(15 * sign, -9, 14 * sign, -25, 0, -33)
          ctx.fill()
        }
        stroke(0, 0, 0, -31, 1.3, '#fff8db99')
        ctx.restore()
        x = u
        y = v
      }
    }
  }
  function fern(cell: number) {
    const count = 17 + cell * 2
    const bias = 4 + random() * 8
    // Each leaflet hooks forward from the midrib. Alternate the two
    // sides, shortening them towards the growing point of the frond.
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const t = (i + (side > 0 ? .45 : 0)) / count
        if (random() < .062 && t < .8) continue
        const y = 207 - 193 * t
        const reach = side * (28 + 87 * Math.sin((.18 + .82 * t) * Math.PI) ** .75)
          * (.8 + random() * .21) * (1 - .79 * t ** 4)
        const rise = (bias + 13 * (1 - t)) * (.61 + .48 * random()) + 4
        const width = (9 - t ** 4 * 5) * (.63 + .31 * random())
        const l = 147 + random() * 80 + 28 * t - side * 9
        const tone = ctx.createLinearGradient(128, y, 128 + reach, y)
        tone.addColorStop(0, `rgb(${l*.68},${l*.76},${l*.7})`)
        tone.addColorStop(.66, `rgb(${l},${l},${l*.9})`)
        tone.addColorStop(1, `rgb(${l*1.19},${l*1.08},${l*.8})`)
        ctx.fillStyle = tone
        ctx.beginPath()
        ctx.moveTo(128, y - width * .38)
        ctx.quadraticCurveTo(128 + reach * .48, y - 1.1 * width, 128 + reach, y - rise)
        ctx.quadraticCurveTo(128 + reach * .54, y + width * .72, 128, y + width * .26)
        ctx.fill()
        stroke(128, y, 128 + reach * .67, y - rise * .49, 1, '#efe9b669')
      }
    }
    stroke(128, 256, 128, 159, 6.8, '#c6b693')
    stroke(128, 160, 128, 8, 4, '#f6f3cd')
  }
  ctx.lineCap = 'round'
  for (let i = 0; i < 12; i++) {
    ctx.save()
    ctx.translate((i % 4) * 256, Math.floor(i / 4) * 256)
    ctx.beginPath()
    ctx.rect(4, 4, 248, 252)
    ctx.clip()
    if (i < 4) grass(i)
    else if (i < 8) berry()
    else fern(i - 8)
    ctx.restore()
  }
  // Solid texels for individual blades, woody stems and folded leaves.
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 4, 4)
  ctx.fillRect(0, 764, 4, 4)
  ctx.fillRect(1020, 764, 4, 4)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return map
}

export function foliageMaterial(random: () => number) {
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide, vertexColors: true, map: sprays(random), alphaTest: .235, alphaToCoverage: true,
  })
  material.onBeforeCompile = shader => {
    // Evaluate thin leaf edges inside a covered sample. The pixel centre
    // often falls outside the triangle on the approach to a plant.
    for (const channel of ['color', 'normal'] as const) {
      const a = `${channel}_pars_vertex` as const, b = `${channel}_pars_fragment` as const
      shader.vertexShader = shader.vertexShader.replace(`#include <${a}>`,
        T.ShaderChunk[a].replace('varying vec', 'centroid varying vec'))
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${b}>`,
        T.ShaderChunk[b].replace('varying vec', 'centroid varying vec'))
    }
    // Fade whole shoots from their planted point before the patch sheds
    // their triangles. Adjacent plants reach a given distance independently.
    shader.vertexShader = 'attribute float fadeEnd;\n' + shader.vertexShader
      .replace('#include <color_vertex>', /* glsl */ `
        #include <color_vertex>
        float range = length((modelViewMatrix * instanceMatrix[3]).xyz);
        vColor.a *= 1. - smoothstep(fadeEnd * .68, fadeEnd, range);
      `)
      .replace('#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        // The upper atlas row and the solid texel belong to grass. Lean
        // the blades as a group, anchored below the surface at each site.
        if (uv.y > 2./3.) {
          vec2 lean = fract(mat2(3.23, 1.47, -1.83, 2.39) * instanceMatrix[3].xz) - .5;
          float growth = fract(dot(lean, vec2(2.91, 4.15)));
          float tip = max(0., transformed.y);
          transformed.xz += lean * (.62 * tip);
          transformed.y += tip * (growth * .49 - .31);
          vColor.rgb *= .78 + growth * .35;
          // Retire the thin blades before the wider sprays. Their solid
          // texel is at u = 0. Measure range in plant heights.
          float span = range / instanceMatrix[1].y;
          vColor.a *= uv.x == 0. ? 1. - smoothstep(12.,40.,span) : 1. - smoothstep(44.,132.,span);
        } else if (uv.x == 0.) {
          vColor.rgb = color * vec3(.24,.089,.048);
        } else if (uv.x == 1.) {
          // A small unfolding leaf retires earlier on the shorter plants.
          float span = range / instanceMatrix[1].y;
          vColor.a *= 1. - smoothstep(18.,48.,span);
        }
      `)
    // Restore the color lost to transparent texels in the mipmaps. Grazing
    // views can filter across atlas cells, so retire those edge-on sprays.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', /* glsl */ `
        vec2 footprint = fwidth(vMapUv) * vec2(4., 3.);
        // Correct the atlas colour before the per-plant fade. Dividing
        // by the fading alpha would brighten tips as they disappear.
        bool grass = vMapUv.y > 2./3.;
        vec4 sampleColor = texture2D(map, vMapUv, grass ? .87 : .34);
        sampleColor.rgb /= max(grass ? .53 : .31, sampleColor.a);
        diffuseColor *= sampleColor;
        diffuseColor.a *= 1. - smoothstep(.23, .68, max(footprint.x, footprint.y));
      `)
      .replace('#include <alphatest_fragment>', needleCoverage)
      .replace('#include <lights_fragment_end>', /* glsl */ `
        #include <lights_fragment_end>
        #if NUM_DIR_LIGHTS == 1
          // Backlit foliage transmits warm light through its thinner edges.
          // Reuse the shadowed sun intensity so the understory stays cool.
          float back = saturate(.35 - dot(directLight.direction, geometryNormal));
          float rim = saturate(-dot(geometryViewDir, directLight.direction));
          reflectedLight.directDiffuse += BRDF_Lambert(diffuseColor.rgb) * directLight.color
            * vec3(1.28,1.03,.57) * back * (.13 + .57 * rim * rim);
          reflectedLight.indirectDiffuse *= vec3(.93,.92,1.);
        #endif
      `)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection;')
  }
  return material
}

export function plant(random: () => number, shrub: boolean | 'fern' | 'sorrel', habit: 'upright' | 'spreading' | 'compact' = 'upright') {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = [], uv: number[] = []
  const fadeEnds: number[] = []
  let fadeEnd = foliageRange - 1
  function point(x: number, y: number, z: number, light: number, u = 0, v = 1,
    nx = x * 1.57, ny = .51 + .42 * y, nz = z * 1.57) {
    positions.push(x, y, z)
    normals.push(nx, ny, nz)
    colors.push(light, light, light)
    uv.push(u, v)
    fadeEnds.push(fadeEnd)
  }
  function quad(k: number, step = 2) {
    indices.push(k, k + 1, k + step, k + 1, k + step + 1, k + step)
  }
  // Keep the broad silhouette at range. Smaller leaves are appended in
  // groups so a distant patch can shed them without another draw call.
  const tips: (() => void)[] = []
  const grow = sequence(1317)
  function leaf(base: T.Vector3, axis: T.Vector3, side: T.Vector3, width: number, light: number) {
    const normal = new T.Vector3().crossVectors(side, axis).normalize()
    if (normal.y < 0) normal.negate()
    const edge = axis.clone().cross(normal).normalize()
    const k = positions.length / 3
    function corner(t: number, across: number, tone: number) {
      const p = base.clone().addScaledVector(axis, t).addScaledVector(edge, width * across)
        .addScaledVector(normal, -.43 * width * Math.abs(across))
      const n = normal.clone().addScaledVector(edge, across * .52).normalize()
      point(p.x, p.y, p.z, light * tone, 1, 0, n.x, n.y, n.z)
    }
    corner(0, 0, .48)
    const round = shrub === true
    corner(round ? .28 : .39, 1, .93)
    corner(1, 0, round ? .97 : 1.14)
    corner(round ? .32 : .52, -.88, .77)
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
    if (round) {
      // Broader shoulders on the oval berry leaves, tapering to a point.
      corner(.69, .82, .84)
      corner(.73, -.79, .76)
      indices.push(k + 1, k + 4, k + 2, k + 2, k + 5, k + 3)
    }
  }
  // Sword ferns. Each frond follows its own arch. The two rows of
  // leaflets fold away from the central rib, catching light separately.
  function frond(i: number) {
    const age = i / 15
    const spreading = habit === 'spreading', compact = habit === 'compact'
    const angle = i * 2.4 + random() * (spreading ? 1.18 : .68)
    const x = Math.sin(angle), z = Math.cos(angle)
    const reach = (.088 + age * .55 + random() * .21) * (compact ? .72 : 1)
      + (spreading ? .28 * (1 - age) : 0)
    const height = (.81 + random() * .48) * (1 - age * age * .49) * (spreading ? .79 : compact ? .69 : 1)
    const width = (.055 + .05 * random()) * (compact ? .76 : spreading ? 1.1 : 1)
    const light = (1.21 + random() * .64) * (1.11 - .56 * age)
    const bend = (random() - .5) * .26
    const roll = (random() - .5) * 1.72
    const drop = spreading ? .33 + .47 * age : compact ? .13 + .36 * age : .08 + .67 * age
    const first = positions.length / 3
    for (let j = 0; j <= 5; j++) {
      const t = j / 5
      const y = height * (t * (2 - t) - drop * t ** 3) - .18 * (1 - t) ** 3
      const radius = .023 + reach * t * (.5 + .5 * t)
      const slope = height * (2 - 2 * t - 3 * drop * t ** 2)
      const tilt = roll * t + .16 * Math.cos(angle + t * 6)
      const k = positions.length / 3
      for (const side of [-1, 0, 1]) {
        const run = bend * t * t + width * side * Math.cos(tilt)
        const fold = width * (.48 * Math.abs(side) + side * Math.sin(tilt))
        const tone = light * (.17 + .91 * t + .19 * Math.sin(t * Math.PI)) * (1 - .12 * side * tilt)
        const n = .36 * side + tilt
        point(x * radius - z * run, y - fold, z * radius + x * run, tone,
          ((i % 4) + .5 + side * .491) / 4, (.008 + t * .984) / 3,
          -.56 * slope * x - n * z, .33 + t * reach, -.56 * slope * z + n * x)
        // Faded bronze on the outer fronds, cool blue-green under the crown.
        const old = T.MathUtils.smoothstep(age, .58, 1) * (.26 + .74 * t)
        colors[colors.length - 3] *= .83 + old * 1.28
        colors[colors.length - 2] *= 1 - old * .31
        colors[colors.length - 1] *= 1.14 - old * .46
      }
      if (j < 5) {
        quad(k, 3)
        quad(k + 1, 3)
      }
    }
    // Grow staggered pinnae out from the actual bent rib. Break the
    // profile of the textured frond with the tips curling up and forward.
    if (i % 2 === 0) tips.push(() => {
      const rib = (j: number) => new T.Vector3().fromArray(positions, (first + 3 * j + 1) * 3)
      for (let j = 0; j < 18; j++) {
        const t = .21 + .74 * (j + grow() * .72) / 18
        const ring = Math.floor(t * 5)
        const a = rib(ring), b = rib(ring + 1)
        const base = a.clone().lerp(b, t * 5 - ring)
        const forward = b.sub(a).normalize()
        const sign = j % 2 ? 1 : -1
        const reach = width * (.93 + .45 * grow()) * (1 - .89 * t ** 4)
        const tilt = roll * t + .16 * Math.cos(angle + t * 6)
        const cross = sign * Math.cos(tilt)
        const axis = new T.Vector3(-z * cross, .46 * grow() - sign * Math.sin(tilt), x * cross)
          .addScaledVector(forward, .32 + .38 * t).multiplyScalar(reach)
        leaf(base, axis, forward, (.013 + .009 * grow()) * (1 - .57 * t ** 4), light * (.69 + .31 * t))
      }
    })
  }
  // A woody stem forks into several smaller leafy shoots. Short lateral
  // sprays interlock in depth instead of sharing one plane across the bush.
  function stem(i: number) {
    const angle = i * 2.4 + random() * .43
    const x = Math.sin(angle), z = Math.cos(angle)
    const reach = .11 + i * .037 + .07 * random()
    const lift = (.58 + .32 * random()) * (1 - reach)
    const bend = (random() - .5) * .14
    const light = 1.13 + random() * .54
    for (let j = 0; j <= 3; j++) {
      const t = j / 3
      const run = reach * t * (1.47 - .47 * t)
      const u = x * run - z * bend * t, v = z * run + x * bend * t
      const y = lift * t - .19 * (1 - t) ** 3
      const r = .018 - t * .013
      const k = positions.length / 3
      for (let a = 0; a < 3; a++) {
        const nx = Math.sin(a * 2 * Math.PI / 3), nz = Math.cos(a * 2 * Math.PI / 3)
        point(u + r * nx, y, v + r * nz, .3 + .39 * t, 0, 0, nx, .11, nz)
      }
      if (j) {
        quad(k - 3, 3)
        quad(k - 2, 3)
        indices.push(k - 1, k - 3, k + 2, k - 3, k, k + 2)
      }
    }
    for (let j = 0; j < 5; j++) {
      const t = [.33, .66, .66, 1, 1][j]
      const run = reach * t * (1.47 - .47 * t)
      const a = angle + (j % 2 ? 1 : -1) * (.35 + random() * 1.7)
      const h = (.2 + random() * .23) * (1 - reach * .34)
      const r = .12 + .095 * random()
      const width = .125 + .094 * random()
      const tilt = (random() - .5) * .21
      const cell = (i + j) % 4
      const k = positions.length / 3
      for (const tip of [0, 1]) {
        for (const side of [-1, 1]) {
          const u = x * run - z * bend * t + r * tip * Math.sin(a) - side * width * Math.cos(a)
          const v = z * run + x * bend * t + r * tip * Math.cos(a) + side * width * Math.sin(a)
          const y = lift * t + h * tip + side * tilt - .19 * (1 - t) ** 3
          point(u, y, v, light * (.31 + .33 * t + .61 * tip),
            (cell + .5 + side * .491) / 4, (1.008 + tip * .984) / 3)
        }
      }
      quad(k)
    }
    // Short, shaded shoots spread through the exposed lower stems.
    const foot = positions.length / 3
    for (const t of [0, 1]) {
      const run = .07 + t * (.17 + .38 * reach)
      for (const side of [-1, 1]) {
        const span = .118 * side
        point(x * run - z * span, t * (.16 + .13 * lift) - .054, z * run + x * span,
          .13 + light * t * .51, (i % 4 + .5 + side * .491) / 4, (1.008 + t * .984) / 3)
      }
    }
    quad(foot)
    // Stagger the leaves along the final segment of the supporting stem.
    tips.push(() => {
      const start = 2 / 3
      const run = reach * start * (1.47 - .47 * start)
      const elbow = new T.Vector3(x * run - z * bend * start, lift * start - .19 / 27, z * run + x * bend * start)
      const tip = new T.Vector3(x * reach - z * bend, lift, z * reach + x * bend)
      for (let j = 0; j < 7; j++) {
        const base = tip.clone().lerp(elbow, (j + grow() * .61) * .13)
        const theta = angle + j * 2.4 + grow() * .52
        const outward = .042 + j * .012 + .035 * grow()
        const axis = new T.Vector3(Math.sin(theta) * outward, .128 - .029 * j + .057 * grow(), Math.cos(theta) * outward)
        const across = new T.Vector3(Math.cos(theta), .73 * grow() - .4, -Math.sin(theta))
        leaf(base, axis, across, .018 + .012 * grow(), light * (.62 + .18 * grow() - .043 * j))
      }
    })
  }
  function grass(i: number) {
    const angle = i * 2.4 + .48 * random()
    const x = Math.sin(angle), z = Math.cos(angle)
    const spread = i ? .19 + .57 * random() : .07
    const height = (i ? .83 + .48 * random() : 1.33) - .65 * spread
    const light = 1.05 + .53 * random()
    const width = .36 + .17 * random(), twist = (random() - .5) * .43
    const k = positions.length / 3
    for (const t of [0, .53, 1]) {
      for (const side of [-1, 1]) {
        const run = .06 * (1 - t) + (spread + side * twist) * t ** 1.56
        const cross = width * side * (.72 + .46 * t)
        const y = height * t - .23 * (1 - t) + t * (1 - t) * spread
        point(x * run - z * cross, y, z * run + x * cross, .12 + (light - .12) * t,
          ((i % 4) + .5 + side * .491) / 4, (2.008 + t * .984) / 3)
      }
    }
    quad(k)
    quad(k + 2)
  }
  // Low clumps of wood sorrel. Three heart-shaped leaflets share a
  // joint. A shallow fold lifts the lobes on either side of the vein.
  function sorrel(i: number) {
    const yaw = 2.4 * i + random() * .57
    const radius = .032 + i * .054
    const x = Math.sin(yaw) * radius, z = Math.cos(yaw) * radius
    const height = .195 + .21 * random() - .27 * radius
    const stem = positions.length / 3
    for (const t of [0, 1]) {
      for (const side of [-1, 1]) {
        point(x * (.38 + .62 * t) + side * .008, -.21 + t * (.21 + height),
          z * (.38 + .62 * t), .16 + .28 * t, 1, 0)
      }
    }
    quad(stem)
    const size = .106 + .066 * random()
    for (let j = 0; j < 3; j++) {
      const angle = yaw + j * Math.PI * 2 / 3 + .18 * random()
      const a = Math.sin(angle), b = Math.cos(angle)
      const rise = random() * 1.1 - .33
      const light = (.45 + .51 * random()) * (.51 + height)
      const k = positions.length / 3
      function blade(t: number, cross: number, shade: number) {
        const lift = rise * t + Math.abs(cross) * .59 - .26 * t * t + cross * .26 * Math.sin(angle)
        const slope = .52 * t - rise, tilt = -1.4 * cross
        point(x + size * (a * t + b * cross), height + size * lift, z + size * (b * t - a * cross),
          shade * light, 1, 0, a * slope + b * tilt, 1, b * slope - a * tilt)
      }
      blade(0, 0, .18)
      blade(.83, 0, .73)
      for (const sign of [-1, 1]) {
        const lobe = positions.length / 3
        blade(.36, sign * .37, .68)
        blade(.65, sign * .51, .88)
        blade(.92, sign * .46, 1.08)
        blade(1, sign * .22, .89)
        indices.push(k, lobe, k + 1)
        for (let n = 0; n < 3; n++) indices.push(k + 1, lobe + n, lobe + n + 1)
      }
    }
  }
  if (shrub === 'sorrel') {
    fadeEnd = sorrelRange
    for (let i = 0; i < 7; i++) sorrel(i)
  } else if (shrub === 'fern') {
    for (let i = 0; i < 16; i += 2) frond(i)
  } else if (shrub) {
    for (let i = 0; i < 11; i++) stem(i)
  } else {
    for (let i = 0; i < 8; i++) grass(i)
  }
  const layers: { end: number, count: number }[] = []
  function layer(end: number) {
    layers.push({ end, count: indices.length })
    fadeEnd = end
  }
  // Interleave old and young fronds in the permanent half of the crown.
  // Fade out the remaining fronds one at a time with increasing distance.
  if (shrub === 'fern') {
    for (let i = 0; i < 8; i++) {
      layer(frondRange - i * 2)
      frond(i * 2 + 1)
    }
  }
  const shadowCount = indices.length
  tips.forEach((tip, i) => {
    layer(31 - i)
    tip()
  })
  // Near the bike, individual bent and twisted blades stand clear of the
  // patch. Draw these last so we can shed them without switching meshes.
  for (let i = 0; !shrub && i < 15; i++) {
    layer(bladeRange - i)
    // The first seven blades use the established sequence. Additional
    // stems must not move the neighbouring fern and brush prototypes.
    const roll = i < 7 ? random : grow
    const a = i * 2.4 + roll()
    const x = Math.sin(a), z = Math.cos(a)
    const radius = .16 + .50 * roll(), peak = (1.16 - radius) * (.55 + .49 * roll())
    const droop = .34 * radius * radius, curl = .12 * Math.sin(3 * a)
    const k = positions.length / 3
    for (const t of [0, .5, .8]) {
      const span = .014 * (1 - t * t)
      const r = .062 + radius * t * t
      const y = peak * t * (2 - t) - droop * t ** 3 - .19 * (1 - t) ** 3
      for (const side of [-1, 1]) {
        const bend = span * side + curl * t * t
        point(x * r - z * bend, y, z * r + x * bend, .047 + .96 * t)
      }
    }
    point(x * (radius + .062) - z * curl, peak - droop, z * (radius + .062) + x * curl, 1.19)
    indices.push(k, k+1, k+2, k+1, k+3, k+2, k+2, k+3, k+4, k+3, k+5, k+4, k+4, k+5, k+6)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('fadeEnd', new T.Float32BufferAttribute(fadeEnds, 1))
  geometry.setIndex(indices)
  function drawCount(distance: number) {
    for (const layer of layers) if (distance >= layer.end) return layer.count
    return geometry.index!.count
  }
  return { geometry, drawCount, shadowCount }
}
