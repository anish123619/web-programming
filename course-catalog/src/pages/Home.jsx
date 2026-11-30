import { Link } from 'react-router-dom';

function Home() {
  return (
    <section>
      <h1>Welcome to the Course Catalog</h1>
      <p>Browse the courses and read the details of each one.</p>
      <p>
        <Link className="btn" to="/courses">See the courses</Link>{' '}
        <Link className="btn secondary" to="/about">About this app</Link>
      </p>
    </section>
  );
}

export default Home;