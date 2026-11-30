/* =====================================================================
   Gaze · helpers.js
   Small shared helpers: element builder, avatars, date/time formatting and image resizing.
   ===================================================================== */

const $id = id => document.getElementById(id);
const TS = () => firebase.database.ServerValue.TIMESTAMP;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function isImg(u) { return typeof u === 'string' && u.startsWith('data:image/'); }
function isAudio(u) { return typeof u === 'string' && u.startsWith('data:audio/'); }
function fmtDur(s) {
  s = Math.max(0, Math.floor(s || 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
/* Short text describing a message, for chat-list previews and reply quotes. */
function msgPreview(m) {
  if (!m) return '';
  if (m.deleted) return 'Message deleted';
  if (m.poll) return '📊 ' + (m.poll.question || 'Poll');
  if (m.text) return m.text.slice(0, 80);
  if (isAudio(m.audio)) return '🎤 Voice message';
  if (isImg(m.image)) return '📷 Photo';
  return '';
}
/* Group avatar: the group photo if one is set, otherwise the people icon. */
function setGroupAvatar(a, photo) {
  if (isImg(photo)) { a.style.backgroundImage = `url("${photo}")`; a.textContent = ''; }
  else { a.style.backgroundImage = ''; a.innerHTML = '<i class="fas fa-users" style="font-size:0.55em"></i>'; }
}
function setAvatar(a, name, url) {
  if (isImg(url)) { a.style.backgroundImage = `url("${url}")`; a.textContent = ''; }
  else { a.style.backgroundImage = ''; a.textContent = (name || '?').charAt(0).toUpperCase(); }
}
function makeAvatar(name, url, extraClass) {
  const a = el('div', 'avatar' + (extraClass ? ' ' + extraClass : ''));
  setAvatar(a, name, url);
  return a;
}
function groupAvatar(extraClass, photo) {
  const a = el('div', 'avatar' + (extraClass ? ' ' + extraClass : ''));
  setGroupAvatar(a, photo);
  return a;
}
const sameDay = (a, b) => a.toDateString() === b.toDateString();
function fmtTime(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
function fmtListTime(ts) {
  if (!ts) return '';
  const d = new Date(ts), n = new Date();
  if (sameDay(d, n)) return fmtTime(ts);
  if ((n - d) / 86400000 < 7) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
function fmtDay(ts) {
  const d = new Date(ts), n = new Date(), y = new Date(Date.now() - 86400000);
  if (sameDay(d, n)) return 'Today';
  if (sameDay(d, y)) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
}
function fmtAgo(ts) {
  const m = Math.max(0, Math.floor((Date.now() - (ts || 0)) / 60000));
  if (m < 1) return 'Just now';
  if (m < 60) return m + 'm';
  return Math.floor(m / 60) + 'h';
}
function fmtLastSeen(ts) {
  if (!ts) return 'Offline';
  const d = new Date(ts);
  if (sameDay(d, new Date())) return 'Last seen ' + fmtTime(ts);
  return 'Last seen ' + d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + fmtTime(ts);
}

/* Resize an image file to a JPEG data URL. square=true centre-crops. */
function resizeImage(file, maxDim, quality, square) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      if (square) {
        const side = Math.min(img.width, img.height);
        c.width = c.height = maxDim;
        ctx.fillRect(0, 0, maxDim, maxDim);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, maxDim, maxDim);
      } else {
        const s = Math.min(1, maxDim / Math.max(img.width, img.height));
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
      }
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    img.src = url;
  });
}
async function resizeStory(file) {
  for (const [dim, q] of [[1080, 0.72], [900, 0.65], [720, 0.6]]) {
    const data = await resizeImage(file, dim, q, false);
    if (data.length < 450000) return data;
  }
  throw new Error('That photo is too large for a story.');
}
async function resizeCover(file) {
  for (const [dim, q] of [[1000, 0.7], [800, 0.6], [640, 0.55]]) {
    const data = await resizeImage(file, dim, q, false);
    if (data.length < 250000) return data;
  }
  throw new Error('That cover photo is too large.');
}
async function resizeChatImage(file) {
  const tries = [[900, 0.7], [640, 0.6], [480, 0.5]];
  for (const [dim, q] of tries) {
    const data = await resizeImage(file, dim, q, false);
    if (data.length < 450000) return data;
  }
  throw new Error('That photo is too large to send.');
}
