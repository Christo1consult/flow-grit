import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, type Browser, type Page } from 'playwright-core'
import { createServer } from 'vite'
import { playtestLog } from '../dev/playtest'
import { transitions } from './ride'

const errors: string[] = []
function observe(page: Page) {
  page.setDefaultTimeout(5000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
}
const still = (page: Page, name: string) => page.screenshot({ path: `test-results/control-${name}.png` })
async function desktop(browser: Browser, url: string) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  observe(page)
  const wait = (selector: string) => page.locator(selector).waitFor({ state: 'visible' })
  const key = async (id: string, on = true) => {
    await page.waitForFunction(([id, on]) => document.getElementById(String(id))!.classList.contains('on') === on, [id, on])
  }
  const mouse = page.mouse, keyboard = page.keyboard
  await page.goto(url)
  await wait('#start')
  await page.click('#toggle')
  await page.click('#control-tab')
  await wait('[data-mode=hybrid][aria-pressed=true]')
  await still(page, 'desktop')
  for (const mode of ['position','gesture','hybrid']) {
    await page.click(`[data-mode=${mode}]`)
    const pad = (await page.locator('#control-pad').boundingBox())!
    await mouse.move(pad.x + 100, pad.y + 100)
    await mouse.move(pad.x + 160, pad.y + 60)
    await wait('#signal-pedal.lit')
    await mouse.down()
    await wait('#signal-load.lit')
    if (mode === 'hybrid') await still(page, 'practice')
    await mouse.up()
    await mouse.wheel(-70, 0)
    await wait('#signal-rearBrake.lit')
    await wait('#start')
  }
  await page.click('#advanced summary')
  await page.locator('#ctrl-gain').focus()
  await keyboard.press('ArrowRight')
  await page.click('[data-device=mouse]')
  assert.equal(await page.inputValue('#ctrl-gain'), '0.75')
  await page.click('[data-device=trackpad]')
  await page.reload()
  await wait('#start')
  await page.click('#control-open')
  await page.click('#advanced summary')
  assert.equal(await page.inputValue('#ctrl-gain'), '1.05')
  await page.click('#reset-controls')
  assert.equal(await page.inputValue('#ctrl-gain'), '1')
  await keyboard.press('Escape')
  console.log('Three practice modes, controls persistence and device reset passed')

  await mouse.move(680, 480)
  await mouse.down()
  await key('Space')
  const locked = await page.evaluate(() => document.pointerLockElement?.id === 'ride')
  console.log('Browser locked the pointer', locked)
  await keyboard.down('Space')
  await mouse.up()
  await key('Space')
  await keyboard.up('Space')
  await key('Space', false)
  await mouse.move(740, 425)
  await key('KeyW')
  await key('KeyD')
  await keyboard.down('a')
  await key('KeyA')
  await keyboard.down('d')
  await key('KeyA', false)
  await key('KeyD', false)
  await keyboard.up('a')
  await keyboard.up('d')
  await mouse.wheel(-80, 3)
  await key('Shift')
  await key('KeyD')
  await key('Shift', false)
  await key('KeyW')
  await still(page, 'riding')
  await mouse.move(740, 495)
  await key('KeyW', false)
  await keyboard.press('Escape')
  await page.locator('#axis').waitFor({ state: 'hidden' })
  await keyboard.press('r')
  await wait('#start')
  // Exercise unlocked browsers, including Escape during a held click.
  await page.evaluate(() => Object.defineProperty(document.querySelector('#ride'), 'requestPointerLock', { value: undefined }))
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#toggle')
  await page.click('#pause')
  await page.click('#control-tab')
  await page.click('[data-mode=position]')
  await still(page, 'laptop')
  await page.locator('#control-pad').hover()
  await mouse.down()
  await wait('#signal-load.lit')
  await mouse.up()
  await page.click('#setup-tab')
  await page.click('#pause')
  await wait('#start')
  await mouse.move(550, 420)
  await mouse.down()
  await key('Space')
  await mouse.move(460, 360)
  await key('KeyA')
  await key('KeyW')
  await keyboard.press('Escape')
  await mouse.up()
  await key('Space', false)
  await key('KeyW', false)
  await key('KeyA', false)
  await page.locator('#load').waitFor({ state: 'hidden' })
  await keyboard.press('r')
  await wait('#start')
  await page.click('#control-open')
  await page.click('[data-device=mouse]')
  await page.click('[data-mode=gesture]')
  await mouse.move(550, 420)
  await mouse.click(550, 420)
  await mouse.move(550, 470)
  await key('KeyS')
  await mouse.move(550, 415)
  await key('Space')
  await key('Space', false)
  await mouse.down({ button: 'right' })
  await key('KeyS')
  await mouse.up({ button: 'right' })
  await key('KeyS', false)
  await keyboard.press('r')
  await wait('#start')
  await page.click('#control-open')
  await page.click('[data-mode=keyboard]')
  await page.click('#control-open')
  await mouse.click(723, 455)
  await mouse.move(662, 472)
  await mouse.wheel(100, 0)
  await page.waitForTimeout(180)
  await wait('#start')
  await keyboard.down('w')
  await key('KeyW')
  await keyboard.up('w')
  await keyboard.press('r')
  await wait('#start')
  await page.close()
  console.log('Trackpad, click, shared load, A+D, rear brake, restart and keys-only passed')
}

