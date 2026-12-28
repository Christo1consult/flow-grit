// Flow/Grit downhill kit. Geometry and the race print are original to this project.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bone, fit, graphite, ink, lime, racewear, rubber, slate, type Cut } from './racewear'
import type { Pose } from './rider'

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const up = V(0, 1, 0)
const white = '#ffffff'

// Pattern measurements in millimetres. +Z is the rider's back. Each cut
// is built once in bone space and rides with its existing joint transform.
type Ring = [height: number, width: number, depth: number, offset: number, tint?: string]
type Point = [number, number, number]
type Shape = (p: T.Vector3, angle: number) => number
const bell = (x: number) => Math.exp(-x * x)

function shell(profile: Ring[], sides = 24, shape?: Shape, bias = 0) {
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  // A turned-in cuff can end below its rim. Use the full cut so the
  // boot lining samples the shoe rather than the seat above it.
  const heights = profile.map(([h]) => h)
  const bottom = Math.min(...heights), height = Math.max(...heights) - bottom
  const p = V()
  profile.forEach(([h, w, d, z, color], row) => {
    const dye = new T.Color(color ?? white)
    for (let i = 0; i <= sides; i++) {
      // Put more of the cloth vertices across the back where there are
      // folds. The UVs stay proportional to the actual angle.
      const angle = (i / sides - 0.5) * Math.PI * 2
      const a = angle - bias * Math.sin(angle)
      const u = a / (Math.PI * 2) + 0.5
      p.set(w * Math.sin(a), h, z + d * Math.cos(a))
      const shade = shape ? shape(p, a) : 1
      // sin(±π) leaves a tiny slit directly under centerline trim rays.
      if (!i || i === sides) p.x = 0
      positions.push(p.x / 1000, p.y / 1000, p.z / 1000)
      colors.push(dye.r * shade, dye.g * shade, dye.b * shade)
      uv.push(u, (h - bottom) / height)
      const k = row * (sides + 1) + i
      if (row && i) indices.push(k - sides - 2, k - sides - 1, k - 1, k - 1, k - sides - 1, k)
    }
  })
  // Close the narrow ends that can face the camera on a folded knee or
  // near the tip of the peak. Larger hems overlap their adjoining piece.
  const last = (profile.length - 1) * (sides + 1)
  for (let i = 1; i < sides - 1; i++) {
    if (profile[0][1] <= 4) indices.push(0, i + 1, i)
    if (profile[profile.length - 1][1] <= 4) indices.push(last, last + i, last + i + 1)
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geom.setIndex(indices)
  smoothWrap(geom, sides)
  return geom
}

function smoothWrap(geom: T.BufferGeometry, sides: number) {
  geom.computeVertexNormals()
  // The two edges have distinct UVs, but the light should wrap continuously.
  const normal = geom.attributes.normal, p = V(), other = V()
  for (let i = 0; i < normal.count; i += sides + 1) {
    p.fromBufferAttribute(normal, i).add(other.fromBufferAttribute(normal, i + sides)).normalize()
    normal.setXYZ(i, p.x, p.y, p.z)
    normal.setXYZ(i + sides, p.x, p.y, p.z)
  }
}

function solid(g: T.BufferGeometry, color: string) {
  const dye = new T.Color(color)
  const colors = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) dye.toArray(colors, i)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return fit(g)
}

function cord(color: string, radius: number, points: Point[], steps = 7) {
  const curve = new T.CatmullRomCurve3(points.map(p => V(...p).multiplyScalar(0.001)))
  return solid(new T.TubeGeometry(curve, steps, radius / 1000, 6), color)
}

// Arc length around a cut and height locate the ends of each tension line.
// A broad ridge rolls into a tighter, slightly occluded pinch on one side.
type Fold = [x1: number, y1: number, x2: number, y2: number, width: number, rise: number, arc: number]

function fabric(cut: Cut, profile: Ring[], sides: number, step: number, radius: number, folds: Fold[], shape?: Shape) {
  const rows: Ring[] = [profile[0]]
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1], b = profile[j]
    const n = Math.ceil((b[0] - a[0]) / step)
    for (let i = 1; i <= n; i++) {
      const at = (k: 0 | 1 | 2 | 3) => T.MathUtils.lerp(a[k], b[k], i / n)
      rows.push([at(0), at(1), at(2), at(3)])
    }
  }
  const lines = folds.map(([x, y, u, v, width, rise, bow]) => {
    const len = Math.hypot(u - x, v - y)
    return { x, y, dx: (u - x) / len, dy: (v - y) / len, len, width, rise, bow }
  })
  return fit(shell(rows, sides, (p, a) => {
    const h = p.y
    let shade = shape ? shape(p, a) : 1
    let offset = 0
    for (const line of lines) {
      const x = a * radius - line.x, y = h - line.y
      const t = (x * line.dx + y * line.dy) / line.len
      if (t <= 0 || t >= 1) continue
      const taper = 4 * t * (1 - t)
      const d = (y * line.dx - x * line.dy - taper * line.bow) / (line.width * (0.65 + 0.35 * taper))
      if (Math.abs(d) > 4) continue
      const ridge = bell(d), crease = bell((d + 1.08) / 0.69)
      offset += line.rise * taper * (ridge - 0.54 * crease)
      shade *= 1 + taper * (0.055 * ridge - 0.51 * crease)
    }
    p.x += Math.sin(a) * offset
    p.z += Math.cos(a) * offset
    return shade
  }, cut === 'jersey' ? 0.31 : 0.15), cut)
}

function neckline() {
  // The short ribbed collar gives way to the nape in the helmet's shadow.
  // Keep it on the original neck axis through every look and tuck.
  return fit(shell([
    [-102, 12, 14, 0, ink], [-83, 71, 72, 0, ink], [-66, 76, 77, 1, graphite],
    [-62, 75, 76, 1, ink], [-59, 73, 74, 2, rubber], [-56, 76, 77, 2, graphite],
    [-54, 77, 78, 2, slate], [-52, 77, 78, 2, '#89918f'], [-50, 76, 77, 1, graphite],
    [-47, 71, 73, 1, ink], [-47, 66, 68, 1, rubber], [-49, 63, 64, 2, '#52312a'],
    [-41, 62, 66, 2, '#81513e'], [-31, 61, 67, 2, '#b07b61'], [-21, 60, 66, 2, '#ad7657'],
    [-14, 60, 65, 1, '#916047'], [-10, 61, 67, 1, '#99684b'], [3, 62, 69, 0, '#71452e'],
    [11, 64, 70, 1, '#42281c'], [19, 65, 71, 1, '#2b1e16'], [43, 69, 74, 2, '#1a1513'],
    [77, 68, 68, 2, rubber], [99, 22, 31, 1, rubber],
  ], 36, (p, a) => {
    const rear = Math.max(0, Math.cos(a))
    const side = Math.abs(Math.sin(a))
    const muscle = bell((p.y + 16) / 33)
    const tendon = bell((Math.abs(a) - 1.48 + p.y * 0.011) / 0.29)
    p.x *= 1 + 0.085 * muscle * tendon
    p.y += (3 * Math.sin(3 * a + 1) - 6 * rear) * bell((p.y + 55) / 15)
    p.y += bell((p.y - 7) / 26) * (4 * Math.cos(7 * a) - 18 * side)
    p.z += rear * (4 - 6 * bell(p.x / 15)) * bell(p.y / 34)
    return 1 - 0.34 * side - 0.3 * bell((p.y + 40) / 13) + 0.2 * tendon * muscle
  }))
}

