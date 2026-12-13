import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Home from './pages/Home';
import { ScrollProgress, CursorBeam } from './components/Polish';
import { useSmoothScroll } from './hooks/useSmoothScroll';

// Topic pages load on demand: the home page stays as light as before.
const AgentPage = lazy(() => import('./pages/AgentPage'));
const TopicPage = lazy(() => import('./pages/TopicPage'));
const ExperiencePage = lazy(() => import('./pages/ExperiencePage'));

// On every change of page: go to the #section the link names, or to the top.
// Jump straight to a position with the browser's own scroll, then let Lenis (the smooth
// scrolling) pick up from there. Going through Lenis for this is unreliable: it keeps the
// height of the page we came from and ignores a jump to where it believes it already is.
function jump(y) {
  const lenis = window.__lenis;
  lenis?.stop();
  window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  lenis?.start();
  lenis?.resize();
}

// On every change of page: go to the #section the link names, or to the top.
function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (!hash) {
      jump(0);
      return undefined;
    }
    // The new page may still be growing (fonts, lazy parts), so the jump is repeated for
    // about 1.5 s, until the visitor scrolls on their own.
    let tries = 0;
    let id = 0;
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
    };
    const go = () => {
      if (cancelled) return;
      const el = document.querySelector(hash);
      if (el) {
        const top = el.getBoundingClientRect().top;
        if (Math.abs(top) > 2) jump(window.scrollY + top);
      }
      if (tries++ < 20) id = setTimeout(go, 75);
    };
    go();
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    window.addEventListener('keydown', cancel);
    return () => {
      clearTimeout(id);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      window.removeEventListener('keydown', cancel);
    };
  }, [pathname, hash, key]);
  return null;
}

// Start downloading three.js and the 3D scenes as soon as the app starts, in parallel with
// the hero images, instead of waiting for the page to finish loading.
const warmScenes = () => {
  import('./components/three/SignalField');
  import('./components/three/SatelliteDish');
  import('./components/three/NeuralConstellation');
  import('./components/three/CloudNetwork');
};

export default function App() {
  useSmoothScroll();
  useEffect(() => {
    const id = requestAnimationFrame(warmScenes);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ScrollManager />
      <div className="relative z-10">
        <ScrollProgress />
        <CursorBeam />
        <Suspense fallback={<div className="min-h-[100svh]" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/projects/incident-agent" element={<AgentPage />} />
            <Route path="/cloud" element={<TopicPage topic="cloud" />} />
            <Route path="/data" element={<TopicPage topic="data" />} />
            <Route path="/telecom" element={<TopicPage topic="telecom" />} />
            <Route path="/experience" element={<ExperiencePage />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </div>
    </MotionConfig>
  );
}
