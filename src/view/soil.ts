import * as T from 'three'
import { bermSoil, lanes, relief, ribbon, roots, SHOULDER, station, stations, STEP, type Station } from '../tracks/track'
import { sequence } from './forest-textures'
import { hillside, slopeBands, valleyHaze, woodland } from './hillside'
import { finish, groundShadows, varying, surfaces } from './soil/material'

// The course and roadside boulders share one copy of the granite scan.
// See soil/CREDITS.md for the original photos, authors and CC0 links.
const sand = new T.Texture(), sandNormal = new T.Texture()
const gravel = new T.Texture(), gravelNormal = new T.Texture()
const stone = new T.Texture(), stoneNormal = new T.Texture()
const needles = new T.Texture()
const bark = new T.Texture(), barkNormal = new T.Texture()

async function loadMap(texture: T.Texture, file: string, tint?: [number, number, number]) {
  try {
    const image = new Image()
    image.src = new URL(`./soil/${file}.webp`, import.meta.url).href
    await image.decode()
    texture.image = image
  } catch (error) {
    // Keep all shader samplers valid. Use the material's base colour for
    // diffuse maps and a flat tangent-space normal for relief.
    console.warn(`Could not load soil/${file}.webp. Using a solid texel.`, error)
    const rgb = tint ?? [128, 128, 255]
    texture.image = new ImageData(new Uint8ClampedArray([...rgb, 255]), 1, 1)
  }
  if (tint) texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  texture.needsUpdate = true
}

export async function loadSoil() {
  await Promise.all([
    loadMap(sand, 'gravelly_sand_diff', [143, 109, 80]), loadMap(sandNormal, 'gravelly_sand_nor_gl'),
    loadMap(gravel, 'forest_ground_04_diff', [107, 91, 74]), loadMap(gravelNormal, 'forest_ground_04_nor_gl'),
    loadMap(stone, 'rock_01_diff', [118, 106, 95]), loadMap(stoneNormal, 'rock_01_nor_gl'),
    loadMap(needles, 'forrest_ground_03_diff', [156, 130, 105]),
    loadMap(bark, 'metasequoia_bark_diff', [101, 76, 57]), loadMap(barkNormal, 'metasequoia_bark_nor_gl'),
  ])
}

export function barkMaps() {
  return { map: bark, normalMap: barkNormal }
}

export function graniteMaps() {
  return { map: stone, normalMap: stoneNormal }
}