function jersey() {
  return fabric('jersey', [
    [-14, 136, 109, 13], [-10, 161, 126, 14], [-3, 164, 127, 14], [7, 163, 125, 14],
    [18, 159, 121, 14], [35, 162, 123, 12], [69, 157, 119, 10], [112, 153, 113, 8],
    [145, 150, 108, 6], [177, 154, 110, 7], [232, 163, 116, 9], [287, 179, 124, 10],
    [343, 194, 128, 13], [393, 205, 126, 15], [426, 217, 118, 14], [450, 214, 110, 13],
    [474, 191, 96, 12], [498, 141, 86, 7], [514, 94, 79, 3], [521, 82, 77, 1],
    [529, 83, 76, 1], [535, 1, 1, 0],
  ], 50, 10, 157, [
    // Loose back hem and the diagonal gathers that run out at the ribs.
    [-251, 77, 66, 41, 14, 8, -14], [-176, 32, 230, 76, 13, 10, -18],
    [-254, 85, 77, 164, 18, 15, -18], [-179, 102, -8, 201, 13, 7, -12],
    [-296, 158, -90, 131, 14, 9, -17], [-106, 113, 219, 69, 14, 7, 16],
    [14, 185, 243, 97, 15, 13, 3], [95, 202, 258, 137, 12, 8, -13],
    [16, 88, 143, 58, 9, 6, -4], [98, 294, 276, 207, 21, 9, 8],
    // Tension along the armholes and across the two shoulder blades.
    [-235, 192, -112, 329, 23, 9, 3], [-298, 272, -73, 389, 17, 8, 12],
    [78, 363, 287, 285, 14, 8, 7], [22, 331, 216, 433, 20, 5, 11],
    [-181, 425, -47, 299, 17, 4, 4], [-143, 496, 34, 445, 13, 4, -21],
    [18, 453, 184, 481, 15, 5, -17],
    // Cloth under the shoulder blade folds back toward the underarm.
    [-248, 324, -136, 444, 17, 7, -9], [122, 445, 235, 339, 18, 6, 12],
    // Pull across the raglan inserts as the elbows spread.
    [-231, 379, -58, 469, 12, 6, 12], [47, 489, 175, 402, 14, 7, 10],
    [146, 231, 210, 397, 13, 7, -8], [-190, 377, -129, 241, 16, 6, 16],
    [-131, 82, 16, 179, 13, 7, 10], [-3, 68, 172, 116, 13, 6, -12],
    // The tail bunches at the waistband. A broad pull runs diagonally
    // below the print with a shorter fold on the opposite hip.
    [-227, 163, 114, 111, 21, 11, 10], [28, 113, 211, 162, 16, 9, 14],
    [-159, 169, -34, 268, 21, 6, 8], [38, 344, 189, 277, 24, 7, -12],
    // Shorter gathers pull in from the side seams under the chest panel.
    [171, 187, 350, 244, 17, 6, -9], [-351, 250, -168, 205, 18, 6, -7],
    [266, 216, 463, 131, 17, 10, -5], [308, 148, 478, 96, 13, 8, 6],
    [294, 181, 450, 245, 15, 8, -8], [285, 333, 458, 286, 18, 7, 6],
    [-459, 263, -244, 339, 15, 9, -13], [-451, 209, -257, 185, 16, 7, -8],
    [-471, 117, -256, 171, 18, 9, -5], [-464, 75, -269, 150, 15, 10, -13],
  ], (p, a) => {
    const back = Math.max(0, Math.cos(a))
    const x = p.x, y = p.y
    // Room for a spine protector under the yoke, and a longer floating
    // rear tail over the waistband. The front stays short above the saddle.
    const yoke = bell((y - 375) / 100)
    const shoulder = bell((y - 417) / 67) * T.MathUtils.smoothstep(Math.abs(a), .77, 1.24)
    p.x *= 1 + .026 * shoulder
    p.z += Math.cos(a) * 9 * shoulder
    p.z += back * (yoke * (17 * bell((Math.abs(x) - 90) / 55) - 13 * bell(x / 24))
      + 5 * bell((y - 242) / 118) * (1 - bell(x / 42)))
    // The print stretches over a shallow pull from the right shoulder.
    // The cloth lies flatter here than at the free lower edge.
    const pull = back * bell((x + 18) / 118)
    const line = y - 296 - .39 * x
    const valley = pull * bell((line + 20) / 14)
    p.z += 6 * pull * bell(line / 22) - 2.8 * valley
    p.y += 3 * pull * bell((line - 13) / 28)
    p.z -= Math.max(0, -Math.cos(a)) * bell((y - 354) / 78)
      * (10 * bell((Math.abs(x) - 83) / 59) - 6 * bell(x / 24))
    p.y += (7 * Math.sin(3 * a + 0.8) - 32 * back) * bell((y + 8) / 95)
    p.y += 4 * Math.sin(2 * a + y / 75)
    const side = bell((Math.abs(a) - 1.52) / 0.54)
    // The helmet and neck block sky light over the collar. Feather this
    // into the shoulder blades and leave the middle of the print exposed.
    const collar = bell(x / 123) * bell((y - 514) / 93)
    return (1 - 0.51 * side * yoke - 0.34 * bell((y - 519) / 42)
      - 0.34 * bell((y + 8) / 21) - 0.24 * back * bell(x / 39)) * (1 - 0.67 * collar - .15 * valley)
  })
}

function sleeves() {
  const sleeve = fabric('sleeve', [
    [-45, 3, 3, 0], [-31, 40, 43, 2], [-16, 53, 55, 2], [15, 58, 59, 4],
    [44, 60, 61, 3], [48, 65, 65, 3], [60, 66, 65, 3], [117, 70, 71, 1],
    [166, 72, 76, -2], [190, 74, 78, -2], [213, 76, 79, -1], [258, 81, 80, 1],
    [282, 84, 81, 1], [307, 82, 78, 2], [330, 72, 69, 2], [360, 49, 49, 0], [376, 2, 2, 0],
  ], 32, 8, 67, [
    [-153, 59, 30, 98, 12, 6, -14], [-142, 107, 101, 62, 11, 8, 8],
    [-42, 54, 150, 100, 12, 6, -2], [-152, 123, 36, 174, 17, 7, 14],
    [-61, 163, 69, 112, 17, 6, -7], [0, 219, 166, 137, 16, 8, -18],
    [-132, 222, 21, 150, 17, 7, 9], [-155, 271, 92, 229, 18, 6, 13],
    [28, 180, 112, 323, 12, 7, 6], [66, 314, 191, 236, 19, 7, -8],
    [-48, 223, 17, 332, 11, 4, 7], [-193, 189, -31, 275, 15, 6, 10],
    [-198, 160, -66, 189, 13, 5, -5], [56, 194, 173, 205, 12, 5, 9],
    // Short puckers start at the elastic band. Cloth above them hangs
    // free in a longer diagonal from the shoulder toward the elbow.
    [-86, 88, -48, 146, 15, 4, 6], [30, 92, -4, 136, 14, 4, -4],
    [78, 199, 147, 330, 15, 6, -11], [-140, 328, -36, 185, 15, 7, -14],
  ], (p, a) => {
    const shoulder = bell((p.y - 301) / 61)
    const back = Math.max(0, Math.cos(a))
    p.y -= 11 * back * bell((p.y - 156) / 65)
    p.x *= 1 - 0.024 * shoulder - 0.035 * bell((p.y - 212) / 46)
    p.z += (2 * shoulder + 9 * bell((p.y - 166) / 59)) * back
    p.y += 4 * Math.sin(3 * a + p.y * 0.028)
    return 1 - .24 * bell((p.y - 111) / 14) - 0.4 * bell((p.y - 44) / 6) - 0.23 * bell((p.y - 340) / 37)
  })
  const forearm = fabric('forearm', [
    [3, 26, 26, 0], [25, 35, 35, 0], [48, 38, 38, 0], [55, 42, 42, 0],
    [72, 43, 44, 0], [118, 45, 48, 0], [171, 51, 52, -1], [208, 56, 59, 1],
    [232, 59, 61, 2], [243, 58, 60, 1], [265, 57, 58, 1], [302, 56, 57, 0],
    [321, 51, 53, 0], [342, 35, 34, -1], [354, 2, 2, 0],
  ], 18, 16, 50, [
    [-124, 72, 37, 87, 10, 4, -8], [-27, 74, 131, 122, 12, 6, -6],
    [12, 107, 148, 88, 9, 3, 7], [-123, 195, 76, 165, 14, 5, 2],
    [-74, 203, 109, 249, 13, 6, 11], [-102, 272, 105, 251, 13, 5, -15],
  ])
  const pad = elbowPad()
  // The forearm bone points back from the grip. Wrap the guard around
  // the outside of each elbow without rotating the joint or wrist.
  return { sleeve, forearm: (side: number) => mergeGeometries([forearm, pad.clone().rotateY(side * 1.05)]) }
}

