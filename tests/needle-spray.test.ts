import assert from 'node:assert/strict'
import test from 'node:test'
import { ArrayCamera, Color, Frustum, FrustumArray, InstancedMesh, Matrix4, PerspectiveCamera, Scene, Texture, Vector3 } from 'three'
import { closeNeedles } from '../src/view/close-needles'
import { needleSpray } from '../src/view/needle-spray'
import { tuftGeometry } from '../src/view/needle-tuft'

test('both mid-distance crowns spread folded shoots through space and sample only their own needles', () => {
  for (const fir of [false, true]) {
    const g = tuftGeometry(fir)
    const { position, uv } = g.attributes
    const point = (i: number) => new Vector3().fromBufferAttribute(position, i)
    assert.ok(g.boundingBox!.getSize(new Vector3()).y > .45)
    assert.equal(g.index!.count, 4 * 4 * 3)
    const axes: Vector3[] = []
    for (let i = 0; i < position.count; i += 6) {
      const base = point(i + 1)
      const axis = point(i + 4).sub(base).normalize()
      assert.ok(axis.z > .6 && axes.every(a => a.dot(axis) < .99))
      axes.push(axis)
      const left = point(i).sub(base).cross(axis).normalize()
      const right = base.sub(point(i + 2)).cross(axis).normalize()
      assert.ok(left.dot(right) > 0 && left.dot(right) < .99)
      for (let j = i; j < i + 6; j++) {
        assert.equal(Math.floor(uv.getX(j) * 2), Number(fir))
        assert.equal(Math.floor(uv.getY(j) * 2), Math.floor(uv.getY(i) * 2))
      }
    }
    assert.equal(axes.length, 4)
  }
})

function cameraAt(x: number, z: number, yaw = 0) {
  const camera = new PerspectiveCamera(70, 1, .06, 1400)
  camera.position.set(x, 2, z)
  camera.rotateY(yaw)
  camera.updateMatrixWorld()
  return camera
}

function frustumAt(x: number, z: number) {
  const camera = cameraAt(x, z)
  return new Frustum().setFromProjectionMatrix(camera.projectionMatrix.multiply(camera.matrixWorldInverse))
}

test('both folded tufts and individual blades stay at full detail far beyond the old cutoffs', () => {
  const detail = closeNeedles(), scene = new Scene(), map = new Texture()
  const start = new Vector3(0, 2, 0), end = new Vector3(0, 2, 1)
  detail.tuft(false, start, end, .7, new Color(), 1)
  detail.tip(false, start, end, .3, new Color(), 1, 3)
  detail.finish(scene, map)
  assert.equal(scene.children.length, 2)
  for (const z of [5, 20, 69, 140, 5]) {
    for (const cell of scene.children) {
      assert.ok(cell instanceof InstancedMesh)
      assert.ok(cell.intersectsFrustum(frustumAt(0, z)))
      assert.equal(cell.count, cell.material.map === map ? 1 : 3)
      assert.ok(cell.geometry.drawRange.count >= cell.geometry.index!.count)
    }
  }
})

test('a shoot behind a trunk returns in its original slot when the camera peeks around it', () => {
  const detail = closeNeedles(), scene = new Scene()
  detail.trunks.add(new Vector3(2, 0, 10), 25, 1, 0, 0, true)
  for (const x of [2, 6]) {
    detail.tip(false, new Vector3(x, 2, 0), new Vector3(x, 2, 1), .22, new Color(x, 1, 1), 1, 3)
  }
  detail.finish(scene, new Texture())
  const mesh = scene.children[0]
  assert.ok(mesh instanceof InstancedMesh)
  const matrices = mesh.instanceMatrix.array.slice(), colors = mesh.instanceColor!.array.slice()
  for (const x of [2, 7, 2, 7]) {
    detail.trunks.update(new Vector3(x, 2, 20))
    assert.ok(mesh.intersectsFrustum(frustumAt(x, 20)))
    const skipped = x === 2 ? 3 : 0
    assert.equal(mesh.count, 6 - skipped)
    assert.deepEqual(mesh.instanceMatrix.array.slice(0, mesh.count * 16), matrices.slice(skipped * 16))
    assert.deepEqual(mesh.instanceColor!.array.slice(0, mesh.count * 3), colors.slice(skipped * 3))
  }
})

test('a branch crossing the wide lens seam is drawn by both halves and survives a change of lens', () => {
  const scene = new Scene(), detail = closeNeedles()
  detail.tip(true, new Vector3(2, 2, 0), new Vector3(2, 2, 1), .6, new Color(), 1, 4)
  detail.finish(scene, new Texture())
  const cell = scene.children[0]
  for (const [x, mask] of [[10, 2], [2, 1], [-6, 4]]) {
    const halves = [1, -1].map(sign => cameraAt(x, 20, sign * 35 * Math.PI / 180))
    const wide = new FrustumArray().setFromArrayCamera(new ArrayCamera(halves))
    assert.ok(cell.intersectsFrustum(wide))
    assert.equal(cell.layers.mask, mask)
  }
  assert.ok(cell.intersectsFrustum(frustumAt(2, 20)))
  assert.equal(cell.layers.mask, 1)
})

