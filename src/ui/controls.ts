import { defaults, modes, ranges, saveControls, type Controls, type Device } from '../input/control-settings'
import { neutral, type Input } from '../input/keyboard'
import { DesktopControls } from '../input/pointer'
import { Clock } from '../sim/clock'
import bars from './bars.svg'
import './controls.css'

const get = (id: string) => document.getElementById(id)!
const labels = { keyboard: 'Keys', position: 'Position', gesture: 'Gesture', hybrid: 'Hybrid' }
const paths = {
  keyboard: 'M2 5h20v14H2z M6 9h.2m4 0h.2m4 0h.2m4 0h.2 M6 12h.2m4 0h.2m4 0h.2m4 0h.2 M8 15h8',
  position: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M12 2v5m0 10v5M2 12h5m10 0h5 M11 12h2',
  gesture: 'M3 17c7 0 8-11 16-11m-4-3 5 3-3 5M7 21c6-1 7-7 12-7',
  hybrid: 'M2 12h5m10 0h5M5 9l-3 3 3 3m14-6 3 3-3 3M12 3l4 9-4 9-4-9z',
  trackpad: 'M3 5h18v14H3zM3 14h18m-9 0v5',
  mouse: 'M5 10a7 7 0 0 1 14 0v4a7 7 0 0 1-14 0zM12 7v3',
}
const icon = (id: keyof typeof paths) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]}"/></svg>`
const names = { gain: 'Sensitivity', smoothing: 'Smoothing', deadZone: 'Dead zone', recenter: 'Recenter rate', gestureMs: 'Pump window' }
const fields = Object.keys(ranges) as (keyof typeof ranges)[]
const actions = { pedal: 'Pedal', brake: 'Brake', rearBrake: 'Skid', load: 'Pump' }
const actionsList = Object.keys(actions) as (keyof typeof actions)[]

function instructions(c: Controls) {
  if (c.mode === 'keyboard') return [
    ['A / D', 'Steer left / right'], ['W / S', 'Pedal / brake'], ['Shift', 'Rear brake'],
    ['Space', 'Hold to pump · release on green to pop'], ['R', 'Restart'],
  ]
  if (c.device === 'mouse') return [
    ['Move ↔', 'Steer'], [c.mode === 'hybrid' ? 'W / S' : c.mouse.invertY ? 'Move ↓ ↑' : 'Move ↑ ↓', 'Pedal / brake'],
    ['Left click', 'Hold to pump · release on green to pop'], ['Right click', 'Brake both wheels'],
    ...(c.mode === 'gesture' ? [[c.mouse.invertY ? 'Quick ↑ ↓' : 'Quick ↓ ↑', 'Pump']] : []),
  ]
  const up = c.trackpad.invertY ? '↓' : '↑'
  const down = c.trackpad.invertY ? '↑' : '↓'
  return [
    ['1 finger ↔', 'Steer'], [`1 finger ${up} ${down}`, c.mode === 'hybrid' ? 'Pedal / coast' :
      c.mode === 'gesture' ? 'Pedal for 1 s / brake' : 'Pedal / brake'],
    ['Hold click', 'Pump · release on green to pop'],
    ['2 fingers ↔', 'Steer + rear brake'], [`2 fingers ${up} ${down}`, 'Pedal / brake both wheels'],
  ]
}

