/* =====================================================================
   Gaze · chat.js
   The chat window: loading messages, message bubbles, voice-note player, swipe to reply, reactions, read receipts, replies, edit/delete, forwarding and sending.
   ===================================================================== */

Object.assign(app, {
  /* ---------- chat ---------- */

  openChat(item) {
    this.stopAudio();
    voice.stop(false);
    this.currentChat = { id: item.id, type: item.type, uid: item.uid, name: item.name };
    $id('chat-title').textContent = item.name;
    const av = $id('chat-avatar');
    if (item.type === 'group') setGroupAvatar(av, (this.groups[item.id] || {}).photo);
    else setAvatar(av, item.name, item.img);
    $id('video-call-btn').classList.toggle('hidden', item.type !== 'direct');
    $id('audio-call-btn').classList.toggle('hidden', item.type !== 'direct');
    $id('group-info-btn').classList.toggle('hidden', item.type !== 'group');
    $id('poll-btn').classList.toggle('hidden', item.type !== 'group');
    this.updateBlockedUI();
    $id('message-input').value = '';
    this.cancelEdit();
    this.cancelReply();
    this.updateComposer();
    this.navigateTo('chat-window');
    this.updateChatHeader();
    this.loadMessages();
    this.markRead();
  },

  updateChatHeader() {
    const c = this.currentChat; if (!c) return;
    const sub = $id('chat-subtitle');
    sub.classList.remove('online');
    if (c.type === 'direct') {
      const u = this.allUsers[c.uid];
      if (u) { $id('chat-title').textContent = u.name; setAvatar($id('chat-avatar'), u.name, u.profileImageUrl); }
      const p = this.canSeePresence() && !this.isBlocked(c.uid) ? this.presence[c.uid] : null;
      if (p && p.online) { sub.textContent = 'Online'; sub.classList.add('online'); }
      else sub.textContent = p && p.lastSeen ? fmtLastSeen(p.lastSeen) : '';
    } else {
      const g = this.groups[c.id];
      if (g) {
        $id('chat-title').textContent = g.name;
        setGroupAvatar($id('chat-avatar'), g.photo);
        sub.textContent = Object.keys(g.members || {}).length + ' members';
      }
    }
  },

  loadMessages() {
    this.clearListeners('chat');
    const c = this.currentChat, id = c.id;
    const box = $id('chat-messages');
    box.textContent = '';
    this.msgEls = {}; this.msgData = {}; this.reactions = {}; this.pollVotes = {}; this.seenTs = 0; this.seenMap = {}; this.lastDay = null; this.initialLoaded = false;
    $id('typing-indicator').textContent = '';
    const still = () => this.currentChat && this.currentChat.id === id;

    const q = this.db.ref(`chats/${id}/messages`).orderByKey().limitToLast(100);
    this.listen(q, 'child_added', s => { if (still()) this.upsertMessage(s.key, s.val(), true); }, 'chat');
    this.listen(q, 'child_changed', s => { if (still()) this.upsertMessage(s.key, s.val(), false); }, 'chat');
    q.once('value').then(() => {
      if (!still()) return;
      this.initialLoaded = true;
      box.scrollTop = box.scrollHeight;
    }).catch(e => this.toast('Could not load messages: ' + e.message));

    this.listen(this.db.ref(`chats/${id}/reactions`), 'value', s => {
      if (!still()) return;
      this.reactions = s.val() || {};
      Object.keys(this.msgEls).forEach(mid => this.renderReactions(mid));
    }, 'chat');

    this.listen(this.db.ref(`chats/${id}/pollVotes`), 'value', s => {
      if (!still()) return;
      this.pollVotes = s.val() || {};
      this.refreshPolls();
    }, 'chat');

    this.listen(this.db.ref(`chats/${id}/typing`), 'value', s => {
      if (!still()) return;
      const t = s.val() || {};
      const names = Object.keys(t).filter(u => u !== this.me.uid && t[u]).map(u => this.firstName(u));
      $id('typing-indicator').textContent = !names.length ? '' : (names.length === 1 ? `${names[0]} is typing…` : `${names.join(', ')} are typing…`);
    }, 'chat');

    if (c.type === 'direct') {
      this.listen(this.db.ref(`chats/${id}/seen/${c.uid}`), 'value', s => {
        if (!still()) return;
        this.seenTs = s.val() || 0;
        this.updateReceipts();
      }, 'chat');
    } else {
      // groups: everyone's "last seen" time, for "Seen by …"
      this.listen(this.db.ref(`chats/${id}/seen`), 'value', s => {
        if (!still()) return;
        this.seenMap = s.val() || {};
        this.updateReceipts();
      }, 'chat');
    }
  },

  upsertMessage(mid, m, isNew) {
    const box = $id('chat-messages');
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
    const mine = m.senderId === this.me.uid;
    const c = this.currentChat;
    const ts = m.timestamp || Date.now();

    let wrap = this.msgEls[mid];
    if (!wrap) {
      const dk = new Date(ts).toDateString();
      if (dk !== this.lastDay) { box.appendChild(el('div', 'day-sep', fmtDay(ts))); this.lastDay = dk; }
      wrap = el('div');
      this.msgEls[mid] = wrap;
      box.appendChild(wrap);
      if (!m.system) this.attachSwipe(wrap, mid);
    }
    this.msgData[mid] = m;
    wrap.textContent = '';
    wrap.dataset.ts = ts;

    if (m.system) {
      wrap.className = 'message system';
      wrap.appendChild(el('div', 'system-text', m.text || ''));
    } else {
      wrap.className = 'message ' + (mine ? 'sent' : 'received');
      const bubble = el('div', 'bubble');
      if (m.deleted) {
        bubble.classList.add('deleted');
        bubble.textContent = 'Message deleted';
      } else {
        if (!mine && c.type === 'group') bubble.appendChild(el('div', 'sender', (this.allUsers[m.senderId] || {}).name || 'Unknown'));
        if (m.forwarded) {
          const f = el('div', 'forwarded');
          f.innerHTML = '<i class="fas fa-share"></i>';
          f.appendChild(document.createTextNode('Forwarded'));
          bubble.appendChild(f);
        }
        if (m.storyReply) {
          const sr = el('div', 'story-label');
          sr.innerHTML = '<i class="fas fa-circle-notch"></i>';
          sr.appendChild(document.createTextNode(mine ? 'You replied to their story' : 'Replied to your story'));
          bubble.appendChild(sr);
        }
        if (m.replyTo && m.replyTo.mid) {
          const q = el('div', 'quote');
          q.appendChild(el('strong', null, m.replyTo.senderId === this.me.uid ? 'You' : this.nameOf(m.replyTo.senderId)));
          q.appendChild(el('div', null, m.replyTo.text || ''));
          q.title = 'Go to the original message';
          q.onclick = e => { e.stopPropagation(); this.jumpTo(m.replyTo.mid); };
          bubble.appendChild(q);
        }
        if (isImg(m.image)) {
          const img = el('img', 'msg-image');
          img.src = m.image; img.alt = 'Photo';
          img.onclick = e => { e.stopPropagation(); $id('image-viewer-img').src = m.image; $id('image-viewer').classList.remove('hidden'); };
          bubble.appendChild(img);
        }
        if (isAudio(m.audio)) bubble.appendChild(this.renderVoice(m));
        if (m.poll) bubble.appendChild(this.renderPoll(mid, m));
        if (m.text) bubble.appendChild(el('div', 'msg-text', m.text));
        if (m.edited) bubble.appendChild(el('span', 'edited', 'edited'));
        bubble.onclick = () => this.openMessageActions(mid);
      }
      wrap.appendChild(bubble);
      wrap.appendChild(el('div', 'reactions'));
      const meta = el('div', 'meta');
      meta.appendChild(el('span', 'time', fmtTime(ts)));
      if (mine) meta.appendChild(el('span', 'receipt'));
      wrap.appendChild(meta);
      this.renderReactions(mid);
    }

    this.updateReceipts();

    if (isNew) {
      if (mine || nearBottom || !this.initialLoaded) box.scrollTop = box.scrollHeight;
      if (!mine && !m.system && this.initialLoaded && document.visibilityState === 'visible' && !this.isBlocked(m.senderId)) this.playPop(true);
      if (!mine && this.initialLoaded && document.visibilityState === 'visible') this.markRead();
    }
  },

  /* Voice message player: play/pause, a progress bar you can tap to seek, and a timer. */
  renderVoice(m) {
    const box = el('div', 'voice');
    const btn = el('button', 'voice-play');
    const PLAY = '<i class="fas fa-play"></i>', PAUSE = '<i class="fas fa-pause"></i>';
    btn.innerHTML = PLAY;
    btn.title = 'Play voice message';
    const bar = el('div', 'voice-bar');
    const fill = el('div', 'voice-fill');
    bar.appendChild(fill);
    const time = el('span', 'voice-time', fmtDur(m.duration));
    // recordings from Chrome often report an "Infinity" duration, so fall back to the saved one
    const total = a => (isFinite(a.duration) && a.duration > 0 ? a.duration : (m.duration || 1));
    let audio = null;
    const ensure = () => {
      if (audio) return audio;
      audio = new Audio(m.audio);
      audio.ontimeupdate = () => {
        fill.style.width = Math.min(100, audio.currentTime / total(audio) * 100) + '%';
        time.textContent = fmtDur(audio.currentTime);
      };
      audio.onplay = () => { btn.innerHTML = PAUSE; };
      audio.onpause = () => { btn.innerHTML = PLAY; };
      audio.onended = () => { btn.innerHTML = PLAY; fill.style.width = '0%'; time.textContent = fmtDur(m.duration); };
      return audio;
    };
    btn.onclick = e => {
      e.stopPropagation();
      const a = ensure();
      if (a.paused) {
        if (this.playingAudio && this.playingAudio !== a) this.playingAudio.pause();
        this.playingAudio = a;
        a.play().catch(() => this.toast('Could not play this voice message on this device.'));
      } else a.pause();
    };
    bar.onclick = e => {
      e.stopPropagation();
      const a = ensure();
      const r = bar.getBoundingClientRect();
      try { a.currentTime = Math.max(0, (e.clientX - r.left) / r.width) * total(a); } catch (err) {}
    };
    box.appendChild(btn); box.appendChild(bar); box.appendChild(time);
    return box;
  },

  stopAudio() {
    if (this.playingAudio) { try { this.playingAudio.pause(); } catch (e) {} }
    this.playingAudio = null;
  },

  /* Swipe a message to the right on a touch screen to reply to it. */
  attachSwipe(wrap, mid) {
    let x0 = null, y0 = 0, dx = 0;
    wrap.addEventListener('touchstart', e => {
      const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0;
    }, { passive: true });
    wrap.addEventListener('touchmove', e => {
      if (x0 === null) return;
      const t = e.touches[0];
      dx = t.clientX - x0;
      if (Math.abs(t.clientY - y0) > 30) { x0 = null; wrap.style.transform = ''; return; }
      if (dx > 0) wrap.style.transform = `translateX(${Math.min(dx, 80)}px)`;
    }, { passive: true });
    const end = () => {
      if (x0 !== null && dx > 60) {
        this.startReply(mid);
        if (navigator.vibrate) navigator.vibrate(15);
      }
      x0 = null; dx = 0;
      wrap.style.transform = '';
    };
    wrap.addEventListener('touchend', end);
    wrap.addEventListener('touchcancel', end);
  },

  jumpTo(mid) {
    const w = this.msgEls[mid];
    if (!w) return this.toast('That message is too old to show here.');
    w.scrollIntoView({ behavior: 'smooth', block: 'center' });
    w.classList.remove('highlight');
    void w.offsetWidth; // restart the animation
    w.classList.add('highlight');
    setTimeout(() => w.classList.remove('highlight'), 1500);
  },

  renderReactions(mid) {
    const wrap = this.msgEls[mid]; if (!wrap) return;
    const box = wrap.querySelector('.reactions'); if (!box) return;
    box.textContent = '';
    const r = this.reactions[mid]; if (!r) return;
    const counts = {};
    Object.keys(r).forEach(u => { counts[r[u]] = (counts[r[u]] || 0) + 1; });
    Object.keys(counts).forEach(em => {
      const chip = el('span', 'chip' + (r[this.me.uid] === em ? ' mine' : ''), counts[em] > 1 ? `${em} ${counts[em]}` : em);
      chip.onclick = () => this.toggleReaction(mid, em);
      box.appendChild(chip);
    });
  },

  toggleReaction(mid, emoji) {
    const c = this.currentChat; if (!c || !mid) return;
    const ref = this.db.ref(`chats/${c.id}/reactions/${mid}/${this.me.uid}`);
    const mineNow = (this.reactions[mid] || {})[this.me.uid];
    (mineNow === emoji ? ref.remove() : ref.set(emoji)).catch(e => this.toast(e.message));
  },

  /* "✓ Sent / ✓ Seen" under my latest message; in groups, "Seen by Alex, Sam". */
  updateReceipts() {
    const c = this.currentChat; if (!c) return;
    const sent = document.querySelectorAll('#chat-messages .message.sent');
    let last = null;
    sent.forEach(w => { const r = w.querySelector('.receipt'); if (r) { r.textContent = ''; last = w; } });
    if (!last) return;
    const r = last.querySelector('.receipt');
    const ts = Number(last.dataset.ts);
    // read receipts off: you don't share yours, and you don't see other people's
    if (this.settings.noReceipts) { r.textContent = '✓ Sent'; return; }
    if (c.type === 'direct') {
      r.textContent = this.seenTs && this.seenTs >= ts ? '✓ Seen' : '✓ Sent';
      return;
    }
    const g = this.groups[c.id] || {};
    const others = Object.keys(g.members || {}).filter(u => u !== this.me.uid);
    const seen = others.filter(u => (this.seenMap[u] || 0) >= ts);
    if (!seen.length) r.textContent = '✓ Sent';
    else if (seen.length === others.length && others.length > 1) r.textContent = '✓ Seen by everyone';
    else {
      const names = seen.slice(0, 3).map(u => this.firstName(u));
      r.textContent = '✓ Seen by ' + names.join(', ') + (seen.length > 3 ? ` +${seen.length - 3}` : '');
    }
  },

  /* ---------- message actions ---------- */

  openMessageActions(mid) {
    const m = this.msgData[mid]; if (!m || m.deleted || m.system) return;
    this.actionMid = mid;
    const mine = m.senderId === this.me.uid;
    $id('act-copy').classList.toggle('hidden', !m.text);
    $id('act-edit').classList.toggle('hidden', !(mine && m.text));
    $id('act-delete').classList.toggle('hidden', !mine);
    $id('act-forward').classList.toggle('hidden', !!m.poll);
    $('#actionsModal').modal('show');
  },

  startReply(mid) {
    const m = this.msgData[mid]; if (!m || m.deleted || m.system) return;
    this.cancelEdit();
    this.replyTo = { mid, senderId: m.senderId, text: msgPreview(m) };
    const who = m.senderId === this.me.uid ? 'yourself' : this.firstName(m.senderId);
    $id('reply-text').textContent = `Replying to ${who}: ${msgPreview(m)}`;
    $id('reply-bar').classList.remove('hidden');
    $id('message-input').focus();
  },

  cancelReply() {
    this.replyTo = null;
    $id('reply-bar').classList.add('hidden');
  },

  startEdit(mid) {
    const m = this.msgData[mid]; if (!m) return;
    this.cancelReply();
    this.editingMid = mid;
    $id('edit-bar').classList.remove('hidden');
    const input = $id('message-input');
    input.value = m.text || '';
    input.focus();
    this.updateComposer();
  },

  cancelEdit() {
    if (this.editingMid) $id('message-input').value = '';
    this.editingMid = null;
    $id('edit-bar').classList.add('hidden');
    this.updateComposer();
  },

  /* Show the send button when there's text, the mic button when there isn't. */
  updateComposer() {
    const has = !!$id('message-input').value.trim() || !!this.editingMid;
    $id('send-btn').classList.toggle('hidden', !has);
    $id('mic-btn').classList.toggle('hidden', has);
  },

  deleteMessage(mid) {
    const c = this.currentChat; if (!c || !mid) return;
    if (!confirm('Delete this message for everyone?')) return;
    this.db.ref(`chats/${c.id}/messages/${mid}`).update({ deleted: true, text: null, image: null, audio: null, duration: null, replyTo: null, poll: null })
      .then(() => this.refreshPreviewIfLatest(mid, 'Message deleted'))
      .catch(e => this.toast('Could not delete: ' + e.message));
  },

  /* If an edited/deleted message is the newest in the chat, fix the chat-list preview for everyone. */
  refreshPreviewIfLatest(mid, text) {
    const c = this.currentChat; if (!c) return;
    const keys = Object.keys(this.msgData).sort();
    if (keys[keys.length - 1] !== mid) return;
    const members = c.type === 'direct' ? [this.me.uid, c.uid] : Object.keys((this.groups[c.id] || {}).members || {});
    members.forEach(u => this.db.ref(`userChats/${u}/${c.id}`).update({ text }).catch(() => {}));
  },

  /* ---------- forwarding ---------- */

  openForward(mid) {
    const m = this.msgData[mid]; if (!m || m.deleted || m.system) return;
    this.forwardMid = mid;
    this.forwardMsg = m;
    this.forwardedTo = new Set();
    $id('forwardSearch').value = '';
    this.renderForwardList();
    $('#forwardModal').modal('show');
  },

  renderForwardList() {
    const box = $id('forwardList');
    box.textContent = '';
    const term = $id('forwardSearch').value.trim().toLowerCase();
    const items = this.chatItems()
      .filter(i => !term || i.name.toLowerCase().includes(term))
      .sort((a, b) => (b.meta.timestamp || 0) - (a.meta.timestamp || 0));
    if (!items.length) box.appendChild(el('div', 'empty', term ? 'No chats match.' : 'No chats to forward to yet.'));
    items.forEach(i => {
      const row = el('div', 'person-row');
      row.appendChild(i.type === 'group' ? groupAvatar(null, i.img) : makeAvatar(i.name, i.img));
      row.appendChild(el('span', 'name', i.name));
      const done = this.forwardedTo.has(i.id);
      const btn = el('button', 'btn btn-inline' + (done ? ' btn-ghost' : ''), done ? 'Sent' : 'Send');
      btn.disabled = done;
      btn.onclick = () => this.forwardTo(i, btn);
      row.appendChild(btn);
      box.appendChild(row);
    });
  },

  async forwardTo(item, btn) {
    const m = this.forwardMsg; if (!m) return;
    btn.disabled = true;
    const data = { senderId: this.me.uid, timestamp: TS(), forwarded: true };
    ['text', 'image', 'audio', 'duration'].forEach(k => { if (m[k] != null) data[k] = m[k]; });
    try {
      const ref = this.db.ref(`chats/${item.id}/messages`).push();
      await ref.set(data);
      this.updateInbox(item, msgPreview(data), ref.key);
      this.forwardedTo.add(item.id);
      btn.textContent = 'Sent';
      btn.classList.add('btn-ghost');
    } catch (e) {
      btn.disabled = false;
      this.toast('Could not forward: ' + e.message);
    }
  },

  /* ---------- sending ---------- */

  /* extra: { image } or { audio, duration } for photo / voice messages */
  async sendMessage(extra) {
    const c = this.currentChat; if (!c) return;
    if (c.type === 'direct' && this.isBlocked(c.uid)) return this.toast('Unblock them to send messages.');
    const input = $id('message-input');
    const text = extra && extra.audio ? '' : input.value.trim();

    if (this.editingMid && !extra) {
      if (!text) return;
      const mid = this.editingMid;
      this.cancelEdit();
      this.db.ref(`chats/${c.id}/messages/${mid}`).update({ text, edited: true })
        .then(() => this.refreshPreviewIfLatest(mid, text.slice(0, 80)))
        .catch(e => this.toast('Could not edit: ' + e.message));
      return;
    }
    if (!text && !extra) return;

    if (text) input.value = '';
    this.stopTyping();

    const data = { senderId: this.me.uid, timestamp: TS(), ...(extra || {}) };
    if (text) data.text = text;
    if (this.replyTo) data.replyTo = this.replyTo;
    this.cancelReply();
    this.updateComposer();

    const ref = this.db.ref(`chats/${c.id}/messages`).push();
    ref.set(data).catch(e => this.toast('Message failed: ' + e.message));
    this.updateInbox(c, msgPreview(data), ref.key);
  },

  /* Update everyone's chat-list entry. c.members can be passed when the group
     isn't loaded yet (just created / members just changed). */
  updateInbox(c, preview, mid, opts) {
    opts = opts || {};
    const me = this.me.uid;
    const base = { text: preview, senderId: me, timestamp: TS(), mid: mid || null, system: opts.system ? true : null };
    const members = c.members || (this.groups[c.id] || {}).members || {};
    const recipients = c.type === 'direct' ? [c.uid] : Object.keys(members).filter(u => u !== me);
    this.db.ref(`userChats/${me}/${c.id}`).update({ ...base, unread: 0 }).catch(() => {});
    recipients.forEach(r => {
      const ref = this.db.ref(`userChats/${r}/${c.id}`);
      ref.update(base).catch(() => {});
      if (!opts.system) ref.child('unread').transaction(n => (n || 0) + 1);
    });
  },

  async sendImage(file) {
    try {
      this.toast('Sending photo…');
      const data = await resizeChatImage(file);
      await this.sendMessage({ image: data });
    } catch (e) { this.toast(e.message); }
  },

  onTyping() {
    const c = this.currentChat; if (!c || this.editingMid) return;
    if (!this.typingOn) {
      this.typingOn = true;
      this.typingRef = this.db.ref(`chats/${c.id}/typing/${this.me.uid}`);
      this.typingRef.set(true).catch(() => {});
      this.typingRef.onDisconnect().remove();
    }
    clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => this.stopTyping(), 2500);
  },

  stopTyping() {
    clearTimeout(this.typingTimer);
    if (this.typingOn && this.typingRef) this.typingRef.remove().catch(() => {});
    this.typingOn = false;
    this.typingRef = null;
  },

  backToChatList() {
    voice.stop(false);
    this.stopAudio();
    this.stopTyping();
    this.clearListeners('chat');
    this.currentChat = null;
    this.cancelEdit();
    this.cancelReply();
    this.navigateTo('main-app-view');
    this.scheduleRender();
  },
});
