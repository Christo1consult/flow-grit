import assert from 'node:assert/strict'
import test from 'node:test'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { CHASE_01, DEFAULTS, type Settings } from '../src/debug/preset'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { station } from '../src/tracks/track'
import { createChase } from '../src/view/chase'
import { lensShape } from '../src/view/lens'
import { pose } from '../src/view/rider'
import { ride } from './ride'

const ground = await Ground.create()
const spawn = pose(new Run(ground, { ...DEFAULTS }).bike)

test('the requested horizontal edge projects to the viewport edge, including 90° to either side', () => {
  let previousWidth = 0
  for (let degrees = 75; degrees <= 180; degrees++) {
    const { width, angle, curve } = lensShape(degrees)
    const edge = MathUtils.degToRad(degrees / 2)
    const extent = Math.sin(edge) / (curve + (1 - curve) * Math.cos(edge))
    assert.ok(width > previousWidth && Math.abs(extent - width) < 1e-8)
    assert.ok(angle <= Math.PI / 4)
    assert.equal(angle, degrees > 120 ? edge / 2 : 0)
    previousWidth = width
  }
})

test('both chase setups lead a sustained turn, respect their bank setting and snap on recovery', () => {
  const camera = new PerspectiveCamera(60, 16 / 9)
  function slide(settings: Settings, fps: number, camber = 0) {
    const chase = createChase(camera, ground, settings)
    chase(spawn, true, 0, true)
    const ready = camera.clone()
    for (let i = 1; i <= fps; i++) {
      chase({ ...spawn, yaw: i / fps, lean: 0.7, camber, slipAngle: -0.2, speed: 15 }, true, 1 / fps, false)
    }
    const direction = camera.getWorldDirection(new Vector3())
    const lead = Math.atan2(direction.x, -direction.z) - 1
    const roll = MathUtils.radToDeg(camera.rotation.z)
    chase(spawn, true, 0, true)
    assert.ok(camera.position.distanceTo(ready.position) < 1e-8)
    assert.ok(camera.quaternion.angleTo(ready.quaternion) < 1e-7)
    return { lead, roll }
  }
  for (const fps of [30, 60, 120]) {
    const previous = slide(CHASE_01, fps)
    assert.ok(previous.lead > 0.06 && previous.lead < 0.14)
    assert.ok(Math.abs(previous.roll) < 1e-8)
    const current = slide(DEFAULTS, fps, 0.45)
    assert.ok(current.lead > 0.15 && current.lead < 0.2)
    // At 0.7 rad of lean, roll settles near 18° on a wall and 7° on flat ground.
    assert.ok(current.roll < -17 && current.roll > -19)
    const flat = slide(DEFAULTS, fps)
    assert.ok(flat.roll < -6.5 && flat.roll > -7.4)
  }
})

test('flat turns wait for sustained lean while loaded berms start rolling immediately', () => {
  const camera = new PerspectiveCamera(60, 16 / 9)
  const chase = createChase(camera, ground, DEFAULTS)
  const full = MathUtils.degToRad(DEFAULTS.maxLean)
  function roll(dt: number, lean = full, camber = 0, snap = false) {
    chase({ ...spawn, lean, camber, speed: 15 }, true, dt, snap)
    return MathUtils.radToDeg(camera.rotation.z)
  }
  roll(0, 0, 0, true)
  assert.equal(roll(0.1), 0)
  assert.equal(roll(0.1, 0), 0)
  assert.equal(roll(0.1, -full), 0)
  assert.equal(roll(0), 0)
  assert.equal(roll(DEFAULTS.flatDelay - 0.01), 0)
  assert.ok(roll(0.02) < 0)
  assert.equal(roll(0, 0, 0, true), 0)
  const wall = roll(0.05, full, 0.45)
  assert.ok(wall < -4 && wall > -10)
  assert.ok(roll(0.05) < wall, 'leaving the wall must not restart the wait')
  assert.equal(roll(0, full, 0.45, true), 0)
  assert.equal(roll(0.1), 0)
  assert.ok(roll(0.02, full, -0.45) < 0, 'a bank should end the wait mid-turn')
})

