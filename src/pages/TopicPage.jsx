import { lazy } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageFooter from '../components/PageFooter';
import SceneSection from '../components/SceneSection';
import { Heading, Reveal } from '../components/Reveal';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { cloud, dataScience, telecom, credentials } from '../data/content';

const CloudNetwork = lazy(() => import('../components/three/CloudNetwork'));
const NeuralConstellation = lazy(() => import('../components/three/NeuralConstellation'));
const SatelliteDish = lazy(() => import('../components/three/SatelliteDish'));

// Everything about one discipline. The opening reuses the home section's 3D scene.
const TOPICS = {
  cloud: {
    title: ['Cloud and', 'DevOps'],
    data: cloud,
    tone: 'violet',
    glow: 'silver',
    side: 'left',
    scene: (d) => <CloudNetwork shiftX={d ? 2.2 : 0} />,
    next: { to: '/data', label: 'Data science and AI' },
  },
  data: {
    title: ['Data science', 'and AI'],
    data: dataScience,
    tone: 'green',
    glow: 'green',
    side: 'right',
    scene: (d) => <NeuralConstellation shiftX={d ? -3.8 : 0} />,
    next: { to: '/telecom', label: 'Signals and telecom' },
  },
  telecom: {
    title: ['Signals and', 'telecom'],
    data: telecom,
    tone: 'plain',
    glow: 'violet',
    side: 'left',
    scene: (d) => <SatelliteDish shiftX={d ? 3.6 : 0} yawOffset={Math.PI} />,
    next: { to: '/experience', label: 'Experience and education' },
  },
};

function Block({ title, children }) {
  return (
    <section className="topic-block wrap grid lg:grid-cols-12 gap-y-8 gap-x-8">
      <div className="lg:col-span-4">
        <Reveal>
          <h2 className="role-title topic-block__title">{title}</h2>
        </Reveal>
      </div>
      <div className="lg:col-span-8">{children}</div>
    </section>
  );
}

function Chips({ items, tone }) {
  return (
    <Reveal>
      <ul className="flex flex-wrap gap-2">
        {items.map((s) => (
          <li key={s} className={`chip chip--${tone}`}>{s}</li>
        ))}
      </ul>
    </Reveal>
  );
}

function ProjectRows({ items }) {
  return (
    <ul className="grid gap-3">
      {items.map((p, i) => (
        <Reveal as="li" key={p.name} delay={0.05 * i} className="panel panel--lit">
          <h3 className="text-white font-semibold">
            {p.to ? (
              <Link to={p.to} className="hover:text-[var(--lilac)] transition-colors">{p.name} →</Link>
            ) : (
              p.name
            )}
          </h3>
          <p className="mt-1 text-slate-300">{p.text}</p>
        </Reveal>
      ))}
    </ul>
  );
}

export default function TopicPage({ topic }) {
  const t = TOPICS[topic];
  const d = t.data;
  const isDesktop = useIsDesktop('(min-width: 1024px)');

  return (
    <>
      <PageHeader />
      <SceneSection id={topic} side={t.side} glow={t.glow} labelledBy={`${topic}-page-title`} scene={t.scene(isDesktop)}>
        <Heading id={`${topic}-page-title`} lines={t.title} as="h1" />
        <Reveal>
          <p className="t-lead text-slate-300 mt-6 max-w-[36ch]">{d.intro}</p>
        </Reveal>
        <Reveal delay={0.06} className="mt-8">
          <Chips items={d.highlights} tone={t.tone} />
        </Reveal>
      </SceneSection>

      <main className="grid gap-[clamp(5rem,9vw,8rem)]">
        {topic === 'cloud' && (
          <>
            <Block title="DevOps toolchain">
              <Chips items={d.devops} tone="green" />
            </Block>
            <Block title="AWS, by area">
              <dl className="grid gap-6">
                {d.awsGroups.map((g, i) => (
                  <Reveal key={g.group} delay={0.04 * i} className="area-row">
                    <dt className="text-white font-semibold">{g.group}</dt>
                    <dd>
                      <ul className="flex flex-wrap gap-2">
                        {g.services.map((s) => (
                          <li key={s} className="chip chip--violet">{s}</li>
                        ))}
                      </ul>
                    </dd>
                  </Reveal>
                ))}
              </dl>
            </Block>
            <Block title="Projects">
              <ProjectRows items={d.projects} />
            </Block>
            <Block title="Certifications">
              <ul className="grid gap-3">
                {credentials.slice(0, 3).map((c) => (
                  <Reveal as="li" key={c.name} className="flex flex-wrap items-baseline justify-between gap-3 panel panel--lit">
                    <span className="text-white font-medium">{c.name}</span>
                    <span className="t-small text-slate-400">{c.issuer} · {c.status}</span>
                  </Reveal>
                ))}
              </ul>
            </Block>
            <Block title="Also">
              <ul className="grid gap-2 text-slate-200">
                {d.items.map((x) => (
                  <Reveal as="li" key={x}>{x}</Reveal>
                ))}
              </ul>
            </Block>
          </>
        )}

        {topic === 'data' && (
          <>
            <Block title="Tools and methods">
              <Chips items={d.skills} tone="green" />
            </Block>
            <Block title="Projects and work">
              <ProjectRows items={d.projects} />
            </Block>
          </>
        )}

        {topic === 'telecom' && (
          <>
            <Block title="Core skills">
              <ul className="grid gap-3">
                {d.items.map((item, i) => (
                  <Reveal as="li" key={item} delay={0.03 * i} className="flex items-start gap-3 text-slate-200">
                    <span className="mt-[0.6em] w-1.5 h-1.5 rounded-full bg-[var(--lilac)] shrink-0" aria-hidden="true" />
                    {item}
                  </Reveal>
                ))}
              </ul>
            </Block>
            <Block title="Thesis">
              <ProjectRows items={d.projects} />
            </Block>
          </>
        )}
      </main>

      <PageFooter next={t.next} />
    </>
  );
}
