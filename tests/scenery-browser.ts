// Serve a production build so a broken URL in the packaged assets is visible.
// No developer logging endpoint is involved in this test.
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { chromium, type Page } from 'playwright-core'
import { preview } from 'vite'

const mapCount = readdirSync('dist/assets').filter(name => name.endsWith('.webp')).length
assert.ok(mapCount > 0, 'Build the game with the local scenery maps before testing')

async function restore(page: Page) {
  await page.evaluate(async () => {
    const canvas = document.querySelector<HTMLCanvasElement>('#ride')!
    const ext = canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('WebGL did not recover')), 8000)
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault()
        setTimeout(() => ext.restoreContext(), 100)
      }, { once: true })
      canvas.addEventListener('webglcontextrestored', () => {
        clearTimeout(timer)
        resolve()
      }, { once: true })
      ext.loseContext()
    })
  })
}

async function checkFrame(page: Page) {
  const range = await page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')!
    context.drawImage(document.querySelector<HTMLCanvasElement>('#ride')!, 0, 0, 96, 60)
    const green = context.getImageData(0, 0, 96, 60).data.filter((_, i) => i % 4 === 1)
    return Math.max(...green) - Math.min(...green)
  })
  assert.ok(range > 40, 'Expected a visible ride behind the HUD')
}

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
try {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' })
  try {
    for (const scenario of ['restore', 'single', 'missing', 'corrupt']) {
      const page = await browser.newPage({ viewport: { width: 1320, height: 825 } })
      if (scenario === 'restore') await page.addInitScript(() => {
        // Watch for the motion pass outside the real-time benchmark.
        // A camera cut or a paused first frame can skip it.
        const gl = WebGL2RenderingContext.prototype
        const viewport = gl.viewport
        gl.viewport = function (x, y, w, h) {
          viewport.call(this, x, y, w, h)
          if (w === Math.ceil(this.drawingBufferWidth / 4) && h === Math.ceil(this.drawingBufferHeight / 4)) {
            document.documentElement.dataset.motionTiles = w + 'x' + h
          }
        }
      })
      if (scenario === 'single') await page.addInitScript(() => {
        const gl = WebGL2RenderingContext.prototype
        const query = gl.getInternalformatParameter
        gl.getInternalformatParameter = function (target, format, name) {
          if (name === this.SAMPLES && format === this.DEPTH_COMPONENT24) return new Int32Array()
          return query.call(this, target, format, name)
        }
        const source = gl.shaderSource
        gl.shaderSource = function (shader, code) {
          if (code.includes('#define ALPHA_TO_COVERAGE')) throw Error('Coverage on a single-sample target')
          source.call(this, shader, code)
        }
      })
      const warnings: string[] = [], errors: string[] = []
      page.on('pageerror', e => errors.push(e.message))
      page.on('console', message => {
        if (message.type() === 'warning' && message.text().includes('Could not load')) warnings.push(message.text())
        if (message.type() === 'error' && !(scenario === 'missing' && message.text().startsWith('Failed to load resource'))) {
          errors.push(message.text())
        }
      })
      const maps = new Set<string>()
      await page.route('**/*.webp', route => {
        const url = route.request().url()
        maps.add(url)
        if (scenario === 'missing' && /\/(domes|gravelly_sand_diff|metasequoia_bark_nor_gl)-/.test(url)) return route.abort()
        if (scenario === 'corrupt') return route.fulfill({ contentType: 'image/webp', body: 'invalid' })
        return route.continue()
      })
      await page.goto(server.resolvedUrls!.local[0])
      await page.waitForSelector('#sliders input', { state: 'attached', timeout: 15000 })
      await checkFrame(page)
      if (scenario === 'restore') {
        await restore(page)
        await checkFrame(page)
      }
      await page.keyboard.down('w')
      await page.waitForFunction(() => Number(document.getElementById('meters')!.textContent) > 4)
      await checkFrame(page)
      if (scenario === 'restore') {
        await page.waitForSelector('[data-motion-tiles="330x207"]', { state: 'attached', timeout: 5000 })
        await page.setViewportSize({ width: 1153, height: 777 })
        await page.waitForSelector('[data-motion-tiles="289x195"]', { state: 'attached', timeout: 5000 })
        await checkFrame(page)
        assert.deepEqual(await page.evaluate(() => {
          const gl = document.querySelector<HTMLCanvasElement>('#ride')!.getContext('webgl2')!
          return [gl.drawingBufferWidth, gl.drawingBufferHeight, gl.getError()]
        }), [1153, 777, 0])
      }
      assert.equal(maps.size, mapCount)
      assert.equal(warnings.length, scenario === 'missing' ? 3 : scenario === 'corrupt' ? mapCount : 0)
      assert.deepEqual(errors, [])
      await page.close()
      console.log(browser.version(), scenario, maps.size, 'local maps,', warnings.length, 'fallbacks')
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
