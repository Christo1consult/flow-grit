import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, InstancedMesh, Mesh, MeshLambertMaterial, Raycaster, Scene, ShaderMaterial, Texture, Vector3 } from 'three'
import { DEFAULTS } from '../src/debug/preset'
import { DT } from '../src/sim/clock'
import { Ground } from '../src/sim/ground'
import { Run } from '../src/sim/run'
import { TRAVEL } from '../src/sim/suspension'
import { lanes, ribbon, SHOULDER, station, stations } from '../src/tracks/track'
import { boot, glove, placeBoot, placeGlove, riderResponse } from '../src/view/athlete'
import { shoulderProbe } from '../src/view/course'
import { downhill } from '../src/view/downhill'
import { fallenWood } from '../src/view/fallen-wood'
import { forest } from '../src/view/forest'
import { sequence } from '../src/view/forest-textures'
import { foothills } from '../src/view/hillside'
import { interpolate, kitDust, pose, tireOffset, wheelHubs } from '../src/view/rider'
import { trailSoil, vergeShadows } from '../src/view/soil'
import { foliageRange, plant } from '../src/view/verge-plants'
import { ride } from './ride'

test('hillside trees keep complete crowns at every visible distance until hidden by fog', () => {
  const scene = new Scene()
  const update = foothills(scene, new Texture(), new Texture())
  const patches = scene.children.filter((obj): obj is InstancedMesh => obj instanceof InstancedMesh)
  const templates = new Set(patches.map(p => p.geometry))
  assert.equal(templates.size, 4)
  for (const geometry of templates) {
    const { position, uv } = geometry.attributes
    const roots = new Set<string>()
    for (let i = 0; i < position.count; i++) {
      if (uv.getX(i) >= 0) continue
      if (position.getY(i) === 0) roots.add([position.getX(i), position.getZ(i)].join(','))
    }
    assert.ok(roots.size >= 5)
    // Each of the ten or more tiers carries at least three folded boughs
    // (four triangles) and two short side branches (two triangles).
    const foliage = geometry.index!.array.filter(i => uv.getX(i) >= 0)
    assert.ok(foliage.length >= 10 * (3 * 4 + 2 * 2) * 3)
  }
  for (const s of [1, 141, 350]) {
    const eye = station(s).point(0, 2)
    update(eye)
    const visible = patches.filter(p => p.visible)
    assert.ok(visible.some(p => p.boundingSphere!.distanceToPoint(eye) > 100))
    for (const { geometry } of visible) {
      assert.equal(geometry.drawRange.start, 0)
      assert.ok(geometry.drawRange.count >= geometry.index!.count)
    }
  }
  update(new Vector3(0, 2000, 0))
  assert.ok(patches.every(p => !p.visible))
})

// Rapier consumes this ribbon, including the shoulders and refined rock gardens.
// The renderer appends scenery to the same surface before calculating normals.
const { points, indices } = ribbon()
const { geometry } = trailSoil(vergeShadows().texture)
const position = geometry.getAttribute('position')
const faces = geometry.getIndex()!.array

test('shoulder scatter follows the drawn triangles and rejects the line and both ends', async () => {
  const sample = shoulderProbe(await Ground.create())
  const trail = new Mesh(geometry, new MeshLambertMaterial())
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const side of [-1, 1]) {
    assert.ok(!sample(side * 3, stations[0].s - .05, .14))
    assert.ok(!sample(side * 3, stations.at(-1)!.s + .05, .14))
    for (const s of [53.33, 175.2, 209.81, 315.14, 393.21]) {
      const edge = station(s).width
      assert.ok(!sample(side * (edge + .09), s, .10))
      assert.ok(!sample(side * (edge + .13), s, .14))
      assert.ok(!sample(side * SHOULDER, s, .14))
      const contact = sample(side * (edge + .41), s, .14)
      assert.ok(contact)
      ray.ray.origin.copy(contact.point).setY(15)
      const hit = ray.intersectObject(trail, false)[0]
      assert.ok(hit?.face)
      assert.ok(hit.point.distanceTo(contact.point) < .001)
      assert.ok(hit.face.normal.dot(contact.normal) > .999)
    }
  }
})

