import GUI from 'lil-gui'
import {
  BASELINE, CAMERA_DEFAULTS, CARVE_01, CARVE_02, CARVE_03, CARVE_04, CARVE_05, CARVE_06,
  CARVE_07, CARVE_08, CARVE_09, CARVE_10, CHASE_01, DEFAULTS, RHYTHM, limits, presetName, type Settings,
} from './preset'
import { BANK_EXIT, TURN_IN } from '../tracks/track'
import type { Run } from '../sim/run'
import type { playtest } from './feedback'

const kmh = (speed?: number) => speed === undefined ? '–' : (speed * 3.6).toFixed(1)
function cornerStats({ carving }: Run) {
  if (carving.interrupted) return 'Berm run interrupted · R to retry'
  if (carving.entry === undefined) return ''
  const speed = 'S turns ' + kmh(carving.entry) + ' → ' + kmh(carving.sExit) + ' km/h'
  if (carving.line === undefined) return speed
  const line = Math.abs(carving.line) < 0.5 ? 'Center' :
    (carving.line > 0 ? 'High ' : 'Low ') + Math.abs(carving.line).toFixed(1) + ' m'
  const stats = [speed, line + ' · Exit ' + kmh(carving.exit) + ' km/h',
    'Peak slip ' + (carving.peakSlip * 180 / Math.PI).toFixed(1) + '°']
  if (carving.split !== undefined) stats.push('Berms ' + TURN_IN + '–' + BANK_EXIT + ' m · ' + carving.split.toFixed(2) + ' s')
  return stats.join('\n')
}

