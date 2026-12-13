import { Link } from 'react-router-dom';

// "Explore" link from a summary on the home page to its full page. The arrow slides on hover.
export default function MoreLink({ to, children = 'Explore', className = '' }) {
  return (
    <Link to={to} className={`more-link ${className}`}>
      <span>{children}</span>
      <span aria-hidden="true" className="more-link__arrow">→</span>
    </Link>
  );
}
