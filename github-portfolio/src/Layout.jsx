import { NavLink, Outlet } from 'react-router-dom';
import { profile } from './data';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/projects', label: 'Projects' },
  { to: '/explorer', label: 'Explorer' },
  { to: '/exercises', label: 'Exercises' },
  { to: '/contact', label: 'Contact' },
];

function Layout() {
  return (
    <div className="layout">
      <header className="navbar">
        <span className="brand">{profile.name}</span>
        <nav aria-label="Main">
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
        </nav>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <footer className="footer">
        <p>{profile.university} · {profile.major}</p>
        <p>Built with React and React Router · data from the GitHub API</p>
      </footer>
    </div>
  );
}

export default Layout;