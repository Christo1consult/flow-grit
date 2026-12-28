import assert from 'node:assert/strict'
import test from 'node:test'
import { Triangle, Vector3 } from 'three'
import { sequence } from '../src/view/forest-textures'
import { plant, sorrelRange } from '../src/view/verge-plants'

test('wood sorrel keeps all three leaflets attached to each buried stem through its fade', () => {
  const { geometry, drawCount } = plant(sequence(1402), 'sorrel')
  const { position, fadeEnd } = geometry.attributes
  const indices = geometry.index!
  const point = (i: number) => new Vector3().fromBufferAttribute(position, i)
  assert.equal(drawCount(sorrelRange - .1), indices.count)
  assert.ok(fadeEnd.array.every(v => v === sorrelRange))
  const stride = 4 + 3 * 10
  assert.equal(position.count, 7 * stride)
  for (let i = 0; i < position.count; i += stride) {
    assert.ok(point(i).y < -.2 && point(i + 1).y < -.2)
    const joint = point(i + 2).lerp(point(i + 3), .5)
    assert.ok(joint.y > 0 && joint.y < .5)
    for (const offset of [4, 14, 24]) assert.ok(joint.distanceTo(point(i + offset)) < 1e-6)
  }
  for (let i = 0; i < indices.count; i += 3) {
    const triangle = new Triangle(point(indices.getX(i)), point(indices.getX(i + 1)), point(indices.getX(i + 2)))
    assert.ok(triangle.getArea() > 0)
  }
})

test('fern and shrub leaves stay folded and rooted on the geometry that casts their shadow', () => {
  for (const habit of ['upright', 'spreading', 'compact', 'brush'] as const) {
    const { geometry, drawCount, shadowCount } = habit === 'brush'
      ? plant(sequence(4658), true)
      : plant(sequence(4658), 'fern', habit)
    const index = geometry.getIndex()!
    const positions = geometry.getAttribute('position')
    const vertex = (i: number) => new Vector3().fromBufferAttribute(positions, index.getX(i))
    assert.ok(drawCount(20) > shadowCount)
    assert.ok(drawCount(32) <= shadowCount)
    const support: Triangle[] = []
    for (let i = 0; i < shadowCount; i += 3) {
      support.push(new Triangle(vertex(i), vertex(i + 1), vertex(i + 2)))
    }
    const nearest = new Vector3()
    const stride = habit === 'brush' ? 12 : 6
    for (let i = shadowCount; i < index.count; i += stride) {
      const root = vertex(i)
      // The fern grows on the rib. Bush leaves start inside the stem.
      const tolerance = habit === 'brush' ? .005 : .00001
      assert.ok(support.some(face => face.closestPointToPoint(root, nearest).distanceTo(root) < tolerance))
      const a = new Triangle(root, vertex(i + 1), vertex(i + 2))
      const b = new Triangle(vertex(i + 3), vertex(i + 4), vertex(i + 5))
      assert.ok(a.getArea() > 0 && b.getArea() > 0)
      const fold = a.getNormal(new Vector3()).dot(b.getNormal(new Vector3()))
      assert.ok(fold > 0 && fold < .99)
    }
  }
})
