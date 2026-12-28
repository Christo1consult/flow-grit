import * as T from 'three'
import type { Bike } from '../sim/bike'
import type { WheelContact } from './rider'

// Both halves of the wide lens share an eye. Build the quads in world space
// so a wisp can straddle the seam without either half clipping its centre.
const vertexShader = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  attribute vec3 center, wake;
  attribute vec4 surface, plume;
  uniform float focal;
  varying vec2 vLocal;
  varying vec4 vDust;
  varying vec3 vFace;
  varying float vHeight;

  void main() {
    vec3 ray = cameraPosition - center;
    float distanceToEye = length(ray);
    if (distanceToEye <= .8) {
      gl_Position = vec4(2., 2., 2., 1.);
      return;
    }
    vec3 eye = ray / distanceToEye;
    vec3 axis = wake - eye * dot(wake, eye);
    float speed = length(axis);
    if (speed < .01) axis = cross(eye, abs(eye.y) < .9 ? vec3(0.,1.,0.) : vec3(1.,0.,0.));
    axis = normalize(axis);
    vec3 side = cross(eye, axis);

    // Signed radius distinguishes tumbling grit from expanding fines.
    bool mist = plume.x > 0.;
    float radius = abs(plume.x);
    float angle = (plume.z - .5) * (mist ? .95 + 4. * plume.w : 1.2 + 13. * plume.w);
    float c = cos(angle), s = sin(angle);
    float width = mist ? radius * (.43 + .45 * plume.z) : max(radius, .75 * distanceToEye / focal);
    float span = mist ? radius * 1.24 : width + min(1.6 * width, speed * .0014);
    vec3 u = (axis*c + side*s) * position.x;
    vec3 v = (side*c - axis*s) * position.y;
    vec3 offset = u * span + v * width;
    vec4 worldPosition = vec4(center + offset, 1.);
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>

    vLocal = position.xy;
    // A convex face catches a narrow highlight on the sunward side of a chip.
    vFace = mat3(viewMatrix) * (mist ? offset / span : u + v + eye * .48);
    vDust = plume;
    vDust.y *= smoothstep(.80, 1.45, distanceToEye);
    vHeight = (surface.w + dot(offset, surface.xyz)) / radius;
  }
