import { useState } from 'react';

const EMPTY = { name: '', email: '', message: '' };

function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sentTo, setSentTo] = useState(null); // the name to thank

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    setErrors(p => ({ ...p, [name]: '' })); // clear this field's error as the user types
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim())    errs.name    = 'Name is required';
    if (!form.email.trim())   errs.email   = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Enter a valid email address';
    if (!form.message.trim()) errs.message = 'Message is required';

    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setSentTo(form.name.trim());
    setForm(EMPTY); // reset the form
  }

  if (sentTo) {
    return (
      <div>
        <p>Thank you, {sentTo}! We'll be in touch.</p>
        <button onClick={() => setSentTo(null)}>Send another message</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="fg-form">
      {['name', 'email', 'message'].map(field => (
        <div className="fg-field" key={field}>
          <label htmlFor={`contact-${field}`}>
            {field[0].toUpperCase() + field.slice(1)}
          </label>
          {field === 'message' ? (
            <textarea
              id={`contact-${field}`} name={field} rows={4}
              value={form[field]} onChange={handleChange}
              aria-invalid={!!errors[field]}
            />
          ) : (
            <input
              id={`contact-${field}`} name={field}
              value={form[field]} onChange={handleChange}
              aria-invalid={!!errors[field]}
            />
          )}
          {errors[field] && <p className="fg-error">{errors[field]}</p>}
        </div>
      ))}
      <button type="submit">Send</button>
    </form>
  );
}

export default ContactForm;