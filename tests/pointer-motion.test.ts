import assert from 'node:assert/strict'
import test from 'node:test'
import { defaults, type ControlMode, type ControlProfile } from '../src/input/control-settings'
import { neutral } from '../src/input/keyboard'
import { PointerMotion } from '../src/input/pointer-motion'

const profile = defaults().trackpad

function controls(mode: ControlMode, overrides: Partial<ControlProfile> = {}) {
  const motion = new PointerMotion()
  const p = { ...profile, ...overrides }
  return {
    motion,
    move: (x: number, y: number, trackpad = false) => motion.move(x, y, mode, p, trackpad),
    scroll: (x: number, y: number) => motion.scroll(x, y, mode, p),
    sample: () => motion.sample(mode, p),
  }
}

test('position saturates without shifting the anchor and respects the profile', () => {
  const a = controls('position', { smoothing: 0, gain: 2, deadZone: 0.1 })
  a.move(0.04, -0.04)
  assert.deepEqual(a.sample(), neutral)
  a.move(0.46, -0.46)
  for (let i = 0; i < 120; i++) assert.deepEqual(a.sample(), { ...neutral, steer: 1, pedal: true })
  a.move(-0.5, 0.5)
  assert.deepEqual(a.sample(), neutral)
  a.move(-2, 1)
  assert.deepEqual(a.sample(), { ...neutral, steer: -1, brake: true })
  a.move(2, -1)
  assert.deepEqual(a.sample(), neutral)
  const inverted = controls('position', { invertY: true })
  inverted.move(0, -0.5)
  assert.ok(inverted.sample().brake)
})

test('relative steering filters once per step and recenters faster after a gesture', () => {
  const b = controls('gesture'), c = controls('hybrid')
  b.move(1, 0)
  for (let i = 0; i < 4; i++) c.move(0.25, 1)
  const first = b.sample()
  assert.ok(first.steer > 0 && first.steer < 1)
  assert.deepEqual(c.sample(), first)
  for (let i = 0; i < 10; i++) assert.ok(c.sample().steer > b.sample().steer)
  c.move(-1, -1)
  for (let i = 0; i < 6; i++) c.sample()
  assert.ok(c.sample().steer < 0)
  for (let i = 0; i < 80; i++) c.sample()
  assert.deepEqual(c.sample(), neutral)
})

test('forward gestures pedal for a second and a pull cuts power immediately', () => {
  const b = controls('gesture')
  b.move(0, -0.5)
  for (let i = 0; i < 60; i++) assert.ok(b.sample().pedal)
  assert.deepEqual(b.sample(), neutral)
  b.move(0, -0.5)
  b.move(0, 0.5)
  assert.deepEqual(b.sample(), { ...neutral, brake: true })
})

test('a compact gesture pumps without braking and releases once, even between steps', () => {
  for (const delay of [0, 6]) {
    const b = controls('gesture')
    b.move(0, 0.4)
    for (let i = 0; i < delay; i++) assert.ok(b.sample().brake)
    b.move(0, -0.4)
    const samples = Array.from({ length: 24 }, b.sample)
    assert.ok(samples[0].load)
    assert.ok(samples.every(s => !s.pedal && !s.brake))
    assert.equal(samples.filter(s => s.release).length, 1)
    assert.equal(samples.findIndex(s => s.release), samples.filter(s => s.load).length)
    assert.deepEqual(samples.at(-1), neutral)
  }
})

test('a sustained pull cannot rearm a pump after the gesture window expires', () => {
  const b = controls('gesture', { gestureMs: 100 })
  for (let i = 0; i < 10; i++) {
    b.move(0, 0.1)
    assert.deepEqual(b.sample(), { ...neutral, brake: true })
  }
  b.move(0, -0.5)
  for (let i = 0; i < 12; i++) assert.deepEqual(b.sample(), { ...neutral, pedal: true })
})

test('hybrid one-finger push pedals, return coasts, and mouse travel leaves speed to keys', () => {
  const c = controls('hybrid', { deadZone: 0.1 })
  c.move(0, -0.5)
  assert.deepEqual(c.sample(), neutral)
  c.move(0, -0.05, true)
  assert.deepEqual(c.sample(), neutral)
  c.move(0, -2, true)
  for (let i = 0; i < 120; i++) assert.deepEqual(c.sample(), { ...neutral, pedal: true })
  c.move(0.4, 0.05, true)
  assert.ok(c.sample().pedal)
  c.move(0, 0.5, true)
  const coast = c.sample()
  assert.ok(!coast.pedal && !coast.brake)
  c.scroll(0, 0.5)
  const brake = c.sample()
  assert.ok(brake.brake && !brake.pedal && brake.steer > 0)
})