function trousers() {
  const seat = fabric('seat', [
    [-121, 2, 2, 19], [-119, 28, 37, 19], [-107, 105, 82, 18], [-87, 139, 107, 17], [-64, 156, 119, 16],
    [-38, 168, 126, 14], [-14, 172, 128, 13], [9, 170, 126, 12], [31, 165, 122, 10],
    [52, 157, 117, 8], [65, 155, 116, 5], [74, 151, 114, 5], [100, 129, 101, 1],
    [115, 2, 2, 0],
  ], 42, 10, 161, [
    [-273, 8, -80, -40, 14, 6, -9], [87, -43, 256, -4, 15, 6, -16],
    [-312, -47, -110, -22, 15, 5, -13], [92, -19, 292, -61, 14, 5, -9],
    [-223, 31, 50, 54, 11, 6, -9], [12, 60, 304, 28, 11, 5, -4],
    // The seat panel pulls diagonally from the centre seam toward
    // the side gussets, with a short return fold just above each leg.
    [-193, -34, -4, -70, 12, 6, -6], [12, -69, 217, -21, 12, 6, -8],
    [-245, -12, -32, -32, 12, 5, 6], [21, -35, 167, -4, 11, 5, -5],
  ], (p, a) => {
    const rear = Math.max(0, Math.cos(a))
    const center = bell(p.x / 24) * bell((p.y + 47) / 49) * rear
    p.z += 5 * rear * bell((Math.abs(p.x) - 73) / 49) * bell((p.y + 34) / 52) - 12 * center
    p.y -= 8 * rear * bell(p.x / 90) * T.MathUtils.smoothstep(p.y, -121, -82)
    return 1 - 0.42 * center - 0.39 * bell((p.y - 72) / 33) - 0.25 * bell((p.y + 112) / 42)
  })
  const thigh = fabric('thigh', [
    [-38, 2, 2, 0], [-8, 62, 63, 0], [16, 69, 74, 0], [62, 71, 78, 2],
    [78, 74, 81, 2], [86, 77, 82, 1], [115, 77, 83, -1], [157, 81, 91, -4],
    [198, 84, 95, -5], [242, 87, 101, -4], [298, 92, 105, 3], [336, 94, 109, 6],
    [368, 92, 106, 6], [405, 82, 100, 9], [439, 70, 85, 11], [467, 1, 1, 15],
  ], 26, 13, 81, [
    [-177, 69, 68, 122, 15, 8, -13], [-77, 166, 141, 102, 12, 7, 9],
    [36, 137, 193, 85, 14, 7, -7], [-154, 164, 37, 191, 15, 5, -6],
    [-31, 254, 189, 169, 16, 5, 8], [-133, 218, -23, 306, 14, 5, -11],
    [85, 348, 199, 268, 22, 8, -18], [-166, 374, 64, 303, 21, 7, -19],
    [-199, 173, -51, 217, 15, 7, -11], [89, 292, 186, 230, 14, 5, -9],
    [-76, 312, 63, 379, 16, 6, -10], [-46, 184, 121, 131, 14, 4, 6],
  ], (p, a) => {
    // Keep the rear stretch fabric taut over the hamstrings. Ease it
    // into the hip and knee without changing either opening.
    const tension = bell((p.y - 236) / 90)
    const rear = Math.max(0, Math.cos(a))
    p.z += rear * tension * (6 - 9 * bell(p.x / 23))
    p.y += 5 * Math.sin(3 * a - p.y / 54) * tension
    return 1 + 0.18 * rear * tension - 0.39 * bell((p.y - 54) / 46) - 0.25 * bell((p.y - 423) / 62)
  })
  const shin = fabric('shin', [
    [-18, 34, 42, 0], [9, 42, 47, 0], [41, 42, 46, 4], [51, 46, 49, 4],
    [65, 49, 52, 6], [75, 49, 53, 5], [92, 51, 54, 7], [119, 48, 53, 9],
    [177, 55, 61, 10], [232, 62, 67, 12], [260, 65, 70, 11], [283, 64, 69, 9],
    [302, 64, 69, 7], [315, 66, 71, 6], [357, 63, 67, 2], [397, 66, 70, 1],
    [428, 64, 68, 0], [465, 1, 1, 0],
  ], 24, 13, 55, [
    [-130, 83, 104, 99, 9, 6, -15], [-42, 115, 137, 67, 11, 6, 4],
    [-148, 91, 31, 145, 10, 7, 3], [-45, 163, 129, 99, 13, 6, -6],
    [-116, 221, 17, 181, 14, 4, 7], [-140, 274, 100, 264, 12, 6, -12],
    [-126, 263, 77, 308, 15, 5, 9], [-106, 353, 100, 378, 11, 6, -11],
    [-143, 142, 39, 172, 12, 5, -9], [23, 231, 146, 169, 14, 6, -7],
  ], (p, a) => {
    const calf = bell((p.y - 236) / 60)
    const rear = Math.max(0, Math.cos(a))
    p.x *= 1 + 0.035 * calf - 0.04 * bell((p.y - 133) / 42)
    p.z += 7 * calf * rear
    p.y += 5 * Math.sin(2 * a + p.y / 39) * bell((p.y - 186) / 110)
    return 1 + 0.15 * rear * calf - 0.3 * bell((p.y - 40) / 30) - 0.48 * bell((p.y - 377) / 41)
  })
  return { seat, thigh, shin }
}

function vents(shield: T.BufferGeometry, direction: 1 | -1, start: number) {
  const axis: Point = [0, 0, direction]
  const molded = conformTo(shield, axis)
  const parts: T.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    for (const y of [start, start + 14]) {
      parts.push(plate([[s * 5, y, 0], [s * 32, y + 9, 0], [s * 35, y + 16, 0],
        [s * 7, y + 7, 0]], axis, [[1, -2, ink], [1, 1.8, slate], [0.86, 2, rubber]], molded))
    }
  }
  return parts
}

function kneePad() {
  const sleeve = fit(shell([
    [-112, 4, 4, 0], [-95, 43, 47, -8], [-71, 67, 60, -11],
    [-43, 77, 72, -12], [4, 79, 73, -11], [49, 76, 69, -10],
    [83, 65, 58, -5], [106, 43, 42, -4], [113, 3, 3, 0],
  ], 24), 'knee')
  const shield = plate([
    [0, 87, 0], [33, 80, 0], [53, 63, 0], [65, 36, 0], [67, 9, 0], [63, -23, 0],
    [45, -61, 0], [28, -78, 0], [0, -87, 0], [-28, -78, 0], [-45, -61, 0],
    [-63, -23, 0], [-67, 9, 0], [-65, 36, 0], [-53, 63, 0], [-33, 80, 0],
  ], [0, 0, -1], [
    [1.02, -4, rubber], [1, 3, ink], [0.96, 5, slate], [0.92, 6, graphite],
    [0.83, 8, ink], [0.66, 11, graphite], [0.43, 14, graphite], [0.2, 15, graphite],
  ], conformTo(sleeve, [0, 0, -1]))
  const parts = [sleeve, shield, ...vents(shield, -1, -34)]
  const molded = conformTo(shield, [0, 0, -1])
  for (const s of [-1, 1]) {
    const arc: Point[] = [[16, 60, 0], [31, 53, 0], [40, 43, 0], [46, 28, 0], [48, 8, 0]]
    parts.push(cord(slate, 1.2, arc.map(([x, y, z]) => molded([s * x, y, z], 0.55)), 9))
  }
  return mergeGeometries(parts)
}

function elbowPad() {
  // Roll the molded cup over the point of the elbow.
  function wrap([x, y]: Point, lift: number): Point {
    const across = x / 60, around = Math.max(0, y - 300) / 60
    const r = 61 + lift - 3 * bell((y - 288) / 38)
    const depth = r * Math.cos(across)
    return [r * Math.sin(across), Math.min(y, 300) + depth * Math.sin(around), depth * Math.cos(around)]
  }
  const cup = plate([
    [0, 193, 0], [26, 203, 0], [42, 226, 0], [53, 293, 0], [49, 338, 0],
    [37, 368, 0], [22, 389, 0], [0, 395, 0], [-22, 389, 0], [-37, 368, 0], [-49, 338, 0], [-53, 293, 0],
    [-42, 226, 0], [-26, 203, 0],
  ], [0, 0, 1], [[1, -7, ink], [0.99, 2, rubber], [0.93, 5, slate], [0.88, 6, ink],
    [0.79, 7, ink], [0.61, 8, graphite], [0.41, 10, graphite], [0.21, 11, graphite]], wrap)
  return mergeGeometries([cup, ...vents(cup, 1, 247)])
}

