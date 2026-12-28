// Original Flow/Grit racewear. One mipmapped pattern sheet for the cut pieces.
// The UV split faces forward, keeping the back and race number continuous.
import * as T from 'three'
import { sequence } from './forest-textures'

export const ink = '#151c25', graphite = '#2d3843', slate = '#43505a'
export const bone = '#eeece3', lime = '#c3f731', rubber = '#0b1015'
const thread = '#73808b', dark = '#202932'
const width = 2048, height = 1088, border = 10
const cuts = {
  jersey: [0, 0, 1024, 512], sleeve: [1024, 0, 512, 512], forearm: [1536, 0, 512, 512],
  seat: [0, 512, 1024, 256], thigh: [1024, 512, 512, 512], shin: [1536, 512, 512, 512],
  shoe: [0, 768, 512, 256], glove: [512, 768, 256, 256], knee: [768, 768, 256, 256],
  finger: [0, 1024, 160, 64],
} as const
export type Cut = keyof typeof cuts

export function fit(g: T.BufferGeometry, cut?: Cut | 'molded') {
  const uv = g.attributes.uv
  // Two finishes share the white strip below the printed patterns.
  if (!cut || cut === 'molded') {
    const u = cut === 'molded' ? 0.75 : 0.5
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u, 32 / height)
    return g
  }
  const [x, y, w, h] = cuts[cut]
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i)
    uv.setXY(i, (x + border + u * (w - 2 * border)) / width, 1 - (y + border + v * (h - 2 * border)) / height)
  }
  return g
}

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}

type Brush = CanvasRenderingContext2D
function rect(c: Brush, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

function fill(c: Brush, color: string, path: string) {
  c.fillStyle = color
  c.fill(new Path2D(path), 'evenodd')
}

function line(c: Brush, color: string, path: string, size: number, dash: number[] = []) {
  c.strokeStyle = color
  c.lineWidth = size
  c.setLineDash(dash)
  c.stroke(new Path2D(path))
}

function badge(c: Brush, x: number, y: number, size: number, tint: string) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  fill(c, tint, 'M-17 6L-10 -6H-3L-10 6Z M-7 6L0 -6H7L0 6Z M3 6L10 -6H17L10 6Z')
  c.restore()
}

// Fiber highlights and the relief of each knit loop fade into the mip chain.
// The large folds live in the mesh, so they still catch light at chase distance.
function knit(raised: boolean) {
  const tile = surface(192, 192)
  if (raised) rect(tile, '#898989', 0, 0, 192, 192)
  for (let y = 0; y < 192; y += 4) {
    for (let x = y % 8 ? 2 : 0; x < 192; x += 4) {
      const fleck = Math.sin((x + 119) * (y + 73)) * 0.5 + 0.5
      tile.globalAlpha = 0.55 + 0.45 * fleck
      rect(tile, raised ? '#3b3b3b' : '#0c162436', x, y, 1.35, 1.75)
      rect(tile, raised ? '#bfbfbf' : '#ffffff1a', x + 1.4, y + 1, 0.95, 1.75)
      rect(tile, raised ? '#767676' : '#101b2220', x + 1.05, y + 2.5, 1.65, 0.65)
    }
  }
  return tile.canvas
}

