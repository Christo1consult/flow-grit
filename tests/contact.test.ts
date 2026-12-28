import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { CARVE_09, DEFAULTS, type Settings } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { DT } from '../src/sim/clock'

// Planes meet at z = 0. Travel starts toward negative z at 54 km/h.
function approach(settings: Settings, cross: number, grade: number, exitGrade = grade) {
  const bike = new Bike(new Vector3(0, 0, 4), 0, {
    probe(position, velocity) {
      const slope = position.z > 0 ? grade : exitGrade
      const normal = new Vector3(-cross, 1, -slope).normalize()
      const point = position.clone().setY(cross * position.x + slope * position.z)
      return { point, normal, normalSpeed: velocity.dot(normal), firmness: 0, compression: 0, touching: false }
    },
  }, settings)
  bike.speed = 15
  return bike
}

test('drifting across a smooth side slope keeps both tires down in either direction', () => {
  function drift(settings: Settings, steer: number) {
    // Turn uphill so the frame points higher than the direction of travel.
    const bike = approach(settings, steer * 0.6, 0.16)
    let air = 0, lifted = 0, slip = 0, normalSpeed = 0
    for (let tick = 0; tick < 60; tick++) {
      bike.step({ ...neutral, steer, pedal: true }, settings)
      if (!bike.grounded) air++
      if (!bike.front.touching || !bike.rear.touching) lifted++
      slip = Math.max(slip, steer * bike.slipAngle)
      normalSpeed = Math.max(normalSpeed, Math.abs(bike.front.normalSpeed))
    }
    return { air, lifted, slip, normalSpeed }
  }
  for (const steer of [-1, 1]) {
    const previous = drift(CARVE_09, steer)
    const current = drift(DEFAULTS, steer)
    assert.ok(previous.air > 20)
    assert.equal(current.air, 0)
    assert.equal(current.lifted, 0)
    assert.ok(current.slip > 0.15)
    assert.ok(current.normalSpeed < 1e-6)
  }
})

test('a slow front-wheel drop uses the available travel before the bike leaves the ground', () => {
  function edge(speed: number) {
    const bike = approach(DEFAULTS, 0, 0, 0.29)
    bike.position.z = 0.65 // front tire 3 cm before the edge
    bike.speed = speed
    bike.step(neutral, DEFAULTS)
    return bike
  }
  const slow = edge(9.6)
  assert.ok(slow.front.point.y < -0.035 && slow.rear.point.y === 0)
  assert.ok(slow.grounded && slow.rear.touching)
  assert.equal(slow.position.y, 0)
  // The face continues to fall away. The frame must follow its arc,
  // with no extra impulse when the suspension runs out of reach.
  slow.step(neutral, DEFAULTS)
  assert.ok(!slow.grounded && !slow.rear.touching)
  assert.ok(Math.abs(slow.velocity.y + 9.81 * DT) < 1e-8)
  assert.ok(!edge(15).grounded)
})

test('a sliding bike still launches off a ramp and falls under gravity onto the deck', () => {
  const bike = approach(DEFAULTS, 0, -0.2, 0)
  let air = 0, apex = 0
  for (let tick = 0; tick < 75; tick++) {
    const grounded = bike.grounded
    const vy = bike.velocity.y
    bike.step({ ...neutral, steer: 1 }, DEFAULTS)
    if (bike.grounded) continue
    if (air === 0) assert.ok(grounded && bike.slipAngle > 0.1 && bike.velocity.y > 0)
    else assert.ok(!grounded && Math.abs(bike.velocity.y - vy + 9.81 * DT) < 1e-8)
    assert.ok(!bike.front.touching && !bike.rear.touching)
    apex = Math.max(apex, bike.position.y)
    air++
  }
  assert.ok(air >= 18 && apex > 0.15)
  assert.ok(bike.grounded && bike.front.touching && bike.rear.touching)
})
