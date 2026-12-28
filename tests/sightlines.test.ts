import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Matrix4, Mesh, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { CARVE_08, CARVE_09, CHASE_01, DEFAULTS, type Settings } from '../src/debug/preset'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { drops, gap, station, table } from '../src/tracks/track'
import { createChase } from '../src/view/chase'
import { pose, rider } from '../src/view/rider'
import { ride } from './ride'

const ground = await Ground.create()

function makeRider(settings: Settings) {
  // Only texture painting needs the DOM. Keep the real articulated meshes.
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
  const stubs = {
    document: { createElement: () => ({ getContext: () => context }) },
    Path2D: class {},
  }
  const missing = Object.keys(stubs).filter(key => !(key in globalThis))
  try {
    for (const key of missing) Reflect.set(globalThis, key, Reflect.get(stubs, key))
    const scene = new Scene()
    const draw = rider(scene, settings)
    const rig = scene.children.find(child => child instanceof Group)
    assert.ok(rig)
    return { draw, rig }
  } finally {
    for (const key of missing) Reflect.deleteProperty(globalThis, key)
  }
}

function checkLanding(camera: PerspectiveCamera, rig: Group, meters: number) {
  const catchPoint = station(meters).point(0, 0.05)
  const screen = catchPoint.clone().project(camera)
  assert.ok(screen.toArray().every(n => Math.abs(n) <= 1), `Landing at ${meters} m outside frame`)
  const direction = catchPoint.sub(camera.position)
  const distance = direction.length()
  const ray = new Raycaster(camera.position, direction.normalize(), 0, distance)
  assert.equal(ground.boomLength(camera.position, direction, distance), distance, `Terrain obscures ${meters} m`)
  assert.equal(ray.intersectObject(rig).length, 0, `Rider obscures ${meters} m`)
}

function bottomEdge(camera: PerspectiveCamera, rig: Group) {
  // The lowest visible edge is often on the back of the tire, above the contact point.
  const view = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const clip = new Matrix4(), vertex = new Vector3()
  let bottom = Infinity
  rig.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return
    clip.multiplyMatrices(view, mesh.matrixWorld)
    const points = mesh.geometry.getAttribute('position')
    for (let i = 0; i < points.count; i++) {
      bottom = Math.min(bottom, vertex.fromBufferAttribute(points, i).applyMatrix4(clip).y)
    }
  })
  return bottom
}

// Keep the previous presets and inputs alongside the new rides. Check all
// setups at 120° where the perspective projection maps directly to the frame.
for (const [line, preset] of [
  ['carve07Center', CHASE_01], ['carve07High', CHASE_01], ['carve07Low', CHASE_01],
  ['carve08Center', CARVE_08], ['carve08High', CARVE_08], ['carve08Low', CARVE_08],
  ['carve09Center', CARVE_09], ['carve09High', CARVE_09], ['carve09Low', CARVE_09],
  ['center', DEFAULTS], ['high', DEFAULTS], ['low', DEFAULTS],
] as const) {
  test(`${line} sees drop and jump catches before takeoff and keeps the tires in frame at 16:9 and 120°`, () => {
    const run = new Run(ground, { ...preset, horizontalFov: 120 })
    const camera = new PerspectiveCamera(60, 16 / 9, 0.06, 1400)
    const chase = createChase(camera, ground, run.settings)
    const { draw, rig } = makeRider(run.settings)
    const jumps = [
      { lip: drops[1].lip, catchAt: 147, end: 149 },
      { ...table, catchAt: table.knuckle + 3 }, { ...gap, catchAt: gap.knuckle + 4 },
      { lip: drops[2].lip, catchAt: 457, end: 460 },
    ]
    let seen = 0
    for (let tick = 0; tick * DT < 40 && run.s < jumps.at(-1)!.end; tick++) {
      // At 60 Hz main.ts draws the previous pose while the HUD shows the current tick.
      const p = pose(run.bike)
      const before = run.s
      if (tick) run.tick(ride(tick, line), tick * DT)
      draw(p, run.bike, tick ? DT : 0, tick === 0)
      chase(p, run.bike.grounded, tick ? DT : 0, tick === 0)
      const jump = jumps.find(j => run.s >= j.lip - 1 && run.s <= j.end)
      if (!jump) continue
      rig.updateMatrixWorld()
      camera.updateMatrixWorld()
      if (before < jump.lip - 1) {
        assert.ok(run.bike.grounded, `Already airborne at ${run.s.toFixed(1)} m`)
        checkLanding(camera, rig, jump.catchAt)
        seen++
      }
      const bottom = bottomEdge(camera, rig)
      assert.ok(bottom >= -1 && bottom <= 1, `Cropped tire at ${run.s.toFixed(1)} m`)
    }
    assert.equal(run.recoveries, 0)
    assert.equal(seen, jumps.length)
    assert.ok(run.s >= jumps.at(-1)!.end)
  })
}
