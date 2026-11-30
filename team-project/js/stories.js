/* =====================================================================
   Gaze · stories.js
   Stories: story bar, posting, the full-screen viewer, views and replies.
   ===================================================================== */

Object.assign(app, {
  /* ---------- stories ---------- */

  /* listen to my stories and my friends' stories */
  syncStories() {
    if (!this.me) return;
    const want = new Set([this.me.uid].concat(Object.keys(this.friends).filter(f => !this.isBlocked(f))));
    Object.keys(this.storyRefs).forEach(uid => {
      if (want.has(uid)) return;
      this.storyRefs[uid].ref.off('value', this.storyRefs[uid].cb);
      delete this.storyRefs[uid];
      delete this.stories[uid];
    });
    want.forEach(uid => {
      if (this.storyRefs[uid]) return;
      const ref = this.db.ref(`stories/${uid}`);
      const cb = s => {
        const val = s.val() || {};
        this.stories[uid] = val;
        if (uid === this.me.uid) { // tidy up my own expired stories
          Object.keys(val).forEach(id => {
            if ((val[id].expiresAt || 0) < this.now()) {
              this.db.ref().update({ [`stories/${uid}/${id}`]: null, [`storyViews/${uid}/${id}`]: null }).catch(() => {});
            }
          });
        }
        this.scheduleRender();
      };
      ref.on('value', cb, () => { this.stories[uid] = {}; });
      this.storyRefs[uid] = { ref, cb };
    });
  },

  stopStories() {
    this.closeStories();
    Object.values(this.storyRefs).forEach(r => r.ref.off('value', r.cb));
    this.storyRefs = {}; this.stories = {}; this.myStoryViews = {};
  },

  activeStories(uid) {
    const now = this.now();
    return Object.entries(this.stories[uid] || {})
      .map(([id, v]) => ({ id, ...v }))
      .filter(st => (st.expiresAt || 0) > now && isImg(st.image))
      .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  },

  hasUnseen(uid) { return this.activeStories(uid).some(st => !this.seenStories[st.id]); },

  latestStory(uid) { const l = this.activeStories(uid); return l.length ? (l[l.length - 1].timestamp || 0) : 0; },

  /* friends with stories: unseen first, newest first */
  storyFriends() {
    return Object.keys(this.friends)
      .filter(f => this.allUsers[f] && !this.isBlocked(f) && this.activeStories(f).length)
      .sort((a, b) => (this.hasUnseen(b) - this.hasUnseen(a)) || (this.latestStory(b) - this.latestStory(a)));
  },

  renderStories() {
    const bar = $id('story-bar'); if (!bar || !this.me) return;
    bar.textContent = '';
    const me = this.me.uid;
    const mineActive = this.activeStories(me).length > 0;
    const item = (uid, label, ringCls, onClick, withAdd) => {
      const b = el('button', 'story-item');
      b.type = 'button';
      const ring = el('div', 'story-ring ' + ringCls);
      const u = this.allUsers[uid] || {};
      ring.appendChild(makeAvatar(u.name || this.myName(), u.profileImageUrl));
      if (withAdd) {
        const add = el('span', 'story-add');
        add.innerHTML = '<i class="fas fa-plus"></i>';
        add.title = 'Add to your story';
        add.onclick = e => { e.stopPropagation(); this.pickStory(); };
        ring.appendChild(add);
      }
      b.appendChild(ring);
      b.appendChild(el('span', 'story-name', label));
      b.onclick = onClick;
      bar.appendChild(b);
    };
    item(me, 'Your story', mineActive ? 'unseen' : 'none', () => (mineActive ? this.openStories(me) : this.pickStory()), true);
    this.storyFriends().forEach(f => item(f, this.firstName(f), this.hasUnseen(f) ? 'unseen' : 'seen', () => this.openStories(f), false));
  },

  pickStory() { $id('story-input').click(); },

  async prepareStory(file) {
    try {
      this.pendingStory = await resizeStory(file);
      $id('story-preview').src = this.pendingStory;
      $id('storyCaption').value = '';
      $('#storyModal').modal('show');
    } catch (e) { this.toast(e.message); }
  },

  async postStory() {
    if (!this.pendingStory) return;
    const now = this.now();
    const btn = $id('storyShareBtn');
    btn.disabled = true;
    try {
      await this.db.ref(`stories/${this.me.uid}`).push({
        image: this.pendingStory, caption: $id('storyCaption').value.trim() || null,
        timestamp: TS(), expiresAt: now + 24 * 3600 * 1000
      });
      this.pendingStory = null;
      $('#storyModal').modal('hide');
      this.toast('Added to your story');
    } catch (e) { this.toast('Could not share: ' + e.message); }
    finally { btn.disabled = false; }
  },

  firstUnseen(uid) {
    const i = this.activeStories(uid).findIndex(st => !this.seenStories[st.id]);
    return i < 0 ? 0 : i;
  },

  openStories(uid) {
    const queue = uid === this.me.uid ? [uid] : this.storyFriends();
    const start = queue.indexOf(uid); if (start < 0) return;
    this.sv = { queue: queue.slice(start), ui: 0, si: this.firstUnseen(uid), elapsed: 0, holding: false, viewed: new Set() };
    $id('story-viewer').classList.remove('hidden');
    this.showStory();
    clearInterval(this.svTimer);
    this.svTimer = setInterval(() => this.tickStory(), 50);
  },

  showStory() {
    const sv = this.sv; if (!sv) return;
    const uid = sv.queue[sv.ui];
    const list = this.activeStories(uid);
    if (!list.length) return this.nextUser();
    if (sv.si >= list.length) sv.si = list.length - 1;
    const st = list[sv.si];
    sv.current = st;
    sv.elapsed = 0;
    const u = this.allUsers[uid] || {};
    const isMe = uid === this.me.uid;
    setAvatar($id('sv-avatar'), u.name, u.profileImageUrl);
    $id('sv-name').textContent = isMe ? 'Your story' : (u.name || 'Someone');
    $id('sv-time').textContent = fmtAgo(st.timestamp);
    $id('sv-img').src = st.image;
    $id('sv-caption').textContent = st.caption || '';
    const bars = $id('sv-bars');
    bars.textContent = '';
    list.forEach((x, i) => { const b = el('div', 'sv-bar'); const f = el('i'); f.style.width = i < sv.si ? '100%' : '0%'; b.appendChild(f); bars.appendChild(b); });
    $id('sv-delete').classList.toggle('hidden', !isMe);
    $id('sv-views').classList.toggle('hidden', !isMe);
    $id('sv-reply').classList.toggle('hidden', isMe);
    $id('sv-viewers').classList.add('hidden');
    $id('sv-reply-input').value = '';
    $id('sv-reply-input').placeholder = `Reply to ${(u.name || '').split(' ')[0] || 'story'}…`;
    if (isMe) this.updateViewsLabel();
    else this.markStorySeen(uid, st);
  },

  /* pauses while you hold the screen, type a reply or look at the viewers list */
  tickStory() {
    const sv = this.sv; if (!sv) return;
    if (sv.holding || document.activeElement === $id('sv-reply-input') || !$id('sv-viewers').classList.contains('hidden')) return;
    sv.elapsed += 50;
    const bar = $id('sv-bars').children[sv.si];
    if (bar) bar.firstChild.style.width = Math.min(100, sv.elapsed / STORY_MS * 100) + '%';
    if (sv.elapsed >= STORY_MS) this.nextStory();
  },

  nextStory() {
    const sv = this.sv; if (!sv) return;
    if (sv.si + 1 < this.activeStories(sv.queue[sv.ui]).length) { sv.si++; this.showStory(); }
    else this.nextUser();
  },

  nextUser() {
    const sv = this.sv; if (!sv) return;
    sv.ui++;
    if (sv.ui >= sv.queue.length) return this.closeStories();
    sv.si = this.firstUnseen(sv.queue[sv.ui]);
    this.showStory();
  },

  prevStory() {
    const sv = this.sv; if (!sv) return;
    if (sv.si > 0) sv.si--;
    else if (sv.ui > 0) { sv.ui--; sv.si = Math.max(0, this.activeStories(sv.queue[sv.ui]).length - 1); }
    this.showStory();
  },

  closeStories() {
    clearInterval(this.svTimer);
    if (!this.sv) return;
    this.sv = null;
    $id('story-viewer').classList.add('hidden');
    $id('sv-img').removeAttribute('src');
    this.scheduleRender();
  },

  markStorySeen(owner, st) {
    this.seenStories[st.id] = st.expiresAt || (this.now() + 86400000);
    try { localStorage.setItem('gaze-seen-stories', JSON.stringify(this.seenStories)); } catch (e) {}
    if (this.sv && !this.sv.viewed.has(st.id)) {
      this.sv.viewed.add(st.id);
      this.db.ref(`storyViews/${owner}/${st.id}/${this.me.uid}`).set(TS()).catch(() => {});
    }
  },

  updateViewsLabel() {
    const sv = this.sv; if (!sv || !sv.current || sv.queue[sv.ui] !== this.me.uid) return;
    const n = Object.keys(this.myStoryViews[sv.current.id] || {}).length;
    $id('sv-views').innerHTML = `<i class="fas fa-eye"></i>${n} view${n === 1 ? '' : 's'}`;
  },

  toggleViewers() {
    const sv = this.sv; if (!sv || !sv.current) return;
    const panel = $id('sv-viewers');
    if (!panel.classList.contains('hidden')) { panel.classList.add('hidden'); return; }
    panel.textContent = '';
    panel.appendChild(el('h6', null, 'Viewed by'));
    const views = this.myStoryViews[sv.current.id] || {};
    const ids = Object.keys(views).sort((a, b) => views[b] - views[a]);
    if (!ids.length) panel.appendChild(el('div', 'empty', 'No views yet.'));
    ids.forEach(id => {
      const u = this.allUsers[id] || { name: 'Someone' };
      const row = el('div', 'person-row');
      row.appendChild(makeAvatar(u.name, u.profileImageUrl, 'small'));
      row.appendChild(el('span', 'name', u.name));
      row.appendChild(el('small', null, fmtAgo(views[id])));
      panel.appendChild(row);
    });
    panel.classList.remove('hidden');
  },

  async deleteStory() {
    const sv = this.sv; if (!sv || !sv.current) return;
    if (!confirm('Delete this story?')) return;
    const id = sv.current.id;
    try {
      await this.db.ref().update({ [`stories/${this.me.uid}/${id}`]: null, [`storyViews/${this.me.uid}/${id}`]: null });
      this.toast('Story deleted');
      if (!this.activeStories(this.me.uid).length) this.closeStories(); else this.showStory();
    } catch (e) { this.toast('Could not delete: ' + e.message); }
  },

  /* replying to a story sends a normal message in your chat with them */
  async sendStoryReply() {
    const sv = this.sv; if (!sv || !sv.current) return;
    const input = $id('sv-reply-input');
    const text = input.value.trim(); if (!text) return;
    const uid = sv.queue[sv.ui];
    const c = { id: this.directId(uid), type: 'direct', uid };
    const data = { senderId: this.me.uid, timestamp: TS(), text, storyReply: true };
    try {
      const ref = this.db.ref(`chats/${c.id}/messages`).push();
      await ref.set(data);
      this.updateInbox(c, text.slice(0, 80), ref.key);
      input.value = '';
      input.blur();
      this.toast('Reply sent');
    } catch (e) { this.toast('Could not send: ' + e.message); }
  },
});
