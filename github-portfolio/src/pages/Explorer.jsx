import { useState } from 'react';
import useFetch from '../hooks/useFetch';
import { Spinner, ErrorMessage } from '../components/Status';
import { API, GITHUB_USER } from '../config';

// Practice Challenge: GitHub Repository Explorer
function Explorer() {
  const [input, setInput] = useState(GITHUB_USER);     // what is typed
  const [username, setUsername] = useState(GITHUB_USER); // what was searched
  const [language, setLanguage] = useState('All');

  const { data: repos, loading, error } = useFetch(
    username ? `${API}/users/${encodeURIComponent(username)}/repos?per_page=10&sort=updated` : null
  );

  function handleSubmit(e) {
    e.preventDefault();
    setUsername(input.trim());
    setLanguage('All');
  }

  const languages = repos ? ['All', ...new Set(repos.map(r => r.language).filter(Boolean))] : ['All'];
  const visible = repos ? (language === 'All' ? repos : repos.filter(r => r.language === language)) : [];

  return (
    <section>
      <h1>GitHub Repository Explorer</h1>

      <form className="explorer-form" onSubmit={handleSubmit}>
        <label htmlFor="gh-user">GitHub username</label>
        <input
          id="gh-user"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="e.g. torvalds"
          autoComplete="off"
        />
        <button type="submit" className="btn">Search</button>
      </form>

      {loading && <Spinner label={`Fetching repos for ${username}…`} />}
      {error && (
        <ErrorMessage
          message={error.includes('404') ? `User "${username}" was not found. Check the spelling.` : error}
        />
      )}
      {!username && !loading && <p className="muted">Type a username and press Search.</p>}

      {repos && !loading && (
        <>
          <div className="explorer-tools">
            <label htmlFor="lang">Language filter</label>
            <select id="lang" value={language} onChange={e => setLanguage(e.target.value)}>
              {languages.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <span className="muted" aria-live="polite">{visible.length} of {repos.length} repos</span>
          </div>

          {repos.length === 0 && <p>This user has no public repositories.</p>}

          <div className="grid">
            {visible.map(r => (
              <a
                key={r.id}
                className="card repo-link-card"
                href={r.html_url}
                target="_blank"
                rel="noreferrer"
              >
                <h2>{r.name}</h2>
                <p>{r.description || 'No description.'}</p>
                <div className="repo-meta">
                  {r.language && <span className="badge">{r.language}</span>}
                  <span>⭐ {r.stargazers_count}</span>
                </div>
                <small className="muted">Updated {new Date(r.updated_at).toLocaleDateString()}</small>
              </a>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Explorer;
