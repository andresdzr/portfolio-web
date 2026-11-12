import { useEffect } from 'react';

// The hero is one shot. `story.target` is where the scroll says the camera should be along
// it, in story units; the rig eases `story.s` toward it every frame.
//
//   0    orbit, wide: Earth's horizon, the satellite small     (top of the page)
//   1    orbit, close on the satellite                         (end of the hero's pinned run)
//   1→2  the camera lifts off the satellite into the stars while the picture sinks into
//        the page's own dark, so Profile arrives without a seam
export const story = { s: 0, target: 0 };

function anchors() {
  const vh = window.innerHeight;
  const el = (id) => document.getElementById(id);
  const bottom = (id) => (el(id) ? el(id).offsetTop + el(id).offsetHeight : 0);
  const home = bottom('home') - vh;
  const pts = [
    [0, 0],
    [home, 1],
    [home + vh * 1.1, 2],
  ];
  // keep it monotonic even if a section is unusually short
  for (let i = 1; i < pts.length; i++) pts[i][0] = Math.max(pts[i][0], pts[i - 1][0] + 1);
  return pts;
}

export function useStory() {
  useEffect(() => {
    let pts = anchors();
    const measure = () => {
      pts = anchors();
      onScroll();
    };
    const onScroll = () => {
      const y = window.scrollY;
      let s = pts[pts.length - 1][1];
      if (y <= pts[0][0]) s = pts[0][1];
      else {
        for (let i = 1; i < pts.length; i++) {
          if (y <= pts[i][0]) {
            const [y0, s0] = pts[i - 1];
            const [y1, s1] = pts[i];
            s = s0 + ((y - y0) / (y1 - y0)) * (s1 - s0);
            break;
          }
        }
      }
      story.target = s;
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      ro.disconnect();
    };
  }, []);
}