function repeatingField(data: Uint8ClampedArray, n: number) {
  const texture = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

// A seamless field breaks up the edges of material patches. Two slow
// channels warp the UVs, the other two carry mottling and fine noise.
function weathering() {
  const n = 256
  const field = new Float32Array(n * n * 4)
  const random = sequence(829)
  for (let size = 4; size <= n; size *= 2) {
    const grid = Float32Array.from({ length: size * size }, () => random() - .5)
    const sample = (x: number, y: number) => grid[(y % size) * size + x % size]
    const weight = .6 * (4 / size) ** .4
    for (let y = 0; y < n; y++) {
      const j = Math.floor(y * size / n)
      const v = T.MathUtils.smoothstep(y * size / n - j, 0, 1)
      for (let x = 0; x < n; x++) {
        const i = Math.floor(x * size / n)
        const u = T.MathUtils.smoothstep(x * size / n - i, 0, 1)
        const a = T.MathUtils.lerp(sample(i, j), sample(i + 1, j), u)
        const b = T.MathUtils.lerp(sample(i, j + 1), sample(i + 1, j + 1), u)
        const value = T.MathUtils.lerp(a, b, v)
        const k = 4 * (y * n + x)
        if (size === 4) field[k] = value
        if (size === 8) field[k + 1] = value
        field[k + 2] += value * weight
        if (size >= 32) field[k + 3] += value * weight * 2.6
      }
    }
  }
  const data = Uint8ClampedArray.from(field, v => 127.5 + 255 * v)
  return repeatingField(data, n)
}

// The smallest fragments in displaced gravel are too small to draw
// individually. Bake their facets and the dark contact at their feet
// together, so the two fade into the soil at the same mip level.
function fragments() {
  const n = 512
  const data = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = 128
    data[i + 2] = 255
  }
  // Red and green encode the slope. Blue carries the light left
  // after contact darkening, alpha the fraction covered by stone.
  const random = sequence(15236)
  for (let i = 0; i < 1730; i++) {
    const cx = n * random(), cy = n * random()
    const radius = 1.7 + 4.6 * random() ** 3
    const ratio = 1 + .69 * random()
    const angle = 2 * Math.PI * random()
    const a = Math.cos(angle), b = Math.sin(angle)
    const bevel = .14 + .47 * random()
    const top = .46 + .54 * random()
    const cap = random() - .5
    const box = Math.ceil(radius * 1.6)
    const ix = Math.floor(cx), iy = Math.floor(cy)
    for (let j = -box; j <= box; j++) {
      for (let k = -box; k <= box; k++) {
        const dx = ix + k + .5 - cx
        const dy = iy + j + .5 - cy
        const u = (a * dx + b * dy) / radius
        const v = (a * dy - b * dx) / radius * ratio
        // Intersect oblique faces to give each broken chip its own outline.
        const edge = Math.max(Math.abs(u), Math.abs(v + .13 * u),
          Math.abs(u * .82 + v * .73) - .07, Math.abs(.56 * u - .67 * v) + cap * .32)
        if (edge >= 1.31) continue
        const x = (ix + k + n) % n, y = (iy + j + n) % n
        const t = 4 * (x + n * y)
        if (edge > 1) {
          data[t + 2] = Math.min(data[t + 2], 255 * (.32 + 2.2 * (edge - 1)))
          continue
        }
        const slope = .1 + .89 * T.MathUtils.smoothstep(edge, 1 - bevel, 1)
        data[t] = 128 + 89 * ((a * u - b * v) * slope + cap * .45)
        data[t + 1] = 128 + 89 * ((a * v + b * u) * slope - cap * .55)
        data[t + 2] = 255 * (top - slope * .26)
        data[t + 3] = 255
      }
    }
  }
  return repeatingField(data, n)
}

// The directional shadow map misses most of the small stones. Bake ambient
// contact at their bases in a single strip with one sample per 5–7 cm where supported.
export function vergeShadows(maxSize = 4096) {
  const height = Math.min(8192, maxSize)
  const width = Math.round(288 * height / 4096), span = 28
  const start = stations[0].s, length = stations.at(-1)!.s - start
  const sx = width / span, sy = height / length
  const pixels = new Uint8Array(width * height).fill(255)
  const texture = new T.DataTexture(pixels, width, height, T.RedFormat)
  texture.repeat.set(1 / span, 1 / length)
  texture.offset.set(.5, -start / length)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  function heightAt(row: Station, u: number) {
    return Math.abs(u) <= SHOULDER ? row.point(u).y : hillside(row, Math.sign(u), Math.abs(u) - SHOULDER).y
  }
  function stamp(x: number, s: number, radius: number, opacity = 1) {
    const cx = width * .5 + x * sx, cy = (s - start) * sy
    // UV metres stretch on the high side of a berm. Include the local
    // rise so a stone leaves a small contact patch instead of a streak.
    const dx = (heightAt(station(s), x + .12) - heightAt(station(s), x - .12)) / .24
    const ds = (heightAt(station(s + STEP), x) - heightAt(station(s - STEP), x)) / (STEP * 2)
    for (let j = Math.max(0, Math.floor(cy - radius * sy)); j < Math.min(height, cy + radius * sy); j++) {
      for (let i = Math.max(1, Math.floor(cx - radius * sx)); i < Math.min(width - 1, cx + radius * sx); i++) {
        const u = (i + .5 - cx) / sx, v = (j + .5 - cy) / sy
        const d = Math.hypot(u, v, u * dx + v * ds)
        const k = j * width + i
        pixels[k] = Math.min(pixels[k], 255 - opacity * 197 * (1 - T.MathUtils.smoothstep(d / radius, .24, 1)))
      }
    }
  }
  function chip(x: number, s: number, size: number) {
    // Small fragments can sit between all four sample centres.
    // Cover at least a texel in radius even on the smaller strip.
    const radius = size * 1.53
    const extent = Math.max(1 / sy, radius)
    stamp(x, s, extent, (radius / extent) ** 2)
  }
  return { texture, stamp, chip }
}

