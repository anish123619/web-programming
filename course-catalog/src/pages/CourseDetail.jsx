import { useParams, Link } from 'react-router-dom';
import { courses } from '../data';

function CourseDetail() {
  const { id } = useParams();                       // always a string
  const course = courses.find(c => c.id === Number(id));

  if (!course) {
    return (
      <section>
        <h1>Course not found</h1>
        <p><Link to="/courses">Back to all courses</Link></p>
      </section>
    );
  }

  return (
    <article>
      <h1>{course.title}</h1>
      <dl className="facts">
        <dt>Course number</dt><dd>{course.id}</dd>
        <dt>Instructor</dt><dd>{course.instructor}</dd>
        <dt>Credits</dt><dd>{course.credits}</dd>
      </dl>
      <p><Link className="btn secondary" to="/courses">← All courses</Link></p>
    </article>
  );
}

export default CourseDetail;