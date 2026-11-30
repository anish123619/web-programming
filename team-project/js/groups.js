/* =====================================================================
   Gaze · groups.js
   Group chats: create groups, group info, admin tools (rename, photo, add/remove members, make admin, leave) and system messages.
   ===================================================================== */

Object.assign(app, {
  /* ---------- groups ---------- */

  syncGroups(map) {
    this.userGroups = map;
    Object.keys(map).forEach(gid => {
      if (this.groupRefs[gid]) return;
      const ref = this.db.ref(`groups/${gid}`);
      const cb = s => {
        if (s.exists()) this.groups[gid] = s.val(); else delete this.groups[gid];
        this.scheduleRender();
        const c = this.currentChat;
        if (c && c.id === gid) {
          this.updateChatHeader();
          this.updateReceipts();
          if (this.groupInfoOpen) this.renderGroupInfo();
        }
      };
      ref.on('value', cb, () => {});
      this.groupRefs[gid] = { ref, cb };
    });
    Object.keys(this.groupRefs).forEach(gid => {
      if (map[gid]) return;
      this.groupRefs[gid].ref.off('value', this.groupRefs[gid].cb);
      delete this.groupRefs[gid];
      delete this.groups[gid];
      if (this.currentChat && this.currentChat.id === gid) {
        $('#groupInfoModal').modal('hide');
        this.backToChatList();
        this.toast("You're no longer in this group");
      }
    });
    this.scheduleRender();
  },

  showCreateGroup() {
    $id('groupNameInput').value = '';
    const box = $id('groupFriendsList');
    box.textContent = '';
    const ids = Object.keys(this.friends).filter(id => this.allUsers[id]);
    if (!ids.length) box.appendChild(el('div', 'empty', 'Add some friends first.'));
    ids.forEach(id => {
      const lab = el('label', 'person-row');
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.value = id; cb.className = 'friend-checkbox';
      lab.appendChild(cb);
      lab.appendChild(makeAvatar(this.allUsers[id].name, this.allUsers[id].profileImageUrl, 'small'));
      lab.appendChild(el('span', 'name', this.allUsers[id].name));
      box.appendChild(lab);
    });
    $('#createGroupModal').modal('show');
  },

  async createGroup() {
    const name = $id('groupNameInput').value.trim();
    const ids = Array.from(document.querySelectorAll('.friend-checkbox:checked')).map(c => c.value);
    if (!name) return this.toast('Please enter a group name.');
    if (!ids.length) return this.toast('Pick at least one friend.');
    const me = this.me.uid;
    const gid = this.db.ref('groups').push().key;
    const members = { [me]: true };
    ids.forEach(i => { members[i] = true; });
    try {
      await this.db.ref(`groups/${gid}`).set({ name, createdBy: me, createdAt: TS(), members, admins: { [me]: true } });
      await this.db.ref(`chats/${gid}/participants`).set(members);
      await Promise.all(Object.keys(members).map(u => this.db.ref(`userGroups/${u}/${gid}`).set(true)));
      await this.systemMessage({ id: gid, type: 'group', members }, `${this.myName()} created the group "${name}"`);
      $('#createGroupModal').modal('hide');
      this.toast('Group created');
    } catch (e) { this.toast('Could not create group: ' + e.message); }
  },

  /* ---------- group admin ---------- */

  isAdmin(g, uid) {
    if (!g || !g.members || !g.members[uid]) return false;
    return !!((g.admins && g.admins[uid]) || g.createdBy === uid);
  },

  currentGroup() {
    const c = this.currentChat;
    return c && c.type === 'group' ? this.groups[c.id] : null;
  },

  openGroupInfo() {
    if (!this.currentGroup()) return;
    this.groupInfoOpen = true;
    $id('groupRenameInput').value = '';
    this.renderGroupInfo();
    $('#groupInfoModal').modal('show');
  },

  renderGroupInfo() {
    const g = this.currentGroup(); if (!g) return;
    const me = this.me.uid;
    const admin = this.isAdmin(g, me);
    $id('groupInfoTitle').textContent = g.name;
    setGroupAvatar($id('groupInfoAvatar'), g.photo);
    $id('groupPhotoLabel').classList.toggle('hidden', !admin);
    $id('groupRenameRow').classList.toggle('hidden', !admin);
    $id('groupAddBtn').classList.toggle('hidden', !admin);
    const rename = $id('groupRenameInput');
    if (document.activeElement !== rename) rename.value = g.name;

    const ids = Object.keys(g.members || {})
      .sort((a, b) => (this.isAdmin(g, b) - this.isAdmin(g, a)) || this.nameOf(a).localeCompare(this.nameOf(b)));
    $id('groupMemberCount').textContent = `${ids.length} member${ids.length === 1 ? '' : 's'}`;
    const box = $id('groupInfoMembers');
    box.textContent = '';
    ids.forEach(id => {
      const u = this.allUsers[id] || { name: 'Unknown' };
      const row = el('div', 'person-row');
      row.appendChild(makeAvatar(u.name, u.profileImageUrl));
      const name = el('span', 'name', u.name + (id === me ? ' (you)' : ''));
      if (this.isAdmin(g, id)) name.appendChild(el('span', 'member-tag', 'Admin'));
      row.appendChild(name);
      if (admin && id !== me) {
        const actions = el('div', 'member-actions');
        if (!this.isAdmin(g, id)) {
          const mk = el('button', 'btn btn-inline btn-ghost', 'Make admin');
          mk.onclick = () => this.makeAdmin(id);
          actions.appendChild(mk);
        }
        const rm = el('button', 'btn btn-inline btn-danger');
        rm.innerHTML = '<i class="fas fa-user-minus"></i>';
        rm.title = 'Remove from group';
        rm.onclick = () => this.removeMember(id);
        actions.appendChild(rm);
        row.appendChild(actions);
      }
      if (id !== me) this.linkProfile(row, id);
      box.appendChild(row);
    });
  },

  async renameGroup() {
    const c = this.currentChat, g = this.currentGroup(); if (!g) return;
    const name = $id('groupRenameInput').value.trim();
    if (!name) return this.toast('Please enter a group name.');
    if (name === g.name) return;
    try {
      await this.db.ref(`groups/${c.id}/name`).set(name);
      $id('groupRenameInput').blur();
      await this.systemMessage(c, `${this.myName()} renamed the group to "${name}"`);
      this.toast('Group renamed');
    } catch (e) { this.toast('Could not rename: ' + e.message); }
  },

  async setGroupPhoto(file) {
    const c = this.currentChat; if (!this.currentGroup()) return;
    try {
      const data = await resizeImage(file, 160, 0.8, true);
      await this.db.ref(`groups/${c.id}/photo`).set(data);
      await this.systemMessage(c, `${this.myName()} changed the group photo`);
      this.toast('Group photo updated');
    } catch (e) { this.toast('Could not update photo: ' + e.message); }
  },

  showAddMembers() {
    const g = this.currentGroup(); if (!g) return;
    const box = $id('addMembersList');
    box.textContent = '';
    const ids = Object.keys(this.friends).filter(id => this.allUsers[id] && !(g.members || {})[id]);
    if (!ids.length) box.appendChild(el('div', 'empty', 'All your friends are already in this group.'));
    ids.forEach(id => {
      const lab = el('label', 'person-row');
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.value = id; cb.className = 'add-member-checkbox';
      lab.appendChild(cb);
      lab.appendChild(makeAvatar(this.allUsers[id].name, this.allUsers[id].profileImageUrl, 'small'));
      lab.appendChild(el('span', 'name', this.allUsers[id].name));
      box.appendChild(lab);
    });
    $('#addMembersModal').modal('show');
  },

  async addMembers() {
    const c = this.currentChat, g = this.currentGroup(); if (!g) return;
    const ids = Array.from(document.querySelectorAll('.add-member-checkbox:checked')).map(x => x.value);
    if (!ids.length) return this.toast('Pick at least one friend.');
    const gid = c.id, upd = {};
    ids.forEach(u => {
      upd[`groups/${gid}/members/${u}`] = true;
      upd[`chats/${gid}/participants/${u}`] = true;
      upd[`userGroups/${u}/${gid}`] = true;
    });
    try {
      await this.db.ref().update(upd);
      const members = { ...(g.members || {}) };
      ids.forEach(u => { members[u] = true; });
      const names = ids.map(u => this.firstName(u)).join(', ');
      await this.systemMessage({ ...c, members }, `${this.myName()} added ${names}`);
      $('#addMembersModal').modal('hide');
      this.toast('Members added');
    } catch (e) { this.toast('Could not add members: ' + e.message); }
  },

  async removeMember(uid) {
    const c = this.currentChat, g = this.currentGroup(); if (!g) return;
    if (!confirm(`Remove ${this.nameOf(uid)} from the group?`)) return;
    const gid = c.id;
    try {
      await this.db.ref().update({
        [`groups/${gid}/members/${uid}`]: null,
        [`groups/${gid}/admins/${uid}`]: null,
        [`chats/${gid}/participants/${uid}`]: null,
        [`userGroups/${uid}/${gid}`]: null,
        [`userChats/${uid}/${gid}`]: null
      });
      const members = { ...(g.members || {}) };
      delete members[uid];
      await this.systemMessage({ ...c, members }, `${this.myName()} removed ${this.nameOf(uid)}`);
    } catch (e) { this.toast('Could not remove: ' + e.message); }
  },

  async makeAdmin(uid) {
    const c = this.currentChat; if (!this.currentGroup()) return;
    try {
      await this.db.ref(`groups/${c.id}/admins/${uid}`).set(true);
      await this.systemMessage(c, `${this.myName()} made ${this.nameOf(uid)} an admin`);
    } catch (e) { this.toast('Could not update: ' + e.message); }
  },

  async leaveGroup() {
    const c = this.currentChat, g = this.currentGroup(); if (!g) return;
    if (!confirm('Leave this group?')) return;
    const me = this.me.uid, gid = c.id;
    const others = Object.keys(g.members || {}).filter(u => u !== me);
    const upd = {
      [`groups/${gid}/members/${me}`]: null,
      [`groups/${gid}/admins/${me}`]: null,
      [`chats/${gid}/participants/${me}`]: null,
      [`userChats/${me}/${gid}`]: null,
      [`userGroups/${me}/${gid}`]: null
    };
    // don't leave a group without an admin: hand it to the next member
    if (this.isAdmin(g, me) && others.length && !others.some(u => this.isAdmin(g, u))) {
      upd[`groups/${gid}/admins/${others[0]}`] = true;
    }
    try {
      const members = {};
      others.forEach(u => { members[u] = true; });
      await this.systemMessage({ ...c, members }, `${this.myName()} left the group`);
      await this.db.ref().update(upd);
      $('#groupInfoModal').modal('hide');
    } catch (e) { this.toast('Could not leave: ' + e.message); }
  },

  /* A centred grey line in the chat ("Alex added Sam"). Doesn't count as unread. */
  async systemMessage(c, text) {
    const ref = this.db.ref(`chats/${c.id}/messages`).push();
    await ref.set({ senderId: this.me.uid, timestamp: TS(), system: true, text });
    this.updateInbox(c, text, ref.key, { system: true });
  },
});
