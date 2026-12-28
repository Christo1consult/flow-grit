// Experimental settings. All presets ride the same revision for direct comparisons.
export const BASELINE = Object.freeze({
  leanRise: 0.35, leanReturn: 0.25, maxLean: 42, visualLean: 38,
  edgeChange: 0, centerGain: 1, tireResponse: 0, bankLoad: 0,
  wheelSteering: false, fastBank: 0, bermCarry: 0, pedalBoost: 0,
  suspension: false, groundContact: false, springRate: 1, rebound: 1, countersteer: 0, driftDrag: 1, rearDrift: 0,
  drag: 0.0095, tuckDrag: 0.65, frontGrip: 0.96, rearGrip: 0.96, brake: 6.5,
  hopOnRelease: true, pop: 3.6, pump: 1.3, lipPop: 0,
  distance: 4.5, height: 1.5, lookAhead: 0.5, bankCap: 0, horizontalFov: 94,
  chase: false, motionBlur: 0, blurArea: 65, flatDelay: 0,
  contacts: false,
})
export const RHYTHM = Object.freeze({
  ...BASELINE, distance: 2.6, height: 0.85, horizontalFov: 110,
  hopOnRelease: false, drag: 0.007,
})
export const CARVE_01 = Object.freeze({
  ...RHYTHM, edgeChange: 0.20, tireResponse: 0.065,
})
export const CARVE_02 = Object.freeze({
  ...CARVE_01, edgeChange: 0.10, centerGain: 1.4, distance: 2, horizontalFov: 120,
})
export const CARVE_03 = Object.freeze({
  ...CARVE_02, bankLoad: 1,
})
export const CARVE_04 = Object.freeze({
  ...CARVE_03, leanRise: 0.2, leanReturn: 0.2, maxLean: 54, centerGain: 1.25,
  tireResponse: 0.165, bankLoad: 0.6, tuckDrag: 0.46, frontGrip: 0.81, rearGrip: 0.81,
  pump: 2, distance: 2.3, height: 0.8, lookAhead: 0.45,
  wheelSteering: true, fastBank: 1, pedalBoost: 4,
})
export const CARVE_05 = Object.freeze({
  ...CARVE_04, rearGrip: 0.48, suspension: true, countersteer: 0.3, driftDrag: 0.36,
})
export const CARVE_06 = Object.freeze({
  ...CARVE_05, maxLean: 55, visualLean: 35,
})
export const CARVE_07 = Object.freeze({
  ...CARVE_06, bermCarry: 1,
})
export const CHASE_01 = Object.freeze({
  ...CARVE_07,
  chase: true, horizontalFov: 136, motionBlur: 0.55,
})
export const CAMERA_DEFAULTS = Object.freeze({
  chase: true, horizontalFov: 140, motionBlur: 1.5, blurArea: 61, flatDelay: 0.4,
  distance: 1.9, height: 0.55, lookAhead: 0.65, bankCap: 25,
})
export const CARVE_08 = Object.freeze({
  ...CHASE_01, ...CAMERA_DEFAULTS,
  leanReturn: 0.25, visualLean: 30, centerGain: 1.15, tireResponse: 0.125,
  fastBank: 1.5, pedalBoost: 5, rebound: 0.85, countersteer: 0,
  driftDrag: 0.2, frontGrip: 1.26, rearGrip: 0.4, pump: 2.5,
})
export const CARVE_09 = Object.freeze({ ...CARVE_08, rearDrift: 1 })
export const CARVE_10 = Object.freeze({ ...CARVE_09, groundContact: true })
export const DEFAULTS = Object.freeze({ ...CARVE_10, lipPop: 0.8 })
export type Settings = { -readonly [K in keyof typeof BASELINE]: typeof BASELINE[K] extends boolean ? boolean : number }

