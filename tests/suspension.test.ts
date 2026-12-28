import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { CARVE_04, DEFAULTS } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Bike, HALF_BASE } from '../src/sim/bike'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { compress, FORK_SAG, REAR_SAG, TRAVEL } from '../src/sim/suspension'
import { ride } from './ride'

function flatBike(speed: number) {
  const bike = new Bike(new Vector3(), 0, {
    probe(position, velocity) {
      return { point: position.clone().setY(0), normal: new Vector3(0, 1, 0), firmness: 0,
        normalSpeed: velocity.y, compression: 0, touching: false }
    },
  }, DEFAULTS)
  bike.speed = speed
  return bike
}

test('a held brake dives the fork, unloads the rear and shortens the wheelbase, then settles', () => {
  const bike = flatBike(14)
  assert.equal(bike.front.compression, FORK_SAG)
  assert.equal(bike.rear.compression, REAR_SAG)
  for (let tick = 0; tick < 20; tick++) bike.step({ ...neutral, brake: true }, DEFAULTS)
  assert.ok(bike.front.compression > FORK_SAG + 0.012)
  assert.ok(bike.rear.compression < REAR_SAG - 0.016)
  assert.ok(bike.front.point.distanceTo(bike.rear.point) < 2 * HALF_BASE - 0.006)
  for (let tick = 0; tick < 45; tick++) bike.step(neutral, DEFAULTS)
  assert.ok(Math.abs(bike.front.compression - FORK_SAG) < 0.001)
  assert.ok(Math.abs(bike.rear.compression - REAR_SAG) < 0.001)
})

test('springs have bounded travel, progressive compression and independently adjustable rebound', () => {
  const loaded = { travel: 0.14, rate: 0 }
  const relax = (rebound: number) => {
    let spring = loaded
    for (let i = 0; i < 8; i++) spring = compress(spring, REAR_SAG, 1, 0, 0, 0, { ...DEFAULTS, rebound })
    return spring.travel
  }
  assert.ok(relax(1.5) > relax(0.5) + 0.015)
  for (const springRate of [0.6, 1.6]) {
    for (const rebound of [0.5, 1.6]) {
      const settings = { ...DEFAULTS, springRate, rebound }
      let spring = loaded
      for (let i = 0; i < 300; i++) {
        const hit = i % 30 === 0
        spring = compress(spring, FORK_SAG, hit ? 2 : 0, 0, hit ? 1 : 0, hit ? 5 : 0, settings)
        assert.ok(Number.isFinite(spring.rate) && spring.travel >= 0 && spring.travel <= TRAVEL)
      }
    }
  }
})

test('a drop extends both wheels, then loads the springs over several ticks without a secondary hop', async () => {
  const ground = await Ground.create()
  const run = new Run(ground, { ...DEFAULTS })
  let air = 0, landing = 0, atImpact = 0, maxFork = 0, maxRear = 0
  for (let tick = 1; tick < 400 && run.s < 40; tick++) {
    run.tick(ride(tick), tick * DT)
    const bike = run.bike
    if (!bike.grounded) {
      assert.equal(landing, 0)
      assert.ok(!bike.front.touching && !bike.rear.touching)
      assert.equal(bike.bankG, 0)
      if (++air >= 15) assert.ok(bike.front.compression < 0.01 && bike.rear.compression < 0.01)
    } else if (air) {
      if (!landing) {
        landing = tick
        atImpact = bike.front.compression
      }
      maxFork = Math.max(maxFork, bike.front.compression)
      maxRear = Math.max(maxRear, bike.rear.compression)
    }
  }
  assert.ok(air >= 18 && landing > 0)
  assert.ok(maxFork > atImpact + 0.025 && maxFork > FORK_SAG + 0.03)
  assert.ok(maxRear > REAR_SAG + 0.02)
  assert.ok(run.bike.front.compression < maxFork - 0.02)
  run.tick({ ...neutral, reset: true }, 10)
  assert.deepEqual(run, new Run(ground, { ...DEFAULTS }))
})

test('countersteering helps catch a drift without taking away the initial rear breakaway', () => {
  for (const direction of [-1, 1]) {
    const compare = (countersteer: number) => {
      const bike = flatBike(14)
      const settings = { ...DEFAULTS, countersteer }
      for (let i = 0; i < 36; i++) bike.step({ ...neutral, steer: direction }, settings)
      const slide = direction * bike.slipAngle
      for (let i = 0; i < 6; i++) bike.step({ ...neutral, steer: -direction }, settings)
      assert.ok(Math.abs(bike.lean) < 1e-9)
      const wheel = direction * bike.steerAngle
      for (let i = 0; i < 6; i++) bike.step({ ...neutral, steer: -direction }, settings)
      return { slide, wheel, remaining: direction * bike.slipAngle, yaw: direction * bike.yaw }
    }
    const off = compare(0)
    const on = compare(0.3)
    assert.ok(on.slide > 0.17 && Math.abs(on.slide - off.slide) < 1e-6)
    assert.ok(on.wheel < -0.01 && Math.abs(off.wheel) < 1e-9)
    assert.ok(on.remaining > 0 && on.remaining < off.remaining * 0.5)
    assert.ok(on.yaw < off.yaw)
  }
})

test('drift drag preserves speed only while the rear is looser than the front and the brake is off', () => {
  function speed(driftDrag: number, brake: boolean, rearGrip: number) {
    const bike = flatBike(14)
    for (let tick = 0; tick < 40; tick++) {
      bike.step({ ...neutral, steer: 0.75, brake }, { ...DEFAULTS, driftDrag, rearGrip })
    }
    return bike.speed
  }
  assert.ok(speed(DEFAULTS.driftDrag, false, 0.48) > speed(1, false, 0.48))
  assert.equal(speed(DEFAULTS.driftDrag, true, 0.48), speed(1, true, 0.48))
  assert.equal(speed(DEFAULTS.driftDrag, false, 0.81), speed(1, false, 0.81))
})

test('a wheel footprint averages real ground normals and leaves the collision height unchanged', async () => {
  const ground = await Ground.create()
  const run = new Run(ground, { ...CARVE_04 })
  let seams = 0
  for (let i = 1; i <= 250; i++) {
    run.tick(ride(i, 'carve04'), i * DT)
    const { front, velocity } = run.bike
    const dir = velocity.clone().setY(0).normalize()
    const hit = ground.probe(front.point, velocity, dir)!
    assert.equal(hit.point.y, front.point.y)
    assert.ok(Math.abs(hit.normal.length() - 1) < 1e-6)
    if (hit.normal.distanceTo(front.normal) > 0.001) seams++
  }
  assert.ok(seams > 10)
})
