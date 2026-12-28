import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { playtestLog } from '../dev/playtest'
import type { InputRow } from '../src/debug/input-trace'
import { DEFAULTS } from '../src/debug/preset'
import { neutral } from '../src/input/keyboard'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { BANK_EXIT, LENGTH, REVISION, table, TURN_IN } from '../src/tracks/track'
import { ride, transitions } from './ride'

// The HUD clock starts at the gate. Measure the rolling start on this grade.
async function rolloutSeconds() {
  const run = new Run(await Ground.create(), { ...DEFAULTS })
  for (let tick = 1; tick <= 300; tick++) {
    run.tick(ride(tick), tick * DT)
    if (run.race.phase === 'racing') return tick * DT - run.race.elapsed
  }
  throw new Error('Did not reach the start gate')
}
const rollout = await rolloutSeconds()

// Exercise the real plugin without mixing scripted laps into rider feedback.
const log = mkdtempSync(join(tmpdir(), 'flow-grit-test-'))
const records = () => readFileSync(join(log, 'feedback.jsonl'), 'utf8').trim().split('\n').map(s => JSON.parse(s))
async function inputTrace(rideId: number, end: 'restart' | 'finish') {
  const path = join(log, 'inputs.jsonl')
  const deadline = Date.now() + 5000
  while (Date.now() < deadline) {
    if (existsSync(path)) {
      // Batches arrive independently of the ride summary. Read complete lines only.
      const text = await readFile(path, 'utf8')
      const rows: InputRow[] = text.split('\n').slice(0, -1).map(line => JSON.parse(line))
      const ride = rows.filter(row => row.rideId === rideId).sort((a, b) => a.seq - b.seq)
      if (ride.at(-1)?.event === end && ride.every((row, i) => row.seq === i)) return ride
    }
    await delay(25)
  }
  assert.fail(`Incomplete input log through ${end} for ride ${rideId}`)
}

async function checkInputs(firstId: number, pausedId: number, finishId: number) {
  const first = await inputTrace(firstId, 'restart')
  const edges = first.filter(row => 'code' in row)
  const samples = first.filter(row => row.event === 'sample')
  assert.deepEqual([edges[0].event, edges[0].code, edges[0].tick], ['down', 'KeyW', 0])
  assert.equal(samples[0].tick, 1)
  assert.deepEqual(samples[0].input, { ...neutral, pedal: true })
  const tap = edges.filter(row => ['KeyA', 'KeyX'].includes(row.code))
  assert.deepEqual(tap.map(row => [row.event, row.code]), [['down', 'KeyA'], ['up', 'KeyA']])
  assert.ok(tap[0].tick > 0 && tap[0].tick === tap[1].tick)
  assert.equal(samples.find(row => row.tick === tap[0].tick + 1)?.input.steer, 0)
  for (const code of ['ShiftLeft', 'ShiftRight']) {
    const press = edges.find(row => row.event === 'down' && row.code === code)
    assert.ok(press)
    const input = samples.find(row => row.tick === press.tick + 1)?.input
    assert.ok(input?.rearBrake && !input.brake && !input.pedal)
  }
  assert.ok(edges.some(row => row.event === 'up' && row.code === 'ShiftLeft'))
  assert.ok(samples.some(row => row.input.brake && !row.input.rearBrake && !row.input.pedal))
  const paused = await inputTrace(pausedId, 'restart')
  assert.ok(paused.some(row => row.event === 'pause'))
  assert.ok(paused.some(row => row.event === 'blur'))
  const finished = await inputTrace(finishId, 'finish')
  assert.ok(!finished.some(row => row.event === 'restart'))
  assert.ok(finished.some(row => row.event === 'sample' && row.input.steer !== 0))
}

