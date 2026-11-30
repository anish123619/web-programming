/* =====================================================================
   Gaze · app.js
   The core app object: startup, login and sign-up, password reset, session listeners, navigation between tabs, rendering, toasts and themes.
   ===================================================================== */

const app = {
  me: null,
  allUsers: {}, presence: {}, friends: {}, groups: {}, userGroups: {}, chatMeta: {}, requests: {},
  sentRequests: new Set(), chatSettings: {}, showArchived: false, serverOffset: 0,
  settings: {}, connected: false, profileUid: null, profileReturn: null, pendingCover: null,
  stories: {}, storyRefs: {}, myStoryViews: {}, seenStories: {}, sv: null, svTimer: null, pendingStory: null, pollVotes: {}, pollDraft: [],
  listeners: [], groupRefs: {},
  currentChat: null,
  msgEls: {}, msgData: {}, reactions: {}, seenTs: 0, seenMap: {}, lastDay: null, initialLoaded: false,
  editingMid: null, actionMid: null, replyTo: null, forwardMid: null, optionsChat: null,
  groupInfoOpen: false, playingAudio: null, baseTitle: document.title,
  typingOn: false, typingTimer: null, typingRef: null,
  metaLoaded: false, requestsLoaded: false, renderQueued: false,
  signingUp: false, pendingAvatar: null, toastTimer: null, activeTab: 'chats',

  /* ---------- startup ---------- */

  init() {
    firebase.initializeApp(firebaseConfig);
    this.auth = firebase.auth();
    this.db = firebase.database();
    this.applyTheme(localStorage.getItem('gaze-theme') === 'dark');
    let savedBg = null;
    try { savedBg = localStorage.getItem('gaze-bg'); } catch (e) {}
    this.applyBg(savedBg || 'sunset', false);
    let savedText = null;
    try { savedText = localStorage.getItem('gaze-text'); } catch (e) {}
    this.applyTextSize(savedText || 'medium');
    try { // stories you've already watched (forget ones that have expired)
      const seen = JSON.parse(localStorage.getItem('gaze-seen-stories') || '{}');
      Object.keys(seen).forEach(id => { if (seen[id] > Date.now()) this.seenStories[id] = seen[id]; });
    } catch (e) {}
    this.renderSettings();
    this.updateNotifyLabel();
    this.bindUI();
    this.auth.onAuthStateChanged(u => this.onAuth(u));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.currentChat) this.markRead();
    });
  },

  bindUI() {
    const on = (id, fn, evt) => $id(id).addEventListener(evt || 'click', fn);

    // auth
    on('show-signup', () => { $id('login-box').classList.add('hidden'); $id('signup-box').classList.remove('hidden'); });
    on('show-login', () => { $id('signup-box').classList.add('hidden'); $id('login-box').classList.remove('hidden'); });
    on('login-btn', () => this.login());
    on('forgot-link', () => this.openReset());
    on('resetSendBtn', () => this.sendReset());
    on('resetEmail', e => { if (e.key === 'Enter') this.sendReset(); }, 'keydown');
    on('signup-btn', () => this.signUp());
    ['login-email', 'login-password'].forEach(id => on(id, e => { if (e.key === 'Enter') this.login(); }, 'keydown'));
    ['signup-name', 'signup-email', 'signup-password'].forEach(id => on(id, e => { if (e.key === 'Enter') this.signUp(); }, 'keydown'));

    // navigation
    on('nav-chats', () => this.switchTab('chats'));
    on('nav-people', () => this.switchTab('people'));
    on('nav-menu', () => this.switchTab('menu'));
    on('search-btn', () => {
      const bar = $id('chat-search-bar');
      bar.classList.toggle('hidden');
      if (!bar.classList.contains('hidden')) $id('chat-search').focus();
      else { $id('chat-search').value = ''; this.scheduleRender(); }
    });
    on('chat-search', () => this.scheduleRender(), 'input');
    on('people-search', () => this.renderPeople(), 'input');
    on('new-group-btn', () => this.showCreateGroup());
    on('notes-btn', () => this.openNotes());
    on('menu-notes', () => this.openNotes());
    on('menu-notify', () => this.enableNotifications());
    on('menu-dark', () => this.applyTheme(document.documentElement.dataset.theme !== 'dark'));
    on('menu-theme', () => this.openThemes());
    on('logout-btn', () => this.logout());

    // profile
    on('profile-btn', () => this.openProfileView(this.me.uid));
    on('profile-card', () => this.openProfileView(this.me.uid));
    on('menu-edit-profile', () => this.openEditProfile());
    on('profile-back-btn', () => this.closeProfileView());
    on('coverImageInput', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { this.pendingCover = await resizeCover(f); $id('ep-cover').style.backgroundImage = `url("${this.pendingCover}")`; }
      catch (err) { this.toast(err.message); }
    }, 'change');
    on('profileBioInput', () => { $id('bio-count').textContent = `${$id('profileBioInput').value.length}/150`; }, 'input');

    // settings
    on('menu-password', () => this.openPassword());
    on('pwSaveBtn', () => this.changePassword());
    on('menu-active', () => this.setSetting('hidePresence', this.settings.hidePresence ? null : true));
    on('menu-receipts', () => this.setSetting('noReceipts', this.settings.noReceipts ? null : true));
    on('menu-sounds', () => this.setSetting('sounds', this.soundsOn() ? false : null));
    on('menu-blocked', () => this.openBlocked());
    on('menu-textsize', () => this.cycleTextSize());
    on('unblock-btn', () => { const c = this.currentChat; if (c && c.uid) this.unblockUser(c.uid); });

    // tap the name/photo at the top of a chat: profile (1-on-1) or group info
    const openHeader = () => {
      const c = this.currentChat; if (!c) return;
      if (c.type === 'direct') this.openProfileView(c.uid); else this.openGroupInfo();
    };
    on('chat-avatar', openHeader);
    document.querySelector('#chat-window .title-text').addEventListener('click', openHeader);
    on('profileImageInput', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { this.pendingAvatar = await resizeImage(f, 160, 0.8, true); setAvatar($id('profile-preview'), 'x', this.pendingAvatar); }
      catch (err) { this.toast(err.message); }
    }, 'change');
    on('saveProfileBtn', () => this.saveProfile());

    // groups
    on('createGroupBtn', () => this.createGroup());
    on('group-info-btn', () => this.openGroupInfo());
    on('leaveGroupBtn', () => this.leaveGroup());
    on('groupRenameBtn', () => this.renameGroup());
    on('groupRenameInput', e => { if (e.key === 'Enter') this.renameGroup(); }, 'keydown');
    on('groupPhotoInput', e => { const f = e.target.files[0]; e.target.value = ''; if (f) this.setGroupPhoto(f); }, 'change');
    on('groupAddBtn', () => this.showAddMembers());
    on('addMembersBtn', () => this.addMembers());
    $('#groupInfoModal').on('hidden.bs.modal', () => { this.groupInfoOpen = false; });

    // chat options (pin / mute / archive)
    on('opt-pin', () => this.toggleChatSetting('pinned'));
    on('opt-mute', () => this.toggleChatSetting('muted'));
    on('opt-archive', () => this.toggleChatSetting('archived'));

    // stories
    on('story-input', e => { const f = e.target.files[0]; e.target.value = ''; if (f) this.prepareStory(f); }, 'change');
    on('storyShareBtn', () => this.postStory());
    on('sv-close', () => this.closeStories());
    on('sv-delete', () => this.deleteStory());
    on('sv-views', () => this.toggleViewers());
    on('sv-reply-send', () => this.sendStoryReply());
    on('sv-reply-input', e => { if (e.key === 'Enter') this.sendStoryReply(); }, 'keydown');
    ['sv-prev', 'sv-next'].forEach(id => { // tap = previous/next, hold = pause
      let t0 = 0;
      on(id, () => { t0 = Date.now(); if (this.sv) this.sv.holding = true; }, 'pointerdown');
      on(id, () => {
        if (!this.sv) return;
        this.sv.holding = false;
        if (Date.now() - t0 < 300) { if (id === 'sv-prev') this.prevStory(); else this.nextStory(); }
      }, 'pointerup');
      on(id, () => { if (this.sv) this.sv.holding = false; }, 'pointerleave');
    });
    document.addEventListener('keydown', e => {
      if (!this.sv || (e.target && e.target.id === 'sv-reply-input')) return;
      if (e.key === 'Escape') this.closeStories();
      else if (e.key === 'ArrowRight') this.nextStory();
      else if (e.key === 'ArrowLeft') this.prevStory();
    });

    // polls
    on('poll-btn', () => this.openPollCreator());
    on('pollAddOpt', () => this.addPollOption());
    on('pollCreateBtn', () => this.createPoll());

    // forwarding
    on('forwardSearch', () => this.renderForwardList(), 'input');

    // notes
    on('postNoteBtn', () => this.postNote());
    on('noteInput', e => { if (e.key === 'Enter') this.postNote(); }, 'keydown');

    // chat window
    on('back-btn', () => this.backToChatList());
    on('send-btn', () => this.sendMessage());
    on('message-input', e => {
      if (e.key === 'Enter') { e.preventDefault(); this.sendMessage(); }
      else if (e.key === 'Escape') { this.cancelEdit(); this.cancelReply(); }
    }, 'keydown');
    on('message-input', () => { this.onTyping(); this.updateComposer(); }, 'input');
    on('attach-btn', () => $id('image-input').click());
    on('image-input', e => { const f = e.target.files[0]; e.target.value = ''; if (f) this.sendImage(f); }, 'change');
    on('cancel-edit-btn', () => this.cancelEdit());
    on('cancel-reply-btn', () => this.cancelReply());
    on('mic-btn', () => voice.start());
    on('rec-cancel', () => voice.stop(false));
    on('rec-send', () => voice.stop(true));
        on('video-call-btn', () => {
      const c = this.currentChat;
      if (c && c.type === 'direct') callManager.startCall(c.uid, 'video');
    });
    on('audio-call-btn', () => {
      const c = this.currentChat;
      if (c && c.type === 'direct') callManager.startCall(c.uid, 'audio');
    });
    on('image-viewer', () => $id('image-viewer').classList.add('hidden'));

    // message actions
    const row = $id('emoji-row');
    REACTION_EMOJIS.forEach(em => {
      const b = el('button', null, em);
      b.onclick = () => { $('#actionsModal').modal('hide'); this.toggleReaction(this.actionMid, em); };
      row.appendChild(b);
    });
    on('act-copy', () => {
      const m = this.msgData[this.actionMid];
      if (m && m.text && navigator.clipboard) navigator.clipboard.writeText(m.text).then(() => this.toast('Copied'));
      $('#actionsModal').modal('hide');
    });
    on('act-reply', () => { $('#actionsModal').modal('hide'); this.startReply(this.actionMid); });
    on('act-forward', () => { $('#actionsModal').modal('hide'); this.openForward(this.actionMid); });
    on('act-edit', () => { $('#actionsModal').modal('hide'); this.startEdit(this.actionMid); });
    on('act-delete', () => { $('#actionsModal').modal('hide'); this.deleteMessage(this.actionMid); });

    // calls
    callManager.bindUI();
  },

  /* ---------- auth ---------- */

  showLoader(v) { $id('loader').style.display = v ? 'flex' : 'none'; },

  async login() {
    const email = $id('login-email').value.trim();
    const password = $id('login-password').value;
    if (!email || !password) return this.toast('Enter both email and password.');
    this.showLoader(true);
    try { await this.auth.signInWithEmailAndPassword(email, password); }
    catch (e) { this.toast(e.message); this.showLoader(false); }
  },

  async signUp() {
    const name = $id('signup-name').value.trim();
    const email = $id('signup-email').value.trim();
    const psw = $id('signup-password').value;
    if (!name || !email || !psw) return this.toast('Please fill in all fields.');
    this.signingUp = true;
    this.showLoader(true);
    try {
      const cred = await this.auth.createUserWithEmailAndPassword(email, psw);
      try { await cred.user.updateProfile({ displayName: name }); } catch (e) {}
      await this.db.ref(`users/${cred.user.uid}`).set({ name, nameLower: name.toLowerCase(), joinedAt: TS() });
      this.justSignedUp = true;
    } catch (e) {
      this.toast(e.message);
    }
    this.signingUp = false;
    if (this.auth.currentUser) await this.onAuth(this.auth.currentUser);
    else this.showLoader(false);
  },

  async logout() {
    try { await this.db.ref(`presence/${this.me.uid}`).set({ online: false, lastSeen: TS() }); } catch (e) {}
    this.auth.signOut();
  },

  async onAuth(user) {
    if (this.signingUp) return;
    this.stopSession();
    if (!user) {
      this.me = null;
      this.showLoader(false);
      this.navigateTo('auth-container');
      return;
    }
    this.me = user;
    this.showLoader(true);
    try {
      await this.startSession();
      this.navigateTo('main-app-view');
      this.switchTab('chats');
      if (this.justSignedUp) {
        this.justSignedUp = false;
        this.toast(`Welcome to Gaze, ${this.myName().split(' ')[0]}! 🎉`);
      }
    } catch (e) {
      console.error('Startup error', e);
      this.toast('Could not load your data: ' + e.message);
      this.auth.signOut();
    } finally {
      this.showLoader(false);
    }
  },

  /* ---------- listener bookkeeping ---------- */

  listen(ref, event, cb, group) {
    ref.on(event, cb, err => console.warn('Listener error:', event, err && err.message));
    this.listeners.push({ ref, event, cb, group: group || 'session' });
  },

  clearListeners(group) {
    this.listeners = this.listeners.filter(l => {
      if (group && l.group !== group) return true;
      l.ref.off(l.event, l.cb);
      return false;
    });
  },

  /* ---------- session ---------- */

  async startSession() {
    const uid = this.me.uid;

    const usersRef = this.db.ref('users');
    const onUser = s => { this.allUsers[s.key] = s.val(); this.onUsersChanged(s.key); };
    this.listen(usersRef, 'child_added', onUser);
    this.listen(usersRef, 'child_changed', onUser);
    this.listen(usersRef, 'child_removed', s => { delete this.allUsers[s.key]; this.onUsersChanged(s.key); });
    await usersRef.once('value');
    // older accounts have no joined date yet: fill it in from the sign-up time
    const mine = this.allUsers[uid] || {};
    if (mine.name && !mine.joinedAt && this.me.metadata && this.me.metadata.creationTime) {
      this.db.ref(`users/${uid}/joinedAt`).set(Date.parse(this.me.metadata.creationTime)).catch(() => {});
    }

    this.listen(this.db.ref(`friends/${uid}`), 'value', s => {
      this.friends = s.val() || {};
      // a request I sent was accepted: tidy up my sent-request record
      Object.keys(this.friends).forEach(f => {
        if (this.sentRequests.has(f)) this.db.ref(`sentRequests/${uid}/${f}`).remove().catch(() => {});
      });
      this.syncStories();
      this.scheduleRender();
    });
    // requests I've sent are stored, so "Requested" survives a reload
    this.listen(this.db.ref(`sentRequests/${uid}`), 'value', s => { this.sentRequests = new Set(Object.keys(s.val() || {})); this.scheduleRender(); });
    // per-user pin / mute / archive flags
    this.listen(this.db.ref(`chatSettings/${uid}`), 'value', s => { this.chatSettings = s.val() || {}; this.scheduleRender(); });
    // private settings: privacy switches, sounds, text size, blocked users
    this.listen(this.db.ref(`settings/${uid}`), 'value', s => { this.settings = s.val() || {}; this.onSettings(); });
    // who has viewed my stories
    this.listen(this.db.ref(`storyViews/${uid}`), 'value', s => { this.myStoryViews = s.val() || {}; this.updateViewsLabel(); });
    // difference between this device's clock and Firebase's clock
    this.listen(this.db.ref('.info/serverTimeOffset'), 'value', s => { this.serverOffset = s.val() || 0; });
    this.listen(this.db.ref(`userGroups/${uid}`), 'value', s => this.syncGroups(s.val() || {}));
    this.listen(this.db.ref(`userChats/${uid}`), 'value', s => this.onChatMeta(s.val() || {}));
    this.listen(this.db.ref(`friendRequests/${uid}`), 'value', s => this.onRequests(s.val() || {}));
    this.listen(this.db.ref(`incomingCalls/${uid}`), 'value', s => callManager.onIncoming(s));

    const presRef = this.db.ref('presence');
    const onPres = s => { this.presence[s.key] = s.val(); this.scheduleRender(); this.updateChatHeader(); };
    this.listen(presRef, 'child_added', onPres);
    this.listen(presRef, 'child_changed', onPres);

    this.listen(this.db.ref('.info/connected'), 'value', s => {
      this.connected = s.val() === true;
      if (this.connected) this.updatePresence();
    });

    this.renderAll();
    loadIceServers(); // fetch TURN servers in the background
  },

  stopSession() {
    callManager.reset();
    voice.stop(false);
    this.stopAudio();
    this.stopTyping();
    this.replyTo = null;
    this.chatSettings = {}; this.showArchived = false; this.groupInfoOpen = false;
    this.settings = {}; this.connected = false; this.profileUid = null;
    this.stopStories();
    this.clearListeners();
    Object.values(this.groupRefs).forEach(g => g.ref.off('value', g.cb));
    this.groupRefs = {};
    this.allUsers = {}; this.presence = {}; this.friends = {}; this.groups = {}; this.userGroups = {};
    this.chatMeta = {}; this.requests = {}; this.sentRequests = new Set();
    this.metaLoaded = false; this.requestsLoaded = false;
    this.currentChat = null;
    this.editingMid = null;
    ['chat-list', 'requests-list', 'people-results', 'friends-list', 'chat-messages'].forEach(id => { $id(id).textContent = ''; });
    $('.modal').modal('hide');
  },

  onUsersChanged(uid) {
    if (this.me && uid === this.me.uid) {
      this.renderProfileBits();
      // the theme is saved on the account, so it follows you to other devices
      const t = (this.allUsers[uid] || {}).theme;
      if (t && t !== document.documentElement.dataset.bg) this.applyBg(t, false);
    }
    if (this.profileUid === uid) this.renderProfileView();
    this.scheduleRender();
    const c = this.currentChat;
    if (c && c.type === 'direct' && c.uid === uid) this.updateChatHeader();
  },

  myName() {
    const u = this.me && this.allUsers[this.me.uid];
    return (u && u.name) || (this.me && this.me.displayName) || 'Someone';
  },

  nameOf(uid) {
    if (this.me && uid === this.me.uid) return this.myName();
    return (this.allUsers[uid] || {}).name || 'Someone';
  },

  firstName(uid) { return this.nameOf(uid).split(' ')[0]; },

  /* Current time on Firebase's clock (corrects for a wrong device clock). */
  now() { return Date.now() + (this.serverOffset || 0); },

  settingsOf(chatId) { return this.chatSettings[chatId] || {}; },

  /* ---------- navigation ---------- */

  navigateTo(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    $id(viewId).classList.add('active');
  },

  switchTab(tab) {
    this.activeTab = tab;
    ['chats', 'people', 'menu'].forEach(t => {
      $id('panel-' + t).classList.toggle('active', t === tab);
      $id('nav-' + t).classList.toggle('active', t === tab);
    });
    $id('main-title').textContent = { chats: 'Chats', people: 'People', menu: 'Menu' }[tab];
    $id('header-actions').classList.toggle('hidden', tab !== 'chats');
    this.renderAll();
  },

  /* ---------- rendering ---------- */

  scheduleRender() {
    if (this.renderQueued) return;
    this.renderQueued = true;
    requestAnimationFrame(() => { this.renderQueued = false; this.renderAll(); });
  },

  renderAll() {
    if (!this.me) return;
    this.renderProfileBits();
    this.renderStories();
    this.renderChatList();
    this.renderPeople();
    if (this.profileUid) this.renderProfileView();
  },

  directId(otherUid) { return [this.me.uid, otherUid].sort().join('_'); },

  renderProfileBits() {
    const u = this.allUsers[this.me.uid] || {};
    const name = u.name || this.me.displayName || '?';
    setAvatar($id('header-avatar'), name, u.profileImageUrl);
    const card = $id('profile-card');
    card.textContent = '';
    card.appendChild(makeAvatar(name, u.profileImageUrl));
    const t = el('div');
    t.appendChild(el('strong', null, name));
    t.appendChild(el('br'));
    t.appendChild(el('small', null, 'See your profile'));
    card.appendChild(t);
  },

  /* ---------- forgot password ---------- */

  openReset() {
    $id('resetEmail').value = $id('login-email').value.trim();
    $('#resetModal').modal('show');
    setTimeout(() => $id('resetEmail').focus(), 300);
  },

  async sendReset() {
    const email = $id('resetEmail').value.trim();
    if (!email) return this.toast('Enter your email address.');
    const btn = $id('resetSendBtn');
    btn.disabled = true;
    // same message whether or not the account exists, so emails can't be guessed
    const sent = 'If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.';
    try {
      await this.auth.sendPasswordResetEmail(email);
      $('#resetModal').modal('hide');
      this.toast(sent, 6000);
    } catch (e) {
      if (e.code === 'auth/user-not-found') { $('#resetModal').modal('hide'); this.toast(sent, 6000); }
      else if (e.code === 'auth/invalid-email') this.toast('That email address doesn\'t look right.');
      else this.toast('Could not send the email: ' + e.message);
    } finally { btn.disabled = false; }
  },

  /* ---------- background themes ---------- */

  applyBg(id, save) {
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    document.documentElement.dataset.bg = t.id;
    try { localStorage.setItem('gaze-bg', t.id); } catch (e) {}
    $id('theme-state').textContent = t.name;
    if (save && this.me) this.db.ref(`users/${this.me.uid}/theme`).set(t.id).catch(() => {});
    if (document.getElementById('themeList')) this.renderThemes();
  },

  openThemes() {
    this.renderThemes();
    $('#themeModal').modal('show');
  },

  renderThemes() {
    const box = $id('themeList');
    const current = document.documentElement.dataset.bg;
    box.textContent = '';
    THEMES.forEach(t => {
      const b = el('button', 'theme-swatch' + (t.id === current ? ' selected' : ''));
      b.type = 'button';
      const pv = el('div', 'preview');
      pv.style.background = t.preview;
      pv.appendChild(el('span')); pv.appendChild(el('span')); pv.appendChild(el('span'));
      b.appendChild(pv);
      const label = el('div', 'label', t.name);
      if (t.id === current) { const ic = el('i', 'fas fa-check-circle'); label.appendChild(ic); }
      b.appendChild(label);
      b.onclick = () => { this.applyBg(t.id, true); this.toast(`${t.name} theme on`); };
      box.appendChild(b);
    });
  },

  applyTheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('gaze-theme', dark ? 'dark' : 'light'); } catch (e) {}
    $id('sw-dark').classList.toggle('on', dark);
  },

  toast(msg, ms) {
    const t = $id('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('show'), ms || 3200);
  },
};
