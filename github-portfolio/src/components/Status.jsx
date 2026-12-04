export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorMessage({ message }) {
  return (
    <div className="error-box" role="alert">
      <strong>Something went wrong.</strong> {message}
    </div>
  );
}
