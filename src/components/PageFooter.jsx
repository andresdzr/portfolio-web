import { Link } from 'react-router-dom';
import { profile } from '../data/content';

// The close of every topic page: the way on to the other pages and back to contact.
export default function PageFooter({ next }) {
  return (
    <footer className="site-footer wrap section">
      {next && (
        <Link to={next.to} className="next-page">
          <span className="t-small text-slate-400">Next</span>
          <span className="next-page__title">{next.label} →</span>
        </Link>
      )}
      <div className="mt-16 flex flex-wrap justify-between gap-4 t-small text-slate-400">
        <Link to="/" className="hover:text-white transition-colors">← Back to the home page</Link>
        <span>{profile.location}</span>
        <Link to="/#contact" className="hover:text-white transition-colors">Contact</Link>
      </div>
    </footer>
  );
}
