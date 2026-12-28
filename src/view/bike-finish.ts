// Original Flow/Grit finishes. All the paint, ink and trail dust live in the
// parts' own UVs, including the independent front and rear wheel assemblies.
import * as T from 'three'

const width = 1024, height = 512, gutter = 20
// Padded islands keep neighbouring finishes out of the mip levels seen in chase.
const tiles = {
  casing: [0, 0, 1024, 256],
  downTube: [0, 256, 384, 128], stay: [384, 256, 384, 128],
  slider: [768, 256, 128, 128], axle: [896, 256, 128, 128],
  paint: [0, 384, 160, 128], composite: [160, 384, 96, 128],
  lower: [256, 384, 128, 128], rim: [384, 384, 128, 128],
  tread: [512, 384, 128, 128], shoulder: [640, 384, 128, 128],
  wall: [768, 384, 128, 64], rotor: [768, 448, 128, 64],
  plain: [896, 384, 64, 32], alloy: [960, 384, 64, 32],
  spring: [896, 416, 64, 32], chrome: [960, 416, 64, 32],
  saddle: [896, 448, 128, 64],
} as const
export type Finish = keyof typeof tiles

// Rubbed shoulders. Sample the same worn patches on the casing and the lugs.
function scoured(a: number, x: number) {
  const wear = Math.sin(5 * a + 78 * x) + .51 * Math.cos(12 * a - 124 * x) + .36 * Math.sin(19 * a + 218 * x)
  return T.MathUtils.smoothstep(Math.abs(x), .012, .025) * T.MathUtils.smoothstep(wear, -.22, 1.3)
}

// Sample the rubber at the actual point on the wheel. Broad dusty patches
// cross several blocks, with finer changes across the face of a single lug.
export function treadDust({ x, y, z }: T.Vector3) {
  const a = Math.atan2(z, y)
  // The loaded centre stays lighter. Keep the angular variation broad
  // enough to avoid an alternating bright/dark flash on a fast wheel.
  const edge = T.MathUtils.smoothstep(Math.abs(x), .01, .034)
  return Math.min(1, .97 - .27 * edge - .29 * scoured(a, x) + .09 * Math.sin(5 * a + 93 * x)
    + .06 * Math.cos(13 * a - 76 * x) + .025 * Math.sin(47 * a + 177 * x))
}

export function bikeUV(out: number[], finish: Finish, u: number, v: number) {
  const [x, y, w, h] = tiles[finish]
  // Subpixel spokes and pivots need only the centre of their swatch.
  if (finish === 'plain' || finish === 'alloy' || finish === 'spring' || finish === 'chrome') {
    out.push((x + w / 2) / width, (y + h / 2) / height)
    return
  }
  const pad = finish === 'casing' ? 0 : gutter
  out.push((x + pad + (w - pad * 2) * u) / width, (y + gutter + (h - gutter * 2) * v) / height)
}

// Hand-cut, forward-raked FLOW/GRIT wordmark. Read from the outside of each
// sidewall. A small slash in the frame colour separates the two halves.
function ink(u: number, v: number) {
  if (v < 0 || v > 1 || u < 0 || u > 1) return 0
  const offset = u * 8.68 - v * .29
  const column = offset >= 7.43 ? offset + .57 : offset // tighten I–T spacing
  const x = column % 1
  if (x < 0 || x > .88) return 0
  const stem = x < .28, cap = v > .78, bar = v > .4 && v < .6
  const round = Math.hypot(Math.max(0, Math.abs(x - .44) - .24), Math.max(0, Math.abs(v - .5) - .3)) < .2
  switch (Math.floor(column)) {
    case 0: return +(stem || cap || (bar && x < .73))
    case 1: return +(stem || v < .22)
    case 2: return +(round && (stem || x > .60 || v < .22 || cap))
    case 3: return +(x < .22 || x > .66 || v < .21 || (Math.abs(x - .44) < .1 && v < .63))
    case 4: return Math.abs(x - .29 - v * .3) < .16 ? -1 : 0
    case 5: return +(round && (stem || v < .22 || cap || (v < .55 && (x > .6 || (x > .4 && v > .36)))))
    case 6: return +(stem || cap || bar || (x > .6 && v > .5) || (v < .42 && Math.abs(x + .68 * v - .72) < .16))
    case 7: return +(x < .31)
    case 8: return +(cap || (x > .3 && x < .58))
    default: return 0
  }
}

