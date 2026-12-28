import { MathUtils, Vector3 } from 'three'
import type { Settings } from '../debug/preset'
import type { Input } from '../input/keyboard'
import { DT } from './clock'
import type { Ground, Contact } from './ground'
import { compress, FORK_SAG, REAR_SAG } from './suspension'

const G = 9.81
// Experimental shift relative to the static load on each axle.
const WEIGHT_SHIFT = 0.2
export const HALF_BASE = 0.62
const { clamp, degToRad } = MathUtils
export const forward = (yaw: number) => new Vector3(Math.sin(yaw), 0, -Math.cos(yaw))
const approach = (a: number, b: number, amount: number) => a + clamp(b - a, -amount, amount)

function brakePressure(input: Input) {
  const front = input.brake ? 1 : clamp(input.frontPressure ?? 0, 0, 1)
  const rear = input.brake || input.rearBrake ? 1 : clamp(input.rearPressure ?? 0, 0, 1)
  return { front, rear, peak: Math.max(front, rear) }
}
type Brakes = ReturnType<typeof brakePressure>

// The contact patch shears more easily in loose dirt and gains less grip
// per unit of extra load as the tire compresses. Keep the old curve at zero.
function dirtGrip(load: number, coefficient: number, firmness: number, drift: number) {
  const packed = Math.max(0, firmness)
  const loose = Math.max(0, -firmness)
  const pressure = clamp(load / G - 1, -0.5, 1)
  return load * coefficient * (1 + drift * (0.06 * packed - 0.17 * loose - 0.06 * pressure))
}

// Each tire carries half the weight. Forces here are accelerations per unit
// of supported mass. Braking spends part of each tire's grip independently.
function tire(grip: number, braking: number, demand: number, previous: number, response: number, slip: number) {
  if (grip <= 0) return { brake: 0, force: 0, slip: 0, excess: 0, used: 0 }
  const brake = Math.min(braking, grip)
  const available = Math.sqrt(Math.max(0, grip * grip - brake * brake))
  const target = clamp(demand, -available, available)
  const excess = demand - target
  slip = MathUtils.damp(slip, Math.abs(excess), 6, DT)
  const limit = available * (1 - 0.2 * clamp(slip / 3, 0, 1))
  const force = response > 0 ? clamp(MathUtils.damp(previous, target, 1 / response, DT), -limit, limit) : target
  return { brake, force, slip, excess, used: Math.hypot(brake, force) / grip }
}

export class Bike {
  velocity = new Vector3()
  lean = 0
  pitch = 0
  slip = 0
  slipAngle = 0
  steerAngle = 0
  frontUsed = 0
  rearUsed = 0
  get gripUsed() { return Math.max(this.frontUsed, this.rearUsed) }
  bankG = 0
  private steering = 0
  private frontForce = 0
  private rearForce = 0
  private frontSlip = 0
  private rearSlip = 0
  private fork = { travel: FORK_SAG, rate: 0 }
  private shock = { travel: REAR_SAG, rate: 0 }
  private load = 1
  private transfer = 0
  private wheelbase = 2 * HALF_BASE
  speed = 0
  tuck = 0
  weight = 0
  braking = 0
  charge = 0
  popCharge = 0
  pumpGain = 0
  impact = 0
  rotation = 0
  rearRotation = 0
  rearSkid = 0
  private rearLock = 0
  crank = 0
  cadence = 0
  grounded = true
  front!: Contact
  rear!: Contact
  private armed = true
  private extending = false

  constructor(public position: Vector3, public yaw: number, private ground: Pick<Ground, 'probe'>, settings?: Settings) {
    this.probe(settings)
    this.position.y = this.floor
    this.pitch = this.slope
    this.contacts(settings, 0, true)
  }

  private get floor() {
    return (this.front.point.y + this.rear.point.y) / 2
  }

  private get slope() {
    return Math.atan2(this.front.point.y - this.rear.point.y, this.wheelbase)
  }

