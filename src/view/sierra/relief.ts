// Keep the shadows baked into the distant cliffs aligned with live sunlight.
export const sunDirection = [-29, 38, 10] as const

// Four sections through a glacial valley. The bake samples these same
// surfaces at much higher resolution than the meshes used during the ride.
export const ranges = [
  { name: 'crest', radius: 6650, top: 2050, foot: -990, width: 5120, height: 384 },
  { name: 'domes', radius: 2840, top: 900, foot: -770, width: 6144, height: 576 },
  { name: 'bluffs', radius: 1540, top: 310, foot: -730, width: 6144, height: 576 },
  { name: 'pines', radius: 865, top: -45, foot: -555, width: 5120, height: 448 },
] as const

export type Range = typeof ranges[number]
export const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (t: number) => t * t * (3 - 2 * t)

function hash(x: number, y: number) {
  let i = Math.imul(x, 14736471) ^ Math.imul(y, 134563831)
  i = Math.imul(i ^ (i >>> 13), 1274126177)
  return (i ^ (i >>> 16)) / 2147483648
}

export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y)
  const u = smooth(x - i), v = smooth(y - j)
  const a = hash(i, j) * (1 - u) + hash(i + 1, j) * u
  const b = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u
  return a * (1 - v) + b * v
}

// Blend the two ends of the loop behind the rider.
function wrapped(a: number, fn: (angle: number) => number) {
  if (a > -2.86) return fn(a)
  const w = smooth((a + Math.PI) / (Math.PI - 2.86))
  return w * fn(a) + (1 - w) * fn(a + 2 * Math.PI)
}

// Distort the buttress spacing and cut open the troughs between them.
// x runs along the arc of the range, y is world elevation in metres.
export function radius(range: Range, x: number, y: number, crest: number) {
  return wrapped(x / range.radius, a => slope(range, a * range.radius, y, crest))
}

function slope(range: Range, x: number, y: number, crest: number) {
  const r = range.radius
  const scale = r / 2840
  const h = y / scale
  const u = x / scale + h * .18 + r
  const bend = u + 79 * noise(u / 310, h / 495)
  const buttress = Math.abs(noise(bend / 315, h / 670)) * 258 +
    Math.abs(noise(bend / 127, h / 420)) * 69
  const valley = 177 * noise(u / 710, r / 1600) + 69 * noise(u / 293, h / 460)
  const cap = 1 - clamp((crest - y) / (204 * scale))
  const base = Math.max(0, (80 - h + .35 * valley) / 610)
  switch (range.name) {
    case 'crest': return r + scale * (valley - buttress + .95 * h)
    case 'domes': return r + valley - buttress + .23 * h - 241 * base ** 2 + 122 * cap ** 4
    case 'bluffs': return r + scale * (valley - .76 * buttress + .35 * h - 99 * base ** 2 + 135 * cap ** 3)
    case 'pines': return r + scale * (valley - .54 * buttress) + .83 * (y + 235)
  }
}

// Asymmetric shoulders give the valley alternating open saddles and
// exfoliation domes. Leave two wide cuts down to the more distant passes.
export function rim(range: Range, a: number) {
  return wrapped(a, angle => profile(range, angle))
}

function profile(range: Range, a: number) {
  const arc = a * range.radius
  const rough = (stride: number) => noise(arc / stride, range.radius / stride)
  const dome = (center: number, left: number, right: number) => {
    const t = Math.abs(a - center) / (a < center ? left : right)
    return Math.sqrt(Math.max(0, 1 - t * t))
  }
  switch (range.name) {
    case 'crest':
      return 953 + 412 * rough(2200) + 285 * rough(729) + 146 * rough(341)
        + 58 * rough(135) + 28 * rough(69) + 19 * rough(27)
    case 'domes':
      return 35 + Math.max(
        337 * dome(-2.23, .62, .56), 532 * dome(-1.34, .25, .375),
        307 * dome(-.99, .39, .33), 498 * dome(-.46, .27, .11),
        190 * dome(-.25, .21, .15), 253 * dome(.31, .26, .33),
        605 * dome(.63, .124, .39), 244 * dome(1.15, .39, .45),
        433 * dome(1.78, .38, .39), 340 * dome(2.47, .46, .44))
        + 94 * rough(516) + 46 * rough(127) + 19 * rough(67) + 9 * rough(23)
    case 'bluffs':
      return -111 + 145 * rough(690) + 66 * rough(211) + 28 * rough(70) + 10 * rough(15)
    case 'pines':
      return -205 + 87 * rough(454) + 44 * rough(146) + 23 * rough(63) + 6 * rough(13)
  }
}
