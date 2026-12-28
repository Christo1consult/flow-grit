import type { Race } from '../race/race'
import { neutral, type Input } from './keyboard'

type Pad = Pick<Gamepad, 'axes' | 'buttons' | 'connected' | 'index' | 'mapping'>

function readPads(): readonly (Pad | null)[] {
  // A browser or embedding page may disable the Gamepad API.
  try { return navigator.getGamepads?.() ?? [] } catch { return [] }
}

// Experimental independent dead zones let the rider move fore/aft without
// steering. Rescale the remaining travel so small corrections start at zero.
function axis(value: number, deadZone = 0.12) {
  if (!Number.isFinite(value) || Math.abs(value) <= deadZone) return 0
  return Math.sign(value) * Math.min(1, (Math.abs(value) - deadZone) / (1 - deadZone))
}

export class GamepadControls {
  private index?: number
  private a = false
  private y = false
  private waiting = false
  loading = false

  constructor(private readonly cancelLoad: () => void) {}

  get connected() { return this.index !== undefined }
  get needsNeutral() { return this.connected && this.waiting }

  clear() {
    this.loading = this.a = this.y = false
    // Ignore a held click, stick or button across a pause or tab switch.
    this.waiting = this.connected
  }

  sample(desktop: Input, keySteering: boolean, phase: Race['phase'], pads = readPads()): Input {
    const pad = pads.find(p => p?.connected && p.mapping === 'standard' &&
      p.axes.length >= 4 && p.buttons.length >= 11)
    if (pad?.index !== this.index) {
      if (this.loading && !desktop.load) this.cancelLoad()
      this.clear()
      this.index = pad?.index
    }
    if (!pad) return desktop

    const { axes, buttons } = pad
    const steer = axis(axes[0])
    const weight = axis(-axes[1])
    const push = axis(-axes[3])
    const frontPressure = axis(Math.max(0, buttons[6].value), 0.04)
    const rearPressure = axis(Math.max(0, buttons[7].value), 0.04)
    const click = buttons[10].pressed
    const a = buttons[0].pressed, y = buttons[3].pressed
    if (this.waiting) {
      this.waiting = !!(a || y || click || steer || weight || push || frontPressure || rearPressure)
      return desktop
    }

    const start = phase === 'ready' && a && !this.a
    const restart = y && !this.y
    this.a = a
    this.y = y
    // Sticks and triggers never launch a run by themselves. Y wins even
    // when pressed with A, and works during the finish rollout.
    if (restart || desktop.reset || phase === 'finished' || (phase === 'ready' && !start)) {
      this.loading = false
      return restart ? { ...neutral, reset: true } : desktop
    }

    const load = desktop.load || click
    const release = !load && (desktop.release || this.loading)
    this.loading = click
    const input: Input = { ...desktop, load, release }
    if (start) input.start = true
    if (!keySteering && steer) input.steer = steer
    if (weight) input.weight = weight
    if (frontPressure) input.frontPressure = frontPressure
    if (rearPressure) input.rearPressure = rearPressure
    if (desktop.brake || desktop.rearBrake || frontPressure || rearPressure) input.pedal = false
    else if (push > 0) {
      // Normal W effort from 80% travel, sprint in the final 10%.
      input.effort = -axes[3] >= 0.9 ? 1.25 : desktop.pedal ? 1 : Math.min(1, push / axis(0.8))
      input.pedal = true
    }
    return input
  }
}
