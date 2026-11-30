import { profile } from '../data';

function About() {
  const initials = profile.name.split(' ').map(w => w[0]).join('');

  return (
    <section className="about">
      <div className="avatar" aria-hidden="true">{initials}</div>
      <h1>About me</h1>
      <p>{profile.bio}</p>

      <h2>Education</h2>
      <ul>
        {profile.education.map(e => (
          <li key={e.school}><strong>{e.school}</strong>: {e.detail}</li>
        ))}
      </ul>

      <h2>Skills</h2>
      <ul className="tags">
        {profile.skills.map(s => <li className="tag" key={s}>{s}</li>)}
      </ul>
    </section>
  );
}

export default About;