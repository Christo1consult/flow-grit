import { existsSync, readFileSync } from 'node:fs'

const file = '.playtest/feedback.jsonl'
const lines = existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean) : []
const entries = lines.map(line => JSON.parse(line))
const favorite = entries.findLast(row => row.event === 'favorite')
if (!entries.length) console.log('No local playtests recorded yet.')
if (favorite) console.log('Last favorite', favorite.at, favorite.track, favorite.settings)
for (const row of entries.slice(-12)) {
  const changes = Object.entries(row.overrides).map(([key, value]) => key + '=' + value)
  console.log(row.at, row.track, row.event, row.rideId || 'ready', row.preset, changes.join(' '),
    row.meters + ' m', row.seconds + ' s', row.kmh + ' km/h', row.resets + ' resets')
}
