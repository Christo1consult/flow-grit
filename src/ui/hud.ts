import type { GamepadControls } from '../input/gamepad'
import type { Input } from '../input/keyboard'
import type { Run } from '../sim/run'
import { sectionAt, sections, DESCENT, LENGTH } from '../tracks/track'

const get = (selector: string) => document.querySelector<HTMLElement>(selector)!
const pad = (n: number) => String(n).padStart(2, '0')
function formatTime(seconds: number) {
  const centis = Math.floor(seconds * 100)
  return pad(Math.floor(centis / 6000)) + ':' + pad(Math.floor(centis / 100) % 60) + '.' + pad(centis % 100)
}

function gamepadHints() {
  const hints = get('#gamepad')
  const retry = get('#result kbd')
  const steer = get('#pad-steer'), weight = get('#pad-weight')
  const pedal = get('#pad-pedal'), effort = get('#pad-effort')
  const pump = get('#pad-pump'), pumpLabel = get('#pad-pump-label')
  const front = get('#pad-front'), rear = get('#pad-rear'), restart = get('#pad-restart')

  function stick(key: HTMLElement, value: number, arrows: string) {
    const text = 'LS ' + arrows[1 + Math.sign(value)]
    if (key.textContent !== text) key.textContent = text
    key.classList.toggle('on', value !== 0)
  }
  function trigger(key: HTMLElement, pressure: number) {
    key.classList.toggle('on', pressure > 0)
    key.style.setProperty('--pressure', Math.round(pressure * 100) + '%')
  }
  return (connected: boolean, input: Input, label: string) => {
    if (hints.hidden === connected) {
      hints.hidden = get('#start-pad').hidden = !connected
      get('#keys').hidden = get('#start-desktop').hidden = connected
      retry.textContent = connected ? 'Y' : 'R'
      retry.classList.toggle('pad-y', connected)
    }
    if (!connected) return
    stick(steer, input.steer, '←↔→')
    stick(weight, input.weight ?? 0, '↓↕↑')
    pedal.classList.toggle('on', input.pedal)
    const action = input.pedal && (input.effort ?? 0) > 1 ? 'Sprint' : 'Pedal'
    if (effort.textContent !== action) effort.textContent = action
    pump.classList.toggle('on', input.load)
    if (pumpLabel.textContent !== label) pumpLabel.textContent = label
    trigger(front, input.brake ? 1 : input.frontPressure ?? 0)
    trigger(rear, input.brake || input.rearBrake ? 1 : input.rearPressure ?? 0)
    restart.classList.toggle('on', input.reset)
  }
}

export function hud() {
  get('#distance').textContent = LENGTH + ' m'
  get('#courseStats').textContent = LENGTH + ' m  ·  ' + DESCENT + ' m descent'
  const space = get('#spaceLabel')
  const updateGamepad = gamepadHints()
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
  return (run: Run, input: Input, paused: boolean, recovering: boolean, manualPause: boolean,
    gamepad: Pick<GamepadControls, 'connected' | 'needsNeutral'>) => {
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
    get('#start').hidden = race.phase !== 'ready' || paused || gamepad.needsNeutral
    const legacy = run.settings.hopOnRelease
    const label = legacy ? 'Preload' : run.settings.lipPop ? 'Pump / Pop' : 'Pump'
    updateGamepad(gamepad.connected, input, label)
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
    get('#notice').hidden = race.phase === 'finished' || (!paused && !recovering && !gamepad.needsNeutral)
    get('#notice').textContent = manualPause ? 'Paused · Resume in Tuning' :
      paused ? 'Paused · Click to return' : gamepad.needsNeutral ? 'Center sticks and release buttons and triggers' : 'Back on track'
    const keys = {
      KeyA: input.steer < 0, KeyD: input.steer > 0, KeyW: input.pedal,
      KeyS: input.brake, Shift: input.rearBrake, Space: input.load, KeyR: input.reset,
    }
    for (const [key, held] of Object.entries(keys)) get('#' + key).classList.toggle('on', held)
  }
}
