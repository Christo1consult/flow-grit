import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { CARVE_01, CARVE_02, CARVE_03, CARVE_04, CARVE_06, CARVE_08, CHASE_01, DEFAULTS, RHYTHM, type Settings } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { BANK_MID, bends, drops, station, TURN_IN } from '../src/tracks/track'

// A plane without track data, gates or course headings. Positive crossfall
// supports a right turn. Keep the same downhill grade and entry speed.
function plane(crossfall = 0, speed = 12, firmness = 0) {
  const normal = new Vector3(crossfall, 1, -0.115).normalize()
  const bike = new Bike(new Vector3(), 0, {
    probe(position, velocity) {
      const point = position.clone().setY(0.115 * position.z - crossfall * position.x)
      return { point, normal, firmness, normalSpeed: velocity.dot(normal), compression: 0, touching: false }
    },
  })
  bike.speed = speed
  return bike
}
const right = { ...neutral, steer: 1 }
const left = { ...neutral, steer: -1 }

test('direct reversal unloads faster without snapping, even in a tuck', () => {
  const crossings = [RHYTHM, CARVE_01, { ...CARVE_01, edgeChange: 0.1 }, CARVE_03].map(settings => {
    const bike = plane()
    for (let i = 0; i < 60; i++) bike.step({ ...left, pedal:true }, settings)
    for (let i = 1; i < 60; i++) {
      const before = bike.lean
      bike.step({ ...right, pedal:true }, settings)
      assert.ok(bike.lean > before && bike.lean - before <= settings.maxLean * Math.PI / 180 / 6 + 1e-9)
      if (bike.lean >= -1e-9) return i
    }
    throw new Error('Lean never reached neutral')
  })
  console.log('Full tuck reversal to neutral, ticks', crossings)
  assert.deepEqual(crossings, [27, 12, 6, 6])
})

test('center gain speeds up short taps in both directions and leaves full lean and release alone', () => {
  for (const input of [left, right]) {
    const tap = (centerGain: number) => {
      const bike = plane()
      const settings = { ...CARVE_03, centerGain }
      for (let i = 0; i < 6; i++) bike.step(input, settings)
      const lean = Math.abs(bike.lean)
      const yaw = Math.abs(bike.yaw)
      for (let i = 0; i < 24; i++) bike.step(input, settings)
      const full = bike.lean
      const release = []
      for (let i = 0; i < 15; i++) {
        bike.step(neutral, settings)
        release.push(bike.lean)
      }
      return { lean, yaw, full, release }
    }
    const a = tap(1)
    const b = tap(CARVE_03.centerGain)
    console.log('100 ms tap in degrees', [a, b].map(t => t.lean * 180 / Math.PI))
    assert.ok(b.lean > a.lean * 1.2 && b.yaw > a.yaw * 1.2)
    assert.equal(b.full, a.full)
    assert.deepEqual(b.release, a.release)
    assert.ok(Math.abs(b.release.at(-1)!) < 1e-9)
  }
})

test('matched lean on flat, supportive and off-camber planes changes turn and exit speed', () => {
  function bend(crossfall: number) {
    const bike = plane(crossfall)
    for (let i = 0; i < 36; i++) bike.step(right, CARVE_03)
    return { yaw:bike.yaw, kmh:bike.speed * 3.6, slip: bike.slipAngle }
  }
  const flat = bend(0)
  const supported = bend(0.2)
  const adverse = bend(-0.2)
  console.log({ flat, supported, adverse })
  assert.ok(supported.yaw > flat.yaw + 0.06 && flat.yaw > adverse.yaw + 0.06)
  assert.ok(supported.kmh > flat.kmh && flat.kmh > adverse.kmh)
  assert.equal(supported.slip, 0)
})

