import { createRoot } from 'react-dom/client';
import ReactLab from './ReactLab';
import css from './embed.css?inline';

// Add this bundle's own styles to the page
const style = document.createElement('style');
style.textContent = css;
document.head.appendChild(style);

// Draw the React app into <div id="react-lab"> on the portfolio page
const el = document.getElementById('react-lab');
if (el) {
  createRoot(el).render(<ReactLab />);
}