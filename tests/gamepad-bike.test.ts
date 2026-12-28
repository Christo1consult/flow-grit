import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { DEFAULTS } from '../src/debug/preset'
import { neutral, type Input } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { interpolate, pose } from '../src/view/rider'

function ride(input: Partial<Input>, ticks = 24, speed = 14, grade = 0) {
  const bike = new Bike(new Vector3(), 0, {
    probe(position, velocity) {
      const normal = new Vector3(0, 1, -grade).normalize()
      return { point: position.clone().setY(position.z * grade), normal, firmness: 0,
        normalSpeed: velocity.dot(normal), compression: 0, touching: false }
    },
  }, DEFAULTS)
  bike.speed = speed
  for (let tick = 0; tick < ticks; tick++) bike.step({ ...neutral, ...input }, DEFAULTS)
  return bike
}

test('partial and sprint effort scale drive and crank speed at launch and at speed', () => {
  for (const speed of [0, 14]) {
    const pedal = (effort?: number) => ride({ pedal: true, effort }, 24, speed)
    const coast = ride({}, 24, speed), partial = pedal(0.5), normal = pedal(1), sprint = pedal(1.25)
    assert.deepEqual(pose(pedal(0)), pose(coast))
    assert.deepEqual(pose(pedal()), pose(normal))
    assert.ok(coast.speed < partial.speed && partial.speed < normal.speed && normal.speed < sprint.speed)
    assert.ok(partial.crank > 0 && partial.crank < normal.crank && normal.crank < sprint.crank)
    assert.equal(normal.tuck, sprint.tuck)
  }
})

test('each trigger spends only its own grip and the two demands combine independently', () => {
  const front = ride({ frontPressure: 1 }), rear = ride({ rearPressure: 1 })
  const both = ride({ frontPressure: 1, rearPressure: 1 })
  assert.ok(front.frontUsed > 0 && front.rearUsed === 0 && front.rearSkid === 0)
  assert.ok(rear.frontUsed === 0 && rear.rearUsed > 0 && rear.rearSkid > 0)
  assert.ok(both.speed < front.speed && both.speed < rear.speed)
  assert.deepEqual(pose(rear), pose(ride({ rearBrake: true })))
  assert.deepEqual(pose(both), pose(ride({ brake: true })))
  const mixed = ride({ frontPressure: 0.7, rearPressure: 0.2 }, 1)
  assert.equal(mixed.frontUsed, ride({ frontPressure: 0.7 }, 1).frontUsed)
  assert.equal(mixed.rearUsed, ride({ rearPressure: 0.2 }, 1).rearUsed)
  assert.deepEqual(pose(both), pose(ride({ frontPressure: 1, rearPressure: 0.2, rearBrake: true })))
})

test('even a light squeeze interrupts sprint drive and pump gain', () => {
  assert.ok(ride({ load: true }, 1, 8, 0.3).pumpGain > 0)
  for (const brake of ['frontPressure', 'rearPressure'] as const) {
    const light = ride({ [brake]: 0.2 }), hard = ride({ [brake]: 1 })
    assert.ok(ride({}).speed > light.speed && light.speed > hard.speed)
    assert.ok(light.braking > 0 && light.braking < hard.braking)
    assert.deepEqual(pose(ride({ pedal: true, effort: 1.25, [brake]: 0.2 })), pose(light))
    assert.equal(ride({ load: true, [brake]: 0.2 }, 1, 8, 0.3).pumpGain, 0)
    light.step({ ...neutral, pedal: true, effort: 1.25 }, DEFAULTS)
    assert.ok(light.crank > 0)
  }
})

test('a lifted front cannot brake and shifting the rider in flight leaves the arc alone', () => {
  const lifted = ride({}), coast = ride({})
  lifted.front.touching = coast.front.touching = false
  lifted.step({ ...neutral, frontPressure: 1 }, DEFAULTS)
  coast.step(neutral, DEFAULTS)
  assert.equal(lifted.frontUsed, 0)
  assert.equal(lifted.speed, coast.speed)
  for (const bike of [lifted, coast]) {
    bike.position.y += 3
    bike.grounded = false
  }
  for (let tick = 0; tick < 24; tick++) {
    lifted.step({ ...neutral, weight: 1, frontPressure: 1, rearPressure: 1 }, DEFAULTS)
    coast.step(neutral, DEFAULTS)
  }
  assert.equal(lifted.grounded, false)
  assert.equal(lifted.weight, 1)
  assert.equal(lifted.pitch, coast.pitch)
  assert.deepEqual(lifted.position, coast.position)
  assert.deepEqual(lifted.velocity, coast.velocity)
})

test('weight moves progressively, loads opposite springs and redistributes tire grip', () => {
  const ahead = ride({ weight: 1 }), behind = ride({ weight: -1 }), centered = ride({})
  assert.ok(ahead.front.compression > centered.front.compression && centered.front.compression > behind.front.compression)
  assert.ok(ahead.rear.compression < centered.rear.compression && centered.rear.compression < behind.rear.compression)
  assert.equal(ahead.speed, behind.speed)
  assert.equal(ahead.yaw, 0)
  assert.equal(interpolate(pose(ahead), pose(behind), 0.5).weight, 0)
  const brake = { ...neutral, frontPressure: 0.2, rearPressure: 0.2 }
  ahead.step(brake, DEFAULTS)
  behind.step(brake, DEFAULTS)
  assert.ok(ahead.frontUsed < behind.frontUsed && ahead.rearUsed > behind.rearUsed)
  assert.ok(ahead.weight > 0 && ahead.weight < 1)
  for (let tick = 0; tick < 15; tick++) ahead.step(neutral, DEFAULTS)
  assert.equal(ahead.weight, 0)
})