test('each berm turns a coasting bike more strongly on its high line at 12 m/s', async () => {
  const ground = await Ground.create()
  for (const [start, end] of bends) {
    if (start < TURN_IN || end > drops[1].lip) continue
    const row = station((start + end) / 2)
    const outside = Math.sign(row.right.y)
    const turn = (offset: number, settings: Settings) => {
      const bike = new Bike(row.point(outside * offset), row.yaw, ground)
      bike.speed = 12
      for (let i = 0; i < 24; i++) {
        assert.ok(bike.step(neutral, settings))
        assert.ok(bike.grounded)
        assert.equal(bike.lean, 0)
      }
      return outside * (row.yaw - bike.yaw) * 180 / Math.PI
    }
    const low = turn(-1.5, CARVE_03)
    const center = turn(0, CARVE_03)
    const high = turn(1.5, CARVE_03)
    const previous = turn(1.5, CARVE_02)
    if (row.s === BANK_MID) console.log('Neutral turn in degrees at 0.4 s', { low, center, high, previous })
    assert.ok(center > 12 && center > low + 3 && high > center + 3)
    assert.ok(high > previous * 1.6)
  }
})

test('bank force follows contact alone, stays bounded and disappears in flight', () => {
  for (const slope of [-1.5, -1, 0, 1, 1.5]) {
    const bike = plane(slope)
    bike.step(neutral, CARVE_03)
    const expected = Math.sign(slope) * Math.min(Math.abs(slope), 1.12)
    assert.ok(Math.abs(bike.bankG - expected) < 1e-9)
    assert.ok(Math.abs(bike.yaw - 9.81 * expected / 12 / 60) < 1e-9)
    const launchYaw = bike.yaw
    bike.grounded = false
    bike.position.y += 1
    bike.step(right, CARVE_03)
    assert.equal(bike.bankG, 0)
    assert.equal(bike.yaw, launchYaw)
  }
  const stopped = plane(1, 0)
  stopped.step({ ...neutral, brake: true }, CARVE_03)
  assert.equal(stopped.yaw, 0)
  assert.equal(stopped.bankG, 0)
})

test('speed changes turn radius, stationary steering cannot rotate the chassis', () => {
  const radius = (speed: number) => {
    const bike = plane(0, speed)
    bike.lean = 0.5
    bike.step(right, CARVE_03)
    return speed / (bike.yaw * 60)
  }
  assert.ok(Math.abs(radius(16) / radius(8) - 4) < 0.01)
  const stopped = plane(0, 0)
  for (let i = 0; i < 60; i++) stopped.step({ ...right, brake:true }, CARVE_03)
  assert.equal(stopped.yaw, 0)
  assert.equal(stopped.slipAngle, 0)
})

test('overloading tires carries the bike wide, then progressively returns traction', () => {
  const dry = plane()
  const sliding = plane()
  const braking = plane()
  for (let i = 0; i < 42; i++) {
    dry.step(right, CARVE_03)
    sliding.step(right, { ...CARVE_03, frontGrip: 0.48, rearGrip: 0.48 })
    braking.step({ ...right, brake:true }, CARVE_03)
    assert.ok(braking.gripUsed <= 1 + 1e-9)
  }
  assert.ok(sliding.position.x < dry.position.x && sliding.yaw < dry.yaw)
  assert.ok(sliding.slipAngle > 0.05 && braking.slipAngle > 0.01)
  const peak = sliding.slipAngle
  sliding.step(neutral, CARVE_03)
  assert.ok(sliding.slipAngle > 0 && sliding.slipAngle < peak)
  for (let i = 0; i < 55; i++) sliding.step(neutral, CARVE_03)
  assert.ok(Math.abs(sliding.slipAngle) < 0.001)
  assert.ok(sliding.gripUsed < 0.01)
})

test('a recovery during the S invalidates the corner reading for that run', async () => {
  const run = new Run(await Ground.create(), { ...DEFAULTS })
  for (let i = 1; i <= 1200 && !run.recoveries; i++) {
    run.tick({ ...neutral, pedal:true, steer: run.s > 44 ? 1 : 0 }, i / 60)
  }
  assert.equal(run.recoveries, 1)
  assert.equal(run.carving.interrupted, true)
  assert.equal(run.carving.exit, undefined)
})

