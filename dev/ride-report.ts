// Compare the frozen keyboard rides without a browser, saved settings or rider log.
import { deepStrictEqual } from 'node:assert'
import { DEFAULTS, limits, presetName, validSettings, type Settings } from '../src/debug/preset'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { BANK_MID, drops, REVISION } from '../src/tracks/track'
import { ride, type Line } from '../tests/ride'

const round = (n: number) => Number(n.toFixed(3))
const kmh = (v?: number) => v === undefined ? null : round(v * 3.6)
const firstDropAfterApex = drops.find(d => d.lip > BANK_MID)

function replay(ground: Ground, line: Line, settings: Settings) {
  const run = new Run(ground, { ...settings })
  const flights = []
  let launch: { tick: number, s: number } | undefined
  let apexTick: number | undefined
  let recoveryM: number | undefined
  for (let tick = 1; tick * DT <= 65; tick++) {
    const before = run.s
    const grounded = run.bike.grounded
    run.tick(ride(tick, line), tick * DT)
    // Respawning invalidates subsequent timings for this fixed input sequence.
    if (run.recoveries) {
      recoveryM = round(before)
      break
    }
    if (run.s >= BANK_MID) apexTick ??= tick
    if (grounded && !run.bike.grounded) launch = { tick, s: run.s }
    if (launch && run.bike.grounded) {
      const { s, tick: start } = launch
      const drop = drops.find(d => Math.abs(d.lip - s) <= 1)
      flights.push({
        line, lipM: drop?.lip ?? null, launchM: round(s), landM: round(run.s),
        airtimeS: round((tick - start) * DT), impactMps: round(run.bike.impact),
        apexToLaunchS: apexTick && start >= apexTick && drop && drop === firstDropAfterApex
          ? round((start - apexTick) * DT) : null,
      })
      launch = undefined
    }
    if (run.race.phase === 'finished') break
  }
  const { race, carving } = run
  const finished = race.phase === 'finished'
  return {
    summary: {
      line, status: finished ? 'finish' : run.recoveries ? 'recovery' : 'timeout',
      timeS: finished ? round(race.elapsed) : null, recoveryM: recoveryM ?? null,
      entryKmh: kmh(carving.entry), sExitKmh: kmh(carving.sExit),
      offsetM: carving.line === undefined ? null : round(carving.line),
      exitKmh: kmh(carving.exit), peakSlipDeg: carving.entry === undefined ? null : round(carving.peakSlip * 180 / Math.PI),
      finishKmh: finished ? kmh(race.finishSpeed) : null,
    }, flights,
  }
}

const [key, raw, ...extra] = process.argv.slice(2)
let variant: Settings | undefined
if (key !== undefined) {
  const settings = { ...DEFAULTS, [key]: Number(raw) }
  if (!Object.hasOwn(limits, key) || !raw?.trim() || extra.length || !validSettings(settings)) {
    throw new Error('Pass one numeric tuning key and a value within src/debug/preset.ts limits')
  }
  console.log('Comparing', key, DEFAULTS[key as keyof typeof limits], '→', settings[key as keyof typeof limits])
  if (['brake', 'pump', 'pop', 'distance', 'height', 'horizontalFov', 'lookAhead', 'bankCap'].includes(key)) {
    console.warn('These W and A/D replays omit braking, Space and rendering. They cannot measure the effect of ' + key + '.')
  }
  variant = settings
}

const ground = await Ground.create()
function report(label: string, settings: Settings) {
  const results = (['center', 'high', 'low'] as const).map(line => replay(ground, line, settings))
  console.log(REVISION, presetName(settings), label)
  console.table(results.map(r => r.summary))
  console.table(results.flatMap(r => r.flights))
  if (results.some(r => r.summary.status !== 'finish')) process.exitCode = 1
  return results
}

const baseline = report('A', DEFAULTS)
if (variant) {
  report('B · ' + key + '=' + raw, variant)
  deepStrictEqual(report('A repeat', DEFAULTS), baseline)
}
