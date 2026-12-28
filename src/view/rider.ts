import * as T from 'three'
import { limits, type Settings } from '../debug/preset'
import { HALF_BASE, type Bike } from '../sim/bike'
import { TRAVEL } from '../sim/suspension'
import { athlete } from './athlete'
import { downhill, tireRadius } from './downhill'

export type WheelContact = Pick<Bike['front'], 'point' | 'normal' | 'touching'>

// The frame can be a full simulation tick behind the latest ground probe.
// Keep its effects on the same contact patch, including at takeoff.
function contact(a: WheelContact, b: WheelContact, alpha: number): WheelContact {
  if (!a.touching || !b.touching) return alpha < .5 ? a : b
  return {
    point: a.point.clone().lerp(b.point, alpha),
    normal: a.normal.clone().lerp(b.normal, alpha).normalize(),
    touching: true,
  }
}

export function pose(bike: Bike) {
  const { position, yaw, slipAngle, lean, bankG, pitch, rotation, charge, tuck, braking, impact, speed } = bike
  const { front, rear, rearRotation } = bike
  const contacts: { front: WheelContact, rear: WheelContact } = { front, rear }
  const dx = front.point.x - rear.point.x
  const dz = front.point.z - rear.point.z
  const span = Math.hypot(dx, dz)
  const onDirt = front.touching && rear.touching
  // Cross-slope under loaded tires only. A straight downhill grade should
  // not trigger the camera's faster berm response.
  const rightX = Math.cos(yaw), rightZ = Math.sin(yaw)
  const cross = (wheel: Bike['front']) => wheel.touching ? wheel.normal.x * rightX + wheel.normal.z * rightZ : 0
  const camber = (cross(front) + cross(rear)) / (onDirt ? 2 : 1)
  return { position: position.clone(), yaw, slipAngle, steerAngle: bike.steerAngle, lean, bankG, camber, pitch, rotation,
    rearRotation, charge, tuck, braking, weight: bike.weight, impact, speed, crank: bike.crank, cadence: bike.cadence,
    front: front.compression, rear: rear.compression,
    contacts,
    span, axlePitch: onDirt ? Math.atan2(front.point.y - rear.point.y, span) : pitch }
}
export type Pose = ReturnType<typeof pose>

// Combine the bank and steering before limiting the model's roll. A cubic
// joins the original small-angle response to a level tangent at full lean.
export function frameTilt(lean: number, bankG: number, visualLean: number) {
  const raw = Math.atan(Math.tan(lean) + bankG) * 0.82
  const limit = T.MathUtils.degToRad(visualLean)
  const start = Math.min(T.MathUtils.degToRad(19), limit / 2)
  const full = T.MathUtils.degToRad(limits.maxLean[1]) * 0.82
  if (Math.abs(raw) <= start) return raw
  if (Math.abs(raw) >= full) return Math.sign(raw) * limit
  const t = (Math.abs(raw) - start) / (full - start)
  const eased = T.MathUtils.lerp(start, limit, T.MathUtils.smoothstep(t, 0, 1))
  return Math.sign(raw) * (eased + (full - start) * t * (1 - t) ** 2)
}

export function interpolate(a: Pose, b: Pose, alpha: number) {
  const result = {
    ...b,
    position: a.position.clone().lerp(b.position, alpha),
    contacts: {
      front: contact(a.contacts.front, b.contacts.front, alpha),
      rear: contact(a.contacts.rear, b.contacts.rear, alpha),
    },
  }
  for (const key of Object.keys(b) as (keyof Pose)[]) {
    if (key !== 'position' && key !== 'contacts') result[key] = T.MathUtils.lerp(a[key], b[key], alpha)
  }
  // Keep both probes available for the model. A tire can clear a ledge
  // between ticks, so its two offsets need to be solved independently.
  return Object.assign(result, { interval: { a, b, alpha } })
}

function contactShadows(scene: T.Scene) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const feather = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  feather.addColorStop(0, '#ffffff')
  feather.addColorStop(.18, '#fffffff4')
  feather.addColorStop(.43, '#ffffff5a')
  feather.addColorStop(.68, '#ffffff1a')
  feather.addColorStop(1, '#ffffff00')
  ctx.fillStyle = feather
  ctx.fillRect(0, 0, 64, 64)
  const map = new T.CanvasTexture(canvas)
  const sphere = new T.SphereGeometry(0.052, 12, 8)
  const patch = new T.PlaneGeometry(0.43, 0.84)
  const right = new T.Vector3(), along = new T.Vector3(), basis = new T.Matrix4()
  return [0, 1].map(() => {
    const shadow = new T.Mesh(patch, new T.MeshBasicMaterial({ map, color: 0x20160c, transparent: true, depthWrite: false }))
    const dot = new T.Mesh(sphere, new T.MeshBasicMaterial({ depthTest: false }))
    dot.renderOrder = 20
    scene.add(dot, shadow)
    return (wheel: WheelContact, probe: WheelContact, yaw: number, stroke: number, visible: boolean) => {
      dot.visible = visible
      dot.position.copy(probe.point)
      dot.material.color.set(probe.touching ? '#00ffff' : '#ff386b')
      shadow.visible = wheel.touching
      if (!wheel.touching) return
      shadow.position.copy(wheel.point).addScaledVector(wheel.normal, 0.012)
      along.set(Math.sin(yaw), 0, -Math.cos(yaw))
      right.crossVectors(along, wheel.normal).normalize()
      along.crossVectors(wheel.normal, right)
      shadow.quaternion.setFromRotationMatrix(basis.makeBasis(right, along, wheel.normal))
      const load = T.MathUtils.smoothstep(stroke, .01, .14)
      shadow.material.opacity = .67 + .23 * load
      shadow.scale.y = .9 + .25 * load
    }
  })
}

