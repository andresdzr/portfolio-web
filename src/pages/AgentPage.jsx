import PageHeader from '../components/PageHeader';
import PageFooter from '../components/PageFooter';
import IncidentPipeline from '../components/IncidentPipeline';
import LiveDemo from '../components/LiveDemo';
import { Heading, Reveal } from '../components/Reveal';
import { agent } from '../data/content';
import telegramShot from '../assets/telegram-throttling.png';

// The project page: what it is, the demo, how an incident travels, what it found, and why
// it is built the way it is.
export default function AgentPage() {
  return (
    <>
      <PageHeader />
      <section className="section" aria-labelledby="agent-page-title">
        <div className="wrap grid lg:grid-cols-12 gap-y-12 gap-x-8 items-center">
          <div className="lg:col-span-6">
            <Heading id="agent-page-title" as="h1" lines={['AWS incident', 'agent']} />
            <Reveal>
              <p className="t-lead text-slate-200 mt-6 max-w-[34ch]">{agent.tagline}</p>
            </Reveal>
            <Reveal delay={0.06}>
              <p className="mt-5 text-slate-300 max-w-[58ch]">{agent.summary}</p>
            </Reveal>
            <Reveal delay={0.1} className="mt-8 flex flex-wrap gap-3">
              <a href="#demo" className="btn-primary">Break it live <span aria-hidden="true">↓</span></a>
              <a href={agent.repo} target="_blank" rel="noreferrer" className="btn-ghost">Code on GitHub</a>
            </Reveal>
          </div>
          <Reveal delay={0.12} className="lg:col-span-6">
            <figure className="shot">
              <div className="shot__frame">
                <p className="shot__bar">
                  <span className="shot__dot" aria-hidden="true" />
                  Incident agent bot · Telegram
                </p>
                <img
                  src={telegramShot}
                  width="416"
                  height="399"
                  alt="Telegram message from the agent: throttling in incident-agent-demo-app caused by reserved concurrency 0, with the evidence lines, the proposed fix and the runbook it used"
                  className="shot__img"
                />
              </div>
              <figcaption className="mt-3 t-small text-slate-400">
                A real diagnosis as it reaches Telegram: a throttling fault, 4.5 s and $0.004.
              </figcaption>
            </figure>
          </Reveal>
        </div>
        <dl className="wrap mt-16 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {agent.stats.map((s, i) => (
            <Reveal key={s.label} delay={0.05 * i} className="panel panel--lit">
              <dt className="stat-value">{s.value}</dt>
              <dd className="mt-2 t-small text-slate-400">{s.label}</dd>
            </Reveal>
          ))}
        </dl>
      </section>

      <main className="grid gap-[clamp(5rem,9vw,8rem)]">
        <section id="demo" className="wrap" aria-labelledby="demo-title">
          <Heading id="demo-title" lines={['Break it yourself']} />
          <Reveal delay={0.06} className="mt-10">
            <LiveDemo />
          </Reveal>
        </section>

        <section className="wrap" aria-labelledby="flow-title">
          <Heading id="flow-title" lines={['How an incident', 'travels']} />
          <Reveal delay={0.06} className="mt-12">
            <IncidentPipeline />
          </Reveal>
        </section>

        <section className="wrap" aria-labelledby="results-title">
          <Heading id="results-title" lines={['What it found']} />
          <Reveal>
            <p className="mt-6 text-slate-300 max-w-[62ch]">
              Live runs on 2026-12-12, one injected fault each, with the tool-using agent and runbook retrieval.
            </p>
          </Reveal>
          <Reveal delay={0.06} className="mt-10 overflow-x-auto">
            <table className="results">
              <thead>
                <tr>
                  <th scope="col">Fault</th>
                  <th scope="col">What the agent concluded</th>
                  <th scope="col">Runbook cited</th>
                  <th scope="col">Tools</th>
                  <th scope="col">Time</th>
                  <th scope="col">Cost</th>
                </tr>
              </thead>
              <tbody>
                {agent.results.map((r) => (
                  <tr key={r.fault}>
                    <th scope="row">{r.label}</th>
                    <td>{r.finding}</td>
                    <td><code>{r.runbook}</code></td>
                    <td>{r.tools}</td>
                    <td>{r.seconds.toFixed(1)} s</td>
                    <td>${r.cost.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </section>

        <section className="wrap grid lg:grid-cols-12 gap-y-10 gap-x-8" aria-labelledby="decisions-title">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-[18vh]">
              <Heading id="decisions-title" lines={['Design', 'decisions']} />
            </div>
          </div>
          <dl className="lg:col-span-8 grid sm:grid-cols-2 gap-x-8 gap-y-10">
            {agent.decisions.map((d, i) => (
              <Reveal key={d.title} delay={0.04 * i}>
                <dt className="role-title">{d.title}</dt>
                <dd className="mt-3 text-slate-300">{d.text}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        <section className="wrap" aria-labelledby="stack-title">
          <Heading id="stack-title" lines={['Built with']} />
          <Reveal delay={0.06}>
            <ul className="mt-10 flex flex-wrap gap-2">
              {agent.stack.map((s) => (
                <li key={s} className="chip chip--violet">{s}</li>
              ))}
            </ul>
          </Reveal>
        </section>
      </main>

      <PageFooter next={{ to: '/cloud', label: 'Cloud and DevOps' }} />
    </>
  );
}
