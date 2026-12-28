import type { Settings } from '../debug/preset'
import { Carving } from '../debug/carving'
import { neutral, type Input } from '../input/keyboard'
import { Race } from '../race/race'
import { gap, jumps, LENGTH, locate, POP_ZONE, SPAWN, station } from '../tracks/track'
import { Bike, forward } from './bike'
import type { Ground } from './ground'

export class Run {
  bike: Bike
  race = new Race()
  carving = new Carving()
  s = SPAWN
  side = 0
  recoveries = 0

  constructor(private ground: Ground, public settings: Settings) {
    this.bike = this.spawn(SPAWN)
  }

  private spawn(s: number) {
    this.side = 0
    this.s = s
    const row = station(s)
    return new Bike(row.center.clone(), row.yaw, this.ground, this.settings)
  }

  // Only the marked jump faces accept a pop. Drops and rollers keep
  // their ordinary pump response. The HUD uses the same release window.
  get popDistance() {
    if (!this.bike.grounded || this.settings.hopOnRelease || !this.settings.lipPop) return
    const jump = jumps.find(({ lip }) => this.s >= lip - POP_ZONE && this.s <= lip)
    if (jump) return jump.lip - this.s
  }

  tick(input: Input, now: number) {
    if (input.reset) {
      this.bike = this.spawn(SPAWN)
      this.race = new Race()
      this.carving = new Carving()
      this.recoveries = 0
      return
    }
    if (this.race.phase === 'ready') {
      // Shift is also a browser modifier. It cannot start a ride on its own.
      if (!input.start && !input.steer && !input.pedal && !input.load && !input.brake) return
      this.race.phase = 'rolling'
    }
    const finished = this.race.phase === 'finished'
    if (finished && this.bike.speed === 0 && this.bike.grounded) return
    const from = this.bike.position.clone()
    const onTrack = this.bike.step(finished ? { ...neutral, brake: true } : input, this.settings, this.popDistance)
    const { s, side } = locate(this.bike.position, this.s)
    const backwards = forward(this.bike.yaw).dot(station(s).forward) < -0.15
    // A short jump meets the cut face. Recover before the wheel probes can
    // snap the chassis up onto the far lip from inside the gully.
    const missedGap = s > gap.lip && this.s <= gap.knuckle &&
      this.bike.position.y < station(gap.knuckle).center.y - 0.05
    if (!onTrack || backwards || missedGap) {
      if (finished) this.bike = this.spawn(LENGTH + 20)
      else {
        this.carving.recovery()
        this.bike = this.spawn(this.race.recoveryAt(this.s))
        this.recoveries++
      }
      return
    }
    this.s = s
    this.side = side
    this.carving.sample(s, side, this.bike.speed, this.bike.slipAngle)
    this.race.update(from, this.bike.position, now, this.bike.speed)
  }
}