  private probe(settings?: Settings) {
    const dir = forward(this.yaw + this.slipAngle)
    // The fork shortens along a 63° head angle. The rear axle initially
    // travels slightly rearwards as the swingarm rotates up.
    const active = settings?.suspension
    const frontArm = HALF_BASE - (active ? (this.fork.travel - FORK_SAG) * 0.51 : 0)
    const rearArm = HALF_BASE + (active ? (this.shock.travel - REAR_SAG) * 0.12 : 0)
    this.wheelbase = frontArm + rearArm
    const front = this.ground.probe(this.position.clone().addScaledVector(dir, frontArm), this.velocity,
      active ? forward(this.yaw + this.slipAngle + this.steerAngle) : undefined)
    const rear = this.ground.probe(this.position.clone().addScaledVector(dir, -rearArm), this.velocity, active ? dir : undefined)
    if (!front || !rear) return false
    this.front = front
    this.rear = rear
    return true
  }

  private contacts(settings?: Settings, landing = 0, initial = false) {
    for (const wheel of [this.front, this.rear]) {
      const front = wheel === this.front
      const offset = (front ? 1 : -1) * this.wheelbase * 0.5 * Math.tan(this.pitch)
      const gap = this.position.y + offset - wheel.point.y
      if (settings?.suspension) {
        const previous = front ? this.fork : this.shock
        const sag = front ? FORK_SAG : REAR_SAG
        wheel.touching = this.grounded && gap < previous.travel + 0.055
        const weight = this.load * (1 + (front ? this.transfer : -this.transfer))
        const terrain = landing ? 0 : clamp(-wheel.normalSpeed, -1.5, 1.5) * 0.5
        const spring = initial ? { travel: sag / settings.springRate, rate: 0 } :
          compress(previous, sag, wheel.touching ? weight : 0, wheel.touching ? terrain : 0,
            wheel.touching ? this.charge : 0, wheel.touching ? landing : 0, settings)
        if (front) this.fork = spring
        else this.shock = spring
        wheel.compression = spring.travel
        continue
      }
      wheel.touching = this.grounded && gap < 0.1
      wheel.compression = wheel.touching
        ? clamp(0.035 + this.charge * 0.065 + this.impact * 0.02 - wheel.normalSpeed * 0.012 - gap, 0, 0.16)
        : 0
    }
  }

  cancelLoad() {
    this.charge = 0
    this.popCharge = 0
    this.armed = true
  }

  private steer(input: Input, settings: Settings) {
    const max = degToRad(settings.maxLean)
    const rise = settings.leanRise * (1 + this.tuck * 0.24)
    let remaining = DT
    // Unload the old edge before using the remaining fraction of this tick.
    if (settings.edgeChange > 0 && this.steering * input.steer < 0) {
      const toCenter = Math.abs(this.steering) * settings.edgeChange
      this.steering = approach(this.steering, 0, DT / settings.edgeChange)
      remaining = Math.max(0, DT - toCenter)
    }
    const time = input.steer === 0 ? settings.leanReturn : rise
    const gain = input.steer === 0 ? 1 :
      MathUtils.lerp(settings.centerGain, 1, MathUtils.smoothstep(Math.abs(this.steering), 0, 0.45))
    this.steering = approach(this.steering, input.steer, remaining / time * gain)
    const u = this.steering
    if (!settings.wheelSteering) {
      this.steerAngle = 0
      this.lean = max * u
      return G * Math.tan(this.lean)
    }

    // At walking speed turn the bars directly. At speed use smaller wheel
    // angles for the same turn force and leave room for light corrections.
    const v2 = this.speed ** 2
    const lock = degToRad(28)
    const carve = max * u * (0.4 + 0.6 * Math.abs(u))
    const fastAngle = Math.atan2(2 * HALF_BASE * G * Math.tan(carve), v2)
    const crossover = Math.sqrt(2 * HALF_BASE * G * Math.tan(max) / Math.tan(lock))
    const blend = MathUtils.smoothstep(this.speed, crossover / 2, crossover)
    this.steerAngle = MathUtils.lerp(lock * u, clamp(fastAngle, -lock, lock), blend)
    const demand = v2 * Math.tan(this.steerAngle) / this.wheelbase
    // As the rear rotates, point the front partway back toward travel.
    // Keep the rider's requested lean independent of this correction.
    const correction = clamp(this.slipAngle * settings.countersteer, -degToRad(4), degToRad(4))
    this.steerAngle -= correction
    this.lean = Math.atan(demand * this.wheelbase / (G * 2 * HALF_BASE))
    return demand
  }

