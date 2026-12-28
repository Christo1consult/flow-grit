import { Vector3 } from 'three'
import { gap, LENGTH, sections, SHOULDER, station, type Station } from '../tracks/track'
import { DT } from '../sim/clock'

const gates = [...sections.map(section => station(section.start)), station(LENGTH)]
export function crossing(from: Vector3, to: Vector3, gate: Station) {
  const before = from.clone().sub(gate.center).dot(gate.forward)
  const after = to.clone().sub(gate.center).dot(gate.forward)
  if (before >= 0 || after < 0) return null
  const fraction = -before / (after - before)
  const delta = from.clone().lerp(to, fraction).sub(gate.center).setY(0)
  return Math.abs(delta.dot(gate.right)) <= SHOULDER ? fraction : null
}

export class Race {
  phase: 'ready' | 'rolling' | 'racing' | 'finished' = 'ready'
  private start = 0
  next = 0
  elapsed = 0
  finishSpeed = 0

  update(from: Vector3, to: Vector3, now: number, speed: number) {
    if (this.phase === 'finished' || this.phase === 'ready') return
    while (this.next < gates.length) {
      const fraction = crossing(from, to, gates[this.next])
      if (fraction === null) break
      const time = now - (1 - fraction) * DT
      if (this.next === 0) {
        this.start = time
        this.phase = 'racing'
      }
      this.next++
      if (this.next === gates.length) {
        this.phase = 'finished'
        this.elapsed = time - this.start
        this.finishSpeed = speed
        return
      }
    }
    if (this.phase === 'racing') this.elapsed = now - this.start
  }

  // Stay upstream of any uncrossed gate when returning to the track.
  recoveryAt(s: number) {
    if (this.phase === 'rolling') return -5
    // A standing restart needs a full approach to clear the gap.
    const retry = s >= gap.retry && s < gap.knuckle + 6 ? gap.retry : s - 4
    return Math.max(0, Math.min(retry, gates[this.next].s - 2))
  }
}
