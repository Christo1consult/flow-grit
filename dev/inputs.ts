import { existsSync, readFileSync } from 'node:fs'
import type { InputRow } from '../src/debug/input-trace'
import type { RideKey } from '../src/input/keyboard'

const [id, extra] = process.argv.slice(2)
if (extra !== undefined || (id !== undefined && (!Number.isSafeInteger(Number(id)) || Number(id) <= 0))) {
  console.error('Usage: npm run inputs -- [rideId]')
  process.exit(1)
}

// Writes are batched. A late request from a previous ride can land last.
const path = '.playtest/inputs.jsonl'
const lines = existsSync(path) ? readFileSync(path, 'utf8').split('\n') : []
const rows: InputRow[] = lines.filter(Boolean).map(line => JSON.parse(line))
const rideId = id ? Number(id) : rows.reduce((latest, row) => Math.max(latest, row.rideId), 0)
const ride = rows.filter(row => row.rideId === rideId).sort((a, b) => a.seq - b.seq)
if (!ride.length) {
  console.log(id ? 'No controls logged for ride ' + id : 'No ride controls logged yet.')
  process.exit(0)
}

const held = new Map<RideKey, number>()
const percent = (value: number) => Number((Math.abs(value) * 100).toPrecision(3)) + '%'

function describe(row: InputRow) {
  if (row.event === 'down') {
    held.set(row.code, row.tick)
    return '↓ ' + row.code
  }
  if (row.event === 'up') {
    const between = held.get(row.code) === row.tick
    held.delete(row.code)
    return '↑ ' + row.code + (between ? '  (between ticks)' : '')
  }
  if (row.event !== 'sample') {
    if (row.event !== 'recovery') held.clear()
    return row.event
  }
  const i = row.input
  let steer = held.has('KeyA') && held.has('KeyD') ? 'center (A+D)' : 'center'
  if (i.steer) {
    steer = i.steer < 0 ? 'left' : 'right'
    if (Math.abs(i.steer) < 1) steer += ' ' + percent(i.steer)
  }
  const weight = i.weight && (i.weight > 0 ? 'weight forward ' : 'weight back ') + percent(i.weight)
  const drive = i.effort === undefined ? 'pedal' : (i.effort > 1 ? 'sprint ' : 'pedal ') + percent(i.effort)
  return ['→ ' + steer, i.start && 'start', weight, i.pedal && drive, i.brake && 'brake', i.rearBrake && 'rear brake',
    i.frontPressure && 'front brake ' + percent(i.frontPressure), i.rearPressure && 'rear brake ' + percent(i.rearPressure),
    i.load && 'load', i.release && 'release', i.reset && 'reset'].filter(Boolean).join(' · ')
}

console.log('Ride', rideId, '·', new Date(rideId).toISOString(), '· ↓ press  ↑ release  → applied')
if (ride.some((row, index) => row.seq !== index)) console.warn('Incomplete sequence. Some records are missing.')
console.log(' tick  input ms   race s       m    km/h   wheel°   lean°  slide°  controls')
for (const row of ride) {
  const values = [row.tick, row.ms.toFixed(1), row.seconds.toFixed(3), row.meters.toFixed(2),
    row.kmh.toFixed(1), row.steerDeg.toFixed(2), row.leanDeg.toFixed(1), row.slipDeg.toFixed(1)]
  console.log(values.map((v, i) => String(v).padStart(i === 0 ? 5 : i === 1 ? 10 : 8)).join(''), ' ', describe(row))
}