// A convex lip sees open sky. A seam where two slabs meet holds dirt.
// Compare the stone relief at each vertex to its neighbours on the ~8 cm
// garden grid, so the overall slope of the trail cannot darken a crest.
function graniteEdges(trail: number[], ground: number[], faces: Uint32Array) {
  const sum = new Float32Array(trail.length / 4)
  const count = new Uint8Array(sum.length)
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2]
    const x = trail[4 * a + 2], y = trail[4 * b + 2], z = trail[4 * c + 2]
    if (x + y + z === 0) continue
    sum[a] += 2 * x - y - z
    sum[b] += 2 * y - z - x
    sum[c] += 2 * z - x - y
    count[a] += 2
    count[b] += 2
    count[c] += 2
  }
  for (let i = 0; i < sum.length; i++) {
    // The garden and root sections are separate. Reuse the grain channel
    // in the gardens instead of adding an interpolator to the whole hill.
    if (trail[4 * i + 2] > 0 && count[i]) ground[3 * i + 2] = sum[i] / count[i]
  }
}

// Adjacent stations are farther apart outside a turn. Change the
// transverse texture spacing to follow that longer arc. Average
// curvature over three metres so the scale stays smooth at a switch.
function bankDistance(s: number, offset: number, rise: number) {
  const curve = (station(s + 1.5).yaw - station(s - 1.5).yaw) / 3
  return Math.sign(offset) * Math.hypot(offset, rise) * (1 + .35 * curve * offset)
}

