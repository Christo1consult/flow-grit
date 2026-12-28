import test from 'node:test'
import assert from 'node:assert/strict'
import { MathUtils } from 'three'
import { CHASE_01, DEFAULTS } from '../src/debug/preset'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { frameTilt } from '../src/view/rider'
import { ride } from './ride'

const rad = MathUtils.degToRad

test('the frame follows small leans and eases into a symmetric visual limit on steep banks', () => {
  assert.equal(DEFAULTS.maxLean, 55)
  assert.equal(CHASE_01.visualLean, 35)
  assert.equal(DEFAULTS.visualLean, 30)
  assert.ok(Math.abs(frameTilt(rad(12), 0, DEFAULTS.visualLean) - 0.82 * rad(12)) < 1e-9)
  for (const limit of [25, DEFAULTS.visualLean, CHASE_01.visualLean, 55]) {
    for (const bank of [0, 0.6, 1.12]) {
      let last = frameTilt(0, bank, limit)
      for (let degree = 1; degree <= DEFAULTS.maxLean; degree++) {
        const tilt = frameTilt(rad(degree), bank, limit)
        assert.ok(tilt >= last && tilt <= rad(limit))
        assert.equal(tilt, -frameTilt(-rad(degree), -bank, limit))
        last = tilt
      }
      assert.equal(last, rad(limit))
    }
  }
})

test('changing only visual lean leaves the whole 55° ride identical', async () => {
  const ground = await Ground.create()
  const a = new Run(ground, { ...DEFAULTS })
  const b = new Run(ground, { ...DEFAULTS, visualLean: 55 })
  let full = false
  for (let tick = 1; tick <= 2280; tick++) {
    a.tick(ride(tick), tick / 60)
    b.tick(ride(tick), tick / 60)
    assert.ok(a.bike.position.equals(b.bike.position))
    for (const key of ['yaw', 'lean', 'steerAngle', 'slipAngle', 'speed'] as const) {
      assert.equal(a.bike[key], b.bike[key])
    }
    if (a.bike.lean >= rad(55) - 1e-9 && a.bike.bankG > 0) {
      full = true
      assert.equal(frameTilt(a.bike.lean, a.bike.bankG, a.settings.visualLean), rad(30))
      assert.equal(frameTilt(b.bike.lean, b.bike.bankG, b.settings.visualLean), rad(55))
    }
  }
  assert.ok(full)
  assert.equal(a.race.phase, 'finished')
  assert.equal(a.recoveries, 0)
  assert.equal(a.race.elapsed, b.race.elapsed)
})