  private corner(settings: Settings, load: number, brakes: Brakes, demand: number) {
    // At low speed let the wheel set the turning radius without racing-speed lag.
    const response = settings.tireResponse * (settings.wheelSteering ? MathUtils.smoothstep(this.speed, 2, 7) : 1)
    // The springs transmit the rider's weight shift. Only apply it directly
    // to tire loads on the older rigid presets.
    const balance = settings.suspension
      ? clamp((this.fork.travel / FORK_SAG - this.shock.travel / REAR_SAG) * 0.3, -0.34, 0.34)
      : this.weight * WEIGHT_SHIFT
    const frontLoad = settings.suspension && !this.front.touching ? 0 : load * (1 + balance)
    const rearLoad = settings.suspension && !this.rear.touching ? 0 : load * (1 - balance)
    const catching = this.steerAngle * this.slipAngle < 0
    const frontLag = catching ? response * (1 - settings.countersteer) : response
    const drift = settings.rearDrift
    const frontGrip = dirtGrip(frontLoad, settings.frontGrip, this.front.firmness, drift)
    const rearGrip = dirtGrip(rearLoad, settings.rearGrip, this.rear.firmness, drift)
    const rearBrake = brakes.rear * settings.brake
    // A locked wheel digs through the topsoil. Let it spin back up gradually
    // on release. Lateral sliding at the patch also reduces available bite.
    const locking = rearGrip > 0 ? MathUtils.smoothstep(rearBrake / rearGrip, 0.75, 1.1) : 0
    this.rearLock = MathUtils.damp(this.rearLock, locking, locking > this.rearLock ? 23 : 11, DT)
    const sideways = Math.abs(Math.sin(this.slipAngle)) * this.speed
    const slide = MathUtils.smoothstep(sideways, 0.35, 3.5)
    const skid = Math.max(slide, this.rearLock)
    const bite = 1 - drift * skid * (0.16 - 0.06 * this.rear.firmness)
    const front = tire(frontGrip, brakes.front * settings.brake, demand, this.frontForce, frontLag, this.frontSlip)
    const rear = tire(rearGrip * bite, rearBrake, demand, this.rearForce, response, this.rearSlip)
    this.frontUsed = front.used
    this.rearUsed = rear.used
    this.frontForce = front.force
    this.rearForce = rear.force
    this.frontSlip = front.slip
    this.rearSlip = rear.slip
    this.slip = (front.slip + rear.slip) / 2
    // The front leads the turn. Rear breakaway lets the frame rotate farther
    // into the corner than the direction in which the tires carry it.
    // Preserve the rear's momentum through the crossover. Steering into
    // the next turn catches the slide more quickly than simply letting go.
    const swing = drift * (1 - 0.18 * this.rear.firmness + 0.5 * this.rearLock)
    const cap = 0.22 + 0.14 * swing
    const angle = clamp(rear.excess * (0.32 + 0.23 * swing) / Math.max(this.speed, 4), -cap, cap)
    const unloading = Math.abs(angle) < Math.abs(this.slipAngle)
    const recovery = catching ? 7 + 24 * settings.countersteer : 7 - (unloading ? 2.8 * drift : 0)
    this.slipAngle = response > 0 ? MathUtils.damp(this.slipAngle, angle * Math.min(1, this.speed / 4), recovery, DT) : 0
    this.rearSkid = this.rear.touching ? skid * MathUtils.smoothstep(this.speed, 0.3, 3) : 0
    return { lateral: MathUtils.lerp(rear.force, front.force, 0.6), brake: (front.brake + rear.brake) / 2 }
  }

