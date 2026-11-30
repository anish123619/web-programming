import { useParams, useNavigate, Link } from 'react-router-dom';
import { projects } from '../data';

function ProjectDetail() {
  const { id } = useParams();          // always a string
  const navigate = useNavigate();
  const project = projects.find(p => p.id === id);

  if (!project) {
    return (
      <section>
        <h1>Project not found</h1>
        <p><Link to="/projects">Back to all projects</Link></p>
      </section>
    );
  }

  return (
    <article className="detail">
      <button type="button" className="btn secondary" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <h1>{project.title}</h1>
      <p>{project.summary}</p>
      <ul className="tags">
        {project.tech.map(t => <li className="tag" key={t}>{t}</li>)}
      </ul>
      <p>
        <a className="btn" href={project.demo} target="_blank" rel="noreferrer">Live demo</a>{' '}
        <a className="btn secondary" href={project.github} target="_blank" rel="noreferrer">GitHub</a>
      </p>
    </article>
  );
}

export default ProjectDetail;