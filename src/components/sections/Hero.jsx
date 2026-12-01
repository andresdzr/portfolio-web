import { motion } from 'framer-motion';
import { profile } from '../../data/content';
import profilePhoto from '../../assets/andres-photo.jpg';

const ease = [0.16, 1, 0.3, 1];

// Opener. The backdrop is the orbit scene rendered once from src/world (see capture.html)
// in two layers rather than run as live 3D, so the page paints at once: Earth and stars
// below, the satellite above, floating, with its downlink drawn in CSS — a beam with pulses
// running down it and ripples spreading where it meets the surface. The stage keeps the
// renders' aspect and covers the screen, so the CSS beam stays on the dish at any size.
// The picture melts into the page colour at its foot, where Profile begins.
const TALL = '(max-aspect-ratio: 9/10)';

export default function Hero() {
  return (
    <section id="home" className="hero relative h-[100svh] overflow-hidden" aria-label="Introduction">
      <div className="hero-stage" aria-hidden="true">
        <picture>
          <source media={TALL} srcSet="/hero/orbit-tall-bg.webp" />
          <img src="/hero/orbit-wide-bg.webp" alt="" className="hero-layer" fetchpriority="high" decoding="async" />
        </picture>
        <div className="hero-craft">
          <picture>
            <source media={TALL} srcSet="/hero/orbit-tall-sat.webp" />
            <img src="/hero/orbit-wide-sat.webp" alt="" className="hero-layer hero-layer--sat" decoding="async" />
          </picture>
          <div className="hero-beam" />
        </div>
        <span className="hero-ripple" />
        <span className="hero-ripple" />
        <span className="hero-ripple" />
      </div>
      {/* neutral scrims so type stays readable, and the melt into the page below */}
      <div aria-hidden="true" className="hero-scrim absolute inset-0 z-10 pointer-events-none" />

      {/* the name */}
      <div className="absolute left-[var(--gutter)] top-[13vh] z-20">
        <h1 className="hero-word">
          <span className="mask">
            <motion.span
              className="block"
              initial={{ y: '105%' }}
              animate={{ y: 0 }}
              transition={{ duration: 1.2, ease, delay: 0.1 }}
            >
              Andrés
            </motion.span>
          </span>
          <span className="sr-only"> Díaz Ruano</span>
        </h1>
      </div>
      <div
        aria-hidden="true"
        className="absolute left-[var(--gutter)] top-[calc(13vh+17vw)] lg:left-auto lg:top-auto lg:right-[var(--gutter)] lg:bottom-[12vh] z-20"
      >
        <p className="hero-word hero-word--outline mask">
          <motion.span
            className="block"
            initial={{ y: '105%' }}
            animate={{ y: 0 }}
            transition={{ duration: 1.2, ease, delay: 0.22 }}
          >
            Díaz Ruano
          </motion.span>
        </p>
      </div>

      {/* who and what */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.7, ease }}
        className="absolute left-[var(--gutter)] bottom-[6vh] lg:bottom-[10vh] z-20 max-w-[320px]"
      >
        <div className="flex items-center gap-3 mb-4">
          <img src={profilePhoto} alt="Andrés Díaz Ruano" className="w-12 h-12 rounded-full object-cover" />
          <p className="t-small leading-snug">
            <span className="text-white">{profile.location}</span>
            <br />
            <span className="text-slate-300">UC3M · Politecnico di Milano</span>
          </p>
        </div>
        <p className="t-body text-slate-100 hero-skills">
          {/* two rows justified to one common width, so both lines read as a block */}
          {[['Telecom', 'Cloud'], ['Data', 'ML', 'AI']].map((row) => (
            <span key={row[0]} className="hero-skills__row">
              {row.flatMap((s, i) => [
                i > 0 && <span key={`${s}-sep`} className="hero-skills__sep" aria-hidden="true">|</span>,
                <span key={s}>{s}</span>,
              ])}
            </span>
          ))}
        </p>
      </motion.div>

      <nav aria-label="Profiles" className="absolute right-[var(--gutter)] top-[4vh] lg:top-[5vh] z-20">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.8, ease }}
          className="flex flex-row items-center gap-5 t-small"
        >
          <a href={profile.github} target="_blank" rel="noreferrer" className="hero-link">GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer" className="hero-link">LinkedIn</a>
          <a href="#contact" className="btn-primary">Get in touch</a>
        </motion.div>
      </nav>

      <div className="absolute left-1/2 -translate-x-1/2 bottom-5 z-20 t-small text-slate-300 hidden lg:flex flex-col items-center gap-2">
        Scroll
        <span className="scroll-line" aria-hidden="true" />
      </div>
    </section>
  );
}
