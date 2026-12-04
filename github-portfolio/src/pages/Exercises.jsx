import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Spinner, ErrorMessage } from '../components/Status';

const tabs = [
  { to: '/exercises', label: 'Exercise 1', end: true },
  { to: '/exercises/2', label: 'Exercise 2' },
  { to: '/exercises/3', label: 'Exercise 3' },
  { to: '/exercises/4', label: 'Exercise 4' },
];

export function ExercisesLayout() {
  return (
    <section>
      <h1>API Integration: Exercises 1-4</h1>
      <nav aria-label="Exercises" className="filters">
        {tabs.map(t => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) => (isActive ? 'filter active' : 'filter')}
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
      <h2>Exercise 1: Why not an async useEffect?</h2>
      <p><strong>Question:</strong> Why can't you mark the useEffect callback itself as <code>async</code>?</p>
      <p>
        An async function always returns a Promise. React expects the effect to return nothing or a cleanup
        function. If it gets a Promise, it cannot use it as cleanup, so the cleanup never runs. That can cause
        memory leaks and "set state on an unmounted component" problems.
      </p>
      <p><strong>Fix:</strong> define an inner async function and call it inside the effect.</p>
      <pre>{`useEffect(() => {
  const load = async () => {
    const res = await fetch(url);
    setData(await res.json());
  };
  load();
}, [url]);`}</pre>
    </>
  );
}

// Exercise 2: fetch post #1 on mount, show the title or an error
function PostDetail() {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const res = await fetch('https://jsonplaceholder.typicode.com/posts/1', {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setPost(await res.json());
      } catch (e) {
        if (e.name !== 'AbortError') setError(e.message);
      } finally {
        // Skip this when the request was cancelled (React Strict Mode runs effects twice)
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, []);

  if (error) return <ErrorMessage message={error} />;
  if (loading || !post) return <Spinner label="Loading post #1…" />;
  return <h3>{post.title}</h3>;
}

export function Exercise2() {
  return (
    <>
      <h2>Exercise 2: Fetch post #1</h2>
      <p><strong>Task:</strong> a component that fetches post #1 from JSONPlaceholder on mount and shows the title, or an error message.</p>
      <p><strong>Live result:</strong></p>
      <PostDetail />
      <p className="muted">It uses the three states (loading, error, data), checks <code>res.ok</code>, and aborts the request on cleanup.</p>
    </>
  );
}

export function Exercise3() {
  const [text] = useState('{"title":"Hello","id":1}');
  const [parsed, setParsed] = useState(null);
  const [fromFetch, setFromFetch] = useState(null);

  async function runFetch() {
    const res = await fetch('https://jsonplaceholder.typicode.com/todos/1');
    setFromFetch(await res.json()); // reads the body stream and parses it
  }

  return (
    <>
      <h2>Exercise 3: JSON.parse vs response.json()</h2>
      <ul>
        <li><code>JSON.parse(text)</code> is <strong>synchronous</strong>. It turns a string you already have into an object.</li>
        <li><code>response.json()</code> is a Fetch method. It <strong>reads the response body and parses it</strong>, and returns a <strong>Promise</strong>.</li>
        <li>In a fetch workflow, use <code>await res.json()</code>. <code>JSON.parse(await res.text())</code> also works, but it is longer.</li>
      </ul>
      <p>
        <button type="button" className="btn" onClick={() => setParsed(JSON.parse(text))}>
          JSON.parse(&apos;{text}&apos;)
        </button>{' '}
        <button type="button" className="btn secondary" onClick={runFetch}>
          await res.json()
        </button>
      </p>
      {parsed && <pre>{`JSON.parse result:\n${JSON.stringify(parsed, null, 2)}`}</pre>}
      {fromFetch && <pre>{`res.json() result:\n${JSON.stringify(fromFetch, null, 2)}`}</pre>}
    </>
  );
}

export function Exercise4() {
  const [info, setInfo] = useState(null);

  async function inspect(url) {
    setInfo(null);
    const res = await fetch(url);
    setInfo({
      url,
      status: res.status,
      ok: res.ok,
      type: res.headers.get('content-type'),
    });
  }

  return (
    <>
      <h2>Exercise 4: Check status and content-type</h2>
      <pre>{`const res = await fetch('/api/data');
console.log(res.status);                      // 200, 404, 500
console.log(res.headers.get('content-type')); // "application/json"
if (!res.ok) throw new Error(\`HTTP error: \${res.status}\`);
const data = await res.json();`}</pre>
      <p><code>res.ok</code> is true for status 200-299. Always check it before parsing.</p>
      <p>
        <button type="button" className="btn" onClick={() => inspect('https://jsonplaceholder.typicode.com/posts/1')}>
          Fetch a post that exists
        </button>{' '}
        <button type="button" className="btn secondary" onClick={() => inspect('https://jsonplaceholder.typicode.com/posts/99999')}>
          Fetch one that does not exist
        </button>
      </p>
      {info && (
        <pre>{`URL: ${info.url}
res.status: ${info.status}
res.ok: ${String(info.ok)}
content-type: ${info.type}`}</pre>
      )}
    </>
  );
}