test('flat ground caps both directions at 10° or the lower slider value, even off a berm', () => {
  for (const bankCap of [0, 6, 25, 30]) {
    for (const sign of [1, -1]) {
      const camera = new PerspectiveCamera(60, 16 / 9)
      const chase = createChase(camera, ground, { ...DEFAULTS, bankCap })
      chase(spawn, true, 0, true)
      function step(camber: number) {
        chase({ ...spawn, lean: sign * MathUtils.degToRad(DEFAULTS.maxLean), camber }, true, 1 / 60, false)
        return -sign * MathUtils.radToDeg(camera.rotation.z)
      }
      for (let i = 0; i < 90; i++) step(sign * 0.5)
      assert.ok(Math.abs(step(sign * 0.5) - bankCap) < 0.01)
      for (let i = 0; i < 90; i++) assert.ok(step(0) <= Math.min(10, bankCap) + 1e-8)
      assert.ok(Math.abs(step(0) - Math.min(10, bankCap)) < 0.01)
    }
  }
})

test('only cross-slope at contacting wheels accelerates camera roll', () => {
  const { bike } = new Run(ground, { ...DEFAULTS })
  bike.yaw = 0
  const { front, rear } = bike
  front.touching = rear.touching = true
  front.normal = rear.normal = new Vector3(0, 0.8, -0.6)
  assert.equal(pose(bike).camber, 0)
  front.normal = new Vector3(0.6, 0.8, 0)
  assert.equal(pose(bike).camber, 0.3)
  rear.touching = false
  assert.equal(pose(bike).camber, 0.6)
  front.touching = false
  assert.equal(pose(bike).camber, 0)
})

test('the linked banks use the full cap without sharp roll changes over the granite', () => {
  for (const line of ['center', 'high', 'low'] as const) {
    const run = new Run(ground, { ...DEFAULTS })
    const camera = new PerspectiveCamera(60, 16 / 9)
    const chase = createChase(camera, ground, run.settings)
    let peak = 0, last = 0
    for (let tick = 0; tick < 2000 && run.s < 335; tick++) {
      const p = pose(run.bike)
      if (tick) run.tick(ride(tick, line), tick / 60)
      chase(p, run.bike.grounded, tick ? 1 / 60 : 0, tick === 0)
      const roll = MathUtils.radToDeg(camera.rotation.z)
      if (run.s < 142) peak = Math.max(peak, Math.abs(roll))
      if (run.s >= 307) assert.ok(Math.abs(roll - last) < 3, line + ' roll jumped at ' + run.s)
      last = roll
    }
    assert.ok(run.s >= 335 && !run.recoveries)
    assert.ok(peak > DEFAULTS.bankCap - 1 && peak <= DEFAULTS.bankCap)
  }
})

test('near-plane clearance pulls in immediately and eases back out', () => {
  const eye = station(0).center.clone().setY(1)
  const down = new Vector3(0, -1, 0)
  assert.equal(ground.boomLength(eye, down, 0.95), 0.95)
  assert.ok(ground.boomLength(eye, down, 0.95, 0.18) < 0.85)

  let clearance = 7
  const camera = new PerspectiveCamera(60, 16 / 9)
  const chase = createChase(camera, {
    probe: () => null, boomLength: (_, __, length) => Math.min(length, clearance),
  }, { ...DEFAULTS })
  const distance = (snap = false) => camera.position.distanceTo(chase(spawn, true, 1 / 60, snap))
  const full = distance(true)
  clearance = 1.4
  assert.ok(Math.abs(distance() - clearance) < 1e-8)
  clearance = 7
  const extending = distance()
  assert.ok(extending > 1.4 && extending < full)
  assert.ok(Math.abs(distance(true) - full) < 1e-8)
})