export function boot() {
  // Leave a flat contact patch over the platform, with a rolled toe
  // and a small arch behind the pedal. Measurements in millimetres.
  const sole = (z: number) => 12 * T.MathUtils.smoothstep(-z, 49, 109)
    + (4 + 3 * bell((z - 92) / 30)) * T.MathUtils.smoothstep(z, 52, 94)
  // Square toe box and relatively flat rubber outsole. The heel counter
  // sits behind the ankle, leaving the ball of the foot on the pedal.
  const profile: Ring[] = [
    [4, 1, 1, 38], [5, 53, 137, 37], [8, 60, 143, 37], [14, 62, 144, 37],
    [16, 61, 143, 37], [18, 63, 144, 37], [28, 62, 143, 37], [32, 61, 143, 37],
    [34, 59, 141, 37], [37, 60, 142, 37], [50, 59, 138, 40],
    [57, 58, 129, 47], [65, 57, 115, 58], [75, 55, 102, 69],
    [86, 53, 92, 77], [98, 52, 84, 84], [110, 51, 76, 89],
    [123, 50, 67, 92], [128, 48, 64, 93], [133, 44, 59, 94],
    [134, 36, 52, 94], [128, 33, 48, 94], [119, 1, 1, 94],
  ]
  const upper = shell(profile, 44, (p, a) => {
    const instep = bell((p.z - 78) / 53)
    p.x *= (1 - 0.105 * instep - 0.055 * Math.cos(a)) * (1 + 0.21 * Math.cos(a) ** 2)
    p.z += 12 * Math.sin(a) ** 2 * Math.cos(a)
    p.y += sole(p.z) * bell(p.y / 48)
    p.y -= 8 * bell((p.y - 132) / 9) * Math.max(0, Math.cos(a))
    return 1 - 0.36 * bell((p.y - 34) / 3) - 0.37 * bell((p.y - 131) / 7)
  })
  const parts = [fit(upper, 'shoe')]
  // Shallow, staggered hex lugs within the sole outline.
  for (let j = 0; j < 12; j++) {
    const z = -80 + j * 21
    const lift = sole(z)
    const half = 48 * Math.sqrt(1 - ((z - 37) / 139) ** 2)
    for (let x = j % 2 ? -33 : -44; x <= 44; x += 22) {
      if (Math.abs(x) > half - 5) continue
      const block = solid(new T.CylinderGeometry(0.0124, 0.011, 0.0075, 6), j % 3 ? '#42392f' : '#49423a')
      parts.push(block.translate(x / 1000, (lift + 3.75) / 1000, z / 1000))
    }
  }
  // Wider shoulder blocks catch the outboard pins between the hexes.
  // Keep their contact face level as the outline tapers towards the toe.
  for (const s of [-1, 1]) {
    for (const [z, x, width] of [[-43, 36, 15], [-19, 46, 13], [4, 42, 19], [20, 46, 14], [43, 39, 23]]) {
      const block = new T.BoxGeometry(width / 1000, .008, .017)
      parts.push(solid(block, '#2f2a28').translate(s * x / 1000, .004, z / 1000))
    }
  }
  // Reinforced heel wings take the scrape when the rider puts a foot down.
  for (const s of [-1, 1]) {
    const out: Point = [s, 0, 0]
    const side = conformTo(upper, out)
    parts.push(plate([[0, 39, 44], [0, 52, 86], [0, 80, 144], [0, 73, 158], [0, 51, 167], [0, 38, 156]],
      out, [[1, -2, ink], [1, 1, graphite], [.89, 2.7, '#41474a'], [.67, 3, '#363e46'], [.25, 3, '#242d36']], side))
    parts.push(plate([[0, 65, 28], [0, 79, 15], [0, 100, 21], [0, 105, 51], [0, 85, 54]],
      out, [[1, -1, ink], [1, 2, ink], [.85, 3, '#505458'], [.69, 4, graphite], [.25, 4, ink]], side))
  }
  // Cross-lacing over the curved tongue, then a broad instep retention strap.
  const instep = conformTo(upper, [0, 0.72, -0.69])
  const eyelets: Point[] = [[35, 61, -54], [35, 70, -33], [34, 81, -16], [33, 93, 0], [32, 104, 13]]
  for (const s of [-1, 1]) {
    for (const [i, [x, y, z]] of eyelets.entries()) {
      const eye = instep([s * x, y, z], 0.55)
      parts.push(solid(new T.TorusGeometry(0.0041, 0.0014, 4, 8), slate)
        .rotateX(0.93).rotateY(-s * 0.36).translate(eye[0] / 1000, eye[1] / 1000, eye[2] / 1000))
      if (!i) continue
      const [px, py, pz] = eyelets[i - 1]
      const lace = [0, 0.2, 0.5, 0.8, 1].map(t => instep([
        s * (px - (px + x) * t), py + (y - py) * t, pz + (z - pz) * t,
      ], (s > 0 ? 6.4 : 2.7) * 4 * t * (1 - t)))
      parts.push(cord('#66717a', 2.25, lace, 8))
    }
  }
  parts.push(plate([[-46, 87, 28], [-32, 100, 18], [0, 110, 15], [32, 100, 18], [46, 87, 28],
    [45, 104, 58], [31, 120, 43], [0, 120, 22], [-31, 120, 43], [-45, 104, 58]],
  [0, 0.72, -0.69], [[1, -3, ink], [1, 3, slate], [0.96, 5, ink], [0.67, 7, graphite],
    [0.38, 8, graphite], [0.16, 8, graphite]], instep))
  parts.push(cord(ink, 4, [[-10, 116, 158], [-8, 137, 161], [8, 137, 161], [10, 116, 158]]))
  return mergeGeometries(parts)
}

// The fabric pulls tight between each knuckle and rolls over the fingertip.
// Taper the last few cross sections instead of overlapping spherical joints.
function digit(path: Point[], thickness: number, finger: number) {
  const curve = new T.CatmullRomCurve3(path.map(p => V(...p).multiplyScalar(0.001)))
  const steps = 16, sides = 10
  const tube = new T.TubeGeometry(curve, steps, 1, sides)
  const { position, normal, uv } = tube.attributes
  const tint = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const p = V()
  for (let row = 0; row <= steps; row++) {
    const t = row / steps, center = curve.getPointAt(t)
    // Follow the knuckle side of the curl. The built-in tube frame
    // can start on either side depending on which hand holds the bar.
    const tangent = curve.getTangentAt(t)
    const back = V(0, -tangent.z, tangent.y).normalize()
    if (finger < 0) back.negate()
    const pad = bell((t - .34) / .12) + .67 * bell((t - .66) / .086)
    const crease = bell((t - 0.52) / 0.043)
    const tip = T.MathUtils.clamp((t - 0.89) / 0.11, 0, 1)
    const radius = thickness * (1 - 0.16 * t + 0.07 * bell((t - 0.37) / 0.1) - 0.065 * crease)
      * Math.sqrt(1 - tip * tip)
    const shade = 1 - 0.36 * crease - 0.4 * bell(t / 0.26)
    for (let i = 0; i <= sides; i++) {
      const idx = row * (sides + 1) + i
      p.fromBufferAttribute(normal, idx)
      // The two sides of the glove share the same stitched insert.
      // Leave the rubber against the grip at its original radius.
      const outside = p.dot(back)
      // Stagger the flex lines to follow each digit's bend.
      uv.setX(idx, t + (finger - 1) * .12 * t * (1 - t))
      uv.setY(idx, .5 - .5 * outside)
      const cushion = Math.max(0, outside) * pad * 2.2
      const web = .52 * Math.abs(p.x) * bell((t - .31) / .26)
      p.multiplyScalar((radius + cushion + 0.01) / 1000).add(center)
      position.setXYZ(idx, p.x, p.y, p.z)
      const press = finger === 0 ? Math.max(0, -outside) * bell((t - .74) / .13) : 0
      const light = shade * (1 - web) * (1 - .62 * press)
      tint.setXYZ(idx, light, light, light)
    }
  }
  tube.setAttribute('color', tint)
  smoothWrap(tube, sides)
  return fit(tube, 'finger')
}

