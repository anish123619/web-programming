import { useState } from 'react';

const TOPICS = ['HTML', 'CSS', 'JavaScript', 'Git', 'React'];

const RATINGS = [
  { value: '5', label: '★★★★★ (5 stars)' },
  { value: '4', label: '★★★★ (4 stars)' },
  { value: '3', label: '★★★ (3 stars)' },
];

const MAX_COMMENTS = 300;
const EMPTY = { name: '', studentId: '', rating: '', comments: '' };

function FeedbackForm() {
  const [form, setForm] = useState(EMPTY);
  const [topics, setTopics] = useState([]);
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [thanks, setThanks] = useState(null);

  // One handler for the text fields, the radios and the textarea
  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: name === 'comments' ? value.slice(0, MAX_COMMENTS) : value,
    }));
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  }

  function toggleTopic(topic, checked) {
    setTopics(prev => (checked ? [...prev, topic] : prev.filter(t => t !== topic)));
  }

  // An errors object. An empty object means everything is valid.
  const errors = {};
  if (!form.name.trim()) errors.name = 'Name is required';
  if (!form.studentId) errors.studentId = 'Student ID is required';
  else if (!/^\d{8}$/.test(form.studentId)) errors.studentId = 'Student ID must be exactly 8 digits';
  if (!form.rating) errors.rating = 'Please choose a rating';

  // Show an error only after the user has left the field, or tried to submit
  const shown = field => (touched[field] || attempted ? errors[field] : undefined);

  // Bonus: Submit stays disabled while a required field is empty
  const requiredEmpty = !form.name.trim() || !form.studentId || !form.rating;

  function handleSubmit(e) {
    e.preventDefault();
    setAttempted(true);
    if (Object.keys(errors).length > 0) return;

    console.log({ ...form, topics });
    setThanks({ name: form.name.trim(), rating: form.rating, topics });
  }

  function reset() {
    setForm(EMPTY);
    setTopics([]);
    setTouched({});
    setAttempted(false);
    setThanks(null);
  }

  if (thanks) {
    return (
      <div className="pe-preview">
        <h3>Thank you, {thanks.name}!</h3>
        <p>Your feedback was received. You gave the course {thanks.rating} stars.</p>
        {thanks.topics.length > 0 && <p>Topics covered well: {thanks.topics.join(', ')}</p>}
        <button onClick={reset}>Send another response</button>
      </div>
    );
  }

  const left = MAX_COMMENTS - form.comments.length;

  return (
    <form onSubmit={handleSubmit} noValidate className="pe-form fb-form">
      <div className="pe-field">
        <label htmlFor="fb-name">Student name</label>
        <input
          id="fb-name" name="name" value={form.name}
          onChange={handleChange} onBlur={handleBlur}
          aria-invalid={!!shown('name')} aria-describedby="fb-name-error"
        />
        <span id="fb-name-error" className="pe-error">{shown('name')}</span>
      </div>

      <div className="pe-field">
        <label htmlFor="fb-id">Student ID (8 digits)</label>
        <input
          id="fb-id" name="studentId" type="number" inputMode="numeric"
          value={form.studentId}
          onChange={handleChange} onBlur={handleBlur}
          aria-invalid={!!shown('studentId')} aria-describedby="fb-id-error"
        />
        <span id="fb-id-error" className="pe-error">{shown('studentId')}</span>
      </div>

      <fieldset className="pe-field">
        <legend>Rating</legend>
        <div>
          {RATINGS.map(r => (
            <label key={r.value} className="pe-radio">
              <input
                type="radio" name="rating" value={r.value}
                checked={form.rating === r.value}
                onChange={handleChange} onBlur={handleBlur}
              />
              {r.label}
            </label>
          ))}
        </div>
        <span className="pe-error">{shown('rating')}</span>
      </fieldset>

      <fieldset className="pe-field">
        <legend>Topics covered well (optional)</legend>
        <div className="fg-checks">
          {TOPICS.map(topic => (
            <label key={topic} className="fg-check">
              <input
                type="checkbox"
                checked={topics.includes(topic)}
                onChange={e => toggleTopic(topic, e.target.checked)}
              />
              {topic}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="pe-field">
        <label htmlFor="fb-comments">Comments</label>
        <textarea
          id="fb-comments" name="comments" rows={4}
          value={form.comments} onChange={handleChange}
        />
        <span className={left < 30 ? 'pe-count pe-over' : 'pe-count'}>
          {form.comments.length} / {MAX_COMMENTS}
        </span>
      </div>

      <button type="submit" disabled={requiredEmpty}>Submit feedback</button>
    </form>
  );
}

export default FeedbackForm;