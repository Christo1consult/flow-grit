import * as T from 'three'
import { graniteMaps } from './soil'
import type { Placement } from './verge'

// Use the ground's two shared scans. The second, larger footprint keeps
// weathering visible after the fine grains have averaged into the mipmaps.
export function graniteMaterial() {
  const material = new T.MeshLambertMaterial({
    ...graniteMaps(), vertexColors: true, normalScale: new T.Vector2(1.42, 1.42),
  })
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', /* glsl */ `
      vec3 grains = texture2D(map, vMapUv).rgb;
      vec3 rind = texture2D(map, mat2(.23,.32,-.32,.23) * vMapUv).rgb;
      // Neutralize the warm brown cast of the raw scan in linear light.
      vec3 stone = grains * vec3(5.48, 6.62, 8.18);
      vec3 stains = mix(vec3(.43, .46, .49), vec3(1.19, 1.19, 1.16), smoothstep(.087, .203, rind.g));
      // Larger, sparse patches of iron staining and grey-green lichen.
      vec3 mineral = texture2D(map, vMapUv * .058).rgb;
      float iron = smoothstep(.16, .265, mineral.r * .81 + rind.r * .19);
      float lichen = 1. - smoothstep(.073, .129, mineral.g * .78 + grains.g * .22);
      stains *= mix(vec3(.90, .93, 1.01), vec3(1.075, 1.02, .96), iron);
      stains *= mix(vec3(1.), vec3(.40, .45, .38), lichen);
      diffuseColor.rgb *= max(vec3(.22), stone) * stains;
    `)
  }
  return material
}

// A block can split on a bedding plane and again across one of the plates.
// Map *all* resulting pieces through the same distorted envelope. This
// leaves matching lips on either side of a joint, even on a tilted face.
function shell(box: T.BufferGeometry) {
  // Each face has its own UVs. Keep the coincident vertices so we can
  // soften their lighting without blurring the grain across a cut edge.
  const coincident = new Map<string, number[]>()
  const p = box.attributes.position
  if (!box.index) box.setIndex(Array.from({ length: p.count }, (_, i) => i))
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].join(',')
    if (!coincident.has(key)) coincident.set(key, [])
    coincident.get(key)!.push(i)
  }
  return { box, edges: [...coincident.values()].filter(edge => edge.length > 1) }
}
const scree = shell(new T.IcosahedronGeometry(1))
const detailed = shell(new T.BoxGeometry(2, 2, 2, 4, 4, 4))
// Keep the same split, rim vertices, grain and lighting at distance. Skip
// alternate rows and columns of each 5 x 5 face using only a second index list.
const coarse: number[] = []
for (let face = 0; face < 6; face++) {
  for (const corner of [0, 2, 10, 12]) {
    const i = face * 25 + corner
    coarse.push(i, i+10, i+2, i+10, i+12, i+2)
  }
}

export function stoneBatch(items: Placement[], kind: 'granite' | 'gravel' | 'chips') {
  const large = kind === 'granite'
  const { box, edges } = large ? detailed : scree
  const { position, normal } = box.attributes
  const points: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const distant: number[] = []
  const local = new T.Vector3()

  for (const { at, w, h, d, yaw, tint, seed, bank } of items) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    const pitch = Math.sin(seed * 36) * .28
    const roll = Math.cos(seed * 28) * .29
    const split = large && seed > .32
    const ledge = split && seed < .72 ? .43 + .23 * Math.cos(seed * 66) : 1
    const fault = split && seed > .61 ? Math.sin(seed * 45) * .51 : 1
    const erosion = (large ? .50 : .7) + .34 * Math.sin(seed * 19) ** 2
    const meters = large ? 1.67 : .89
    const phase = seed * 34
    const lean = Math.sin(phase), leanZ = Math.cos(phase)
    const tilt = large ? 0 : Math.sin(phase * 3.7)
    const up = Math.sqrt(1 - tilt * tilt)

    function piece(left: number, right: number, bottom: number, top: number) {
      const first = points.length / 3
      for (let i = 0; i < position.count; i++) {
        const u = position.getX(i), v = position.getY(i), t = position.getZ(i)
        const seamX = (left > -1 && u === -1) || (right < 1 && u === 1)
        const seamY = (bottom > -1 && v === -1) || (top < 1 && v === 1)
        // Knock the brittle edges back a little farther than the flat faces.
        const chip = .008 + .022 * (.5 + .5 * Math.sin(phase + u * 6.7 + v * 4.4 + t * 3))
        const bevel = 1 - chip * Math.max(0, u * u + v * v + t * t - 1)
        const width = (right - left) * .5, height = (top - bottom) * .5
        const gap = .005 + .013 * Math.cos(phase + t * 2.5) ** 2
        const x0 = (right + left) * .5 + u * (seamX ? width - gap : width * bevel)
        const y0 = (top + bottom) * .5 + v * (seamY ? height - gap : height * bevel)
        // Erosion meanders along the joint. For scree, roll each fragment
        // about its own axis before flattening it into the ground.
        const z = t * bevel * up + tilt * y0
        const x = x0 + (fault === 1 ? 0 : (1 - x0*x0) * .052 * Math.sin(phase + z * 4.9 + y0 * 4.3))
        const y = y0 * up - tilt * t * bevel + (ledge === 1 ? 0 :
          (1 - y0*y0) * (.05 * Math.sin(phase + 5.16 * x + 1.2 * z) + .016 * Math.cos(phase + z * 7.4)))
        const radius = Math.max(1, Math.sqrt(x*x + y*y + z*z))
        const flake = Math.sin(x * 6 + y * 11 + z * 2.5 + phase) * Math.cos(x * 2 - z * 7 + phase)
        const worn = 1 - erosion * (1 - 1 / radius)
        const notch = .095 * Math.max(0, x * lean + z * leanZ + .52 * y - .71)
        const scale = worn - notch + (large ? .043 : .123) * flake + (large ? 0 : .037)
        const a = w * scale * (x + .21 * y * lean + .39 * z * roll)
        // A fractured shoulder stone often has a relatively flat upper
        // face. Clip the crown before pitching the plate into the ground.
        const crown = kind === 'gravel' ? Math.min(y, .79 + .16 * lean) : y
        const b = h * scale * (crown - .054 * (x*x + z*z) + pitch * x + roll * z + .019 * flake)
        const c = d * scale * (z + .17 * y * leanZ)
        // Keep even the jutting corners inside the tree clearance in course.ts.
        local.set(a * cos - c * sin, b, a * sin + c * cos)
        if (bank) local.applyQuaternion(bank)
        const reach = Math.min(1, 1.14 * w / Math.sqrt(local.x * local.x + local.z * local.z))
        points.push(at.x + local.x * reach, at.y + local.y, at.z + local.z * reach)
        // Use physical distances on each face, with a different crop per
        // stone. The little fragments get a tighter grain than the outcrops.
        const nx = Math.abs(normal.getX(i))
        const ny = Math.abs(normal.getY(i) * up - normal.getZ(i) * tilt)
        const nz = Math.abs(normal.getY(i) * tilt + normal.getZ(i) * up)
        const s = nx > ny && nx > nz ? z * d : x * w
        const r = ny >= nx && ny > nz ? z * d : y * h
        uv.push(s / meters + phase, r / meters - phase * .73)
        const base = T.MathUtils.smoothstep(b / h, -.21, .62)
        const joint = seamX || seamY ? .33 + .24 * Math.sin(phase + 2 * z + x) : 1
        const light = 255 * (.24 + .8 * base) * joint * (1 + .21 * flake)
        colors.push(tint.r * light, tint.g * light, tint.b * light)
      }
      for (const index of box.index!.array) indices.push(first + index)
      if (large) for (const index of coarse) distant.push(first + index)
    }

    piece(-1, fault, -1, ledge)
    if (fault < 1) piece(fault, 1, -1, ledge)
    if (ledge < 1) piece(-1, 1, ledge, 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.BufferAttribute(new Uint8ClampedArray(colors), 3, true))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const n = geometry.attributes.normal
  const sum = new T.Vector3(), a = new T.Vector3()
  for (let offset = 0; offset < n.count; offset += position.count) {
    for (const edge of edges) {
      sum.setScalar(0)
      for (const i of edge) sum.add(a.fromBufferAttribute(n, offset + i))
      sum.normalize()
      for (const i of edge) {
        a.fromBufferAttribute(n, offset + i)
        // A joint can fold back on itself. Keep that edge sharp.
        const smooth = large ? .52 * T.MathUtils.smoothstep(a.dot(sum), .18, .82) : kind === 'gravel' ? .29 : .63
        a.lerp(sum, smooth).normalize()
        n.setXYZ(offset + i, a.x, a.y, a.z)
      }
    }
  }
  geometry.setAttribute('normal', new T.BufferAttribute(Int8Array.from(n.array, x => Math.round(127 * x)), 3, true))
  if (large) {
    geometry.setIndex(indices.concat(distant))
    geometry.setDrawRange(0, indices.length)
  }
  return geometry
}