function paint(c: Brush, relief: Brush, cut: Cut) {
  const [x, y, w, h] = cuts[cut]
  const charts = [c, relief]
  for (const ctx of charts) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.translate(x + border, y + border)
    ctx.scale((w - 2 * border) / w, (h - 2 * border) / h)
  }
  // Overlock with a compressed valley flanked by two rows of topstitching.
  function seam(path: string, weight = 1) {
    line(c, '#040d1940', path, 5 * weight)
    line(c, '#e1e0d84d', path, 3.5 * weight, [3, 2])
    line(c, '#081224ab', path, 1.65 * weight)
    line(relief, '#d8d8d8', path, 5 * weight)
    line(relief, '#292929', path, 1.85 * weight)
  }
  function panels(draw: () => void) {
    for (const s of [-1, 1]) {
      for (const ctx of charts) {
        ctx.save()
        ctx.translate(w / 2, 0)
        ctx.scale(s, 1)
      }
      draw()
      for (const ctx of charts) ctx.restore()
    }
  }
  function band(tint: string, start: number, extent: number) {
    rect(c, tint, -20, start, w + 40, extent)
  }
  function rib(start: number, extent: number) {
    for (let row = start; row < start + extent; row += 5) {
      band('#050f1959', row, 2.4)
      rect(relief, '#414141', -20, row, w + 40, 2)
    }
  }
  band(graphite, -20, h + 40)
  switch (cut) {
    case 'jersey': {
      band(bone, -20, 560)
      band(ink, -20, 105)
      panels(() => {
        const side = 'M0 86Q108 93 158 168C150 242 125 338 141 456L293 456L352 78L128 19Z'
        fill(c, graphite, side)
        fill(c, dark, 'M173 80L276 56L245 263L138 384Q134 313 155 220Z')
        // Raglan shoulder insert, backed by stretch mesh at the armhole.
        fill(c, slate, 'M92 29Q179 44 254 62L160 87Q129 52 92 29Z')
        fill(c, dark, 'M97 31Q146 44 209 88L179 106Q130 52 97 31Z')
        fill(c, lime, 'M119 411L189 341L268 221L249 300L117 425Z M163 86L239 62L183 96Z')
        fill(c, slate, 'M142 395L249 309L241 329L143 406Z')
        fill(c, '#42505d90', 'M146 318Q154 249 162 185L204 223L149 338Z')
        seam('M155 178Q184 205 207 221L145 351', 0.83)
        seam('M0 86Q108 93 158 168C150 242 125 338 141 456')
        seam('M75 23Q152 72 206 155Q238 185 316 210')
        line(c, '#b2b9bb8a', 'M76 34Q139 76 185 138', 2, [4, 2])
        // Double topstitch on the stretch panels under the arms.
        line(c, '#a5acb078', 'M161 179Q146 241 144 312T148 417', 2, [3, 3])
        line(c, '#2c384946', 'M11 94Q103 101 149 166', 1.7, [3, 2])
        seam('M316 210Q252 313 262 460')
        fill(c, graphite, 'M299 71L371 56Q385 112 337 231L289 368L248 441Z')
        fill(c, dark, 'M335 80L383 47Q416 87 531 80V112Q400 114 337 187Z')
        fill(c, lime, 'M349 93L372 126L343 181L360 130Z')
        seam('M321 218Q370 108 469 110H527 M325 236L272 393')
      })
      band(ink, 433, 99)
      band(lime, 429, 7)
      band(slate, 442, 3)
      seam('M-10 455H1040 M-10 491H1040')
      rib(7, 31)
      seam('M-10 43H1040')
      // Printed directly on the knit. Keep the counters open in a deep tuck.
      c.save()
      c.transform(0.978, 0, -0.068, 1, 407, 136)
      const digits = 'M0 18L17 0H93L109 18V162L92 181H16L0 164Z M36 33V148H73V33Z M120 0H224V35L164 181H123L185 35H120Z'
      fill(c, ink, digits)
      line(c, '#343f49', digits, 1.9)
      fill(c, lime, 'M121 43H171L166 53H121Z')
      fill(c, slate, 'M0 154L36 130V138L0 162Z M135 155L176 145L173 152L132 162Z')
      c.restore()
      c.save()
      c.transform(0.22, 0, -0.015, 0.22, 56, 147)
      fill(c, ink, digits)
      c.restore()
      badge(c, 939, 165, 1.5, graphite)
      badge(c, 512, 108, 1.35, ink)
      line(c, graphite, 'M463 341H499 M525 341H561', 2.4)
      rect(c, lime, 505, 338, 14, 6)
      rect(c, ink, 623, 468, 53, 20)
      badge(c, 649, 478, 0.93, bone)
      break
    }
    case 'sleeve':
      band(bone, 155, 221)
      band(ink, 316, 224)
      band(lime, 348, 38)
      band(lime, 392, 4)
      panels(() => {
        fill(c, graphite, 'M0 0H272V310L199 285L145 191L0 155Z')
        fill(c, dark, 'M0 123L111 128L175 78L235 38L272 55V310L199 285L145 191L0 155Z')
        fill(c, slate, 'M0 133L124 141L182 217L117 167Z')
        fill(c, lime, 'M0 141L112 153L152 184L107 160Z')
        seam('M0 142C119 158 159 188 204 288L236 462')
        line(c, '#353e4980', 'M0 163Q88 164 148 206L196 288', 1.8, [3, 2])
      })
      for (const side of [-1, 1]) badge(c, w / 2 + side * 91, 101, 1.57, '#d6d6cd')
      seam('M-14 312H526 M-14 404H526')
      rib(411, 48)
      break
    case 'forearm':
      band(ink, -20, 192)
      band(dark, 175, 185)
      panels(() => {
        fill(c, graphite, 'M0 178L136 121L169 294L113 388L0 410Z')
        seam('M0 176L139 119L169 294L111 389')
        fill(c, slate, 'M135 180L148 280L109 358L117 293Z')
      })
      band(ink, 385, 148)
      band(lime, 413, 10)
      rib(429, 39)
      seam('M-20 387H532 M-20 470H532')
      break
    case 'seat':
      band(dark, -20, 297)
      band(ink, 0, 92)
      rib(55, 44)
      panels(() => {
        fill(c, graphite, 'M0 142L230 86L329 96L267 279H0Z')
        fill(c, dark, 'M0 193Q78 190 170 141L216 284H0Z')
        fill(c, slate, 'M83 108L241 77L214 96L87 122Z')
        fill(c, lime, 'M126 105L213 91L200 98L124 110Z')
        seam('M0 143Q93 125 231 87L346 90 M0 195Q84 192 174 141L217 272')
        line(c, '#a5aeb538', 'M0 151Q94 133 231 94 M0 201Q90 196 167 153', 2.6, [5, 3])
      })
      seam('M512 129V275 M-18 45H1042')
      rect(c, rubber, 457, 85, 110, 39)
      rect(relief, '#dfdfdf', 457, 85, 110, 39)
      line(c, thread, 'M462 89H562V119H462Z', 1.6, [4, 3])
      badge(c, 512, 104, 1.53, lime)
      break
    case 'thigh':
      band(dark, -20, 560)
      panels(() => {
        fill(c, '#34404a', 'M0 14L166 90L180 261L100 417H0Z')
        fill(c, ink, 'M83 47L173 75L213 308L116 380L89 242Z')
        seam('M77 48L171 78L213 308L113 383L87 242Z')
        fill(c, slate, 'M93 232L196 148L198 173L98 271Z')
        fill(c, lime, 'M91 218L163 168L146 194L93 236Z')
        line(c, thread, 'M99 146L143 116', 3)
        line(c, rubber, 'M98 155L150 119', 8)
        line(c, '#98a4ae63', 'M75 52L84 241L108 379', 2.6, [5, 3])
        line(c, '#99a6ad35', 'M0 358Q58 347 97 360', 3.2)
        seam('M0 367Q109 342 158 405L171 491')
      })
      band(ink, 400, 134)
      rib(410, 55)
      seam('M-15 405H529 M-15 472H529')
      break
    case 'shin':
      band(ink, -20, 218)
      band(dark, 171, 258)
      panels(() => {
        fill(c, '#37424a', 'M0 219L102 185L131 296L81 420H0Z')
        seam('M0 219L102 185L131 296L81 420 M111 212L213 265')
        fill(c, slate, 'M97 210L154 292L106 386L131 290Z')
        line(c, '#9caab383', 'M23 224L91 201', 2.7)
        line(c, '#9caab347', 'M96 199L123 296L85 390', 2.5, [4, 3])
      })
      band(ink, 106, 43)
      rib(117, 28)
      seam('M-15 104H534 M-15 149H534')
      band(ink, 411, 133)
      band(lime, 430, 6)
      rib(447, 63)
      seam('M-15 413H532 M-15 441H532')
      break
    case 'shoe':
      band('#343d47', -20, 307)
      panels(() => {
        fill(c, graphite, 'M0 38L103 29L148 121L236 155V207H0Z')
        fill(c, ink, 'M0 64L63 82L135 192H0Z M150 170L184 106L274 71V192Z')
        seam('M0 65L64 80L135 192 M145 170L190 104 M0 36Q74 36 122 67')
        fill(c, '#596570', 'M42 91L160 131L149 154L91 142Z')
        fill(c, bone, 'M83 115L148 135L141 139L95 128Z')
        fill(c, '#171d22', 'M180 180L199 132Q219 111 267 103V195Z')
        seam('M182 180L203 133Q221 114 265 108')
        for (let row = 0; row < 3; row++) {
          const a = 149 + row * 5, b = 105 + row * 8
          const path = `M${a} ${b}l26 -22`
          line(c, '#101721', path, 3.8, [3, 4])
          line(relief, '#222222', path, 3.8, [3, 4])
        }
        line(c, rubber, 'M65 90L117 171', 5, [2, 4])
      })
      band('#313336', 191, 83)
      band('#867c6b', 196, 5)
      band('#484342', 204, 19)
      band('#3e3933', 230, 40)
      line(relief, '#3d3d3d', 'M-10 216H532', 12, [2, 4])
      line(relief, '#343434', 'M-10 243H532', 20, [4, 13])
      // Packed dirt in the grooves, broken up at the worn edges.
      for (let i = 0; i < 31; i++) {
        const wear = .5 + .5 * Math.cos(2.6 * i + Math.sin(i))
        rect(c, '#97806668', i * 17 - 10, 235 + 5 * wear, 4, 19)
        rect(c, '#7d705d44', i * 17 - 12, 227 + 12 * wear, 7, 21)
      }
      seam('M-10 185H532', 0.7)
      badge(c, 256, 116, 1.21, lime)
      break
    case 'glove':
    case 'knee':
      band(ink, -20, 296)
      panels(() => {
        fill(c, dark, 'M0 74L84 42L117 144L51 243H0Z')
        seam('M0 75L84 40L117 143L51 241', 0.7)
        fill(c, slate, 'M34 196L109 125L105 153L48 203Z')
      })
      break
    case 'finger':
      // The upper edge grips the bar, the lower edge covers the
      // knuckle. Extend the last band through the atlas padding.
      band(ink, -20, 110)
      band(rubber, -20, 43)
      band('#34404a', 32, 56)
      fill(c, '#485461', 'M-15 48H57L73 63V86H-15Z M91 52H108L119 64V86H91Z')
      seam('M-10 32H119L140 42H173 M125 35Q139 47 138 74', .86)
      for (const pad of ['M39 51Q45 57 44 78', 'M56 43Q63 61 61 77', 'M106 48Q112 59 110 81']) {
        line(c, '#27333e', pad, 6)
        line(c, '#5c6875', pad, 1.8)
        line(relief, '#b3b3b3', pad, 4.5)
      }
      for (let x = 64; x < 150; x += 7) rect(c, dark, x, 10, 3, 12)
      break
  }
  for (const ctx of charts) ctx.restore()
}

