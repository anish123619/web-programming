import { useState, useEffect } from 'react';
import Lab from './Lab';
import GitHubProfile from '../github/GitHubProfile';
import WeatherDashboard from '../weather/WeatherDashboard';
import UserProfile from '../effects/UserProfile';
import Stopwatch from '../effects/Stopwatch';

// Exercise 1 for the portfolio page: it changes the browser tab's title,
// and restores the portfolio's own title instead of a fixed one.
function EmbeddedTitleEditor() {
  const [original] = useState(() => document.title);
  const [text, setText] = useState('');

  useEffect(() => {
    document.title = text || original;
    return () => { document.title = original; }; // cleanup on unmount or change
  }, [text, original]);

  return (
    <div>
      <input
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Type to change tab title…"
        aria-label="New tab title"
      />
      <p className="pe-muted">Watch the browser tab at the top while you type.</p>
    </div>
  );
}

function EffectExercises() {
  return (
    <div className="fri-block">
      <h4>Exercise 1: Title editor</h4>
      <EmbeddedTitleEditor />
      <h4>Exercise 2: Fetch a user</h4>
      <UserProfile />
      <h4>Exercise 3: Stopwatch</h4>
      <Stopwatch />
    </div>
  );
}

const FRI_TABS = [
  { id: 'github', label: 'GitHub User Lookup', Component: GitHubProfile },
  { id: 'effects', label: 'useEffect Exercises', Component: EffectExercises },
  { id: 'weather', label: 'Weather Dashboard', Component: WeatherDashboard },
];

export function Week12Fri() {
  return <Lab label="Week 12 Friday React components" prefix="w12fri" tabs={FRI_TABS} />;
}