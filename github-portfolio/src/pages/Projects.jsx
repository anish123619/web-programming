import { useState } from 'react';
import useFetch from '../hooks/useFetch';
import { Spinner, ErrorMessage } from '../components/Status';
import RepoCard from '../components/RepoCard';
import { API, GITHUB_USER } from '../config';

function Projects() {
  const { data: repos, loading, error } = useFetch(
    `${API}/users/${GITHUB_USER}/repos?sort=updated&per_page=10`
  );
  const [selected, setSelected] = useState('All');

  if (loading) return <Spinner label="Loading my repositories…" />;
  if (error) return <ErrorMessage message={error} />;

  const languages = ['All', ...new Set(repos.map(r => r.language).filter(Boolean))];
  const visible = selected === 'All' ? repos : repos.filter(r => r.language === selected);

  return (
    <section>
      <h1>Projects</h1>
      <p className="muted">My 10 most recently updated repositories, live from the GitHub API.</p>

      <div className="filters" role="group" aria-label="Filter by language">
        {languages.map(l => (
          <button
            key={l}
            type="button"
            className={l === selected ? 'filter active' : 'filter'}
            aria-pressed={l === selected}
            onClick={() => setSelected(l)}
          >
            {l}
          </button>
        ))}
      </div>

      <p className="muted" aria-live="polite">Showing {visible.length} of {repos.length} repositories</p>

      <div className="grid">
        {visible.map(r => <RepoCard key={r.id} repo={r} />)}
      </div>
    </section>
  );
}

export default Projects;
