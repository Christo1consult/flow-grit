export const DT = 1 / 60

export class Clock {
  private remaining = 0
  private elapsed = 0
  lost = 0

  advance(seconds: number, tick: (now: number) => void) {
    const accepted = Math.min(seconds, 8 * DT)
    this.elapsed += seconds
    this.lost += seconds - accepted
    this.remaining += accepted
    while (this.remaining + 1e-10 >= DT) {
      this.remaining = Math.max(0, this.remaining - DT)
      tick(this.elapsed - this.remaining)
    }
    return this.remaining / DT
  }
}
