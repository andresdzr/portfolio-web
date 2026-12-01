import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import Sky from './Sky';
import Orbit, { LAYER } from './Orbit';
import { story } from './story';

// The film behind the hero: one camera, one take. It opens wide on Earth's horizon with
// the satellite small, moves in to the craft as the visitor scrolls, then lifts off into
// the stars while the picture sinks into the page's own dark, so the next section arrives
// without a cut. The scroll sets where along the take the camera should be (story.js);
// the rig gets there with the weight of a real dolly.

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const KEYS = [
  // the wide shot holds the craft right of centre, leaving the left for the name;
  // the move in brings it to the middle of the frame
  { s: 0.0, pos: v(-4, 3.4, 27), look: v(-6.5, -2.5, 0), fov: 40 },
  { s: 0.5, pos: v(3, 3.4, 16), look: v(-2.2, 0.4, 0), fov: 40 },
  { s: 1.0, pos: v(6.2, 2.4, 8.6), look: v(0, 1.2, 0), fov: 38 },
  // the camera lets go of the craft and tilts up: Earth and satellite sink out of frame
  // and only deep space is left, which is what melts into the page
  { s: 1.35, pos: v(7.0, 3.6, 9.4), look: v(1.5, 9, -4), fov: 40 },
  { s: 1.7, pos: v(7.6, 5.4, 10.4), look: v(5, 30, -14), fov: 42 },
  { s: 2.0, pos: v(8, 7, 11), look: v(9, 60, -22), fov: 44 },
];

function buildTrack(keys) {
  return {
    keys,
    pos: new THREE.CatmullRomCurve3(keys.map((k) => k.pos), false, 'centripetal'),
    look: new THREE.CatmullRomCurve3(keys.map((k) => k.look), false, 'centripetal'),
  };
}

function sample(track, s, outPos, outLook) {
  const { keys } = track;
  const n = keys.length;
  let i = 0;
  while (i < n - 2 && s > keys[i + 1].s) i++;
  const f = THREE.MathUtils.clamp((s - keys[i].s) / (keys[i + 1].s - keys[i].s), 0, 1);
  // uniform curve parameter: each key sits at i / (n - 1)
  const u = (i + f) / (n - 1);
  track.pos.getPoint(u, outPos);
  track.look.getPoint(u, outLook);
  return THREE.MathUtils.lerp(keys[i].fov, keys[i + 1].fov, f);
}

function Rig({ fade }) {
  const track = useMemo(() => buildTrack(KEYS), []);
  const tmp = useMemo(() => ({ pos: v(0, 0, 0), look: v(0, 0, 0), curLook: v(-6.5, -2.5, 0), vel: 0, ready: false }), []);

  useFrame(({ camera, pointer, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    // critically damped spring toward the scroll: no steps, no overshoot
    const k = 26;
    const c = 2 * Math.sqrt(k);
    tmp.vel += (k * (story.target - story.s) - c * tmp.vel) * dt;
    story.s += tmp.vel * dt;
    const s = story.s;

    const fov = sample(track, s, tmp.pos, tmp.look);
    // a narrow portrait frame has no room to offset the craft: keep it near the middle there
    if (size.width / size.height < 0.9) tmp.look.x *= 0.25;
    // a hand on the camera: the pointer leans the view a little
    tmp.pos.x += pointer.x * 0.5;
    tmp.pos.y += pointer.y * 0.25;

    if (!tmp.ready) {
      camera.position.copy(tmp.pos);
      tmp.curLook.copy(tmp.look);
      tmp.ready = true;
    }
    const ease = 1 - Math.exp(-9 * dt);
    camera.position.lerp(tmp.pos, ease);
    tmp.curLook.lerp(tmp.look, ease);
    camera.lookAt(tmp.curLook);

    // portrait screens need a wider lens to hold the same subject
    const target = size.width / size.height < 0.9 ? fov * 1.45 : fov;
    if (Math.abs(camera.fov - target) > 0.01) {
      camera.fov += (target - camera.fov) * (1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
    }

    // the hand-over: the picture sinks into the page's colour as the hero leaves
    if (fade.current) fade.current.style.opacity = THREE.MathUtils.smootherstep(s, 1.4, 1.95).toFixed(3);
  });
  return null;
}

function Film({ fade }) {
  return (
    <>
      {LAYER !== 'sat' && <Sky />}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} color="#fff4e6" position={[4, 5, 5]} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#6f8dff" position={[-6, -2, 3]} scale={[6, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#8b7bff" position={[0, 2, -6]} scale={[10, 3, 1]} />
        <Lightformer form="ring" intensity={1.6} color="#ffe2b8" position={[5, 1, -3]} scale={3} />
      </Environment>
      <Orbit />
      <Rig fade={fade} />
      <EffectComposer multisampling={4} disableNormalPass>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.72} />
        <ChromaticAberration offset={[0.00035, 0.00035]} radialModulation modulationOffset={0.35} />
        <Noise opacity={LAYER ? 0 : 0.014} />
        <Vignette eskil={false} offset={0.24} darkness={0.68} />
      </EffectComposer>
    </>
  );
}

export default function World() {
  const fade = useRef(null);
  // stop rendering once the hero is well behind: the picture is fully covered by then
  const [active, setActive] = useState(true);
  useEffect(() => {
    const check = () => {
      const home = document.getElementById('home');
      if (!home) return;
      const end = home.offsetTop + home.offsetHeight + window.innerHeight * 0.6;
      setActive(window.scrollY < end);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  return (
    <div className="world" aria-hidden="true">
      <Canvas
        camera={{ position: [-4, 3.4, 27], fov: 40, near: 0.4, far: 6000 }}
        shadows
        dpr={[1, 2]}
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        frameloop={active ? 'always' : 'never'}
        onCreated={({ gl }) => {
          gl.setClearColor('#010208');
          gl.toneMappingExposure = 1.08;
        }}
      >
        <Suspense fallback={null}>
          <Film fade={fade} />
        </Suspense>
      </Canvas>
      <div ref={fade} className="world__fade" />
    </div>
  );
}