export function controlPanel(c: Controls, changed: () => void) {
  const panel = get('panel'), controls = get('controls'), setup = get('setup')
  const open = get('control-open'), toggle = get('toggle'), axis = get('axis')
  const devices: Device[] = ['trackpad', 'mouse']
  controls.innerHTML = `
    <div class="modes">${modes.map(m => `<button data-mode="${m}">${icon(m)}${labels[m]}</button>`).join('')}</div>
    <div id="devices">${devices.map(d => `<button data-device="${d}">${icon(d)}${d === 'mouse' ? 'Mouse' : 'Trackpad'}</button>`).join('')}</div>
    <p id="mode-hint"></p>
    <div id="control-pad">
      <div class="pad-header"><span>Try here</span><b>0%</b></div>
      <img alt="" src="${bars}" draggable="false">
      <div class="signals">${actionsList.map(k => `<span id="signal-${k}">${actions[k]}</span>`).join('')}</div>
    </div>
    <div id="bindings" class="bindings"></div>
    <details id="advanced">
      <summary>Fine-tune controls</summary>
      ${fields.map(key => {
        const [min, max, step] = ranges[key]
        return `<label>${names[key]}<output></output><input type="range" id="ctrl-${key}" min="${min}" max="${max}" step="${step}"></label>`
      }).join('')}
      <label>Invert vertical movement<input type="checkbox" id="ctrl-invertY"></label>
      <label>Natural scrolling<input type="checkbox" id="ctrl-natural"></label>
      <button id="reset-controls">Reset this device</button>
    </details>
    <details id="controller-guide">
      <summary>Xbox controller</summary>
      <div class="bindings">
        <div><strong>A / Y</strong><span>Start / return to the top</span></div>
        <div><strong>Left stick</strong><span>Steer and shift weight forward or back</span></div>
        <div><strong>Stick click</strong><span>Hold the left stick in to pump. Release on green to pop.</span></div>
        <div><strong>Right stick</strong><span>Push forward to pedal, all the way to sprint</span></div>
        <div><strong>LT / RT</strong><span>Front / rear brake</span></div>
      </div>
    </details>
    <p id="control-status" role="status"></p>`

  const pad = get('control-pad')
  const showing = () => !panel.hidden && !controls.hidden
  const practice = new DesktopControls(pad, c, showing, () => {}, true)
  const clock = new Clock()
  let sample = neutral
  const clear = () => { practice.clear(); sample = neutral }

  function show(view?: 'setup' | 'controls') {
    clear()
    panel.hidden = !view
    controls.hidden = view !== 'controls'
    setup.hidden = view !== 'setup'
    for (const [button, tab, visible] of [[open, get('control-tab'), !controls.hidden], [toggle, get('setup-tab'), !setup.hidden]] as const) {
      button.setAttribute('aria-expanded', String(visible))
      tab.setAttribute('aria-pressed', String(visible))
      button.blur()
    }
    panel.scrollTop = 0
    changed()
  }
  toggle.onclick = () => show(!panel.hidden && !setup.hidden ? undefined : 'setup')
  open.onclick = () => show(showing() ? undefined : 'controls')
  get('setup-tab').onclick = () => show('setup')
  get('control-tab').onclick = () => show('controls')

  const field = (key: string) => get('ctrl-' + key) as HTMLInputElement
  function displayField(key: keyof typeof ranges) {
    const n = c[c.device][key]
    const slider = field(key)
    slider.value = String(n)
    slider.previousElementSibling!.textContent =
      key === 'smoothing' ? Math.round(n * 1000) + ' ms' : key === 'deadZone' ? Math.round(n * 100) + '%' :
      key === 'gain' ? n.toFixed(2) + '×' : key === 'gestureMs' ? n + ' ms' : n.toFixed(1) + ' / s'
    slider.parentElement!.hidden = key === 'gestureMs' && (c.mode !== 'gesture' || c.device === 'trackpad') ||
      key === 'recenter' && c.mode === 'position' && c.device === 'mouse'
  }
  function save() {
    get('control-status').textContent = saveControls(c) ? 'Saved on this device · Keyboard always active' : 'Session only · Keyboard always active'
  }
  function refresh(persist = true) {
    clear()
    const keys = c.mode === 'keyboard', mouse = c.device === 'mouse'
    open.innerHTML = icon(keys ? 'keyboard' : c.device) + labels[c.mode]
    open.setAttribute('aria-label', 'Controls · ' + labels[c.mode])
    get('start-desktop').querySelector('span')!.textContent = keys ? '' : mouse ? 'or click the trail' :
      'or click the trail, then slide ' + (c.trackpad.invertY ? '↓' : '↑')
    for (const button of controls.querySelectorAll<HTMLButtonElement>('button[data-mode],button[data-device]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === c.mode || button.dataset.device === c.device))
    }
    get('mode-hint').textContent = {
      keyboard: 'Ride entirely on keys. Pointer gestures are off.',
      position: 'Hold off center to carve. Return to center to go straight.',
      gesture: 'Flick into a turn. Steering fades as you finish the stroke.',
      hybrid: 'Sweep to carve. Steering gently returns to center.',
    }[c.mode]
    pad.hidden = get('devices').hidden = get('advanced').hidden = keys
    get('bindings').innerHTML = instructions(c).map(([a,b]) => `<div><strong>${a}</strong><span>${b}</span></div>`).join('')
    for (const key of fields) displayField(key)
    field('invertY').parentElement!.hidden = mouse && c.mode === 'hybrid'
    field('natural').parentElement!.hidden = mouse
    field('invertY').checked = c[c.device].invertY
    field('natural').checked = c.natural
    if (persist) { changed(); save() }
    else get('control-status').textContent = 'Keyboard always active'
  }
  for (const m of modes) controls.querySelector<HTMLButtonElement>(`[data-mode="${m}"]`)!.onclick = () => { c.mode = m; refresh() }
  for (const d of devices) controls.querySelector<HTMLButtonElement>(`[data-device="${d}"]`)!.onclick = () => { c.device = d; refresh() }
  for (const key of fields) field(key).oninput = () => {
    c[c.device][key] = field(key).valueAsNumber
    displayField(key)
    save()
  }
  field('invertY').onchange = () => { c[c.device].invertY = field('invertY').checked; refresh() }
  field('natural').onchange = () => { c.natural = field('natural').checked; refresh() }
  get('reset-controls').onclick = () => {
    c[c.device] = defaults()[c.device]
    if (c.device === 'trackpad') c.natural = defaults().natural
    refresh()
  }
  refresh(false)

  const bar = pad.querySelector('img')!, hint = pad.querySelector('span')!, amount = pad.querySelector('b')!
  const axisText = axis.querySelector('span')!, marker = axis.querySelector('i')!, exit = axis.querySelector('b')!
  function update(input: Input, dt: number, pointer: DesktopControls) {
    axis.hidden = !pointer.engaged
    open.classList.toggle('active', pointer.engaged)
    if (pointer.engaged) {
      marker.style.left = 50 + input.steer * 50 + '%'
      const action = input.brake || input.frontPressure || input.rearPressure ? 'Brake' :
        input.rearBrake ? 'Skid' : input.load ? 'Pump' : input.pedal ? 'Pedal' : 'Coast'
      const capture = pointer.locked ? 'Esc · Unlock' : 'Esc · Exit'
      if (axisText.textContent !== action) axisText.textContent = action
      if (exit.textContent !== capture) exit.textContent = capture
    }
    if (!showing() || pad.hidden) return
    clock.advance(dt, () => { sample = practice.sample() })
    hint.textContent = practice.engaged ? 'Live input' : 'Move here to try'
    const value = Math.round(100 * sample.steer)
    amount.textContent = (value < 0 ? 'L ' : value > 0 ? 'R ' : '') + Math.abs(value) + '%'
    bar.style.transform = `rotate(${value * .13}deg) translateY(${sample.load ? 6 : 0}px)`
    for (const k of actionsList) get('signal-' + k).classList.toggle('lit', sample[k])
  }
  return { update, clear, close: () => show(), get open() { return !panel.hidden } }
}
