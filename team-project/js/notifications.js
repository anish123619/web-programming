/* =====================================================================
   Gaze · notifications.js
   Unread counts, in-app toasts, desktop notifications and marking chats as read.
   ===================================================================== */

Object.assign(app, {
  /* ---------- unread / notifications ---------- */

  onChatMeta(meta) {
    if (this.metaLoaded) {
      Object.keys(meta).forEach(id => {
        const prev = (this.chatMeta[id] && this.chatMeta[id].unread) || 0;
        const m = meta[id];
        if ((m.unread || 0) > prev && m.senderId !== this.me.uid) {
          this.notifyMessage(id, m);
          // a new message brings an archived chat back, unless it's muted
          const s = this.settingsOf(id);
          if (s.archived && !s.muted) this.db.ref(`chatSettings/${this.me.uid}/${id}/archived`).remove().catch(() => {});
        }
      });
    }
    this.chatMeta = meta;
    this.metaLoaded = true;
    const c = this.currentChat;
    if (c && (meta[c.id] || {}).unread > 0 && document.visibilityState === 'visible') this.markRead();
    this.scheduleRender();
  },

  notifyMessage(chatId, m) {
    const viewing = this.currentChat && this.currentChat.id === chatId && document.visibilityState === 'visible';
    if (viewing || this.settingsOf(chatId).muted) return;
    if (!this.groups[chatId] && this.isBlocked(m.senderId)) return;
    this.playPop();
    const sender = (this.allUsers[m.senderId] || {}).name || 'Someone';
    const group = this.groups[chatId];
    const title = group ? `${group.name}` : sender;
    const body = group ? `${sender}: ${m.text}` : m.text;
    if (document.visibilityState === 'visible') this.toast(`${title}: ${m.text}`);
    this.systemNotify(title, body, 'chat-' + chatId);
  },

  systemNotify(title, body, tag) {
    if (document.visibilityState === 'visible') return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try { new Notification(title, { body, tag }); } catch (e) {}
  },

  enableNotifications() {
    if (!('Notification' in window)) return this.toast('This browser does not support notifications.');
    Notification.requestPermission().then(() => this.updateNotifyLabel());
  },

  updateNotifyLabel() {
    const s = $id('notify-state');
    if (!('Notification' in window)) s.textContent = 'Unsupported';
    else s.textContent = { granted: 'On', denied: 'Blocked', default: 'Off' }[Notification.permission];
  },

  markRead() {
    const c = this.currentChat; if (!c || !this.me) return;
    if (((this.chatMeta[c.id] || {}).unread || 0) > 0) this.db.ref(`userChats/${this.me.uid}/${c.id}/unread`).set(0).catch(() => {});
    if (!this.settings.noReceipts) this.db.ref(`chats/${c.id}/seen/${this.me.uid}`).set(TS()).catch(() => {});
  },
});
