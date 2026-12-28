import assert from 'node:assert/strict'
import test from 'node:test'
import { validInputBatch } from '../dev/playtest'
import { inputTrace, type InputRow } from '../src/debug/input-trace'
import { DEFAULTS } from '../src/debug/preset'
import { Keyboard, neutral } from '../src/input/keyboard'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { transitions } from './ride'

const ground = await Ground.create()

function capture() {
  const run = new Run(ground, { ...DEFAULTS })
  const rows: InputRow[] = []
  const trace = inputTrace(run, batch => {
    assert.ok(validInputBatch(batch))
    assert.ok(Buffer.byteLength(JSON.stringify(batch)) <= 16 * 1024)
    rows.push(...batch)
  })
  const keys = new Keyboard(trace.edge)
  let time = 0, id = 0
  function tick(input = keys.sample()) {
    const { bike, s, race: { phase } } = run
    if (input.reset) trace.mark('restart')
    run.tick(input, ++time * DT)
    if (phase === 'ready' && run.race.phase === 'rolling') trace.start(++id)
    trace.step(input, s, bike)
    if (phase !== 'finished' && run.race.phase === 'finished') trace.mark('finish')
  }
  return { keys, tick, rows, trace, run }
}

test('keep a launch-tick tap, drop idle keys, repeats and text, and close the right ride on R', () => {
  const { keys, tick, rows } = capture()
  keys.down('ShiftRight', false, 0)
  tick()
  keys.up('ShiftRight', 20)
  keys.down('KeyW', false, 21)
  keys.down('KeyA', false, 22)
  keys.down('KeyA', true, 23)
  keys.down('KeyA', false, 24)
  keys.up('KeyA', 25)
  keys.down('KeyX', false, 26)
  tick()
  keys.down('KeyR', false, 30)
  tick()
  assert.deepEqual(rows.map(row => row.event), ['down', 'down', 'up', 'sample', 'down', 'restart'])
  assert.deepEqual(rows.filter(row => 'code' in row).map(row => [row.code, row.ms, row.tick]),
    [['KeyW', 0, 0], ['KeyA', 1, 0], ['KeyA', 4, 0], ['KeyR', 9, 1]])
  assert.ok(rows[3].event === 'sample' && rows[3].input.steer === 0)
  keys.up('KeyR')
  keys.down('KeyD', false)
  tick()
  keys.down('KeyR', false)
  tick()
  assert.equal(rows[6].rideId, 2)
  assert.equal(rows[6].seq, 0)
  assert.equal(rows[6].tick, 0)
})

test('overlap, focus loss, one-tick Space release and recovery remain distinct', () => {
  const { keys, tick, rows, trace, run } = capture()
  keys.down('KeyD', false)
  tick()
  keys.down('KeyA', false)
  tick()
  keys.up('KeyD')
  tick()
  trace.mark('blur')
  keys.clear()
  tick()
  keys.down('Space', false)
  keys.up('Space')
  tick()
  tick()
  run.bike.position.x += 1000
  tick()
  trace.mark('pagehide')
  const samples = rows.filter(row => row.event === 'sample')
  assert.deepEqual(samples.map(row => row.input.steer), [1, 0, -1, 0, 0, 0, 0])
  assert.ok(samples[4].input.release && !samples[5].input.release)
  const reset = rows.find(row => row.event === 'recovery')
  assert.ok(reset && reset.resets === 1 && reset.tick === 7)
  assert.equal(rows.at(-1)?.event, 'pagehide')
})