// Fractional coverage for thin lettering, with the slash encoded as negative.
function print(u: number, v: number, w: number, h: number) {
  if (u < 0 || u > 1 || v < 0 || v > 1) return 0
  const dx = .25 / w, dy = .25 / h
  return .25 * (ink(u - dx, v - dy) + ink(u + dx, v - dy) + ink(u - dx, v + dy) + ink(u + dx, v + dy))
}

function texture(pixels: Uint8ClampedArray, w: number, h: number) {
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), w, h)
  map.wrapS = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function finishes() {
  const albedo = new Uint8ClampedArray(width * height * 4)
  // Three's roughness and metalness channels share a lower-resolution map.
  const surface = new Uint8ClampedArray((width / 4) * (height / 4) * 4)
  let seed = 7009
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const clamp = (n: number) => T.MathUtils.clamp(n, 0, 1)
  function fill(tile: Finish, sample: (u: number, v: number, grit: number) => void) {
    const [x, y, w, h] = tiles[tile]
    const pad = tile === 'casing' ? 0 : gutter
    const vertical = h < 2 * gutter ? 0 : gutter
    for (let j = 0; j < h; j++) {
      const v = clamp((j + .5 - vertical) / (h - vertical * 2))
      for (let i = 0; i < w; i++) {
        const u = clamp((i + .5 - pad) / (w - 2 * pad))
        pixel = ((y + j) * width + x + i) * 4
        sample(u, v, random() - .5)
      }
    }
  }
  let pixel = 0
  function dye(r: number, g: number, b: number, rough: number, metal = 0) {
    albedo[pixel] = r
    albedo[pixel + 1] = g
    albedo[pixel + 2] = b
    albedo[pixel + 3] = 255
    const x = (pixel / 4) % width, y = Math.floor(pixel / (4 * width))
    if (x % 4 !== 2 || y % 4 !== 2) return
    const p = (y >> 2) * width + (x >> 2) * 4
    surface[p + 1] = 255 * rough
    surface[p + 2] = 255 * metal
    surface[p + 3] = 255
  }

  fill('casing', (u, v, grain) => {
    const t = Math.min(v, 1 - v)
    const sector = (3 * u) % 1
    // Place the ink between the raised bead, mould marks and shoulder blocks.
    const label = (sector - .45) / .245
    const logo = print(v < .5 ? 1 - label : label, (.248 - t) / .057, 84, 12)
    if (logo < 0) return dye(34 - 197 * logo, 32 - 92 * logo, 30 - 16 * logo, .82)
    if (logo > 0) {
      const worn = logo * (1 + grain * .23)
      return dye(36 + 153 * worn, 35 + 145 * worn, 33 + 128 * worn, .82)
    }
    // Powder clings beside the shoulder. Leave the troughs and bead dark.
    const dust = clamp(1 - Math.abs(t - .128) * 9)
    const a = 2 * Math.PI * u
    const scuff = Math.sin(a * 7 + 5 * t) * 6 + Math.sin(a * 32 + 9 * t) * 4
    const ribs = Math.sin(a * 256 + 82 * t)
    const seat = Math.cos(64 * a - 2.38)
    // Raised roots below the 64 pairs of blocks catch dust between contacts.
    // The contact strip carries a layer of buff granite flour. Let the
    // rubber show through in the grooves and on the flexing sidewall.
    const centre = 1 - T.MathUtils.smoothstep(t, .056, .153)
    const root = centre * (1 - .26 * Math.cos(a * 64)) * (48 + .81 * scuff + 28 * grain)
    const wall = T.MathUtils.smoothstep(t, .14, .21) * (1 - T.MathUtils.smoothstep(t, .275, .33))
    const rub = 32 + grain * 12 + wall * (29 + 6 * ribs + .53 * scuff)
    // The torus seam is at -Z, a quarter turn from +Y.
    const rubbed = scoured(a - Math.PI / 2, .0315 * Math.sin(2 * Math.PI * v))
    const powder = dust * (1 - .78 * rubbed)
    const silt = powder * (42 + scuff + grain * 24 - 9 * seat) + root * (1 - .4 * rubbed)
    dye(rub + silt, rub + .84 * silt, rub + 3 + .65 * silt, .66 + .2 * powder - .13 * wall)
  })

  for (const tile of ['tread', 'shoulder'] as const) {
    fill(tile, (u, v, grain) => {
      // A worn lip, recessed sipe and dry mineral fines on the contact face.
      const corner = 1 - Math.abs(u - .5) - Math.abs(v - .5)
      const edge = Math.min(u, v, 1 - u, 1 - v, corner - .13)
      const cut = tile === 'tread' ? Math.abs(v - .55 + .18 * Math.abs(u - .5)) :
        Math.abs(u - .37 - .15 * v)
      const groove = clamp(1.7 - cut * 24) * clamp((edge - .04) * 14)
      const lip = clamp(1 - Math.abs(edge - .065) * 8)
      const dust = Math.cos(13 * u + Math.sin(6 * v)) * 10 + 54 * grain
      const powder = 28 + clamp(.75 + edge * 9) * (91 + 23 * v + 20 * lip + dust - 73 * groove)
      dye(powder, 5 + powder * .85, 11 + powder * .69, .73 + .16 * lip - .12 * groove)
    })
  }
  fill('wall', (u, v, grain) => {
    const fade = v * v * (64 + 30 * grain) + 12 * Math.abs(u - .5)
    dye(39 + fade, 36 + fade * .85, 34 + fade * .69, .74 + .15 * v)
  })
  fill('rotor', (u, v, grain) => {
    // Concentric scoring in the polished pad tracks, dull edges on the disc.
    const track = clamp(5 * Math.min(v, 1 - v))
    const score = Math.sin(88 * v + .3 * Math.sin(2 * Math.PI * u))
    const n = 136 + track * (78 + 14 * score) + 12 * grain
    dye(n, n + 2, n + 3, .49 - track * (.13 + .05 * score), .60)
  })

  for (const tile of ['paint', 'downTube', 'stay', 'lower'] as const) {
    fill(tile, (u, v, grain) => {
      const stay = tile === 'stay'
      const along = tile === 'lower' ? v : u
      const across = tile === 'lower' ? u : v
      const edge = Math.min(across, 1 - across)
      const end = Math.min(along, 1 - along)
      const logo = tile === 'downTube' ? print((u - .32) / .36, (v - .25) / .5, 124, 44) : 0
      // Protective film on the impact end of the stays, with cut-back ink stripes.
      const band = along - .045 * across
      const tape = stay && (band > .81 || (band > .74 && band < .77))
      const line = stay && band > .782 && band < .798
      const streak = .13 * Math.sin(27 * along + 6 * across) + .08 * Math.sin(63 * along + 13 * across)
      const dirt = clamp(clamp(1 - edge * 9) * (.37 + streak) + .25 * clamp(1 - end * 5) + grain * .46)
      const chip = end > .12 && dirt > .4 && random() < .038
      if (chip) return dye(165, 151, 132, .52, .42)
      if (tape) return dye(26 + 48 * dirt, 31 + 32 * dirt, 37 + 22 * dirt, .42, .18)
      if (line) return dye(243, 225, 196, .34)
      if (logo < 0) return dye(243, 70 - 155 * logo, 18 - 178 * logo, .34)
      if (logo > 0) return dye(244 - 218 * logo, 71 - 40 * logo, 18 + 19 * logo, .3, .17)
      const shade = 1 - .26 * clamp(1 - end * 14) - .05 * clamp(1 - edge * 8)
      // The tread passes the stays about a fifth of the way from their
      // pivots. Dry deposits dull the clear finish beside the wheel.
      // Fine grit builds up at the tube junctions and inside the fork.
      const pocket = tile === 'downTube' ? .13 * clamp(1 - 3.5 * end)
        : tile === 'lower' ? clamp(1 - 1.9 * along) : 0
      const deposit = stay ? Math.exp(-(((along - .2) / .21) ** 2))
        * clamp(.33 + .38 * across + streak + grain * .71)
        : pocket * clamp(.48 + .38 * across + 2 * streak + grain * .96)
      // Dust sits in the lee of the pivot. Exposed orange shoulders
      // catch a warmer highlight above the dark chain protection.
      const shoulder = stay ? clamp(1 - Math.abs(across - .24) * 4) * (1 - deposit) : 0
      dye((247 - 48 * dirt - 101 * deposit) * shade, (60 + 49 * dirt + across * 25 + 48 * deposit + 43 * shoulder) * shade,
        (18 + 64 * dirt + 66 * deposit + 13 * shoulder) * shade, .22 + .45 * dirt + .42 * deposit, .16 - .1 * dirt)
    })
  }
  fill('slider', (u, v, grain) => {
    // Glossy anodizing, longitudinal burnishing and darker oil at the seals.
    const collar = Math.min(Math.abs(v - .535), Math.abs(v - .96), Math.abs(v - .058))
    const shade = 1 - .66 * clamp(1 - collar * 14) + grain * .04
    const wear = Math.max(0, Math.cos(4 * Math.PI * (u - .105))) ** 12
    const polished = .18 + .035 * Math.sin(384 * u) + .025 * grain - .08 * wear
    dye(255 * shade, (177 + 63 * wear) * shade, (69 + 82 * wear) * shade, polished, .84)
  })
  fill('axle', (u, v, grain) => {
    const x = Math.abs(u - .5), y = Math.abs(v - .5)
    const r = Math.hypot(x, y)
    if (Math.max(x, x * .5 + y * .866) < .2) return dye(40, 43, 47, .55, .24)
    const n = 224 + 7 * Math.sin(r * 180) + grain * 21 + (r > .42 ? 28 : 0)
    dye(n, n, n, .23 + .1 * grain, .62)
  })
  fill('alloy', () => dye(250, 250, 250, .27, .65))
  fill('plain', () => dye(255, 255, 255, .43, .2))
  fill('spring', () => dye(248, 119, 27, .2, .26))
  fill('chrome', () => dye(240, 243, 244, .15, .78))
  fill('saddle', (u, v, grain) => {
    const rim = clamp(1 - Math.abs(v - .39) * 7) * T.MathUtils.smoothstep(u, .27, .74)
    const hide = 22 + 16 * grain + rim * (21 + 4 * Math.sin(u * 52))
    dye(hide, hide + 4, hide + 8, .63 - .24 * rim + .08 * grain)
  })
  fill('composite', (u, v, grain) => {
    const edge = clamp(1 - 8 * Math.min(v, 1 - v))
    const scuff = edge * (32 + 15 * Math.cos(27 * u) + 35 * grain)
    const weave = (Math.floor(u * 21 + 24 * v) + Math.floor(21 * u - 24 * v)) & 1
    const n = 26 + 5 * weave + grain * 12
    dye(n + scuff, n + 6 + scuff * .8, n + 11 + scuff * .59, .41 + edge * .14, .16)
  })
  fill('rim', (u, v, grain) => {
    // A narrow polished shoulder separates the rim from dusty rubber.
    const lip = clamp(1 - Math.abs(Math.min(v, 1 - v) - .29) * 10)
    const scuff = lip * (104 + 23 * Math.sin(37 * u) + 38 * grain)
    dye(38 + scuff, 42 + scuff, 46 + scuff, .35 - .12 * lip, .42)
  })
  const map = texture(albedo, width, height)
  map.colorSpace = T.SRGBColorSpace
  const properties = texture(surface, width / 4, height / 4)
  return { map, roughnessMap: properties, metalnessMap: properties, metalness: 1, vertexColors: true }
}

