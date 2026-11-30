import { useState } from 'react';
import FeedbackForm from '../forms/FeedbackForm';
import ProfileEditor from '../forms/ProfileEditor';
import RegistrationWizard from '../forms/RegistrationWizard';
import BioField from '../forms/BioField';
import ContactForm from '../forms/ContactForm';
import SkillPicker from '../forms/SkillPicker';

function FormsExercises() {
  return (
    <>
      <h4>Exercise 1: Bio with a character counter</h4>
      <BioField />
      <h4>Exercise 2: Contact form</h4>
      <ContactForm />
      <h4>Exercise 3: Skill picker</h4>
      <SkillPicker />
    </>
  );
}

const TABS = [
  { id: 'feedback', label: 'Course Feedback Form', Component: FeedbackForm },
  { id: 'profile', label: 'Student Profile Editor', Component: ProfileEditor },
  { id: 'exercises', label: 'Forms Exercises', Component: FormsExercises },
  { id: 'wizard', label: 'Registration Wizard', Component: RegistrationWizard },
];

function ReactLab() {
  const [active, setActive] = useState('feedback');
  const Current = TABS.find(t => t.id === active).Component;

  return (
    <div>
      <div className="lab-tabs" role="tablist" aria-label="React form components">
        {TABS.map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === active}
            aria-controls="lab-panel"
            className="lab-tab"
            onClick={() => setActive(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="lab-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        <Current />
      </div>
    </div>
  );
}

export default ReactLab;