import { DT } from '../sim/clock'
import type { ControlMode, ControlProfile, Device } from './control-settings'
import { neutral, type Input } from './keyboard'

const clamp = (x: number) => Math.max(-1, Math.min(1, x))
const ticks = (seconds: number) => Math.round(seconds / DT)

// Events add normalized screen travel. Only the physics clock advances
// the filters, gesture window and one-shot compression stroke.
export class PointerMotion {
  private mode: ControlMode = 'keyboard'
  private x = 0
  private y = 0
  private sweep = 0
  private steer = 0
  private stroke = 0
  private lateral = 0
  private source?: Device | 'wheel'
  private brake = false
  private driveTicks = 0
  private rearTicks = 0
  private returnTicks = 0
  private pumpTicks = 0

  clear() {
    this.x = this.y = this.sweep = this.steer = this.stroke = this.lateral = 0
    this.source = undefined
    this.brake = false
    this.driveTicks = this.rearTicks = this.returnTicks = this.pumpTicks = 0
  }

  private select(mode: ControlMode) {
    if (this.mode !== mode) this.clear()
    this.mode = mode
  }

  move(dx: number, dy: number, mode: ControlMode, p: ControlProfile, trackpad = false) {
    this.select(mode)
    if (mode === 'keyboard') return
    if (mode === 'position') {
      // Saturate the output only. Clipping travel would move the neutral
      // point when the pointer crosses the edge of the steering range.
      this.x += dx
      this.y += dy
    } else {
      this.sweep = clamp(this.sweep + dx * p.gain)
      if (trackpad && mode === 'hybrid') {
        // A forward push holds power while steering. Limit how far the
        // rider must slide back to coast, even after a very long push.
        if (Math.abs(dy) > Math.abs(dx) * 0.35) {
          const forward = dy * p.gain * (p.invertY ? -1 : 1)
          this.y = Math.max(-0.42, Math.min(0, this.y + forward))
        }
      } else if (mode === 'gesture') this.vertical(dy, trackpad ? 'trackpad' : 'mouse', p)
    }
  }

  scroll(dx: number, dy: number, mode: ControlMode, p: ControlProfile) {
    this.select(mode)
    // Inertial tails can send several one-pixel events per physics step.
    // Discard those before gain so sensitivity cannot extend a brake or pedal.
    if (mode === 'keyboard' || Math.max(Math.abs(dx), Math.abs(dy)) < 0.01) return
    if (dx && !dy) {
      if (this.lateral * dx < 0) this.lateral = 0
      this.lateral += dx * p.gain
      if (Math.abs(this.lateral) <= Math.max(0.025, p.deadZone)) return
      // A reverse swipe starts the other carve without having to undo
      // the entire previous stroke. Steering still passes through smoothing.
      if (this.sweep * dx < 0) this.sweep = 0
      this.sweep = clamp(this.sweep + this.lateral)
      this.lateral = this.stroke = 0
      this.driveTicks = this.returnTicks = this.pumpTicks = 0
      this.rearTicks = ticks(0.14)
      return
    }
    this.sweep = clamp(this.sweep + dx * p.gain)
    this.vertical(dy, 'wheel', p)
  }

  private vertical(dy: number, source: Device | 'wheel', p: ControlProfile) {
    const delta = dy * p.gain * (p.invertY ? -1 : 1)
    if (!delta) return
    // Accumulate small moves within a stroke, never across a reversal or
    // between pointer and wheel. Tiny momentum tails cannot sustain drive.
    if (this.source !== source || this.stroke * delta < 0) this.stroke = 0
    this.source = source
    this.stroke += delta
    if (Math.abs(this.stroke) < Math.max(0.06, p.deadZone)) return
    this.stroke = 0
    this.rearTicks = this.lateral = 0

    const pull = delta > 0
    if (source === 'mouse' && !pull) {
      if (this.pumpTicks) return
      if (this.returnTicks) {
        // Once a quick return confirms a pump, unload the brake. Braking
        // and loading together would cancel the bike's entire pump stroke.
        this.returnTicks = this.driveTicks = 0
        this.pumpTicks = ticks(0.1) + 1
        return
      }
    }
    this.pumpTicks = 0
    if (source !== 'mouse' || !pull) this.returnTicks = 0
    else if (!this.brake || !this.driveTicks) this.returnTicks = Math.ceil(p.gestureMs / (1000 * DT))
    this.brake = pull
    this.driveTicks = ticks(source === 'wheel' ? 0.3 : pull ? 0.45 : 1)
  }

  sample(mode: ControlMode, p: ControlProfile): Input {
    this.select(mode)
    const rearBrake = this.rearTicks > 0
    const x = rearBrake ? this.sweep : clamp(clamp(this.x * p.gain) + this.sweep)
    const y = mode === 'hybrid' ? this.y : this.y * p.gain * (p.invertY ? -1 : 1)
    const target = Math.abs(x) <= p.deadZone ? 0 :
      Math.sign(x) * (Math.abs(x) - p.deadZone) / (1 - p.deadZone)
    const blend = p.smoothing ? 1 - Math.exp(-DT / p.smoothing) : 1
    this.steer += (target - this.steer) * blend
    if (!target && Math.abs(this.steer) < 0.001) this.steer = 0
    this.sweep *= Math.exp(-DT * p.recenter * (mode === 'gesture' ? 1.5 : 1))
    this.stroke *= 0.75
    this.lateral *= 0.75

    const push = mode === 'hybrid' ? Math.max(0.16, p.deadZone) : p.deadZone
    const pedal = !rearBrake && (this.driveTicks ? !this.brake : y < -push)
    const brake = !rearBrake && (this.driveTicks ? this.brake : y > p.deadZone)
    const load = this.pumpTicks > 1
    const release = this.pumpTicks === 1
    if (this.driveTicks) this.driveTicks--
    if (this.rearTicks) this.rearTicks--
    if (this.returnTicks) this.returnTicks--
    if (this.pumpTicks) this.pumpTicks--
    return { ...neutral, steer: this.steer, pedal, brake, rearBrake, load, release }
  }
}
