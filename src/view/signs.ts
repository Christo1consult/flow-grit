import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sectionAt, sections, type Station } from '../tracks/track'

// Original Flow/Grit artwork. The two gates and every board use one draw
// apiece, including the hems, eyelets, cut edges and mounting hardware.
const ink = '#192b34'
const warning = '#ffc04d'
const boltInset = .071 // fraction of board height
const isArrow = (label: string) => label === '❯❯' || label === '❮❮'
type Pen = CanvasRenderingContext2D

// Fit the actual ink bounds. In particular, leave room for the overhang
// of the italic P at the end of DROP and TABLETOP.
function lettering(ctx: Pen, label: string, w: number, h: number, gate: boolean) {
  ctx.save()
  ctx.font = gate ? 'italic 900 200px "Arial Black", Arial, sans-serif' : 'italic 900 200px Arial, sans-serif'
  const m = ctx.measureText(label)
  const top = m.actualBoundingBoxAscent, left = m.actualBoundingBoxLeft
  const width = left + m.actualBoundingBoxRight, height = top + m.actualBoundingBoxDescent
  const size = h * (gate ? .66 : .75) / height
  ctx.translate(w / 2, h / 2)
  ctx.scale(Math.min(size, w * (gate ? .47 : .91) / width), size)
  ctx.fillStyle = gate ? '#fffbe9' : warning
  ctx.fillText(label, left - width / 2, top - height / 2)
  ctx.restore()
}

// Draw both arrows explicitly so the trail reads the same with different
// system fonts. Mirror the paint, never the wood or the lighting.
function chevrons(ctx: Pen, right: boolean, color: string, w: number, h: number) {
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.scale(w * (right ? 1 : -1), h * .965)
  ctx.fillStyle = color
  for (const x of [-.355, .005]) {
    ctx.beginPath()
    ctx.moveTo(x, -.39)
    ctx.lineTo(x + .17, -.39)
    ctx.lineTo(x + .35, 0)
    ctx.lineTo(x + .17, .39)
    ctx.lineTo(x, .39)
    ctx.lineTo(x + .17, 0)
    ctx.fill()
  }
  ctx.restore()
}

function printBanner(ctx: Pen, label: string, color: string, w: number, h: number) {
  // Tonal contour lines behind the four racing slashes at each end.
  ctx.strokeStyle = '#314650'
  ctx.lineWidth = 1.6
  for (let i = -14; i < 14; i++) {
    ctx.beginPath()
    for (let x = 0; x <= w; x += 4) {
      const y = h / 2 + i * 17 + 29 * Math.sin(x * .019 + i * .23) + 43 * Math.cos(x * .008 - i * .16)
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side > 0 ? 0 : w, h / 2)
    ctx.transform(side, 0, -.34, 1, 0, 0)
    ctx.fillStyle = color
    for (const [x, width] of [[.055, .062], [.13, .039], [.182, .021], [.216, .009]]) {
      ctx.fillRect(w * x, -h / 2, w * width, h)
    }
    ctx.restore()
  }
  lettering(ctx, label, w, h, true)
  // Reinforced webbing, folded selvage and two rows of thread.
  ctx.fillStyle = '#0e1c25cc'
  for (const x of [0, w - .19 * h]) ctx.fillRect(x, 0, .19 * h, h)
  for (const y of [0, h - 11]) ctx.fillRect(0, y, w, 11)
  ctx.strokeStyle = '#93a19990'
  ctx.lineWidth = 1
  ctx.setLineDash([3, 2])
  for (const d of [3, 9]) ctx.strokeRect(d, d, w - 2 * d, h - 2 * d)
  for (const x of [.17 * h, w - .17 * h]) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
}

// Pull the corners over the front of the gate timbers. The midspan settles
// lower, with shallow diagonal folds radiating away from the tension points.
function cloth(width: number, tall: number) {
  const geometry = new T.PlaneGeometry(width, tall, 80, 14)
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const inset = width / 2 - Math.abs(x)
    const end = 2 * Math.abs(x) / width
    const v = .5 - y / tall
    const sag = .11 * tall * (1 - end * end - v)
    const fold = Math.sin(8 * x + 4 * v) * .011 + Math.cos(14 * x - 5 * v) * .008
    const pinch = .021 * end ** 2 * ((1 - v) * Math.sin(19 * v - 7 * inset) + v * Math.cos(16 * v + 8 * inset))
    const bow = .048 * Math.sin(Math.PI * v) * (1 - end)
    // Keep the entire width of each reinforcement clear of the post.
    const free = T.MathUtils.smoothstep(inset, .085, .34)
    p.setXYZ(i, x, y - sag, T.MathUtils.lerp(.066, bow + fold + pinch, free))
  }
  geometry.computeVertexNormals()
  return geometry
}

