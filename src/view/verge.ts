import * as T from 'three'
import { foliageMaterial, foliageRange, plant, sorrelRange } from './verge-plants'
import { graniteMaterial, stoneBatch } from './verge-stone'

export type Placement = {
  at: T.Vector3, w: number, h: number, d: number, yaw: number, tint: T.Color, seed: number, bank?: T.Quaternion
}

// Distances in metres. Chips and short grasses rely on the ground stamps.
const ranges = {
  granite: { span: 24, cutoff: 118, shadow: 17 },
  gravel: { span: 22, cutoff: 53, shadow: 12 },
  chips: { span: 22, cutoff: 19, shadow: 0 },
  grass: { span: 22, cutoff: foliageRange, shadow: 0 },
  brush: { span: 22, cutoff: foliageRange, shadow: 9 },
  fern: { span: 16, cutoff: foliageRange, shadow: 12 },
  sorrel: { span: 10, cutoff: sorrelRange, shadow: 0 },
}
type Kind = keyof typeof ranges
type Group = { kind: Kind, bounds: T.Box3, mesh: T.Mesh, fullCount: number, plant?: ReturnType<typeof plant> }

function graniteDetail({ mesh, fullCount }: Group, detailed: boolean) {
  const g = mesh.geometry
  if (detailed) g.setDrawRange(0, fullCount)
  else g.setDrawRange(fullCount, g.index!.count - fullCount)
}

function randomSource(state: number) {
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function planting(sites: Placement[], source: T.BufferGeometry, material: T.Material) {
  // Share all vertex and index buffers. Each patch has its own draw range.
  const geometry = new T.BufferGeometry()
  geometry.attributes = source.attributes
  geometry.setIndex(source.index)
  const mesh = new T.InstancedMesh(geometry, material, sites.length)
  mesh.renderOrder = 1
  const matrix = new T.Matrix4(), scale = new T.Vector3()
  sites.forEach(({ at, w, h, d, yaw, tint, seed }, i) => {
    // In the undergrowth some crowns flatten and spread. Others reach
    // upright for light. Keep each root and its shadow in the same place.
    const habit = Math.sin(seed * 37)
    h *= .95 + habit * .21
    w *= .96 - habit * .12
    d *= .94 + .21 * Math.cos(seed * 19)
    matrix.makeRotationY(-yaw).scale(scale.set(w, h, d)).setPosition(at)
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, tint)
  })
  mesh.computeBoundingSphere()
  return mesh
}

