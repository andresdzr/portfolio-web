import { lazy, Suspense } from 'react';
import { Heading, Reveal } from '../Reveal';
import { useNear } from '../../hooks/useNear';
import { profile, profileFacts as facts } from '../../data/content';
import MoreLink from '../MoreLink';

const SignalField = lazy(() => import('../three/SignalField'));

export default function Profile() {
  // the 3D surface (and the code for it) loads only as the section approaches
  const [nearRef, near] = useNear();
  return (
    <section id="profile" className="section" aria-labelledby="profile-title">
      <div className="wrap grid lg:grid-cols-12 gap-y-12 gap-x-8">
        <div className="lg:col-span-5">
          <Heading id="profile-title" lines={['Profile &', 'education']} />
          <div ref={nearRef}>
            <Reveal delay={0.1} className="scene-frame mt-10 h-[320px] lg:h-[460px] lg:-ml-[var(--gutter)] lg:w-[calc(100%+var(--gutter)*2)]">
              {near && (
                <Suspense fallback={null}>
                  <SignalField />
                </Suspense>
              )}
            </Reveal>
          </div>
        </div>
        <div className="lg:col-span-7 lg:pt-3">
          <Reveal>
            <p className="t-lead text-slate-200 max-w-[34ch]">
              One degree taught me how a signal crosses an antenna, a channel and a circuit. The other, how to
              turn what arrives into a model that decides something. Now I run both on the cloud.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mt-6 text-slate-400 max-w-[60ch]">
              {profile.summary}
            </p>
          </Reveal>

          <dl className="mt-14 grid sm:grid-cols-2 gap-4">
            {facts.map((f, i) => (
              <Reveal key={f.value} delay={0.06 * i} className="panel panel--lit">
                <dt className="display text-[var(--t-lead)] font-semibold text-white">{f.value}</dt>
                <dd className="mt-2 t-small text-slate-400">{f.label}</dd>
              </Reveal>
            ))}
          </dl>
          <Reveal delay={0.1} className="mt-8">
            <MoreLink to="/experience">Experience and education</MoreLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
