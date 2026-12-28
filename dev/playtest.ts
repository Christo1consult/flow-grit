import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import type { InputRow } from '../src/debug/input-trace.ts'
import { overrides, presetName, validSettings } from '../src/debug/preset.ts'
import { neutral, rideKeys } from '../src/input/keyboard.ts'

// Keep the ride summaries separate from the more frequent input changes.
function entry(body: string) {
  const { event, rideId, track, settings, meters, seconds, resets, kmh } = JSON.parse(body)
  if (!['tune', 'favorite', 'start', 'restart', 'finish'].includes(event) ||
      typeof track !== 'string' || !/^Flow trail \d+$/.test(track) ||
      !validSettings(settings) || ![rideId, meters, seconds, resets, kmh].every(Number.isFinite)) {
    throw new Error('Invalid playtest')
  }
  return { at: new Date().toISOString(), event, rideId, track, preset: presetName(settings),
    overrides: overrides(settings), meters, seconds, resets, kmh, settings }
}

const buttons = Object.keys(neutral).filter(key => key !== 'steer')
const markers = ['blur', 'pause', 'pagehide', 'recovery', 'finish', 'restart']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function validRow(row: unknown) {
  if (!isRecord(row)) return false
  const { rideId, seq, tick, ms, meters, seconds, kmh, steerDeg, leanDeg, slipDeg, resets, event, ...extra } = row
  if (!isCount(rideId) || rideId === 0 || ![seq, tick, resets].every(isCount) ||
      ![ms, seconds, kmh].every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0) ||
      ![meters, steerDeg, leanDeg, slipDeg].every(Number.isFinite)) return false

  // Only game controls are accepted. Reject the entire batch on any extra field.
  const fields = Object.keys(extra)
  if (event === 'down' || event === 'up') {
    return fields.length === 1 && fields[0] === 'code' && rideKeys.some(code => code === extra.code)
  }
  if (event === 'sample') {
    const { input } = extra
    return fields.length === 1 && fields[0] === 'input' && isRecord(input) &&
      Object.keys(input).length === buttons.length + 1 &&
      typeof input.steer === 'number' && input.steer >= -1 && input.steer <= 1 &&
      buttons.every(key => typeof input[key] === 'boolean')
  }
  return fields.length === 0 && typeof event === 'string' && markers.includes(event)
}

export function validInputBatch(rows: unknown): rows is InputRow[] {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 32) return false
  for (const row of rows) if (!validRow(row)) return false
  return true
}

export function playtestLog(directory = '.playtest'): Plugin {
  return {
    name: 'flow-grit-local-playtest',
    apply: 'serve',
    config() {
      // Vite compiles its file matcher before configResolved. Specifying
      // deny replaces the defaults, so retain Vite 8's built-in protections.
      return { server: { fs: { deny: [
        '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**',
        '**/.playtest/**',
      ] } } }
    },
    configureServer(server) {
      server.middlewares.use('/__playtest', async (req, res) => {
        const end = (code: number) => { res.statusCode = code; res.end() }
        const host = req.headers.host ?? ''
        if (req.method !== 'POST') return end(405)
        if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host) || req.headers.origin !== 'http://' + host) return end(403)
        if (req.headers['content-type'] !== 'application/json') return end(415)
        const inputs = req.url === '/inputs'
        if (!inputs && req.url !== '/') return end(404)
        const limit = inputs ? 16 * 1024 : 4096
        let lines: string
        try {
          let bytes = 0
          const chunks: Buffer[] = []
          for await (const chunk of req) {
            bytes += chunk.length
            if (bytes > limit) return end(413)
            chunks.push(chunk)
          }
          const body = Buffer.concat(chunks).toString('utf8')
          if (inputs) {
            const rows: unknown = JSON.parse(body)
            if (!validInputBatch(rows)) return end(400)
            lines = rows.map(row => JSON.stringify(row)).join('\n')
          } else {
            lines = JSON.stringify(entry(body))
          }
        } catch { return end(400) }
        try {
          mkdirSync(directory, { recursive: true })
          appendFileSync(join(directory, inputs ? 'inputs.jsonl' : 'feedback.jsonl'), lines + '\n')
          end(204)
        } catch { end(500) }
      })
    },
  }
}