const maps = finishes()
export const machined = new T.MeshStandardMaterial(maps)
export const enamel = new T.MeshPhysicalMaterial({ ...maps, clearcoat: .38, clearcoatRoughness: .24 })

// The sidewall wraps once along U. A tread face spans about 22 mm along V.
// Broaden the existing anisotropic texture lookup in that direction only.
export function rollingRubber(sweep: T.IUniform<number>, patch: T.Vector4) {
  const material = new T.MeshStandardMaterial({ map: maps.map, vertexColors: true, roughnessMap: maps.roughnessMap })
  material.onBeforeCompile = shader => {
    shader.uniforms.patchPlane = { value: patch }
    shader.uniforms.sweep = sweep
    shader.vertexShader = 'uniform float sweep; uniform vec4 patchPlane;\n' + shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      // Average the exposed face towards the casing normal as the wheel
      // turns. The actual profile and the contact silhouette stay sharp.
      if (uv.y > .75 && uv.x > .5 && uv.x < .875) {
        vec3 centre = vec3(0., .328 * normalize(position.yz));
        vec3 casing = normalize(position - centre);
        objectNormal = mix(objectNormal, casing, .39 * smoothstep(0., .044, sweep));
      }
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float pressure = length(patchPlane.xyz);
      if (pressure > .001) {
        vec3 plane = patchPlane.xyz / pressure;
        float height = patchPlane.w + dot(position, plane);
        float radius = length(position.yz);
        float load = pressure * (1. - smoothstep(.013, .047, height));
        float tread = smoothstep(.340, .360, radius);
        // Spread the contact area progressively, preserving the groove
        // depth between blocks. The bead and aluminium rim stay rigid.
        transformed -= plane * load * tread * clamp(height - .001, -.009, .011);
        float wall = smoothstep(.302, .322, radius) * (1. - smoothstep(.334, .356, radius));
        transformed.x += position.x * .203 * wall * load;
      }
    `)
    shader.fragmentShader = 'uniform float sweep;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
      vec2 spread = vec2(0.);
      bool lug = vMapUv.y > .75 && vMapUv.x > .5 && vMapUv.x < .875;
      if (vMapUv.y < .5) spread.x = sweep / 6.2831853;
      if (lug && vMapUv.x < .75) spread.y = min(.056, sweep * .36 / .022 * (88. / 512.));
      vec2 stretch = sqrt(1. + spread * spread / max(dx * dx + dy * dy, vec2(1.e-10)));
      diffuseColor *= textureGrad(map, vMapUv, dx * stretch, dy * stretch);
      if (lug) {
        float roll = smoothstep(0., .044, sweep);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.139, .106, .082), .24 * roll);
      }
    `)
  }
  return material
}