test('redwood roots and low boughs leave headroom on a bank and both landings', async () => {
  // Keep leaf cutouts solid and test the whole silhouette, including forks.
  const ground = await Ground.create()
  const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0), 0, 2.5)
  for (const s of [76, 140, 221, 358]) {
    const scene = new Scene()
    const trees = forest(scene, ground, new Texture(), new Texture())
    const row = station(s)
    for (const side of [-1, 1]) {
      const d = Math.max(.04, row.width + 2.1 - SHOULDER)
      const radius = trees.redwood(row, side, d, 1.15, 38)
      assert.ok(radius > .72, 'Expected a mature tree at ' + s)
      assert.ok(radius <= 1.15)
      assert.equal(trees.redwood(row, side, d, 1.15, 38), 0)
    }
    trees.finish()
    const crowns = scene.children.filter((m): m is Mesh => m instanceof Mesh && m.renderOrder === 1)
    assert.ok(crowns.length > 0)
    for (const elevation of [2, 145, 2]) {
      trees.update(row.point(0, elevation))
      for (const crown of crowns) {
        assert.ok(crown.visible && crown.geometry.drawRange.count >= crown.geometry.index!.count)
        assert.ok(crown.children.some(cell => cell instanceof InstancedMesh && cell.visible))
      }
    }
    for (let at = s - 2; at <= s + 2; at += .5) {
      const lane = station(at)
      for (const side of [-1, -.5, 0, .5, 1]) {
        ray.ray.origin.copy(lane.point(side * lane.width))
        assert.equal(ray.intersectObjects(scene.children).length, 0, 'Blocked at ' + at + ' m')
      }
    }
  }
})

test('grass blades, ferns and brush finish fading before their triangles leave the draw range', () => {
  for (const shrub of [false, true, 'fern'] as const) {
    const { geometry, drawCount } = plant(sequence(4658), shrub)
    const index = geometry.getIndex()!
    const fadeEnd = geometry.getAttribute('fadeEnd')
    let previous = index.count
    assert.equal(drawCount(0), previous)
    for (let distance = 0; distance <= foliageRange; distance += .125) {
      // The distance to the patch bounds is a lower bound on every
      // instance's distance. At the cutoff the whole patch is hidden.
      const count = distance < foliageRange ? drawCount(distance) : 0
      assert.ok(count >= 0 && count <= previous && count % 3 === 0)
      for (let i = count; i < previous; i++) {
        const end = fadeEnd.getX(index.getX(i))
        assert.ok(end > 0 && end <= distance)
      }
      previous = count
    }
  }
})

test('fallen limbs stay beyond the riding line and do not disappear near a batch boundary', () => {
  const scene = new Scene()
  let contacts = 0
  const update = fallenWood(scene, geometry, [], (x, s) => {
    assert.ok(Math.abs(x) >= station(s).width + .12)
    contacts++
  }, new MeshLambertMaterial())
  assert.ok(contacts > 0)
  assert.equal(scene.children.length, 1)
  const wood = scene.children[0]
  assert.ok(wood instanceof Mesh && !wood.castShadow)
  const mesh = wood.geometry
  const index = mesh.getIndex()!
  const points = mesh.getAttribute('position')
  assert.ok(index.count > 0 && index.count % 3 === 0)
  for (let i = 0; i < points.count; i++) {
    assert.ok(Number.isFinite(points.getX(i) + points.getY(i) + points.getZ(i)))
  }
  // Check both directions along the descent. Every face has to be in
  // range while close enough to cast a visible silhouette on the soil.
  const eye = new Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const v = index.getX(i)
    for (const offset of [-20, 20]) {
      eye.fromBufferAttribute(points, v)
      eye.z += offset
      update(eye)
      const { start, count } = mesh.drawRange
      assert.ok(start <= i && i < start + count && start + count <= index.count)
    }
  }
})

test('a landing folds the body progressively without carrying the old lean through a reset', async () => {
  const p = pose(new Run(await Ground.create(), { ...DEFAULTS }).bike)
  const air = { ...p, axlePitch: -0.218, impact: 0, front: 0, rear: 0 }
  const down = { ...air, axlePitch: -0.283, impact: 4.066, rear: 0.044 }
  const respond = riderResponse()
  const initial = respond(air, 0.94, 0, 0, true)
  const hit = respond(down, 0.91, 0.25, DT, false)
  assert.ok(hit.load > 0 && hit.load < 0.3)
  assert.ok(hit.level > 0 && hit.level < 0.065)
  assert.ok(hit.extend > 0 && hit.extend < 0.03)
  assert.ok(hit.shift > 0 && hit.gaze > 0 && hit.gaze < hit.turn)
  assert.deepEqual(respond(down, 0.91, 0.25, 0, false), hit)
  const settling = respond(down, 0.91, 0.25, DT, false)
  assert.ok(settling.load > hit.load && settling.level < hit.level)
  assert.deepEqual(respond(air, 0.94, 0, 0, true), initial)
})

