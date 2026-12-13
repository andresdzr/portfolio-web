import { Link, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';

const links = [
  { to: '/projects/incident-agent', label: 'Incident Agent' },
  { to: '/cloud', label: 'Cloud' },
  { to: '/data', label: 'Data & AI' },
  { to: '/telecom', label: 'Telecom' },
  { to: '/experience', label: 'Experience' },
];

// The bar on top of every topic page: the name back home, the other pages, one action.
export default function PageHeader() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="page-bar wrap"
    >
      <Link to="/" className="page-bar__name">Andrés Díaz Ruano</Link>
      <nav aria-label="Pages" className="page-bar__links">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => `page-bar__link${isActive ? ' is-active' : ''}`}>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <Link to="/#contact" className="btn-primary">Get in touch</Link>
    </motion.header>
  );
}
