import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';

const tabs = [
  { to: '/exercises', label: 'Exercise 1', end: true },
  { to: '/exercises/2', label: 'Exercise 2' },
  { to: '/exercises/3', label: 'Exercise 3' },
  { to: '/exercises/4', label: 'Exercise 4' },
];

// Exercise 4 in action: this is a layout and <Outlet /> shows the child page.
export function ExercisesLayout() {
  return (
    <section>
      <h1>Router Study Guide: Exercises 1-4</h1>
      <nav aria-label="Exercises" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        {tabs.map(t => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <div className="exercise-box">
        <Outlet />
      </div>
    </section>
  );
}

export function Exercise1() {
  return (
    <>
      <h2>Exercise 1: &lt;Link&gt; vs &lt;a href&gt;</h2>
      <p><strong>Question:</strong> What does <code>&lt;Link to="/profile"&gt;</code> do differently from <code>&lt;a href="/profile"&gt;</code> in a React SPA?</p>
      <p><strong>Answer:</strong></p>
      <ul>
        <li><code>&lt;Link&gt;</code> changes the URL with the history API and re-renders only the matching component. There is no page reload and no new request, and React state is kept.</li>
        <li><code>&lt;a href&gt;</code> makes the browser load a new page. It fetches <code>index.html</code> again and all React state is lost.</li>
      </ul>
      <p>
        Try it: <Link to="/about">Link to About</Link> (stays inside the app).
      </p>
    </>
  );
}

// Exercise 2: route /exercises/products/:productId/reviews/:reviewId
export function ReviewDetail() {
  const { productId, reviewId } = useParams();
  return (
    <>
      <h2>Review {reviewId} for Product {productId}</h2>
      <p>Read from the URL with useParams. They are strings: {typeof productId}, {typeof reviewId}.</p>
      <p>Number(productId) + 1 = {Number(productId) + 1}</p>
      <p><Link to="/exercises/2">← Back to Exercise 2</Link></p>
    </>
  );
}

export function Exercise2() {
  return (
    <>
      <h2>Exercise 2: Two URL parameters</h2>
      <p><strong>Question:</strong> The route is <code>/products/:productId/reviews/:reviewId</code>. Write the useParams call.</p>
      <pre>{`const { productId, reviewId } = useParams();
// /products/42/reviews/7 → productId="42", reviewId="7"`}</pre>
      <p>Values from useParams are always strings. Convert with <code>Number()</code> when you need a number.</p>
      <p>Live demo (this uses the real route):</p>
      <ul>
        <li><Link to="/exercises/products/42/reviews/7">/products/42/reviews/7</Link></li>
        <li><Link to="/exercises/products/5/reviews/13">/products/5/reviews/13</Link></li>
      </ul>
    </>
  );
}

export function Exercise3() {
  const navigate = useNavigate();
  const [name, setName] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    navigate('/exercises/success', { replace: true });
  }

  return (
    <>
      <h2>Exercise 3: Redirect after submit</h2>
      <p><strong>Question:</strong> After a successful submit, go to /success and stop the Back button from returning to the form.</p>
      <pre>{`const navigate = useNavigate();
navigate('/success', { replace: true });`}</pre>
      <p><code>replace: true</code> replaces the current history entry instead of adding one, so Back skips the form.</p>
      <form onSubmit={handleSubmit}>
        <label>
          Your name{' '}
          <input value={name} onChange={e => setName(e.target.value)} required />
        </label>{' '}
        <button type="submit">Submit and redirect</button>
      </form>
    </>
  );
}

export function Success() {
  return (
    <>
      <h2>✅ Success</h2>
      <p>The form was submitted. Press the browser Back button: it will not return to the form, because of <code>replace: true</code>.</p>
      <p><Link to="/exercises/3">Open the form again</Link></p>
    </>
  );
}

export function Exercise4() {
  return (
    <>
      <h2>Exercise 4: &lt;Outlet /&gt;</h2>
      <p><strong>Purpose:</strong> <code>&lt;Outlet /&gt;</code> is a placeholder inside a parent (layout) component. It marks where the matched child route is rendered.</p>
      <p><strong>Where it goes:</strong> inside the layout component, for example between a navbar and a footer. When the URL matches a child route, that child appears in place of the Outlet.</p>
      <p>You are looking at it now. This page uses two layouts:</p>
      <ul>
        <li><code>Layout</code> has the top navbar and footer, with an Outlet for each page.</li>
        <li><code>ExercisesLayout</code> has the Exercise 1-4 tabs, with an Outlet for the open exercise.</li>
      </ul>
    </>
  );
}
