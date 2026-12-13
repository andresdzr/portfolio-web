import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heading, Reveal } from '../Reveal';
import { projects } from '../../data/content';

const ease = [0.16, 1, 0.3, 1];

// A ledger of projects. The row under the pointer (or the tapped one) opens to its description;
// rows with a page of their own link to it.
export default function Projects() {
  const [open, setOpen] = useState(0);

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="wrap">
        <Heading id="projects-title" lines={['Projects']} />
        <ul className="mt-12 ledger">
          {projects.map((p, i) => {
            const isOpen = open === i;
            const Row = p.to ? Link : 'div';
            return (
              <Reveal as="li" key={p.name} delay={0.04 * i} y={16}>
                <Row
                  {...(p.to ? { to: p.to } : { role: 'button', tabIndex: 0, onClick: () => setOpen(i) })}
                  className={`ledger__row${isOpen ? ' is-open' : ''}`}
                  onMouseEnter={() => setOpen(i)}
                  onFocus={() => setOpen(i)}
                  aria-expanded={p.to ? undefined : isOpen}
                >
                  <span className="ledger__name">{p.name}</span>
                  <span className="ledger__kind t-small">{p.kind}</span>
                  <span className="ledger__year t-small">{p.year}</span>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.span
                        className="ledger__text"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease }}
                      >
                        <span className="block pt-3 max-w-[64ch] text-slate-300">
                          {p.description}
                          {p.to && <span className="text-[var(--lilac)]"> Open →</span>}
                        </span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Row>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
