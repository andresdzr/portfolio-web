import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heading, Reveal } from '../Reveal';
import { credentials } from '../../data/content';

const ease = [0.16, 1, 0.3, 1];

// Certifications as a list on the left and the chosen one, large, on the right.
export default function Credentials() {
  const [active, setActive] = useState(0);
  const c = credentials[active];

  return (
    <section id="credentials" className="section" aria-labelledby="credentials-title">
      <div className="wrap grid lg:grid-cols-12 gap-y-10 gap-x-8">
        <div className="lg:col-span-5">
          <Heading id="credentials-title" lines={['Certifications']} />
          <Reveal delay={0.06}>
            <ul className="mt-10 grid gap-2" role="tablist" aria-label="Certifications">
              {credentials.map((item, i) => (
                <li key={item.name}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={i === active}
                    onClick={() => setActive(i)}
                    onMouseEnter={() => setActive(i)}
                    className={`cred-tab${i === active ? ' is-active' : ''}`}
                  >
                    <span>{item.name}</span>
                    <span className="t-small text-slate-400">{item.issuer}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="lg:col-span-6 lg:col-start-7">
          <div className="panel panel--lit cred-card" role="tabpanel">
            <AnimatePresence mode="wait">
              <motion.div
                key={c.name}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease }}
              >
                <span className={`chip ${c.status === 'Certified' ? 'chip--green' : 'chip--violet'}`}>{c.status}</span>
                <h3 className="cred-card__title">{c.name}</h3>
                <p className="mt-3 text-[var(--lilac)]">{c.issuer}</p>
                <p className="mt-6 text-slate-300 max-w-[44ch]">{c.detail}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
