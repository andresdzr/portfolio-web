import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { agent } from '../data/content';
import { useIsDesktop } from '../hooks/useIsDesktop';

const ease = [0.16, 1, 0.3, 1];
const STEP_MS = 1900;

// The path of one incident through the agent. It plays on its own, a step at a time, while it
// is on screen; pointing at (or tabbing to) a step stops the playback on that step.
export default function IncidentPipeline({ steps = agent.pipeline }) {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: '-20% 0px -20% 0px' });
  const reduced = useReducedMotion();
  const wide = useIsDesktop('(min-width: 1024px)');
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!inView || held || reduced) return undefined;
    const id = setInterval(() => setActive((a) => (a + 1) % steps.length), STEP_MS);
    return () => clearInterval(id);
  }, [inView, held, reduced, steps.length]);

  const hold = (i) => {
    setActive(i);
    setHeld(true);
  };
  const progress = steps.length > 1 ? active / (steps.length - 1) : 1;
  const step = steps[active];

  return (
    <div ref={ref} className="pipeline" onMouseLeave={() => setHeld(false)}>
      <div className="relative">
      <div className="pipeline__track" aria-hidden="true">
        <motion.span
          className="pipeline__fill"
          animate={wide ? { scaleX: progress, scaleY: 1 } : { scaleY: progress, scaleX: 1 }}
          transition={{ duration: 0.8, ease }}
        />
      </div>
      <ol className="pipeline__steps">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              className={`pipeline__step${i === active ? ' is-active' : ''}${i < active ? ' is-done' : ''}`}
              onMouseEnter={() => hold(i)}
              onFocus={() => hold(i)}
              onClick={() => hold(i)}
              aria-pressed={i === active}
            >
              <span className="pipeline__dot" aria-hidden="true" />
              <span className="pipeline__name">{s.name}</span>
              <span className="pipeline__service">{s.service}</span>
            </button>
          </li>
        ))}
      </ol>
      </div>
      <div className="pipeline__detail" aria-live="polite">
        <motion.p
          key={step.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="t-lead text-slate-200 max-w-[52ch]"
        >
          <span className="text-white font-semibold">{step.name}.</span> {step.text}
        </motion.p>
      </div>
    </div>
  );
}
