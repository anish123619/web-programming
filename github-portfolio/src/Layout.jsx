import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { profile } from './data';
import ErrorBoundary from './components/ErrorBoundary';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/projects', label: 'Projects' },
  { to: '/explorer', label: 'Explorer' },
  { to: '/exercises', label: 'Exercises' },
  { to: '/contact', label: 'Contact' },
];

function Layout() {
  const location = useLocation();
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
        <ErrorBoundary key={location.pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="footer">
        <p>{profile.university} · {profile.major}</p>
        <p>Built with React and React Router · data from the GitHub API</p>
      </footer>
    </div>
  );
}

export default Layout;