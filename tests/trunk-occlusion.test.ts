import assert from 'node:assert/strict'
import test from 'node:test'
import { Sphere, Vector3 } from 'three'
import { TrunkOcclusion } from '../src/view/trunk-occlusion'

const sphere = (x: number, y: number, z: number, r = .15) => new Sphere(new Vector3(x, y, z), r)

test('a trunk hides only shoots fully behind its wood and inside one silhouette', () => {
  const trunks = new TrunkOcclusion()
  trunks.add(new Vector3(0, 0, 10), 20, 1, 0, 0, true)
  trunks.update(new Vector3(0, 3, 0))
  assert.ok(trunks.hides(sphere(0, 3, 20)))
  assert.ok(trunks.hides(sphere(0, 18, 20)))
  assert.ok(!trunks.hides(sphere(0, 3, 5)))
  assert.ok(!trunks.hides(sphere(0, 3, 10.05)))
  assert.ok(!trunks.hides(sphere(0, 3, -20)))
  assert.ok(!trunks.hides(sphere(0, 3, 0)))
  // The center lies in shadow but a blade could reach outside it.
  for (const sign of [-1, 1]) {
    assert.ok(!trunks.hides(sphere(sign * 1.35, 3, 20)))
    assert.ok(!trunks.hides(sphere(sign * .97, 18, 20)))
  }
  assert.ok(!trunks.hides(sphere(0, -2.9, 20)))
  assert.ok(!trunks.hides(sphere(0, 24.1, 20)))
})

test('the angular index follows the eye through the wrap and clears abandoned views', () => {
  const trunks = new TrunkOcclusion()
  const base = new Vector3(-10, -52, -251)
  trunks.add(base, 24, 1.25, .019, -.018, true)
  for (let i = 0; i < 360; i++) {
    const angle = i * Math.PI / 180
    const offset = new Vector3(10 * Math.sin(angle), 0, 10 * Math.cos(angle))
    const middle = base.clone().add(new Vector3(0, 3, 0))
    const shoot = new Sphere(middle.clone().add(offset), .28)
    trunks.update(middle.clone().sub(offset))
    assert.ok(trunks.hides(shoot))
    trunks.update(middle.clone().add(offset))
    assert.ok(!trunks.hides(shoot))
  }
})

test('avoid clipping the blocker or looking through an open trunk end', () => {
  const trunks = new TrunkOcclusion()
  trunks.add(new Vector3(0, 0, 10), 20, 1, 0, 0, false)
  const shoot = sphere(0, 3, 20)
  trunks.update(new Vector3(0, 3, 0))
  assert.ok(trunks.hides(shoot))
  for (const eye of [new Vector3(0, 3, 8.3), new Vector3(0, 3, 10),
    new Vector3(0, 21, 0), new Vector3(0, -3, 0)]) {
    trunks.update(eye)
    assert.ok(!trunks.hides(shoot))
  }
})