export function glove(side: number) {
  // The inboard finger reaches for the lever. The others curl around
  // the 32 mm grip with the thumb opposed underneath it.
  const palm = fit(shell([
    [-19, 21, 11, 26], [-7, 38, 23, 27], [9, 44, 35, 19],
    [19, 47, 43, 12], [31, 46, 39, 10], [40, 39, 31, 12], [44, 1, 1, 13],
  ], 24, (p, a) => {
    const knuckles = Math.max(0, -Math.cos(a)) * bell((p.y - 23) / 13)
    p.z -= knuckles * (1 + 9 * Math.sin(a) ** 2)
    const ridge = Math.cos((p.x + 11) * Math.PI * 2 / 21)
    p.y += 2.5 * knuckles * ridge
    p.z -= 2 * knuckles * ridge
    return 1 - knuckles * (.16 - .12 * ridge)
  }), 'glove')
  const parts = [palm]
  const sizes = [10.7, 11.2, 10.5, 9.4]
  for (let i = 0; i < 4; i++) {
    const x = side * (i * 21 - 32)
    const finger: Point[] = i
      ? [[x, 24, -15], [x, 13, -26], [x, -7, -27], [x, -23, -12], [x - side * 2, -17 - i, 23 - i * 5]]
      : [[x, 20, -20], [x - side, 14, -48], [x - side * 2, 0, -74],
        [x - side * 4, -15, -84], [x - side * 4, -31, -81], [x - side * 6, -37, -74]]
    parts.push(digit([[x * 0.8, 25, 0], ...finger], sizes[i], i))
  }
  parts.push(digit([[-side * 27, 21, 27], [-side * 35, 14, 27], [-side * 46, -2, 19],
    [-side * 46, -27, 3], [-side * 34, -27, -12]], 13, -1))
  const back = conformTo(palm, [0, 1, 0])
  const patch = plate([[-36, 29, -8], [-17, 36, -18], [14, 36, -18], [36, 29, -8],
    [32, 34, 24], [0, 37, 37], [-32, 34, 24]], [0, 1, 0],
  [[1, -2, rubber], [1, 1.8, graphite], [.93, 2.3, slate], [.82, 2.6, ink],
    [.74, 3, lime], [.57, 3.8, lime], [.32, 4, lime]], back)
  parts.push(patch)
  const print = conformTo(patch, [0, 1, 0])
  for (const x of [-10, 0, 10]) {
    parts.push(plate([[x - 7, 0, 14], [x - 1, 0, 14], [x + 7, 0, 0], [x + 1, 0, 0]],
      [0, 1, 0], [[1, -0.45, ink], [1, 0.56, ink]], print))
  }
  return mergeGeometries(parts)
}

// Fit trim against the actual curved panel at assembly time. These rays
// stay in the garment's local coordinates and never run during animation.
function conformTo(geometry: T.BufferGeometry, direction: Point) {
  const surface = new T.Mesh(geometry)
  const axis = V(...direction).normalize()
  const ray = new T.Raycaster(V(), axis.clone().negate())
  return (point: Point, lift: number): Point => {
    const guess = V(...point).multiplyScalar(0.001)
    ray.ray.origin.copy(guess).addScaledVector(axis, 0.3)
    const hit = ray.intersectObject(surface, false)[0]
    return (hit?.point ?? guess).multiplyScalar(1000).addScaledVector(axis, lift).toArray()
  }
}

// Bevelled inset or raised plate. Each row gives the fraction of
// the outline to retain, depth in mm along the face normal, and finish.
type Bevel = [size: number, depth: number, tint: string]
function plate(points: Point[], direction: Point, bevel: Bevel[], project?: ReturnType<typeof conformTo>) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = []
  const axis = V(...direction).normalize()
  // Give fitted edges a midpoint so they can follow convex surfaces.
  const edges: T.Vector3[] = []
  for (let i = 0; i < points.length; i++) {
    const point = V(...points[i])
    edges.push(point)
    if (project) edges.push(point.clone().lerp(V(...points[(i + 1) % points.length]), 0.5))
  }
  const center = V(), n = edges.length
  function vertex(p: T.Vector3, depth: number) {
    if (project) p.fromArray(project(p.toArray(), depth))
    else p.addScaledVector(axis, depth)
    positions.push(p.x / 1000, p.y / 1000, p.z / 1000)
  }
  for (const edge of edges) center.add(edge)
  center.divideScalar(n)
  const normal = V(), p = V()
  for (let i = 0; i < n; i++) normal.add(p.crossVectors(edges[i], edges[(i + 1) % n]))
  if (normal.dot(axis) < 0) edges.reverse()
  for (const [size, depth, tint] of bevel) {
    const base = positions.length / 3
    const color = new T.Color(tint)
    for (let i = 0; i < n; i++) {
      vertex(p.lerpVectors(center, edges[i], size), depth)
      colors.push(color.r, color.g, color.b)
      if (!base) continue
      const a = base + i, b = base + (i + 1) % n
      indices.push(a - n, b - n, a, a, b - n, b)
    }
  }
  const cap = positions.length / 3
  const [, depth, tint] = bevel[bevel.length - 1]
  vertex(center, depth)
  colors.push(...new T.Color(tint).toArray())
  for (let i = 0; i < n; i++) indices.push(cap - n + i, cap - n + (i + 1) % n, cap)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return fit(g, 'molded')
}

function helmetPaint() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const c = canvas.getContext('2d')!
  function box(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function paint(color: string, path: string) {
    c.fillStyle = color
    c.fill(new Path2D(path))
  }
  box(white, 0, 0, 1024, 512)
  box(bone, 0, 0, 1024, 324)
  box(ink, 0, 200, 1024, 246)
  box(lime, 0, 195, 1024, 5)
  box(slate, 0, 219, 1024, 18)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(512, 0)
    c.scale(s, 1)
    paint(graphite, 'M0 0H142L108 52L77 123L0 149Z')
    paint(ink, 'M0 0H85L80 67L69 116L0 133Z')
    paint(slate, 'M8 0H38L18 83L0 119Z')
    paint(bone, 'M0 0H21L13 72L0 120Z')
    paint(lime, 'M98 12L127 0L87 83L76 99Z')
    paint(lime, 'M181 0H316L162 62L75 114Z M112 159L289 55L379 74L202 147L96 177Z')
    paint(graphite, 'M147 148L357 32L518 53V144L370 90Z')
    paint(ink, 'M192 156L322 122L287 129L212 158L123 177Z')
    paint(bone, 'M0 133L75 113L145 95L83 131L0 144Z')
    paint(graphite, 'M0 134L121 116L145 122L91 157L0 163Z')
    paint(lime, 'M0 157L80 149L128 134L85 156L0 165Z')
    paint(bone, 'M25 260L146 234L223 242L140 250Z')
    paint(lime, 'M120 265L240 236L190 257Z')
    paint(graphite, 'M79 390L211 338L267 339L91 416Z')
    paint(lime, 'M118 395L193 360L241 354L164 391Z')
    c.restore()
  }
  // Jacquard goggle strap. The centre mark matches the jersey and waistband.
  box(lime, 0, 341, 1024, 5)
  box(lime, 0, 418, 1024, 4)
  box(rubber, 0, 351, 1024, 3)
  box(rubber, 0, 409, 1024, 3)
  c.save()
  c.translate(512, 382)
  c.scale(1.7, 2.55)
  paint(lime, 'M-18 6L-11 -6H-3L-10 6Z M-7 6L0 -6H8L1 6Z M4 6L11 -6H19L12 6Z')
  c.restore()
  for (let i = 0; i < 1024; i += 3) box('#080d1842', i, 337, 1, 92)
  for (let i = 0; i < 92; i += 4) box('#fbfaeb13', 0, 337 + i, 1024, 1)
  for (const s of [-1, 1]) {
    const fold = 512 + 99 * s
    box('#06070988', fold - 14, 337, 28, 91)
    box('#eee7dd29', fold - 8, 342, 14, 78)
    for (let i = 0; i < 17; i++) box('#d2d5d055', fold + 25 * s, 342 + 4.7 * i, 1, 3)
  }
  // Dust caught along the binding and a few larger flecks on the shell.
  // Keep the rear of the strap clear over the woven bars.
  let seed = 3571
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0
    return seed / 4294967296
  }
  // Dry powder blown up by the rear tire, heaviest below the crown.
  c.save()
  c.translate(487, 179)
  c.scale(1, .49)
  const dust = c.createRadialGradient(0, 0, 7, 0, 0, 170)
  dust.addColorStop(0, '#9d734539')
  dust.addColorStop(.55, '#a4866220')
  dust.addColorStop(1, '#91775800')
  c.fillStyle = dust
  c.fillRect(-170, -170, 340, 340)
  c.restore()
  for (let i = 0; i < 1700; i++) {
    const x = 512 + 460 * (random() - random())
    const y = (i % 3 ? 190 : 429) - random() ** 2 * (i % 3 ? 152 : 48)
    if (y > 340 && Math.abs(x - 512) < 42) continue
    const r = .4 + 1.57 * random() ** 5
    c.fillStyle = random() < .52 ? '#512f1967' : '#dfa77460'
    c.beginPath()
    c.ellipse(x, y, r, r * 1.6, (512 - x) * .003, 0, Math.PI * 2)
    c.fill()
  }
  // A narrow perforated swatch for the floors of the exhaust channels.
  box('#919ca0', 16, 450, 160, 62)
  for (let y = 450; y < 512; y += 5) {
    for (let x = 16 + y % 2 * 3; x < 176; x += 6) box('#2d3237', x, y, 5, 4)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

function helmetUV(g: T.BufferGeometry, y: number, height: number) {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (y + height * (1 - uv.getY(i))) / 512)
  return g
}

