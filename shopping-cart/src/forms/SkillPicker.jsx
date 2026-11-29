import { useState } from 'react';

const SKILLS = ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Python'];

function SkillPicker() {
  const [selected, setSelected] = useState([]);

  function toggle(skill, checked) {
    setSelected(prev => (checked ? [...prev, skill] : prev.filter(s => s !== skill)));
  }

  return (
    <div>
      <p>Selected: {selected.length} / 3</p>
      {selected.length > 3 && (
        <p className="fg-error">Please select at most 3 skills.</p>
      )}
      <div className="fg-checks">
        {SKILLS.map(skill => (
          <label key={skill} className="fg-check">
            <input
              type="checkbox"
              checked={selected.includes(skill)}
              onChange={e => toggle(skill, e.target.checked)}
            />
            {skill}
          </label>
        ))}
      </div>
    </div>
  );
}

export default SkillPicker;