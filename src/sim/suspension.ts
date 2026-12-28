import { MathUtils } from 'three'
import type { Settings } from '../debug/preset'
import { DT } from './clock'

export const FORK_SAG = 0.042
export const REAR_SAG = 0.054
export const TRAVEL = 0.2

export interface Spring {
  travel: number
  rate: number
}

// Wheel travel relative to the sprung frame. Input load is normalized to the
// static load on this axle. The chassis controller already owns world gravity.
export function compress(previous: Spring, sag: number, load: number, terrainSpeed: number,
  stroke: number, landing: number, settings: Settings): Spring {
  let { travel, rate } = previous
  const frequency = Math.sqrt(9.81 * settings.springRate / sag)
  const target = (sag * load + stroke * 0.064) / settings.springRate
  // A touchdown imparts compression velocity once. Smaller undulations
  // displace the wheel continuously relative to the frame.
  rate += Math.min(4, landing) * 0.78
  for (let step = 0; step < 3; step++) {
    const damping = rate < 0 ? 0.78 * settings.rebound : 0.55
    const ramp = MathUtils.smoothstep(travel, 0.125, TRAVEL)
    const spring = (target - travel - ramp * 0.05) * frequency ** 2
    const damper = 2 * damping * frequency * (rate - terrainSpeed)
    rate += (spring - damper) * DT / 3
    travel += rate * DT / 3
    if (travel <= 0 || travel >= TRAVEL) {
      travel = MathUtils.clamp(travel, 0, TRAVEL)
      rate = 0
    }
  }
  return { travel, rate }
}
