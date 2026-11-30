import Lab from './Lab';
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
  return <Lab label="React form components" prefix="w13" tabs={TABS} />;
}

export default ReactLab;