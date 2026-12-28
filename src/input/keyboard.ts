export const neutral = { steer: 0, pedal: false, brake: false, rearBrake: false, load: false, release: false, reset: false }
// Analog controls are optional. Digital pedaling requests normal effort and
// the existing brake buttons still apply full pressure to their wheels.
export type Input = typeof neutral & {
  start?: boolean
  weight?: number // -1 back to 1 forward
  effort?: number // 1 = W, 1.25 = sprint
  frontPressure?: number
  rearPressure?: number
}
export const rideKeys = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyR'] as const
export type RideKey = typeof rideKeys[number]
const isRideKey = (code: string): code is RideKey => rideKeys.some(key => key === code)

export class Keyboard {
  private held = new Set<string>()
  private release = false
  private restart = false

  get steering() {
    return this.held.has('KeyA') || this.held.has('KeyD')
  }

  get loading() { return this.held.has('Space') }

  constructor(private readonly onEdge?: (event: 'down' | 'up', code: RideKey, time: number) => void) {}

  clear() {
    this.held.clear()
    this.release = this.restart = false
  }

  down(code: string, repeat: boolean, time?: number) {
    if (repeat || this.held.has(code) || !isRideKey(code)) return
    if (code === 'KeyR') {
      this.clear()
      this.restart = true
    }
    this.held.add(code)
    this.onEdge?.('down', code, time ?? performance.now())
  }

  up(code: string, time?: number) {
    if (!this.held.delete(code) || !isRideKey(code)) return
    if (code === 'Space') this.release = true
    this.onEdge?.('up', code, time ?? performance.now())
  }

  sample(): Input {
    if (this.restart) {
      this.clear()
      return { ...neutral, reset: true }
    }
    const brake = this.held.has('KeyS')
    const rearBrake = !brake && (this.held.has('ShiftLeft') || this.held.has('ShiftRight'))
    const input = {
      steer: Number(this.held.has('KeyD')) - Number(this.held.has('KeyA')),
      brake, rearBrake, pedal: this.held.has('KeyW') && !brake && !rearBrake,
      load: this.held.has('Space'), release: this.release, reset: false,
    }
    this.release = false
    return input
  }

  attach(active: () => boolean) {
    window.addEventListener('keydown', event => {
      if (!active() || !isRideKey(event.code) || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return
      if (event.target instanceof HTMLInputElement && !['checkbox', 'range'].includes(event.target.type)) return
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('textarea,select'))) return
      if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return
      if (event.key !== 'Shift') event.preventDefault()
      this.down(event.code, event.repeat, event.timeStamp)
    }, { capture: true })
    // GUI controls stop bubbling. A release must still clear a held ride key
    // if focus moved into a control since the key went down.
    window.addEventListener('keyup', event => this.up(event.code, event.timeStamp), { capture: true })
  }
}