test('both boot soles stay seated on the pedal pins as the rider drops a heel', async () => {
  const p = pose(new Run(await Ground.create(), { ...DEFAULTS }).bike)
  const { pedals } = downhill(new Group())(p, wheelHubs()(p, 0))
  const shoe = new Mesh(boot())
  const ray = new Raycaster()
  const tip = new Vector3()
  for (const [i, pedal] of pedals.entries()) {
    // Only traction pins project above the 9 mm spindle. Probe their
    // actual top faces, including the edges, against the molded tread.
    const vertices = pedal.geometry.getAttribute('position')
    for (const pitch of [-.18, 0, .32]) {
      pedal.rotation.x = pitch
      placeBoot(shoe, pedal, i ? 1 : -1)
      shoe.updateMatrixWorld()
      ray.ray.direction.set(0, 1, 0).applyQuaternion(pedal.quaternion)
      let samples = 0
      for (let j = 0; j < vertices.count; j++) {
        if (vertices.getY(j) < .0095) continue
        tip.fromBufferAttribute(vertices, j).applyQuaternion(pedal.quaternion).add(pedal.position)
        ray.ray.origin.copy(tip).addScaledVector(ray.ray.direction, -.005)
        const hit = ray.intersectObject(shoe, false)[0]
        assert.ok(hit, 'the pin misses the boot')
        const depth = .005 - hit.distance
        assert.ok(depth > 0 && depth < .002, `pin engagement ${depth * 1000} mm`)
        samples++
      }
      assert.ok(samples > 0)
    }
  }
})

test('both index fingers stay on the levers through steering and suspension travel', async () => {
  const p = pose(new Run(await Ground.create(), { ...DEFAULTS }).bike)
  const root = new Group()
  const draw = downhill(root), hubs = wheelHubs()
  const hands = [new Mesh(glove(-1)), new Mesh(glove(1))]
  for (const steerAngle of [-.22, 0, .22]) {
    for (const [front, rear] of [[0, TRAVEL], [TRAVEL, 0], [0, 0], [TRAVEL, TRAVEL]]) {
      const frame = { ...p, steerAngle, front, rear }
      const { grips } = draw(frame, hubs(frame, 0))
      root.updateMatrixWorld()
      for (const [i, hand] of hands.entries()) {
        const side = i * 2 - 1
        placeGlove(hand, grips.hands[i], grips.orientation, side)
        hand.updateMatrixWorld()
        // Probe the brake blade and the curled finger from opposite
        // ends of a 70 mm segment through the contact patch.
        const dir = new Vector3(0, 0, 1).applyQuaternion(grips.orientation)
        const start = new Vector3(-side * .035, -.037, -.11).applyQuaternion(grips.orientation).add(grips.hands[i])
        const end = start.clone().addScaledVector(dir, .07)
        const blade = new Raycaster(start, dir, 0, .07).intersectObject(root, true)[0]
        const pad = new Raycaster(end, dir.negate(), 0, .07).intersectObject(hand, false)[0]
        assert.ok(blade && pad)
        const depth = .07 - blade.distance - pad.distance
        assert.ok(depth > 0 && depth < .002, `lever engagement ${depth * 1000} mm`)
      }
    }
  }
})

test('kit picks up more dust in a skid, holds in the air and clears on reset', async () => {
  const p = pose(new Run(await Ground.create(), { ...DEFAULTS }).bike)
  p.speed = 14
  p.contacts.rear.touching = true
  const rolling = kitDust(0, p, 0, DT, false)
  const skid = kitDust(0, p, 1, DT, false)
  assert.ok(skid > rolling && rolling > 0)
  assert.equal(kitDust(skid, p, 1, 0, false), skid)
  assert.equal(kitDust(skid, { ...p, speed: 0 }, 1, DT, false), skid)
  assert.equal(kitDust(1, p, 1, DT, false), 1)
  p.contacts.rear.touching = false
  assert.equal(kitDust(skid, p, 1, DT, false), skid)
  assert.equal(kitDust(skid, p, 0, 0, true), 0)
})

