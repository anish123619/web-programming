import { useParams, useNavigate, Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { Spinner, ErrorMessage } from '../components/Status';
import { API, GITHUB_USER } from '../config';

function ProjectDetail() {
  const { name } = useParams(); // /projects/:name
  const navigate = useNavigate();

  const { data: repo, loading, error } = useFetch(`${API}/repos/${GITHUB_USER}/${name}`);
  const { data: commits, loading: commitsLoading, error: commitsError } = useFetch(
    `${API}/repos/${GITHUB_USER}/${name}/commits?per_page=3`
  );

  if (loading) return <Spinner label="Loading repository…" />;
  if (error) {
    return (
      <section>
        <ErrorMessage message={error} />
        <p><Link to="/projects">← Back to all projects</Link></p>
      </section>
    );
  }

  return (
    <article className="detail">
      <button type="button" className="btn secondary" onClick={() => navigate(-1)}>← Back</button>
      <h1>{repo.name}</h1>
      <p>{repo.description || 'No description yet.'}</p>

      <div className="stats">
        <div className="stat"><strong>{repo.stargazers_count}</strong><span>Stars</span></div>
        <div className="stat"><strong>{repo.forks_count}</strong><span>Forks</span></div>
        <div className="stat"><strong>{repo.open_issues_count}</strong><span>Open issues</span></div>
        <div className="stat"><strong>{repo.language || '–'}</strong><span>Main language</span></div>
      </div>

      <p className="muted">Last updated {new Date(repo.updated_at).toLocaleDateString()}</p>

      <p>
        <a className="btn" href={repo.html_url} target="_blank" rel="noreferrer">View on GitHub</a>{' '}
        {repo.homepage && (
          <a className="btn secondary" href={repo.homepage} target="_blank" rel="noreferrer">Live demo</a>
        )}
      </p>

      <h2>Last 3 commits</h2>
      {commitsLoading && <Spinner label="Loading commits…" />}
      {commitsError && <ErrorMessage message={commitsError} />}
      {commits && (
        <ul className="commit-list">
          {commits.map(c => (
            <li key={c.sha}>
              <code>{c.sha.slice(0, 7)}</code>{' '}
              <span>{c.commit.message.split('\n')[0]}</span>
              <small>
                {c.commit.author.name} · {new Date(c.commit.author.date).toLocaleDateString()}
              </small>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default ProjectDetail;