// Build the exhausts from the actual cut edges of the crown. The vent
// walls step back into the EPS, so the openings have depth in a turn.
function crownShell(gear: T.BufferGeometry[]) {
  const sides = 80, stride = sides + 1
  const profile: Ring[] = [
    [-115, 2, 2, -17], [-106, 82, 100, -16], [-99, 104, 126, -12], [-89, 121, 140, -7],
    [-82, 129, 150, -6], [-66, 136, 159, -5], [-58, 139, 162, -4], [-49, 142, 168, -2],
    [-45, 144, 168, -2], [-40, 144, 167, -2], [-15, 145, 169, -1], [8, 145, 170, -1],
    [13, 146, 174, -1], [18, 147, 174, -1], [29, 145, 170, -1], [40, 143, 167, -1],
    [55, 140, 163, -2], [67, 136, 158, -3], [81, 129, 150, -4], [92, 121, 141, -5],
    [103, 111, 132, -5], [116, 98, 116, -6], [127, 83, 100, -6], [136, 69, 82, -7],
    [143, 52, 65, -8], [148, 34, 43, -9], [151, 15, 20, -10], [152, 0.5, 0.5, -10],
  ]
  const dome = shell(profile, sides, (p, a) => {
    // Raised rails flank the two long channels and roll into the trailing
    // edge. Keep the strap bed and the visor mounts on the original form.
    const crown = bell((p.y - 90) / 56) * (1 - T.MathUtils.smoothstep(p.y, 127, 152))
    const angle = Math.abs(a)
    const ridge = 11 * bell((angle - 0.56) / 0.115) + 6 * bell(a / 0.09)
      - 5 * bell((angle - 0.23) / 0.15) + 5 * bell((angle - 1.08) / 0.12)
    p.z += crown * ridge * Math.cos(a)
    p.x += crown * ridge * Math.sin(a)
    p.z -= 26 * Math.tanh((p.y - 68) / 38) * bell((angle - 1.11) / 0.48) * crown
    p.z += 19 * bell((p.y - 39) / 16) * Math.max(0, Math.cos(a)) ** 4
    p.z += 36 * bell((p.y + 21) / 69) * Math.max(0, -Math.cos(a)) ** 3
    p.y += 12 * Math.cos(a * 2) * bell((p.y + 95) / 45)
    return 1 - 0.34 * bell((p.y + 41) / 15) - 0.38 * bell((p.y - 9) / 14)
      - crown * 0.2 * bell((angle - 0.23) / 0.15)
  })
  const { position } = dome.attributes, faces = dome.index!
  const missing = new Set<number>()
  for (const s of [-1, 1]) {
    for (const [start, end, low, high] of [
      [3, 7, 4, 5], [1, 6, 12, 15], [2, 6, 16, 22], [9, 12, 15, 19],
      [16, 19, 17, 21], [27, 31, 20, 23],
    ]) {
      const col = sides / 2 + (s > 0 ? start : -end)
      const right = col + end - start
      const edge: number[] = []
      for (let j = low; j < high; j++) {
        for (let i = col; i < right; i++) missing.add(j * stride + i)
      }
      for (let i = col; i < right; i++) edge.push(low * stride + i)
      for (let j = low; j < high; j++) edge.push(j * stride + right)
      for (let i = right; i > col; i--) edge.push(high * stride + i)
      for (let j = high; j > low; j--) edge.push(j * stride + col)
      const normal = V()
      const outline = edge.map((k, i): Point => {
        const p = V().fromBufferAttribute(position, k)
        if ((k % stride === col || k % stride === right) && (k < (low + 1) * stride || k >= high * stride)) {
          const next = V().fromBufferAttribute(position, edge[(i + 1) % edge.length])
          const prev = V().fromBufferAttribute(position, edge[(i + edge.length - 1) % edge.length])
          p.lerp(prev.lerp(next, 0.5), 0.57)
          position.setXYZ(k, p.x, p.y, p.z)
        }
        normal.add(p)
        return p.multiplyScalar(1000).toArray()
      })
      const vent = plate(outline, normal.toArray(), [
        [1, 0, ink], [.96, 1.2, '#616969'], [.89, 1.5, graphite], [0.85, -1, ink],
        [0.74, -10, rubber], [0.71, -11, '#38444f'],
      ])
      const pos = vent.attributes.position
      const center = V().fromBufferAttribute(pos, pos.count - 1)
      const across = V().crossVectors(up, normal).normalize()
      const along = V().crossVectors(normal, across).normalize()
      // Map both lower rings into the mesh swatch. Interpolation across
      // the solid wall ends in the dark recess, clear of the perforations.
      for (let i = pos.count - 2 * edge.length - 1; i < pos.count; i++) {
        const d = V().fromBufferAttribute(pos, i).sub(center)
        vent.attributes.uv.setXY(i, (96 + 950 * across.dot(d)) / 1024, (31 + 540 * along.dot(d)) / 512)
      }
      gear.push(vent)
      // Bridge the long slots under the lip with a low, swept vane.
      if (low === 16 && high === 22) {
        const corner = (row: number, column: number, t: number): Point =>
          V().fromBufferAttribute(position, row * stride + column)
            .lerp(V().fromBufferAttribute(position, (row + 1) * stride + column), t)
            .multiplyScalar(1000).toArray()
        const inner = s > 0 ? col : right
        const outer = s > 0 ? right : col
        gear.push(plate([
          corner(18, inner, 0), corner(19, outer, 0.1),
          corner(19, outer, 0.65), corner(18, inner, 0.55),
        ], normal.toArray(), [[1, -8, rubber], [1, -2, graphite], [0.82, -1, '#4c5865']]))
      }
    }
  }
  const keep: number[] = []
  for (let i = 0; i < faces.count; i += 6) {
    if (!missing.has(faces.getX(i))) for (let j = 0; j < 6; j++) keep.push(faces.getX(i + j))
  }
  dome.setIndex(keep)
  smoothWrap(dome, sides)
  return helmetUV(dome, 0, 312)
}

function goggles() {
  const outline: Point[] = [
    [-128, 27, -194], [-113, 47, -194], [-58, 57, -194], [0, 58, -194],
    [58, 57, -194], [113, 47, -194], [128, 27, -194], [129, -19, -194],
    [111, -42, -194], [57, -55, -194], [36, -52, -194], [14, -34, -194],
    [0, -31, -194], [-14, -34, -194], [-36, -52, -194], [-57, -55, -194],
    [-111, -42, -194], [-129, -19, -194],
  ]
  const frame: Bevel[] = [
    [1.02, -32, rubber], [1.06, -19, graphite], [1.05, -15, rubber],
    [1.04, -12, ink], [1.03, -4, graphite], [1, 0, lime],
    [0.96, 3, lime], [0.92, 4, ink], [0.87, 3, rubber],
  ]
  const lens = plate(outline, [0, 0, -1], [
    ...frame, [0.85, 9, slate], [0.8, 10, white], [0.6, 10, white], [0.28, 10, white],
  ])
  const { position, normal, uv, color } = lens.attributes
  const glass = frame.length * outline.length
  const wrap = 5.9, bow = 3.6
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    const curve = i < glass ? 5.6 * x * x + 1.45 * y * y : wrap * x * x + bow * y * y
    position.setZ(i, position.getZ(i) + curve)
  }
  lens.computeVertexNormals()
  // The blue mirror rolls towards violet at the bottom. Leave moving
  // highlights to the scene reflections and keep the nose curvature smooth.
  const n = V(), tint = new T.Color()
  const base = new T.Color('#514192'), middle = new T.Color('#23add4'), top = new T.Color('#b1ddee')
  for (let i = glass; i < position.count; i++) {
    const y = position.getY(i)
    n.set(2 * wrap * position.getX(i), 2 * bow * y, -1).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    tint.lerpColors(base, middle, T.MathUtils.smoothstep(y, -0.045, 0.006))
      .lerp(top, T.MathUtils.smoothstep(y, 0.006, 0.046))
    if (i < glass + outline.length) tint.multiplyScalar(0.22)
    color.setXYZ(i, tint.r, tint.g, tint.b)
    uv.setXY(i, 15 / 16, 1 / 16)
  }
  return lens
}