test('wheel exposure depends on the rotation of each axle over a physics tick', async () => {
  const p = pose(new Run(await Ground.create(), { ...DEFAULTS }).bike)
  const root = new Group()
  const draw = downhill(root)
  const hubs = wheelHubs()
  const wires: Mesh[] = []
  root.traverse(part => {
    if (part instanceof Mesh && part.geometry.hasAttribute('spokeAxis')) wires.push(part)
  })
  assert.equal(wires.length, 2)
  const sweep = (front: boolean) => {
    const wire = wires.find(w => (w.parent!.position.z < 0) === front)
    assert.ok(wire?.material instanceof ShaderMaterial)
    return wire.material.uniforms.sweep.value
  }
  const rolling = { ...p, rotation: 0.9, rearRotation: 0.5 }
  const braking = { ...rolling, rotation: 1.8 }
  draw(interpolate(p, rolling, 0.5), hubs(p, 0))
  assert.ok(sweep(true) > sweep(false) && sweep(false) > 0)
  const front = sweep(true)
  for (const alpha of [0, 0.5, 1]) {
    draw(interpolate(rolling, braking, alpha), hubs(p, 0))
    assert.equal(sweep(true), front)
    assert.equal(sweep(false), 0)
  }
  draw(p, hubs(p, 0))
  assert.equal(sweep(true), 0)
  assert.equal(sweep(false), 0)
})

test('small garden chips cast a local contact shadow between texels on both strip sizes', () => {
  const darkness = []
  for (const limit of [4096, 8192]) {
    const { texture, chip } = vergeShadows(limit)
    const { width, height, data } = texture.image
    assert.equal(height, limit)
    assert.ok(data)
    // Put the smallest chip on a corner shared by four texels.
    const j = Math.round((178 * texture.repeat.y + texture.offset.y) * height)
    const s = (j / height - texture.offset.y) / texture.repeat.y
    chip(0, s, .024)
    const center = j * width + width / 2
    for (const delta of [-width - 1, -width, -1, 0]) assert.ok(data[center + delta] < 255)
    for (const delta of [-2, 1, -2 * width, width]) assert.equal(data[center + delta], 255)
    darkness.push(255 - data[center])
  }
  // A larger texel covers more bare dirt around the same small fragment.
  assert.ok(darkness[0] < darkness[1])
})

test('rendered tire follows the contact plane within the remaining suspension stroke', () => {
  const up = new Vector3(0, 1, 0)
  const point = new Vector3(0, 0, 0.62)
  const offset = (y: number) => tireOffset(point.setY(y), up, point.z, 0, 0.05)
  assert.equal(offset(0), 0)
  assert.ok(Math.abs(offset(0.091) - 0.091) < 1e-9)
  assert.ok(Math.abs(offset(-0.04) + 0.04) < 1e-9)
  assert.equal(offset(-0.15), -0.05)
  assert.equal(offset(0.3), TRAVEL - 0.05)
})

test('steering changes which part of the tread supports a leaned front tire', () => {
  const point = new Vector3(0, 0, -0.62)
  const n = new Vector3(0.6, 0.8, 0)
  // At this camber the outer lug reaches below the centerline.
  const shoulder = (0.355 * 0.8 + 0.026 * 0.6) / 0.8 - 0.365
  assert.ok(Math.abs(tireOffset(point, n, point.z, 0, 0.05) - shoulder) < 1e-9)
  const steered = tireOffset(point, n, point.z, 0.2, 0.05)
  assert.ok(steered > shoulder)
  assert.equal(tireOffset(point, n, point.z, -0.2, 0.05), steered)
  assert.equal(tireOffset(point, new Vector3(1, 0, 0), point.z, 0, 0.05), 0)
})

test('spray and shadows follow the drawn frame between ground probes', async () => {
  const run = new Run(await Ground.create(), { ...DEFAULTS })
  for (let tick = 1; tick < 110; tick++) run.tick(ride(tick), tick * DT)
  const a = pose(run.bike)
  run.tick(ride(110), 110 * DT)
  const b = pose(run.bike)
  const mid = interpolate(a, b, .5)
  for (const end of ['front', 'rear'] as const) {
    const start = a.contacts[end], finish = b.contacts[end]
    assert.ok(start.touching && finish.touching)
    assert.ok(start.point.distanceTo(finish.point) > .1)
    assert.deepEqual(mid.contacts[end].point, start.point.clone().lerp(finish.point, .5))
    assert.ok(Math.abs(mid.contacts[end].normal.length() - 1) < 1e-6)
    assert.notEqual(mid.contacts[end].point, run.bike[end].point)
  }
  const lift = { ...b, contacts: { ...b.contacts, rear: { ...b.contacts.rear, touching: false } } }
  assert.equal(interpolate(a, lift, 0).contacts.rear.touching, true)
  assert.equal(interpolate(a, lift, 1).contacts.rear.touching, false)
})

