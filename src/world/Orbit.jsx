import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import CommSatellite from '../components/three/CommSatellite';
import { NOISE } from './glsl';
import { story } from './story';

// Low Earth orbit, shot like film. A procedural planet with relief, biomes, ocean glint,
// two cloud decks that shade the ground, night-side cities and a scattering atmosphere;
// the Moon far off; other craft and dust catching the sun; the satellite with real
// self-shadowing; and its downlink, landing on the surface as spreading ripples.
export const EARTH_R = 600;
export const EARTH_C = new THREE.Vector3(0, -640, 0);
export const SAT_POS = new THREE.Vector3(0, 1.5, 0);
export const SUN = new THREE.Vector3(0.62, 0.5, 0.6).normalize();

// capture.html renders the scene in layers for the hero's stills: ?layer=bg (everything but
// the craft and its beam) or ?layer=sat (the craft alone, on black).
export const LAYER = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('layer') : null;

// Where the downlink starts and lands, refreshed every frame from the dish itself: the
// feed's position, and the point where the dish's own axis meets the planet.
const link = {
  feed: new THREE.Vector3(0, -0.4, 0),
  hit: new THREE.Vector3(0, -40, 0),
};

// ---------- the planet ----------
const earthShader = {
  uniforms: { uTime: { value: 0 }, uSun: { value: SUN }, uSpot: { value: new THREE.Vector3(0, 1, 0) }, uDay: { value: null } },
  vertexShader: /* glsl */ `
    varying vec3 vObj; varying vec3 vWorld; varying vec3 vNormalW;
    void main() {
      vObj = normalize(position);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime; uniform vec3 uSun; uniform vec3 uSpot; uniform sampler2D uDay;
    varying vec3 vObj; varying vec3 vWorld; varying vec3 vNormalW;
    ${NOISE}

    // how much of a detail band of a given frequency survives at this pixel: 1 when the
    // pixel is much smaller than its wavelength, 0 when it is larger (toward the limb)
    float keep(float px, float freq) { return 1.0 - smoothstep(0.12, 0.5, px * freq); }

    float cloudField(vec3 n, vec3 drift, float px, float facing) {
      // weather systems: a large swirl warps the deck, fine cells break it up
      vec3 w = vec3(fbm3(n * 1.3 + 2.0), fbm3(n * 1.3 + 7.0), fbm3(n * 1.3 + 13.0));
      float big = fbm(n * 3.6 + w * 1.1 + drift);
      float near = smoothstep(0.06, 0.4, facing);
      float fine = fbm(n * 15.0 - drift * 2.0 + w * 2.0) * keep(px, 15.0 * 8.0) * (0.6 + 0.4 * near);
      float wisps = fbm3(n * 42.0 + drift * 3.0) * keep(px, 42.0 * 4.0) * near;
      return big + fine * 0.42 + wisps * 0.08;
    }

    void main() {
      vec3 n = normalize(vObj);
      vec3 N = normalize(vNormalW);
      vec3 V = normalize(cameraPosition - vWorld);
      float px = length(fwidth(n));   // angular size of this pixel on the globe
      float facing = max(dot(N, V), 0.0);

      // ---- terrain: warped continents with fine relief
      vec3 warp = vec3(fbm3(n * 1.6 + 4.0), fbm3(n * 1.6 + 9.0), fbm3(n * 1.6 + 17.0));
      float cont = fbm(n * 1.9 + warp * 0.45 + vec3(4.0, 1.0, 7.0));
      float relief = fbm(n * 11.0 + warp * 0.6 + 3.0) * keep(px, 11.0 * 8.0);
      float micro = fbm3(n * 60.0 + 8.0) * keep(px, 60.0 * 4.0);
      float h = cont + relief * 0.16 + micro * 0.03 - 0.10;      // height above sea level
      float landMask = smoothstep(0.0, 0.035, h);

      // relief shading from the height field's screen-space gradient
      vec3 dpdx = dFdx(vWorld); vec3 dpdy = dFdy(vWorld);
      float hh = max(h, 0.0);
      float dhx = dFdx(hh); float dhy = dFdy(hh);
      vec3 r1 = cross(dpdy, N); vec3 r2 = cross(N, dpdx);
      float det = dot(dpdx, r1);
      vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
      vec3 Nl = normalize(abs(det) * N - 22.0 * grad);
      vec3 Ns = mix(N, Nl, landMask * smoothstep(0.1, 0.45, facing));

      float ndl = dot(N, uSun);
      float day = smoothstep(-0.14, 0.28, ndl);
      float diff = max(dot(Ns, uSun), 0.0);

      // ---- biomes: latitude, moisture and altitude
      float lat = abs(n.y);
      float moist = fbm3(n * 3.2 + 30.0) * 0.5 + 0.5;
      vec3 jungle = vec3(0.04, 0.15, 0.04);
      vec3 grass = vec3(0.16, 0.26, 0.08);
      vec3 desert = vec3(0.62, 0.46, 0.26);
      vec3 rock = vec3(0.22, 0.19, 0.17);
      vec3 snow = vec3(0.92, 0.94, 0.98);
      vec3 land = mix(desert, mix(grass, jungle, smoothstep(0.45, 0.8, moist)), smoothstep(0.3, 0.62, moist));
      land = mix(land, desert, smoothstep(0.12, 0.3, lat) * (1.0 - smoothstep(0.34, 0.5, lat)) * 0.7);
      land = mix(land, rock, smoothstep(0.16, 0.34, h));
      land = mix(land, snow, max(smoothstep(0.30, 0.42, h), smoothstep(0.74, 0.86, lat + relief * 0.08)));
      land *= 0.8 + 0.4 * micro;

      // ---- sea: depth colour, sky reflection, sun glint
      float depth = smoothstep(-0.32, 0.0, h);
      vec3 sea = mix(vec3(0.006, 0.06, 0.30), vec3(0.03, 0.30, 0.62), depth * depth);
      sea = mix(sea, vec3(0.05, 0.36, 0.40), smoothstep(-0.03, 0.0, h) * 0.8);     // shoals
      sea = mix(sea, snow * 0.9, smoothstep(0.82, 0.9, lat + relief * 0.06));      // pack ice
      vec3 H = normalize(uSun + V);
      float glint = pow(max(dot(N, H), 0.0), 260.0) * 2.2 + pow(max(dot(N, H), 0.0), 28.0) * 0.22;
      float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);

      // the real planet: NASA's Blue Marble, wrapped on the globe (public domain)
      vec2 uv = vec2(0.5 - atan(n.z, n.x) / 6.2831853, asin(clamp(n.y, -1.0, 1.0)) / 3.1415927 + 0.5);
      vec3 tex = pow(texture2D(uDay, uv).rgb, vec3(2.2));
      landMask = 1.0 - smoothstep(0.0, 0.05, tex.b - max(tex.r, tex.g));
      float lum = dot(tex, vec3(0.3, 0.5, 0.2));
      vec3 seaTex = mix(vec3(0.010, 0.07, 0.30), vec3(0.04, 0.34, 0.62), smoothstep(0.004, 0.06, lum));
      vec3 landTex = mix(vec3(dot(tex, vec3(0.33))), tex, 0.8) * 2.1;
      vec3 surface = mix(seaTex, landTex, landMask);
      vec3 lit = surface * (0.05 + 2.6 * mix(max(ndl, 0.0), diff, landMask));
      lit += vec3(1.0, 0.92, 0.78) * glint * (1.0 - landMask) * day;
      lit += vec3(0.25, 0.45, 0.85) * fres * (1.0 - landMask) * 0.35 * day;

      // ---- clouds, and the shadow they cast
      vec3 drift = vec3(uTime * 0.0035, 0.0, uTime * 0.0018);
      float cf = cloudField(n, drift, px, facing);
      float clouds = smoothstep(0.05, 0.5, cf);
      float shade = smoothstep(0.05, 0.5, cloudField(normalize(n + uSun * 0.012), drift, px, facing));
      lit *= 1.0 - shade * 0.5 * day;
      // thick cores are bright, thin edges let the ground through; lit from the sun side
      float thick = smoothstep(0.3, 0.9, cf);
      float cl = 0.34 + 2.1 * max(ndl, 0.0) * (0.7 + 0.3 * (1.0 - thick * shade));
      vec3 cloudCol = mix(vec3(0.90, 0.93, 1.0), vec3(1.0), thick) * cl;
      lit = mix(lit, cloudCol, clouds * (0.72 + 0.28 * thick));

      // ---- night side: cities along the coasts and plains, under clear sky
      float pop = smoothstep(0.52, 0.78, fbm(n * 26.0 + 5.0)) * smoothstep(0.6, 0.2, h) * landMask;
      float grid = mix(0.45, smoothstep(0.35, 0.9, fbm3(n * 190.0)), keep(px, 190.0 * 4.0));
      vec3 night = vec3(1.0, 0.70, 0.36) * pop * grid * (1.0 - clouds) * 1.6 + surface * 0.008;
      vec3 col = mix(night, lit, day);

      // ---- the terminator burns warm through the long path of air
      float twilight = smoothstep(-0.16, 0.02, ndl) * (1.0 - smoothstep(0.02, 0.3, ndl));
      col += vec3(0.55, 0.18, 0.05) * twilight * 0.12;

      // ---- the downlink's footprint: rings spreading over the surface
      float ang = acos(clamp(dot(n, uSpot), -1.0, 1.0));
      float dist = ang * 600.0;
      float rings = pow(0.5 + 0.5 * sin(dist * 1.5 - uTime * 2.2), 14.0);
      float foot = exp(-dist * 0.085);
      col += (vec3(0.55, 0.85, 1.0) * rings * 0.16 + vec3(0.5, 0.6, 1.0) * 0.10) * foot;
      col += vec3(0.9, 0.96, 1.0) * exp(-dist * 0.7) * 0.35;

      // ---- air: Rayleigh haze thickens toward the limb
      float rim = pow(1.0 - max(dot(N, V), 0.0), 4.2);
      vec3 airCol = mix(vec3(0.06, 0.26, 1.0), vec3(0.45, 0.72, 1.0), rim) * (0.12 + 1.1 * day);
      airCol += vec3(1.0, 0.42, 0.14) * twilight * 0.6;
      col = mix(col, airCol, rim * 0.36);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// the atmosphere seen edge-on: a thin bright band at the limb fading into space
const airShader = {
  uniforms: { uSun: { value: SUN } },
  vertexShader: /* glsl */ `
    varying vec3 vWorld; varying vec3 vNormalW;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uSun;
    varying vec3 vWorld; varying vec3 vNormalW;
    void main() {
      vec3 N = normalize(vNormalW);
      vec3 V = normalize(cameraPosition - vWorld);
      float g = 1.0 - abs(dot(N, V));          // 1 at the grazing edge of the shell
      float halo = pow(g, 3.2);
      float inner = pow(g, 8.0);
      float line = pow(g, 30.0);
      float ndl = dot(N, uSun);
      float day = smoothstep(-0.3, 0.35, ndl);
      float twilight = smoothstep(-0.3, 0.0, ndl) * (1.0 - smoothstep(0.0, 0.35, ndl));
      vec3 col = vec3(0.03, 0.12, 0.75) * halo * 0.10 + vec3(0.10, 0.36, 1.0) * inner * 0.6 + vec3(0.78, 0.92, 1.0) * line * 1.15;
      col = col * (0.1 + 0.9 * day) + vec3(1.0, 0.38, 0.12) * line * twilight * 1.2;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

function Earth() {
  const day = useLoader(THREE.TextureLoader, '/earth/day.png');
  const mat = useMemo(() => {
    // no mipmaps: the longitude seam would show as a line with them
    day.generateMipmaps = false;
    day.minFilter = THREE.LinearFilter;
    day.magFilter = THREE.LinearFilter;
    day.wrapS = THREE.RepeatWrapping;
    day.needsUpdate = true;
    const u = THREE.UniformsUtils.clone(earthShader.uniforms);
    u.uDay.value = day;
    return { ...earthShader, uniforms: u };
  }, [day]);
  const ref = useRef();
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), q: new THREE.Quaternion(), spin: new THREE.Quaternion(), axis: new THREE.Vector3(0, 1, 0) }), []);
  // turn the globe so a chosen place sits under the satellite with north pointing away
  // from the camera. The view runs north from that point, so placing it at 27°N 3°W puts
  // Iberia and the western Mediterranean in the middle of the frame.
  const base = useMemo(() => {
    const lat = THREE.MathUtils.degToRad(27);
    const lon = THREE.MathUtils.degToRad(-3);
    const P = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
    const north = new THREE.Vector3(-Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon));
    const east = new THREE.Vector3().crossVectors(north, P);
    const local = new THREE.Matrix4().makeBasis(east, P, north);
    // in the world: the place faces up and a little toward the camera, north runs to -Z
    const up = new THREE.Vector3(0, 1, 0.1).normalize();
    const n = new THREE.Vector3(0, 0, -1).addScaledVector(up, 0.1).normalize();
    const e = new THREE.Vector3().crossVectors(n, up).normalize();
    n.crossVectors(up, e);
    const world = new THREE.Matrix4().makeBasis(e, up, n);
    return new THREE.Quaternion().setFromRotationMatrix(world.multiply(local.invert()));
  }, []);
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    // the planet turns on its own axis, slowly, so the ground slides under the orbit
    ref.current.quaternion.copy(base).multiply(tmp.spin.setFromAxisAngle(tmp.axis, clock.elapsedTime * 0.0028));
    // where the downlink lands, in the planet's own turning frame
    ref.current.getWorldQuaternion(tmp.q).invert();
    mat.uniforms.uSpot.value.copy(tmp.v.copy(link.hit).sub(EARTH_C).normalize().applyQuaternion(tmp.q));
  });
  return (
    <group position={EARTH_C}>
      <mesh ref={ref}>
        <sphereGeometry args={[EARTH_R, 256, 256]} />
        <shaderMaterial args={[mat]} fog={false} extensions={{ derivatives: true }} />
      </mesh>
      <mesh scale={1.011}>
        <sphereGeometry args={[EARTH_R, 160, 160]} />
        <shaderMaterial args={[airShader]} side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </mesh>
    </group>
  );
}

