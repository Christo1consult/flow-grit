import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Keyboard, neutral } from '../src/input/keyboard'
import { Clock, DT } from '../src/sim/clock'
import { crossing, Race } from '../src/race/race'
import { LENGTH, sections, station } from '../src/tracks/track'

test('opposing steer cancels, brakes win and held keys resume on release', () => {
  const keys = new Keyboard()
  for (const code of ['KeyA','KeyD','KeyW','KeyS']) keys.down(code, false)
  assert.deepEqual(keys.sample(), { ...neutral, brake: true })
  keys.up('KeyD')
  keys.up('KeyS')
  assert.deepEqual(keys.sample(), { ...neutral, steer: -1, pedal: true })
  keys.up('KeyW')
  assert.deepEqual(keys.sample(), { ...neutral, steer: -1 })
})

test('either Shift brakes the rear until both release, with S taking priority over both', () => {
  const keys = new Keyboard()
  keys.down('KeyD', false)
  keys.down('KeyW', false)
  keys.down('ShiftLeft', false)
  assert.deepEqual(keys.sample(), { ...neutral, steer: 1, rearBrake: true })
  keys.down('ShiftRight', false)
  keys.up('ShiftLeft')
  assert.deepEqual(keys.sample(), { ...neutral, steer: 1, rearBrake: true })
  keys.down('KeyS', false)
  assert.deepEqual(keys.sample(), { ...neutral, steer: 1, brake: true })
  keys.up('KeyS')
  assert.deepEqual(keys.sample(), { ...neutral, steer: 1, rearBrake: true })
  keys.up('ShiftRight')
  assert.deepEqual(keys.sample(), { ...neutral, steer: 1, pedal: true })
})

test('a release or reset is consumed once, clearing input discards stale edges', () => {
  const keys = new Keyboard()
  keys.down('Space', false)
  assert.equal(keys.sample().load, true)
  keys.up('Space')
  assert.equal(keys.sample().release, true)
  assert.deepEqual(keys.sample(), neutral)
  keys.down('KeyW', false)
  keys.down('ShiftLeft', false)
  keys.down('Space', false)
  keys.down('KeyR', false)
  assert.deepEqual(keys.sample(), { ...neutral, reset: true })
  keys.down('KeyR', true)
  keys.down('KeyW', true)
  keys.down('ShiftLeft', true)
  keys.up('Space')
  assert.deepEqual(keys.sample(), neutral)
  keys.down('Space', false)
  keys.up('Space')
  keys.down('KeyA', false)
  keys.down('ShiftRight', false)
  keys.clear()
  assert.deepEqual(keys.sample(), neutral)
})

test('slow frames flag lost simulation time, bound work and retain monotonic time', () => {
  const clock = new Clock()
  const steps: number[] = []
  clock.advance(1, now => steps.push(now))
  assert.equal(steps.length, 8)
  assert.ok(Math.abs(steps.at(-1)! - 1) < 1e-8)
  assert.equal(clock.lost, 1 - DT * 8)
  clock.advance(0, () => assert.fail('Paused clock stepped'))
})

test('gates reject backward, outside and out of order crossings and interpolate a single result', () => {
  const gate = station(0)
  assert.equal(crossing(new Vector3(0,0,1), new Vector3(0,0,-3), gate), 0.25)
  assert.equal(crossing(station(1).center, station(-1).center, gate), null)
  assert.equal(crossing(station(-1).point(11), station(1).point(11), gate), null)
  const race = new Race()
  race.phase = 'rolling'
  race.update(station(LENGTH - 1).center, station(LENGTH + 1).center, 1, 12)
  assert.equal(race.next, 0)
  for (const { start } of sections) {
    const row = station(start)
    race.update(row.center.clone().sub(row.forward), row.center.clone().add(row.forward), 2 + start / 10, 10)
  }
  race.update(station(LENGTH - 1).center, station(LENGTH + 1).center, 42, 13)
  assert.equal(race.phase, 'finished')
  assert.ok(Math.abs(race.elapsed - 40) < 1e-7)
  race.update(station(LENGTH - 1).center, station(LENGTH + 1).center, 44, 18)
  assert.ok(Math.abs(race.elapsed - 40) < 1e-7)
  assert.equal(race.finishSpeed, 13)
})