test('tire clears a rock before landing and blends compression without reaching into a gap', async () => {
  const p = pose(new Run(await Ground.create(), { ...DEFAULTS }).bike)
  const hubs = wheelHubs()
  const frame = (height: number, touching: boolean) => ({
    ...p, position: new Vector3(), axlePitch: 0, rear: 0.05,
    contacts: { ...p.contacts, rear: {
      point: new Vector3(0, height, 0.62), normal: new Vector3(0, 1, 0), touching,
    } },
  })
  const air = frame(-3, false)
  const landing = frame(0.09, true)
  assert.equal(hubs(air, 0)[1].y, 0.365)
  assert.ok(Math.abs(hubs(frame(0.08, false), 0)[1].y - 0.445) < 1e-9)
  for (const alpha of [0, 0.25, 0.5, 0.75, 1]) {
    const down = hubs(interpolate(air, landing, alpha), 0)[1].y
    const up = hubs(interpolate(landing, air, 1 - alpha), 0)[1].y
    assert.ok(Math.abs(down - (0.365 + alpha * 0.09)) < 1e-9)
    assert.ok(Math.abs(up - down) < 1e-9)
  }
})

test('rendered trail and recovery shoulders match every collision vertex and triangle', () => {
  assert.deepEqual(position.array.subarray(0, points.length), points)
  assert.deepEqual(faces.subarray(0, indices.length), indices)
  assert.equal(faces.length % 3, 0)
  assert.ok(faces.every(i => i < position.count))
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    assert.equal(attribute.count, position.count, name)
    assert.ok(attribute.array.every(Number.isFinite), 'Non-finite ' + name)
  }
})

test('gravel follows the longer outside arc without reversing at the shoulder or garden joins', () => {
  const uv = geometry.getAttribute('uv')
  const ground = geometry.getAttribute('ground')
  // Each triangle spans two stations. Keep the transverse texture
  // coordinates in the same order as the vertices on its shared row.
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2]
    const [left, right] = uv.getY(a) === uv.getY(b) ? [a, b] : uv.getY(b) === uv.getY(c) ? [b, c] : [a, c]
    assert.equal(uv.getY(left), uv.getY(right))
    const width = uv.getX(right) - uv.getX(left)
    assert.ok(width * (ground.getY(right) - ground.getY(left)) > 0)
  }
  for (const [i, row] of stations.entries()) {
    if (Math.abs(row.right.y) < .5) continue
    for (const side of [-1, 1]) {
      const v = i * lanes.length + lanes.indexOf(side * .8)
      const chord = Math.hypot(uv.getX(v), position.getY(v) - row.center.y)
      const span = Math.abs(ground.getY(v))
      // The same patch stretches along the outside and compresses on
      // the inside. Match it across the slope by varying texel density.
      assert.ok(side * row.right.y > 0 ? span < chord : span > chord)
    }
  }
})

test('both hillsides join the shoulder without painting a second riding line', () => {
  const uv = geometry.getAttribute('uv')
  const lane = geometry.getAttribute('trail')
  const left = new Set<number>(), right = new Set<number>()
  for (let i = indices.length; i < faces.length; i += 3) {
    const side = Math.sign(uv.getX(faces[i]))
    for (let j = i; j < i + 3; j++) {
      const v = faces[j]
      const s = uv.getY(v)
      // A sign change within a triangle interpolates through the packed lane.
      assert.ok(side * lane.getX(v) > 1, 'Hillside crosses the riding line at ' + s + ' m')
      if (v < points.length / 3) {
        assert.ok(Math.abs(side * uv.getX(v) - SHOULDER) < .0001)
        const seam = side < 0 ? left : right
        seam.add(s)
      } else {
        const { center, right } = station(s)
        const offset = (position.getX(v) - center.x) * right.x + (position.getZ(v) - center.z) * right.z
        assert.ok(side * offset > SHOULDER, 'Scenery inside the recovery shoulder at ' + s + ' m')
      }
    }
  }
  for (const { s } of stations) {
    assert.ok(left.has(s) && right.has(s), 'Missing shoulder join at ' + s + ' m')
  }
})
