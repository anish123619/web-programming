import { Link } from 'react-router-dom';
import { courses } from '../data';

function Courses() {
  return (
    <section>
      <h1>Courses</h1>
      <ul className="list">
        {courses.map(c => (
          <li key={c.id}>
            <div>
              <strong>{c.title}</strong>
              <span>{c.instructor}</span>
            </div>
            <Link className="btn" to={`/courses/${c.id}`}>Details</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Courses;