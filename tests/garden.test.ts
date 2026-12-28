import assert from 'node:assert/strict'
import test from 'node:test'
import { CARVE_09, DEFAULTS, type Settings } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { Bike } from '../src/sim/bike'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { locate, station } from '../src/tracks/track'

const ground = await Ground.create()

function crossGarden(start: number, end: number, settings: Settings) {
  const entry = station(start)
  const bike = new Bike(entry.center.clone(), entry.yaw, ground, settings)
  bike.speed = 9
  let s = start, air = 0, missedSteer = 0, missedBrake = 0
  let minFork = bike.front.compression, maxFork = minFork
  for (let tick = 0; s < end; tick++) {
    assert.ok(tick * DT < 3, 'failed to clear the garden')
    // Alternate 150 ms taps and pulse Shift twice, then coast to the exit.
    const steer = tick < 120 && tick % 20 < 9 ? (tick % 40 < 20 ? 1 : -1) : 0
    const rearBrake = tick < 120 && tick % 60 >= 6 && tick % 60 < 30
    // Forces use the contacts at the start of the step.
    if (steer && !bike.front.touching) missedSteer++
    if (rearBrake && !bike.rear.touching) missedBrake++
    assert.ok(bike.step({ ...neutral, steer, rearBrake }, settings))
    const position = locate(bike.position, s)
    s = position.s
    assert.ok(Math.abs(position.side) < station(s).width)
    if (!bike.grounded) air++
    minFork = Math.min(minFork, bike.front.compression)
    maxFork = Math.max(maxFork, bike.front.compression)
  }
  return { air, missedSteer, missedBrake, travel: maxFork - minFork }
}

for (const [start, end] of [[175, 195], [307, 329]]) {
  test(`the tires keep steering and rear braking available over the rocks at ${start} m`, () => {
    const previous = crossGarden(start, end, CARVE_09)
    const current = crossGarden(start, end, DEFAULTS)
    assert.ok(current.air < previous.air / 2)
    assert.ok(current.missedSteer < previous.missedSteer / 2)
    assert.ok(current.missedBrake < previous.missedBrake / 2)
    assert.ok(current.travel > 0.035)
  })
}
