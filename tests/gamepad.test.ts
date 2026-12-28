import assert from 'node:assert/strict'
import test from 'node:test'
import { GamepadControls } from '../src/input/gamepad'
import { neutral, type Input } from '../src/input/keyboard'
import { DEFAULTS } from '../src/debug/preset'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'

function controller() {
  const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false, touched: false }))
  const axes = [0, 0, 0, 0]
  const pad = { axes, buttons, connected: true, index: 1, mapping: 'standard' as const }
  let canceled = 0
  const controls = new GamepadControls(() => canceled++)
  const sample = (desktop: Input = neutral, steering = false) => controls.sample(desktop, steering, 'racing', [null, pad])
  return { pad, controls, sample, axes, buttons, canceled: () => canceled }
}

test('A starts one rollout, Y clears the ride once, and held controls cannot relaunch it', async () => {
  const { pad, controls, buttons, axes } = controller()
  const run = new Run(await Ground.create(), { ...DEFAULTS })
  let ticks = 0
  function step() {
    const input = controls.sample(neutral, false, run.race.phase, [pad])
    run.tick(input, ++ticks * DT)
    return input
  }
  axes[0] = axes[3] = -1
  buttons[10].pressed = true
  assert.deepEqual(step(), neutral)
  assert.equal(run.race.phase, 'ready')
  axes.fill(0)
  buttons[10].pressed = false
  buttons[0].pressed = true
  assert.deepEqual(step(), { ...neutral, start: true })
  assert.equal(run.race.phase, 'rolling')
  assert.equal(run.race.elapsed, 0)
  assert.ok(run.bike.speed > 0)
  axes[3] = -1
  for (let i = 0; i < 90; i++) assert.equal(step().start, undefined)
  assert.ok(run.race.elapsed > 0)
  buttons[3].pressed = buttons[10].pressed = true
  assert.deepEqual(step(), { ...neutral, reset: true })
  assert.equal(run.race.phase, 'ready')
  assert.equal(run.race.elapsed, 0)
  assert.equal(run.bike.speed, 0)
  assert.deepEqual(step(), neutral)
  buttons[0].pressed = buttons[3].pressed = buttons[10].pressed = false
  assert.deepEqual(step(), neutral)
  buttons[0].pressed = true
  assert.equal(step().effort, 1.25)
})

test('steering and weight are independent, with centered stick drift and trigger noise ignored', () => {
  const { axes, buttons, sample } = controller()
  axes.splice(0, 4, 0.08, -0.1, 1, -0.11)
  buttons[6].value = buttons[7].value = 0.03
  assert.deepEqual(sample(), neutral)
  axes[0] = -0.6
  axes[1] = -0.7
  const { weight, steer } = sample()
  assert.ok(weight && weight > 0 && weight < 1 && steer < 0 && steer > -1)
  axes[0] = 0.6
  axes[1] = 0.7
  assert.deepEqual(sample(), { ...neutral, weight: -weight, steer: -steer })
  assert.equal(sample({ ...neutral, steer: -1 }, true).steer, -1)
  assert.equal(sample(neutral, true).steer, 0) // A+D
  axes[0] = 0
  assert.equal(sample({ ...neutral, steer: 0.35 }).steer, 0.35)
})

test('right stick pedals progressively, sprints at full travel and coasts when pulled back', () => {
  const { axes, buttons, sample } = controller()
  axes[3] = 1
  assert.deepEqual(sample(), neutral)
  axes[3] = -0.46
  const partial = sample()
  assert.ok(partial.pedal && partial.effort && Math.abs(partial.effort - 0.5) < 1e-6)
  axes[3] = -0.85
  assert.equal(sample().effort, 1)
  axes[3] = -1
  assert.equal(sample().effort, 1.25)
  assert.deepEqual(sample({ ...neutral, rearBrake: true }), { ...neutral, rearBrake: true })
  buttons[6].value = 0.28
  buttons[7].value = 0.76
  const brakes = sample({ ...neutral, pedal: true })
  assert.ok(!brakes.pedal && !brakes.effort)
  assert.ok(Math.abs(brakes.frontPressure! - 0.25) < 1e-6)
  assert.ok(Math.abs(brakes.rearPressure! - 0.75) < 1e-6)
  buttons[6].value = buttons[7].value = 0
  assert.equal(sample().effort, 1.25)
})

test('left stick click holds compression and only the last release fires once', () => {
  const { buttons, sample } = controller()
  buttons[10].pressed = true
  assert.ok(sample().load)
  assert.deepEqual(sample({ ...neutral, release: true }), { ...neutral, load: true })
  buttons[10].pressed = false
  assert.deepEqual(sample(), { ...neutral, release: true })
  assert.deepEqual(sample(), neutral)
  buttons[10].pressed = true
  sample()
  buttons[10].pressed = false
  assert.deepEqual(sample({ ...neutral, load: true }), { ...neutral, load: true })
})

test('blur and disconnect discard held inputs without a pop and unsupported pads leave desktop input alone', () => {
  const { controls, pad, buttons, axes, sample, canceled } = controller()
  const desktop = { ...neutral, pedal: true }
  assert.deepEqual(controls.sample(desktop, false, 'ready', [null, { ...pad, mapping: '' }]), desktop)
  assert.ok(!controls.connected)
  buttons[10].pressed = true
  axes[3] = -1
  assert.ok(sample().load && controls.connected)
  controls.clear()
  assert.deepEqual(sample(), neutral)
  buttons[10].pressed = false
  assert.deepEqual(sample(), neutral)
  axes[3] = 0
  assert.deepEqual(sample(), neutral)
  buttons[10].pressed = true
  assert.ok(sample().load)
  pad.connected = false
  assert.deepEqual(sample(desktop), desktop)
  assert.ok(!controls.connected)
  assert.equal(canceled(), 1)
  buttons[10].pressed = false
  pad.connected = true
  assert.deepEqual(sample(), neutral)
})
