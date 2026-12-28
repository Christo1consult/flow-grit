import test from 'node:test'
import assert from 'node:assert/strict'
import { BASELINE, DEFAULTS } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { ride } from './ride'
import { BANK_MID, rollers as crests, station } from '../src/tracks/track'

const ground = await Ground.create()
const makeBike = (s = 0, speed = 9) => {
  const row = station(s)
  const bike = new Bike(row.center.clone(), row.yaw, ground)
  bike.speed = speed
  return bike
}

test('matching entry speed on the straight: pedal > coast > brake, brake holds at rest', () => {
  const speeds = [{ pedal:true }, {}, { brake:true }].map(input => {
    const bike = makeBike()
    for (let i = 0; i < 115; i++) bike.step({ ...neutral, ...input }, BASELINE)
    return bike.speed
  })
  assert.ok(speeds[0] > speeds[1] + 0.3)
  assert.ok(speeds[1] > 9)
  assert.equal(speeds[2], 0)
  const stopped = makeBike(0, 0)
  for (let i = 0; i < 120; i++) stopped.step({ ...neutral, brake:true, steer:1 }, BASELINE)
  assert.equal(stopped.speed, 0)
  assert.equal(stopped.yaw, 0)
})

test('progressive steering unwinds, switches through neutral and loses grip under braking', () => {
  const bike = makeBike()
  const left = { ...neutral, steer:-1 }
  bike.step(left, BASELINE)
  const lean = bike.lean
  assert.ok(lean < 0 && lean > -0.1)
  for (let i = 0; i < 10; i++) bike.step(left, BASELINE)
  assert.ok(bike.lean < lean)
  bike.step({ ...neutral, steer:1 }, BASELINE)
  assert.ok(bike.lean < 0)
  for (let i = 0; i < 40; i++) bike.step({ ...neutral, steer:1 }, BASELINE)
  assert.ok(bike.lean > 0 && bike.slip === 0)
  bike.step({ ...neutral, steer:1, brake:true }, BASELINE)
  assert.ok(bike.slip > 0)
  for (let i = 0; i < 16; i++) bike.step(neutral, BASELINE)
  assert.equal(bike.lean, 0)
})

test('neutral steering follows the bank normal while a flat offset line stays parallel', () => {
  const row = station(0)
  const flat = new Bike(row.point(1), 0, ground)
  const banked = makeBike(BANK_MID)
  const initial = banked.yaw
  for (let i = 0; i < 40; i++) {
    flat.step(neutral, BASELINE)
    banked.step(neutral, BASELINE)
  }
  assert.ok(Math.abs(flat.position.x - 1) < 0.001)
  assert.ok(banked.yaw < initial - 0.07)
  assert.ok(banked.front.touching && banked.rear.touching)
  assert.ok(banked.front.normal.x < 0 && banked.front.compression > 0)
})

test('grounded release changes the tabletop arc, airborne key cycles give no second impulse', () => {
  const coast = makeBike(201, 12)
  const hold = makeBike(201, 12)
  const pop = makeBike(201, 12)
  const load = { ...neutral, load: true }
  const release = { ...neutral, release: true }
  for (let i = 0; i < 40; i++) {
    coast.step(neutral, BASELINE)
    hold.step(load, BASELINE)
    pop.step(load, BASELINE)
  }
  assert.equal(pop.charge, 1)
  assert.equal(pop.speed, hold.speed)
  assert.equal(pop.speed, coast.speed)
  for (let i = 0; i < 20; i++) {
    coast.step(neutral, BASELINE)
    hold.step(load, BASELINE)
    pop.step(i === 0 ? release : load, BASELINE)
  }
  assert.ok(!pop.grounded)
  assert.equal(pop.charge, 0)
  assert.ok(pop.position.y > hold.position.y + 0.6 && pop.position.y > coast.position.y + 0.6)
  const vy = pop.velocity.y
  pop.step(release, BASELINE)
  assert.ok(Math.abs(pop.velocity.y - (vy - 9.81 * DT)) < 1e-7)
  // Check the first touchdown on the tabletop landing.
  for (let i = 0; i < 90 && !pop.grounded; i++) assert.ok(pop.step(neutral, BASELINE))
  assert.ok(pop.grounded)
  pop.step(load, BASELINE)
  assert.ok(pop.charge > 0)
})

test('reset restores the entire ready pose from a turn, a load and a flight', () => {
  const run = new Run(ground, { ...BASELINE })
  const initial = new Run(ground, { ...BASELINE })
  for (const state of ['turn', 'load', 'air']) {
    for (let i = 1; i <= 40; i++) {
      run.tick({ ...neutral, steer: state === 'turn' ? 1 : 0, load: state !== 'turn' }, i * DT)
    }
    if (state === 'air') {
      run.tick({ ...neutral, release:true }, DT * 41)
      assert.ok(!run.bike.grounded)
    }
    run.tick({ ...neutral, reset:true }, DT * 42)
    assert.deepEqual(run, initial)
  }
})

test('leaving the ribbon recovers upstream without restarting the clock', () => {
  const run = new Run(ground, { ...BASELINE })
  for (let i = 1; i <= 1300 && !run.recoveries; i++) run.tick({ ...neutral, pedal:true }, i * DT)
  assert.equal(run.recoveries, 1)
  assert.ok(run.race.elapsed > 0)
  assert.equal(run.side, 0)
  assert.ok(run.bike.grounded)
})

