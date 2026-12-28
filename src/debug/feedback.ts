import type { Run } from '../sim/run'
import { LENGTH, REVISION } from '../tracks/track'
import { CARVE_06, DEFAULTS, fromOverrides, overrides, type Settings } from './preset'
import { inputTrace } from './input-trace'

const storageKey = 'flow-grit.tuning.v2'
type Event = 'tune' | 'favorite' | 'start' | 'restart' | 'finish'

export function restoreTuning(): Settings {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved !== null) return fromOverrides(JSON.parse(saved))
    // The old slider was being used to set the bike's appearance. Leave the
    // original save intact and keep subsequent handling adjustments separate.
    const legacy = JSON.parse(localStorage.getItem('flow-grit.tuning.v1') ?? '{}')
    if (legacy?.maxLean === CARVE_06.visualLean) {
      legacy.visualLean = legacy.maxLean
      delete legacy.maxLean
    }
    return fromOverrides(legacy)
  } catch { /* Storage is optional. */ }
  return { ...DEFAULTS }
}

// Dev server only. Keep settings out of the simulation and never wait for
// disk or network before advancing a frame.
export function playtest(run: Run) {
  const status = document.querySelector<HTMLElement>('#saveStatus')!
  const favorite = document.querySelector<HTMLButtonElement>('#favorite')!
  const inputs = document.querySelector<HTMLElement>('#inputStatus')!
  status.hidden = favorite.hidden = false
  inputs.hidden = false
  inputs.textContent = 'Ride controls logged locally'
  const trace = inputTrace(run, rows => {
    fetch('/__playtest/inputs', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rows), keepalive: true,
    }).then(response => {
      if (!response.ok) throw new Error('Save failed')
    }).catch(() => { inputs.textContent = 'Input log incomplete' })
  })
  let rideId = 0
  let latest = 0
  let pending = 0
  let persistent = true
  const round = (n: number) => Math.round(n * 100) / 100

  function record(event: Event) {
    if (event === 'start') {
      rideId = Date.now()
      trace.start(rideId)
    }
    if (event === 'restart' || event === 'finish') trace.mark(event)
    const id = ++latest
    const body = JSON.stringify({
      event, rideId: run.race.phase === 'ready' ? 0 : rideId,
      track: REVISION, settings: run.settings,
      meters: round(Math.min(LENGTH, Math.max(0, run.s))),
      seconds: round(run.race.elapsed), resets: run.recoveries,
      kmh: round((event === 'finish' ? run.race.finishSpeed : run.bike.speed) * 3.6),
    })
    status.textContent = 'Saving…'
    fetch('/__playtest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
      .then(response => {
        if (!response.ok) throw new Error('Save failed')
        if (id !== latest) return
        status.textContent = !persistent ? 'Logged · Browser storage off' :
          event === 'favorite' ? 'Favorite logged locally' : 'Saved locally'
      })
      .catch(() => {
        if (id === latest) status.textContent = 'Local log unavailable'
      })
  }

  function flush() {
    if (!pending) return
    window.clearTimeout(pending)
    pending = 0
    record('tune')
  }
  function changed() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(overrides(run.settings)))
      persistent = true
    } catch { persistent = false }
    window.clearTimeout(pending)
    status.textContent = 'Saving…'
    pending = window.setTimeout(flush, 300)
  }
  window.addEventListener('pagehide', () => {
    trace.mark('pagehide')
    flush()
  })
  favorite.addEventListener('click', () => {
    flush()
    record('favorite')
  })
  return { changed, flush, record, trace }
}