// ---------- the Moon ----------
const moonShader = {
  uniforms: { uSun: { value: SUN } },
  vertexShader: /* glsl */ `
    varying vec3 vObj; varying vec3 vNormalW;
    void main() {
      vObj = normalize(position);
      vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uSun;
    varying vec3 vObj; varying vec3 vNormalW;
    ${NOISE}
    void main() {
      vec3 n = normalize(vObj);
      float maria = smoothstep(-0.05, 0.35, fbm(n * 1.8 + 6.0));
      float rough = fbm(n * 9.0);
      // craters: cellular pits of several sizes
      float pits = 0.0;
      for (int i = 0; i < 3; i++) {
        float sc = 6.0 * pow(2.3, float(i));
        vec3 p = n * sc; vec3 c = floor(p); vec3 f = fract(p) - 0.5;
        float r = length(f - (vec3(hash13(c), hash13(c + 3.1), hash13(c + 7.7)) - 0.5) * 0.5);
        float size = 0.12 + 0.25 * hash13(c + 11.0);
        pits += (smoothstep(size, size * 0.6, r) - smoothstep(size * 1.25, size, r) * 0.5) * step(0.55, hash13(c + 19.0)) / float(i + 1);
      }
      vec3 albedo = mix(vec3(0.30, 0.30, 0.31), vec3(0.62, 0.61, 0.59), maria) * (0.85 + 0.3 * rough) - pits * 0.12;
      float ndl = max(dot(normalize(vNormalW), uSun), 0.0);
      gl_FragColor = vec4(albedo * (0.012 + 1.25 * ndl), 1.0);
    }`,
};