test('wheel angle leads at walking speed, with progressive and symmetric corrections at 50 km/h', () => {
  function turn(speed: number, direction: number, ticks: number, settings: Settings = DEFAULTS) {
    const bike = plane(0, speed)
    for (let i = 0; i < ticks; i++) {
      bike.speed = speed // isolate the input from resistance
      bike.step({ ...neutral, steer: direction }, settings)
    }
    return bike
  }
  const fast = 50 / 3.6
  const deg = Math.PI / 180
  const stopped = turn(0, 1, 24)
  assert.equal(stopped.yaw, 0)
  assert.equal(stopped.lean, 0)
  assert.ok(stopped.steerAngle > 25 * deg)
  const walking = turn(2, 1, 3)
  const tap = turn(fast, 1, 3)
  const old = { ...DEFAULTS, wheelSteering: false }
  // The lower center gain softens the first three ticks at walking speed.
  assert.ok(turn(2, 1, 3, CHASE_01).steerAngle > 8 * deg)
  assert.ok(walking.steerAngle > 7.5 * deg && walking.steerAngle < 8 * deg && walking.lean < 3 * deg)
  assert.ok(walking.yaw > turn(2, 1, 3, old).yaw * 2)
  assert.ok(tap.steerAngle > 0 && tap.steerAngle < deg && tap.yaw > 0)
  assert.ok(tap.lean < turn(fast, 1, 3, old).lean * 0.65)
  assert.ok(tap.lean > turn(fast, 1, 3, { ...DEFAULTS, centerGain: 1 }).lean)
  assert.ok(tap.yaw < turn(fast, 1, 3, { ...DEFAULTS, tireResponse: 0 }).yaw)
  assert.ok(turn(fast, 0.1, 30).lean < 3 * deg)
  const mirror = turn(fast, -1, 3)
  for (const key of ['steerAngle', 'lean', 'yaw'] as const) assert.equal(tap[key], -mirror[key])
  const full = turn(fast, 1, 24)
  assert.ok(Math.abs(full.lean - DEFAULTS.maxLean * deg) < 1e-9)
  // Without automatic countersteer the wheel retains its full turn angle.
  assert.ok(turn(fast, 1, 24, CHASE_01).steerAngle < 5 * deg)
  assert.ok(full.steerAngle > 5 * deg && full.steerAngle < 5.25 * deg)
  assert.ok(turn(fast, 1, 6).lean < full.lean / 2)
})

test('Carve 04 keeps the full-tuck reversal at six ticks and the release at twelve', () => {
  for (const next of [neutral, left]) {
    const bike = plane()
    for (let i = 0; i < 30; i++) bike.step({ ...right, pedal: true }, CARVE_04)
    const ticks = next === neutral ? 12 : 6
    for (let i = 0; i < ticks; i++) {
      const before = bike.lean
      assert.ok(before > 0)
      bike.step({ ...next, pedal: true }, CARVE_04)
      assert.ok(bike.lean < before)
    }
    assert.ok(Math.abs(bike.lean) < 1e-9 && Math.abs(bike.steerAngle) < 1e-9)
    bike.step(next, CARVE_04)
    if (next === left) assert.ok(bike.lean < 0 && bike.steerAngle < 0)
  }
})

test('speed support follows the signed crossfall with a cap, no stationary pull and no airborne yaw', () => {
  for (const slope of [-1.5, -0.5, 0, 0.5, 1.5]) {
    const bike = plane(slope, 50 / 3.6)
    bike.step(neutral, DEFAULTS)
    assert.ok(Math.abs(bike.bankG) <= 1.12 + 1e-9)
    assert.equal(Math.sign(bike.bankG), Math.sign(slope))
    const before = bike.yaw
    bike.position.y += 1
    bike.grounded = false
    bike.step(left, DEFAULTS)
    assert.equal(bike.bankG, 0)
    assert.equal(bike.yaw, before)
    const stopped = plane(slope, 0)
    stopped.step({ ...right, brake: true }, DEFAULTS)
    assert.equal(Math.abs(stopped.bankG), 0)
    assert.equal(stopped.yaw, 0)
  }
})