test('pointer-only rollout and analog changes replay at 60 Hz without key events or device data', () => {
  const { tick, rows, run, trace } = capture()
  const turn = { ...neutral, steer: -1 / 3 }
  const pedal = { ...turn, pedal: true }
  const inputs = [
    turn, turn, pedal, { ...pedal, load: true }, { ...pedal, release: true }, pedal,
    ...Array.from({ length: 120 }, (_, i) => ({ ...pedal, steer: Math.sin(i / 8) / 5 })),
    neutral, { ...neutral, brake: true }, neutral, { ...neutral, rearBrake: true }, neutral, neutral,
  ]
  // A reused adapter object must never change an earlier sample or leak raw fields.
  const device = { ...neutral, clientX: 120, pointerType: 'mouse' }
  for (const input of inputs) tick(Object.assign(device, input))
  trace.mark('pause')
  assert.equal(rows[0].ms, 0)
  assert.equal(rows[0].tick, 1)
  assert.equal(rows.at(-1)?.event, 'pause')
  assert.ok(rows.every((row, seq) => row.seq === seq && row.rideId === 1 && !('code' in row)))
  const samples = rows.filter(row => row.event === 'sample')
  assert.equal(samples.length, inputs.length - 2) // Held turn and held neutral.
  const replay = new Run(ground, { ...DEFAULTS })
  let applied = neutral, next = 0
  for (let t = 1; t <= inputs.length; t++) {
    if (samples[next]?.tick === t) applied = samples[next++].input
    assert.deepEqual(applied, inputs[t - 1])
    replay.tick(applied, t * DT)
  }
  assert.deepEqual(replay.bike.position, run.bike.position)
  assert.equal(replay.bike.steerAngle, run.bike.steerAngle)
})

test('controller start and changes to each analog control survive batching at full precision', () => {
  const { tick, rows, trace } = capture()
  const pedal = { ...neutral, pedal: true, effort: 1 / 3 }
  const braking = { ...neutral, frontPressure: 1 / 7, rearPressure: 2 / 3 }
  const inputs = [
    { ...neutral, start: true }, neutral, pedal, { ...pedal, effort: 1.25 },
    braking, { ...braking, rearPressure: 1 }, braking, { ...braking, frontPressure: 0.75 },
    ...Array.from({ length: 64 }, (_, i) => ({ ...braking, steer: -2 / 7, weight: Math.sin(i / 7) })),
    neutral,
  ]
  for (const input of inputs) {
    const pad = { ...input, id: 'controller', axes: [0, 0] }
    tick(pad)
    tick(pad)
  }
  trace.mark('pause')
  const samples = rows.filter(row => row.event === 'sample')
  assert.deepEqual(samples.map(row => row.tick), inputs.map((_, i) => 2 * i + 1))
  assert.deepEqual(samples.map(row => row.input), inputs)
})

test('a held pedal key keeps analog turns and a between-tick tap in the same trace', () => {
  const { keys, tick, rows, trace } = capture()
  keys.down('KeyW', false)
  tick({ ...keys.sample(), steer: 0.25 })
  tick({ ...keys.sample(), steer: 0.5 })
  keys.down('KeyA', false)
  keys.up('KeyA')
  tick({ ...keys.sample(), steer: 0.5 })
  keys.up('KeyW')
  tick({ ...keys.sample(), steer: 0.5 })
  trace.mark('pause')
  assert.deepEqual(rows.filter(row => 'code' in row).map(row => [row.code, row.tick]),
    [['KeyW', 0], ['KeyA', 2], ['KeyA', 2], ['KeyW', 3]])
  assert.deepEqual(rows.filter(row => row.event === 'sample').map(row => [row.tick, row.input.steer, row.input.pedal]),
    [[1, 0.25, true], [2, 0.5, true], [3, 0.5, true], [4, 0.5, false]])
})

test('replaying only sampled changes reproduces a whole fixed-setting ride across batches', () => {
  const { keys, tick, rows, run } = capture()
  const steering = transitions('high')
  keys.down('KeyW', false)
  for (let t = 1; t <= 2400 && run.race.phase !== 'finished'; t++) {
    for (const [down, up, code] of steering) {
      if (t === down) keys.down(code, false)
      if (t === up) keys.up(code)
    }
    tick()
  }
  const finish = rows.at(-1)
  assert.ok(finish?.event === 'finish' && rows.length > 32)
  assert.ok(rows.every((row, seq) => row.seq === seq && row.rideId === 1))
  const samples = new Map(rows.filter(row => row.event === 'sample').map(row => [row.tick, row.input]))
  const replay = new Run(ground, { ...DEFAULTS })
  let input = neutral
  for (let t = 1; t <= finish.tick; t++) {
    input = samples.get(t) ?? input
    replay.tick(input, t * DT)
  }
  assert.equal(replay.race.elapsed, run.race.elapsed)
  assert.deepEqual(replay.bike.position, run.bike.position)
  assert.equal(replay.recoveries, 0)
})
