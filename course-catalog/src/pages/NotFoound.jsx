import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <section>
      <h1>404: Page not found</h1>
      <p>That address does not exist. <Link to="/">Go back home</Link></p>
    </section>
  );
}

export default NotFound;