export function panel(settings: Settings, feedback?: ReturnType<typeof playtest>) {
  const panel = document.querySelector<HTMLElement>('#panel')!
  const setup = document.querySelector<HTMLElement>('#setup')!
  const stats = document.querySelector<HTMLElement>('#stats')!
  const gui = new GUI({ container: document.getElementById('sliders')!, width: 270 })
  const camera = gui.addFolder('Camera')
  camera.add(settings, 'chase').name('Chase 01')
  camera.add(settings, 'horizontalFov', ...limits.horizontalFov).name('Horiz. FOV · °')
  camera.add(settings, 'motionBlur', ...limits.motionBlur).name('Motion blur')
  camera.add(settings, 'blurArea', ...limits.blurArea).name('Blur area · %').domElement.title =
    'Raise to bring blur closer to the center. Set to 0 to turn it off.'
  camera.add(settings, 'distance', ...limits.distance).name('Distance · m')
  camera.add(settings, 'height', ...limits.height).name('Height · m')
  camera.add(settings, 'lookAhead', ...limits.lookAhead).name('Look ahead · s')
  camera.add(settings, 'bankCap', ...limits.bankCap).name('Bank cap · °').domElement.title =
    'Maximum camera roll on berms. Flat turns use up to 10° or your lower setting.'
  camera.add(settings, 'flatDelay', ...limits.flatDelay).name('Flat delay · s')
  camera.add({ reset: () => apply(CAMERA_DEFAULTS) }, 'reset').name('Reset camera')
  const carving = gui.addFolder('Carving')
  carving.add(settings, 'rearDrift', ...limits.rearDrift).name('Rear drift ×').domElement.title =
    'Raise for more rear swing and a longer slide. Zero restores the Carve 08 tire response.'
  carving.add(settings, 'bankLoad', ...limits.bankLoad).name('Bank support')
  carving.add(settings, 'fastBank', ...limits.fastBank).name('Fast bank gain')
  carving.add(settings, 'bermCarry', ...limits.bermCarry).name('Berm carry ×')
  carving.add(settings, 'edgeChange', ...limits.edgeChange).name('To upright · s')
  carving.add(settings, 'centerGain', ...limits.centerGain).name('Center gain ×')
  carving.add(settings, 'tireResponse', ...limits.tireResponse).name('Tire lag · s')
  carving.add(settings, 'frontGrip', ...limits.frontGrip).name('Front tire grip')
  carving.add(settings, 'rearGrip', ...limits.rearGrip).name('Rear tire grip')
  carving.add(settings, 'countersteer', ...limits.countersteer).name('Countersteer')
  carving.add(settings, 'driftDrag', ...limits.driftDrag).name('Drift drag ×')
  const suspension = gui.addFolder('Suspension').close()
  suspension.add(settings, 'suspension').name('Active springs')
  suspension.add(settings, 'groundContact').name('Stable contact').domElement.title =
    'Reduce unwanted hops on berms and rocks. Turn off to try Carve 09 contact with your other settings.'
  suspension.add(settings, 'springRate', ...limits.springRate).name('Spring rate ×')
  suspension.add(settings, 'rebound', ...limits.rebound).name('Rebound damping ×')
  const handling = gui.addFolder('Bike').close()
  handling.add(settings, 'wheelSteering').name('Wheel steering')
  handling.add(settings, 'pedalBoost', ...limits.pedalBoost).name('Pedal boost · m/s²')
  handling.add(settings, 'leanRise', ...limits.leanRise).name('Lean rise · s')
  handling.add(settings, 'leanReturn', ...limits.leanReturn).name('Return · s')
  handling.add(settings, 'maxLean', ...limits.maxLean).name('Handling lean · °')
  handling.add(settings, 'visualLean', ...limits.visualLean).name('Visual lean · °')
  handling.add(settings, 'drag', ...limits.drag).name('Drag')
  handling.add(settings, 'tuckDrag', ...limits.tuckDrag).name('Tuck drag ×')
  handling.add(settings, 'brake', ...limits.brake).name('Brake · m/s²')
  const pump = gui.add(settings, 'pump', ...limits.pump).name('Pump · m/s')
  const lipPop = gui.add(settings, 'lipPop', ...limits.lipPop).name('Lip pop · m/s')
  lipPop.domElement.title = 'Hold Space and release within 5 m before takeoff to bunny hop. Set to 0 to disable.'
  const pop = gui.add(settings, 'pop', ...limits.pop).name('Pop · m/s')
  function showMode() {
    pump.show(!settings.hopOnRelease)
    lipPop.show(!settings.hopOnRelease)
    pop.show(settings.hopOnRelease)
  }
  gui.add(settings, 'hopOnRelease').name('Hop on release').onChange(showMode)
  showMode()
  gui.add(settings, 'contacts').name('Wheel contacts')
  function apply(preset: Partial<Settings>) {
    Object.assign(settings, preset)
    gui.controllersRecursive().forEach(controller => controller.updateDisplay())
    showMode()
  }
  gui.add({ carve10: () => apply(CARVE_10) }, 'carve10').name('Load Carve 10')
  gui.add({ carve09: () => apply(CARVE_09) }, 'carve09').name('Load Carve 09')
  gui.add({ carve08: () => apply(CARVE_08) }, 'carve08').name('Load Carve 08')
  gui.add({ previous: () => apply(CHASE_01) }, 'previous').name('Load Chase 01')
  gui.add({ carve07: () => apply(CARVE_07) }, 'carve07').name('Load Carve 07')
  gui.add({ carve06: () => apply(CARVE_06) }, 'carve06').name('Load Carve 06')
  gui.add({ carve05: () => apply(CARVE_05) }, 'carve05').name('Load Carve 05')
  gui.add({ carve04: () => apply(CARVE_04) }, 'carve04').name('Load Carve 04')
  gui.add({ carve03: () => apply(CARVE_03) }, 'carve03').name('Load Carve 03')
  gui.add({ carve02: () => apply(CARVE_02) }, 'carve02').name('Load Carve 02')
  gui.add({ carve: () => apply(CARVE_01) }, 'carve').name('Load Carve 01')
  gui.add({ rhythm: () => apply(RHYTHM) }, 'rhythm').name('Load Rhythm 02')
  gui.add({ baseline: () => apply(BASELINE) }, 'baseline').name('Load Baseline 01')
  gui.add({ restore: () => apply(DEFAULTS) }, 'restore').name('Restore defaults')
  if (feedback) {
    gui.onChange(({ object }) => {
      feedback.changed()
      // lil-gui buttons emit change but no finish event.
      if (object !== settings) feedback.flush()
    })
    gui.onFinishChange(feedback.flush)
  }
  panel.addEventListener('click', () => {
    const control = document.activeElement
    if (control instanceof HTMLButtonElement || control instanceof HTMLInputElement && control.type === 'checkbox') control.blur()
  })
  return (run: Run, fps: number, lost: number, tilt: number) => {
    if (panel.hidden || setup.hidden) return
    const bike = run.bike
    stats.textContent = [
      presetName(settings) + '  ·  ' + fps + ' FPS',
      'Steer ' + (bike.steerAngle * 180 / Math.PI).toFixed(1) + '°  ·  Lean ' + (bike.lean * 180 / Math.PI).toFixed(1) + '°',
      'Frame ' + (tilt * 180 / Math.PI).toFixed(1) + '°  ·  Slide ' + (bike.slipAngle * 180 / Math.PI).toFixed(1) + '°',
      'Offset ' + run.side.toFixed(1) + ' m  ·  ' + run.recoveries + ' resets',
      bike.grounded ? 'Ground · Grip F ' + Math.round(bike.frontUsed * 100) + '%  R ' + Math.round(bike.rearUsed * 100) + '%' : 'Air',
      'Travel F ' + Math.round(bike.front.compression * 1000) + '  R ' + Math.round(bike.rear.compression * 1000) + ' mm',
      bike.grounded ? 'Bank ' + Math.abs(bike.bankG).toFixed(2) + ' g' +
        (Math.abs(bike.bankG) < 0.005 ? '' : bike.bankG > 0 ? ' right' : ' left') : '',
      cornerStats(run),
      lost > 0 ? 'Dropped ' + lost.toFixed(2) + ' s' : '',
    ].filter(Boolean).join('\n')
  }
}
