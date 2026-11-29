import { useState } from 'react';

function BioField() {
  const [bio, setBio] = useState('');
  const MAX = 200;
  const remaining = MAX - bio.length;

  return (
    <div className="fg-field">
      <label htmlFor="bio-field">Your bio</label>
      <textarea
        id="bio-field"
        value={bio}
        onChange={e => setBio(e.target.value.slice(0, MAX))}
        rows={4}
        placeholder="Your bio"
      />
      <p className={remaining < 20 ? 'fg-count fg-warn' : 'fg-count'}>
        {bio.length} / {MAX}
        {bio.length === MAX && ' (limit reached)'}
      </p>
    </div>
  );
}

export default BioField;