// Filter along the projected motion of each wire, preserving its integrated
// coverage. Both wide-angle views share the same eye and angular sweep.
export function spokeFinish() {
  const material = new T.ShaderMaterial({
    transparent: true, side: T.DoubleSide, depthWrite: false,
    uniforms: { sweep: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 spokeAxis;
      uniform float sweep;
      varying vec3 wire;
      void main() {
        vec3 p = (modelViewMatrix * vec4(position, 1.)).xyz;
        vec3 along = mat3(modelViewMatrix) * spokeAxis;
        vec3 across = cross(along, p);
        across /= max(length(across), .0001);
        // Only motion perpendicular to the projected wire spreads its silhouette.
        vec3 velocity = mat3(modelViewMatrix) * vec3(0., -position.z, position.y);
        float travel = dot(velocity, across) * sweep;
        float diameter = uv.y;
        float width = length(vec3(diameter, .0016 * length(p), .66 * travel));
        gl_Position = projectionMatrix * vec4(p + across * (width * uv.x), 1.);
        wire = vec3(uv.x, diameter / width, smoothstep(.0025, .0042, diameter));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 wire;
      void main() {
        vec3 metal = mix(vec3(.017, .021, .025), vec3(.114, .126, .132), wire.z);
        float opacity = wire.y * (1. - smoothstep(.08, .92, abs(wire.x)));
        gl_FragColor = vec4(metal, opacity);
        #include <colorspace_fragment>
      }
    `,
  })
  material.forceSinglePass = true
  return material
}
