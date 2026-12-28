import * as T from 'three'

// Independent streams keep the forest and the ground reproducible.
export function sequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// The mip already stores the area covered by needles. A second threshold
// based on fwidth(alpha) can turn an entire fine branch on or off as it
// crosses a pixel. Keep fractional coverage for the multisampled lens and
// a true cutout for single-sample targets. Shadows use Three's depth pass.
export const needleCoverage = /* glsl */ `
  #ifdef USE_ALPHATEST
    #ifdef ALPHA_TO_COVERAGE
      if (diffuseColor.a <= .01) discard;
      diffuseColor.a = min(1., diffuseColor.a * 1.24);
    #else
      if (diffuseColor.a < alphaTest) discard;
    #endif
  #endif
`

// An individual cell depicts a limb seen broadside, with the stem at the
// left edge. Preserve openings *inside* the foliage as well as the ragged
// perimeter. The last two cells carry only weathered wood and dry twigs.
export function boughs() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')!
  const random = sequence(241)
  const needles = ['#222b27', '#303e36', '#445644', '#566b4a', '#6c8055', '#839762', '#99ae73', '#b6c784']
  const color = (n: number) => needles[T.MathUtils.clamp(Math.floor(n), 0, needles.length - 1)]
  function stroke(x: number, y: number, u: number, v: number, width: number, tint: string) {
    ctx.strokeStyle = tint
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }

  // Bend each growing tip away from the old wood. Draw the shadowed
  // needles first, then a shorter ridge of needles catching the sky.
  function shoot(x: number, y: number, a: number, length: number, light: number) {
    const dx = Math.cos(a), dy = Math.sin(a)
    const curl = (random() - .64) * .83
    const width = Math.min(14, length * (.14 + .095 * random()))
    const tilt = random() - .5
    const midX = x + length * (.5 * dx - .25 * dy * curl)
    const midY = y + length * (.5 * dy + .25 * dx * curl)
    stroke(x, y, midX, midY, 2.36, color(light - 1.5))
    stroke(midX, midY, x + length * (dx - dy * curl), y + length * (dy + dx * curl), 1.6, color(light))
    for (let n = 0; n < 3; n++) {
      const side = n === 2 ? Math.sign(tilt) : n ? -1 : 1
      const count = Math.ceil(length * (n === 2 ? .19 : .32))
      ctx.strokeStyle = color(light - .56 * dy + (n === 2 ? 1.35 : side * tilt - .72 * side))
      ctx.lineWidth = n === 2 ? 1.48 : 2.28
      ctx.beginPath()
      for (let j = 0; j < count; j++) {
        const t = (j + .9 * random()) / count
        const reach = width * (.71 + .69 * random()) * (1 - .59 * t * t) * (n === 2 ? .7 : 1)
        const angle = a + 2 * t * curl + side * (1.22 - .55 * t + .71 * (random() - .5))
        const u = x + length * t * (dx - dy * curl * t)
        const v = y + length * t * (dy + dx * curl * t)
        ctx.moveTo(u, v)
        ctx.lineTo(u + reach * Math.cos(angle), v + reach * Math.sin(angle))
      }
      ctx.stroke()
    }
  }

  ctx.lineCap = 'round'
  for (let cell = 0; cell < 8; cell++) {
    ctx.save()
    ctx.translate(cell % 2 * 1024, Math.floor(cell / 2) * 512)
    const bare = cell >= 6
    const bend = (random() - .5) * 68
    const spine = (x: number) => 256 + bend * Math.sin(x / 285) + 9 * Math.sin(x / 81 + cell)
    const whorls = bare ? 6 : 9 + (cell % 3) * 2
    // Leave room for the round cap inside this cell, at the UV inset.
    for (let x = bare ? 22 : 12; x < 930; x += 21) {
      const thickness = (bare ? 37 : 17) * (1 - x / 985)
      stroke(x, spine(x), x + 21, spine(x + 21), thickness, '#453627')
      stroke(x, spine(x) - thickness * .22, x + 21, spine(x + 21) - thickness * .22,
        thickness * .43, bare ? '#896c50' : '#66503d')
    }

    // The hanging sprays of older trees leave long slots of light.
    // Short, foreshortened stems overlap the spine on the near face.
    for (const side of bare ? [1, -1] : [1, -1, 0]) {
      for (let i = 0; i < whorls; i++) {
        if (random() < (side ? .15 : .44) && i + 2 < whorls) continue
        const t = (i + .8 * random()) / whorls
        const x = 78 + t * 813
        const y = spine(x)
        const hanging = side > 0 && cell % 2 === 0
        const reach = Math.min(144 + 163 * random(), 916 - x)
        const dx = reach * (hanging ? .39 : side ? 1 : .61)
        const dy = (side ? side * (71 + 93 * random()) : (random() - .5) * 105)
          * Math.min(1, (945 - x) / 269)
        const tint = .95 + random() * 2.2 - .37 * side + t * .54
        const leafStart = bare ? 1 : .13 + random() * .38
        const count = bare ? 4 : side ? 10 : 7
        let u = x, v = y
        for (let j = 1; j <= count; j++) {
          const f = j / count
          const arc = Math.sin(f * Math.PI)
          const px = x + f * dx + (hanging ? 27 : 5) * arc
          const py = y + dy * f + (hanging ? -18 : 17) * arc
          const tangent = Math.atan2(py - v, px - u)
          stroke(u, v, px, py, (bare ? 10 : 6) * (1.12 - f), '#59432d')
          u = px
          v = py
          if (f < leafStart && random() < .75) continue
          const a = tangent + (j === count ? 0 : (j % 2 ? -1 : 1) * (.44 + random() * .99))
          const len = 18 + random() * 31
          const tx = px + len * Math.cos(a), ty = py + len * Math.sin(a)
          if (ty < 25 || ty > 487 || tx > 969) continue
          if (!bare && f < leafStart) continue
          stroke(px, py, tx, ty, 2.3, '#51402e')
          if (bare) continue
          const size = Math.min(36 + random() * 39, ty - 17, 495 - ty, 1004 - tx)
          const light = tint + f * 1.15 + random() * .88
          for (const s of [-1, 1]) {
            const q = .25 + random() * .51
            shoot(px + q * (tx - px), py + q * (ty - py), a + s * (.6 + random() * .63),
              size * (.44 + .36 * random()), light - .63 + .51 * random())
          }
          shoot(tx, ty, a, size, light)
        }
      }
    }
    ctx.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 2
  return texture
}
