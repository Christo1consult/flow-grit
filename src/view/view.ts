import * as T from 'three'
import type { Settings } from '../debug/preset'
import { forward, type Bike } from '../sim/bike'
import type { Ground } from '../sim/ground'
import { createChase } from './chase'
import { createLens } from './lens'
import { course } from './course'
import { rider, type Pose } from './rider'
import { dust } from './dust'
import { sunDirection } from './sierra/relief'

const sunlight = new T.Vector3(...sunDirection)

// A small, original lighting panorama for reflections on the frame, visor
// and fork. The visible sky is still part of the course.
function reflections() {
  const width = 512, height = 256
  const data = new Uint16Array(width * height * 4)
  const sky = new T.Color('#b5d6ff')
  const dirt = new T.Color('#c39b72')
  const pine = new T.Color('#54645a')
  const granite = new T.Color('#d2c6b5')
  const direction = sunlight.clone().normalize()
  const light = new T.Color()
  for (let y = 0; y < height; y++) {
    const elevation = Math.sin(Math.PI * (y / height - 0.5))
    for (let x = 0; x < width; x++) {
      const a = 2 * Math.PI * (x / width - .5)
      // Keep the image sharp enough to distinguish a sunny clearing
      // in the goggles. PMREM integrates it for the matte surfaces.
      const crown = 27 * a + .62 * Math.sin(17 * a)
      const h = .45 + .26 * Math.sin(7 * a) + .18 * Math.sin(13 * a)
      const limb = Math.sin(77 * elevation + Math.sin(41 * a))
      const edge = h * (1 - Math.abs(Math.sin(crown)) * (.81 + .14 * limb))
      const ridge = .23 + .09 * Math.sin(5 * a) + .04 * Math.cos(17 * a)
      const patch = .35 * Math.cos(4 * a - 6 * elevation) + .48 * Math.sin(2 * a + 3 * elevation)
      if (elevation < -.08) light.copy(dirt).multiplyScalar(.32 + .21 * patch)
      else if (elevation < edge) light.copy(pine).multiplyScalar(.17 + .3 * elevation)
      else if (elevation < ridge) light.copy(granite).multiplyScalar(.56 + .25 * patch)
      else light.copy(sky).multiplyScalar(1.08 + .91 * (1 - elevation) ** 4)
      const dot = Math.sqrt(1 - elevation ** 2) * (direction.x * Math.cos(a) + direction.z * Math.sin(a)) + direction.y * elevation
      const glint = 54 * Math.exp(950 * (dot - 1)) + 1.7 * Math.exp(27 * (dot - 1))
      const i = (y * width + x) * 4
      data[i] = T.DataUtils.toHalfFloat(light.r + glint)
      data[i + 1] = T.DataUtils.toHalfFloat(light.g + glint * 0.9)
      data[i + 2] = T.DataUtils.toHalfFloat(light.b + glint * 0.78)
      data[i + 3] = T.DataUtils.toHalfFloat(1)
    }
  }
  const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}

export function createView(canvas: HTMLCanvasElement, ground: Ground, settings: Settings) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  const scene = new T.Scene()
  // Bake once before drawing. A lazy PMREM render would change the
  // first viewport while the wide lens is drawing its left half.
  function lightScene() {
    if (!renderer.extensions.has('EXT_color_buffer_float')) return
    const lightMap = reflections()
    const pmrem = new T.PMREMGenerator(renderer)
    scene.environment = pmrem.fromEquirectangular(lightMap).texture
    pmrem.dispose()
    lightMap.dispose()
  }
  lightScene()
  canvas.addEventListener('webglcontextrestored', lightScene)
  scene.environmentIntensity = 0.39
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.93
  const sun = new T.DirectionalLight('#ffefd7', 5.34)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -27, right: 27, bottom: -27, top: 27, near: 0.1, far: 95 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.013
  sun.shadow.bias = -0.00009
  sun.shadow.radius = 1.55
  scene.add(new T.HemisphereLight('#cedeef', '#f3c69c', 1.21), sun, sun.target)
  // Keep the forest shadow map fixed to the ground between texel steps.
  // Otherwise fine twigs shimmer under the bike as the light volume follows.
  const across = new T.Vector3().crossVectors(sun.up, sunlight).normalize()
  const vertical = new T.Vector3().crossVectors(sunlight, across).normalize()
  const texel = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x
  const updateCourse = course(scene, ground, renderer.capabilities.maxTextureSize)
  const drawBike = rider(scene, settings)
  const kickUp = dust(scene)
  const camera = new T.PerspectiveCamera(60, 1, 0.06, 1400)
  let idleSince = 0
  canvas.addEventListener('webglcontextrestored', () => { idleSince = 0 })
  function resize() {
    idleSince = 0
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
  }
  resize()
  window.addEventListener('resize', resize)
  const chase = createChase(camera, ground, settings)
  const render = createLens(renderer, scene, camera, settings, sun)

  return (p: Pose, bike: Bike, dt: number, snap: boolean) => {
    const tilt = drawBike(p, bike, dt, snap)
    const anchor = chase(p, bike.grounded, dt, snap)
    // A second, unfocused preview can otherwise keep redrawing the
    // entire forest at the gate while the rider plays in another tab.
    if (snap || document.hasFocus() || (dt > 0 && p.speed > 0)) idleSince = 0
    else {
      idleSince ||= performance.now()
      if (performance.now() - idleSince > 1000) return tilt
    }
    kickUp(bike, dt, snap, camera.projectionMatrix.elements[5] * canvas.height * 0.5, p.contacts.rear)
    updateCourse(camera.position, p.position)
    const center = sun.target.position.copy(anchor).addScaledVector(forward(p.yaw), 10)
    const x = center.dot(across), y = center.dot(vertical)
    center.addScaledVector(across, Math.round(x / texel) * texel - x)
      .addScaledVector(vertical, Math.round(y / texel) * texel - y)
    sun.position.copy(center).add(sunlight)
    render(p.speed, dt, snap)
    return tilt
  }
}
