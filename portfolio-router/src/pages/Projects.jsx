import { useState } from 'react';
import { Link } from 'react-router-dom';
import { projects } from '../data';

const allTech = ['All', ...new Set(projects.flatMap(p => p.tech))];

function Projects() {
  const [selected, setSelected] = useState('All');

  const visible = selected === 'All'
    ? projects
    : projects.filter(p => p.tech.includes(selected));

  return (
    <section>
      <h1>Projects</h1>

      <div className="filters" role="group" aria-label="Filter by technology">
        {allTech.map(t => (
          <button
            key={t}
            type="button"
            className={t === selected ? 'filter active' : 'filter'}
            onClick={() => setSelected(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid">
        {visible.map(p => (
          <article className="card" key={p.id}>
            <h2>{p.title}</h2>
            <p>{p.summary}</p>
            <ul className="tags">
              {p.tech.map(t => <li className="tag" key={t}>{t}</li>)}
            </ul>
            <Link className="btn" to={`/projects/${p.id}`}>View details</Link>
          </article>
        ))}
      </div>
    </section>
  );
}

export default Projects;