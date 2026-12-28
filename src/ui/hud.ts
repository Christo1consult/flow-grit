import type { Input } from '../input/keyboard'
import type { Run } from '../sim/run'
import { sectionAt, sections, DESCENT, LENGTH } from '../tracks/track'

const get = (selector: string) => document.querySelector<HTMLElement>(selector)!
const pad = (n: number) => String(n).padStart(2, '0')
function formatTime(seconds: number) {
  const centis = Math.floor(seconds * 100)
  return pad(Math.floor(centis / 6000)) + ':' + pad(Math.floor(centis / 100) % 60) + '.' + pad(centis % 100)
}

export function hud() {
  get('#distance').textContent = LENGTH + ' m'
  get('#courseStats').textContent = LENGTH + ' m  ·  ' + DESCENT + ' m descent'
  const space = get('#spaceLabel')
  const load = get('#load')
  const cue = get('#load span')
  const bar = get('#load i')
  const segments = sections.map(({ start, color }, i) => {
    const segment = document.createElement('i')
    const length = (sections[i + 1]?.start ?? LENGTH) - start
    segment.style.flex = String(length)
    segment.style.setProperty('--color', color)
    get('#segments').append(segment)
    return { segment, start, length }
  })
  return (run: Run, input: Input, paused: boolean, recovering: boolean, manualPause: boolean) => {
    const { race, bike } = run
    const section = sections[sectionAt(run.s)]
    const speed = Math.round(bike.speed * 3.6)
    const time = formatTime(race.elapsed)
    get('#kmh').textContent = String(speed)
    get('#speed i').style.transform = 'scaleX(' + Math.min(1, speed / 75) + ')'
    get('#time').textContent = time
    get('#section').textContent = section.name
    get('#progress').style.setProperty('--tint', section.color)
    get('#meters').textContent = String(Math.min(LENGTH, Math.max(0, Math.floor(run.s))))
    for (const { segment, start, length } of segments) {
      segment.style.setProperty('--pct', Math.min(100, Math.max(0, 100 * (run.s - start) / length)) + '%')
    }
    get('#start').hidden = race.phase !== 'ready' || paused
    const legacy = run.settings.hopOnRelease
    const label = legacy ? 'Preload' : run.settings.lipPop ? 'Pump / Pop' : 'Pump'
    if (space.textContent !== label) space.textContent = label
    const charge = bike.popCharge || bike.charge
    load.hidden = charge <= 0
    if (charge > 0) {
      const ready = input.load && run.popDistance !== undefined
      load.classList.toggle('ready', ready)
      const text = ready ? 'Release to pop' : bike.popCharge ? 'Pop set' : legacy ? 'Preload' : 'Compression'
      if (cue.textContent !== text) cue.textContent = text
      bar.style.transform = 'scaleX(' + charge + ')'
    }
    get('#result').hidden = race.phase !== 'finished'
    get('#finalTime').textContent = time
    if (race.phase === 'finished') {
      const average = LENGTH * 3.6 / race.elapsed
      get('#finalSpeed').textContent = 'Avg ' + average.toFixed(1) + ' · Finish ' + (race.finishSpeed * 3.6).toFixed(1) + ' km/h'
    }
    get('#notice').hidden = race.phase === 'finished' || (!paused && !recovering)
    get('#notice').textContent = manualPause ? 'Paused · Resume in Tuning' :
      paused ? 'Paused · Click to return' : 'Back on track'
    const keys = {
      KeyA: input.steer < 0, KeyD: input.steer > 0, KeyW: input.pedal,
      KeyS: input.brake, Shift: input.rearBrake, Space: input.load, KeyR: input.reset,
    }
    for (const [key, held] of Object.entries(keys)) get('#' + key).classList.toggle('on', held)
  }
}