// In model space, project the contact normal onto the steered wheel plane.
// The tire rests on its central tread or its shoulder, whichever reaches
// the plane first. Limit the visual shift to the available suspension travel.
export function tireOffset(point: T.Vector3, normal: T.Vector3, z: number, steer: number, travel: number) {
  if (normal.y < 0.5) return 0
  const across = Math.abs(normal.x * Math.cos(steer) + normal.z * Math.sin(steer))
  const radial = Math.sqrt(Math.max(0, 1 - across * across))
  const reach = Math.max(tireRadius * radial, 0.355 * radial + 0.026 * across)
  const distance = tireRadius * normal.y + z * normal.z - point.dot(normal)
  return T.MathUtils.clamp((reach - distance) / normal.y, -travel, TRAVEL - travel)
}

export type ModelPose = Pose | ReturnType<typeof interpolate>

const halfSpan = (p: Pose) => T.MathUtils.clamp(p.span * 0.5, HALF_BASE - 0.055, HALF_BASE + 0.025)

export function wheelHubs() {
  const hubs = [new T.Vector3(), new T.Vector3()]
  const local = new T.Quaternion(), rotation = new T.Euler()
  const point = new T.Vector3(), normal = new T.Vector3()
  const offsets = new T.Vector2(), next = new T.Vector2()
  function lift(p: Pose, wheel: WheelContact, z: number, steer: number, travel: number) {
    point.subVectors(wheel.point, p.position).applyQuaternion(local)
    normal.copy(wheel.normal).applyQuaternion(local)
    const delta = tireOffset(point, normal, z, steer, travel)
    // A tire may meet a rock before the chassis registers the landing.
    // Allow it to compress, but never pull an airborne wheel down to dirt.
    return wheel.touching ? delta : Math.max(0, delta)
  }
  function sample(p: Pose, tilt: number, out: T.Vector2) {
    local.setFromEuler(rotation.set(p.axlePitch, -p.yaw - p.slipAngle, -tilt, 'YXZ')).invert()
    const half = halfSpan(p)
    out.set(lift(p, p.contacts.front, -half, p.steerAngle, p.front),
      lift(p, p.contacts.rear, half, 0, p.rear))
  }
  return (p: ModelPose, tilt: number) => {
    if ('interval' in p) {
      const { a, b, alpha } = p.interval
      sample(a, tilt, offsets)
      sample(b, tilt, next)
      offsets.lerp(next, alpha)
    } else sample(p, tilt, offsets)
    const half = halfSpan(p)
    hubs[0].set(0, tireRadius + offsets.x, -half)
    hubs[1].set(0, tireRadius + offsets.y, half)
    return hubs
  }
}

// Keep one scalar per rider. Loose soil collects faster in a skid.
// A cut resets the kit along with the spray and the rider filters.
export function kitDust(level: number, p: Pose, skid: number, dt: number, snap: boolean) {
  if (snap) return 0
  if (!p.contacts.rear.touching || dt <= 0) return level
  const distance = Math.min(.075, dt) * p.speed
  return Math.min(1, level + distance * (.00215 + .0048 * Math.sqrt(skid)))
}

export function rider(scene: T.Scene, settings: Pick<Settings, 'visualLean' | 'contacts'>) {
  const root = new T.Group()
  scene.add(root)
  const rig = downhill(root)
  const deposit = { value: 0 }
  const body = athlete(root, deposit)
  const shadows = contactShadows(scene)
  const hubs = wheelHubs()
  let balance = 0
  return (p: ModelPose, bike: Bike, dt: number, snap: boolean) => {
    // Bank balance belongs only to the pose. The frame and rider follow
    // independent axle travel while the chase camera follows the chassis.
    balance = snap ? p.bankG : T.MathUtils.damp(balance, p.bankG, 12, dt)
    const tilt = frameTilt(p.lean, balance, settings.visualLean)
    const yaw = p.yaw + p.slipAngle
    root.position.copy(p.position)
    root.rotation.set(p.axlePitch, -yaw, -tilt, 'YXZ')
    const { grips, pedals, saddle } = rig(p, hubs(p, tilt))
    deposit.value = kitDust(deposit.value, p, bike.rearSkid, dt, snap)
    body(p, grips, pedals, saddle, tilt, dt, snap)
    shadows[0](p.contacts.front, bike.front, yaw + p.steerAngle, p.front, settings.contacts)
    shadows[1](p.contacts.rear, bike.rear, yaw, p.rear, settings.contacts)
    return tilt
  }
}
