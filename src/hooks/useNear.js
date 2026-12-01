import { useEffect, useRef, useState } from 'react';

// True once the element comes within `margin` of the viewport, and stays true. Heavy
// content (the 3D scenes) mounts only then, and never before the page itself has finished
// loading, so it can't compete with the first screen for bandwidth.
export function useNear(margin = '100% 0px') {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(() => typeof document !== 'undefined' && document.readyState === 'complete');

  useEffect(() => {
    if (loaded) return undefined;
    const done = () => setLoaded(true);
    window.addEventListener('load', done, { once: true });
    return () => window.removeEventListener('load', done);
  }, [loaded]);

  // once the first screen is done, build the scene anyway in the next idle moment, so it is
  // fully drawn long before the visitor scrolls to it
  useEffect(() => {
    if (near || !loaded) return undefined;
    const go = () => setNear(true);
    if (window.requestIdleCallback) {
      const id = requestIdleCallback(go, { timeout: 1200 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(go, 400);
    return () => clearTimeout(id);
  }, [near, loaded]);

  useEffect(() => {
    if (near || !loaded || !ref.current) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: margin }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near, loaded, margin]);

  return [ref, near];
}
