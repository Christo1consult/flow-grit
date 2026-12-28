import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import type { Settings } from '../debug/preset'
import { forward } from '../sim/bike'
import type { Ground } from '../sim/ground'
import type { Pose } from './rider'

const { clamp, damp, degToRad, radToDeg, smoothstep } = MathUtils

// Central focal length stays continuous when the lens starts compressing
// the periphery. The wide pass in lens.ts supplies the remaining coverage.
export function halfWidth(degrees: number) {
  return degrees <= 120 ? Math.tan(degToRad(degrees / 2)) : Math.sqrt(3) + (degrees - 120) / 150
}

export function createChase(camera: PerspectiveCamera, ground: Pick<Ground, 'boomLength' | 'probe'>, settings: Settings) {
  const anchor = new Vector3(), look = new Vector3(), preview = new Vector3()
  let roll = 0, boom = 0, slope = 0, sustainedBank = 0
  let turn = 0, held = 0, rolling = false
  let heading = 0, trailing = 0, lift = 0
  let mode = settings.chase
  let lastDistance = 0, lastHeight = 0

  return (p: Pose, grounded: boolean, dt: number, snap: boolean) => {
    const { height, horizontalFov, chase, lookAhead } = settings
    snap ||= mode !== chase
    mode = chase
    const mix = (rate: number) => snap ? 1 : 1 - Math.exp(-rate * dt)
    // Pull back with a narrow lens so the helmet doesn't fill the view.
    const width = halfWidth(horizontalFov)
    const extra = chase ? Math.max(0, 2.3 * (Math.sqrt(3) / width - 1)) : 0
    const distance = Math.min(7, settings.distance + extra)
    const close = 1 - smoothstep(distance, 1.5, 4.5)
    const pace = smoothstep(p.speed, 3, 12)
    const ahead = 4 + p.speed * lookAhead
    const pivot = p.position.clone()
    pivot.y += 1.08
    const horizontal = mix(18 + 58 * close)
    anchor.x += (pivot.x - anchor.x) * horizontal
    anchor.z += (pivot.z - anchor.z) * horizontal
    anchor.y += (pivot.y - anchor.y) * mix(chase ? 13 : 18)

    // Bike yaw is continuous travel direction, independent of frame slip.
    // Two filters estimate sustained turning without differentiating noisy
    // frames. The boom follows the faster one. Only the gaze leads the turn.
    heading += (p.yaw - heading) * mix(18)
    trailing += (p.yaw - trailing) * mix(6)
    const lead = clamp((heading - trailing) * lookAhead * 3, -0.22, 0.22) * pace
    const dir = forward(chase ? heading : p.yaw)

    // Let the bike rise underneath the eye. Limit how far a launch can
    // carry the gaze skyward and how much a landing can tip it down.
    const grade = chase ? clamp(p.pitch, -0.32, -0.08 * pace) : p.pitch
    slope += (grade - slope) * mix(chase ? (grounded ? 2.6 : 1.3) : (grounded ? 4 : 1.5))
    // Read the dirt along current travel. A fast approach to falling ground
    // raises the eye before the lip. Never aim toward a course position.
    const reach = clamp(ahead, 6, 11)
    preview.copy(p.position).addScaledVector(dir, reach)
    const dirt = chase && pace ? ground.probe(preview, dir) : null
    const fall = dirt ? (p.position.y - dirt.point.y) / reach : 0
    const riseAhead = 0.6 * pace * smoothstep(fall, 0.16, 0.24)
    lift += (riseAhead - lift) * mix(riseAhead > lift ? 7 : 3)
    const offset = dir.clone().multiplyScalar(-distance)
    offset.y = height - Math.sin(slope) * distance + (chase ? 0.68 * pace + lift + extra * 0.26 : 0)
    const length = offset.length()
    offset.normalize()
    const allowed = ground.boomLength(anchor, offset, length, chase ? 0.18 : 0)
    // A deliberate slider adjustment also needs to work on a paused frame.
    const adjusted = distance !== lastDistance || height !== lastHeight
    boom = snap || adjusted || allowed < boom ? allowed : damp(boom, allowed, 5, dt)
    lastDistance = distance
    lastHeight = height
    camera.position.copy(anchor).addScaledVector(offset, boom)

    const vertical = width / clamp(camera.aspect, 1.1, 1.8)
    camera.fov = radToDeg(2 * Math.atan(vertical))
    camera.updateProjectionMatrix()
    if (chase) {
      const back = distance * boom / length
      const rise = 1.08 + offset.y * boom
      const pitch = Math.atan2(rise - Math.sin(slope) * ahead, back + ahead) + degToRad(5 * close * pace)
      // Allow room below the rear tire, including when the boom pulls in.
      const tire = Math.atan2(rise, Math.max(0.05, back - 0.82))
      const down = Math.max(pitch, tire - Math.atan(vertical * 0.66))
      camera.rotation.set(-down, -heading - lead, 0, 'YXZ')
    } else {
      // Original 0.2 aim for matched comparisons on the same bike.
      const target = pivot.addScaledVector(dir, ahead)
      target.y += Math.sin(slope) * ahead * 0.75 - 0.6 + 0.038 * Math.min(12, p.speed)
      look.lerp(target, mix(11))
      camera.lookAt(look)
      camera.rotateX(-degToRad(close * (3 + Math.min(p.speed, 13) * 0.33)))
    }
    const bank = clamp(p.lean / degToRad(settings.maxLean), -1, 1)
    // Delay the onset only. Short flat corrections never queue a late roll.
    // A loaded bank can bypass the wait even partway into a turn.
    const direction = Math.abs(bank) > 0.015 ? Math.sign(bank) : 0
    if (snap || direction !== turn) {
      turn = direction
      held = 0
      rolling = false
    }
    const wall = grounded ? smoothstep(Math.abs(p.camber), 0.06, 0.40) : 0
    const delay = chase ? settings.flatDelay * (1 - wall) : 0
    if (turn && !snap && !rolling) {
      held += dt
      rolling = held > delay
    }
    // React to the bank immediately, but reserve the extra roll for a
    // sustained slope. A single tilted rock shouldn't swing the horizon.
    sustainedBank = snap ? 0 : damp(sustainedBank, wall, 9, dt)
    const flatCap = Math.min(10, settings.bankCap)
    const cap = degToRad(MathUtils.lerp(flatCap, settings.bankCap, wall * sustainedBank ** 2))
    const target = rolling ? -bank * cap : 0
    roll = snap ? 0 : damp(roll, target, chase ? 4 + 8 * wall : 4, dt)
    if (grounded) roll = clamp(roll, -cap, cap)
    camera.rotateZ(roll)
    return anchor
  }
}
