import { useState } from 'react';

// A tab bar that shows one component at a time.
// `prefix` keeps the ids unique when several labs are on the same page.
function Lab({ tabs, label, prefix }) {
  const [active, setActive] = useState(tabs[0].id);
  const Current = tabs.find(t => t.id === active).Component;

  return (
    <div>
      <div className="lab-tabs" role="tablist" aria-label={label}>
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${prefix}-tab-${t.id}`}
            aria-selected={t.id === active}
            aria-controls={`${prefix}-panel`}
            className="lab-tab"
            onClick={() => setActive(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id={`${prefix}-panel`} role="tabpanel" aria-labelledby={`${prefix}-tab-${active}`}>
        <Current />
      </div>
    </div>
  );
}

export default Lab;