import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import test from 'node:test'
import { join, resolve } from 'node:path'
import { isFileServingAllowed, resolveConfig } from 'vite'
import { playtestLog, validInputBatch } from '../dev/playtest'
import { neutral } from '../src/input/keyboard'

const metrics = {
  rideId: 1, seq: 0, tick: 0, ms: 0, meters: -5, seconds: 0, kmh: 0,
  steerDeg: -1.2, leanDeg: -12, slipDeg: 3.6, resets: 0,
}
const press = { ...metrics, event: 'down', code: 'KeyD' }
const sample = { ...metrics, event: 'sample', input: { ...neutral, steer: 1, rearBrake: true } }
const pause = { ...metrics, event: 'pause' }

test('Vite blocks both playtest logs while retaining its built-in file restrictions', async () => {
  const base = { configFile: false as const, logLevel: 'silent' as const }
  const defaults = await resolveConfig(base, 'serve')
  const config = await resolveConfig({ ...base, plugins: [playtestLog()] }, 'serve')
  for (const glob of defaults.server.fs.deny) assert.ok(config.server.fs.deny.includes(glob), glob)
  for (const file of ['feedback.jsonl', 'inputs.jsonl']) {
    assert.equal(isFileServingAllowed(config, resolve('.playtest', file)), false)
  }
  assert.ok(isFileServingAllowed(config, resolve('src/main.ts')))
})

test('a batch holds one to 32 rows and rejects a single invalid entry', () => {
  const rows = Array.from({ length: 32 }, (_, seq) => ({ ...sample, seq }))
  assert.ok(validInputBatch([press]))
  assert.ok(validInputBatch(rows))
  for (const invalid of [null, press, [], [...rows, press], [press, null, sample], [press, {}, pause]]) {
    assert.equal(validInputBatch(invalid), false)
  }
})

test('only game key transitions carry codes, and only samples carry controls', () => {
  for (const code of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyR']) {
    assert.ok(validInputBatch([{ ...press, code }, { ...press, code, event: 'up' }]))
  }
  for (const event of ['blur', 'pause', 'pagehide', 'recovery', 'finish', 'restart']) {
    assert.ok(validInputBatch([{ ...metrics, event }]))
  }
  for (const invalid of [
    { ...press, code: 'KeyQ' }, { ...press, code: 'Shift' }, { ...press, code: ['KeyD'] },
    { ...metrics, event: 'up' }, { ...metrics, event: 'sample' }, { ...metrics, event: 'keydown' },
    { ...press, input: neutral }, { ...sample, code: 'KeyA' }, { ...pause, code: 'Space' },
    { ...pause, input: neutral }, { ...press, key: 'd' }, { ...pause, text: '' },
  ]) assert.equal(validInputBatch([invalid]), false)
})

test('sampled steering is normalized and the original buttons are required booleans', () => {
  for (const steer of [-1, -1 / 3, 0, 0.5, 1]) assert.ok(validInputBatch([{ ...sample, input: { ...neutral, steer } }]))
  for (const steer of [-1.00001, 1.00001, Infinity, NaN, null, false, '0']) {
    assert.equal(validInputBatch([{ ...sample, input: { ...neutral, steer } }]), false)
  }
  for (const key of Object.keys(neutral)) {
    const partial = { ...neutral } as Record<string, unknown>
    delete partial[key]
    assert.equal(validInputBatch([{ ...sample, input: partial }]), false)
    if (key !== 'steer') assert.equal(validInputBatch([{ ...sample, input: { ...neutral, [key]: 1 } }]), false)
  }
  for (const input of [null, [], { ...neutral, clientX: 120 }, { ...neutral, code: 'KeyA' }]) {
    assert.equal(validInputBatch([{ ...sample, input }]), false)
  }
  assert.equal(validInputBatch([{ ...sample, pointerType: 'mouse' }]), false)
})

test('optional controller fields accept only normalized values and no device metadata', () => {
  const valid = (fields: object) => validInputBatch([{ ...sample, input: { ...neutral, ...fields } }])
  assert.ok(valid({ start: true, weight: -1, effort: 1.25, pedal: true }))
  assert.ok(valid({ start: false, weight: 1, frontPressure: 1, rearPressure: 0 }))
  assert.equal(valid({ start: 1 }), false)
  assert.equal(valid({ weight: 0, id: 'controller' }), false)
  for (const [key, min, max] of [
    ['weight', -1, 1], ['effort', 0, 1.25], ['frontPressure', 0, 1], ['rearPressure', 0, 1],
  ] as const) {
    for (const value of [min, 1 / 3, max]) assert.ok(valid({ [key]: value }))
    for (const value of [min - 0.001, max + 0.001, NaN, Infinity, null, '1', true]) {
      assert.equal(valid({ [key]: value }), false)
    }
  }
})

test('the input report shows partial turns while preserving keyboard and overlap labels', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'flow-grit-inputs-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(join(cwd, '.playtest'))
  const rows = [
    { ...sample, input: { ...neutral, steer: -0.375, pedal: true } },
    { ...sample, input: { ...neutral, steer: 0.5, load: true } },
    { ...sample, input: { ...neutral, start: true, weight: 0.5, pedal: true, effort: 1.25 } },
    { ...sample, input: { ...neutral, weight: -1, frontPressure: 0.4, rearPressure: 0.25 } },
    press, sample, { ...press, code: 'KeyA' }, { ...sample, input: neutral },
  ].map((row, seq) => JSON.stringify({ ...row, seq }))
  writeFileSync(join(cwd, '.playtest', 'inputs.jsonl'), rows.join('\n'))
  const report = execFileSync(process.execPath, ['--import', import.meta.resolve('tsx'), resolve('dev/inputs.ts')],
    { cwd, encoding: 'utf8' })
  for (const label of [
    '→ left 37.5% · pedal', '→ right 50% · load', '↓ KeyD', '→ right · rear brake', '→ center (A+D)',
    '→ center · start · weight forward 50% · sprint 125%', '→ center · weight back 100% · front brake 40% · rear brake 25%',
  ]) {
    assert.ok(report.includes(label), label)
  }
})

test('measurements must be finite and IDs, counters and elapsed values stay in range', () => {
  for (const key of Object.keys(metrics)) {
    for (const value of [null, '1', Infinity, NaN]) {
      assert.equal(validInputBatch([{ ...press, [key]: value }]), false)
    }
  }
  assert.equal(validInputBatch([{ ...press, rideId: 0 }]), false)
  for (const key of ['rideId', 'seq', 'tick', 'resets']) {
    for (const value of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(validInputBatch([{ ...press, [key]: value }]), false)
    }
  }
  for (const key of ['ms', 'seconds', 'kmh']) {
    assert.equal(validInputBatch([{ ...press, [key]: -0.1 }]), false)
  }
})
