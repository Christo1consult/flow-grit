import type { Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CARVE_03, CARVE_04, CARVE_05, CARVE_08, CARVE_09, CHASE_01, DEFAULTS } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Clock } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { BANK_EXIT, LENGTH, station, REVISION, TURN_IN } from '../src/tracks/track'
import { ride, type Line } from './ride'

const ground = await Ground.create()
function replay(fps: number, line: Line = 'center', tireResponse?: number) {
  const preset = { previous: CARVE_03, carve04: CARVE_04, carve05: CARVE_05,
    carve07Center: CHASE_01, carve07High: CHASE_01, carve07Low: CHASE_01,
    carve08Center: CARVE_08, carve08High: CARVE_08, carve08Low: CARVE_08,
    carve09Center: CARVE_09, carve09High: CARVE_09, carve09Low: CARVE_09,
    center: DEFAULTS, high: DEFAULTS, low: DEFAULTS }[line]
  const run = new Run(ground, { ...preset, tireResponse: tireResponse ?? preset.tireResponse })
  const clock = new Clock()
  let tick = 0
  let maxOffset = 0
  const poses: { position: Vector3, yaw: number, lean: number }[] = []
  for (let frame = 0; frame < fps * 38; frame++) {
    clock.advance(1 / fps, now => {
      run.tick(ride(++tick, line), now)
      maxOffset = Math.max(maxOffset, Math.abs(run.side) / station(run.s).width)
      poses.push({ position: run.bike.position.clone(), yaw: run.bike.yaw, lean: run.bike.lean })
    })
  }
  assert.equal(tick, 2280)
  assert.equal(clock.lost, 0)
  assert.equal(run.recoveries, 0)
  assert.ok(maxOffset < 1)
  assert.equal(run.race.phase, 'finished')
  assert.ok(run.race.elapsed > 25 && run.race.elapsed < 45)
  const { carving } = run
  assert.ok(!carving.interrupted && carving.line !== undefined)
  assert.ok(carving.entry && carving.sExit && carving.exit)
  if (line === 'low' || line.endsWith('Low')) assert.ok(carving.exit < carving.sExit)
  else assert.ok(carving.sExit >= carving.entry && carving.exit >= carving.sExit)
  const time = run.race.elapsed
  const kmh = run.race.finishSpeed * 3.6
  run.tick({ ...neutral, reset: true }, 39)
  assert.equal(run.race.phase, 'ready')
  assert.equal(run.race.elapsed, 0)
  assert.equal(run.carving.entry, undefined)
  return { poses, time, kmh, carving }
}

test('same no-hop ride at 30, 60 and 120 fps matches at every tick through the finish', () => {
  const reference = replay(60)
  for (const fps of [30, 120]) {
    const other = replay(fps)
    let maxError = 0
    reference.poses.forEach(({ position, yaw, lean }, i) => {
      const next = other.poses[i]
      maxError = Math.max(maxError, position.distanceTo(next.position))
      assert.equal(yaw, next.yaw)
      assert.equal(lean, next.lean)
    })
    console.log(REVISION, fps, 'fps vs 60 fps. Maximum error (m)', maxError)
    assert.ok(maxError < 0.1)
    assert.ok(Math.abs(reference.time - other.time) < 1e-6)
  }
})

test('riding wall to wall beats the middle and the inside cut over the full linked split', () => {
  const high = replay(60, 'high').carving
  const center = replay(60).carving
  const low = replay(60, 'low').carving
  assert.ok(high.line! > 1.5 && low.line! < -1.5)
  assert.ok(Math.abs(center.line!) < 0.5)
  assert.equal(high.entry, low.entry)
  assert.equal(high.entry, center.entry)
  assert.ok(high.split! + .1 < center.split! && center.split! < low.split!)
  assert.ok(high.split! + .35 < low.split!)
  assert.ok(high.exit! > center.exit! && high.exit! > low.exit! + 2 && low.exit! > 12)
  console.log({ high, center, low })
})

test('the longer descent keeps all three lines near 30 s at the established pace', () => {
  for (const line of ['center', 'high', 'low'] as const) {
    const { time } = replay(60, line)
    const kmh = LENGTH * 3.6 / time
    assert.ok(time > 28 && time < 33)
    assert.ok(kmh > (line === 'low' ? 52 : 53) && kmh < 58)
  }
})

function compareLag(line: Line, lag: number, variant: number) {
  const [a, b, repeat] = [lag, variant, lag].map(tireResponse => {
    const { time, kmh, carving } = replay(60, line, tireResponse)
    console.log({ tireResponse, time, kmh, carving })
    return { time, kmh, carving }
  })
  assert.deepEqual(repeat, a)
  assert.notEqual(a.carving.line, b.carving.line)
}

test('restoring tire response reproduces previous center rides', () => {
  compareLag('previous', CARVE_03.tireResponse, 0)
  compareLag('carve04', CARVE_04.tireResponse, 0.18)
  compareLag('carve05', CARVE_05.tireResponse, 0.155)
  compareLag('carve07Center', CHASE_01.tireResponse, 0.18)
})

test('Carve 08 keeps the same finish times on its original inputs', () => {
  for (const [line, time] of [['carve08Center', 30.003], ['carve08High', 29.913], ['carve08Low', 31.580]] as const) {
    assert.ok(Math.abs(replay(60, line).time - time) < 0.0005)
  }
})

test('Carve 09 keeps the same finish times on its original inputs', () => {
  for (const [line, time] of [['carve09Center', 30.448], ['carve09High', 29.832], ['carve09Low', 31.621]] as const) {
    assert.ok(Math.abs(replay(60, line).time - time) < 0.0005)
  }
})

for (const [preset, line] of [
  [CARVE_08, 'carve08Center'], [CARVE_09, 'carve09Center'], [DEFAULTS, 'center'],
] as const) {
  test('restoring tire response reproduces the linked turns on ' + line, () => {
    // The same inputs diverge in the rocks, so compare up to the berm exit.
    const [a, b, repeat] = [preset.tireResponse, 0.13, preset.tireResponse].map(tireResponse => {
      const run = new Run(ground, { ...preset })
      for (let tick = 1; tick <= 1000 && run.s < BANK_EXIT; tick++) {
        if (run.s >= TURN_IN) run.settings.tireResponse = tireResponse
        run.tick(ride(tick, line), tick / 60)
        assert.equal(run.recoveries, 0)
        assert.ok(Math.abs(run.side) < station(run.s).width)
      }
      assert.ok(run.carving.split)
      return run.carving
    })
    assert.deepEqual(a, repeat)
    assert.equal(a.entry, b.entry)
    assert.notEqual(a.line, b.line)
  })
}
