// Drive the real page one frame per physics tick, stopping for screenshots.
// This deliberately suspends wall time. Use tests/browser.ts for performance.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { DEFAULTS, presetName } from '../src/debug/preset'
import { DT } from '../src/sim/clock'
import { LENGTH, REVISION } from '../src/tracks/track'
import { transitions } from '../tests/ride'
import { playtestLog } from './playtest'

declare global {
  interface Window {
    advanceRide: (meters: number) => number
  }
}

const line = process.env.LINE ?? 'center'
if (line !== 'center' && line !== 'high' && line !== 'low') throw new Error('Use LINE=center, high or low')
const markers = process.argv.slice(2).map(Number)
if (!markers.length || markers.some((m, i) => !Number.isInteger(m) || m <= (markers[i - 1] ?? 0) || m > LENGTH)) {
  throw new Error('Pass increasing whole metres from 1 to ' + LENGTH)
}

const log = mkdtempSync(join(tmpdir(), 'flow-grit-camera-'))
const server = await createServer({
  configFile: false, plugins: [playtestLog(log)], logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
try {
  await server.listen()
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' })
  try {
    const viewport = { width: 1440, height: 900 }
    const page = await browser.newPage({ viewport })
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    await page.addInitScript(({ keys, dt }) => {
      const pending = new Map<number, FrameRequestCallback>()
      let id = 0
      window.requestAnimationFrame = fn => { pending.set(++id, fn); return id }
      window.cancelAnimationFrame = key => { pending.delete(key) }
      let tick = -1
      window.advanceRide = meters => {
        while (Number(document.getElementById('meters')!.textContent) < meters) {
          if (++tick * dt > 65 || !pending.size) throw new Error('Ride stalled before ' + meters + ' m')
          if (tick === 1) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))
          for (const [down, up, code] of keys) {
            if (tick === down || tick === up) {
              window.dispatchEvent(new KeyboardEvent(tick === down ? 'keydown' : 'keyup', { code }))
            }
          }
          const frame = Array.from(pending.values())
          pending.clear()
          for (const draw of frame) draw(1000 + tick * dt * 1000)
          const notice = document.getElementById('notice')!
          if (!notice.hidden) throw new Error('Interrupted at tick ' + tick + ' · ' + notice.textContent)
        }
        return tick
      }
    }, { keys: transitions(line), dt: DT })
    await page.goto(server.resolvedUrls!.local[0])
    await page.waitForSelector('#sliders input', { state: 'attached', timeout: 15000 })
    mkdirSync('test-results', { recursive: true })
    const out = mkdtempSync('test-results/sightlines-' + line + '-')
    console.log(REVISION, presetName(DEFAULTS), line, browser.version(), viewport, out)
    for (const m of markers) {
      const tick = await page.evaluate(target => window.advanceRide(target), m)
      const path = join(out, String(m).padStart(3, '0') + 'm.png')
      await page.screenshot({ path })
      console.log(path, 'tick', tick)
    }
    if (errors.length) throw new Error(errors.join('\n'))
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
  rmSync(log, { recursive: true, force: true })
}
