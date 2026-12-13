import { lazy, Suspense, useRef } from 'react';
import { motion, useScroll } from 'framer-motion';
import PageHeader from '../components/PageHeader';
import PageFooter from '../components/PageFooter';
import { Heading, Reveal } from '../components/Reveal';
import { useNear } from '../hooks/useNear';
import { profile, experience, education, languages } from '../data/content';

const SignalField = lazy(() => import('../components/three/SignalField'));

function Rail({ children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  return (
    <div ref={ref} className="relative pl-8">
      <span className="absolute left-0 top-2 bottom-2 w-px bg-white/10" aria-hidden="true" />
      <motion.span style={{ scaleY: scrollYProgress }} className="absolute left-0 top-2 bottom-2 w-px origin-top bg-[var(--lilac)]" aria-hidden="true" />
      <ol className="grid gap-16">{children}</ol>
    </div>
  );
}

function Stop({ title, accent, period, children }) {
  return (
    <li className="relative">
      <span className="absolute -left-[37px] top-2 w-[9px] h-[9px] rounded-full bg-[var(--lilac)]" aria-hidden="true" />
      <Reveal>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="role-title">
            {title} {accent && <span className="text-[var(--lilac)]">· {accent}</span>}
          </h3>
          <p className="t-small text-slate-400">{period}</p>
        </div>
        {children}
      </Reveal>
    </li>
  );
}

export default function ExperiencePage() {
  const [nearRef, near] = useNear();
  return (
    <>
      <PageHeader />
      <section className="section" aria-labelledby="experience-page-title">
        <div className="wrap grid lg:grid-cols-12 gap-y-10 gap-x-8 items-center">
          <div className="lg:col-span-6">
            <Heading id="experience-page-title" as="h1" lines={['Experience and', 'education']} />
            <Reveal>
              <p className="t-lead text-slate-300 mt-6 max-w-[34ch]">{profile.summary}</p>
            </Reveal>
          </div>
          <div ref={nearRef} className="lg:col-span-6">
            <Reveal delay={0.1} className="scene-frame h-[320px] lg:h-[440px]">
              {near && (
                <Suspense fallback={null}>
                  <SignalField />
                </Suspense>
              )}
            </Reveal>
          </div>
        </div>
      </section>

      <main className="grid gap-[clamp(5rem,9vw,8rem)]">
        <section className="wrap grid lg:grid-cols-12 gap-y-10 gap-x-8" aria-labelledby="work-title">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-[18vh]">
              <Heading id="work-title" lines={['Work']} />
            </div>
          </div>
          <div className="lg:col-span-8">
            <Rail>
              {experience.map((job) => (
                <Stop key={job.company} title={job.role} accent={job.company} period={job.period}>
                  <ul className="mt-4 grid gap-3 text-slate-200 max-w-[64ch]">
                    {job.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-3">
                        <span className="mt-[0.6em] w-1.5 h-1.5 rounded-full bg-[var(--lilac)] shrink-0" aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </Stop>
              ))}
            </Rail>
          </div>
        </section>

        <section className="wrap grid lg:grid-cols-12 gap-y-10 gap-x-8" aria-labelledby="education-title">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-[18vh]">
              <Heading id="education-title" lines={['Education']} />
            </div>
          </div>
          <div className="lg:col-span-8">
            <Rail>
              {education.map((e) => (
                <Stop key={e.school} title={e.school} period={`${e.place} · ${e.period}`}>
                  <p className="mt-3 text-slate-200">{e.degree}</p>
                  {e.points.length > 0 && (
                    <ul className="mt-3 grid gap-2 text-slate-300 max-w-[64ch]">
                      {e.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </Stop>
              ))}
            </Rail>
          </div>
        </section>

        <section className="wrap grid lg:grid-cols-12 gap-y-10 gap-x-8" aria-labelledby="languages-title">
          <div className="lg:col-span-4">
            <Heading id="languages-title" lines={['Languages']} />
          </div>
          <dl className="lg:col-span-8 grid sm:grid-cols-3 gap-4">
            {languages.map((l, i) => (
              <Reveal key={l.name} delay={0.05 * i} className="panel panel--lit">
                <dt className="stat-value">{l.name}</dt>
                <dd className="mt-2 t-small text-slate-400">{l.level}</dd>
              </Reveal>
            ))}
          </dl>
        </section>
      </main>

      <PageFooter next={{ to: '/projects/incident-agent', label: 'AWS Incident Agent' }} />
    </>
  );
}
