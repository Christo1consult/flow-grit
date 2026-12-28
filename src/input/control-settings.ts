export const modes = ['keyboard', 'position', 'gesture', 'hybrid'] as const
export type ControlMode = typeof modes[number]
export type Device = 'mouse' | 'trackpad'
export const ranges = {
  gain: [0.3, 2.5, 0.05],
  smoothing: [0, 0.2, 0.005],
  deadZone: [0, 0.3, 0.01],
  recenter: [1, 12, 0.5],
  gestureMs: [90, 400, 10],
} as const
export type ControlProfile = Record<keyof typeof ranges, number> & { invertY: boolean }
export interface Controls {
  mode: ControlMode
  device: Device
  mouse: ControlProfile
  trackpad: ControlProfile
  natural: boolean
}

export function defaults(): Controls {
  return {
    mode: 'hybrid', device: 'trackpad', natural: true,
    trackpad: { gain: 1, smoothing: 0.05, deadZone: 0.05, recenter: 4, gestureMs: 220, invertY: false },
    mouse: { gain: 0.75, smoothing: 0.035, deadZone: 0.03, recenter: 5, gestureMs: 180, invertY: false },
  }
}

// Keep input preferences separate from bike tuning and ride history.
const storageKey = 'flow-grit.controls.v1'
export function restoreControls() {
  const value = defaults()
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (modes.includes(saved?.mode)) value.mode = saved.mode
    if (saved?.device === 'mouse') value.device = 'mouse'
    if (typeof saved?.natural === 'boolean') value.natural = saved.natural
    for (const device of ['mouse', 'trackpad'] as const) {
      const profile = saved?.[device]
      if (typeof profile?.invertY === 'boolean') value[device].invertY = profile.invertY
      for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
        const n = profile?.[key]
        const [min, max] = ranges[key]
        if (Number.isFinite(n) && n >= min && n <= max) value[device][key] = n
      }
    }
  } catch { /* Keep playing with session defaults when storage is unavailable. */ }
  return value
}

export function saveControls(value: Controls) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