export function verge(scene: T.Scene) {
  // Plant prototypes, verge variation and course layout use independent streams.
  const growing = randomSource(4658), random = randomSource(12099)
  const stone = graniteMaterial(), leaves = foliageMaterial(growing)
  const grass = plant(growing, false), brush = plant(growing, true)
  // Distinct growth habits can occur in the same colony. Each shares a
  // prototype across all bands, including the folded pinnae on its ribs.
  const ferns = [plant(growing, 'fern'), plant(growing, 'fern', 'spreading'), plant(growing, 'fern', 'compact')]
  const sorrel = plant(growing, 'sorrel')
  const crown = (seed: number) => Math.floor(seed * ferns.length)
  const sites = new Map<Kind, Map<number, Placement[]>>()
  const groups: Group[] = []

  return {
    add(position: T.Vector3, w: number, h: number, d: number, color: string, yaw: number,
      shape: 'rock' | 'grass' | 'fern' | 'sorrel', bank?: T.Quaternion) {
      const at = position.clone(), tint = new T.Color(color)
      const seed = random()
      let kind: Kind
      if (shape !== 'rock') {
        // Ferns form colonies. Keep some woody stems between them and
        // let thin grasses take over as the soil dries near the trail.
        const patch = Math.sin(at.x * .61 + at.z * .37) + Math.cos(at.z * .52)
        const wide = w > h * 1.56
        if (shape === 'sorrel') {
          kind = 'sorrel'
          tint.lerp(new T.Color('#577c42'), .6 * seed)
        } else if (shape === 'fern' || (wide && patch + seed * 1.68 > .43)) {
          kind = 'fern'
          const shade = patch + .91 * Math.sin(seed * 27)
          tint.lerp(new T.Color(shade > 1.3 ? '#7d946b' : shade > -.7 ? '#929e5e' : '#aba764'), .88)
        } else if (wide || (h > .17 && patch + seed * 2 > 2.33)) {
          kind = 'brush'
          tint.lerp(new T.Color(patch > -.9 ? '#809566' : '#93935b'), .86)
        } else {
          kind = 'grass'
          tint.lerp(new T.Color(patch > -.6 ? '#939b66' : '#b69d72'), .82)
        }
        tint.multiplyScalar(.71 + .74 * random())
      } else if (w > .38) {
        kind = 'granite'
        tint.lerp(new T.Color(Math.sin(seed * 29) < 0 ? '#bab9b9' : '#bfae9d'), .66)
        tint.multiplyScalar(.48 + random() * .6)
      } else {
        kind = w < .135 ? 'chips' : 'gravel'
        if (kind === 'chips') tint.lerp(new T.Color('#ae9b8b'), .46)
        if (seed > .74) tint.lerp(new T.Color('#a29d97'), .58)
        tint.multiplyScalar(.46 + random() * .61)
      }
      // Group by world position, including garden chips added out of order.
      // Each half of the wide lens can cull the static batches independently.
      const band = Math.floor(at.z / ranges[kind].span)
      const cell = kind === 'fern' ? band * ferns.length + crown(seed) : band
      if (!sites.has(kind)) sites.set(kind, new Map())
      const row = sites.get(kind)!
      if (!row.has(cell)) row.set(cell, [])
      row.get(cell)!.push({ at, w, h, d, yaw, tint, seed, bank })
    },
    finish() {
      for (const [kind, bands] of sites) {
        for (const items of bands.values()) {
          let foliage: ReturnType<typeof plant> | undefined, mesh: T.Mesh
          if (kind === 'grass' || kind === 'brush' || kind === 'fern' || kind === 'sorrel') {
            foliage = kind === 'fern' ? ferns[crown(items[0].seed)] : { grass, brush, sorrel }[kind]
            mesh = planting(items, foliage.geometry, leaves)
          } else {
            mesh = new T.Mesh(stoneBatch(items, kind), stone)
          }
          const bounds = new T.Box3()
          for (const site of items) bounds.expandByPoint(site.at)
          mesh.receiveShadow = true
          const group = { kind, bounds, mesh, fullCount: mesh.geometry.drawRange.count, plant: foliage }
          if (kind === 'granite') {
            // Only close rocks cast. Keep their fractures in the shadow
            // map at a quarter of the triangles, then restore the full rim.
            mesh.onBeforeShadow = () => graniteDetail(group, false)
            mesh.onAfterShadow = () => graniteDetail(group, true)
          } else if (foliage && ranges[kind].shadow > 0) {
            // The folded leaves sit on the established canopy. Reuse the
            // wider sprays for shadows without rendering every leaflet again.
            const shadowCount = foliage.shadowCount
            mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, Math.min(shadowCount, group.fullCount))
            mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, group.fullCount)
          }
          scene.add(mesh)
          groups.push(group)
        }
      }
      sites.clear()
    },
    update(eye: T.Vector3) {
      for (const group of groups) {
        const { kind, bounds, mesh } = group
        const distance = bounds.distanceToPoint(eye)
        mesh.visible = distance < ranges[kind].cutoff
        mesh.castShadow = distance < ranges[kind].shadow
        if (!mesh.visible) continue
        if (group.plant) {
          group.fullCount = group.plant.drawCount(distance)
          mesh.geometry.setDrawRange(0, group.fullCount)
        }
        if (kind === 'granite') graniteDetail(group, distance < 24)
      }
    },
  }
}
