import { panel } from './debug/panel'
import { playtest, restoreTuning } from './debug/feedback'
import { DEFAULTS, type Settings } from './debug/preset'
import { restoreControls } from './input/control-settings'
import { GamepadControls } from './input/gamepad'
import { Keyboard, neutral } from './input/keyboard'
import { combine, DesktopControls } from './input/pointer'
import { Clock } from './sim/clock'
import { Ground } from './sim/ground'
import { Run } from './sim/run'
import { controlPanel } from './ui/controls'
import { hud } from './ui/hud'
import { interpolate, pose } from './view/rider'
import { loadSierra } from './view/sierra'
import { loadSoil } from './view/soil'
import { createView } from './view/view'

async function main() {
  const [ground] = await Promise.all([Ground.create(), loadSoil(), loadSierra()])
  const settings: Settings = import.meta.env.DEV ? restoreTuning() : { ...DEFAULTS }
  const run = new Run(ground, settings)
  const canvas = document.querySelector<HTMLCanvasElement>('#ride')!
  const draw = createView(canvas, ground, settings)
  const updateHud = hud()
  const feedback = import.meta.env.DEV && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(location.origin)
    ? playtest(run) : undefined
  const debug = panel(settings, feedback)
  const keys = new Keyboard(feedback?.trace.edge)
  const clock = new Clock()
  let current = pose(run.bike)
  let previous = current
  let input = neutral
  let background = document.hidden
  let manualPause = false
  let last = 0
  let snap = true
  let recovery = 0
  let frames = 0
  let interval = 0
  let fps = 0
  let runStartLost = 0
  const controls = restoreControls()
  const active = () => !background && !manualPause
  const gamepad = new GamepadControls(() => run.bike.cancelLoad())
  const cancel = () => {
    if (!manualPause && !keys.loading && !gamepad.loading) run.bike.cancelLoad()
  }
  const lab = controlPanel(controls, () => pointer.clear())
  canvas.addEventListener('pointerdown', () => {
    if (lab.open && active()) {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      lab.close()
    }
  })
  const pointer = new DesktopControls(canvas, controls,
    () => active() && !lab.open && run.race.phase !== 'finished', cancel)

  function clearInput() {
    keys.clear()
    gamepad.clear()
    pointer.clear()
    lab.clear()
    // Preserve the frozen pose. Discard a held pump on resume so a stale
    // release can never trigger a hop.
    if (!manualPause) run.bike.cancelLoad()
    input = neutral
    last = 0
  }
  function setBackground(value: boolean) {
    if (value && !background) feedback?.trace.mark('blur')
    background = value
    clearInput()
  }
  const pause = document.querySelector<HTMLButtonElement>('#pause')!
  pause.addEventListener('click', () => {
    manualPause = !manualPause
    if (manualPause) feedback?.trace.mark('pause')
    pause.textContent = manualPause ? 'Resume' : 'Pause'
    clearInput()
  })
  window.addEventListener('blur', () => setBackground(true))
  window.addEventListener('focus', () => setBackground(document.hidden))
  document.addEventListener('visibilitychange', () => setBackground(document.hidden || !document.hasFocus()))
  keys.attach(active)
  window.addEventListener('keydown', event => {
    if (event.code === 'Escape') {
      if (lab.open) lab.close()
      else pointer.clear()
    }
  })

  function frame(ms: number) {
    const paused = manualPause || background
    const frameTime = last === 0 ? 0 : Math.max(0, (ms - last) / 1000)
    const dt = paused ? 0 : frameTime
    last = ms
    interval += dt
    if (!paused) frames++
    if (interval >= 0.5) {
      fps = Math.round(frames / interval)
      frames = interval = 0
    }
    const alpha = clock.advance(dt, now => {
      const keyboard = keys.sample()
      const desktop = pointer.engaged ? combine(keyboard, keys.steering, pointer.sample()) : keyboard
      input = gamepad.sample(desktop, keys.steering, run.race.phase)
      if (input.reset) {
        keys.clear()
        pointer.clear()
      }
      const before = run.bike
      const previousMeters = run.s
      const phase = run.race.phase
      if (input.reset && (phase === 'racing' || phase === 'rolling')) feedback?.record('restart')
      run.tick(input, now)
      if (phase === 'ready' || input.reset) runStartLost = clock.lost
      if (phase === 'ready' && run.race.phase === 'rolling') feedback?.record('start')
      feedback?.trace.step(input, previousMeters, before)
      if (phase !== 'finished' && run.race.phase === 'finished') {
        feedback?.record('finish')
        pointer.clear()
      }
      previous = current
      current = pose(run.bike)
      if (before !== run.bike) {
        previous = current
        snap = true
        recovery = input.reset || run.race.phase === 'finished' ? 0 : 0.95
      }
    })
    recovery = Math.max(0, recovery - dt)
    const tilt = draw(interpolate(previous, current, alpha), run.bike, dt, snap)
    snap = false
    updateHud(run, input, paused, recovery > 0, manualPause, gamepad)
    lab.update(input, frameTime, pointer)
    debug(run, fps, clock.lost - runStartLost, tilt)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

main().catch(error => {
  document.getElementById('notice')!.textContent = 'Could not start. Check WebGL 2 support and reload.'
  console.error(error)
})
