import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NOISE } from './glsl';

// One sky for the whole film, so the stars never cut: black space with stars and the
// Milky Way in orbit and among the network, a dusk gradient near the ground. `uSpace`
// (0 at ground level, 1 in space) follows the camera's altitude. The dome rides with the
// camera, so it always sits at infinity.
const shader = {
  uniforms: { uSpace: { value: 1 }, uTime: { value: 0 }, uSun: { value: new THREE.Vector3(-0.75, 0.04, -0.66).normalize() } },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_Position = p.xyww; // pinned to the far plane
    }`,
  fragmentShader: /* glsl */ `
    uniform float uSpace; uniform float uTime; uniform vec3 uSun;
    varying vec3 vDir;
    ${NOISE}
    // one layer of stars: returns brightness in a, a colour temperature in rgb
    vec4 stars(vec3 d, float scale, float density) {
      vec3 p = d * scale;
      vec3 c = floor(p);
      vec3 f = fract(p) - 0.5;
      float h = hash13(c);
      float present = step(1.0 - density, h);
      vec3 off = (vec3(hash13(c + 1.7), hash13(c + 4.1), hash13(c + 9.3)) - 0.5) * 0.6;
      float r = length(f - off);
      float mag = hash13(c + 23.0);
      float size = mix(0.022, 0.07, mag * mag * mag);
      float tw = 0.8 + 0.2 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
      float core = smoothstep(size, 0.0, r);
      float glow = smoothstep(size * 3.5, 0.0, r) * 0.10 * mag * mag;
      // from blue-white giants through sun-like to orange dwarfs
      float temp = hash13(c + 51.0);
      vec3 tint = temp < 0.5 ? mix(vec3(0.62, 0.74, 1.0), vec3(1.0), temp * 2.0) : mix(vec3(1.0), vec3(1.0, 0.72, 0.45), (temp - 0.5) * 2.0);
      return vec4(tint, present * (core + glow) * tw * (0.35 + 0.9 * mag));
    }
    void main() {
      vec3 d = normalize(vDir);
      vec3 starCol = vec3(0.0);
      vec4 s1 = stars(d, 70.0, 0.07);   starCol += s1.rgb * s1.a * 1.5;
      vec4 s2 = stars(d, 150.0, 0.10);  starCol += s2.rgb * s2.a * 0.95;
      vec4 s3 = stars(d, 300.0, 0.13);  starCol += s3.rgb * s3.a * 0.6;
      vec4 s4 = stars(d, 620.0, 0.16);  starCol += s4.rgb * s4.a * 0.35;
      float s = s1.a + s2.a * 0.6 + s3.a * 0.35;

      // the Milky Way: a band of unresolved stars with dark dust lanes
      vec3 axis = normalize(vec3(0.35, 0.72, -0.6));
      float band = 1.0 - abs(dot(d, axis));
      band = pow(smoothstep(0.70, 1.0, band), 1.7);
      float cloud = fbm(d * 5.0 + 3.0) * 0.5 + 0.5;
      float lanes = smoothstep(0.40, 0.68, fbm(d * 13.0 + 11.0) * 0.5 + 0.5);
      float grain = fbm3(d * 90.0) * 0.5 + 0.5;
      vec3 milky = vec3(0.20, 0.22, 0.40) * band * cloud * (0.15 + 0.85 * lanes) * grain * grain * 0.26;
      milky += vec3(0.42, 0.30, 0.34) * band * band * cloud * lanes * grain * 0.07; // the warm bulge
      vec4 s5 = stars(d, 900.0, 0.3);
      vec4 s6 = stars(d, 1400.0, 0.4);
      starCol += (s5.rgb * s5.a * 0.8 + s6.rgb * s6.a * 0.5) * band * lanes;

      // very faint emission nebulae, so the black is never flat
      float neb = smoothstep(0.25, 0.9, fbm(d * 2.2 + 21.0) * 0.5 + 0.5);
      vec3 nebula = mix(vec3(0.10, 0.04, 0.16), vec3(0.02, 0.09, 0.13), fbm3(d * 3.0 + 4.0) * 0.5 + 0.5) * neb * neb * 0.05;

      vec3 space = vec3(0.0025, 0.0035, 0.010) + milky + nebula + starCol;

      // dusk: warm band on the horizon toward the sun, deep blue overhead
      float h = clamp(d.y, -0.2, 1.0);
      float toSun = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0);
      vec3 zenith = vec3(0.016, 0.03, 0.095);
      vec3 mid = vec3(0.07, 0.10, 0.26);
      vec3 warm = mix(vec3(0.42, 0.24, 0.34), vec3(1.0, 0.52, 0.26), pow(toSun, 3.0));
      float hor = exp(-max(h, 0.0) * 7.0);
      vec3 dusk = mix(zenith, mid, exp(-max(h, 0.0) * 2.4));
      dusk = mix(dusk, warm, hor * (0.35 + 0.65 * pow(toSun, 2.0)));
      dusk *= smoothstep(-0.2, 0.02, d.y) * 0.75 + 0.25; // below the horizon it sinks to haze
      // stars come out with height above the horizon
      float vis = smoothstep(0.08, 0.55, h);
      dusk += (starCol * 1.2 + milky * 2.2) * vis;

      gl_FragColor = vec4(mix(dusk, space, uSpace), 1.0);
    }`,
};

export default function Sky() {
  const ref = useRef();
  const mat = useMemo(() => ({ ...shader, uniforms: THREE.UniformsUtils.clone(shader.uniforms) }), []);
  useFrame(({ camera, clock }) => {
    ref.current.position.copy(camera.position);
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uSpace.value = 1; // the hero is shot in orbit: always space
  });
  return (
    <mesh ref={ref} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[100, 48, 32]} />
      <shaderMaterial args={[mat]} side={THREE.BackSide} depthWrite={false} depthTest={false} fog={false} />
    </mesh>
  );
}