// Sparse, seeded granite dust kicked up by the rear tire. Keep it concentrated
// on hems and lower legs so the number stays crisp in the racing view.
function dust(c: Brush, cut: Cut, count: number, opacity: number) {
  const [x, y, w, h] = cuts[cut]
  const random = sequence(x + y * 17 + 7541)
  // Pale granite fines accumulate around the ankle and the rubber rand.
  if (cut === 'shin' || cut === 'shoe') {
    const fade = c.createLinearGradient(x, y + h * 0.38, x, y + h)
    fade.addColorStop(0, '#b28b6400')
    fade.addColorStop(0.83, '#b28b641e')
    fade.addColorStop(1, '#b28b6410')
    c.fillStyle = fade
    c.fillRect(x, y, w, h)
  }
  // Powder from the rear tread collects down the centre of the kit.
  // Bake the broad deposit as well as the individual clumps so it
  // survives minification to a few dozen pixels in the chase view.
  if (cut === 'jersey' || cut === 'seat') {
    const shirt = cut === 'jersey'
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    c.translate(x + w * 0.5, y + h * (shirt ? 0.84 : 0.6))
    const powder = c.createRadialGradient(0, 0, 0, 0, 0, 168)
    powder.addColorStop(0, shirt ? '#865e3ab1' : '#bd926b5c')
    powder.addColorStop(0.5, '#a57a5046')
    powder.addColorStop(1, '#b28b6400')
    c.fillStyle = powder
    c.fillRect(-168, -168, 336, 336)
    for (let i = 0; i < 167; i++) {
      const lift = random() ** 1.6
      const a = (random() - random()) * (121 + 130 * lift) + 22 * Math.sin(10 * lift)
      const b = shirt ? 42 - 221 * lift : 112 - 206 * lift
      const r = 1.24 + 5.16 * random() ** 3
      c.fillStyle = random() < 0.38 ? '#533b29' : '#af8964'
      c.globalAlpha = (0.24 + 0.44 * random()) * (1 - 0.76 * lift) * (shirt ? 1 : 0.7)
      c.beginPath()
      c.ellipse(a, b, r * (.8 + .3 * Math.sin(i)), r * (1.23 + .52 * Math.sin(i * 1.73)),
        .005 * a + .32 * Math.cos(i), 0, Math.PI * 2)
      c.fill()
      for (let j = 0; j < 6; j++) {
        const grain = 0.7 + r * random() * 0.7
        c.fillRect(a + 19 * (random() - 0.5), b + 30 * (random() - 0.5), grain, 1.5 * grain)
      }
    }
    c.restore()
  }
  for (let i = 0; i < count; i++) {
    const a = x + w * random(), b = y + (h - (cut === 'shoe' ? 25 : 6)) * (1 - random() ** 2)
    const r = 0.42 + 2.45 * random() ** 5
    c.globalAlpha = opacity * (0.2 + 0.8 * random())
    rect(c, random() < 0.35 ? '#473224' : '#caa782', a, b, r, r * (1 + random()))
  }
  c.globalAlpha = 1
}

