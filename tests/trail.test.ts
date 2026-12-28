import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { CARVE_08, CARVE_09, DEFAULTS, type Settings } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import {
  BANK_EXIT, BANK_MID, bends, DESCENT, drops, gap, LENGTH, relief, rocks, roots, sections,
  SHOULDER, station, stations, table, TURN_IN,
} from '../src/tracks/track'
import { ride } from './ride'

const ground = await Ground.create()

test('narrow dirt opens up at the berm with continuous wheel support on both sides', () => {
  assert.ok(station(0).width < 2 && station(BANK_MID).width > 2.5)
  assert.ok(Math.abs(station(0).center.y - station(LENGTH).center.y - DESCENT) < 1e-6)
  for (const row of stations) {
    if (row.s < 0 || row.s > LENGTH) continue
    assert.ok(row.width >= 1.69 && row.width <= 2.91)
    for (const side of [-1, 1]) {
      for (const offset of [row.width, SHOULDER - 0.2]) {
        const point = row.point(side * offset)
        const hit = ground.probe(point, new Vector3())
        const cut = row.s >= gap.lip && row.s <= gap.knuckle
        assert.ok(hit && hit.normal.y > (cut ? 0 : .32), 'Missing ground near ' + row.s)
        assert.ok(Math.abs(hit.point.y - point.y) < 0.05)
      }
    }
  }
})

test('technical features lift the actual tire contacts and leave a smoother side', () => {
  for (const [at, offset, , , height] of rocks) {
    const row = station(at)
    const top = row.point(offset)
    const hit = ground.probe(top, new Vector3())!
    const base = row.center.y + row.right.y * offset
    assert.ok(hit.point.y - base >= height * .8, 'Rock at ' + at)
  }
  // The wheel can thread a low-relief line across the gaps between clusters.
  for (const [start, end, side] of [[175, 185, 1], [185, 195, -1], [307, 318, -1], [318, 329, 1]]) {
    let rough = 0
    for (let s = start; s < end; s += .125) {
      assert.ok(relief(s, side * 1.15).stone < .01)
      rough = Math.max(rough, relief(s, -side * .95).stone)
    }
    assert.ok(rough > .17)
    for (const offset of [-1.15, 0, 1.15]) {
      for (const at of [start, end]) {
        const clear = station(at).point(offset)
        const hit = ground.probe(clear, new Vector3())
        assert.ok(hit && Math.abs(hit.point.y - clear.y) < .02)
      }
    }
  }
  for (const at of roots) {
    const row = station(at)
    assert.ok(ground.probe(row.center, new Vector3())!.point.y > row.center.y + .045)
  }
})

test('the fast line alternates packed walls, unloading across each U-shaped transition', () => {
  const run = new Run(ground, { ...DEFAULTS })
  let tick = 0
  for (const [start, end] of bends.slice(2, 6)) {
    const row = station(start)
    for (const side of [-1, 1]) {
      assert.ok(row.point(side * 2).y > row.center.y + .5)
      assert.equal(row.point(side * .5).y, row.center.y)
    }
    for (const target of [start, (start + end) / 2]) {
      while (run.s < target) {
        assert.ok(++tick < 900)
        run.tick(ride(tick, 'high'), tick / 60)
        assert.equal(run.recoveries, 0)
      }
      const { front, rear, bankG } = run.bike
      if (target === start) {
        assert.ok(Math.abs(bankG) < .15)
      } else {
        assert.ok(run.side * Math.sign(station(target).right.y) > 1)
        assert.ok(front.firmness > .9 && rear.firmness > .9)
        assert.ok(bankG * Math.sign(run.side) < -1.5)
      }
    }
  }
})

test('all three lines fly over the table and gap, then stay down on each landing', () => {
  for (const line of ['center', 'high', 'low'] as const) {
    const run = new Run(ground, { ...DEFAULTS })
    let tick = 0
    function advance() {
      assert.ok(++tick < 2100)
      run.tick(ride(tick, line), tick / 60)
      assert.equal(run.recoveries, 0)
    }
    for (const jump of [table, gap]) {
      while (run.s < jump.lip - 1) advance()
      assert.ok(run.bike.grounded)
      while (run.bike.grounded && run.s < jump.lip + 1) advance()
      assert.ok(!run.bike.grounded)
      while (!run.bike.grounded) advance()
      assert.ok(run.s > jump.knuckle && run.s < jump.end - 4)
      assert.ok(run.bike.impact < 2.5)
      while (run.s < jump.end) {
        advance()
        assert.ok(run.bike.grounded)
      }
    }
  }
})

function approach(s: number, kmh: number, settings: Settings) {
  const run = new Run(ground, { ...settings })
  run.race.phase = 'racing'
  run.race.next = sections.findIndex(section => section.start > s)
  run.s = s
  const row = station(s)
  run.bike = new Bike(row.center.clone(), row.yaw, ground, run.settings)
  run.bike.speed = kmh / 3.6
  return run
}

