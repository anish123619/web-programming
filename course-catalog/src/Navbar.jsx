import { NavLink } from 'react-router-dom';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/courses', label: 'Courses' },
  { to: '/about', label: 'About' },
];

function Navbar() {
  return (
    <nav className="navbar" aria-label="Main">
      <strong className="brand">Course Catalog</strong>
      <div className="links">
        {links.map(l => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            {l.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default Navbar;