// Emulate a standard pad at the browser boundary. All ride input still goes
// through the real poll, edge detection, fixed steps, telemetry and HUD.
async function gamepad(browser: Browser, url: string) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  observe(page)
  const wait = (selector: string) => page.locator(selector).waitFor({ state: 'visible' })
  type State = { x?: number, y?: number, push?: number, buttons?: Record<number, number>, ride?: boolean }
  const set = (state: State | null) => page.evaluate(({ state, turns }) => {
    let tick = 0
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value() {
      if (!state) return []
      const { x = 0, y = 0, push = 0, buttons = {} } = state
      const axes = [x, y, 0, -push]
      if (state.ride) {
        tick++
        buttons[0] = Number(tick === 1)
        const turn = turns.find(([first, end]) => first <= tick && tick < end)
        axes[0] = turn ? (turn[2] === 'KeyD' ? 1 : -1) : 0
      }
      return [null, { connected: true, index: 1, mapping: 'standard', axes,
        buttons: Array.from({ length: 17 }, (_, i) => {
          const value = buttons[i] ?? 0
          return { value, pressed: value >= 0.5, touched: value > 0 }
        }) }]
    } })
  }, { state, turns: transitions('center') })

  await page.goto(url)
  await wait('#start')
  await set({ x: 1, push: 1, buttons: { 10: 1 } })
  await wait('#start-pad')
  assert.equal(await page.locator('#kmh').innerText(), '0')
  await still(page, 'gamepad-ready')
  await set({ push: 1, buttons: { 0: 1 } })
  await wait('#pad-pedal.on')
  assert.equal(await page.locator('#pad-effort').innerText(), 'Sprint')
  await set({ x: 0.4, y: -0.7, push: 1, buttons: { 6: 0.28, 7: 0.76, 10: 1 } })
  await wait('#pad-pump.on')
  await wait('#load')
  assert.equal(await page.locator('#pad-pedal.on').count(), 0)
  assert.equal(await page.locator('#pad-steer.on, #pad-weight.on').count(), 2)
  assert.deepEqual(await page.locator('#pad-front.on, #pad-rear.on').evaluateAll(keys =>
    keys.map(k => getComputedStyle(k).getPropertyValue('--pressure'))), ['25%', '75%'])
  await still(page, 'gamepad-braking')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await wait('#notice')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await wait('#notice:text("Center sticks")')
  assert.equal(await page.locator('#gamepad .on').count(), 0)
  await set({})
  await page.locator('#notice').waitFor({ state: 'hidden' })
  await set({ buttons: { 10: 1 } })
  await wait('#load')
  await set(null)
  await wait('#keys')
  assert.equal(await page.locator('#load').isVisible(), false)
  await set({ buttons: { 3: 1 } })
  await wait('#start-pad')
  assert.equal(await page.locator('#time').innerText(), '00:00.00')
  // Match W at normal effort, holding the stick forward from the A press.
  await set({ ride: true, push: 0.85 })
  await page.locator('#result').waitFor({ state: 'visible', timeout: 60000 })
  assert.equal(await page.locator('#result kbd').innerText(), 'Y')
  assert.equal(await page.locator('#inputStatus').textContent(), 'Ride controls logged locally')
  assert.equal(await page.locator('#meters').innerText(), '480')
  console.log('Simulated gamepad center finish', await page.locator('#finalTime').innerText())
  await set({ buttons: { 3: 1 } })
  await wait('#start-pad')
  assert.equal(await page.locator('#kmh').innerText(), '0')
  await page.close()
}

const log = mkdtempSync(join(tmpdir(), 'flow-grit-controls-'))
const server = await createServer({
  configFile: false, plugins: [playtestLog(log)], logLevel: 'error',
  server: { host: '127.0.0.1', port: 5191, hmr: false, watch: null },
})
try {
  await server.listen()
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: !process.env.HEADED })
  try {
    console.log(browser.version())
    const url = server.resolvedUrls!.local[0]
    await desktop(browser, url)
    await gamepad(browser, url)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
  rmSync(log, { recursive: true, force: true })
}
