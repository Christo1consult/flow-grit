import * as T from 'three'
import { needleCoverage } from './forest-textures'
import { needleSpray } from './needle-spray'

// Below a pixel per blade the same geometry is more stable when filtered
// together. Bake two views of each actual twig, including the gaps between
// the needles. The rows represent two different rolls around the stem.
export function needleMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const tint = new T.Color()
  for (const species of [0, 1]) {
    const shoot = needleSpray(!!species, species ? 5234 : 872)
    const { position, color } = shoot.attributes
    const indices = shoot.index!
    for (const row of [0, 1]) {
      const angle = row ? 1.07 : -.19
      const project = (i: number) => ({
        x: 256 * species + 128 + 376 * (position.getX(i) * Math.cos(angle) + position.getY(i) * Math.sin(angle)),
        y: 256 * (row + 1) - 9 - 226 * position.getZ(i),
      })
      const points = Array.from({ length: position.count }, (_, i) => project(i))
      for (let i = 0; i < indices.count; i += 3) {
        const a = indices.getX(i), b = indices.getX(i + 1), c = indices.getX(i + 2)
        const [u, v, w] = [points[a], points[b], points[c]]
        ctx.beginPath()
        ctx.moveTo(u.x, u.y)
        ctx.lineTo(v.x, v.y)
        ctx.lineTo(w.x, w.y)
        ctx.closePath()
        // Both sides of a folded blade contribute to a filtered texel.
        tint.setRGB((color.getX(a) + color.getX(b) + color.getX(c)) / 3,
          (color.getY(a) + color.getY(b) + color.getY(c)) / 3,
          (color.getZ(a) + color.getZ(b) + color.getZ(c)) / 3)
        ctx.fillStyle = ctx.strokeStyle = tint.getStyle()
        ctx.fill()
        // Close sub-texel cracks along the fold and keep the very tips.
        ctx.lineWidth = .72
        ctx.stroke()
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return map
}

// Four smaller shoots spread around the axis of the fork. Each has a
// folded cross section and its own roll, length and tilt towards the sky.
export function tuftGeometry(fir: boolean) {
  const xyz: number[] = [], uv: number[] = [], colors: number[] = [], normals: number[] = [], indices: number[] = []
  for (let j = 0; j < 4; j++) {
    const azimuth = j * 2.4 + (fir ? .35 : -.58)
    const end = j ? .45 + .098 * j : 1
    const reach = j ? (fir ? .27 : .35) : .04
    const axis = new T.Vector3(Math.cos(azimuth) * reach, Math.sin(azimuth) * reach, end).normalize()
    const side = new T.Vector3(axis.z, 0, -axis.x).normalize().applyAxisAngle(axis, azimuth + .38)
    const sky = axis.clone().cross(side)
    const start = xyz.length / 3
    for (const t of [0, 1]) {
      for (const edge of [-1, 0, 1]) {
        const p = axis.clone().multiplyScalar(end * (t ? 1.093 : -.04))
        p.addScaledVector(side, .34 * edge * end).addScaledVector(sky, -.108 * Math.abs(edge) * end)
        p.y += t * (j === 2 ? -.117 : .069)
        xyz.push(p.x, p.y, p.z)
        const n = sky.clone().multiplyScalar(sky.y < 0 ? -1 : 1).addScaledVector(side, .67 * edge)
        normals.push(n.x, n.y + .53, n.z)
        const shade = (.31 + t * .51) * (1 + p.y * .5)
        colors.push(shade * .94, shade * .91, shade * 1.11)
        uv.push((fir ? .75 : .25) + edge * .248, (j % 2 ? 0 : .5) + .001 + .498 * t)
      }
    }
    for (let i = start; i <= start + 1; i++) indices.push(i, i + 1, i + 3, i + 1, i + 4, i + 3)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

export function tuftMaterial(map: T.Texture) {
  const material = new T.MeshLambertMaterial({
    map, vertexColors: true, side: T.DoubleSide, alphaToCoverage: true, alphaTest: .22,
  })
  material.onBeforeCompile = shader => {
    // Use the atlas cell of the triangle even if its center sample
    // extrapolates past a texture edge under multisampling.
    shader.vertexShader = 'flat varying vec2 tile;\n' + shader.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n tile = floor(uv * 2.) * .5;')
    shader.fragmentShader = 'flat varying vec2 tile;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        float width = max(fwidth(vMapUv).x, fwidth(vMapUv).y);
        // Keep the footprint within this species and orientation, even
        // when a whole shoot occupies only part of a pixel.
        vec2 x = dFdx(vMapUv), y = dFdy(vMapUv);
        float scale = min(1.444, .125 / max(1e-8, width));
        float pad = width * scale;
        vec2 uv = clamp(vMapUv, tile + pad, tile + .5 - pad);
        vec4 needles = textureGrad(map, uv, x * scale, y * scale);
        diffuseColor *= needles;
        diffuseColor.rgb /= max(.36, needles.a);
        diffuseColor.a *= 1.08 + .61 * smoothstep(.01,.09,width);
      `)
      .replace('#include <alphatest_fragment>', needleCoverage)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection;')
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= vec3(.92,1.07,1.02);
        #if NUM_DIR_LIGHTS == 1
          float backlight = max(0., -dot(geometryNormal, directLight.direction));
          reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb)
            * vec3(.34,.31,.22) * backlight;
        #endif
      `)
  }
  return material
}
