import * as T from 'three'

// One small, repeatable timber sample for the rough-sawn stakes, lintel
// supports and gully boards. Grain follows the long axis of each piece.
function timber() {
  const w = 192, h = 512
  const pixels = new Uint8Array(w * h * 4)
  let seed = 90212
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const fibers = Float32Array.from({ length: w }, () => random())
  for (let y = 0; y < h; y++) {
    const t = y / h * 2 * Math.PI
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const split = Math.cos(t + 2 * Math.sin(t) + x * .11)
      const knot = (x - 67) ** 2 + (y - 226) ** 2 * .45
      const u = x + 2.3 * Math.sin(t) + split + 19 * Math.exp(-knot * .003)
      const grain = fibers[(Math.floor(u) + w) % w]
      const ring = Math.sin(.76 * u + .5 * Math.sin(u * .28))
      const cut = Math.max(0, -ring - .74) * .82 + (grain > .95 ? .2 : 0)
      const value = 183 + 44 * grain + 47 * random() - 240 * cut - 85 * Math.exp(-knot * .019)
      pixels[i] = Math.max(0, Math.min(255, value))
      pixels[i + 1] = pixels[i] * (.92 + .08 * grain)
      pixels[i + 2] = pixels[i] * (.84 + .16 * grain)
      pixels[i + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, w, h)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// The course batches warning stakes and round gate timbers separately.
// Short reflective sleeves stay bright even when a trunk shades the trail.
export class Posts {
  private batches = { box: [] as T.Matrix4[], trunk: [] as T.Matrix4[] }
  private colors = { box: [] as T.Color[], trunk: [] as T.Color[] }
  private wood = timber()

  add(point: T.Vector3, w: number, h: number, d: number, tint: string, yaw = 0, shape: 'box'|'trunk' = 'box') {
    const matrix = new T.Matrix4().makeRotationY(-yaw)
    matrix.scale(new T.Vector3(w, h, d)).setPosition(point)
    this.batches[shape].push(matrix)
    this.colors[shape].push(new T.Color(tint).multiplyScalar(h < .3 ? 1.42 : 1.13))
  }

  finish(scene: T.Scene) {
    const material = new T.MeshStandardMaterial({ map: this.wood, roughness: .87, bumpMap: this.wood, bumpScale: .003 })
    for (const shape of ['box','trunk'] as const) {
      const geometry = shape === 'box' ? new T.BoxGeometry() : new T.CylinderGeometry(.85, 1, 1, 14)
      const mesh = new T.InstancedMesh(geometry, material, this.batches[shape].length)
      this.batches[shape].forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, this.colors[shape][i])
      })
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
  }

  // Paint and timber are a single draw. Wear through the pigment with the
  // same physical grit as the underlying dirt, anchored in world metres.
  markings(geometry: T.BufferGeometry, sand: T.Texture) {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    material.onBeforeCompile = shader => {
      shader.uniforms.grit = { value: sand }
      shader.uniforms.timber = { value: this.wood }
      shader.vertexShader = 'varying vec3 trailPoint;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntrailPoint = position;')
      shader.fragmentShader = 'varying vec3 trailPoint; uniform sampler2D grit, timber;\n' + shader.fragmentShader
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          vec3 gravel = texture2D(grit, trailPoint.xz * .68).rgb;
          vec3 fibers = texture2D(timber, vec2(trailPoint.y * 2.4, trailPoint.x * .48)).rgb;
          float plank = 1. - smoothstep(.1, .62, abs(normalize(cross(dFdx(trailPoint),dFdy(trailPoint))).y));
          float coverage = smoothstep(.045, .25, gravel.g);
          vec3 chalk = diffuseColor.rgb * (.78 + .7 * gravel.r);
          chalk = mix(chalk, gravel * vec3(.50,.32,.18), .34 * (1. - coverage));
          diffuseColor.rgb = mix(chalk, fibers * diffuseColor.rgb, plank);
        `)
    }
    const mesh = new T.Mesh(geometry, material)
    mesh.receiveShadow = true
    return mesh
  }
}
