import { createRoot } from 'react-dom/client';
import ReactLab from './ReactLab';
import { Week11Mon, Week11Fri } from './Week11Lab';
import { Week12Mon } from './Week12Lab';
import { Week12Fri } from './Week12FriLab';
import css from './embed.css?inline';

// Add this bundle's own styles to the page
const style = document.createElement('style');
style.textContent = css;
document.head.appendChild(style);

// Each placeholder <div id="..."> on the portfolio page gets its React lab
const labs = {
  'react-lab': ReactLab,            // Week 13-01
  'react-lab-w11-mon': Week11Mon,   // Week 11 Monday
  'react-lab-w11-fri': Week11Fri,   // Week 11 Friday
  'react-lab-w12-mon': Week12Mon,   // Week 12 Monday
  'react-lab-w12-fri': Week12Fri,   // Week 12 Friday
};

Object.entries(labs).forEach(([id, Component]) => {
  const el = document.getElementById(id);
  if (el) createRoot(el).render(<Component />);
});