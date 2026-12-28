import * as T from 'three'
import { noise, radius, ranges, rim, sunDirection, type Range } from './sierra/relief'

const maps = ranges.map(() => new T.Texture())
export async function loadSierra() {
  await Promise.all(ranges.map(async (range, i) => {
    try {
      const image = new Image()
      image.src = new URL(`./sierra/${range.name}.webp`, import.meta.url).href
      await image.decode()
      maps[i].image = image
      maps[i].wrapS = T.RepeatWrapping
      maps[i].needsUpdate = true
    } catch (error) {
      maps[i].image = null
      console.warn(`Could not load sierra/${range.name}.webp. Skipping this ridge.`, error)
    }
  }))
}

function sky() {
  const data = new Uint8Array(128 * 128)
  for (let i = 0; i < data.length; i++) data[i] = 127 + 127 * noise(i % 128, i >> 7)
  const field = new T.DataTexture(data, 128, 128, T.RedFormat)
  field.magFilter = field.minFilter = T.LinearFilter
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.needsUpdate = true
  return new T.Mesh(new T.SphereGeometry(1, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { field: { value: field } },
    vertexShader: `
      varying vec3 direction;
      void main(){
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform sampler2D field;
      float clouds(vec2 p) {
        float density = 0.;
        float weight = .48;
        for (int i = 0; i < 6; i++) {
          density += weight * texture2D(field,p).r;
          p = mat2(1.82,-.94,.94,1.82) * p;
          weight *= .54;
        }
        return density;
      }
      void main(){
        vec3 ray = normalize(direction);
        float sun = max(0.,dot(ray,normalize(vec3(${sunDirection.join(',')}))));
        float air = exp(-4.15 * max(ray.y,0.));
        vec3 sky = mix(vec3(.046,.16,.36),vec3(.77,.99,1.28),air);
        if (ray.y > .09) {
          vec2 p = ray.xz / (ray.y+.08) * .021;
          float bank = clouds(p);
          float body = smoothstep(.54,.73,bank) * smoothstep(.09,.29,ray.y);
          sky = mix(sky,vec3(1.5,1.58,1.63) * (1.27 - bank),body);
        }
        sky += vec3(1.,.94,.84) * (.33 * pow(sun,6.) + 3.7 * pow(sun,300.));
        if (ray.y < 0.) sky = vec3(.029,.051,.056);
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }))
}

function ridge(range: Range, map: T.Texture) {
  const geometry = new T.PlaneGeometry(1, 1, 384, 10)
  const { uv, position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const angle = (uv.getX(i) - .5) * 2 * Math.PI
    const y = T.MathUtils.lerp(range.foot, range.top, uv.getY(i))
    const r = radius(range, angle * range.radius, y, rim(range, angle))
    position.setXYZ(i, r * Math.sin(angle), y, -222 - r * Math.cos(angle))
  }
  const material = new T.ShaderMaterial({
    uniforms: { terrain: { value: map } },
    depthWrite: false, side: T.DoubleSide, alphaToCoverage: true,
    vertexShader: `
      varying vec2 tex;
      varying float air;
      void main(){
        tex = uv;
        // The sky follows the eye. The valley stays fixed in world space.
        // Place it behind the course without increasing the camera far plane.
        vec3 offset = position - cameraPosition;
        float distanceKm = length(offset) * .001;
        // Haze settles in the low pass, behind the closest stand of pines.
        float valley = smoothstep(1.02,1.43,distanceKm) * (1. - smoothstep(-280.,170.,position.y));
        air = distanceKm * (.034 + distanceKm * .011) + .115 * valley;
        // Warm light reaches the tops. Cooler air settles into the ravine.
        air += .061 * (1. - smoothstep(.84,1.42,distanceKm)) * (1. - smoothstep(-312.,45.,position.y));
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*offset,1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      uniform sampler2D terrain;
      varying vec2 tex;
      varying float air;
      void main(){
        vec4 rock = texture2D(terrain,tex);
        #ifdef ALPHA_TO_COVERAGE
          if (rock.a <= .01) discard;
          float coverage = smoothstep(.03,.93,rock.a);
        #else
          if (rock.a < .45) discard;
          float coverage = 1.;
        #endif
        vec3 haze = vec3(.29,.405,.58);
        gl_FragColor = vec4(mix(haze,rock.rgb*rock.rgb,exp(-air)),coverage);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

export function horizon(scene: T.Scene): T.Group {
  const backdrop = new T.Group()
  // Resolve distant layers back to front, skipping opaque foreground pixels.
  backdrop.renderOrder = 10
  backdrop.add(sky())
  ranges.forEach((range, i) => {
    if (!maps[i].image) return
    const mesh = ridge(range, maps[i])
    mesh.renderOrder = i + 1
    backdrop.add(mesh)
  })
  scene.add(backdrop)
  return backdrop
}