`

const fragmentShader = /* glsl */ `
  #include <common>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  uniform sampler2D turbulence;
  varying vec2 vLocal;
  varying vec4 vDust;
  varying vec3 vFace;
  varying float vHeight;

  void main() {
    vec2 p = vLocal;
    float seed = vDust.z;
    float alpha = vDust.y;
    bool mist = vDust.x > 0.;
    if (mist) {
      // Reject the buried half and clear corners before sampling any noise.
      alpha *= 1.72 * smoothstep(-.02, .45, vHeight) * (1. - smoothstep(.60, 1., dot(p,p)));
      if (alpha < .004) discard;
      // Advect soft folds at three scales in the expanding particle's frame.
      vec2 uv = p * vec2(.041, .037) + seed * vec2(2.63, 5.71);
      vec2 curl = texture2D(turbulence, uv + vec2(vDust.w * .06, 0.)).rg - .5;
      vec2 q = p + .69 * curl;
      float eddies = texture2D(turbulence, uv * 3.4 + .081 * curl).r;
      float grain = texture2D(turbulence, uv * 8.7 + .033 * curl).g;
      alpha *= 1. - smoothstep(.01, .97, dot(q,q));
      alpha *= smoothstep(.09, .83, eddies * .68 + grain * .32);
    } else {
      p.x += (seed - .5) * p.y * .8;
      vec2 cut = abs(p);
      float edge = max(.90 * cut.x + .29 * cut.y, .75 * cut.y + .38 * cut.x);
      edge = max(edge, .71 * abs(p.x - p.y));
      alpha *= 1. - smoothstep(.42, .97, max(edge, max(abs(vLocal.x), abs(vLocal.y))));
    }
    if (alpha < .004) discard;

    vec3 face = mist ? vFace : normalize(vFace);
    vec3 sky = vec3(.65);
    #if NUM_HEMI_LIGHTS > 0
      float up = mist ? .65 : .5 + .5 * dot(face, hemisphereLights[0].direction);
      sky = mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, up);
    #endif
    vec3 sun = vec3(0.);
    float facing = 0.;
    #if NUM_DIR_LIGHTS > 0
      sun = directionalLights[0].color * getShadowMask();
      facing = dot(face, directionalLights[0].direction);
    #endif
    vec3 color;
    if (mist) {
      // Darker at the patch, pale where fine particles separate and catch light.
      float lift = smoothstep(0., .1, vDust.w + .03 * vHeight);
      vec3 soil = mix(vec3(.84, .59, .36), vec3(1.08, .91, .67), lift);
      color = soil * (sky * .74 + sun * (.23 + .1 * facing));
    } else {
      color = vec3(.108, .055, .029) * (.53 + seed) * (sky * .46 + sun * .31 * max(0., facing));
    }
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`

export function dust(scene: T.Scene) {
  // Private repeatable variation. Restarting the ride replays the same spray.
  let seed = 1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const noise = Uint8Array.from({ length: 64 * 64 * 2 }, () => random() * 256)
  const initialSeed = seed
  const turbulence = new T.DataTexture(noise, 64, 64, T.RGFormat)
  turbulence.wrapS = turbulence.wrapT = T.RepeatWrapping
  turbulence.minFilter = turbulence.magFilter = T.LinearFilter
  turbulence.needsUpdate = true

  // At most 440 births/s for 270 ms, in one batch for both kinds.
  const count = 120, maxLife = .27, clearance = .018
  const data = new T.InstancedInterleavedBuffer(new Float32Array(count * 14), 14).setUsage(T.DynamicDrawUsage)
  const center = new T.InterleavedBufferAttribute(data, 3, 0)
  const wake = new T.InterleavedBufferAttribute(data, 3, 3)
  const surface = new T.InterleavedBufferAttribute(data, 4, 6)
  const plume = new T.InterleavedBufferAttribute(data, 4, 10)
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3))
  geometry.setIndex([0,1,2, 0,2,3])
  geometry.setAttribute('center', center)
  geometry.setAttribute('wake', wake)
  geometry.setAttribute('surface', surface)
  geometry.setAttribute('plume', plume)
  geometry.instanceCount = 0
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, lights: true, vertexShader, fragmentShader,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), turbulence: { value: turbulence }, focal: { value: 1 } },
  })
  const spray = new T.Mesh(geometry, material)
  spray.frustumCulled = false
  spray.receiveShadow = true
  spray.renderOrder = 1
  scene.add(spray)

  const pool = Array.from({ length: count }, (_, i) => ({
    origin: new T.Vector3(), velocity: new T.Vector3(), travel: new T.Vector3(), normal: new T.Vector3(),
    born: -Infinity, mist: i % 3 === 0, size: 0, growth: 0, opacity: 0, variation: 0, life: 0,
  }))
  let cursor = 0, remainder = 0, time = 0
  let spraying = false
  const previous = new T.Vector3(), along = new T.Vector3(), across = new T.Vector3()
  return (bike: Bike, dt: number, snap: boolean, focal: number, rear: WheelContact = bike.rear) => {
    material.uniforms.focal.value = Math.max(1, focal)
    if (snap) {
      seed = initialSeed
      cursor = remainder = time = 0
      spraying = false
      for (const grain of pool) grain.born = -Infinity
      geometry.instanceCount = 0
      return
    }
    if (dt <= 0) return
    const { speed, yaw, slipAngle, rearSkid } = bike
    const step = Math.min(dt, 0.075)
    time += step
    // Read the onset of a slide early, but keep the full low-speed fade.
    const contact = bike.grounded && bike.rear.touching && rear.touching
    const strength = contact ? Math.sqrt(rearSkid) * T.MathUtils.smoothstep(speed, 2, 9) : 0
    if (strength > 0) {
      const loose = (1 - bike.rear.firmness) * 0.5
      const emitted = step * strength * (120 + strength * (180 + 140 * loose))
      // A fresh skid has one confirmed patch. Limit the initial burst to a
      // pair so a slow frame cannot stack a whole plume at that one point.
      remainder += spraying ? emitted : Math.min(2, emitted)
      // The rear slides opposite the nose's yaw offset. Throw soil in that
      // direction along the bank, with a symmetric fan on a straight skid.
      along.set(Math.sin(yaw), 0, -Math.cos(yaw)).projectOnPlane(rear.normal).normalize()
      across.crossVectors(along, rear.normal)
      const lateral = T.MathUtils.clamp(-speed * Math.sin(slipAngle), -6, 6)
      while (remainder >= 1) {
        remainder--
        const grain = pool[cursor]
        const { mist } = grain
        cursor = (cursor + 1) % count
        // Spread births between known patches. Backdating the first burst on
        // landing would advance the chips past the tire before it touched.
        const fractionBack = spraying ? remainder / emitted : 0
        grain.born = time - step * fractionBack
        grain.origin.lerpVectors(rear.point, previous, fractionBack).addScaledVector(rear.normal, clearance)
        grain.normal.copy(rear.normal)
        grain.variation = random()
        grain.life = mist ? maxLife - .06 * random() : .13 + .09 * random()
        grain.size = mist ? .09 + .075 * random() : .005 + .017 * random() ** 2 * strength
        grain.growth = (2.5 + 1.9 * grain.variation) * Math.min(1, speed / 10)
        grain.opacity = strength * (mist ? (.17 + .14 * loose) * (.68 + .67 * random()) : .98)
        const scatter = (random() - .5) * (1 + 5 * rearSkid)
        const lift = .62 + random() * (mist ? 1.3 : 2.65) * strength
        const carry = mist ? .03 + random() * .27 : .13 + random() * .41 * rearSkid
        grain.velocity.copy(rear.normal).multiplyScalar(lift)
          .addScaledVector(across, lateral * (1 + random() * 1.04) + scatter)
          .addScaledVector(along, speed * carry)
        grain.travel.copy(along).multiplyScalar(speed)
      }
      previous.copy(rear.point)
    } else {
      remainder = 0
    }
    spraying = strength > 0
    let n = 0
    // Newest first. Older particles trail closer to the chase eye.
    for (let i = 1; i <= count; i++) {
      const grain = pool[(cursor + count - i) % count]
      const { mist, origin, velocity, normal, travel } = grain
      const age = time - grain.born
      if (age >= maxLife) break
      if (age >= grain.life) continue
      // Air drag slows the fines as they billow. Clods keep their launch
      // velocity under gravity until they meet the local contact plane.
      const drag = mist ? 1 / (1 + 3.5 * age) : 1
      const drift = age * drag
      const gravity = mist ? 2 : 9.81
      const drop = .5 * gravity * age * age
      const height = clearance + velocity.dot(normal) * drift - drop * normal.y
      if (height <= 0) continue
      const fade = 1 - T.MathUtils.smoothstep(age / grain.life, mist ? .1 : .48, 1)
      const radius = mist ? grain.size + age * grain.growth : -grain.size
      const alpha = grain.opacity * fade / (mist ? 1 + 4.5 * age : 1)
      if (alpha < .002) continue
      center.setXYZ(n, origin.x + velocity.x * drift, origin.y + velocity.y * drift - drop, origin.z + velocity.z * drift)
      const rate = drag * drag // derivative of drift with respect to age
      wake.setXYZ(n, velocity.x * rate - travel.x, velocity.y * rate - travel.y - gravity * age, velocity.z * rate - travel.z)
      surface.setXYZW(n, normal.x, normal.y, normal.z, height)
      plume.setXYZW(n++, radius, alpha, grain.variation, age)
    }
    geometry.instanceCount = n
    if (n) data.needsUpdate = true
  }
}
