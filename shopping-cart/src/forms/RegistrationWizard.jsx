import { useState } from 'react';

const INITIAL = {
  name: '',
  email: '',
  username: '',
  password: '',
  confirm: '',
  role: 'student',
  newsletter: false,
};

const ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'ta', label: 'TA' },
  { value: 'instructor', label: 'Instructor' },
];

// Returns an errors object for ONE step. An empty object means that step is valid.
function validateStep(step, form) {
  const errs = {};

  if (step === 1) {
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email address';
  }

  if (step === 2) {
    if (form.username.length < 3) errs.username = 'Username must be at least 3 characters';
    else if (/\s/.test(form.username)) errs.username = 'Username cannot contain spaces';
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (!form.confirm) errs.confirm = 'Please confirm your password';
    else if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
  }

  return errs;
}

function RegistrationWizard() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL);
  const [touched, setTouched] = useState({});
  const [done, setDone] = useState(false);

  // One handler for every field
  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  }

  // Remember which fields the user has visited, so errors don't show too early
  function handleBlur(e) {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  }

  // Computed during render, not stored in state
  const errors = validateStep(step, form);
  const stepValid = Object.keys(errors).length === 0;

  // Show an error only for a field the user has left
  const shown = field => (touched[field] ? errors[field] : undefined);

  function next() {
    if (stepValid) setStep(s => s + 1);
  }

  function previous() {
    setStep(s => s - 1); // form data stays in state, so nothing is lost
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (step !== 3) return;
    console.log(form); // the full form object
    setDone(true);
  }

  function restart() {
    setForm(INITIAL);
    setTouched({});
    setStep(1);
    setDone(false);
  }

  if (done) {
    return (
      <div className="pe-preview">
        <h3>Registration complete</h3>
        <p>Thanks, {form.name}! The full form was printed to the browser console.</p>
        <button onClick={restart}>Start again</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="pe-form">
      <div className="wiz-progress">
        <strong>Step {step} of 3</strong>
        <div className="wiz-bar" aria-hidden="true">
          <div className="wiz-bar-fill" style={{ width: `${(step / 3) * 100}%` }} />
        </div>
      </div>

      {step === 1 && (
        <>
          <h3>Personal info</h3>

          <div className="pe-field">
            <label htmlFor="name">Name</label>
            <input
              id="name" name="name" value={form.name}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={!!shown('name')} aria-describedby="name-error"
            />
            <span id="name-error" className="pe-error">{shown('name')}</span>
          </div>

          <div className="pe-field">
            <label htmlFor="email">Email</label>
            <input
              id="email" name="email" type="email" value={form.email}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={!!shown('email')} aria-describedby="email-error"
            />
            <span id="email-error" className="pe-error">{shown('email')}</span>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h3>Account setup</h3>

          <div className="pe-field">
            <label htmlFor="username">Username</label>
            <input
              id="username" name="username" value={form.username}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={!!shown('username')} aria-describedby="username-error"
            />
            <span id="username-error" className="pe-error">{shown('username')}</span>
          </div>

          <div className="pe-field">
            <label htmlFor="password">Password</label>
            <input
              id="password" name="password" type="password" value={form.password}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={!!shown('password')} aria-describedby="password-error"
            />
            <span id="password-error" className="pe-error">{shown('password')}</span>
          </div>

          <div className="pe-field">
            <label htmlFor="confirm">Confirm password</label>
            <input
              id="confirm" name="confirm" type="password" value={form.confirm}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={!!shown('confirm')} aria-describedby="confirm-error"
            />
            <span id="confirm-error" className="pe-error">{shown('confirm')}</span>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h3>Preferences</h3>

          <fieldset className="pe-field">
            <legend>Role</legend>
            <div>
              {ROLES.map(r => (
                <label key={r.value} className="pe-radio">
                  <input
                    type="radio" name="role" value={r.value}
                    checked={form.role === r.value} onChange={handleChange}
                  />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="pe-radio">
            <input
              type="checkbox" name="newsletter"
              checked={form.newsletter} onChange={handleChange}
            />
            Subscribe to the newsletter
          </label>

          <div className="wiz-summary">
            <h4>Review</h4>
            <dl>
              <dt>Name</dt><dd>{form.name}</dd>
              <dt>Email</dt><dd>{form.email}</dd>
              <dt>Username</dt><dd>{form.username}</dd>
              <dt>Password</dt><dd>{'•'.repeat(form.password.length)}</dd>
              <dt>Role</dt><dd>{ROLES.find(r => r.value === form.role).label}</dd>
              <dt>Newsletter</dt><dd>{form.newsletter ? 'Yes' : 'No'}</dd>
            </dl>
          </div>
        </>
      )}

      <div className="wiz-actions">
        {step > 1 && (
          <button type="button" className="wiz-secondary" onClick={previous}>
            Previous
          </button>
        )}
        {step < 3 && (
          <button type="button" onClick={next} disabled={!stepValid}>
            Next
          </button>
        )}
        {step === 3 && <button type="submit">Submit</button>}
      </div>
    </form>
  );
}

export default RegistrationWizard;