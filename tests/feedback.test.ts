import assert from 'node:assert/strict'
import test from 'node:test'
import { Carving } from '../src/debug/carving'
import {
  BASELINE, CARVE_01, CARVE_02, CARVE_03, CARVE_04, CARVE_05, CARVE_06, CARVE_07, CARVE_08,
  CARVE_09, CARVE_10, CHASE_01, DEFAULTS, fromOverrides, overrides, presetName, RHYTHM, validSettings,
} from '../src/debug/preset'
import { DT } from '../src/sim/clock'
import { BANK_EXIT, TURN_IN } from '../src/tracks/track'

test('saved overrides round trip every preset and clear with restore defaults', () => {
  for (const setup of [BASELINE, RHYTHM, CARVE_01, CARVE_02, CARVE_03, CARVE_04, CARVE_05,
    CARVE_06, CARVE_07, CHASE_01, CARVE_08, CARVE_09, CARVE_10, DEFAULTS, { ...DEFAULTS, lipPop: 2.5 },
    { ...DEFAULTS, rearGrip: 0.65 }, { ...DEFAULTS, maxLean: 35, visualLean: 31 }]) {
    const saved = JSON.parse(JSON.stringify(overrides(setup)))
    const restored = fromOverrides(saved)
    assert.ok(validSettings(restored))
    assert.deepEqual(restored, setup)
  }
  assert.deepEqual(overrides(DEFAULTS), {})
  assert.deepEqual({ ...CARVE_02, bankLoad: 1 }, CARVE_03)
  assert.deepEqual({ ...CARVE_05, maxLean: 55, visualLean: 35 }, CARVE_06)
  assert.deepEqual(CHASE_01, { ...CARVE_07, chase: true, horizontalFov: 136, motionBlur: 0.55 })
  assert.deepEqual({ ...CARVE_06, bermCarry: 1 }, CARVE_07)
  assert.equal(presetName(CARVE_06), 'Carve 06')
  assert.equal(presetName(CARVE_07), 'Carve 07')
  assert.equal(presetName(CHASE_01), 'Carve 07 · Chase 01')
  assert.equal(presetName(CARVE_08), 'Carve 08 · Chase 01')
  assert.deepEqual({ ...CARVE_08, rearDrift: 1 }, CARVE_09)
  assert.equal(presetName(CARVE_09), 'Carve 09 · Chase 01')
  assert.deepEqual({ ...CARVE_09, groundContact: true }, CARVE_10)
  assert.equal(presetName(CARVE_10), 'Carve 10 · Chase 01')
  assert.deepEqual({ ...DEFAULTS, lipPop: 0 }, CARVE_10)
  assert.ok(DEFAULTS.lipPop > 0)
  assert.equal(presetName(DEFAULTS), 'Carve 11 · Chase 01')
  assert.deepEqual(fromOverrides({ horizontalFov: 120, height: 1.2 }), { ...DEFAULTS, horizontalFov: 120, height: 1.2 })
  assert.ok(validSettings({ ...DEFAULTS, horizontalFov: 180 }))
  assert.deepEqual(overrides({ ...DEFAULTS, centerGain: 1.2, contacts: true }), { centerGain: 1.2, contacts: true })
})

test('existing overrides inherit stable contact and lip pop unless explicitly disabled', () => {
  const saved = { rearDrift: 0.5, visualLean: 28, height: 0.65, lookAhead: 0.75 }
  assert.deepEqual(fromOverrides(saved), { ...DEFAULTS, ...saved })
  assert.deepEqual(overrides(CARVE_09), { groundContact: false, lipPop: 0 })
  assert.deepEqual(overrides(CARVE_10), { lipPop: 0 })
  assert.deepEqual(fromOverrides({ ...saved, groundContact: false }), { ...CARVE_09, ...saved, lipPop: DEFAULTS.lipPop })
  assert.deepEqual(fromOverrides({ ...saved, lipPop: 0 }), { ...CARVE_10, ...saved })
})

test('old single-grip saves carry both tires and unrelated changes into the new preset', () => {
  assert.deepEqual(fromOverrides({ grip: 0.81, distance: 2.3 }), { ...DEFAULTS, frontGrip: 0.81, rearGrip: 0.81, distance: 2.3 })
  assert.deepEqual(fromOverrides({ grip: 0.76, pump: 1.9 }), { ...DEFAULTS, frontGrip: 0.76, rearGrip: 0.76, pump: 1.9 })
  assert.deepEqual(fromOverrides({ grip: 0.8, frontGrip: 0.92 }), { ...DEFAULTS, frontGrip: 0.92, rearGrip: 0.8 })
  assert.deepEqual(fromOverrides({ grip: -1, pump: 1.9 }), DEFAULTS)
})

test('stored settings must match the tuning panel types and limits', () => {
  assert.equal(validSettings(null), false)
  assert.equal(validSettings({}), false)
  for (const invalid of [
    { distance: 0 }, { maxLean: 65 }, { visualLean: 60 }, { frontGrip: NaN }, { rearGrip: 0.2 }, { tireResponse: '0.05' },
    { springRate: 0 }, { rebound: -1 }, { suspension: 0 }, { driftDrag: 0 }, { rearDrift: -0.05 }, { rearDrift: 1.55 }, { countersteer: 1 },
    { fastBank: -1 }, { bermCarry: -0.05 }, { bermCarry: 1.3 }, { wheelSteering: 0 }, { pedalBoost: 7 },
    { contacts: 'false' }, { groundContact: 1 }, { hopOnRelease: null }, { lipPop: -0.1 }, { lipPop: 2.6 }, { unknown: true },
    { chase: 1 }, { horizontalFov: 181 }, { motionBlur: -0.1 }, { motionBlur: 2.1 }, { bankCap: 31 },
    { blurArea: -1 }, { blurArea: 101 }, { flatDelay: -0.1 }, { flatDelay: 0.41 },
  ]) {
    assert.equal(validSettings({ ...DEFAULTS, ...invalid }), false)
  }
})

test('the berm split interpolates both crossings and rejects interrupted rides', () => {
  const clean = new Carving()
  const interrupted = new Carving()
  for (const carving of [clean, interrupted]) {
    carving.sample(TURN_IN - 0.25, 0, 12, 0)
    carving.sample(TURN_IN + 0.75, 0, 12, 0)
    carving.sample(BANK_EXIT - 0.75, 0, 12, 0)
    assert.equal(carving.split, undefined)
    if (carving === interrupted) carving.recovery()
    carving.sample(BANK_EXIT + 0.25, 0, 12, 0)
    carving.sample(BANK_EXIT + 1, 0, 12, 0)
  }
  assert.equal(clean.split, 2.5 * DT)
  assert.equal(interrupted.split, undefined)
})