function fasten(geometry: T.BufferGeometry, width: number, tall: number, face: number) {
  // Project the same texture across the washers and raised hex heads.
  const pieces: T.BufferGeometry[] = [geometry]
  for (const side of [-1, 1]) {
    const bolt = new T.CylinderGeometry(.016 * tall, .02 * tall, .008, 6).toNonIndexed()
    bolt.rotateX(Math.PI / 2).rotateZ(side * .23).translate(0, side * (.5 - boltInset) * tall, .003)
    const pos = bolt.getAttribute('position'), tex = bolt.getAttribute('uv')
    for (let i = 0; i < pos.count; i++) {
      tex.setXY(i, .5 + pos.getX(i) / width, 1 - (.5 - pos.getY(i) / tall) * face)
    }
    pieces.push(bolt)
  }
  return mergeGeometries(pieces)
}

// The narrow strip below the graphic contains unfinished timber. Wrap that
// around the cut faces so the paint stops at the bevel and never repeats.
function board(width: number, tall: number, face: number) {
  const bevel = .007, cut = .022, depth = .04
  const x = width / 2 - bevel, y = tall / 2 - bevel
  const outline = new T.Shape([
    [-x + cut, -y], [x - cut, -y], [x, -y + cut], [x, y - cut],
    [x - cut, y], [-x + cut, y], [-x, y - cut], [-x, -y + cut],
  ].map(([a, b]) => new T.Vector2(a, b)))
  const geometry = new T.ExtrudeGeometry(outline, {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  })
  geometry.translate(0, 0, bevel - depth)
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const u = .5 + p.getX(i) / width, v = .5 + p.getY(i) / tall
    if (n.getZ(i) > .99) uv.setXY(i, u, 1 - (1 - v) * face)
    else {
      const along = Math.abs(n.getX(i)) > .7 ? v * tall / width : u
      const across = n.getZ(i) < -.99 ? v : -p.getZ(i) / depth
      uv.setXY(i, along, (.12 + .76 * across) * (1 - face))
    }
  }
  return fasten(geometry, width, tall, face)
}

// Bake the finish once. A single linear texture stores height, roughness
// and metalness. Only the hardware gets a tight specular highlight.
function finish(ctx: Pen, h: number, gate: boolean, seed: number) {
  const { width: w, height } = ctx.canvas
  const image = ctx.getImageData(0, 0, w, height)
  const rgb = image.data, surface = new Uint8ClampedArray(rgb.length)
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const grain = Float32Array.from({ length: height + 64 }, () => random() - .5)
  const knotX = w * ((random() > .5 ? .84 : .16) + .16 * (random() - .5)), knotY = random() * h
  const phase = random() * Math.PI * 2, slope = (random() - .5) * .016
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x)
      const noise = random() - .5
      const edge = Math.min(x, w - 1 - x, y, h - 1 - y)
      let texture: number
      if (gate) {
        const thread = ((x ^ (y >> 1)) & 1) - .5
        texture = .48 * thread + .21 * grain[y] + .35 * noise
        if (edge < 12) texture += edge === 11 ? -.38 : edge === 10 ? .43 : .07
      } else {
        const dx = (x - knotX) / 40, dy = (y - knotY) / 14
        const knot = 1 / (1 + dx * dx + dy * dy)
        const line = y + (x - w / 2) * slope + 2.3 * Math.sin(x * .021 + y * .032 + phase) + 15 * knot * dy
        const row = Math.floor(line)
        const fiber = T.MathUtils.lerp(grain[row + 16], grain[row + 17], line - row)
        const ring = Math.sin(line * .78 + .8 * Math.sin(line * .34 + phase))
        const wood = .58 * fiber + .13 * ring - .27 * knot
        texture = wood + .27 * noise
        // Streaks split along the grain. Longer chips run along the rims
        // where the timber has been handled and the end grain is exposed.
        const end = Math.min(x, w - 1 - x)
        const wear = 4 + 3.5 * Math.max(0, 1 - end / 16)
        const chip = wear + 9 * texture + 2.6 * Math.sin(.062 * x + y * .16 + 2 * ring + phase) - edge
        const scratch = -25 * (wood + .06 * noise + .445)
        const exposed = T.MathUtils.smoothstep(Math.max(chip, scratch), -.9, .9)
        if (exposed) {
          const value = 143 + texture * 64 + 14 * ring
          rgb[i] = T.MathUtils.lerp(rgb[i], value, exposed)
          rgb[i + 1] = T.MathUtils.lerp(rgb[i + 1], value * .76, exposed)
          rgb[i + 2] = T.MathUtils.lerp(rgb[i + 2], value * .55, exposed)
        }
      }
      const variation = texture * (gate ? 34 : 44)
      for (let j = i; j < i + 3; j++) rgb[j] += variation
      surface[i] = 122 + 153 * texture
      surface[i + 1] = (gate ? 174 : 215) - 42 * texture
      surface[i + 3] = 255
    }
  }

  hardware(rgb, surface, w, h, gate)
  ctx.putImageData(image, 0, 0)
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace = T.SRGBColorSpace
  const detail = new T.DataTexture(surface, w, height)
  detail.magFilter = T.LinearFilter
  detail.minFilter = T.LinearMipmapLinearFilter
  detail.generateMipmaps = detail.flipY = detail.needsUpdate = true
  map.anisotropy = detail.anisotropy = 2
  return new T.MeshStandardMaterial({
    map, bumpMap: detail, bumpScale: .48, roughnessMap: detail, metalnessMap: detail, metalness: 1,
    // Use the same albedo to give the bright print a floor in deep shade.
    emissive: 0xffffff, emissiveMap: map, emissiveIntensity: gate ? .28 : .46,
    transparent: gate, depthWrite: !gate,
  })
}

