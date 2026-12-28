import * as T from 'three'
import type { Settings } from '../debug/preset'
import { halfWidth } from './chase'

// A perspective frustum cannot span 180°. Above 120°, render two adjacent
// views from the same eye. The Panini projection keeps vertical lines straight
// while fitting both side directions without shrinking the center to a point.
export function lensShape(fov: number) {
  const width = halfWidth(fov)
  if (fov <= 120) return { width, angle: 0, curve: 0 }
  const edge = T.MathUtils.degToRad(fov / 2)
  const curve = (Math.sin(edge) / width - Math.cos(edge)) / (1 - Math.cos(edge))
  return { width, angle: edge / 2, curve }
}

// Use the same intervals to integrate light at quarter resolution and
// stop it at the actual surface in each full-resolution lens sample.
const air = /* glsl */ `
  const float firstMetre = 2.;
  const float slice = 8.;
`

const fragmentShader = /* glsl */ `
  ${air}
  uniform sampler2D colorMap, depthMap, foreground;
  uniform vec2 extent, turn, clipRange;
  uniform float curve, exposure, area;
  uniform mat4 previousView, viewToSun;
  varying vec2 frame;

  float distanceAt(vec2 uv) {
    float z = texture2D(depthMap, uv).r;
    return clipRange.x / (1.0 - z * (1.0 - clipRange.x / clipRange.y));
  }

  // Integrate the lit part of each slice only up to the nearest surface.
  // Beyond the grove the distant ridges have their own aerial perspective.
  vec3 airPath(float metres) {
    float local = 1. - .8 * smoothstep(38., 110., metres);
    return local * clamp(metres - firstMetre - slice * vec3(0., 1., 2.), 0., slice);
  }

  // Sample opposite sides of a contact in projected metres. A flat plane
  // cancels at any grade. Ignore silhouettes and distant surfaces so the
  // bike cannot cast a dark halo against the sky or a far berm.
  float contact(vec2 uv, vec2 offset, float depth, float span) {
    // Depth uses nearest filtering. Offset by whole texels so both taps
    // stay symmetric on slopes as the wide projection moves between pixels.
    vec2 size = vec2(textureSize(depthMap, 0));
    offset = round(offset * size) / size;
    vec2 gap = (depth - vec2(distanceAt(uv + offset), distanceAt(uv - offset))) / span;
    float limit = max(abs(gap.x), abs(gap.y));
    vec2 slope = gap * inversesqrt(1. + gap * gap);
    return max(0., slope.x + slope.y - .13) * (1. - smoothstep(3., 6., limit));
  }

  void main() {
    vec2 p = frame * extent;
    // Invert p.x = sin(theta) / ((1-k) cos(theta) + k).
    float k = curve;
    float a = 1.0 - k;
    float d = (k + a * sqrt(1.0 + (1.0 - 2.0*k) * p.x*p.x)) / (1.0 + a*a * p.x*p.x);
    vec3 ray = vec3(d*p, -(d-k)/a);
    float side = frame.x < 0.0 ? -1.0 : 1.0;
    float s = side * turn.x, c = turn.y;
    float forward = -ray.z*c + ray.x*s;
    vec2 center = vec2(.5);
    vec2 scale = .5 / extent;
    if (k > 0.0) {
      center.x += side * .25;
      scale = vec2(.25*c / turn.x, .5*c / extent.y);
    }
    vec2 uv = center + scale * vec2(ray.x*c + ray.z*s, ray.y) / forward;
    vec3 color = texture2D(colorMap, uv).rgb;

    // Keep the rider and the line ahead sharp. Reproject this frame's depth
    // through the last eye pose so nearby dirt streaks more than distant peaks.
    // At mid-height the outer "area" fraction of the frame participates.
    // A soft ellipse leaves more detail around the rider and the next line.
    float radius = length(frame * vec2(1.0, .5));
    float mask = smoothstep(1.0-area, 1.0-area + .42, radius);
    float depth = distanceAt(uv);
    float rayScale = length(ray) / forward;
    vec3 path = airPath(depth * rayScale);
    if (exposure * mask > 0.0) {
      // Estimate a short search direction at a three-metre depth. A branch can
      // sweep across a gap during the shutter interval, even if that
      // pixel resolves entirely to sky at the end of the exposure.
      vec3 axis = (previousView * vec4(ray / forward, 0.)).xyz;
      vec3 eye = previousView[3].xyz;
      vec3 ref = axis + .32 * eye;
      vec2 trace = center + scale * vec2(ref.x*c + ref.z*s, ref.y) / max(.01, ref.x*s - ref.z*c) - uv;
      trace *= mask * exposure;
      trace *= .065 / max(.065, length(trace));
      // The 4x4 tiles store min(1, 2 / depth). Borrow motion from the
      // nearer silhouette in either direction, never its contact depth.
      float tile = texture2D(foreground, uv).r * .5;
      vec2 fwd = vec2(texture2D(foreground, uv + trace * .105).r,
                      texture2D(foreground, uv + trace * .38).r);
      vec2 back = vec2(texture2D(foreground, uv - trace * .105).r,
                       texture2D(foreground, uv - trace * .38).r);
      vec2 nearInv = .5 * max(fwd, back);
      float reach = max(nearInv.x, nearInv.y);
      float invDistance = max(1. / depth, tile);
      invDistance = max(invDistance, dot(nearInv, vec2(.57,.29)) + tile * .14);
      invDistance = max(invDistance, .73 * reach);
      vec3 old = axis + eye * invDistance;
      vec2 prior = center + scale * vec2(old.x*c + old.z*s, old.y) / max(.01, old.x*s - old.z*c);
      vec2 delta = (prior - uv) * (mask * exposure);
      delta *= .065 / max(.065, length(delta));
      // Distribute long streaks over subpixels to avoid repeated copies of
      // every sunlit needle. Keep shutter time and the sharp center intact.
      float jitter = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5;
      for (int i = 1; i < 17; ++i) {
        vec2 sampleUV = uv + delta * ((float(i) + jitter) / 16.0);
        color += texture2D(colorMap, sampleUV).rgb;
        // A sharp depth edge over a blurred crown leaves a dark cutout.
        // Accumulate air on the same shutter trace as the passing needles.
        if (i % 2 == 0) path += airPath(distanceAt(sampleUV) * rayScale);
      }
      color /= 17.0;
      path /= 9.;
    }
    if (depth < 12. && radius < 1.) {
      vec2 pitch = scale / depth;
      float shade = contact(uv, pitch * vec2(.036, .012), depth, .038)
                  + contact(uv, pitch * vec2(-.021, .063), depth, .066)
                  + contact(uv, pitch * vec2(.092, -.046), depth, .103)
                  + contact(uv, pitch * vec2(.078, .156), depth, .174);
      float fade = (1. - smoothstep(6., 12., depth)) * (1. - smoothstep(.45, 1., radius));
      color *= 1. - min(.43, shade * .14) * fade;
    }
    // Project the sun direction into this half of the lens. Filter along
    // each shaft to smooth the depth samples while keeping its sides crisp.
    vec3 sun = -vec3(viewToSun[0].z, viewToSun[1].z, viewToSun[2].z);
    float alongEye = sun.x * s - sun.z * c;
    vec2 slope = scale * vec2(sun.x*c + sun.z*s, sun.y) - (uv - center) * alongEye;
    vec2 tileSize = vec2(textureSize(foreground, 0));
    vec2 beam = slope * tileSize;
    beam /= max(.001, length(beam));
    vec2 along = beam / tileSize;
    vec2 across = vec2(-beam.y, beam.x) / tileSize;
    vec2 a1 = .6 * along + .53 * across;
    vec2 a2 = .6 * along - .53 * across;
    vec3 light = (texture2D(foreground, uv + a1).gba + texture2D(foreground, uv - a1).gba
                + texture2D(foreground, uv + a2).gba + texture2D(foreground, uv - a2).gba
                + texture2D(foreground, uv + 2.1 * along).gba
                + texture2D(foreground, uv - 2.1 * along).gba
                + texture2D(foreground, uv + 3.8 * along).gba
                + texture2D(foreground, uv - 3.8 * along).gba) / 8.;

    // Lift light streaming through a gap more than light in a wide clearing.
    // Apply the same surface cutoff to both, so trunks don't acquire a halo.
    vec2 width = across * (.033 * tileSize.y);
    vec2 inner = .62 * width + 1.6 * along;
    vec2 outer = 2.26 * width - 2.8 * along;
    vec3 surround = (texture2D(foreground, uv + inner).gba + texture2D(foreground, uv - inner).gba
                   + texture2D(foreground, uv + 1.32 * width).gba
                   + texture2D(foreground, uv - 1.32 * width).gba
                   + texture2D(foreground, uv + outer).gba + texture2D(foreground, uv - outer).gba) / 6.;
    // Preserve sunlight through narrow slots even if only a fraction of a
    // metre is lit. Let the effect recede when the surrounding air is bright.
    vec3 slots = max(vec3(0.), light - surround - .012) / (1. + 5. * surround);
    float mist = dot(path, vec3(1.));
    float shaft = dot(slots, path) * smoothstep(0., 3., mist);
    float broad = dot(light, path);
    color *= 1. - .004 * mist;
    color += vec3(.00010, .00019, .00024) * mist
           + vec3(.0092, .0078, .0059) * broad / (1. + .06 * broad)
           + vec3(.178, .141, .091) * shaft / (1. + .72 * shaft);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Four coverage samples give thin foliage two extra intermediate coverage
// levels. Both attachments must support the same count, including on GPUs
// that offer fewer samples for the floating-point colour buffer.
function lensTarget(renderer: T.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const counts = (format: number): Int32Array =>
    gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) ?? new Int32Array()
  const color = counts(hdr ? gl.RGBA16F : gl.RGBA8)
  const depth = counts(gl.DEPTH_COMPONENT24)
  const samples = [4, 2].find(n => color.includes(n) && depth.includes(n)) ?? 0
  return new T.WebGLRenderTarget(2, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(2, 1), samples,
  })
}

export function createLens(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera,
  settings: Settings, sun: T.DirectionalLight) {
  const halves = [-1, 1].map(() => Object.assign(camera.clone(), { viewport: new T.Vector4() }))
  const wide = new T.ArrayCamera(halves)
  // Layer zero is shared. Shoot cells confined to one half use layers
  // one and two. Both the wide and single camera must see all three.
  halves.forEach((half, i) => {
    half.layers.enable(i + 1)
    wide.layers.enable(i + 1)
    camera.layers.enable(i + 1)
  })
  const target = lensTarget(renderer)
  // Three selects the foliage shader from the material flag, even when
  // the target has no coverage samples. Keep hard cutouts on those GPUs.
  if (!target.samples) scene.traverse(object => {
    if (!(object instanceof T.Mesh)) return
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) material.alphaToCoverage = false
  })
  // Red retains the 4 × 4 motion hint. G, B and A store the amount of
  // sunlit air on the way through three consecutive slices of the grove.
  const field = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  // Release the old context's disposal hooks. Do not bind either target
  // again until the restored context can allocate its own buffers.
  let lost = false
  renderer.domElement.addEventListener('webglcontextlost', () => {
    lost = true
    field.dispose()
    target.dispose()
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false
    lastFov = 0 // Treat the first frame back as a cut.
  })
  const viewToSun = new T.Matrix4()
  const uniforms = {
    viewToSun: { value: viewToSun },
    foreground: { value: field.texture },
    colorMap: { value: target.texture }, depthMap: { value: target.depthTexture },
    extent: { value: new T.Vector2() }, turn: { value: new T.Vector2() },
    clipRange: { value: new T.Vector2(camera.near, camera.far) },
    curve: { value: 0 }, exposure: { value: 0 }, area: { value: 0 }, previousView: { value: new T.Matrix4() },
  }
  const pass = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, fragmentShader,
    vertexShader: `
      varying vec2 frame;
      void main() {
        frame = position.xy;
        gl_Position = vec4(frame, 0.0, 1.0);
      }
    `,
  }))
  pass.frustumCulled = false
  const screen = new T.OrthographicCamera()
  const sunDepth = { value: null as T.DepthTexture | null }
  const gather = new T.Mesh(pass.geometry, new T.ShaderMaterial({
    uniforms: {
      depthMap: uniforms.depthMap, clipRange: uniforms.clipRange,
      extent: uniforms.extent, turn: uniforms.turn, sunDepth, viewToSun: uniforms.viewToSun,
    },
    depthTest: false, depthWrite: false,
    vertexShader: pass.material.vertexShader,
    fragmentShader: `
      ${air}
      uniform sampler2D depthMap;
      uniform sampler2DShadow sunDepth;
      uniform mat4 viewToSun;
      uniform vec2 clipRange, extent, turn;
      varying vec2 frame;

      // Recover the sightline before lens distortion. In the wide view
      // each half is its own perspective image rotated about the same eye.
      vec3 eyeRay() {
        if (turn.x == 0.) return normalize(vec3(frame * extent, -1.));
        float side = frame.x < 0. ? -1. : 1.;
        float x = (2. * frame.x - side) * turn.x / turn.y;
        return normalize(vec3(x * turn.y + side * turn.x, frame.y * extent.y / turn.y,
                              x * side * turn.x - turn.y));
      }

      float visibleSun(vec3 p) {
        // Feather the outer few metres of the moving sun map.
        vec2 edge = min(p.xy, 1. - p.xy);
        return texture(sunDepth, p) * smoothstep(0., .09, min(edge.x, edge.y));
      }

      vec3 scattering() {
        // The directional shadow projection is affine. Transform each
        // ray once, then walk in world metres through its filtered depth.
        vec3 stepSun = mat3(viewToSun) * eyeRay();
        vec3 band = stepSun * slice;
        float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        vec3 start = viewToSun[3].xyz + firstMetre * stepSun;
        vec3 sum = vec3(0.);
        for (int i = 0; i < 24; i++) {
          vec3 p = start + band * ((float(i) + jitter) / 24.);
          sum += vec3(visibleSun(p), visibleSun(p + band), visibleSun(p + 2. * band));
        }
        // Looking up towards a canopy opening brings out more light than
        // looking away from it. The sun points back along shadow camera Z.
        vec3 z = vec3(viewToSun[0].z, viewToSun[1].z, viewToSun[2].z);
        float forward = max(0., -stepSun.z / length(z));
        return sum * ((.66 + .34 * forward * forward) / 24.);
      }

      void main() {
        vec2 uv = frame * .5 + .5;
        vec2 texel = 1. / vec2(textureSize(depthMap, 0));
        float nearInv = 0.;
        float meanInv = 0.;
        for (int y = 0; y < 4; y++) {
          for (int x = 0; x < 4; x++) {
            float z = texture2D(depthMap, uv + (vec2(x,y) - 1.5) * texel).r;
            float v = (1. - z * (1. - clipRange.x / clipRange.y)) / clipRange.x;
            meanInv += v;
            nearInv = max(nearInv,v);
          }
        }
        float invDistance = mix(meanInv / 16., nearInv, .72);
        gl_FragColor = vec4(2. * invDistance, scattering());
      }`,
  }))
  gather.frustumCulled = false
  function gatherDepth() {
    // The scene pass above creates and updates the PCF depth attachment.
    // Refresh it even at rest and after context restoration or a cut.
    sunDepth.value = sun.shadow.map?.depthTexture ?? null
    viewToSun.multiplyMatrices(sun.shadow.matrix, camera.matrixWorld)
    field.setSize(Math.ceil(target.width / 4), Math.ceil(target.height / 4))
    renderer.setRenderTarget(field)
    renderer.render(gather, screen)
  }
  const lastView = new T.Matrix4()
  let lastFov = 0, lastMode = settings.chase
  return (speed: number, dt: number, snap: boolean) => {
    if (lost) return
    const { horizontalFov, motionBlur } = settings
    const { width, angle, curve } = lensShape(horizontalFov)
    const { width: w, height: h } = renderer.domElement
    target.setSize(2 * Math.ceil(w / 2), h)
    camera.updateMatrixWorld()
    const vertical = 1 / camera.projectionMatrix.elements[5]
    uniforms.extent.value.set(width, vertical)
    uniforms.curve.value = curve
    uniforms.turn.value.set(Math.sin(angle), Math.cos(angle))
    uniforms.previousView.value.multiplyMatrices(lastView, camera.matrixWorld)
    // Fixed shutter time at different display rates. No streaks on cuts.
    const cut = snap || lastFov !== horizontalFov || lastMode !== settings.chase
    uniforms.area.value = settings.blurArea / 100
    uniforms.exposure.value = cut || dt <= 0 || dt > 0.1 || !settings.blurArea ? 0 :
      motionBlur * 1.45 * T.MathUtils.smoothstep(speed, 2, 14) / (60 * dt)
    lastView.copy(camera.matrixWorldInverse)
    lastFov = horizontalFov
    lastMode = settings.chase

    if (angle) {
      wide.position.copy(camera.position)
      wide.quaternion.copy(camera.quaternion)
      // The vertical field must cover the tallest ray, at the central seam.
      const top = vertical / Math.cos(angle)
      for (const [index, half] of halves.entries()) {
        half.position.copy(camera.position)
        half.quaternion.copy(camera.quaternion)
        half.rotateY(index ? -angle : angle)
        half.viewport.set(index * target.width / 2, 0, target.width / 2, target.height)
        half.fov = T.MathUtils.radToDeg(2 * Math.atan(top))
        half.aspect = Math.tan(angle) / top
        half.updateProjectionMatrix()
        half.updateMatrixWorld()
      }
    }
    renderer.setRenderTarget(target)
    renderer.render(scene, angle ? wide : camera)
    gatherDepth()
    renderer.setRenderTarget(null)
    renderer.render(pass, screen)
  }
}
