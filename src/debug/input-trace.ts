import type { Input, RideKey } from '../input/keyboard'
import type { Run } from '../sim/run'

type Edge = { event: 'down' | 'up', code: RideKey }
type Marker = 'blur' | 'pause' | 'pagehide' | 'recovery' | 'finish' | 'restart'
type Change = Edge | { event: 'sample', input: Input } | { event: Marker }
export type InputRow = Change & ReturnType<typeof reading> & {
  rideId: number, seq: number, tick: number, ms: number
}

const round = (n: number) => Math.round(n * 1000) / 1000
const degrees = (radians: number) => round(radians * 180 / Math.PI)
const analog = ['weight', 'effort', 'frontPressure', 'rearPressure'] as const

function reading(run: Run, s = run.s, bike = run.bike) {
  return {
    meters: round(s), seconds: round(run.race.elapsed), kmh: round(bike.speed * 3.6), resets: run.recoveries,
    steerDeg: degrees(bike.steerAngle), leanDeg: degrees(bike.lean), slipDeg: degrees(bike.slipAngle),
  }
}

// Observe accepted game controls before sampling. An entire tap can fall
// between two ticks, in which case both edges precede one neutral sample.
export function inputTrace(run: Run, send: (rows: InputRow[]) => void) {
  let rideId = 0, origin = 0, tick = 0, seq = 0
  let lastInput: Input | undefined
  const gate = reading(run)
  let waiting: (Edge & { time: number })[] = []
  const batch: InputRow[] = []
  let timer: ReturnType<typeof setTimeout> | undefined

  function flush() {
    clearTimeout(timer)
    timer = undefined
    if (batch.length) send(batch.splice(0))
  }
  function append(change: Change, time = performance.now(), state = reading(run)) {
    const ms = seq === 0 ? 0 : round(Math.max(0, time - origin))
    batch.push({ rideId, seq: seq++, tick, ms, ...change, ...state })
    if (batch.length >= 32) flush()
    else timer ??= setTimeout(flush, 250)
  }

  // Gate keys arrive before start(). A ride without keys begins at its
  // first applied sample, without a synthetic key event.
  function edge(event: Edge['event'], code: RideKey, time: number) {
    if (!rideId) {
      if (run.race.phase !== 'ready') return
      waiting.push({ event, code, time })
      return
    }
    append({ event, code }, time)
    lastInput = undefined
  }
  function trimGate(launch: boolean) {
    if (!waiting.some(edge => edge.event === 'up')) return
    const held = new Map<RideKey, typeof waiting[number]>()
    for (const edge of waiting) {
      if (edge.event === 'down') held.set(edge.code, edge)
      else held.delete(edge.code)
    }
    // A modifier released before the launch key belongs to the idle gate.
    // Keep even a short tap after that key within the same physics step.
    const first = held.values().next().value
    waiting = launch && first ? waiting.slice(waiting.indexOf(first)) : [...held.values()]
  }
  function start(id: number) {
    rideId = id
    tick = seq = 0
    trimGate(true)
    origin = waiting[0]?.time ?? performance.now()
    for (const { event, code, time } of waiting) append({ event, code }, time, gate)
    waiting.length = 0
    lastInput = undefined
  }

  // A key row's tick counts completed steps. A sample is the input applied
  // on that numbered step and remains in force until the next sample.
  function step(input: Input, previousMeters: number, previousBike: Run['bike']) {
    if (!rideId) {
      if (input.reset) waiting.length = 0
      else trimGate(false)
      return
    }
    tick++
    if (previousBike !== run.bike) {
      // Record where the rider left the trail, then the new spawn position.
      append({ event: 'recovery' }, performance.now(), reading(run, previousMeters, previousBike))
      lastInput = undefined
    }
    // Pointer and gamepad inputs can change without any keyboard edge.
    // Snapshot only the controls the simulation used, at full precision.
    const { steer, pedal, brake, rearBrake, load, release, reset, start } = input
    const prev = lastInput
    if (prev && prev.steer === steer && prev.pedal === pedal && prev.brake === brake &&
        prev.rearBrake === rearBrake && prev.load === load && prev.release === release &&
        prev.reset === reset && prev.start === start && analog.every(key => prev[key] === input[key])) return
    lastInput = { steer, pedal, brake, rearBrake, load, release, reset }
    if (start !== undefined) lastInput.start = start
    for (const key of analog) if (input[key] !== undefined) lastInput[key] = input[key]
    append({ event: 'sample', input: lastInput })
  }
  function mark(event: Exclude<Marker, 'recovery'>) {
    waiting.length = 0
    if (!rideId) return
    append({ event })
    if (event === 'restart' || event === 'finish') rideId = 0
    lastInput = undefined
    flush()
  }
  return { edge, start, step, mark }
}
