import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { CARVE_08, DEFAULTS, type Settings } from '../src/debug/preset'
import { neutral, type Input } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { BANK_EXIT, station, TURN_IN } from '../src/tracks/track'
import { ride } from './ride'

function flat(firmness = 0) {
  const bike = new Bike(new Vector3(), 0, {
    probe(position, velocity) {
      return { point: position.clone().setY(0), normal: new Vector3(0, 1, 0), firmness,
        normalSpeed: velocity.y, compression: 0, touching: false }
    },
  }, DEFAULTS)
  bike.speed = 14
  return bike
}

function hold(bike: Bike, ticks: number, input: Partial<Input>, settings: Settings = DEFAULTS) {
  for (let i = 0; i < ticks; i++) bike.step({ ...neutral, ...input }, settings)
}

// Metres the rear contact trails to the right of the actual travel direction.
function rearOffset(bike: Bike) {
  const right = new Vector3(-bike.velocity.z, 0, bike.velocity.x).normalize()
  return bike.rear.point.clone().sub(bike.position).dot(right)
}

test('the rear sweeps outside each linked turn and carries across the steering reversal', () => {
  function link(steer: number) {
    const bike = flat(-1)
    hold(bike, 36, { steer })
    const sweep = -steer * rearOffset(bike)
    assert.ok(steer * bike.yaw > 0.1 && sweep > 0.1)
    hold(bike, 6, { steer: -steer })
    assert.ok(Math.abs(bike.lean) < 1e-6 && -steer * rearOffset(bike) > sweep * 0.6)
    const yaw = bike.yaw
    hold(bike, 36, { steer: -steer })
    assert.ok(steer * (bike.yaw - yaw) < -0.05 && steer * rearOffset(bike) > 0.1)
    return bike
  }
  const left = link(-1), right = link(1)
  assert.ok(Math.abs(left.position.x + right.position.x) < 1e-6)
  assert.ok(Math.abs(left.position.z - right.position.z) < 1e-6)
})

test('the rear steps farther out on loose dirt than on hardpack or Carve 08', () => {
  function sweep(firmness: number, settings: Settings) {
    const bike = flat(firmness)
    // Isolate tire response from the separate speed penalty on loose berms.
    hold(bike, 36, { steer: 1 }, { ...settings, bermCarry: 0 })
    return -rearOffset(bike)
  }
  const loose = sweep(-1, DEFAULTS)
  assert.ok(loose > sweep(1, DEFAULTS) + 0.02)
  assert.ok(loose > sweep(-1, CARVE_08) + 0.02)
})

test('a rear brake pulse starts a slide in a mild turn and grip returns progressively', () => {
  const coast = flat(), skid = flat()
  hold(coast, 18, { steer: 0.5 })
  hold(skid, 18, { steer: 0.5, rearBrake: true })
  assert.ok(rearOffset(skid) < rearOffset(coast) - 0.02)
  assert.ok(skid.frontUsed < skid.rearUsed && skid.rearUsed > 0.9)
  assert.equal(coast.rotation, coast.rearRotation)
  assert.ok(skid.rearRotation >= 0 && skid.rearRotation < skid.rotation * 0.8)
  const peak = skid.rearSkid
  assert.ok(peak > 0.5 && peak <= 1)
  hold(skid, 1, {})
  assert.ok(skid.rearSkid > 0 && skid.rearSkid < peak && rearOffset(skid) < -0.01)
  hold(skid, 90, {})
  assert.ok(skid.rearSkid < 0.01 && Math.abs(rearOffset(skid)) < 0.01)
  const gap = skid.rotation - skid.rearRotation
  hold(skid, 6, {})
  assert.ok(Math.abs(skid.rotation - skid.rearRotation - gap) < 0.01)
})

test('Shift cuts pedal power, slows more than coasting and yields to the stronger S brake', () => {
  function straight(input: Partial<Input>) {
    const bike = flat()
    hold(bike, 30, input)
    return bike
  }
  const rear = straight({ rearBrake: true, pedal: true })
  const both = straight({ brake: true, rearBrake: true, pedal: true })
  assert.equal(rear.speed, straight({ rearBrake: true }).speed)
  assert.equal(rear.cadence, 0)
  assert.ok(straight({}).speed > rear.speed && rear.speed > both.speed)
  assert.equal(both.speed, straight({ brake: true }).speed)
  assert.equal(rear.yaw, 0)
  hold(rear, 30, { pedal: true })
  assert.ok(rear.cadence > 0.5)
})

test('the rear brake cannot grab through a lifted rear wheel', () => {
  const coast = flat(), braked = flat()
  coast.rear.touching = braked.rear.touching = false
  hold(coast, 1, {})
  hold(braked, 1, { rearBrake: true })
  assert.equal(braked.rearUsed, 0)
  assert.equal(braked.rearSkid, 0)
  assert.equal(braked.speed, coast.speed)
  hold(braked, 1, { rearBrake: true })
  assert.ok(braked.rearUsed > 0 && braked.rearSkid > 0)
})

test('the rear brake cannot turn or slow the bike in flight', () => {
  const bike = flat()
  bike.grounded = false
  bike.position.y = 2
  bike.velocity.set(0, 0, -bike.speed)
  hold(bike, 18, { steer: 1, rearBrake: true })
  assert.ok(!bike.grounded && bike.velocity.y < 0)
  assert.equal(bike.rearSkid, 0)
  assert.equal(bike.velocity.z, -14)
  assert.equal(bike.position.x, 0)
  assert.equal(bike.yaw, 0)
})

test('two short Shift pulls deepen opposite drifts on the same wall-to-wall ride', async () => {
  const ground = await Ground.create()
  function link(rearDrift: number, pulse: boolean) {
    const run = new Run(ground, { ...DEFAULTS })
    let right = 0, left = 0
    for (let tick = 1; tick < 900 && run.s < BANK_EXIT; tick++) {
      // Use identical inputs and grip through entry, then change one thing.
      if (run.s >= TURN_IN) run.settings.rearDrift = rearDrift
      const rearBrake = pulse && ((tick >= 390 && tick < 402) || (tick >= 470 && tick < 482))
      run.tick({ ...ride(tick, 'high'), rearBrake }, tick * DT)
      assert.equal(run.recoveries, 0)
      assert.ok(Math.abs(run.side) < station(run.s).width)
      if (run.s >= 59 && run.s < 80) right = Math.max(right, run.bike.slipAngle)
      if (run.s >= 80 && run.s < 100) left = Math.max(left, -run.bike.slipAngle)
    }
    const { entry, exit, split } = run.carving
    assert.ok(entry && exit && split)
    return { right, left, entry, exit, split }
  }
  const original = link(0, false), loose = link(1, false), brake = link(1, true)
  assert.equal(original.entry, loose.entry)
  assert.equal(loose.entry, brake.entry)
  for (const side of ['right', 'left'] as const) {
    assert.ok(loose[side] > original[side] + 0.07)
    assert.ok(brake[side] > loose[side] + 0.04)
    assert.ok(brake[side] < 0.5)
  }
  assert.ok(brake.split > loose.split && brake.exit > brake.entry)
})
