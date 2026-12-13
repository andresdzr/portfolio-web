import { useEffect, useRef, useState } from 'react';

// Heavy content (the 3D scenes) mounts when it comes within `margin` of the viewport, or
// earlier, in a quiet moment after the first paint, so it is already drawn when the visitor
// arrives. Scenes mounted in the background take turns (one every ~120 ms), so building
// several WebGL canvases never freezes the page at once.
let queue = Promise.resolve();
const idle = () =>
  new Promise((resolve) => {
    if (window.requestIdleCallback) requestIdleCallback(() => resolve(), { timeout: 500 });
    else setTimeout(resolve, 120);
  });
const nextTurn = () => {
  const turn = queue.then(idle);
  queue = turn.then(() => new Promise((r) => setTimeout(r, 120)));
  return turn;
};

export function useNear(margin = '150% 0px') {
  const ref = useRef(null);
  const [near, setNear] = useState(false);

  // in view (or close): mount now
  useEffect(() => {
    if (near || !ref.current) return undefined;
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
  }, [near, margin]);

  // otherwise: mount in the background, taking turns with the other scenes
  useEffect(() => {
    if (near) return undefined;
    let alive = true;
    nextTurn().then(() => alive && setNear(true));
    return () => {
      alive = false;
    };
  }, [near]);

  return [ref, near];
}
