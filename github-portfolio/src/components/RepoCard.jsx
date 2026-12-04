import { Link } from 'react-router-dom';

function RepoCard({ repo }) {
  return (
    <article className="card">
      <h2>{repo.name}</h2>
      <p>{repo.description || 'No description yet.'}</p>
      <div className="repo-meta">
        {repo.language && <span className="badge">{repo.language}</span>}
        <span>★ {repo.stargazers_count}</span>
        <span>⑂ {repo.forks_count}</span>
      </div>
      {repo.topics && repo.topics.length > 0 && (
        <ul className="tags">
          {repo.topics.map(t => <li className="tag" key={t}>{t}</li>)}
        </ul>
      )}
      <p className="repo-links">
        <Link className="btn" to={`/projects/${repo.name}`}>Details</Link>{' '}
        <a className="btn secondary" href={repo.html_url} target="_blank" rel="noreferrer">GitHub</a>
        {repo.homepage && (
          <>{' '}<a className="btn secondary" href={repo.homepage} target="_blank" rel="noreferrer">Live demo</a></>
        )}
      </p>
    </article>
  );
}

export default RepoCard;