  private verticalSpeed(settings: Settings, normal: Vector3, frameYaw: number) {
    const alongFrame = Math.tan(this.slope) * this.speed
    if (!settings.groundContact) return alongFrame
    // While the tires extend, keep the chassis on its arc. Reapplying
    // surface grade every step would erase a real takeoff.
    if (settings.suspension && this.extending) return this.velocity.y

    // The axle heights measure grade along the frame, which can point
    // uphill in a drift. Rotate into the actual direction of travel.
    const cross = -(normal.x * Math.cos(frameYaw) + normal.z * Math.sin(frameYaw)) / Math.max(0.2, normal.y)
    const angle = this.yaw - frameYaw
    const projected = alongFrame * Math.cos(angle) + this.speed * cross * Math.sin(angle)
    // When a stone tilts just one patch the heights are more reliable.
    // Limit the upward kick the springs transmit to the frame (m/s²).
    const disagreement = Math.abs(this.front.normalSpeed - this.rear.normalSpeed)
    const speed = MathUtils.lerp(projected, alongFrame, MathUtils.smoothstep(disagreement, 0.75, 2.25))
    return settings.suspension ? Math.min(speed, this.velocity.y + 24 * DT) : speed
  }

  private ride(input: Input, settings: Settings, demand: number, brakes: Brakes, effort: number) {
    const normal = this.front.normal.clone().add(this.rear.normal).normalize()
    let soil = (this.front.firmness + this.rear.firmness) * .5
    if (settings.suspension && this.front.touching !== this.rear.touching) {
      const contact = this.front.touching ? this.front : this.rear
      normal.copy(contact.normal)
      soil = contact.firmness
    }
    const dir = forward(this.yaw)
    const right = new Vector3(-dir.z, 0, dir.x)
    // The forward grade still comes from gravity projected along the ground.
    const gravity = normal.clone().multiplyScalar(G * normal.y)
    gravity.y -= G
    // On a loaded bank the upward component of the normal supports the
    // rider's weight. Its sideways component supplies g * tan(bank).
    // Blend from the old sliding-plane model, capping steep shoulder forces.
    const loaded = G * clamp(normal.dot(right) / Math.max(normal.y, 0.1), -1.12, 1.12)
    const base = MathUtils.lerp(gravity.dot(right), loaded, settings.bankLoad)
    // Increase support only on a real cross-slope as cornering demand rises.
    const gain = settings.fastBank * settings.bankLoad * MathUtils.smoothstep(this.speed, 11.4, 14.4)
    // Bracing into packed dirt increases the existing normal reaction.
    // Letting go or reversing unloads the wall without steering assistance.
    const brace = MathUtils.smoothstep(base * demand, 0, 75)
    const wall = Math.max(0, soil) * brace * settings.bermCarry
    const limit = 1.12 + .60 * wall
    const support = clamp(base * (1 + gain) * (limit / 1.12), -limit * G, limit * G)
    const moving = Math.min(1, (this.speed / 4) ** 2)
    this.bankG = support * moving / G
    // Turning against a wall presses the tires into it. Project the lateral
    // reaction onto the normal to estimate that additional tire load.
    const lastForce = MathUtils.lerp(this.rearForce, this.frontForce, 0.6)
    const reaction = (support + 0.4 * lastForce) * moving * normal.dot(right)
    const load = G * normal.y + (settings.wheelSteering ? clamp(reaction, -0.35 * G, G) : 0)
    this.load = load / G
    const braking = brakes.peak > 0
    const frameYaw = this.yaw + this.slipAngle
    const { lateral, brake } = this.corner(settings, load, brakes, demand)
    // Wheel steering already falls with speed squared near a standstill.
    const steer = (settings.wheelSteering ? lateral : lateral * moving) + support * moving
    this.yaw += steer * DT / Math.max(this.speed, settings.wheelSteering ? 0.01 : 1)

    // Keep the launch boost, then shift into a sustained 2 W/kg effort.
    const boost = settings.pedalBoost * (1 - MathUtils.smoothstep(this.speed, 5, 10.5))
    const highGear = MathUtils.smoothstep(this.speed, 7, 10.5)
    const launch = boost + 3.6 * clamp(1 - this.speed / 9, 0, 1)
    const drive = effort * (launch + highGear * 2 / Math.max(7, this.speed))
    this.transfer = clamp((brake - drive) * 0.067, -0.2, 0.45) + this.weight * WEIGHT_SHIFT
    // At speed a rider turning the cranks cannot tuck quite as tightly.
    const posture = effort ? 1 - 0.16 * highGear : 1
    const drag = settings.drag * (1 - (1 - settings.tuckDrag) * this.tuck * posture)
    // A sliding rear can follow a planted front with less speed loss.
    // Braking or exceeding front grip restores full scrub.
    const freeRear = braking ? 0 : Math.max(0, this.rearSlip - this.frontSlip)
    const scrub = this.slip - (1 - settings.driftDrag) * 0.5 * freeRear
    const resistance = drag * this.speed ** 2 + 0.095 + scrub * 0.22
    // Automatic compression under lateral load. The packed-wall stroke
    // fades out at 58 km/h. Turning in loose loam costs momentum at speed.
    const pressure = MathUtils.smoothstep(Math.abs(this.bankG), .28, .88)
    const carry = braking ? 0 : wall * pressure * (1 - MathUtils.smoothstep(this.speed, 14, 16.1))
    const cutting = MathUtils.smoothstep(Math.abs(steer), 0, 9)
    const digging = Math.max(0, -soil) * cutting * MathUtils.smoothstep(this.speed, 10.8, 14.2)
    const berm = 5 * carry - 5.5 * settings.bermCarry * digging
    const before = this.charge
    if (this.armed && input.load) {
      this.charge = Math.min(1, before + DT / (settings.hopOnRelease ? 0.55 : 0.32))
    }
    // Only the compression stroke does work. Pressing down on the back of
    // a roller converts that stroke into forward speed. Holding it stays low.
    const downslope = clamp((-this.slope - 0.15) / 0.18, 0, 1)
    const pump = braking ? 0 : settings.hopOnRelease
      ? this.charge * clamp(-this.pitch - 0.15, 0, 0.25) * 3 * DT
      : (this.charge - before) * settings.pump * downslope
    this.pumpGain = pump
    this.speed = Math.max(0, this.speed + pump + (gravity.dot(dir) + drive + berm - brake - resistance) * DT)
    const vertical = this.verticalSpeed(settings, normal, frameYaw)
    this.velocity.copy(forward(this.yaw)).multiplyScalar(this.speed).setY(vertical)
    if (settings.hopOnRelease && input.release && this.charge > 0 && this.armed) {
      this.velocity.y += settings.pop * this.charge
      this.grounded = false
      this.armed = false
      this.charge = 0
    }
  }

