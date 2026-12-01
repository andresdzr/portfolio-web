import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import StickyIndex from './components/StickyIndex';
import Hero from './components/sections/Hero';
import Profile from './components/sections/Profile';
import Telecom from './components/sections/Telecom';
import DataScience from './components/sections/DataScience';
import Cloud from './components/sections/Cloud';
import Experience from './components/sections/Experience';
import Skills from './components/sections/Skills';
import Contact from './components/sections/Contact';
import { navItems } from './data/content';
import { ScrollProgress, CursorBeam } from './components/Polish';
import { useSmoothScroll } from './hooks/useSmoothScroll';

export default function App() {
  const [activeId, setActiveId] = useState('home');
  useSmoothScroll();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );

    navItems.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Once the first screen has finished loading, fetch the 3D scenes in the background, so
  // they are already there when the visitor scrolls to them instead of loading on arrival.
  useEffect(() => {
    const warm = () => {
      import('./components/three/SignalField');
      import('./components/three/SatelliteDish');
      import('./components/three/NeuralConstellation');
      import('./components/three/CloudNetwork');
    };
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(warm, { timeout: 1500 }) : setTimeout(warm, 300));
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
    return () => window.removeEventListener('load', idle);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative z-10">
        <ScrollProgress />
        <CursorBeam />
        <StickyIndex activeId={activeId} />
        <Hero />
        <main>
          <Profile />
          <Telecom />
          <DataScience />
          <Cloud />
          <Experience />
          <Skills />
          <Contact />
        </main>
      </div>
    </MotionConfig>
  );
}
