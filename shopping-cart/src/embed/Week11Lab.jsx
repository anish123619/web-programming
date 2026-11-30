import Lab from './Lab';

/* ---------- Week 11 Monday: Student Card lab ---------- */
function StudentCard({ name, id, major }) {
  return (
    <div className="card">
      <h2>{name}</h2>
      <p>ID: {id}</p>
      <p>Major: {major}</p>
    </div>
  );
}

function StudentCardDemo() {
  return <StudentCard name="Tamang Anish" id="202637595" major="Computer Engineering" />;
}

/* ---------- Week 11 Monday: Course Catalog practice ---------- */
const courses = [
  { id: 1, title: 'Web Programming', instructor: 'Dr. Toshpulatov', credits: 3, required: true },
  { id: 2, title: 'Database Systems', instructor: 'Dr. Kim', credits: 3, required: true },
  { id: 3, title: 'Mobile App Dev', instructor: 'Dr. Lee', credits: 2, required: false },
];

function CourseCard({ title, instructor, credits, required }) {
  return (
    <div className="course-card">
      <div className="course-top">
        <h3>{title}</h3>
        {required ? (
          <span className="badge badge-required">필수</span>
        ) : (
          <span className="badge badge-optional">선택</span>
        )}
      </div>
      <p>Instructor: {instructor}</p>
      <p>Credits: {credits}</p>
    </div>
  );
}

function CourseCatalog() {
  return (
    <div className="course-catalog">
      {courses.map(course => (
        <CourseCard
          key={course.id}
          title={course.title}
          instructor={course.instructor}
          credits={course.credits}
          required={course.required}
        />
      ))}
    </div>
  );
}

/* ---------- Week 11 Friday: Study Guide exercises ---------- */
const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><rect width='80' height='80' fill='%23cbd5e1'/><circle cx='40' cy='32' r='14' fill='%2394a3b8'/><ellipse cx='40' cy='72' rx='26' ry='20' fill='%2394a3b8'/></svg>";

function ProfileCard({ name, role, email, avatarUrl = DEFAULT_AVATAR }) {
  return (
    <div className="w11-profile">
      <img src={avatarUrl} alt={name} />
      <h3>{name}</h3>
      <p>{role}</p>
      <a href={`mailto:${email}`}>{email}</a>
    </div>
  );
}

const notifications = [
  { id: 1, type: 'success', message: 'Profile updated successfully' },
  { id: 2, type: 'warning', message: 'Password expires in 3 days' },
  { id: 3, type: 'info', message: 'New lecture materials available' },
];

function NotificationItem({ type, message }) {
  const icon = type === 'success' ? '✅' : type === 'warning' ? '⚠️' : 'ℹ️';
  return <li>{icon} {message}</li>;
}

function NotificationList() {
  return (
    <ul className="w11-list">
      {notifications.map(n => (
        <NotificationItem key={n.id} type={n.type} message={n.message} />
      ))}
    </ul>
  );
}

function Card({ title, children }) {
  return (
    <div className="w11-box">
      <h4>{title}</h4>
      {children}
    </div>
  );
}

function StudyGuideExercises() {
  return (
    <>
      <h4>Exercise 1: ProfileCard with a default prop</h4>
      <ProfileCard name="Tamang Anish" role="Student" email="student@example.com" />

      <h4>Exercise 2: Notifications</h4>
      <NotificationList />

      <h4>Exercise 3: Card with children</h4>
      <Card title="Lecture Topics">
        <ul className="w11-list">
          <li>Components</li>
          <li>Props</li>
        </ul>
      </Card>
      <Card title="Homework">
        <p>Build a student portfolio component</p>
      </Card>
    </>
  );
}

/* ---------- The two labs ---------- */
const MON_TABS = [
  { id: 'student', label: 'Student Card', Component: StudentCardDemo },
  { id: 'courses', label: 'Course Catalog', Component: CourseCatalog },
];

const FRI_TABS = [
  { id: 'exercises', label: 'Study Guide Exercises', Component: StudyGuideExercises },
];

export function Week11Mon() {
  return <Lab label="Week 11 Monday React components" prefix="w11mon" tabs={MON_TABS} />;
}

export function Week11Fri() {
  return <Lab label="Week 11 Friday React components" prefix="w11fri" tabs={FRI_TABS} />;
}