  private pop(strength: number) {
    const lift = strength * this.popCharge
    // Trade a little carry for height on fast approaches. Leave slower
    // riders their full forward speed to clear the gap.
    const scrub = Math.min(2 * lift, Math.max(0, this.speed - 17))
    if (scrub > 0) {
      const scale = 1 - scrub / this.speed
      this.velocity.x *= scale
      this.velocity.z *= scale
      this.speed -= scrub
    }
    this.velocity.y += lift
    this.grounded = this.extending = false
    this.cancelLoad()
  }

  // Returns false on loss of the rideable mesh. The race owns recovery.
  step(input: Input, settings: Settings, popDistance?: number) {
    this.pumpGain = 0
    const brakes = brakePressure(input)
    const effort = input.pedal && !brakes.peak ? clamp(input.effort ?? 1, 0, 1.25) : 0
    this.weight = approach(this.weight, clamp(input.weight ?? 0, -1, 1), DT / 0.16)
    this.tuck = MathUtils.damp(this.tuck, Math.min(1, effort), 7, DT)
    this.braking = MathUtils.damp(this.braking, brakes.peak, 10, DT)
    this.impact = MathUtils.damp(this.impact, 0, 9, DT)
    const demand = this.steer(input, settings)
    // Capture the grounded stroke before compression starts to unwind.
    // A fresh press cancels the release so holding through the lip scrubs.
    if (popDistance === undefined || input.load) this.popCharge = 0
    else if (input.release) this.popCharge = this.charge
    if (!settings.hopOnRelease) {
      this.armed = true
      if (!input.load) this.charge = Math.max(0, this.charge - DT / 0.18)
    } else if (!input.load && !input.release) this.cancelLoad()
    // Keep pedals level for a pump, a deep carve or a landing.
    const pedaling = effort > 0 && !input.load && this.grounded &&
      this.rear.touching && Math.abs(this.lean) < degToRad(30)
    const stable = settings.groundContact && settings.suspension
    if (!stable) this.extending = false
    if (this.grounded) this.ride(input, settings, demand, brakes, pedaling ? effort : 0)
    else if (settings.hopOnRelease && input.release) this.charge = 0

    if (!this.grounded || this.extending) this.velocity.y -= G * DT
    this.position.addScaledVector(this.velocity, DT)
    const spin = this.speed * DT / 0.365
    this.rotation += spin
    this.rearRotation += spin * (1 - this.rearLock)
    this.cadence = MathUtils.damp(this.cadence, pedaling ? 1 : 0, 16, DT)
    if (pedaling) {
      this.crank += Math.min(spin * 0.38, DT * 10) * effort
    } else {
      const level = Math.round(this.crank / Math.PI) * Math.PI
      this.crank = approach(this.crank, level, DT * 6)
    }
    if (!this.probe(settings)) return false
    const gap = this.position.y - this.floor
    const relativeSpeed = (this.front.normalSpeed + this.rear.normalSpeed) / 2
    // The wheels can extend into small changes of grade under the frame.
    const travel = settings.suspension ? Math.min(this.fork.travel, this.shock.travel) : 0
    const separating = gap > 0.006 + travel * 0.06 && relativeSpeed > 0.42 + this.charge * 0.6
    const leaving = this.grounded && (this.extending ? gap > 0 : separating)
    // Release cleanly off a fast lip. At lower speeds gravity can settle
    // the frame by a full sag before the rear reaches the same edge.
    const crossingTime = this.wheelbase / Math.max(this.speed, 0.01)
    const lip = !this.extending && 0.5 * G * crossingTime ** 2 < REAR_SAG / settings.springRate &&
      this.front.normalSpeed > 1.5 && Math.abs(this.rear.normalSpeed) < 0.42
    this.extending = stable && leaving && !lip && gap <= 0.006 + travel * 0.75
    if (leaving && !this.extending) this.grounded = false
    let landing = 0
    if (!this.grounded && gap <= 0 && relativeSpeed <= 0) {
      this.grounded = true
      landing = this.impact = -relativeSpeed
      this.speed *= 1 - clamp((this.impact - 2.5) * 0.035, 0, 0.35)
    }
    // Unweight on release, then finish the hop at takeoff. On a slow
    // roll the front wheel can reach the lip without separating first.
    if (popDistance !== undefined && this.popCharge > 0 && (!this.grounded || popDistance <= HALF_BASE)) {
      this.pop(settings.lipPop)
    }
    if (!this.grounded) this.bankG = 0
    else if (!this.extending) this.position.y = this.floor
    const target = this.grounded ? this.slope : Math.atan2(this.velocity.y, Math.max(1, this.speed)) * 0.6
    this.pitch = MathUtils.damp(this.pitch, target, this.grounded ? 28 : 5, DT)
    this.contacts(settings, landing)
    if (!this.rear.touching) this.rearSkid = 0
    return true
  }
}
