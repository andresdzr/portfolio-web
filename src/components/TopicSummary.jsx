import { Link } from 'react-router-dom';
import { Heading, Reveal } from './Reveal';
import MoreLink from './MoreLink';

// One discipline on the home page, short: what it is, six skills, its projects by name,
// and the way into its own page. The 3D scene around it comes from SceneSection.
export default function TopicSummary({ id, lines, topic, tone = 'violet', projects = [] }) {
  return (
    <>
      <Heading id={`${id}-title`} lines={lines} />
      <Reveal>
        <p className="t-lead text-slate-300 mt-6 max-w-[36ch]">{topic.intro}</p>
      </Reveal>
      <Reveal delay={0.06}>
        <ul className="mt-8 flex flex-wrap gap-2">
          {topic.highlights.map((s) => (
            <li key={s} className={`chip chip--${tone}`}>{s}</li>
          ))}
        </ul>
      </Reveal>
      {projects.length > 0 && (
        <Reveal delay={0.1}>
          <ul className="mt-10 grid gap-1">
            {projects.map((p) => (
              <li key={p.name}>
                {p.to ? (
                  <Link to={p.to} className="summary-row">
                    <span>{p.name}</span>
                    <span aria-hidden="true" className="summary-row__arrow">→</span>
                  </Link>
                ) : (
                  <span className="summary-row summary-row--static">{p.name}</span>
                )}
              </li>
            ))}
          </ul>
        </Reveal>
      )}
      <Reveal delay={0.14} className="mt-10">
        <Link to={topic.path} className="btn-primary">
          See everything <span aria-hidden="true">→</span>
        </Link>
      </Reveal>
    </>
  );
}
