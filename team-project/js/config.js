/* =====================================================================
   Gaze · config.js
   Settings you may want to change: Firebase project, TURN server for calls, reactions, story length and themes.
   ===================================================================== */

/* =====================================================================
   CONFIG
   ===================================================================== */
const firebaseConfig = {
  apiKey: "AIzaSyCIHseG35rioPhaHJNfszFJ7z-gA7dop64",
  authDomain: "gaze-7f582.firebaseapp.com",
  projectId: "gaze-7f582",
  storageBucket: "gaze-7f582.firebasestorage.app",
  messagingSenderId: "638067877135",
  appId: "1:638067877135:web:52088efb0b774a5d8d0a7a",
  measurementId: "G-YNVJC547VY"
};

/* Calls. STUN (below) is enough on many home networks, but calls often fail on
   mobile data and school/office Wi-Fi without a TURN relay server.

   To turn on TURN (free, 20 GB a month):
     1. Sign up at https://www.metered.ca/tools/openrelay/
     2. In the dashboard, copy your app name and your TURN API key
     3. Paste the link below, e.g.
        'https://yourappname.metered.live/api/v1/turn/credentials?apiKey=YOUR_API_KEY'
   Leave it empty to use STUN only. */
const TURN_CREDENTIALS_URL = '';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const STORY_MS = 5000; // how long each story shows

/* Background themes (Menu → Theme). The colours themselves live in the CSS. */
const THEMES = [
  { id: 'sunset',   name: 'Sunset',   preview: 'linear-gradient(135deg, #6a5cff, #ec4899, #f59e0b)' },
  { id: 'ocean',    name: 'Ocean',    preview: 'linear-gradient(135deg, #38bdf8, #2563eb, #14b8a6)' },
  { id: 'forest',   name: 'Forest',   preview: 'linear-gradient(135deg, #4ade80, #16a34a, #0d9488)' },
  { id: 'midnight', name: 'Midnight', preview: 'linear-gradient(135deg, #0f172a, #1e1b4b, #4c1d95)' },
  { id: 'classic',  name: 'Classic',  preview: 'linear-gradient(135deg, #ffffff, #f0f2f5)' }
];
