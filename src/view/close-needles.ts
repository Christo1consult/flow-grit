import * as T from 'three'
import { ForestCell } from './forest-cell'
import { TrunkOcclusion } from './trunk-occlusion'
import { stations } from '../tracks/track'
import { sequence } from './forest-textures'
import { needleSpray } from './needle-spray'
import { tuftGeometry, tuftMaterial } from './needle-tuft'

const trailMargin = 16
const up = new T.Vector3(0, 1, 0)

// Index the swept area along the descent once. Test the actual fork tip:
// boughs in the second row can reach closer than ones on the rim.
const path = new Map<number, T.Vector3[]>()
for (let i = 0; i < stations.length; i += 4) {
  const p = stations[i].point(0, 1.8)
  for (let b = Math.floor((p.z - trailMargin) / 6); b <= Math.floor((p.z + trailMargin) / 6); b++) {
    if (!path.has(b)) path.set(b, [])
    path.get(b)!.push(p)
  }
}

export function trailRange(tip: T.Vector3) {
  let d = trailMargin ** 2
  const points = path.get(Math.floor(tip.z / 6))
  if (points) for (const p of points) d = Math.min(d, tip.distanceToSquared(p))
  return Math.sqrt(d)
}

// All terminal growth shares two small indexed meshes. Keep the trees'
// normal shadow silhouettes and receive light on the individual blades.
function leafMaterial() {
  const material = new T.MeshLambertMaterial({
    vertexColors: true, side: T.DoubleSide,
  })
  material.onBeforeCompile = shader => {
    // Most needles cover only some of the MSAA samples. Sampling outside
    // a tiny triangle can extrapolate its colors to pure black or white.
    for (const channel of ['color', 'normal'] as const) {
      const a = `${channel}_pars_vertex` as const, b = `${channel}_pars_fragment` as const
      shader.vertexShader = shader.vertexShader.replace(`#include <${a}>`,
        T.ShaderChunk[a].replace('varying vec', 'centroid varying vec'))
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${b}>`,
        T.ShaderChunk[b].replace('varying vec', 'centroid varying vec'))
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        // Limit bright outliers on very thin, partially covered blades.
        diffuseColor.rgb = clamp(diffuseColor.rgb, vec3(.012,.016,.008), vec3(.19,.25,.105));
      `)
      .replace('#include <fog_fragment>', `
        #include <fog_fragment>
        // Use the same atmospheric fill as the bough under the blades.
        float veil = smoothstep(3., 39., length(vViewPosition));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.132,.184,.163), veil * .28);
      `)
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        #if NUM_DIR_LIGHTS == 1
          // A little sun passes through the folded blade to the shaded side.
          reflectedLight.indirectDiffuse *= vec3(1.02, 1.09, 1.);
          reflectedLight.directDiffuse *= .58;
          float backlight = max(0., -dot(geometryNormal, directLight.direction));
          reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb)
            * vec3(.24, .26, .13) * backlight;
        #endif
      `)
  }
  return material
}

type Cluster = { fir: boolean, tuft: boolean, matrices: number[], colors: number[] }

// Test the whole shoot, including its longest needles. Keep an immutable
// source so revealed shoots return in exactly their original order.
class Sprigs extends ForestCell {
  private readonly matrices: Float32Array
  private readonly colors: Float32Array
  private readonly slots = new Uint32Array(this.count)
  private readonly shoots: T.Sphere[] = []
  private readonly trunks: TrunkOcclusion

  constructor(shape: T.BufferGeometry, material: T.Material, cluster: Cluster, trunks: TrunkOcclusion) {
    super(shape, material, cluster.matrices.length / 16)
    this.trunks = trunks
    this.matrices = new Float32Array(cluster.matrices)
    this.colors = new Float32Array(cluster.colors)
    this.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.instanceMatrix.array.set(this.matrices)
    this.instanceColor = new T.InstancedBufferAttribute(this.colors.slice(), 3).setUsage(T.DynamicDrawUsage)
    const matrix = new T.Matrix4()
    for (let i = 0; i < this.count; i++) {
      this.slots[i] = i
      this.getMatrixAt(i, matrix)
      this.shoots.push(shape.boundingSphere!.clone().applyMatrix4(matrix))
    }
  }

  override intersectsFrustum(view: T.Frustum | T.FrustumArray) {
    if (!super.intersectsFrustum(view)) return false
    let n = 0, dirty = false
    for (let i = 0; i < this.shoots.length; i++) {
      const shoot = this.shoots[i]
      if (!view.intersectsSphere(shoot) || this.trunks.hides(shoot)) continue
      if (this.slots[n] !== i) {
        this.slots[n] = i
        const poses = this.instanceMatrix.array, colors = this.instanceColor!.array
        for (let j = 0; j < 16; j++) poses[n * 16 + j] = this.matrices[i * 16 + j]
        for (let j = 0; j < 3; j++) colors[n * 3 + j] = this.colors[i * 3 + j]
        dirty = true
      }
      n++
    }
    this.count = n
    if (dirty) {
      this.instanceMatrix.needsUpdate = true
      this.instanceColor!.needsUpdate = true
    }
    return n > 0
  }
}

export function closeNeedles() {
  const trunks = new TrunkOcclusion()
  const random = sequence(93761)
  const canopy = sequence(8521)
  const clusters = new Map<string, Cluster>()
  const shapes = [needleSpray(false, 872), needleSpray(true, 5234)]
  const tufts = [tuftGeometry(false), tuftGeometry(true)]
  const material = leafMaterial()
  let sprays: T.MeshLambertMaterial
  const side = new T.Vector3(), sky = new T.Vector3(), axis = new T.Vector3()
  const matrix = new T.Matrix4(), scale = new T.Vector3()
  const shade = new T.Color()

  function sprig(fir: boolean, origin: T.Vector3, direction: T.Vector3, length: number,
    tint: T.Color, light: number, tuft = false) {
    const roll = tuft ? canopy : random
    const span = tuft ? 22 : 7
    const cell = [Math.floor(origin.x / span), Math.floor(origin.y / span), Math.floor(origin.z / span), +fir, +tuft].join('/')
    let cluster = clusters.get(cell)
    if (!cluster) {
      cluster = { fir, tuft, matrices: [], colors: [] }
      clusters.set(cell, cluster)
    }
    axis.copy(direction).normalize()
    side.crossVectors(up, axis)
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0)
    side.normalize().applyAxisAngle(axis, (roll() - .5) * (fir ? 5 : 2.4))
    sky.crossVectors(axis, side)
    scale.set(.88 + .55 * roll(), .78 + .61 * roll(), 1).multiplyScalar(length)
    matrix.makeBasis(side, sky, axis).scale(scale).setPosition(origin)
    matrix.toArray(cluster.matrices, cluster.matrices.length)
    shade.copy(tint).multiplyScalar((.38 + light * .73) * (.8 + .37 * roll()))
      .toArray(cluster.colors, cluster.colors.length)
  }

  return {
    trunks,
    // The cluster and the individual needles share the same final stem.
    tuft(fir: boolean, start: T.Vector3, end: T.Vector3, size: number, tint: T.Color, light: number) {
      const origin = start.clone().lerp(end, .29 + .49 * canopy())
      const aim = end.clone().sub(start).normalize()
      aim.y += .05 + .23 * canopy()
      sprig(fir, origin, aim, size * (.79 + .4 * canopy()), tint, light, true)
    },
    // Spread individual shoots along the last section of a wooden fork.
    // The younger growth curves back toward the light at the tip.
    tip(fir: boolean, start: T.Vector3, end: T.Vector3, size: number, tint: T.Color, light: number, count: number) {
      const forward = end.clone().sub(start).normalize()
      const lateral = new T.Vector3().crossVectors(up, forward).normalize()
      const origin = new T.Vector3(), direction = new T.Vector3()
      for (let i = 0; i < count; i++) {
        const t = i ? (i - .86 + .66 * random()) / count : 1
        origin.lerpVectors(start, end, t)
        direction.copy(forward).multiplyScalar(.83 + .3 * t)
          .addScaledVector(lateral, i ? (i % 2 ? 1 : -1) * (.34 + .59 * random()) : .3 * random() - .15)
        direction.y += (t - .62) * .61 + (random() - .5) * .79
        sprig(fir, origin, direction, size * (.68 + .37 * random()), tint, light * (.69 + .39 * t))
      }
    },
    // Keep all the shoots with the branches that carry them. Each stand
    // shares both prototypes, but leaves the scene as a single unit.
    finish(branches: T.Object3D, map: T.Texture) {
      sprays ??= tuftMaterial(map)
      for (const cluster of clusters.values()) {
        const { fir, matrices, colors, tuft } = cluster
        const mesh = tuft ? new ForestCell(tufts[+fir], sprays, matrices.length / 16)
          : new Sprigs(shapes[+fir], material, cluster, trunks)
        if (tuft) {
          mesh.instanceMatrix.array.set(matrices)
          mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(colors), 3)
        }
        mesh.renderOrder = 2
        mesh.matrixAutoUpdate = false
        mesh.receiveShadow = true
        mesh.computeBoundingBox()
        mesh.computeBoundingSphere()
        branches.add(mesh)
      }
      clusters.clear()
    },
  }
}