function headgear() {
  const strap = helmetUV(shell([
    [-39, 144, 168, -2], [-37, 149, 175, -1], [-34, 151, 177, -1],
    [3, 152, 178, -1], [6, 150, 176, -1], [8, 146, 170, -1],
  ], 48, (p, a) => {
    const seam = bell((Math.abs(a) - 0.62) / 0.065)
    const fold = 4.5 * seam - 2.4 * bell((Math.abs(Math.abs(a) - .62) - .07) / .032)
    p.z += Math.cos(a) * fold
    p.x += Math.sin(a) * fold
    p.y += 11 * (1 - Math.cos(a))
    p.z += 36 * Math.max(0, -Math.cos(a)) ** 3
    return 1 - 0.52 * seam
  }), 334, 96)
  const liner = fit(shell([
    [-144, 1, 1, -70, rubber], [-134, 68, 73, -64, rubber], [-104, 102, 115, -57, ink],
    [-67, 111, 131, -46, ink], [-37, 116, 133, -44, graphite], [-7, 113, 122, -34, rubber],
  ], 20, (p, a) => {
    p.z -= 17 * Math.max(0, -Math.cos(a)) ** 20 * bell((p.y + 50) / 32)
    return 0.62
  }))
  // Rolled lower gasket follows the shell cut, above the articulated nape.
  const gasket = fit(shell([
    [-109, 69, 87, -13, rubber], [-111, 79, 102, -12, ink],
    [-108, 90, 114, -12, graphite], [-104, 101, 125, -12, '#404850'],
    [-101, 105, 128, -12, ink], [-98, 108, 131, -12, rubber], [-94, 109, 131, -12, rubber],
  ], 36, (p, a) => {
    p.y += 12 * Math.cos(a * 2) * bell((p.y + 95) / 45)
    return 1 - 0.36 * bell((Math.abs(a) - 0.83) / 0.15)
  }))
  const gear = [strap, liner, gasket]
  const crown = crownShell(gear)
  // Downturned sides and a graphite underside on the swept, moulded peak.
  const peak = fit(shell([
    [62, 0.1, 0.1, -184, rubber], [62, 42, 33, -184, rubber], [62, 83, 70, -184, rubber],
    [62, 112, 89, -184, rubber], [63, 136, 108, -184, rubber], [65, 145, 112, -184, ink],
    [68, 148, 115, -184, graphite], [70, 148, 115, -184, lime], [73, 145, 113, -184, lime],
    [75, 136, 106, -184, lime], [75.5, 134, 104, -184, graphite],
    [78, 104, 87, -184, graphite], [79, 65, 54, -184, ink],
    [79, 37, 29, -184, ink], [79, 0.1, 0.1, -184, ink],
  ], 36, (p, a) => {
    const x = Math.abs(p.x)
    p.x *= 1 + 0.13 * Math.cos(a) ** 2
    p.y += 12 - 40 * (x / 148) ** 2 + 0.067 * (-p.z - 184) + 9 * bell((x - 69) / 18)
    p.z += (14 * bell(p.x / 38) - 11 * bell((x - 73) / 29)) * Math.max(0, (-p.z - 184) / 115)
    return 1
  }))
  const jaw = fit(shell([
    [-163, 3, 2, -153, rubber], [-159, 77, 56, -161, rubber], [-152, 94, 75, -155, graphite],
    [-145, 104, 85, -149, ink], [-141, 107, 88, -146, lime], [-137, 110, 91, -144, ink],
    [-111, 126, 106, -130, graphite], [-83, 131, 110, -119, graphite],
    [-73, 128, 106, -119, ink], [-69, 116, 98, -117, rubber], [-72, 2, 2, -117, rubber],
  ], 40, (p, a) => {
    p.y += 8 + 0.22 * (p.z + 121) + 10 * Math.abs(p.x) / 131
    p.z += 4 * Math.cos(3 * a) * Math.min(1, Math.abs(p.x) / 60)
    return 1
  }))
  const parts = [crown, peak, goggles(), jaw]
  gear.push(plate([[-53, -103, -226], [-34, -139, -237], [-19, -148, -237],
    [19, -148, -237], [34, -139, -237], [53, -103, -226], [0, -88, -226]], [0, 0, -1],
  [[1.05, -15, graphite], [1, 5, slate], [0.94, 8, ink], [0.78, 6, rubber]]))
  for (const s of [-1, 1]) {
    const side: Point = [s, 0, 0]
    const cheek: Point[] = [
      [s * 113, -94, 46], [s * 126, -55, 64], [s * 136, -27, 34],
      [s * 138, -16, -65], [s * 129, -45, -102], [s * 110, -58, -153],
      [s * 80, -88, -195], [s * 88, -122, -172], [s * 125, -101, -44],
    ]
    const chinBar = plate(cheek, side, [
      [1, -18, rubber], [1, 4, ink], [0.97, 8, graphite], [0.92, 12, bone],
      [0.84, 15, bone], [0.81, 16, ink], [0.7, 20, graphite], [0.54, 21, slate],
    ])
    parts.push(chinBar, plate(cheek, [-s, 0, 0], [[1, 18, rubber]]))
    const cheekSurface = conformTo(chinBar, side)
    // The recessed intake, dividing rib and the strap anchor follow the
    // curve of the cheek instead of sitting in one plane alongside the jaw.
    gear.push(plate([
      [s * 137, -53, -20], [s * 137, -44, -58], [s * 128, -62, -107],
      [s * 108, -92, -149], [s * 116, -90, -104], [s * 130, -75, -59],
    ], side, [[1, -2, ink], [0.97, 5, '#657580'], [0.9, 6, ink], [0.74, 3, rubber]], cheekSurface))
    parts.push(plate([
      [s * 134, -50, -70], [s * 131, -52, -82], [s * 121, -91, -108], [s * 123, -87, -95],
    ], side, [[1, 1, graphite], [0.91, 8, graphite], [0.69, 9, lime]], cheekSurface))
    const center = cheekSurface([s * 135, -58, 9], 0)
    const anchor = Array.from({ length: 12 }, (_, i): Point => {
      const a = i * Math.PI / 6
      return [center[0], center[1] + 13 * Math.sin(a), center[2] + 13 * Math.cos(a)]
    })
    parts.push(plate(anchor, side, [
      [1, -4, rubber], [1, 3, ink], [0.7, 4, slate], [0.54, 5, '#b0b9bd'], [0.32, 4, ink],
    ]))
    const fin: Point[] = [
      [s * 131, 66, -84], [s * 145, 59, -41], [s * 144, 27, -29], [s * 141, 16, -63],
      [s * 136, 19, -121], [s * 138, 41, -165], [s * 126, 54, -184],
    ]
    parts.push(plate(fin, side, [[1, -8, rubber], [1, 6, graphite], [0.93, 9, lime], [0.83, 11, ink]]))
    parts.push(plate(fin, [-s, 0, 0], [[1, 8, rubber]]))
    for (const [r, x, tint] of [[15, 152, rubber], [11, 156, '#92a0a8'], [5, 159, ink]] as const) {
      parts.push(solid(new T.CylinderGeometry(r, r, 5, r === 5 ? 6 : 12), tint).rotateZ(Math.PI / 2)
        .translate(s * x, 39, -53).scale(0.001, 0.001, 0.001))
    }
    // Flattened goggle adjusters sit across the woven strap at the temples.
    for (const t of [0.56, 0.62, 0.68]) {
      const x = Math.sin(t) * s, z = Math.cos(t)
      const center = t === .62
      gear.push(solid(new T.CapsuleGeometry(0.0037, 0.043, 3, 8), center ? rubber : slate)
        .translate(0.153 * x, -0.013, (center ? .173 : .178) * z - 0.001))
    }
    for (const y of [-36, 10]) {
      gear.push(solid(new T.CapsuleGeometry(0.0038, 0.021, 3, 8), slate)
        .rotateZ(Math.PI / 2).rotateY(s * 0.67).translate(s * 0.089, y / 1000, 0.144))
    }
    for (const x of [10, 24]) {
      gear.push(cord(graphite, 2, [[s * x, -99, -233], [s * (x - 4), -121, -240],
        [s * (x - 7), -139, -243]], 4))
    }
  }
  const map = helmetPaint()
  // Green stores roughness, blue stores metalness. One texel in the
  // unprinted lower right corner gives the goggles a mirrored coating.
  const swatches = new Uint8Array(8 * 8 * 4)
  for (let i = 0; i < swatches.length; i += 4) swatches.set([0, 77, 33, 255], i)
  swatches.set([0, 18, 227, 255], 7 * 4)
  const coating = new T.DataTexture(swatches, 8, 8)
  coating.needsUpdate = true
  return {
    crown: mergeGeometries(parts), gear: mergeGeometries(gear),
    finish: new T.MeshPhysicalMaterial({ map, vertexColors: true, roughnessMap: coating, metalnessMap: coating, metalness: 1,
      clearcoat: 0.65, clearcoatRoughness: 0.16 }),
    trim: new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.73, metalness: 0.05 }),
  }
}