test('packed dirt carries a loaded turn symmetrically while flat and opposing turns get no berm carry', () => {
  function turn(slope: number, steer: number, firmness: number, settings: Settings) {
    const bike = plane(slope, 13, firmness)
    for (let i = 0; i < 15; i++) bike.step({ ...neutral, steer }, settings)
    return { speed: bike.speed, yaw: bike.yaw, bank: bike.bankG }
  }
  for (const dir of [-1, 1]) {
    const slope = dir * 1.2
    assert.deepEqual(turn(slope, dir, 0, CARVE_08), turn(slope, dir, 1, { ...CARVE_08, bermCarry: 0 }))
    assert.deepEqual(turn(slope, dir, 0, CHASE_01), turn(slope, dir, 1, CARVE_06))
    // Carve 09 also changes tire grip with firmness. Keep the dirt fixed
    // when switching carry off, alongside the original Carve 08 comparison.
    for (const [settings, reference, firmness] of [
      [CARVE_08, CARVE_08, 0],
      [DEFAULTS, { ...DEFAULTS, bermCarry: 0 }, 1],
    ] as const) {
      const packed = turn(slope, dir, 1, settings)
      const plain = turn(slope, dir, firmness, reference)
      assert.ok(packed.speed > plain.speed + .5 && dir * packed.yaw > dir * plain.yaw)
      assert.ok(Math.abs(dir * packed.bank - 1.72) < 1e-9)
      for (const [bank, steer] of [[0, dir], [slope, 0], [slope, -dir]]) {
        assert.deepEqual(turn(bank, steer, 1, settings), turn(bank, steer, firmness, reference))
      }
    }
  }
})

test('braking and high speed cut wall propulsion while preserving bank support', () => {
  // Establish the same loaded turn on grippy tires, then compare a single
  // tick before the extra yaw can change the slope along the travel direction.
  function sample(speed: number, brake: boolean, bermCarry: number) {
    const bike = plane(1.25, speed, 1)
    const settings = { ...DEFAULTS, frontGrip: 1.5, rearGrip: 1.5, bankLoad: 1, fastBank: 1.5 }
    for (let i = 0; i < 16; i++) bike.step(right, settings)
    bike.speed = speed
    bike.step({ ...right, brake }, { ...settings, bermCarry })
    assert.ok(bike.grounded && bike.bankG > 1)
    return bike.speed
  }
  assert.ok(sample(13, false, 1) > sample(13, false, 0) + .07)
  assert.equal(sample(13, true, 1), sample(13, true, 0))
  assert.equal(sample(17, false, 1), sample(17, false, 0))
})

test('only tires in contact transfer wall pressure, and loose soil scrubs fast turns', () => {
  const straight = plane(0, 13, -1)
  const firm = plane(0, 13, 0)
  for (const bike of [straight, firm]) bike.step(neutral, DEFAULTS)
  assert.equal(straight.speed, firm.speed)
  for (const dir of [-1, 1]) {
    const turn = (speed: number, firmness: number, settings: Settings = DEFAULTS) => {
      const bike = plane(.5 * dir, speed, firmness)
      for (let i = 0; i < 15; i++) bike.step({ ...neutral, steer: dir }, settings)
      return bike
    }
    assert.equal(turn(8, -1, CARVE_08).speed, turn(8, 0, CARVE_08).speed)
    assert.ok(turn(13, -1, CARVE_08).speed < turn(13, 0, CARVE_08).speed - .5)
    const off = { ...DEFAULTS, bermCarry: 0 }
    assert.equal(turn(8, -1).speed, turn(8, -1, off).speed)
    assert.ok(turn(13, -1).speed < turn(13, -1, off).speed - .5)
    assert.ok(turn(13, -1).speed < turn(13, 0).speed - .5)
    for (const axle of ['front', 'rear'] as const) {
      const a = turn(13, 1)
      const b = turn(13, 1)
      a[axle].touching = b[axle].touching = false
      b[axle].firmness = -1
      for (const bike of [a, b]) bike.step({ ...neutral, steer: dir }, DEFAULTS)
      assert.equal(a.bankG, b.bankG)
      assert.equal(a.speed, b.speed)
    }
    const air = turn(13, 1)
    const { speed, yaw } = air
    air.position.y += 1
    air.grounded = false
    air.step({ ...neutral, steer: dir }, DEFAULTS)
    assert.equal(air.bankG, 0)
    assert.equal(air.speed, speed)
    assert.equal(air.yaw, yaw)
  }
})