// Rolled eyelets and short lengths of cord at the corners of the fabric.
// On the boards the washers sit under the geometric bolt heads.
function hardware(rgb: Uint8ClampedArray, surface: Uint8ClampedArray, w: number, h: number, gate: boolean) {
  const r = h * (gate ? .046 : .035)
  const inset = h * (gate ? .09 : boltInset)
  for (const cx of gate ? [inset, w - inset] : [w / 2]) {
    for (const cy of [inset, h - inset]) {
      for (let y = Math.floor(cy - 1.5 * r); y <= cy + 1.5 * r; y++) {
        for (let x = Math.max(0, Math.floor(cx - 2 * r)); x < Math.min(w, cx + 2 * r); x++) {
          const dx = (x + .5 - cx) / r, dy = (y + .5 - cy) / r
          const d = Math.hypot(dx, dy)
          const i = (y * w + x) * 4
          const cord = dy - Math.sign(cy - h / 2) * .16 * Math.abs(dx)
          if (gate && dx * Math.sign(cx - w / 2) > -.1 && Math.abs(cord) < .21) {
            const value = 90 - 220 * cord + 22 * Math.sin(x * 2 + y)
            rgb[i] = rgb[i + 1] = rgb[i + 2] = value
            surface[i] = 245 - Math.abs(cord) * 400
            continue
          }
          if (d > 1.45) continue
          if (d > 1) {
            for (let j = i; j < i + 3; j++) rgb[j] *= .45 + 1.2 * (d - 1)
            continue
          }
          const rim = Math.sin(Math.PI * T.MathUtils.clamp((d - .44) / .56, 0, 1))
          const center = gate ? 18 : d < .18 ? 52 : 150
          const value = d < .51 ? center : 64 + rim * (85 - 65 * dy - 32 * dx)
          rgb[i] = value
          rgb[i + 1] = value * .98
          rgb[i + 2] = value * .91
          surface[i] = d < .51 ? (gate ? 10 : 245) : 107 + 98 * rim
          surface[i + 1] = 72
          surface[i + 2] = 202
        }
      }
    }
  }
}

function makePanel(width: number, tall: number, label: string, color: string, gate: boolean, seed: number) {
  const canvas = document.createElement('canvas')
  const w = gate ? 1512 : Math.round(width * 416)
  const h = Math.round(w * tall / width)
  canvas.width = w
  canvas.height = h + (gate ? 0 : 32)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, w, canvas.height)
  if (gate) printBanner(ctx, label, color, w, h)
  else if (isArrow(label)) chevrons(ctx, label === '❯❯', color, w, h)
  else lettering(ctx, label, w, h, false)

  const geometry = gate ? cloth(width, tall) : board(width, tall, h / canvas.height)
  return { geometry, material: finish(ctx, h, gate, seed) }
}

// A run reuses several copies of the same arrow and DROP boards.
const boards = new WeakMap<T.Scene, Map<string, ReturnType<typeof makePanel>>>()

export function sign(scene: T.Scene, row: Station, side: number, height: number, width: number, tall: number, label: string) {
  const gate = label === 'START' || label === 'FINISH'
  const color = gate || isArrow(label) ? sections[sectionAt(row.s)].color : warning
  const key = [width, tall, label, color].join('/')
  let cache = boards.get(scene)
  if (!cache) {
    cache = new Map()
    boards.set(scene, cache)
  }
  const print = cache.get(key) ?? makePanel(width, tall, label, color, gate, 817 + row.s * 2)
  if (!gate) cache.set(key, print)
  const panel = new T.Mesh(print.geometry, print.material)
  panel.position.copy(row.point(side, height)).addScaledVector(row.forward, -.08)
  panel.rotation.y = -row.yaw
  panel.castShadow = panel.receiveShadow = true
  if (gate) {
    // Give the lens the nearer cloth depth while the cloth dominates the
    // pixel. Otherwise distant branches break up the stripes in motion.
    panel.onBeforeRender = () => { panel.material.depthWrite = panel.material.opacity > .5 }
    // The course owns the fade. A matching dithered shadow clears with
    // the fabric instead of leaving a dark bar across the runout.
    const depth = new T.MeshDepthMaterial({ alphaHash: true })
    panel.material.shadowSide = T.DoubleSide
    panel.customDepthMaterial = depth
    panel.onBeforeShadow = () => { depth.opacity = panel.material.opacity }
  }
  scene.add(panel)
  return panel
}