test('nearby shoots stay rooted on the twig and reuse the same geometry across visible cells', () => {
  const detail = closeNeedles(), scene = new Scene()
  const start = new Vector3(2, 2, 2), end = new Vector3(3, 2.5, 2.5)
  const offset = new Vector3(30, 0, 0)
  for (const shift of [new Vector3(), offset]) {
    for (const fir of [true, false]) {
      detail.tip(fir, start.clone().add(shift), end.clone().add(shift), .4, new Color(), .8, 5)
    }
  }
  detail.finish(scene, new Texture())
  const cells = scene.children.filter((child): child is InstancedMesh => child instanceof InstancedMesh)
  assert.equal(new Set(cells.map(cell => cell.geometry)).size, 2)
  assert.equal(cells.length, 4)
  const matrix = new Matrix4(), origin = new Vector3()
  for (const shift of [new Vector3(), offset]) {
    const visible = cells.filter(cell => cell.intersectsFrustum(frustumAt(shift.x + 2, 10)))
    assert.equal(visible.length, 2)
    for (const cell of visible) {
      assert.equal(cell.count, 5)
      assert.equal(cell.castShadow, false)
      for (let i = 0; i < cell.count; i++) {
        cell.getMatrixAt(i, matrix)
        assert.ok(matrix.determinant() > 0)
        origin.setFromMatrixPosition(matrix).sub(shift)
        const t = origin.x - start.x
        assert.ok(t >= 0 && t <= 1)
        assert.ok(origin.distanceTo(start.clone().lerp(end, t)) < 1e-5)
        if (!i) assert.equal(t, 1)
      }
    }
  }
  assert.ok(cells.every(cell => !cell.intersectsFrustum(frustumAt(2, -10))))
})

test('terminal shoots grow forward, vary reproducibly and stay inside their culling bounds', () => {
  const depth = [0, 0]
  for (const fir of [false, true]) {
    const positions = (seed: number) => needleSpray(fir, seed).getAttribute('position').array
    assert.deepEqual(positions(7), positions(7))
    assert.notDeepEqual(positions(7), positions(8))
    for (let seed = 0; seed < 16; seed++) {
      const g = needleSpray(fir, seed)
      const box = g.boundingBox!, sphere = g.boundingSphere!
      const size = box.getSize(new Vector3())
      assert.ok(box.containsPoint(new Vector3()))
      assert.ok(size.x > .4 && size.x < .65 && size.y > .12)
      assert.ok(box.max.z > .9 && box.max.z < 1.05 && box.min.z > -.01)
      depth[Number(fir)] += size.y
      const vertex = new Vector3()
      const position = g.getAttribute('position')
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i)
        assert.ok(vertex.distanceTo(sphere.center) <= sphere.radius + 1e-6)
      }
    }
  }
  // Radial fir blades occupy more vertical space than the redwood ranks.
  assert.ok(depth[1] > depth[0] * 1.2)
})

test('needle folds and woody stems have consistent normals and bounded triangle cost', () => {
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3()
  for (const fir of [false, true]) {
    const g = needleSpray(fir, 719)
    const { position, normal, color } = g.attributes
    const faces = g.getIndex()!
    assert.equal(faces.count % 3, 0)
    assert.ok(faces.count > 0 && faces.count <= 320 * 3)
    assert.equal(normal.count, position.count)
    assert.equal(color.count, position.count)
    assert.ok(color.array.every(v => v >= 0 && v <= 1))
    let leafArea = 0, stemArea = 0
    for (let i = 0; i < faces.count; i += 3) {
      a.fromBufferAttribute(position, faces.getX(i))
      b.fromBufferAttribute(position, faces.getX(i + 1))
      c.fromBufferAttribute(position, faces.getX(i + 2))
      const face = b.sub(a).cross(c.sub(a))
      assert.ok(face.lengthSq() > 1e-12)
      const first = faces.getX(i)
      if (color.getY(first) > color.getX(first)) leafArea += face.length() * .5
      else stemArea += face.length() * .5
      for (let j = i; j < i + 3; j++) {
        n.fromBufferAttribute(normal, faces.getX(j))
        assert.ok(Math.abs(n.lengthSq() - 1) < 1e-6 && face.dot(n) > 0)
      }
    }
    // The first prototype looked bare up close. Guard against shrinking
    // the green blades or thickening the brown stem at the same mesh cost.
    assert.ok(leafArea > .28 && stemArea < leafArea * .2)
  }
})