function slowApproach(settings: Settings, bank: [number, number], granite: [number, number]) {
  const slow = approach(table.start, 40, settings)
  for (let tick = 1; tick <= 240 && slow.s < table.end; tick++) {
    slow.tick({ ...neutral, pedal: true }, tick / 60)
    if (slow.s > table.knuckle - 1 && slow.s < table.knuckle) assert.ok(slow.bike.grounded)
  }
  assert.ok(slow.s >= table.end && !slow.recoveries)
  const run = approach(gap.start, 40, settings)
  const next = run.race.next
  let tick = 0
  while (++tick < 180 && !run.recoveries) run.tick({ ...neutral, pedal: true }, tick / 60)
  assert.equal(run.recoveries, 1)
  assert.equal(run.s, gap.retry)
  assert.equal(run.bike.speed, 0)
  const elapsed = run.race.elapsed
  // Two fixed right inputs from rest, one on the bank and one through the granite.
  for (let i = 1; i < 550 && run.s < gap.end; i++) {
    const right = (i >= bank[0] && i < bank[1]) || (i >= granite[0] && i < granite[1])
    run.tick({ ...neutral, pedal: true, steer: right ? 1 : 0 }, ++tick / 60)
  }
  assert.equal(run.recoveries, 1)
  assert.ok(run.s >= gap.end && run.bike.grounded)
  assert.equal(run.race.next, next + 1)
  assert.ok(run.race.elapsed > elapsed)
}

test('a slow approach rolls out on the table but retries a missed gap with room to accelerate', () => {
  slowApproach(CARVE_08, [54, 68], [226, 271])
  slowApproach(CARVE_09, [58, 71], [226, 271])
  slowApproach(DEFAULTS, [58, 71], [244, 260])
})

test('five linked berms change edges directly and keep their outer walls steep', () => {
  const chain = bends.filter(([start, end]) => start >= TURN_IN && end <= drops[1].lip)
  assert.equal(chain.length, 5)
  let previous = TURN_IN
  for (const [start, end] of chain) {
    assert.equal(start, previous)
    assert.ok(end - start <= 22)
    if (start > TURN_IN) {
      assert.ok(station(start).width > 2.1)
      assert.ok(station(start - 2).right.y * station(start + 2).right.y < -0.01)
    }
    previous = end
    const apex = (start + end) / 2
    const row = station(apex)
    const turn = station(apex + 0.5).yaw - station(apex - 0.5).yaw
    const radius = 1 / Math.abs(turn)
    const sweep = Math.abs(station(end).yaw - station(start).yaw) * 180 / Math.PI
    assert.ok(sweep > 70 && sweep < 83)
    assert.ok(radius > 11 && radius < 14)
    const edge = -Math.sign(turn) * row.width
    const outside = (row.point(edge).y - row.point(0.8 * edge).y) / (0.2 * row.width)
    const inside = (row.point(-0.8 * edge).y - row.point(-edge).y) / (0.2 * row.width)
    assert.ok(outside > 1.65 && outside < 1.85 && inside > 0 && inside < 0.3)
  }
})

test('all lines stay grounded through the berms and clear the three drops', () => {
  assert.equal(drops.length, 3)
  for (const line of ['center', 'high', 'low'] as const) {
    const run = new Run(ground, { ...DEFAULTS })
    let tick = 0
    for (const { lip, landing } of drops) {
      const advance = () => {
        assert.ok(++tick < 2200)
        run.tick(ride(tick, line), tick / 60)
        assert.equal(run.recoveries, 0)
        if (run.s >= TURN_IN && run.s < drops[1].lip - 1) {
          assert.ok(run.bike.grounded, line + ' left the berm at ' + run.s)
        }
      }
      while (run.s < lip - 1) advance()
      assert.ok(run.bike.grounded)
      while (run.bike.grounded && run.s < lip + 1) advance()
      const takeoff = tick
      while (!run.bike.grounded) advance()
      assert.ok(tick - takeoff >= 18)
      // The lower line loses speed in loose dirt. It must still land on
      // the shaped catch, which starts two metres before the nominal mark.
      assert.ok(run.s > lip + landing - 1.6 && run.s < lip + landing + 1)
      assert.ok(run.bike.impact < 2.5)
    }
  }
})

test('the fast wall-to-wall ride tolerates early and late inputs but still requires steering', () => {
  for (const delay of [-6, -3, 3, 6, null]) {
    const run = new Run(ground, { ...DEFAULTS })
    let onDirt = true
    for (let tick = 1; tick < 1300 && run.s < BANK_EXIT && !run.recoveries; tick++) {
      // Shift A/D after the opening drop by 50 or 100 ms, or stop steering.
      const input = run.s < 36 ? ride(tick, 'high') :
        delay === null ? { ...neutral, pedal: true } : ride(tick - delay, 'high')
      run.tick(input, tick / 60)
      if (Math.abs(run.side) > station(run.s).width) onDirt = false
    }
    if (delay === null) {
      assert.equal(run.recoveries, 1)
    } else {
      assert.equal(run.recoveries, 0)
      assert.ok(run.s >= BANK_EXIT)
      if (Math.abs(delay) === 3) assert.ok(onDirt)
    }
  }
})

test('the lower trail still requires steering after the first bank', () => {
  const run = new Run(ground, { ...DEFAULTS })
  for (let tick = 1; tick <= 2200 && !run.recoveries; tick++) {
    const input = run.s < BANK_EXIT ? ride(tick) : { ...neutral, pedal: true }
    run.tick(input, tick / 60)
  }
  assert.ok(run.carving.exit)
  assert.equal(run.recoveries, 1)
  assert.ok(run.s > BANK_EXIT && run.s < LENGTH)
})
