import assert from 'node:assert/strict'
import test from 'node:test'
import { CARVE_10, DEFAULTS, type Settings } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { drops, gap, rollers, station, table } from '../src/tracks/track'
import { ride, type Line } from './ride'

const ground = await Ground.create()

test('only the last five metres of each marked jump accept a grounded release', () => {
  const run = new Run(ground, { ...DEFAULTS })
  for (const { lip } of [table, gap]) {
    run.s = lip - 5.001
    assert.equal(run.popDistance, undefined)
    run.s = lip - 5
    assert.equal(run.popDistance, 5)
    run.s = lip
    assert.equal(run.popDistance, 0)
    run.bike.grounded = false
    assert.equal(run.popDistance, undefined)
    run.bike.grounded = true
    run.s = lip + 0.001
    assert.equal(run.popDistance, undefined)
  }
  for (const crest of [...rollers, ...drops.map(d => d.lip), table.knuckle, gap.knuckle]) {
    run.s = crest - 2
    assert.equal(run.popDistance, undefined)
  }
  run.s = table.lip - 2
  run.settings.hopOnRelease = true
  assert.equal(run.popDistance, undefined)
})

// Match the entire approach, including steering. A negative distance
// releases Space in flight, after scrubbing through the lip.
function cross(jump: typeof table, line: Line, releaseAt: number, settings: Settings = DEFAULTS) {
  const run = new Run(ground, { ...settings })
  let held = false, ticks = 0, air = 0, clearance = 0, landed = 0, impact = 0
  while (run.s < jump.end) {
    assert.ok(++ticks < 2000)
    const before = run.s
    const load = before >= jump.lip - 8 && before < jump.lip - releaseAt
    const wasGrounded = run.bike.grounded
    run.tick({ ...ride(ticks, line), load, release: held && !load }, ticks * DT)
    held = load
    assert.equal(run.recoveries, 0)
    if (run.s < jump.start) continue
    if (!run.bike.grounded) {
      assert.equal(landed, 0, 'landed back on the face or bounced')
      air++
    } else if (!wasGrounded) {
      landed = run.s
      impact = run.bike.impact
    }
    if (before < jump.knuckle && run.s >= jump.knuckle) {
      clearance = run.bike.position.y - station(jump.knuckle).center.y
    }
  }
  assert.ok(landed > jump.knuckle && landed < jump.end - 4)
  assert.ok(impact < 2.5)
  return { air, clearance, landed, impact, speed: run.bike.speed }
}

for (const jump of [table, gap]) {
  test(`a timed release adds height without changing the scrub at ${jump.lip} m`, () => {
    for (const line of ['center', 'high', 'low'] as const) {
      const scrub = cross(jump, line, -1)
      assert.deepEqual(scrub, cross(jump, line, -1, CARVE_10))
      for (const distance of [5, 3, 1]) {
        const popped = cross(jump, line, distance)
        assert.ok(popped.air > scrub.air)
        assert.ok(popped.clearance > scrub.clearance + 0.08)
      }
    }
    assert.deepEqual(cross(jump, 'center', 6), cross(jump, 'center', 6, CARVE_10))
  })
}

function preload() {
  const run = new Run(ground, { ...DEFAULTS })
  run.s = table.lip - 8
  const row = station(run.s)
  run.bike = new Bike(row.center.clone(), row.yaw, ground, run.settings)
  run.bike.speed = 15
  for (let tick = 1; tick <= 20; tick++) run.tick({ ...neutral, load: true }, tick * DT)
  assert.equal(run.bike.charge, 1)
  run.tick({ ...neutral, release: true }, 21 * DT)
  assert.equal(run.bike.popCharge, 1)
  return run
}

test('a queued hop clears on pause, reset or a fresh compression', () => {
  const paused = preload()
  paused.bike.cancelLoad()
  assert.equal(paused.bike.popCharge, 0)
  const reset = preload()
  reset.tick({ ...neutral, reset: true }, 22 * DT)
  assert.equal(reset.bike.popCharge, 0)
  const scrub = preload()
  scrub.tick({ ...neutral, load: true }, 22 * DT)
  assert.equal(scrub.bike.popCharge, 0)
})

test('a pop fires once and repeated airborne Space cycles leave the arc alone', () => {
  const run = preload()
  let tick = 21
  while (run.bike.grounded && tick < 45) run.tick(neutral, ++tick * DT)
  const bike = run.bike
  assert.ok(!bike.grounded && bike.velocity.y > 0)
  assert.equal(bike.popCharge, 0)
  assert.equal(bike.charge, 0)
  for (let i = 0; i < 12; i++) {
    const vy = bike.velocity.y
    run.tick({ ...neutral, load: i % 2 === 0, release: i % 2 === 1 }, ++tick * DT)
    assert.ok(Math.abs(bike.velocity.y - vy + 9.81 * DT) < 1e-8)
  }
})
