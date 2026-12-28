import type { Controls } from './control-settings'
import { neutral, type Input } from './keyboard'
import { PointerMotion } from './pointer-motion'

// Always give an explicit keyboard direction priority, including A+D.
// A shared compression ends only when the last source lets go.
export function combine(keys: Input, steering: boolean, pointer: Input): Input {
  if (keys.reset || pointer.reset) return { ...neutral, reset: true }
  const brake = keys.brake || pointer.brake
  const rearBrake = !brake && (keys.rearBrake || pointer.rearBrake)
  const load = keys.load || pointer.load
  return {
    steer: steering ? keys.steer : pointer.steer,
    pedal: !brake && !rearBrake && (keys.pedal || pointer.pedal),
    brake, rearBrake, load, release: !load && (keys.release || pointer.release), reset: false,
  }
}

// Trackpad motion arrives as ordinary pointer movement. Two-finger
// scrolling is a separate wheel stream with platform-specific polarity.
export class DesktopControls {
  private motion = new PointerMotion()
  private primary = false
  private secondary = false
  private release = false
  private x = 0
  private y = 0
  private scrollAxis: 'x' | 'y' | undefined
  private lastScroll = -Infinity
  engaged = false

  constructor(private surface: HTMLElement, private controls: Controls, private active: () => boolean,
    private cancel: () => void, practice = false) {
    surface.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' || !this.enabled || ![0, 2].includes(event.button)) return
      event.preventDefault()
      if (!this.engaged) this.engage(event)
      if (event.button === 0) this.primary = true
      if (event.button === 2) this.secondary = true
      if (!practice && !this.locked && surface.requestPointerLock) {
        // Browsers without lock support still get ordinary pointer movement.
        try { surface.requestPointerLock()?.catch(() => {}) } catch { /* Lock denied. */ }
      }
    })
    surface.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || !this.enabled) return
      if (practice && !this.engaged) this.engage(event)
      if (!this.engaged) return
      const { device, mode } = controls
      const dx = this.locked ? event.movementX : event.clientX - this.x
      const dy = this.locked ? event.movementY : event.clientY - this.y
      this.x = event.clientX
      this.y = event.clientY
      const span = Math.min(155, window.innerWidth * 0.19)
      this.motion.move(dx / span, dy / (span * 0.72), mode, controls[device], device === 'trackpad')
    })
    window.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch' || !this.engaged) return
      if (event.button === 0 && this.primary) {
        this.primary = false
        this.release = true
      }
      if (event.button === 2) this.secondary = false
    })
    surface.addEventListener('contextmenu', event => {
      if (this.enabled) event.preventDefault()
    })
    surface.addEventListener('wheel', event => {
      if (!this.enabled || controls.device !== 'trackpad' || event.ctrlKey || event.metaKey) return
      if (practice && !this.engaged) this.engage(event)
      if (!this.engaged) return
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? surface.clientHeight : 1
      const dx = event.deltaX * unit, dy = event.deltaY * unit
      // Keep a diagonal carve from becoming a front-brake command. Allow
      // a distinct change of direction without waiting for inertia to end.
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 1) return
      if (event.timeStamp - this.lastScroll > 120 || !this.scrollAxis ||
          Math.abs(dx) > 2 * Math.abs(dy) || Math.abs(dy) > 2 * Math.abs(dx)) {
        this.scrollAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      }
      this.lastScroll = event.timeStamp
      const scale = (controls.natural ? -1 : 1) / 110
      this.motion.scroll(this.scrollAxis === 'x' ? dx * scale : 0,
        this.scrollAxis === 'y' ? dy * scale : 0, controls.mode, controls.trackpad)
    }, { passive: false })
    surface.addEventListener('pointerleave', event => {
      if (!this.locked && event.pointerType !== 'touch') this.clear()
    })
    surface.addEventListener('pointercancel', event => {
      if (event.pointerType !== 'touch') this.clear()
    })
    if (!practice) {
      document.addEventListener('pointerlockchange', () => {
        if (!this.locked) this.clear()
        else if (!this.engaged || !this.enabled) document.exitPointerLock()
      })
    }
  }

  private get enabled() { return this.controls.mode !== 'keyboard' && this.active() }
  get locked() { return document.pointerLockElement === this.surface }

  private engage(event: MouseEvent) {
    if (!this.enabled || this.engaged) return
    this.engaged = true
    this.x = event.clientX
    this.y = event.clientY
    this.surface.classList.add('engaged')
  }

  clear() {
    if (!this.engaged) return
    this.engaged = this.primary = this.secondary = this.release = false
    this.scrollAxis = undefined
    this.motion.clear()
    this.surface.classList.remove('engaged')
    if (this.locked) document.exitPointerLock()
    this.cancel()
  }

  sample(): Input {
    if (!this.engaged || !this.enabled) return neutral
    const { mode, device } = this.controls
    const motion = this.motion.sample(mode, this.controls[device])
    const buttons = { ...neutral, load: this.primary, release: this.release, brake: this.secondary }
    this.release = false
    return combine(buttons, false, motion)
  }
}
