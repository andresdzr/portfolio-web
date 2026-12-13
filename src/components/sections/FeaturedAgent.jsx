import { Link } from 'react-router-dom';
import { Heading, Reveal } from '../Reveal';
import IncidentPipeline from '../IncidentPipeline';
import { agent } from '../../data/content';

// The project the site leads with: what it does, its numbers, the path of an incident
// (playing on its own), and the way to the live demo.
export default function FeaturedAgent() {
  return (
    <section id="agent" className="section" aria-labelledby="agent-title">
      <div className="wrap">
        <div className="grid lg:grid-cols-12 gap-y-10 gap-x-8 items-end">
          <div className="lg:col-span-7">
            <Heading id="agent-title" lines={['AWS incident', 'agent']} />
            <Reveal>
              <p className="t-lead text-slate-200 mt-6 max-w-[38ch]">{agent.tagline}</p>
            </Reveal>
            <Reveal delay={0.06}>
              <p className="mt-5 text-slate-300 max-w-[60ch]">{agent.summary}</p>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-5 flex flex-wrap gap-3 lg:justify-end">
            <Link to="/projects/incident-agent#demo" className="btn-primary">
              Break it live <span aria-hidden="true">→</span>
            </Link>
            <Link to="/projects/incident-agent" className="btn-ghost">How it works</Link>
          </Reveal>
        </div>

        <dl className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {agent.stats.map((s, i) => (
            <Reveal key={s.label} delay={0.05 * i} className="panel panel--lit">
              <dt className="stat-value">{s.value}</dt>
              <dd className="mt-2 t-small text-slate-400">{s.label}</dd>
            </Reveal>
          ))}
        </dl>

        <Reveal delay={0.1} className="mt-16">
          <IncidentPipeline />
        </Reveal>
      </div>
    </section>
  );
}