test('extra support at 50 km/h on the last left-right pair keeps three lines distinct and leaves 40 km/h alone', async () => {
  const ground = await Ground.create()
  for (const at of [412.5, 436]) {
    const row = station(at)
    const outside = Math.sign(row.right.y)
    function coast(kmh: number, fastBank: number) {
      return [-1.5, 0, 1.5].map(side => {
        const bike = new Bike(row.point(outside * side), row.yaw, ground)
        bike.speed = kmh / 3.6
        let peak = 0
        for (let i = 0; i < 24; i++) {
          // Isolate fast-bank gain from the new speed loss on loose inside soil.
          assert.ok(bike.step(neutral, { ...CARVE_06, fastBank }))
          assert.ok(bike.grounded)
          assert.equal(bike.slipAngle, 0)
          peak = Math.max(peak, Math.abs(bike.bankG))
        }
        return { angle: outside * (row.yaw - bike.yaw) * 180 / Math.PI, peak }
      })
    }
    assert.deepEqual(coast(40, 0), coast(40, DEFAULTS.fastBank))
    const base = coast(50, 0)
    const scaled = coast(50, DEFAULTS.fastBank)
    console.log('Coast for 0.4 s at 50 km/h', { at, base, scaled })
    for (const [i, { angle, peak }] of scaled.entries()) {
      // The new high line can reach the support limit before full gain.
      assert.ok(peak <= 1.12 + 1e-9)
      assert.ok(angle > base[i].angle * (peak >= 1.12 - 1e-9 ? 1.35 : 1.4))
    }
    assert.ok(scaled[0].angle < scaled[1].angle && scaled[1].angle < scaled[2].angle)
  }
})

test('a loose front runs wider, a loose rear steps out, and braking spends grip on each tire', () => {
  const bend = (frontGrip: number, rearGrip: number) => {
    const bike = plane()
    // Hold a partial turn below the stock tires' limit.
    const settings = { ...DEFAULTS, frontGrip, rearGrip }
    for (let i = 0; i < 36; i++) bike.step({ ...neutral, steer: 0.72 }, settings)
    return bike
  }
  const dry = bend(0.81, 0.81)
  const front = bend(0.4, 0.81)
  const rear = bend(0.81, 0.4)
  assert.ok(front.yaw < rear.yaw && rear.yaw < dry.yaw)
  assert.equal(front.slipAngle, 0)
  assert.ok(rear.slipAngle > 0.04)
  assert.ok(front.frontUsed > front.rearUsed && rear.rearUsed > rear.frontUsed)
  const setup = { ...DEFAULTS, frontGrip: 0.4 }
  for (let i = 0; i < 20; i++) {
    front.step({ ...right, brake: true }, setup)
    assert.ok(front.gripUsed <= 1 + 1e-9)
    assert.ok(front.frontUsed > 0.99)
  }
  for (let i = 0; i < 90; i++) front.step(neutral, setup)
  assert.ok(front.gripUsed < 0.01 && Math.abs(front.slipAngle) < 0.001)
})