function Moon() {
  return (
    <mesh position={[-170, 150, -520]} rotation={[0.3, 1.1, 0]}>
      <sphereGeometry args={[26, 96, 96]} />
      <shaderMaterial args={[moonShader]} fog={false} />
    </mesh>
  );
}

// ---------- other things in orbit ----------
// distant craft crossing the sky: points of reflected sun on slow arcs
function Traffic() {
  const ref = useRef();
  const craft = useMemo(
    () => [
      { r: 720, tilt: [0.5, 0.2, 0.1], speed: 0.012, phase: 1.2 },
      { r: 760, tilt: [-0.3, 1.1, 0.4], speed: -0.009, phase: 3.9 },
      { r: 700, tilt: [1.0, -0.4, 0.2], speed: 0.015, phase: 5.1 },
      { r: 800, tilt: [0.1, 2.0, -0.5], speed: 0.007, phase: 0.4 },
    ],
    []
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ref.current.children.forEach((g, i) => {
      const c = craft[i];
      const a = c.phase + t * c.speed;
      g.children[0].position.set(Math.cos(a) * c.r, Math.sin(a) * c.r, 0);
      // a tumbling panel: the glint comes and goes
      g.children[0].material.opacity = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.6 + i * 0.23) + i), 6.0);
    });
  });
  return (
    <group ref={ref} position={EARTH_C}>
      {craft.map((c, i) => (
        <group key={i} rotation={c.tilt}>
          <mesh>
            <sphereGeometry args={[0.55, 8, 8]} />
            <meshBasicMaterial color="#fff6e0" transparent toneMapped={false} fog={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// fine dust and ice near the craft: tiny motes that drift and catch the light, giving the
// camera move depth
function Dust() {
  const COUNT = 220;
  const geo = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 22 + 3;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 46 + 8;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return g;
  }, []);
  const mat = useMemo(
    () => ({
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime; uniform float uScale;
        varying float vTw;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.07 + aSeed * 40.0) * 0.6;
          p.y += cos(uTime * 0.05 + aSeed * 23.0) * 0.4;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vTw = pow(0.5 + 0.5 * sin(uTime * (0.4 + aSeed * 1.6) + aSeed * 60.0), 5.0);
          gl_PointSize = (0.6 + aSeed * 1.2) * uScale * 9.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vTw;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * (0.5 + 1.8 * vTw), a * (0.06 + 0.6 * vTw));
        }`,
    }),
    []
  );
  useFrame(({ clock, gl }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uScale.value = gl.getPixelRatio();
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial args={[mat]} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
    </points>
  );
}

// ---------- the downlink ----------
// a volume of light, not a solid cone: soft at the silhouette, shimmering, with a carrier
// running down it
const beamShader = {
  uniforms: { uTime: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vPos;
    void main() {
      vUv = uv; vPos = position;
      vN = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vPos;
    ${NOISE}
    void main() {
      float along = vUv.y;                                   // 1 at the dish, 0 at the ground
      float body = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
      float shimmer = 0.75 + 0.25 * snoise(vec3(vPos.xz * 1.4, vPos.y * 0.25 + uTime * 1.2));
      float carrier = pow(0.5 + 0.5 * sin(along * 190.0 + uTime * 9.0), 3.0);
      float ph = fract(along * 5.0 + uTime * 0.55);
      float packet = smoothstep(0.0, 0.05, ph) * (1.0 - smoothstep(0.05, 0.3, ph));
      vec3 col = mix(vec3(0.22, 0.95, 0.66), vec3(0.72, 0.68, 1.0), smoothstep(0.0, 1.0, along));
      float a = body * shimmer * (0.05 + 0.012 * carrier + 0.035 * packet) * (0.45 + 0.55 * along);
      a *= smoothstep(1.0, 0.97, along) * smoothstep(0.0, 0.2, along);
      gl_FragColor = vec4(mix(col, vec3(0.86, 0.92, 1.0), 0.6) * 1.2, a);
    }`,
};

function Downlink() {
  const mat = useMemo(() => ({ ...beamShader, uniforms: THREE.UniformsUtils.clone(beamShader.uniforms) }), []);
  const beam = useRef();
  const fronts = useRef([]);
  const tmp = useMemo(() => ({ dir: new THREE.Vector3(), q: new THREE.Quaternion(), qz: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }), []);
  const N = 5;
  const R_TOP = 0.04;
  const R_BOTTOM = 3.2;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    mat.uniforms.uTime.value = t;
    // the shaft runs from the feed to wherever the dish is pointing on the surface
    const len = link.feed.distanceTo(link.hit);
    tmp.dir.copy(link.feed).sub(link.hit).normalize(); // ground → feed
    tmp.q.setFromUnitVectors(tmp.up, tmp.dir);
    beam.current.position.copy(link.feed).add(link.hit).multiplyScalar(0.5);
    beam.current.quaternion.copy(tmp.q);
    beam.current.scale.set(1, len, 1);
    // a few faint wavefronts travelling down it
    tmp.qz.setFromUnitVectors(tmp.z, tmp.dir);
    fronts.current.forEach((m, i) => {
      if (!m) return;
      const f = (t * 0.11 + i / N) % 1;
      m.position.lerpVectors(link.feed, link.hit, f);
      m.quaternion.copy(tmp.qz);
      m.scale.setScalar(THREE.MathUtils.lerp(R_TOP, R_BOTTOM, f));
      m.material.opacity = Math.sin(Math.PI * f) * 0.16;
    });
  });
  return (
    <group>
      <mesh ref={beam}>
        <cylinderGeometry args={[R_TOP, R_BOTTOM, 1, 96, 1, true]} />
        <shaderMaterial args={[mat]} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </mesh>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(el) => (fronts.current[i] = el)}>
          <torusGeometry args={[1, 0.004, 6, 128]} />
          <meshBasicMaterial color="#cfe0ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// ---------- the satellite ----------
// extra flight hardware around the bus: thrusters, omni antennas on booms, a star tracker
function Fittings() {
  const metal = { color: '#c9ccd6', metalness: 0.9, roughness: 0.3 };
  return (
    <group>
      {/* reaction thrusters at the corners of the lower section */}
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => (
        <group key={i} position={[x * 0.34, -0.72, z * 0.34]} rotation={[0, 0, x * 0.5]}>
          <mesh>
            <coneGeometry args={[0.045, 0.1, 16, 1, true]} />
            <meshStandardMaterial color="#6b6e78" metalness={0.9} roughness={0.35} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.06, 10]} />
            <meshStandardMaterial {...metal} />
          </mesh>
        </group>
      ))}
      {/* omni antennas on booms */}
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0.5, s * 0.36]} rotation={[s * 0.9, 0, 0]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.6, 8]} />
            <meshStandardMaterial {...metal} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <coneGeometry args={[0.06, 0.1, 20]} />
            <meshStandardMaterial color="#f1f1f4" metalness={0.2} roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* star tracker and sun sensor on the foil section */}
      <group position={[0.36, 0.42, 0.12]} rotation={[0, 0, -1.1]}>
        <mesh>
          <cylinderGeometry args={[0.05, 0.065, 0.16, 20]} />
          <meshStandardMaterial color="#1a1b20" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.081, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.045, 20]} />
          <meshStandardMaterial color="#0b1030" metalness={1} roughness={0.05} />
        </mesh>
      </group>
      <mesh position={[-0.37, 0.3, -0.1]}>
        <boxGeometry args={[0.05, 0.12, 0.12]} />
        <meshStandardMaterial {...metal} />
      </mesh>
    </group>
  );
}

