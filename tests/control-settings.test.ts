import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { defaults, restoreControls, saveControls } from '../src/input/control-settings'
import { Keyboard, neutral } from '../src/input/keyboard'
import { combine } from '../src/input/pointer'

test('keyboard steering overrides a pointer turn, including A+D, then hands it back', () => {
  const keys = new Keyboard()
  const pointer = { ...neutral, steer: 0.4, load: true }
  const sample = () => combine(keys.sample(), keys.steering, pointer)
  keys.down('KeyW', false)
  const rolling = { ...pointer, pedal: true }
  assert.deepEqual(sample(), rolling)
  keys.down('KeyA', false)
  assert.deepEqual(sample(), { ...rolling, steer: -1 })
  keys.down('KeyD', false)
  assert.deepEqual(sample(), { ...rolling, steer: 0 })
  keys.up('KeyA')
  assert.deepEqual(sample(), { ...rolling, steer: 1 })
  keys.up('KeyD')
  assert.deepEqual(sample(), rolling)
})

test('either source can override pedaling, rear braking or the whole input on restart', () => {
  const pedal = { ...neutral, pedal: true }
  const rear = { ...neutral, rearBrake: true }
  const brake = { ...neutral, brake: true }
  const reset = { ...neutral, reset: true }
  const active = { ...neutral, steer: 1, pedal: true, release: true }
  for (const [a, b, expected] of [[pedal, rear, rear], [pedal, brake, brake], [rear, brake, brake], [active, reset, reset]]) {
    assert.deepEqual(combine(a, true, b), expected)
    assert.deepEqual(combine(b, false, a), expected)
  }
})

test('a shared pump releases only when the last source lets go', () => {
  const held = { ...neutral, load: true }
  const up = { ...neutral, release: true }
  assert.deepEqual(combine(held, false, held), held)
  assert.deepEqual(combine(held, false, up), held)
  assert.deepEqual(combine(up, false, held), held)
  assert.deepEqual(combine(up, false, neutral), up)
  assert.deepEqual(combine(neutral, false, up), up)
  assert.deepEqual(combine(up, false, up), up)
})

const key = 'flow-grit.controls.v1'
function storage(t: TestContext, blocked = false) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      if (blocked) throw new Error('Storage unavailable')
      return {
        getItem: (name: string) => data.get(name) ?? null,
        setItem: (name: string, value: string) => data.set(name, value),
      }
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  return data
}

test('mouse and trackpad profiles round trip independently, including range endpoints', t => {
  const data = storage(t)
  assert.deepEqual(restoreControls(), defaults())
  const controls = defaults()
  controls.mode = 'gesture'
  controls.device = 'mouse'
  controls.natural = false
  controls.mouse = { gain: 0.3, smoothing: 0, deadZone: 0, recenter: 1, gestureMs: 90, invertY: true }
  controls.trackpad = { gain: 2.5, smoothing: 0.2, deadZone: 0.3, recenter: 12, gestureMs: 400, invertY: false }
  assert.equal(saveControls(controls), true)
  assert.deepEqual([...data.keys()], [key])
  assert.deepEqual(restoreControls(), controls)
  controls.device = 'trackpad'
  controls.mode = 'keyboard'
  assert.equal(saveControls(controls), true)
  assert.deepEqual(restoreControls(), controls)
})

test('malformed saves fall back per field while retaining valid profile settings', t => {
  const data = storage(t)
  for (const bad of ['{', 'null', '[]', '"gesture"']) {
    data.set(key, bad)
    assert.deepEqual(restoreControls(), defaults())
  }
  data.set(key, JSON.stringify({
    mode: 'invalid', device: 'pen', natural: 'false',
    mouse: { gain: '1', smoothing: -0.01, recenter: 12.1, invertY: true, unknown: 3 },
    trackpad: { gain: 1.45, deadZone: 0.31, gestureMs: 89, invertY: 1 },
  }))
  const expected = defaults()
  expected.mouse.invertY = true
  expected.trackpad.gain = 1.45
  assert.deepEqual(restoreControls(), expected)
})

test('blocked storage preserves session controls and falls back to device defaults', t => {
  storage(t, true)
  const controls = defaults()
  controls.mouse.gain = 1.5
  assert.equal(saveControls(controls), false)
  assert.equal(controls.mouse.gain, 1.5)
  assert.deepEqual(restoreControls(), defaults())
})
