// Rebuild the original Flow/Grit mountain textures with
// node --import tsx src/view/sierra/bake.ts (requires cwebp on PATH).
// This offline pass adds the small joint sets, traces the afternoon sun
// across them and grows pines only where a slope can support soil.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { clamp, noise, radius, ranges, rim, sunDirection, type Range } from './relief'

function encode(name: string, width: number, height: number, data: Buffer) {
  const header = Buffer.from(`P7\nWIDTH ${width}\nHEIGHT ${height}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`)
  const path = fileURLToPath(new URL('./' + name + '.webp', import.meta.url))
  execFileSync('cwebp', ['-quiet', '-exact', '-q', '95', '-o', path, '--', '-'], { input: Buffer.concat([header, data]) })
}

function bake(range: Range) {
  const { width, height, top, foot, radius: r, name } = range
  const dx = 2 * Math.PI * r / width
  const dy = (top - foot) / height
  const depth = new Float32Array(width * height)
  const albedo = new Float32Array(width * height)
  const summit = new Float32Array(width)
  const pixels = Buffer.alloc(width * height * 4)
  let seed = r
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const far = name === 'crest'
  const scale = r / 2840
  const [sx, sy, sz] = sunDirection
  const sunHeight = sy / Math.hypot(sx, sy, sz)
  for (let i = 0; i < width; i++) {
    const x = (i + .5 - width / 2) * dx
    const peak = summit[i] = rim(range, x / r)
    for (let j = 0; j < height; j++) {
      const y = top - (j + .5) * dy
      const h = y / scale
      // Large, dipping fractures break the walls into blocks, then finer
      // vertical streaks and dark runoff channels weather the exposed faces.
      const dip = .12 + .47 * noise(x / 345, h / 511)
      const s = x / scale + h * dip + 19 * noise(x / 191, h / 220)
      const u = s + noise(s / 37, h / 121) * 7
      const at = j * width + i
      const flute = Math.abs(noise(u / 59, h / 225))
      const joint = Math.abs(noise((u + h * .21) / 23, h / 107))
      const cross = Math.abs(noise((u - h * .52) / 98, (h + u * .32) / 51))
      const grain = noise(u / 4, h / 17)
      // Sheets break away at an angle to the mineral streaks. The shadow
      // cast by each slab is resolved in the second pass.
      const fault = noise((x / scale - .54 * h) / 163, (h + x * .41 / scale) / 49)
      const shelf = clamp(.5 + fault * 9) * Math.max(0, .64 + noise(s / 255, h / 211))
      const fracture = 21 * flute + 7 * joint + 6 * cross + 1.1 * grain + 13 * shelf +
        (1 - clamp(joint * 14)) * 2 + (1 - clamp(cross * 16)) * 1.35
      const detached = noise(u / 173, h / 238)
      const detail = far ? 1.75 : .33 + clamp(detached + .4)
      depth[at] = radius(range, x, y, peak) - scale * detail * fracture
      const wash = noise(s / 121, h / 358) + .5 * noise(u / 20, h / 241)
      const seam = Math.min(flute * 4, joint * 8, cross * 14, Math.abs(fault) * 20)
      albedo[at] = (.985 + wash * .37 + grain * .21 + .29 * (random() - .5)) * (.48 + .52 * clamp(seam))
    }
  }

  // Work in linear radiance. Store its square root to preserve shadow detail.
  const byte = (value: number) => Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, value))))
  function paint(at: number, red: number, green: number, blue: number) {
    pixels[4 * at] = byte(red)
    pixels[4 * at + 1] = byte(green)
    pixels[4 * at + 2] = byte(blue)
    pixels[4 * at + 3] = 255
  }
  const sample = (i: number, j: number) =>
    depth[(i + width) % width + width * Math.max(0, Math.min(height - 1, j))]
  for (let j = 0; j < height; j++) {
    const y = top - (j + .5) * dy
    for (let i = 0; i < width; i++) {
      if (summit[i] < y) continue
      const at = j * width + i
      const x = (i + .5 - width / 2) * dx
      const a = x / r
      const across = (sample(i + 1, j) - sample(i - 1, j)) / (2 * dx)
      const along = (sample(i, j - 1) - sample(i, j + 1)) / (2 * dy)
      const length = Math.sqrt(1 + across ** 2 + along ** 2)
      // Sun resolved along each column's tangent, normal and up.
      const side = (sx * Math.cos(a) + sz * Math.sin(a)) / sy
      const front = (-sx * Math.sin(a) + sz * Math.cos(a)) / sy
      let direct = clamp((front + side * across + along) * sunHeight / length)
      let sky = 1
      for (let k = 2; k < 180 && k <= j; k = Math.ceil(1.65 * k)) {
        const delta = k * dy
        const next = (width + i + Math.round(side * delta / dx)) % width
        if (y + delta > summit[next]) break
        const shade = depth[at] - sample(next, j - k) - front * delta
        direct *= clamp(.58 - 12 * shade / delta)
        const inset = depth[at] - .5 * (sample(i + k, j) + sample(i - k, j))
        sky *= 1 - .18 * clamp(inset / (dx * k))
      }
      const granite = albedo[at]
      const up = along / length
      const grove = noise(x / 31, y / 40) + .64 * noise(x / 7, y / 16)
      const snow = far ? clamp((y - 825) / 340 + up * 2.9 + grove * .55 - 1.86) : 0
      const rockfall = noise(x / 83, (y + x * .38) / 74)
      const growth = .31 - .0027 * (y + 134) + (up - .53) * 1.88 + grove * .54
      const density = far ? 0 : clamp(growth - .39 * rockfall + (name === 'pines' ? .49 : 0))
      const pine = clamp(density * 2)
      const shadow = (.63 + .37 * clamp(up)) * sky
      const stone = granite * (1 - pine) * .66 + snow * .79
      const leaf = pine * (.46 + .47 * random() + .15 * grove)
      // Direct light breaks through the clouds in irregular patches.
      const cover = clamp(.32 + noise(x / 316, (y - x * .21) / 175) + rockfall * .32)
      const lit = direct * (name === 'pines' ? .29 + .49 * cover : .86 + .16 * cover)
      paint(at,
        stone * (.121 * shadow + lit * 1.18) + leaf * (.023 * shadow + lit * .11),
        stone * (.142 * shadow + lit * .94) + leaf * (.031 * shadow + lit * .118),
        stone * (.19 * shadow + lit * .74) + leaf * (.033 * shadow + lit * .062))
      // Paint crowns from the crest down so that trees in front occlude the
      // roots of the stand above. Far enough away each needle is sub-pixel.
      if (density < .1 || random() > density * .16 * dx) continue
      const size = (9 + 20 * random()) * (.75 + .25 * density)
      const light = (.35 + 1.03 * random()) * (.15 * sky + lit)
      for (let t = 0; t < size / dy && t <= j; t++) {
        const f = t * dy / size
        const spread = size * (.18 - .16 * f) / dx * (.5 + .6 * random())
        for (let k = -Math.floor(spread); k <= spread; k++) {
          const tint = light * (.23 + f * .68 + random() * .63)
          paint((j - t) * width + (width + i + k) % width,
            tint * .097 + .007, tint * .122 + .011, tint * .056 + .018)
        }
      }
    }
  }
  // Extend edge colour out through the alpha to avoid black mip fringes.
  for (let i = 0; i < width; i++) {
    for (let j = height - 2; j >= 0; j--) {
      const p = 4 * (j * width + i)
      if (!pixels[p + 3]) pixels.copy(pixels, p, p + width * 4, p + width * 4 + 3)
    }
  }
  encode(name, width, height, pixels)
}

for (const range of ranges) bake(range)
