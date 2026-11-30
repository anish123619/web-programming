/* =====================================================================
   Gaze · profile.js
   Profile pages (yours and other people's) and the edit-profile form.
   ===================================================================== */

Object.assign(app, {
  /* ---------- profile page ---------- */

  openProfileView(uid) {
    if (!uid || (!this.allUsers[uid] && uid !== this.me.uid)) return;
    $('.modal').modal('hide');
    const active = document.querySelector('.view.active');
    if (!this.profileUid) this.profileReturn = active && active.id !== 'profile-view' ? active.id : 'main-app-view';
    this.profileUid = uid;
    this.friendCount = null; this.mutualCount = null;
    this.renderProfileView();
    this.navigateTo('profile-view');
    $id('profile-view').querySelector('.pv-scroll').scrollTop = 0;
    // other people's friend counts (skipped quietly if your rules keep friend lists private)
    if (uid !== this.me.uid) {
      this.db.ref(`friends/${uid}`).once('value').then(s => {
        if (this.profileUid !== uid) return;
        const theirs = s.val() || {};
        this.friendCount = Object.keys(theirs).length;
        this.mutualCount = Object.keys(theirs).filter(f => this.friends[f]).length;
        this.renderProfileView();
      }).catch(() => {});
    }
  },

  closeProfileView() {
    this.profileUid = null;
    this.navigateTo(this.profileReturn || 'main-app-view');
  },

  renderProfileView() {
    const uid = this.profileUid; if (!uid || !this.me) return;
    const isMe = uid === this.me.uid;
    const u = this.allUsers[uid] || {};
    const name = u.name || (isMe ? this.myName() : 'Unknown');
    $id('pv-title').textContent = isMe ? 'Your profile' : name;

    const cover = $id('pv-cover');
    if (isImg(u.coverUrl)) { cover.style.backgroundImage = `url("${u.coverUrl}")`; cover.classList.add('has-photo'); }
    else { cover.style.backgroundImage = ''; cover.classList.remove('has-photo'); }
    setAvatar($id('pv-avatar'), name, u.profileImageUrl);
    $id('pv-name').textContent = name;
    $id('pv-bio').textContent = u.bio || (isMe ? 'Add a short bio so people know who you are.' : '');

    const st = $id('pv-status');
    st.classList.remove('online');
    const p = (!isMe && this.canSeePresence() && !this.isBlocked(uid)) ? this.presence[uid] : null;
    if (isMe) st.textContent = this.settings.hidePresence ? 'Active status is off' : 'Active now';
    else if (p && p.online) { st.textContent = 'Active now'; st.classList.add('online'); }
    else st.textContent = p && p.lastSeen ? fmtLastSeen(p.lastSeen) : '';

    // buttons
    const acts = $id('pv-actions');
    acts.textContent = '';
    const btn = (icon, label, cls, fn) => {
      const b = el('button', 'btn' + (cls ? ' ' + cls : ''));
      b.innerHTML = `<i class="fas ${icon}"></i>`;
      b.appendChild(document.createTextNode(label));
      b.onclick = fn;
      acts.appendChild(b);
    };
    if (isMe) {
      btn('fa-pen', 'Edit profile', '', () => this.openEditProfile());
    } else if (this.isBlocked(uid)) {
      btn('fa-unlock', 'Unblock', '', () => this.unblockUser(uid));
    } else {
      const friend = !!this.friends[uid];
      if (friend) {
        btn('fa-comment', 'Message', '', () => this.messageUser(uid));
        btn('fa-phone', 'Call', 'btn-ghost', () => callManager.startCall(uid, 'audio'));
        btn('fa-video', 'Video', 'btn-ghost', () => callManager.startCall(uid, 'video'));
      } else if (this.requests[uid]) {
        btn('fa-user-check', 'Accept request', '', () => this.acceptRequest(uid));
      } else if (this.sentRequests.has(uid)) {
        btn('fa-user-clock', 'Requested', 'btn-ghost', () => this.cancelRequest(uid));
      } else {
        btn('fa-user-plus', 'Add friend', '', () => this.sendRequest(uid));
      }
      if (friend) btn('fa-user-minus', 'Unfriend', 'btn-ghost', () => this.unfriend(uid));
      btn('fa-ban', 'Block', 'btn-ghost', () => this.blockUser(uid));
    }

    // About card
    const box = $id('pv-details');
    box.textContent = '';
    box.appendChild(el('h4', null, 'About'));
    let any = false;
    const row = (icon, text) => {
      const r = el('div', 'pv-row');
      r.innerHTML = `<i class="fas ${icon}"></i>`;
      r.appendChild(el('span', null, text));
      box.appendChild(r);
      any = true;
    };
    if (u.location) row('fa-map-marker-alt', `Lives in ${u.location}`);
    if (u.work) row('fa-briefcase', `Works at ${u.work}`);
    if (u.school) row('fa-graduation-cap', `Studied at ${u.school}`);
    if (u.birthday) {
      const d = new Date(u.birthday + 'T00:00:00');
      if (!isNaN(d)) row('fa-birthday-cake', 'Birthday: ' + d.toLocaleDateString([], { month: 'long', day: 'numeric' }));
    }
    const fc = isMe ? Object.keys(this.friends).length : this.friendCount;
    if (fc != null) row('fa-user-friends', `${fc} friend${fc === 1 ? '' : 's'}` + (!isMe && this.mutualCount ? ` · ${this.mutualCount} mutual` : ''));
    if (u.joinedAt) row('fa-clock', 'Joined ' + new Date(u.joinedAt).toLocaleDateString([], { month: 'long', year: 'numeric' }));
    if (!any) box.appendChild(el('div', 'pv-empty', isMe ? 'Add where you live, work and study from Edit profile.' : 'No details yet.'));
  },

  /* tapping a photo or name in a list opens that person's profile */
  linkProfile(row, uid) {
    row.querySelectorAll('.avatar, .name').forEach(n => n.addEventListener('click', e => {
      e.stopPropagation();
      this.openProfileView(uid);
    }));
  },

  messageUser(uid) {
    const u = this.allUsers[uid] || {};
    this.profileUid = null;
    const id = this.directId(uid);
    if (this.currentChat && this.currentChat.id === id) return this.navigateTo('chat-window');
    this.openChat({ id, type: 'direct', uid, name: u.name, img: u.profileImageUrl });
  },

  async unfriend(uid) {
    if (!confirm(`Remove ${this.nameOf(uid)} from your friends?`)) return;
    try {
      await this.db.ref(`friends/${this.me.uid}/${uid}`).remove();
      this.db.ref(`friends/${uid}/${this.me.uid}`).remove().catch(() => {});
      this.toast('Unfriended');
    } catch (e) { this.toast('Could not unfriend: ' + e.message); }
  },

  /* ---------- edit profile ---------- */

  openEditProfile() {
    const u = this.allUsers[this.me.uid] || {};
    this.pendingAvatar = null;
    this.pendingCover = null;
    $id('profileImageInput').value = '';
    $id('coverImageInput').value = '';
    $id('profileNameInput').value = u.name || '';
    $id('profileBioInput').value = u.bio || '';
    $id('bio-count').textContent = `${(u.bio || '').length}/150`;
    $id('profileLocationInput').value = u.location || '';
    $id('profileWorkInput').value = u.work || '';
    $id('profileSchoolInput').value = u.school || '';
    $id('profileBirthdayInput').value = u.birthday || '';
    setAvatar($id('profile-preview'), u.name || '?', u.profileImageUrl);
    $id('ep-cover').style.backgroundImage = isImg(u.coverUrl) ? `url("${u.coverUrl}")` : '';
    $('#profileModal').modal('show');
  },

  async saveProfile() {
    const name = $id('profileNameInput').value.trim();
    if (!name) return this.toast('Name cannot be empty.');
    const val = id => $id(id).value.trim() || null; // empty fields are removed
    const upd = {
      name, nameLower: name.toLowerCase(),
      bio: val('profileBioInput'), location: val('profileLocationInput'),
      work: val('profileWorkInput'), school: val('profileSchoolInput'), birthday: val('profileBirthdayInput')
    };
    if (this.pendingAvatar) upd.profileImageUrl = this.pendingAvatar;
    if (this.pendingCover) upd.coverUrl = this.pendingCover;
    try {
      await this.db.ref(`users/${this.me.uid}`).update(upd);
      try { await this.me.updateProfile({ displayName: name }); } catch (e) {}
      $('#profileModal').modal('hide');
      this.toast('Profile updated');
    } catch (e) { this.toast('Could not save: ' + e.message); }
  },
});