// Reuse scratch vectors across all four solves in a frame.
const axis = V()
// The two pinned endpoints and a preferred bend direction define the
// joint plane. Keep a small bend near full extension to avoid flipping.
function joint(origin: T.Vector3, end: T.Vector3, pole: T.Vector3, upper: number, lower: number) {
  axis.subVectors(end, origin)
  const distance = Math.max(0.001, axis.length())
  axis.divideScalar(distance)
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
  const bend = Math.sqrt(Math.max(0.001, upper * upper - along * along))
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  return pole.multiplyScalar(bend).add(origin).addScaledVector(axis, along)
}

function bonePose(mesh: T.Mesh, base: T.Vector3, tip: T.Vector3, length: number) {
  axis.subVectors(tip, base)
  mesh.position.copy(base)
  mesh.scale.y = axis.length() / length
  mesh.quaternion.setFromUnitVectors(up, axis.normalize())
}

// Body inertia is visual only. Follow the frame with short, independent
// response times for leg extension, weight transfer and the rider's gaze.
// Reset the filters at a cut so a recovery never carries the old pose.
export function riderResponse() {
  let load = 0, pitch = 0, height = 0, roll = 0, gaze = 0, horizon = 0
  return (p: Pose, saddleY: number, tilt: number, dt: number, snap: boolean) => {
    const pressure = Math.min(1, p.impact * 0.22 + Math.max(0, p.front + p.rear - 0.11) * 2)
    const turn = T.MathUtils.clamp(0.63 * tilt + 1.3 * p.steerAngle - 0.3 * p.slipAngle, -0.8, 0.8)
    const outside = T.MathUtils.smoothstep(Math.abs(tilt), 0.28, 0.64)
    const cant = tilt * (0.47 - 0.22 * outside)
    load = snap ? pressure : T.MathUtils.damp(load, pressure, 15, dt)
    pitch = snap ? p.axlePitch : T.MathUtils.damp(pitch, p.axlePitch, 17, dt)
    height = snap ? saddleY : T.MathUtils.damp(height, saddleY, 20, dt)
    roll = snap ? tilt : T.MathUtils.damp(roll, tilt, 19, dt)
    gaze = snap ? turn : T.MathUtils.damp(gaze, turn, 22, dt)
    horizon = snap ? cant : T.MathUtils.damp(horizon, cant, 16, dt)

    // Limit reach across abrupt steps. Let the legs extend into a dip
    // and move the hips aft as the bike pitches down.
    const level = 0.14 * Math.tanh((pitch - p.axlePitch) * 6.5)
    const extend = 0.045 * Math.tanh((height - saddleY) * 17)
    const shift = 0.21 * Math.tanh((tilt - roll) * 5)
    return { load, level, extend, shift, turn, outside, gaze, horizon }
  }
}

// The tread is in the spindle's local frame. The toes turn out while
// the sole follows the platform as the rider drops a heel.
export function placeBoot(shoe: T.Mesh, pedal: T.Mesh, side: number) {
  shoe.rotation.set(pedal.rotation.x, -0.045 * side, 0)
  shoe.position.set(0, 0.009, 0).applyQuaternion(pedal.quaternion).add(pedal.position)
}

// Both hands keep their curl around the grips as the fork compresses.
// The bar rotation includes both steering and the pitch of the frame.
export function placeGlove(mesh: T.Mesh, position: T.Vector3, orientation: T.Quaternion, side: number) {
  mesh.position.copy(position)
  mesh.rotation.set(-.32, 0, -side * .1)
  mesh.quaternion.premultiply(orientation)
}

export function athlete(parent: T.Group, deposit: T.IUniform<number>) {
  const textile = racewear(deposit)
  // One mesh per articulated piece. Static details share a single draw.
  function attach(geometry: T.BufferGeometry, material: T.Material = textile) {
    const part = new T.Mesh(geometry, material)
    part.castShadow = true
    part.receiveShadow = true
    parent.add(part)
    return part
  }
  const clothes = { ...trousers(), ...sleeves(), guard: kneePad(), boot: boot() }
  const helmet = headgear()
  const torso = attach(jersey())
  const pelvis = attach(clothes.seat)
  const crown = attach(helmet.crown, helmet.finish)
  const trim = attach(helmet.gear, helmet.trim)
  const neck = attach(neckline())
  const limbs = [-1, 1].map(side => ({
    side, thigh: attach(clothes.thigh), shin: attach(clothes.shin), guard: attach(clothes.guard), shoe: attach(clothes.boot),
    sleeve: attach(clothes.sleeve), arm: attach(clothes.forearm(side)), glove: attach(glove(side)),
  }))
  const pivot = V(), elbow = V(), ankle = V(), socket = V(), knee = V()
  const chest = (x: number, y: number) =>
    pivot.set(x, y, 0).applyQuaternion(torso.quaternion).add(torso.position)

  const respond = riderResponse()
  return (p: Pose, grips: { hands: T.Vector3[], orientation: T.Quaternion }, pedals: T.Mesh[],
    saddle: T.Vector3, tilt: number, dt: number, snap: boolean) => {
    const { load, level, extend, shift, turn, outside, gaze, horizon } = respond(p, saddle.y, tilt, dt, snap)
    const cadence = p.cadence
    const pump = p.charge
    const fold = p.tuck * (0.26 - cadence * 0.08) + pump * 0.12 + load * 0.09
    const stroke = (pedals[1].position.y - pedals[0].position.y) * cadence
    // Hips hover above the saddle. The body stays more upright than the
    // chassis, looks through the corner and shifts aft under braking.
    const hip = pelvis.position.copy(saddle)
    hip.x += stroke * 0.047 - 0.42 * shift - (0.052 + 0.05 * outside) * tilt
    hip.y += Math.max(0.121, 0.207 + extend - 0.051 * p.tuck - 0.061 * pump - 0.036 * load - 0.025 * cadence)
    hip.z += 0.60 * level - 0.052 + p.tuck * 0.065 + 0.102 * p.braking + pump * 0.057 - 0.10 * p.weight
    pelvis.rotation.set(0.58 * level - 0.28 - fold * 0.5, -turn * 0.15, tilt * 0.09 + shift * 0.42 + stroke * 0.14)
    torso.position.copy(hip).y += 0.021
    const backRoll = shift * 0.68 + tilt * (0.26 + 0.18 * outside) + stroke * 0.07
    // Keep the bars in reach as the hips slide behind the saddle.
    torso.rotation.set(level - 0.73 - fold + 0.12 * p.weight, -turn * 0.31, backRoll, 'ZXY')
    const collar = chest(0, 0.495)
    crown.position.set(gaze * 0.053 - tilt * 0.041 - 0.065 * shift, 0.168 - 0.055 * fold, -0.116 - 0.074 * fold).add(collar)
    crown.rotation.set(0.82 * level - 0.12 - p.pitch * 0.43 - fold * 0.12, -gaze * 0.78, tilt - horizon, 'ZXY')
    trim.position.copy(crown.position)
    trim.quaternion.copy(crown.quaternion)
    neck.position.lerpVectors(collar, crown.position, 0.45)
    neck.quaternion.setFromUnitVectors(up, axis.subVectors(crown.position, collar).normalize())

    limbs.forEach(({ side, thigh, shin, guard, shoe, sleeve, arm, glove }, i) => {
      const hand = grips.hands[i], pedal = pedals[i]
      const shoulder = chest(side * 0.19, 0.435)
      joint(shoulder, hand, elbow.set(side * (1.22 + load * 0.35), -0.33 + load * 0.24, 1.05 + p.tuck * 0.4), 0.31, 0.305)
      bonePose(sleeve, elbow, shoulder, 0.31)
      bonePose(arm, hand, elbow, 0.305)
      placeGlove(glove, hand, grips.orientation, side)
      pedal.rotation.x = -0.025 + p.tuck * 0.085 + p.braking * 0.19 - stroke * side * 0.45
      placeBoot(shoe, pedal, side)
      ankle.set(0, 0.096, 0.092).applyQuaternion(shoe.quaternion).add(shoe.position)
      socket.set(side * 0.09, -0.016, 0).applyQuaternion(pelvis.quaternion).add(hip)
      joint(socket, ankle, knee.set(side * (0.21 + pump * 0.09) + turn * 0.17, 0, -1), 0.434, 0.42)
      bonePose(thigh, knee, socket, 0.434)
      bonePose(shin, ankle, knee, 0.42)
      guard.position.copy(knee)
      guard.quaternion.slerpQuaternions(thigh.quaternion, shin.quaternion, 0.5)
    })
  }
}