const server = await createServer({
  configFile: false,
  plugins: [playtestLog(log)],
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 5190, hmr: false, watch: null },
})
await server.listen()
try {
  const browser = await chromium.launch({ headless: !process.env.HEADED, channel: process.env.CHROME_CHANNEL ?? 'chrome' })
  try {
    const viewport = { width: 1440, height: 900 }
    const deviceScaleFactor = process.env.RETINA === '1' ? 2 : 1
    const context = await browser.newContext({ viewport, deviceScaleFactor })
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    const el = (s: string) => page.locator(s)
    const waitText = (selector: string, text: string) =>
      page.waitForFunction(([s,t]) => document.querySelector(s)?.textContent?.includes(t), [selector, text], { timeout: 5000 })
    const stockPreset = 'Carve 11 · Chase 01'
    const restoreDefaults = async () => {
      await page.getByText('Restore defaults').click()
      await waitText('#stats', stockPreset)
    }
    const resize = async (size: typeof viewport) => {
      await page.setViewportSize(size)
      await page.waitForFunction(({ width, height }) => {
        const canvas = document.querySelector('canvas')!
        const scale = Math.min(devicePixelRatio, 1.5)
        return canvas.width === width * scale && canvas.height === height * scale
      }, size)
    }
    // Compare only the rendered ride, without HUD or saved golden images.
    // Use a central 16:9 crop in the 16:10 view.
    const view = () => page.evaluate(async () => {
      await new Promise(requestAnimationFrame)
      const ride = document.querySelector<HTMLCanvasElement>('#ride')!
      const height = ride.width * 9 / 16
      const thumbnail = document.createElement('canvas')
      thumbnail.width = 96
      thumbnail.height = 54
      const ctx = thumbnail.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(ride, 0, (ride.height - height) / 2, ride.width, height, 0, 0, 96, 54)
      const green = ctx.getImageData(0, 0, 96, 54).data.filter((_, i) => i % 4 === 1)
      if (Math.max(...green) === Math.min(...green)) throw new Error('Blank WebGL view')
      return Array.from(green)
    })
    const difference = (a: number[], b: number[]) =>
      a.reduce((sum, pixel, i) => sum + Math.abs(pixel - b[i]), 0) / a.length
    const restart = async () => {
      await page.keyboard.press('r')
      await el('#start').waitFor({ state: 'visible', timeout: 3000 })
      const drift = difference(ready, await view())
      assert.ok(drift < 1, `R did not restore the ready view (mean difference ${drift})`)
      assert.equal(await el('#time').textContent(), '00:00.00')
      assert.equal(await el('#kmh').textContent(), '0')
      assert.equal(await el('#meters').textContent(), '0')
      assert.equal(await el('#load').isVisible(), false)
    }
    const url = server.resolvedUrls!.local[0]
    for (const endpoint of [url + '__playtest', url + '__playtest/inputs']) {
      const invalid = await context.request.post(endpoint, { headers: { Origin: new URL(url).origin }, data: { event: 'tune' } })
      assert.equal(invalid.status(), 400)
      assert.equal((await context.request.post(endpoint, { data: {} })).status(), 403)
    }
    // Exercise the previous single-slider save in the isolated browser.
    await page.addInitScript(() => {
      localStorage.setItem('flow-grit.tuning.v1', JSON.stringify({ maxLean: 35, rearGrip: 0.72 }))
    })
    await page.goto(url)
    await el('#start').waitFor()
    assert.match(await el('#start').innerText(), /hold w to pedal/i)
    console.log(REVISION, browser.version(), viewport, await page.evaluate(() => {
      const gl = document.querySelector('canvas')!.getContext('webgl2')!
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return { renderer: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
        dpr: devicePixelRatio, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight] }
    }))
    await page.screenshot({ path: 'test-results/start.png' })
    const ready = await view()
    // At 1.9 m the camera pitches down in 16:9 to keep the rear tire visible.
    const wide = { width: 1280, height: 720 }
    await resize(wide)
    await view()
    await page.screenshot({ path: 'test-results/ready-720p.png' })
    await resize(viewport)
    assert.ok(difference(ready, await view()) < 1, 'Ready view changed after resizing back to 16:10')
    await el('#toggle').click()
    await page.getByText('Bike', { exact: true }).click()
    const handlingLean = page.getByLabel('Handling lean · °')
    const visualLean = page.getByLabel('Visual lean · °')
    const carry = page.getByLabel('Berm carry ×')
    const rearDrift = page.getByLabel('Rear drift ×')
    const lipPop = page.getByLabel('Lip pop · m/s', { exact: true })
    const bankCap = page.getByLabel('Bank cap · °')
    const flatDelay = page.getByLabel('Flat delay · s')
    const blur = page.getByLabel('Motion blur')
    const area = page.getByLabel('Blur area · %')
    assert.equal(Number(await bankCap.inputValue()), 25)
    assert.equal(Number(await blur.inputValue()), 1.5)
    assert.equal(Number(await area.inputValue()), 61)
    assert.equal(Number(await flatDelay.inputValue()), 0.4)
    await flatDelay.fill('0.28')
    await flatDelay.press('Enter')
    await blur.fill('1.75')
    await blur.press('Enter')
    await area.fill('80')
    await area.press('Enter')
    await bankCap.fill('30')
    await bankCap.press('Enter')
    assert.equal(Number(await carry.inputValue()), 1)
    assert.equal(Number(await rearDrift.inputValue()), 1)
    assert.equal(Number(await lipPop.inputValue()), DEFAULTS.lipPop)
    assert.equal(Number(await handlingLean.inputValue()), 55)
    assert.equal(Number(await visualLean.inputValue()), 35)
    assert.equal(Number(await page.getByLabel('Rear tire grip').inputValue()), 0.72)
    await carry.fill('0.75')
    await carry.press('Enter')
    await rearDrift.fill('0.5')
    await rearDrift.press('Enter')
    await lipPop.fill('0')
    await lipPop.press('Enter')
    await visualLean.fill('31')
    await visualLean.press('Enter')
    await waitText('#saveStatus', 'Saved locally')
    assert.equal(records().at(-1).settings.groundContact, true)
    assert.equal(records().at(-1).overrides.lipPop, 0)
    await page.reload()
    await el('#start').waitFor()
    await el('#toggle').click()
    await page.getByText('Bike', { exact: true }).click()
    assert.equal(Number(await handlingLean.inputValue()), 55)
    assert.equal(Number(await visualLean.inputValue()), 31)
    assert.equal(Number(await bankCap.inputValue()), 30)
    assert.equal(Number(await blur.inputValue()), 1.75)
    assert.equal(Number(await area.inputValue()), 80)
    assert.equal(Number(await flatDelay.inputValue()), 0.28)
    await page.getByText('Reset camera').click()
    assert.equal(Number(await flatDelay.inputValue()), 0.4)
    assert.equal(Number(await bankCap.inputValue()), 25)
    assert.equal(Number(await blur.inputValue()), 1.5)
    assert.equal(Number(await area.inputValue()), 61)
    assert.equal(Number(await visualLean.inputValue()), 31)
    assert.equal(Number(await carry.inputValue()), 0.75)
    assert.equal(Number(await rearDrift.inputValue()), 0.5)
    assert.equal(Number(await lipPop.inputValue()), 0)
    await page.getByText('Load Carve 08').click()
    await waitText('#stats', 'Carve 08 · Chase 01')
    assert.equal(Number(await rearDrift.inputValue()), 0)
    assert.equal(Number(await carry.inputValue()), 1)
    await page.getByText('Load Carve 06').click()
    await waitText('#stats', 'Carve 06')
    assert.equal(Number(await carry.inputValue()), 0)
    await page.getByText('Load Carve 05').click()
    await waitText('#stats', 'Carve 05')
    assert.equal(Number(await handlingLean.inputValue()), 54)
    await restoreDefaults()
    assert.equal(Number(await visualLean.inputValue()), 30)
    assert.equal(Number(await rearDrift.inputValue()), 1)
    await page.getByText('Bike', { exact: true }).click()
    await waitText('#stats', 'Travel F 42  R 54 mm')
    assert.equal(Number(await carry.inputValue()), 1)
    const switchTime = page.getByLabel('To upright · s')
    const gain = page.getByLabel('Center gain ×')
    const support = page.getByLabel('Bank support')
    assert.equal(Number(await support.inputValue()), 0.6)
    await waitText('#stats', 'Bank 0.00 g')
    const front = page.getByLabel('Front tire grip')
    const rear = page.getByLabel('Rear tire grip')
    assert.equal(Number(await front.inputValue()), 1.26)
    assert.equal(Number(await rear.inputValue()), 0.4)
    assert.equal(Number(await page.getByLabel('Countersteer').inputValue()), 0)
    assert.equal(Number(await page.getByLabel('Drift drag ×').inputValue()), 0.2)
    await front.fill('0.92')
    await front.press('Enter')
    assert.equal(Number(await rear.inputValue()), 0.4)
    await rear.fill('0.7')
    await rear.press('Enter')
    await waitText('#saveStatus', 'Saved locally')
    assert.deepEqual(records().at(-1).overrides, { frontGrip: 0.92, rearGrip: 0.7 })
    await page.reload()
    await el('#start').waitFor()
    await el('#toggle').click()
    assert.equal(Number(await front.inputValue()), 0.92)
    assert.equal(Number(await rear.inputValue()), 0.7)
    await page.getByText('Load Carve 04').click()
    await waitText('#stats', 'Carve 04')
    assert.equal(Number(await rear.inputValue()), 0.81)
    await page.getByText('Suspension', { exact: true }).click()
    const springs = page.getByLabel('Active springs')
    const contact = page.getByLabel('Stable contact')
    assert.ok(!await springs.isChecked())
    await page.getByText('Load Carve 09').click()
    await waitText('#stats', 'Carve 09 · Chase 01')
    await waitText('#saveStatus', 'Saved locally')
    assert.ok(!await contact.isChecked())
    assert.deepEqual(records().at(-1).overrides, { groundContact: false, lipPop: 0 })
    await contact.check()
    await waitText('#stats', 'Carve 10 · Chase 01')
    await contact.uncheck()
    await waitText('#stats', 'Carve 09 · Chase 01')
    await page.getByText('Load Carve 10').click()
    await waitText('#stats', 'Carve 10 · Chase 01')
    await waitText('#saveStatus', 'Saved locally')
    assert.ok(await contact.isChecked())
    assert.equal(Number(await lipPop.inputValue()), 0)
    assert.deepEqual(records().at(-1).overrides, { lipPop: 0 })
    await restoreDefaults()
    assert.equal(Number(await lipPop.inputValue()), DEFAULTS.lipPop)
    assert.ok(await contact.isChecked())
    assert.ok(await springs.isChecked())
    const rebound = page.getByLabel('Rebound damping ×')
    assert.equal(Number(await rebound.inputValue()), 0.85)
    await rebound.fill('1.25')
    await rebound.press('Enter')
    await waitText('#saveStatus', 'Saved locally')
    assert.deepEqual(records().at(-1).overrides, { rebound: 1.25 })
    await page.getByText('Suspension', { exact: true }).click()
    await page.getByText('Load Carve 03').click()
    await waitText('#stats', 'Carve 03')
    assert.equal(Number(await support.inputValue()), 1)
    assert.equal(Number(await front.inputValue()), 0.96)
    assert.equal(Number(await rear.inputValue()), 0.96)
    await support.fill('0.5')
    await support.press('Enter')
    await waitText('#stats', 'Custom')
    await page.getByText('Load Carve 02').click()
    await waitText('#stats', 'Carve 02')
    assert.equal(Number(await support.inputValue()), 0)
    assert.equal(Number(await switchTime.inputValue()), 0.1)
    assert.equal(Number(await gain.inputValue()), 1.4)
    await restoreDefaults()
    assert.equal(Number(await support.inputValue()), 0.6)
    assert.equal(Number(await front.inputValue()), 1.26)
    assert.equal(Number(await rear.inputValue()), 0.4)
    await gain.fill('1')
    await gain.press('Enter')
    await waitText('#stats', 'Custom')
    await waitText('#saveStatus', 'Saved locally')
    assert.deepEqual(records().at(-1).overrides, { centerGain: 1 })
    await el('#favorite').click()
    await waitText('#saveStatus', 'Favorite logged locally')
    assert.equal(records().at(-1).event, 'favorite')
    await page.reload()
    await el('#start').waitFor()
    await el('#toggle').click()
    await waitText('#stats', 'Custom')
    assert.equal(Number(await gain.inputValue()), 1)
    await page.getByText('Load Carve 01').click()
    await waitText('#stats', 'Carve 01')
    assert.equal(Number(await switchTime.inputValue()), 0.2)
    assert.equal(Number(await gain.inputValue()), 1)
    const chase = page.getByLabel('Chase 01', { exact: true })
    assert.ok(!await chase.isChecked())
    const distance = page.getByLabel('Distance · m')
    const fov = page.getByLabel('Horiz. FOV · °')
    assert.equal(Number(await distance.inputValue()), 2.6)
    assert.equal(Number(await fov.inputValue()), 110)
    await page.getByText('Reset camera').click()
    assert.equal(Number(await fov.inputValue()), 140)
    assert.equal(Number(await bankCap.inputValue()), 25)
    assert.equal(Number(await distance.inputValue()), 1.9)
    assert.equal(Number(await blur.inputValue()), 1.5)
    assert.equal(Number(await switchTime.inputValue()), 0.2)
    assert.equal(Number(await gain.inputValue()), 1)
    await page.getByText('Load Carve 07').click()
    assert.ok(!await chase.isChecked())
    assert.equal(Number(await fov.inputValue()), 120)
    assert.equal(Number(await blur.inputValue()), 0)
    assert.equal(Number(await carry.inputValue()), 1)
    await page.getByText('Load Chase 01').click()
    await waitText('#stats', 'Carve 07 · Chase 01')
    assert.equal(Number(await distance.inputValue()), 2.3)
    assert.equal(Number(await fov.inputValue()), 136)
    assert.equal(Number(await blur.inputValue()), 0.55)
    assert.equal(Number(await bankCap.inputValue()), 0)
    assert.ok(await chase.isChecked())
    assert.equal(Number(await gain.inputValue()), 1.25)
    assert.equal(Number(await front.inputValue()), 0.81)
    assert.equal(Number(await rear.inputValue()), 0.48)
    // The previous camera has enough clearance to keep pitch fixed on resize.
    const previous = await view()
    await resize(wide)
    const resized = difference(previous, await view())
    assert.ok(resized < 10, `Horizontal framing changed on resize (mean difference ${resized})`)
    await resize(viewport)
    await page.getByText('Load Rhythm 02').click()
    await waitText('#stats', 'Rhythm 02')
    assert.equal(Number(await switchTime.inputValue()), 0)
    await restoreDefaults()
    assert.equal(Number(await distance.inputValue()), 1.9)
    assert.equal(Number(await fov.inputValue()), 140)
    assert.equal(Number(await blur.inputValue()), 1.5)
    assert.equal(Number(await bankCap.inputValue()), 25)
    assert.equal(Number(await page.getByLabel('Height · m').inputValue()), 0.55)
    assert.equal(Number(await page.getByLabel('Look ahead · s').inputValue()), 0.65)
    assert.equal(Number(await gain.inputValue()), 1.15)
    await fov.fill('180')
    await fov.press('Enter')
    await waitText('#stats', 'Custom')
    assert.ok(difference(ready, await view()) > 5, '180° view is indistinguishable from 140°')
    await chase.uncheck()
    assert.equal(Number(await fov.inputValue()), 180)
    assert.equal(Number(await blur.inputValue()), 1.5)
    await chase.check()
    await blur.fill('0')
    await blur.press('Enter')
    assert.equal(Number(await blur.inputValue()), 0)
    await view()
    await restoreDefaults()
    assert.equal(Number(await fov.inputValue()), 140)
    assert.equal(Number(await blur.inputValue()), 1.5)
    assert.ok(await chase.isChecked())
    assert.ok(difference(ready, await view()) < 1, 'Restore defaults did not restore the ready view')
    await distance.fill('1.5')
    await distance.press('Enter')
    assert.equal(await distance.inputValue(), '1.5')
    await waitText('#stats', 'Custom')
    await page.screenshot({ path: 'test-results/close-camera.png' })
    await page.getByText('Load Baseline 01').click()
    await waitText('#stats', 'Baseline 01')
    assert.equal(await distance.inputValue(), '4.5')
    const hop = page.getByLabel('Hop on release')
    const legacyPop = page.getByLabel('Pop · m/s', { exact: true })
    const contacts = page.getByLabel('Wheel contacts')
    assert.ok(await hop.isChecked())
    assert.ok(await lipPop.isHidden())
    assert.ok(await legacyPop.isVisible())
    await page.getByText('Bike', { exact: true }).click()
    const lean = page.getByLabel('Lean rise · s')
    await lean.fill('0.40')
    await lean.press('Enter')
    await waitText('#stats', 'Custom')
    await contacts.check()
    await restoreDefaults()
    assert.equal(Number(await lean.inputValue()), 0.2)
    assert.ok(!await contacts.isChecked())
    assert.ok(!await hop.isChecked())
    assert.ok(await lipPop.isVisible())
    assert.ok(await legacyPop.isHidden())
    assert.equal(Number(await distance.inputValue()), 1.9)
    await page.getByText('Bike', { exact: true }).click()

    // Shift is optional and must not roll out from the gate by itself.
    const rearBrake = el('#Shift.on')
    await page.keyboard.down('ShiftRight')
    await rearBrake.waitFor()
    assert.ok(await el('#start').isVisible())
    await page.keyboard.up('ShiftRight')
    await page.keyboard.down('w')
    await page.waitForFunction(() => Number(document.getElementById('kmh')!.textContent) > 28)
    // A complete tap in one JS task falls between physics ticks. The repeat
    // and unrelated key must stay out of the trace.
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }))
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', repeat: true }))
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' }))
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyX' }))
    })
    await page.keyboard.down('ShiftLeft')
    await rearBrake.waitFor()
    assert.equal(await el('#KeyW.on').count(), 0)
    assert.match(await el('#stats').innerText(), /Grip F 0%\s+R 100%/)
    await page.keyboard.down('KeyS')
    await el('#KeyS.on').waitFor()
    assert.equal(await rearBrake.count(), 0)
    assert.match(await el('#stats').innerText(), /Grip F [1-9]\d*%\s+R 100%/)
    await page.keyboard.up('KeyS')
    await rearBrake.waitFor()
    await page.keyboard.up('ShiftLeft')
    await el('#KeyW.on').waitFor()
    await page.keyboard.down('d')
    await waitText('#stats', 'Lean 55.0°')
    await waitText('#stats', 'Frame 30.0°')
    await page.keyboard.down('ShiftRight')
    await rearBrake.waitFor()
    await restart()
    assert.equal(await rearBrake.count(), 0)
    await page.keyboard.up('ShiftRight')
    await page.keyboard.up('d')
    await page.keyboard.up('w')
    await page.keyboard.down('w')
    await page.keyboard.down('a')
    await page.waitForFunction(() => Number(document.getElementById('kmh')!.textContent) > 6)
    assert.match(await el('#stats').textContent() ?? '', /Steer -.*Lean -/)
    await restart()
    await page.keyboard.up('a')
    await page.keyboard.up('w')
    await page.keyboard.down('Space')
    await page.waitForTimeout(650)
    await page.keyboard.up('Space')
    await page.waitForTimeout(220)
    assert.match(await el('#stats').innerText(), /Ground/)
    assert.equal(await el('#load').isVisible(), false)
    await restart()
    await hop.check()
    await page.keyboard.down('Space')
    await page.waitForTimeout(650)
    await page.keyboard.up('Space')
    await waitText('#stats', 'Air')
    await restart()
    await hop.uncheck()
    await waitText('#stats', stockPreset)
    await waitText('#stats', 'Ground')

    await page.keyboard.down('w')
    await page.waitForFunction(() => document.getElementById('time')!.textContent !== '00:00.00')
    await page.keyboard.down('Space')
    await el('#load').waitFor()
    await page.keyboard.down('ShiftLeft')
    await rearBrake.waitFor()
    await el('#pause').click()
    await waitText('#notice', 'Resume in Tuning')
    assert.equal(await rearBrake.count(), 0)
    await page.keyboard.up('ShiftLeft')
    const pausedView = await view()
    assert.ok(difference(ready, pausedView) > 10, 'Camera did not follow the rider away from the start')
    const frozen = await el('#time').innerText()
    const speed = await el('#kmh').innerText()
    await page.keyboard.up('w')
    await page.keyboard.up('Space')
    await gain.fill('1.5')
    await gain.press('Enter')
    await waitText('#saveStatus', 'Saved locally')
    const change = records().at(-1)
    assert.equal(change.event, 'tune')
    assert.equal(change.settings.centerGain, 1.5)
    assert.ok(change.rideId > 0 && change.seconds > 0)
    await page.evaluate(() => {
      window.dispatchEvent(new Event('blur'))
      window.dispatchEvent(new Event('focus'))
    })
    await page.keyboard.press('r')
    await page.waitForTimeout(250)
    const drift = difference(pausedView, await view())
    assert.ok(drift < 1, `Paused view moved on blur or R (mean difference ${drift})`)
    assert.equal(await el('#time').innerText(), frozen)
    assert.equal(await el('#kmh').innerText(), speed)
    assert.ok(await el('#load').isVisible())
    assert.equal(await el('#pause').innerText(), 'Resume')
    await page.screenshot({ path: 'test-results/paused.png' })
    await restoreDefaults()
    await waitText('#saveStatus', 'Saved locally')
    assert.deepEqual(records().at(-1).overrides, {})
    await el('#pause').click()
    await el('#notice').waitFor({ state: 'hidden' })
    await el('#load').waitFor({ state: 'hidden' })
    await page.waitForFunction(time => document.getElementById('time')!.textContent !== time, frozen)
    await page.keyboard.down('w')
    await page.keyboard.down('Space')
    await el('#load').waitFor()
    await page.keyboard.down('ShiftRight')
    await rearBrake.waitFor()
    // Playwright normally emulates focus on every tab simultaneously.
    const session = await context.newCDPSession(page)
    await session.send('Emulation.setFocusEmulationEnabled', { enabled: false })
    const tab = await page.context().newPage()
    await tab.bringToFront()
    // Some headless Chrome versions keep multiple tabs focused.
    const simulateFocus = await page.evaluate(() => document.hasFocus() && !document.hidden)
    if (simulateFocus) {
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      console.log('Focus retained, exercised blur/focus events explicitly')
    } else {
      console.log('Tab switch generated a native focus/visibility change')
    }
    const paused = await el('#time').textContent()
    await page.waitForTimeout(250)
    assert.equal(await el('#time').textContent(), paused)
    await page.bringToFront()
    await tab.close()
    await session.detach()
    if (simulateFocus) await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await el('#notice').waitFor({ state: 'hidden', timeout: 3000 })
    await el('#load').waitFor({ state: 'hidden' })
    assert.equal(await el('kbd.on').count(), 0)
    await page.keyboard.up('ShiftRight')
    await page.keyboard.up('Space')
    await page.keyboard.up('w')
    await page.waitForTimeout(100)
    assert.match(await el('#stats').innerText(), /Ground/)
    await page.keyboard.down('s')
    await page.waitForFunction(() => Number(document.getElementById('kmh')!.textContent) < 3)
    await page.keyboard.up('s')
    await restart()
    await el('#toggle').click()

    // Real animation frames. Schedule steering from the visible race clock.
    // The deterministic tick replay lives in the simulation tests.
    await page.keyboard.down('w')
    const line = process.env.LINE === 'high' || process.env.LINE === 'low' ? process.env.LINE : 'center'
    const snapshots = process.env.SNAPSHOTS ? (async () => {
      for (const s of [26, 49, 59, 70, 90, 110, 131, 143, 169, 178, 205, 212, 238, 284, 311, 326, 349, 354, 361, 407, 450]) {
        await page.waitForFunction(m => Number(document.getElementById('meters')!.textContent) >= m, s)
        await page.screenshot({ path: 'test-results/' + line + '-' + s + '.png' })
      }
    })() : undefined
    const followLine = (pop = false) => page.evaluate(async ({ transitions, rollout, pop, lip }) => {
      const times: number[] = []
      const start = performance.now()
      let last = start
      let held = ''
      let resets = 0
      let wasReset = false
      let loaded = false, released = false, queued = false, clearedDeck = false
      while (document.getElementById('result')!.hidden) {
        await new Promise(requestAnimationFrame)
        const now = performance.now()
        if (now - start > 65_000) throw new Error('Ride did not finish')
        times.push(now - last)
        last = now
        const value = document.getElementById('time')!.textContent!
        const tick = Math.round((Number(value.slice(3)) + rollout + 0.005) * 60)
        const key = transitions.find(([a,b]) => tick >= a - 1 && tick < b - 1)?.[2] ?? ''
        if (held !== key) {
          if (held) window.dispatchEvent(new KeyboardEvent('keyup', { code: held }))
          if (key) window.dispatchEvent(new KeyboardEvent('keydown', { code: key }))
          held = key
        }
        if (pop) {
          const s = Number(document.getElementById('meters')!.textContent)
          const cue = document.querySelector('#load:not([hidden]) span')?.textContent
          if (!loaded && s >= lip - 8) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
            loaded = true
          }
          if (!released && cue === 'Release to pop' && s >= lip - 3) {
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
            released = true
          }
          if (released && cue === 'Pop set') queued = true
          // On the center ride the unassisted bike lands at 219 m.
          if (s >= lip + 11 && document.getElementById('stats')!.textContent!.includes('Air')) clearedDeck = true
          if (s >= lip + 17) break
        }
        const reset = !document.getElementById('notice')!.hidden
        if (reset && !wasReset) resets++
        wasReset = reset
      }
      // Count the frames in each complete second ending just before a
      // presentation. This catches local dips that the average can hide.
      let slowestSecond = Infinity, windowMs = 0, first = 0
      for (let i = 0; i < times.length; i++) {
        windowMs += times[i]
        if (windowMs < 1000) continue
        while (windowMs - times[first] >= 1000) windowMs -= times[first++]
        slowestSecond = Math.min(slowestSecond, i - first)
      }
      times.sort((a,b) => a-b)
      return { fps: times.length * 1000 / (last - start), slowestSecond, maxMs: times.at(-1),
        p95ms: times[Math.floor(times.length * 0.95)], resets,
        p99ms: times[Math.floor(times.length * .99)], over25ms: times.filter(t => t > 25).length,
        frames: times.length, result: pop ? undefined : document.getElementById('result')!.innerText,
        ...(pop && { queued, clearedDeck }) }
    }, { transitions: transitions(line), rollout, pop, lip: table.lip })
    const result = await followLine()
    await snapshots
    console.log(result)
    if (result.resets) {
      const trace = await inputTrace(records().at(-1).rideId, 'finish')
      const mismatch = trace.find(row => row.event === 'sample' && row.input.steer !== ride(row.tick, line).steer)
      console.log('First steering mismatch', mismatch, 'First recovery', trace.find(row => row.event === 'recovery'))
    }
    assert.equal(result.resets, 0)
    await page.keyboard.up('w')
    const finish = await el('#time').textContent()
    assert.equal(finish, await el('#finalTime').textContent())
    assert.equal(await el('#meters').textContent(), String(LENGTH))
    // The clock keeps advancing on the results screen. Read lost time
    // before encoding the finish screenshot, which can stall a Retina frame.
    await el('#toggle').click()
    await waitText('#stats', 'Peak slip')
    await waitText('#stats', 'Berms ' + TURN_IN + '–' + BANK_EXIT + ' m · ')
    const stats = await el('#stats').innerText()
    console.log(stats)
    assert.ok(stats.toLowerCase().includes(line))
    await el('#toggle').click()
    await page.screenshot({ path: 'test-results/finish.png' })
    await page.waitForTimeout(500)
    assert.equal(await el('#time').textContent(), finish)
    const events = records()
    const resultLog = events.at(-1)
    assert.equal(resultLog.event, 'finish')
    assert.equal(resultLog.preset, stockPreset)
    assert.deepEqual(resultLog.settings, DEFAULTS)
    assert.equal(resultLog.track, REVISION)
    assert.equal(resultLog.meters, LENGTH)
    assert.equal(resultLog.resets, 0)
    const average = Number((await el('#finalSpeed').textContent())?.match(/Avg ([\d.]+)/)?.[1])
    assert.ok(Math.abs(average - LENGTH * 3.6 / resultLog.seconds) < 0.07)
    assert.ok(events.some(e => e.event === 'restart' && e.rideId === change.rideId))
    assert.ok(events.some(e => e.event === 'start' && e.rideId === resultLog.rideId))
    assert.equal(events.filter(e => e.event === 'finish').length, 1)
    await checkInputs(events.find(e => e.event === 'start').rideId, change.rideId, resultLog.rideId)
    await el('#toggle').click()
    await restart()
    assert.doesNotMatch(await el('#stats').innerText(), /Peak slip/)
    assert.equal(await el('#result').isVisible(), false)
    if (line === 'center') {
      await page.keyboard.down('w')
      const pop = await followLine(true)
      console.log('Tabletop pop', pop)
      await page.keyboard.up('w')
      assert.equal(pop.resets, 0)
      assert.ok(pop.queued && pop.clearedDeck, 'Space release should pop the tabletop')
      await waitText('#stats', 'Ground')
      await restart()
    }
    assert.deepEqual(errors, [])
    console.log('Browser checks passed')
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
  rmSync(log, { recursive: true, force: true })
}
