import { Link } from 'react-router-dom';
import { profile, projects } from '../data';

function Home() {
  // Computed from the data, so the numbers stay correct when you add a project
  const techCount = new Set(projects.flatMap(p => p.tech)).size;

  return (
    <>
      <section className="hero">
        <h1>Hi, I'm {profile.name}</h1>
        <p>{profile.headline}</p>
        <Link className="btn" to="/projects">See my projects</Link>
      </section>

      <section className="stats" aria-label="Quick facts">
        <div className="stat"><strong>{projects.length}</strong><span>Projects</span></div>
        <div className="stat"><strong>{techCount}</strong><span>Technologies</span></div>
        <div className="stat"><strong>13</strong><span>Weeks of web programming</span></div>
      </section>
    </>
  );
}

export default Home;