function Satellite() {
  const ref = useRef();
  const feed = useRef();
  const dish = useRef();
  const tmp = useMemo(() => ({ axis: new THREE.Vector3(), oc: new THREE.Vector3(), q: new THREE.Quaternion() }), []);
  // every part of the craft casts and receives shadow, so the wings shade the bus
  useEffect(() => {
    ref.current.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }, []);
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    ref.current.position.y = SAT_POS.y + Math.sin(t * 0.5) * 0.05;
    // a slow, weighty turn; the scroll adds to it so the move reads as a pass around the craft
    ref.current.rotation.y = -0.6 + t * 0.025 + story.s * 0.55;
    ref.current.rotation.z = 0.12 + Math.sin(t * 0.3) * 0.012;
    ref.current.rotation.x = 0.18;

    if (feed.current && dish.current) {
      ref.current.updateWorldMatrix(true, true);
      feed.current.getWorldPosition(link.feed);
      // the dish opens along its local +Y: follow that line down to the surface
      dish.current.getWorldQuaternion(tmp.q);
      tmp.axis.set(0, 1, 0).applyQuaternion(tmp.q).normalize();
      tmp.oc.copy(link.feed).sub(EARTH_C);
      const bq = tmp.oc.dot(tmp.axis);
      const disc = bq * bq - (tmp.oc.lengthSq() - EARTH_R * EARTH_R);
      const d = disc > 0 ? -bq - Math.sqrt(disc) : -1;
      if (d > 0) link.hit.copy(tmp.axis).multiplyScalar(d).add(link.feed);
      else link.hit.copy(tmp.oc).setLength(EARTH_R).add(EARTH_C);
    }
    // for the stills: where the feed and the beam's landing point fall on screen, in %
    if (LAYER) {
      const at = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * 100, (0.5 - p.y * 0.5) * 100]; };
      window.__proj = { feed: at(link.feed), hit: at(link.hit) };
    }
  });
  return (
    <group ref={ref} position={SAT_POS}>
      <CommSatellite feedRef={feed} dishRef={dish} />
      <Fittings />
    </group>
  );
}

export default function Orbit() {
  const sun = useRef();
  useEffect(() => {
    // a tight shadow frustum around the craft: crisp shadows from the wings and the dish
    const c = sun.current.shadow.camera;
    c.left = -6;
    c.right = 6;
    c.top = 6;
    c.bottom = -6;
    c.near = 1;
    c.far = 60;
    c.updateProjectionMatrix();
    sun.current.target.position.copy(SAT_POS);
    sun.current.target.updateMatrixWorld();
  }, []);
  return (
    <group>
      <directionalLight
        ref={sun}
        position={SUN.clone().multiplyScalar(30).add(SAT_POS)}
        intensity={4.2}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
      />
      {/* earthshine: the planet lights the craft from below in blue */}
      <directionalLight position={[0, -30, 4]} intensity={1.25} color="#5f8dff" />
      <ambientLight intensity={0.05} />
      {LAYER !== 'sat' && (
        <>
          <Earth />
          <Moon />
          <Traffic />
          <Dust />
        </>
      )}
      {LAYER === 'bg' ? null : <Satellite />}
      {LAYER ? null : <Downlink />}
    </group>
  );
}
