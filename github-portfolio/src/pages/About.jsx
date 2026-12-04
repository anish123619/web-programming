import useFetch from '../hooks/useFetch';
import { Spinner, ErrorMessage } from '../components/Status';
import { profile } from '../data';
import { API, GITHUB_USER } from '../config';

function About() {
  const { data: user, loading, error } = useFetch(`${API}/users/${GITHUB_USER}`);

  return (
    <section className="about">
      <h1>About me</h1>

      {loading && <Spinner label="Loading my GitHub profile…" />}
      {error && <ErrorMessage message={error} />}
      {user && (
        <div className="gh-profile">
          <img className="gh-avatar" src={user.avatar_url} alt={`${user.login} on GitHub`} width="96" height="96" />
          <div>
            <h2>{user.name || user.login}</h2>
            <p>{user.bio || profile.headline}</p>
            <p className="muted">
              {user.followers} followers · {user.following} following · {user.public_repos} repos
            </p>
            <a className="btn" href={user.html_url} target="_blank" rel="noreferrer">GitHub profile</a>
          </div>
        </div>
      )}

      <p>{profile.bio}</p>

      <h2>Education</h2>
      <ul>
        {profile.education.map(e => (
          <li key={e.school}><strong>{e.school}</strong>: {e.detail}</li>
        ))}
      </ul>

      <h2>Skills</h2>
      <ul className="tags">
        {profile.skills.map(s => <li className="tag" key={s}>{s}</li>)}
      </ul>
    </section>
  );
}

export default About;