// Looser clumps land in streaks above the fine dry powder. Bake the
// pattern once and vary only its opacity with distance and rear slip.
function freshGrit(c: Brush, cut: 'jersey' | 'seat') {
  const [x, y, w, h] = cuts[cut]
  const random = sequence(y + 471)
  const shirt = cut === 'jersey'
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.translate(x + w / 2, y + h * (shirt ? .92 : .8))
  c.fillStyle = '#000000'
  for (let i = 0; i < 220; i++) {
    const lift = random() ** 1.12
    const a = (random() - random()) * (117 + 122 * lift) + Math.sin(8 * lift) * 26
    const b = -(shirt ? 238 : 180) * lift
    const r = 1.32 + 5.25 * random() ** 3
    c.globalAlpha = (.36 + .53 * random()) * (1 - lift * .67)
    c.beginPath()
    c.ellipse(a, b, r * (.58 + random() * .37), r * (1 + random()), a * .006 + random() - .5, 0, Math.PI * 2)
    c.fill()
    for (let j = 0; j < 10; j++) {
      const grain = .6 + r * random() * .58
      c.fillRect(a + 22 * (random() - .5), b + 31 * (random() - .5), grain, grain * 1.5)
    }
  }
  c.restore()
}

export function racewear(deposit: T.IUniform<number>) {
  const cloth = surface(width, height), relief = surface(width, height)
  relief.fillStyle = relief.createPattern(knit(true), 'repeat')!
  relief.fillRect(0, 0, width, height)
  for (const cut of Object.keys(cuts) as Cut[]) paint(cloth, relief, cut)
  cloth.fillStyle = cloth.createPattern(knit(false), 'repeat')!
  cloth.fillRect(0, 0, width, height)
  dust(cloth, 'jersey', 2400, 0.34)
  dust(cloth, 'sleeve', 1200, 0.26)
  dust(cloth, 'thigh', 2100, 0.29)
  dust(cloth, 'seat', 2200, 0.29)
  dust(cloth, 'shin', 4400, 0.38)
  dust(cloth, 'shoe', 3200, 0.48)
  dust(cloth, 'glove', 370, .34)
  dust(cloth, 'forearm', 880, .23)
  // Leave the old stains under the fresher spray. Only the latter
  // uses the alpha channel, so the fabric remains visible in both.
  // Apply the mask once. Repeated erasures leave near-zero alpha
  // and unpremultiplication then amplifies rounding into coloured flecks.
  const spray = surface(cuts.jersey[2], cuts.seat[1] + cuts.seat[3])
  freshGrit(spray, 'jersey')
  freshGrit(spray, 'seat')
  cloth.save()
  cloth.globalCompositeOperation = 'destination-out'
  cloth.globalAlpha = .56
  cloth.drawImage(spray.canvas, 0, 0)
  cloth.restore()
  rect(relief, '#88888880', ...cuts.finger)
  const solids = cuts.finger[2]
  rect(cloth, '#ffffff', solids, 1024, width - solids, 64)
  rect(relief, '#888888', solids, 1024, width - solids, 64)
  const map = new T.CanvasTexture(cloth.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const bumpMap = new T.CanvasTexture(relief.canvas)
  // The bump shader samples only red. Upload one channel for the knit.
  bumpMap.format = T.RedFormat
  bumpMap.anisotropy = 2
  // Material zones change much more slowly than the knit. This small
  // linear map separates the molded guards, rubber and woven panels.
  const finish = surface(width / 16, height / 16)
  finish.scale(1 / 16, 1 / 16)
  rect(finish, '#e0e0e0', 0, 0, width, height)
  // Matte abrasion panel over the saddle and smoother woven leg panels.
  // Keep the stretch cuffs on both sides of the knee less reflective.
  rect(finish, '#ededed', ...cuts.seat)
  rect(finish, '#bbbbbb', cuts.thigh[0], cuts.thigh[1] + 64, cuts.thigh[2], 336)
  rect(finish, '#a7a7a7', cuts.shin[0], cuts.shin[1] + 160, cuts.shin[2], 256)
  rect(finish, '#a8a8a8', ...cuts.shoe)
  rect(finish, '#b7b7b7', 0, 1024, width, 64)
  rect(finish, '#757575', width * 0.625, 1024, width * 0.375, 64)
  const textile = new T.MeshPhysicalMaterial({
    map, bumpMap, bumpScale: 0.47, vertexColors: true, roughnessMap: new T.CanvasTexture(finish.canvas),
    sheen: 0.14, sheenColor: '#999da2', sheenRoughness: 0.83, specularIntensity: 0.37,
  })
  textile.onBeforeCompile = shader => {
    shader.uniforms.deposit = deposit
    shader.fragmentShader = 'uniform float deposit;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float dust = 1. - diffuseColor.a;
      float dirt = dust * (.27 + .81 * deposit);
      // Pale dust on dark shorts leaves a brown stain on the white jersey.
      float fibre = smoothstep(.02, .44, diffuseColor.r);
      vec3 grit = mix(vec3(.211,.143,.083), vec3(.148,.087,.045), fibre);
      diffuseColor.rgb = mix(diffuseColor.rgb, grit, dirt);
      diffuseColor.a = 1.;
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      // Warm ground bounce on the undersides, cool skylight across the
      // shoulders. Keep a hint of the surrounding colour on dark cloth.
      vec3 up = viewMatrix[1].xyz;
      float bounce = smoothstep(-.34, .72, -dot(geometryNormal, up));
      reflectedLight.indirectDiffuse *= mix(vec3(.993,.99,1.02),vec3(1.27,1.15,1.04), bounce);
      reflectedLight.indirectDiffuse += vec3(.0071,.0048,.0031) * bounce;
      reflectedLight.directDiffuse *= vec3(1.114,1.064,1.018);
    `)
  }
  return textile
}
