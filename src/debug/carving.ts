import { DT } from '../sim/clock'
import { BANK_EXIT, BANK_MID, S_EXIT, SPAWN, TURN_IN } from '../tracks/track'

// One-way measurements. No values from the course enter the tire model.
export class Carving {
  entry?: number
  sExit?: number
  line?: number
  exit?: number
  split?: number
  peakSlip = 0
  interrupted = false
  private previous = SPAWN
  private ticks = 0
  private entryTick = 0

  sample(s: number, side: number, speed: number, slipAngle: number) {
    if (this.exit !== undefined || this.interrupted) return
    const from = this.previous
    this.previous = s
    this.ticks++
    if (s < TURN_IN) return
    // Measure fractional crossings so a near tie isn't rounded to a whole tick.
    if (this.entry === undefined) {
      this.entry = speed
      this.entryTick = this.ticks - (s - TURN_IN) / (s - from)
    }
    this.peakSlip = Math.max(this.peakSlip, Math.abs(slipAngle))
    if (s >= S_EXIT) this.sExit ??= speed
    if (s >= BANK_MID) this.line ??= side
    if (s >= BANK_EXIT) {
      this.exit = speed
      const exitTick = this.ticks - (s - BANK_EXIT) / (s - from)
      this.split = (exitTick - this.entryTick) * DT
    }
  }

  recovery() {
    if (this.entry !== undefined && this.exit === undefined) this.interrupted = true
  }
}