// The sliders and saved setups share one set of limits.
export const limits = {
  edgeChange: [0, 0.5, 0.01], centerGain: [1, 2, 0.05], tireResponse: [0, 0.18, 0.005],
  bankLoad: [0, 1, 0.05], fastBank: [0, 1.5, 0.05], bermCarry: [0, 1.25, 0.05], pedalBoost: [0, 6, 0.1],
  springRate: [0.6, 1.6, 0.05], rebound: [0.5, 1.6, 0.05], countersteer: [0, 0.7, 0.05],
  driftDrag: [0.2, 1, 0.02], rearDrift: [0, 1.5, 0.05],
  frontGrip: [0.35, 1.5, 0.01], rearGrip: [0.35, 1.5, 0.01],
  distance: [1.5, 7, 0.1], height: [0.5, 2.5, 0.05],
  horizontalFov: [75, 180, 1], motionBlur: [0, 2, 0.05], blurArea: [0, 100, 1],
  lookAhead: [0.2, 1, 0.05], bankCap: [0, 30, 1], flatDelay: [0, 0.4, 0.01],
  leanRise: [0.15, 0.75, 0.01], leanReturn: [0.1, 0.7, 0.01], maxLean: [20, 55, 1], visualLean: [25, 55, 1],
  drag: [0.004, 0.02, 0.0005], tuckDrag: [0.4, 1, 0.01], brake: [3, 10, 0.1],
  pump: [0, 2.5, 0.1], lipPop: [0, 2.5, 0.1], pop: [1, 6, 0.1],
} as const

export function validSettings(value: unknown): value is Settings {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== Object.keys(DEFAULTS).length) return false
  const settings = value as Settings
  return typeof settings.chase === 'boolean' && typeof settings.contacts === 'boolean' && typeof settings.hopOnRelease === 'boolean' &&
    typeof settings.wheelSteering === 'boolean' && typeof settings.suspension === 'boolean' && typeof settings.groundContact === 'boolean' &&
    (Object.keys(limits) as (keyof typeof limits)[]).every(key => {
      const [min, max] = limits[key]
      return Number.isFinite(settings[key]) && settings[key] >= min && settings[key] <= max
    })
}

export function fromOverrides(saved: unknown): Settings {
  if (!saved || typeof saved !== 'object') return { ...DEFAULTS }
  // A saved single grip value used to apply to both wheels.
  const { grip, ...values } = saved as Record<string, unknown>
  const tires = grip === undefined ? {} : { frontGrip: grip, rearGrip: grip }
  const settings = { ...DEFAULTS, ...tires, ...values }
  return validSettings(settings) ? settings : { ...DEFAULTS }
}

export function overrides(settings: Settings) {
  return Object.fromEntries(Object.entries(settings).filter(([key, value]) => DEFAULTS[key as keyof Settings] !== value))
}

export function presetName(tuning: Settings) {
  const matches = (preset: Settings) => (Object.keys(preset) as (keyof Settings)[])
    .every(k => k === 'contacts' || tuning[k] === preset[k])
  if (matches(DEFAULTS)) return 'Carve 11 · Chase 01'
  if (matches(CARVE_10)) return 'Carve 10 · Chase 01'
  if (matches(CARVE_09)) return 'Carve 09 · Chase 01'
  if (matches(CARVE_08)) return 'Carve 08 · Chase 01'
  if (matches(CHASE_01)) return 'Carve 07 · Chase 01'
  if (matches(CARVE_07)) return 'Carve 07'
  if (matches(CARVE_06)) return 'Carve 06'
  if (matches(CARVE_05)) return 'Carve 05'
  if (matches(CARVE_04)) return 'Carve 04'
  if (matches(CARVE_03)) return 'Carve 03'
  if (matches(CARVE_02)) return 'Carve 02'
  if (matches(CARVE_01)) return 'Carve 01'
  if (matches(RHYTHM)) return 'Rhythm 02'
  return matches(BASELINE) ? 'Baseline 01' : 'Custom'
}