test('a down-up gesture on the trackpad changes speed and leaves pumping to clicks', () => {
  const b = controls('gesture')
  b.move(0, 0.4, true)
  assert.deepEqual(b.sample(), { ...neutral, brake: true })
  b.move(0, -0.4, true)
  for (let i = 0; i < 20; i++) assert.deepEqual(b.sample(), { ...neutral, pedal: true })
})

test('two-finger strokes steer and change speed in each pointer mode without pumping', () => {
  for (const mode of ['position', 'gesture', 'hybrid'] as const) {
    const p = controls(mode)
    p.scroll(-1, -0.5)
    const up = p.sample()
    assert.ok(up.steer < 0 && up.pedal)
    p.scroll(0, 0.5)
    assert.ok(p.sample().brake)
    p.scroll(0, -0.5)
    for (let i = 0; i < 80; i++) {
      p.scroll(0, -0.002)
      const tail = p.sample()
      assert.ok(!tail.load && !tail.release && !tail.brake)
      if (i >= 18) assert.ok(!tail.pedal)
    }
    assert.deepEqual(p.sample(), neutral)
  }
})

test('a sideways two-finger swipe steers under rear brake and reverses before it fades', () => {
  for (const mode of ['position', 'gesture', 'hybrid'] as const) {
    const p = controls(mode)
    p.scroll(0, -1)
    assert.ok(p.sample().pedal)
    p.scroll(1, 0)
    const first = p.sample()
    assert.ok(first.steer > 0 && first.rearBrake && !first.pedal && !first.brake)
    p.scroll(-0.6, 0)
    for (let i = 0; i < 8; i++) {
      const reverse = p.sample()
      assert.ok(reverse.rearBrake && !reverse.pedal && !reverse.brake)
      if (i > 1) assert.ok(reverse.steer < 0)
    }
    for (let i = 0; i < 80; i++) {
      p.scroll(-0.002, 0)
      assert.equal(p.sample().rearBrake, false)
    }
    assert.deepEqual(p.sample(), neutral)
  }
})

test('vertical scrolling replaces a two-finger drift and clear drops pending brake pulses', () => {
  const p = controls('hybrid')
  for (const direction of [-1, 1]) {
    p.scroll(0.5, 0)
    assert.ok(p.sample().rearBrake)
    p.scroll(0, direction)
    const speed = p.sample()
    assert.equal(speed.rearBrake, false)
    assert.equal(speed.pedal, direction < 0)
    assert.equal(speed.brake, direction > 0)
  }
  p.scroll(1, 0)
  p.motion.clear()
  assert.deepEqual(p.sample(), neutral)
})

test('wheel momentum at 120 Hz cannot keep throttle or rear brake active at maximum gain', () => {
  const p = controls('hybrid', { gain: 2.5, deadZone: 0 })
  for (const [x, y] of [[1, 0], [0, -1]]) {
    p.scroll(x, y)
    for (let i = 0; i < 60; i++) {
      p.scroll(x / 110, y / 110)
      p.scroll(x / 110, y / 110)
      const input = p.sample()
      if (i >= 18) assert.ok(!input.pedal && !input.rearBrake)
    }
    p.motion.clear()
  }
})

test('clearing capture or changing mode discards motion, held drive and pending releases', () => {
  const b = controls('gesture')
  b.move(1, 0.5)
  b.move(0, -0.5)
  assert.ok(b.sample().load)
  b.motion.clear()
  for (let i = 0; i < 30; i++) assert.deepEqual(b.sample(), neutral)
  b.scroll(1, -1)
  assert.ok(b.sample().pedal)
  assert.deepEqual(b.motion.sample('hybrid', profile), neutral)
  assert.deepEqual(b.sample(), neutral)
  const keyboard = controls('keyboard')
  keyboard.move(1, 1)
  keyboard.scroll(-1, -1)
  assert.deepEqual(keyboard.sample(), neutral)
})
