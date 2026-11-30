/* =====================================================================
   Gaze · people.js
   People tab: friend requests (send, cancel, accept, decline), people search and the friends list.
   ===================================================================== */

Object.assign(app, {
  /* ---------- pin / mute / archive ---------- */

  renderPeople() {
    if (!this.me) return;
    const uid = this.me.uid;

    // requests
    const reqIds = Object.keys(this.requests).filter(id => this.allUsers[id] && !this.isBlocked(id));
    $id('requests-section').classList.toggle('hidden', !reqIds.length);
    const reqEl = $id('requests-list');
    reqEl.textContent = '';
    reqIds.forEach(id => {
      const u = this.allUsers[id];
      const row = el('div', 'person-row');
      row.appendChild(makeAvatar(u.name, u.profileImageUrl));
      row.appendChild(el('span', 'name', u.name));
      const ok = el('button', 'btn btn-inline', 'Accept'); ok.onclick = () => this.acceptRequest(id);
      const no = el('button', 'btn btn-inline btn-ghost', 'Decline'); no.onclick = () => this.declineRequest(id);
      row.appendChild(ok); row.appendChild(no);
      this.linkProfile(row, id);
      reqEl.appendChild(row);
    });
    const pb = $id('people-badge');
    pb.textContent = reqIds.length;
    pb.classList.toggle('hidden', !reqIds.length);

    // search / suggestions
    const term = $id('people-search').value.trim().toLowerCase();
    const resEl = $id('people-results');
    resEl.textContent = '';
    const matches = Object.keys(this.allUsers)
      .filter(id => id !== uid && !this.friends[id] && !this.requests[id] && !this.isBlocked(id) && (!term || (this.allUsers[id].name || '').toLowerCase().includes(term)))
      .slice(0, 30);
    if (!matches.length) resEl.appendChild(el('div', 'empty', term ? 'Nobody found.' : 'No one else to add right now.'));
    matches.forEach(id => {
      const u = this.allUsers[id];
      const row = el('div', 'person-row');
      row.appendChild(makeAvatar(u.name, u.profileImageUrl));
      row.appendChild(el('span', 'name', u.name));
      const requested = this.sentRequests.has(id);
      const btn = el('button', 'btn btn-inline' + (requested ? ' btn-ghost' : ''), requested ? 'Requested' : 'Add');
      if (requested) btn.title = 'Tap to cancel the request';
      btn.onclick = () => this.sendRequest(id);
      row.appendChild(btn);
      this.linkProfile(row, id);
      resEl.appendChild(row);
    });

    // friends
    const frEl = $id('friends-list');
    frEl.textContent = '';
    const friendIds = Object.keys(this.friends).filter(id => this.allUsers[id]);
    if (!friendIds.length) frEl.appendChild(el('div', 'empty', 'No friends yet. Tap "Add" next to someone above to send a friend request.'));
    friendIds.forEach(id => {
      const u = this.allUsers[id];
      const row = el('div', 'person-row clickable');
      row.appendChild(makeAvatar(u.name, u.profileImageUrl));
      row.appendChild(el('span', 'name', u.name));
      row.onclick = () => this.openChat({ id: this.directId(id), type: 'direct', uid: id, name: u.name, img: u.profileImageUrl });
      this.linkProfile(row, id);
      frEl.appendChild(row);
    });
  },

  /* ---------- friend requests ---------- */

  async sendRequest(toUid) {
    if (this.requests[toUid]) return this.acceptRequest(toUid);
    if (this.sentRequests.has(toUid)) return this.cancelRequest(toUid);
    const me = this.me.uid;
    try {
      await this.db.ref(`friendRequests/${toUid}/${me}`).set({ timestamp: TS() });
      await this.db.ref(`sentRequests/${me}/${toUid}`).set(TS());
      this.toast('Friend request sent');
    } catch (e) { this.toast('Could not send request: ' + e.message); }
  },

  async cancelRequest(toUid) {
    const me = this.me.uid;
    try {
      await this.db.ref(`friendRequests/${toUid}/${me}`).remove();
      await this.db.ref(`sentRequests/${me}/${toUid}`).remove();
      this.toast('Request cancelled');
    } catch (e) { this.toast('Could not cancel: ' + e.message); }
  },

  async acceptRequest(fromUid) {
    const me = this.me.uid;
    try {
      await this.db.ref(`friends/${me}/${fromUid}`).set(true);
      await this.db.ref(`friends/${fromUid}/${me}`).set(true);
      await this.db.ref(`friendRequests/${me}/${fromUid}`).remove();
      this.db.ref(`friendRequests/${fromUid}/${me}`).remove().catch(() => {});
      this.toast('You are now friends');
    } catch (e) { this.toast('Could not accept: ' + e.message); }
  },

  declineRequest(fromUid) {
    this.db.ref(`friendRequests/${this.me.uid}/${fromUid}`).remove().catch(e => this.toast(e.message));
  },

  onRequests(map) {
    if (this.requestsLoaded) {
      Object.keys(map).forEach(id => {
        if (!this.requests[id] && !this.isBlocked(id)) {
          const n = (this.allUsers[id] || {}).name || 'Someone';
          this.toast(`${n} sent you a friend request`);
          this.systemNotify('Friend request', `${n} wants to be your friend`, 'req-' + id);
        }
      });
    }
    this.requests = map;
    this.requestsLoaded = true;
    this.scheduleRender();
  },
});