test('pump mode squats, unloads smoothly and never hops or gains speed on a steady grade', () => {
  const pump = makeBike(-16, 8)
  const coast = makeBike(-16, 8)
  for (let i = 0; i < 96; i++) {
    const cycle = i % 32
    pump.step({ ...neutral, load: cycle < 20, release: cycle === 20 }, DEFAULTS)
    coast.step(neutral, DEFAULTS)
    if (cycle === 19) assert.ok(pump.front.compression > coast.front.compression)
    if (cycle === 20) assert.ok(pump.charge > 0 && pump.charge < 1)
    if (cycle === 31) assert.equal(pump.charge, 0)
    assert.ok(pump.grounded)
    assert.equal(pump.pumpGain, 0)
    // Changing axle span slightly changes the grade between the two mesh hits.
    assert.ok(Math.abs(pump.speed - coast.speed) < 0.001)
    assert.ok(Math.abs(pump.velocity.y - coast.velocity.y) < 0.001)
  }
})

test('fresh strokes on the backs of rollers build speed, constant or mistimed pressure does not', () => {
  function rollers(mode: 'coast' | 'hold' | 'early' | 'pump') {
    const run = new Run(ground, { ...DEFAULTS })
    let held = false
    // Start uphill once both tires have cleared the preceding drop landing.
    const start = crests[0] - 6.5
    for (let tick = 1; tick <= 1400; tick++) {
      const phase = (run.s - start) % 13
      const load = run.s >= start + 0.75 && (mode === 'hold' || (mode === 'early' && phase > 0.6 && phase < 5.5)
        || (mode === 'pump' && phase >= 5.8 && phase < 11.2))
      run.tick({ ...ride(tick), load, release: held && !load }, tick * DT)
      assert.equal(run.recoveries, 0)
      if (mode !== 'pump') assert.equal(run.bike.pumpGain, 0)
      held = load
      if (run.s >= 174.5) return { tick, kmh: run.bike.speed * 3.6 }
    }
    throw new Error('Roller test did not reach the exit')
  }
  const coast = rollers('coast')
  const pump = rollers('pump')
  console.log('Roller exit at 174.5 m', { coast, pump })
  for (const variant of [rollers('hold'), rollers('early')]) {
    console.log('No pump impulse', variant)
    assert.ok(Math.abs(variant.tick - coast.tick) <= 1)
    assert.ok(Math.abs(variant.kmh - coast.kmh) < 0.25)
  }
  assert.ok(pump.tick < coast.tick && pump.kmh > coast.kmh + 2)
})

test('W powers the rear wheel even at riding speed, releasing it coasts and S overrides it', () => {
  // Equal aerodynamic drag isolates pedal force from the rider's posture.
  const settings = { ...DEFAULTS, tuckDrag: 1 }
  for (const speed of [0, 14]) {
    const ride = (pedal: boolean, brake = false) => {
      const bike = makeBike(0, speed)
      for (let i = 0; i < 24; i++) bike.step({ ...neutral, pedal, brake }, settings)
      return bike
    }
    const driven = ride(true)
    const coast = ride(false)
    assert.ok(driven.speed > coast.speed && driven.crank > 0)
    assert.equal(coast.crank, 0)
    assert.equal(ride(true, true).speed, ride(false, true).speed)
    for (let i = 0; i < 20; i++) driven.step(neutral, settings)
    assert.ok(Math.abs(Math.sin(driven.crank)) < 1e-9)
  }
})

test('held W levels the pedals for pumping, deep turns and flight', () => {
  for (const mode of ['pump', 'carve', 'air']) {
    const bike = makeBike(0, 12)
    if (mode === 'air') {
      bike.position.y += 5
      bike.grounded = false
    }
    for (let i = 0; i < 30; i++) {
      bike.step({ ...neutral, pedal: true, load: mode === 'pump', steer: mode === 'carve' ? 1 : 0 }, DEFAULTS)
    }
    assert.ok(Math.abs(Math.sin(bike.crank)) < 1e-9, mode)
  }
})

test('pedal boost accelerates the rollout, fades out at speed and never fights the brake', () => {
  const before = { ...DEFAULTS, pedalBoost: 0 }
  const gate = [before, DEFAULTS].map(settings => {
    const run = new Run(ground, { ...settings })
    for (let tick = 1; tick <= 150; tick++) {
      run.tick(ride(tick), tick * DT)
      if (run.s >= 0) return { tick, kmh: run.bike.speed * 3.6 }
    }
    throw new Error('Did not reach start gate')
  })
  console.log('Start gate without and with extra drive', gate)
  assert.ok(gate[1].tick < gate[0].tick - 20 && gate[1].kmh > gate[0].kmh + 6)
  for (const [speed, brake] of [[0, true], [6, true], [11, false]] as const) {
    const speeds = [before, DEFAULTS].map(settings => {
      const bike = makeBike(0, speed)
      bike.step({ ...neutral, pedal: true, brake }, settings)
      return bike.speed
    })
    assert.equal(speeds[0], speeds[1])
  }
})