export function trailSoil(aoMap: T.DataTexture) {
  const { points, indices, detail } = ribbon()
  const geometry = new T.BufferGeometry()
  const uv: number[] = [], trail: number[] = [], ground: number[] = []
  // Find each root's crest a metre from centre using the shared relief.
  // Its direction aligns the bark without tracing coarse triangle edges.
  const crowns = roots.map(at => {
    let slope = 0, peak = 0
    for (let i = -100; i <= 100; i++) {
      const { root } = relief(at + i / 100, 1)
      if (root > peak) {
        peak = root
        slope = i / 100
      }
    }
    return { at, slope }
  })
  for (const row of stations) {
    for (const lane of lanes) {
      const i = uv.length / 2 * 3
      const x = points[i] - row.center.x, z = points[i + 2] - row.center.z
      const offset = x * row.right.x + z * row.right.z
      const { stone, root } = relief(row.s, offset)
      uv.push(offset, row.s)
      trail.push(lane, row.right.y, stone, root)
      const crown = crowns.find(c => Math.abs(row.s - c.at - offset * c.slope) < 1.6)
      const axis = crown ? row.s - crown.at - offset * crown.slope : 0
      const rise = points[i + 1] - row.center.y - stone - root
      ground.push(bermSoil(points[i], points[i + 2]), bankDistance(row.s, offset, rise), axis)
    }
  }

  for (const { lane, bank, offset, s, stone } of detail) {
    const i = uv.length / 2 * 3
    uv.push(offset, s)
    trail.push(lane, bank, stone, 0)
    const a = station(Math.floor(s / STEP) * STEP)
    const center = T.MathUtils.lerp(a.center.y, station(a.s + STEP).center.y, (s - a.s) / STEP)
    const rise = points[i + 1] - center - stone
    ground.push(bermSoil(points[i], points[i + 2]), bankDistance(s, offset, rise), 0)
  }

  graniteEdges(trail, ground, indices)

  // Extend past the collision ribbon, sharing its outside vertices to keep
  // the lighting continuous where the verge meets the forest floor.
  const vertices = Array.from(points)
  const faces = Array.from(indices)
  for (const side of [-1, 1]) {
    let previous: number[] = []
    for (const [i, row] of stations.entries()) {
      const strip = [i * lanes.length + (side > 0 ? lanes.length - 1 : 0)]
      for (const d of slopeBands) {
        strip.push(vertices.length / 3)
        const p = hillside(row, side, d)
        vertices.push(...p.toArray())
        uv.push(side * (SHOULDER + d), row.s)
        // Preserve the side through interpolation so neither verge crosses
        // the centre-line material between the ribbon and the hillside.
        trail.push(side * 2, 0, 0, 0)
        // Beyond the collision surface the grip channel is free for canopy density.
        ground.push(d < 7 ? 0 : woodland(p), ground[strip[0] * 3 + 1] + side * d, 0)
      }
      for (let j = 1; i > 0 && j < strip.length; j++) {
        const a = previous[j - 1], b = previous[j], c = strip[j], d = strip[j - 1]
        if (side > 0) faces.push(a, b, c, c, d, a)
        else faces.push(a, d, c, c, b, a)
      }
      previous = strip
    }
  }
  geometry.setIndex(faces)
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('trail', new T.Float32BufferAttribute(trail, 4))
  geometry.setAttribute('ground', new T.Float32BufferAttribute(ground, 3))
  const material = new T.MeshStandardMaterial({
    map: sand, normalMap: sandNormal, aoMap, roughness: .96, side: T.DoubleSide,
  })
  const maps = {
    gravelMap: gravel, gravelNormal, pineMap: needles, graniteMap: stone,
    graniteNormal: stoneNormal, weatherMap: weathering(), fragmentMap: fragments(),
  }
  material.onBeforeCompile = shader => {
    for (const [name, value] of Object.entries(maps)) shader.uniforms[name] = { value }
    shader.vertexShader = 'attribute vec4 trail; attribute vec3 ground;\n' + varying + shader.vertexShader.replace(
      '#include <uv_vertex>', `#include <uv_vertex>
        vTrail = trail;
        vGround = vec4(ground, position.y);
        vCut = vec4(position.xz, abs(normal.y), abs(normal.x) - abs(normal.z));`)
    shader.fragmentShader = varying + surfaces + shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + groundShadows)
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin
        .replace(/\bgetShadow(?=\s*\(\s*directionalShadowMap\b)/g, 'groundShadow'))
      .replace('#include <map_fragment>', finish)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = surfaceRoughness;')
      .replace('#include <aomap_fragment>', `
        #include <aomap_fragment>
        // Upturned grains catch cool skylight. The sides of the bank
        // receive warmer light reflected by the trail below.
        float openness = smoothstep(.16, .96, dot(geometryNormal, viewMatrix[1].xyz));
        vec3 fill = mix(vec3(1.16, 1.073, 1.012), vec3(.961, 1.028, 1.11), openness);
        fill += vec3(.109, .085, .064) * hardpack;
        reflectedLight.indirectDiffuse *= mix(vec3(1.), fill, canopyShade);
      `)
      .replace('#include <fog_fragment>', `
        vec3 groundLight = gl_FragColor.rgb;
        #include <fog_fragment>
        vec3 nearLight = gl_FragColor.rgb;
        vec3 scree = vec3(.039,.052,.046) + .03 * broad.b + .014 * small.b;
        scree += vec3(.071, .076, .082) * smoothstep(.1,.62,broad.r + .35 * small.g);
        float cover = smoothstep(.06, .86, vGround.x + .36 * broad.g);
        // Warm litter in openings, cooler shade under closed stands.
        vec3 understory = mix(vec3(.059,.049,.028), vec3(.019,.031,.028), cover);
        understory *= 1. + .94 * broad.b + .56 * small.g;
        gl_FragColor.rgb = mix(groundLight, mix(scree, understory, cover), .64 + .26 * cover);
        ${valleyHaze}
        gl_FragColor.rgb = mix(nearLight, gl_FragColor.rgb, smoothstep(13., 31., abs(vMapUv.x)));
      `)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(tbn * vec3(surfaceSlope, 1.));')
  }
  const mesh = new T.Mesh(geometry, material)
  // Cast from the back of banks and lips without self-shadowing flat dirt.
  material.shadowSide = T.BackSide
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
