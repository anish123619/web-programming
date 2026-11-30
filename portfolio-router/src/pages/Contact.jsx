import { useState } from 'react';

const EMPTY = { name: '', email: '', message: '' };

function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sentTo, setSentTo] = useState(null);

  // One handler for every field
  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email address';
    if (!form.message.trim()) errs.message = 'Message is required';

    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    console.log(form); // the homework asks to log it to the console
    setSentTo(form.name.trim());
    setForm(EMPTY);
  }

  if (sentTo) {
    return (
      <section>
        <h1>Thank you, {sentTo}!</h1>
        <p>Your message was logged to the browser console.</p>
        <button type="button" className="btn" onClick={() => setSentTo(null)}>Send another</button>
      </section>
    );
  }

  return (
    <section>
      <h1>Contact</h1>
      <form onSubmit={handleSubmit} noValidate className="form">
        {['name', 'email', 'message'].map(field => (
          <div className="field" key={field}>
            <label htmlFor={`c-${field}`}>{field[0].toUpperCase() + field.slice(1)}</label>
            {field === 'message' ? (
              <textarea
                id={`c-${field}`} name={field} rows={5}
                value={form[field]} onChange={handleChange}
                aria-invalid={!!errors[field]} aria-describedby={`c-${field}-error`}
              />
            ) : (
              <input
                id={`c-${field}`} name={field}
                type={field === 'email' ? 'email' : 'text'}
                value={form[field]} onChange={handleChange}
                aria-invalid={!!errors[field]} aria-describedby={`c-${field}-error`}
              />
            )}
            <span id={`c-${field}-error`} className="error">{errors[field]}</span>
          </div>
        ))}
        <button type="submit" className="btn">Send</button>
      </form>
    </section>
  );
}

export default Contact;