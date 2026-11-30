/* =====================================================================
   Gaze · chat-list.js
   The chat list: chats sorted by pins/time, unread badges, the welcome screen for new users, long-press menu, pin / mute / archive.
   ===================================================================== */

Object.assign(app, {
  /* ---------- rendering ---------- */

  /* Every chat the user has (direct + groups), with its inbox meta and settings. */
  chatItems() {
    const items = [];
    Object.keys(this.friends).forEach(fid => {
      const u = this.allUsers[fid]; if (!u) return;
      const id = this.directId(fid);
      items.push({ id, type: 'direct', uid: fid, name: u.name, img: u.profileImageUrl, meta: this.chatMeta[id] || {}, s: this.settingsOf(id) });
    });
    Object.keys(this.userGroups).forEach(gid => {
      const g = this.groups[gid]; if (!g) return;
      items.push({ id: gid, type: 'group', name: g.name, img: g.photo, meta: this.chatMeta[gid] || {}, s: this.settingsOf(gid) });
    });
    return items;
  },

  renderChatList() {
    const listEl = $id('chat-list');
    const term = $id('chat-search').value.trim().toLowerCase();
    const items = this.chatItems();
    const archivedCount = items.filter(i => i.s.archived).length;
    if (this.showArchived && !archivedCount) this.showArchived = false;

    // searching looks through everything, archived included
    const pool = term ? items : items.filter(i => !!i.s.archived === this.showArchived);
    const shown = pool
      .filter(i => !term || i.name.toLowerCase().includes(term))
      .sort((a, b) => ((b.s.pinned ? 1 : 0) - (a.s.pinned ? 1 : 0)) || ((b.meta.timestamp || 0) - (a.meta.timestamp || 0)));

    // muted chats don't count towards the badge
    let totalUnread = 0;
    items.forEach(i => { if (!i.s.muted) totalUnread += i.meta.unread || 0; });
    const badge = $id('chats-badge');
    badge.textContent = totalUnread > 99 ? '99+' : totalUnread;
    badge.classList.toggle('hidden', !totalUnread);
    document.title = (totalUnread ? `(${totalUnread}) ` : '') + this.baseTitle;

    listEl.textContent = '';

    if (!term && this.showArchived) {
      const back = el('div', 'archived-row');
      back.innerHTML = '<i class="fas fa-arrow-left"></i>';
      back.appendChild(el('span', null, 'Archived chats'));
      back.onclick = () => { this.showArchived = false; this.renderChatList(); };
      listEl.appendChild(back);
    } else if (!term && archivedCount) {
      const row = el('div', 'archived-row');
      row.innerHTML = '<i class="fas fa-archive"></i>';
      row.appendChild(el('span', null, `Archived (${archivedCount})`));
      row.onclick = () => { this.showArchived = true; this.renderChatList(); };
      listEl.appendChild(row);
    }

    // brand-new user with no friends or groups yet: show the welcome screen
    if (!term && !items.length) return this.renderWelcome(listEl);

    if (!shown.length) {
      listEl.appendChild(el('div', 'empty', term ? 'No chats match your search.' : 'All your chats are archived.'));
      return;
    }

    shown.forEach(i => {
      const m = i.meta;
      const row = el('div', 'list-item' + (m.unread ? ' unread' : ''));
      const av = i.type === 'group' ? groupAvatar(null, i.img) : makeAvatar(i.name, i.img);
      if (i.type === 'direct' && this.canSeePresence() && !this.isBlocked(i.uid) && this.presence[i.uid] && this.presence[i.uid].online) av.appendChild(el('span', 'online-dot'));
      row.appendChild(av);

      const info = el('div', 'chat-info');
      const top = el('div', 'row-top');
      const nameEl = el('strong', null, i.name);
      if (i.s.pinned || i.s.muted) {
        const flags = el('span', 'chat-flags');
        flags.innerHTML = (i.s.muted ? '<i class="fas fa-bell-slash" title="Muted"></i>' : '') + (i.s.pinned ? '<i class="fas fa-thumbtack" title="Pinned"></i>' : '');
        nameEl.appendChild(flags);
      }
      top.appendChild(nameEl);
      top.appendChild(el('span', 'time', fmtListTime(m.timestamp)));
      const bottom = el('div', 'row-bottom');
      let preview;
      if (!m.text) preview = i.type === 'group' ? 'Start chatting' : `Say hi to ${i.name}`;
      else if (m.system) preview = m.text;
      else if (m.senderId === this.me.uid) preview = 'You: ' + m.text;
      else if (i.type === 'group') preview = this.firstName(m.senderId) + ': ' + m.text;
      else preview = m.text;
      if (i.type === 'direct' && this.isBlocked(i.uid)) preview = '🚫 Blocked';
      bottom.appendChild(el('span', 'preview', preview));
      if (m.unread) bottom.appendChild(el('span', 'badge' + (i.s.muted ? ' muted' : ''), m.unread > 99 ? '99+' : m.unread));
      info.appendChild(top); info.appendChild(bottom);
      row.appendChild(info);
      row.title = 'Right-click or long-press for options';
      const wasLongPress = this.attachLongPress(row, () => this.openChatOptions(i));
      row.onclick = () => { if (wasLongPress()) return; this.openChat(i); };
      listEl.appendChild(row);
    });
  },

  /* ---------- welcome screen for new users ---------- */

  renderWelcome(listEl) {
    const meUser = this.allUsers[this.me.uid] || {};
    const first = this.myName().split(' ')[0];
    const w = el('div', 'welcome');
    ['💬', '✨', '📸', '🎉'].forEach((e, n) => w.appendChild(el('span', 'welcome-float f' + (n + 1), e)));

    // wave only the first time it appears, not on every re-render
    w.appendChild(el('div', 'welcome-emoji' + (this.welcomeWaved ? '' : ' wave'), '👋'));
    this.welcomeWaved = true;
    w.appendChild(el('h3', null, `Hey ${first}, welcome to Gaze!`));
    w.appendChild(el('p', 'welcome-lead', "We're so glad you're here. Let's get connected: find your friends, start a group chat and say hi."));

    const reqCount = Object.keys(this.requests).filter(id => this.allUsers[id]).length;
    if (reqCount) {
      const b = el('button', 'btn welcome-cta', `🎉 ${reqCount} friend request${reqCount > 1 ? 's' : ''} waiting for you`);
      b.onclick = () => this.switchTab('people');
      w.appendChild(b);
    }

    // getting-started checklist
    const steps = el('div', 'welcome-steps');
    const step = (num, done, title, sub, fn) => {
      const s = el('div', 'welcome-step' + (done ? ' done' : ''));
      const n = el('div', 'num');
      if (done) n.innerHTML = '<i class="fas fa-check"></i>'; else n.textContent = num;
      s.appendChild(n);
      const t = el('div');
      t.appendChild(el('strong', null, title));
      t.appendChild(el('small', null, sub));
      s.appendChild(t);
      const go = el('span', 'go'); go.innerHTML = '<i class="fas fa-chevron-right"></i>';
      s.appendChild(go);
      s.onclick = fn;
      steps.appendChild(s);
    };
    step(1, isImg(meUser.profileImageUrl), 'Add a profile photo', 'Help your friends recognise you', () => this.openEditProfile());
    step(2, this.sentRequests.size > 0, 'Find your friends', 'Search by name and send a friend request', () => this.goFindFriends());
    step(3, false, 'Post a public note', "Tell everyone what you're up to. It disappears after 24h", () => this.openNotes());
    w.appendChild(steps);

    // a few people to add right away, online people first
    const people = Object.keys(this.allUsers)
      .filter(id => id !== this.me.uid && !this.friends[id] && !this.requests[id] && this.allUsers[id].name)
      .sort((a, b) => ((this.presence[b] || {}).online ? 1 : 0) - ((this.presence[a] || {}).online ? 1 : 0))
      .slice(0, 5);
    const box = el('div', 'welcome-people');
    if (people.length) {
      box.appendChild(el('div', 'section-label', 'People on Gaze'));
      people.forEach(id => {
        const u = this.allUsers[id];
        const row = el('div', 'person-row');
        const av = makeAvatar(u.name, u.profileImageUrl);
        if (this.canSeePresence() && (this.presence[id] || {}).online) av.appendChild(el('span', 'online-dot'));
        row.appendChild(av);
        row.appendChild(el('span', 'name', u.name));
        const requested = this.sentRequests.has(id);
        const btn = el('button', 'btn btn-inline' + (requested ? ' btn-ghost' : ''), requested ? 'Requested' : 'Add');
        btn.onclick = () => this.sendRequest(id);
        row.appendChild(btn);
        box.appendChild(row);
      });
    } else {
      box.appendChild(el('p', 'welcome-lead', "You're one of the first people here! Invite your friends to sign up, then find them in the People tab."));
    }
    w.appendChild(box);

    const cta = el('button', 'btn welcome-cta');
    cta.innerHTML = '<i class="fas fa-user-friends"></i> ';
    cta.appendChild(document.createTextNode('Find friends'));
    cta.onclick = () => this.goFindFriends();
    w.appendChild(cta);

    listEl.appendChild(w);
  },

  goFindFriends() {
    this.switchTab('people');
    setTimeout(() => $id('people-search').focus(), 50);
  },

  /* Long-press (touch) or right-click (mouse) calls fn. The returned function
     tells a click handler whether the click was really the end of a long-press. */
  attachLongPress(node, fn) {
    let timer = null, fired = false;
    node.addEventListener('touchstart', () => {
      fired = false;
      timer = setTimeout(() => { fired = true; fn(); }, 500);
    }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(ev => node.addEventListener(ev, () => clearTimeout(timer), { passive: true }));
    node.addEventListener('contextmenu', e => {
      e.preventDefault();
      clearTimeout(timer);
      if (!fired) fn();
    });
    return () => { const f = fired; fired = false; return f; };
  },

  /* ---------- pin / mute / archive ---------- */

  openChatOptions(item) {
    this.optionsChat = item;
    const s = this.settingsOf(item.id);
    $id('chatOptionsTitle').textContent = item.name;
    $id('opt-pin').innerHTML = s.pinned ? '<i class="fas fa-thumbtack"></i> Unpin chat' : '<i class="fas fa-thumbtack"></i> Pin to top';
    $id('opt-mute').innerHTML = s.muted ? '<i class="fas fa-bell"></i> Unmute notifications' : '<i class="fas fa-bell-slash"></i> Mute notifications';
    $id('opt-archive').innerHTML = s.archived ? '<i class="fas fa-box-open"></i> Unarchive' : '<i class="fas fa-archive"></i> Archive';
    $('#chatOptionsModal').modal('show');
  },

  toggleChatSetting(key) {
    const item = this.optionsChat; if (!item) return;
    $('#chatOptionsModal').modal('hide');
    const on = !this.settingsOf(item.id)[key];
    const ref = this.db.ref(`chatSettings/${this.me.uid}/${item.id}/${key}`);
    (on ? ref.set(true) : ref.remove())
      .then(() => this.toast({
        pinned: on ? 'Chat pinned' : 'Chat unpinned',
        muted: on ? 'Notifications muted' : 'Notifications on',
        archived: on ? 'Chat archived' : 'Chat moved back to Chats'
      }[key]))
      .catch(e => this.toast('Could not update chat: ' + e.message));
  },
});
