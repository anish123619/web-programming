/* =====================================================================
   Gaze · settings.js
   Settings: privacy switches, presence, text size, message sounds, blocking and change password.
   ===================================================================== */

Object.assign(app, {
  /* ---------- settings ---------- */

  setSetting(key, val) {
    const ref = this.db.ref(`settings/${this.me.uid}/${key}`);
    (val === null || val === undefined ? ref.remove() : ref.set(val))
      .catch(e => this.toast('Could not save setting: ' + e.message));
  },

  soundsOn() { return this.settings.sounds !== false; },

  canSeePresence() { return !this.settings.hidePresence; },

  isBlocked(uid) { return !!(uid && this.settings.blocked && this.settings.blocked[uid]); },

  onSettings() {
    if (this.settings.textSize) this.applyTextSize(this.settings.textSize);
    this.updatePresence();
    this.renderSettings();
    this.updateChatHeader();
    this.updateReceipts();
    this.updateBlockedUI();
    this.syncStories();
    this.scheduleRender();
  },

  renderSettings() {
    const st = this.settings;
    $id('sw-active').classList.toggle('on', !st.hidePresence);
    $id('sw-receipts').classList.toggle('on', !st.noReceipts);
    $id('sw-sounds').classList.toggle('on', this.soundsOn());
    const n = Object.keys(st.blocked || {}).length;
    $id('blocked-state').textContent = n ? String(n) : 'None';
    this.renderBlocked();
  },

  /* Active status off: you show as offline with no "last seen", and you don't see other people's. */
  updatePresence() {
    if (!this.connected || !this.me) return;
    const pr = this.db.ref(`presence/${this.me.uid}`);
    const hide = !!this.settings.hidePresence;
    pr.onDisconnect().set({ online: false, lastSeen: hide ? null : TS() })
      .then(() => pr.set({ online: !hide, lastSeen: hide ? null : TS() }))
      .catch(() => {});
  },

  applyTextSize(size) {
    const names = { small: 'Small', medium: 'Medium', large: 'Large' };
    if (!names[size]) size = 'medium';
    document.documentElement.dataset.text = size;
    try { localStorage.setItem('gaze-text', size); } catch (e) {}
    $id('textsize-state').textContent = names[size];
  },

  cycleTextSize() {
    const order = ['small', 'medium', 'large'];
    const next = order[(order.indexOf(document.documentElement.dataset.text) + 1) % order.length];
    this.applyTextSize(next);
    if (this.me) this.setSetting('textSize', next);
    this.toast('Text size: ' + $id('textsize-state').textContent);
  },

  /* short "pop" for new messages */
  playPop(soft) {
    if (!this.soundsOn()) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      const ctx = this.popCtx || (this.popCtx = new Ctx());
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(880, t);
      o.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(soft ? 0.05 : 0.09, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.2);
    } catch (e) {}
  },

  /* ---------- blocking ---------- */

  blockUser(uid) {
    if (!confirm(`Block ${this.nameOf(uid)}? They won't be able to call you, and you won't be notified about their messages or friend requests.`)) return;
    this.db.ref(`settings/${this.me.uid}/blocked/${uid}`).set(true)
      .then(() => this.toast(`${this.firstName(uid)} blocked`))
      .catch(e => this.toast('Could not block: ' + e.message));
  },

  unblockUser(uid) {
    this.db.ref(`settings/${this.me.uid}/blocked/${uid}`).remove()
      .then(() => this.toast(`${this.firstName(uid)} unblocked`))
      .catch(e => this.toast('Could not unblock: ' + e.message));
  },

  openBlocked() {
    this.renderBlocked();
    $('#blockedModal').modal('show');
  },

  renderBlocked() {
    const box = $id('blockedList');
    box.textContent = '';
    const ids = Object.keys(this.settings.blocked || {});
    if (!ids.length) box.appendChild(el('div', 'empty', "You haven't blocked anyone."));
    ids.forEach(id => {
      const u = this.allUsers[id] || { name: 'Unknown' };
      const row = el('div', 'person-row');
      row.appendChild(makeAvatar(u.name, u.profileImageUrl));
      row.appendChild(el('span', 'name', u.name));
      const b = el('button', 'btn btn-inline', 'Unblock');
      b.onclick = () => this.unblockUser(id);
      row.appendChild(b);
      box.appendChild(row);
    });
  },

  /* in a chat with someone you blocked: hide the message box and call buttons */
  updateBlockedUI() {
    const c = this.currentChat;
    const blocked = !!(c && c.type === 'direct' && this.isBlocked(c.uid));
    $id('blocked-bar').classList.toggle('hidden', !blocked);
    if (blocked) {
      $id('blocked-text').textContent = `You blocked ${this.firstName(c.uid)}. You can't message or call them.`;
      voice.stop(false);
      $id('chat-input').classList.add('hidden');
      $id('recording-bar').classList.add('hidden');
    } else if (!voice.rec) {
      $id('chat-input').classList.remove('hidden');
    }
    if (c && c.type === 'direct') {
      $id('video-call-btn').classList.toggle('hidden', blocked);
      $id('audio-call-btn').classList.toggle('hidden', blocked);
    }
  },

  /* ---------- change password ---------- */

  openPassword() {
    ['pwCurrent', 'pwNew', 'pwConfirm'].forEach(id => { $id(id).value = ''; });
    $('#passwordModal').modal('show');
  },

  async changePassword() {
    const cur = $id('pwCurrent').value, nw = $id('pwNew').value, cf = $id('pwConfirm').value;
    if (!cur || !nw) return this.toast('Fill in your current and new password.');
    if (nw.length < 6) return this.toast('The new password needs at least 6 characters.');
    if (nw !== cf) return this.toast("The new passwords don't match.");
    try {
      const cred = firebase.auth.EmailAuthProvider.credential(this.me.email, cur);
      await this.me.reauthenticateWithCredential(cred);
      await this.me.updatePassword(nw);
      ['pwCurrent', 'pwNew', 'pwConfirm'].forEach(id => { $id(id).value = ''; });
      $('#passwordModal').modal('hide');
      this.toast('Password updated');
    } catch (e) {
      const wrong = ['auth/wrong-password', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(e.code);
      this.toast(wrong ? 'Your current password is incorrect.' : 'Could not update password: ' + e.message);
    }
  },
});
