import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { profile } from '../../data/content';
import profilePhoto from '../../assets/andres-photo.jpg';

const ease = [0.16, 1, 0.3, 1];

// Cinematic opener. The 3D world behind the page (src/world) opens on the satellite over
// Earth, and the scroll moves the camera in from the wide orbit shot to the craft, then up
// into the stars, where the picture melts into the page.
export default function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  const leftX = useTransform(scrollYProgress, [0, 0.4], ['0vw', '-40vw']);
  const rightX = useTransform(scrollYProgress, [0, 0.4], ['0vw', '40vw']);
  const wordsOpacity = useTransform(scrollYProgress, [0.08, 0.32], [1, 0]);
  const fade = useTransform(scrollYProgress, [0, 0.22], [1, 0]);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.05], [1, 0]);

  return (
    <section id="home" ref={ref} className="relative h-[320vh]" aria-label="Introduction">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* neutral scrims so type stays readable over bright frames */}
        <div aria-hidden="true" className="hero-scrim absolute inset-0 z-10 pointer-events-none" />

        {/* the name, over the wide shot */}
        <motion.div style={{ x: leftX, opacity: wordsOpacity }} className="absolute left-[var(--gutter)] top-[13vh] z-20">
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
        </motion.div>
        <motion.div
          aria-hidden="true"
          style={{ x: rightX, opacity: wordsOpacity }}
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
        </motion.div>

        {/* who and what */}
        <motion.div
          style={{ opacity: fade }}
          className="absolute left-[var(--gutter)] bottom-[6vh] lg:bottom-[10vh] z-20 max-w-[320px]"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.7, ease }}
          >
            <div className="flex items-center gap-3 mb-4">
              <img src={profilePhoto} alt="Andrés Díaz Ruano" className="w-12 h-12 rounded-full object-cover" />
              <p className="t-small leading-snug">
                <span className="text-white">{profile.location}</span>
                <br />
                <span className="text-slate-300">UC3M · Politecnico di Milano</span>
              </p>
            </div>
            <p className="t-body text-slate-100">
              Data and telecom engineer, from the antenna to the model to the cloud.
            </p>
          </motion.div>
        </motion.div>

        <motion.nav
          style={{ opacity: fade }}
          aria-label="Profiles"
          className="absolute right-[var(--gutter)] top-[4vh] lg:top-[5vh] z-20"
        >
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
        </motion.nav>

        <motion.div
          style={{ opacity: hintOpacity }}
          className="absolute left-1/2 -translate-x-1/2 bottom-5 z-20 t-small text-slate-300 hidden lg:flex flex-col items-center gap-2"
        >
          Scroll
          <span className="scroll-line" aria-hidden="true" />
        </motion.div>
      </div>
    </section>
  );
}
