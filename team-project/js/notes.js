/* =====================================================================
   Gaze · notes.js
   Public notes that disappear after 24 hours.
   ===================================================================== */

Object.assign(app, {
  /* ---------- notes ---------- */

  async openNotes() {
    $id('noteInput').value = '';
    $('#notesModal').modal('show');
    await this.loadNotes();
  },

  async loadNotes() {
    const list = $id('notesList');
    list.textContent = '';
    try {
      const now = this.now();
      const snap = await this.db.ref('public_notes').orderByChild('expiresAt').startAt(now).once('value');
      const notes = [];
      snap.forEach(s => { notes.push({ id: s.key, ...s.val() }); });
      notes.sort((a, b) => b.timestamp - a.timestamp);
      if (!notes.length) list.appendChild(el('div', 'empty', 'No active notes.'));
      notes.forEach(n => {
        const row = el('div', 'note-row');
        const u = this.allUsers[n.userId] || { name: 'Unknown' };
        row.appendChild(makeAvatar(u.name, u.profileImageUrl, 'small'));
        const body = el('div', 'note-body');
        body.appendChild(el('strong', null, u.name));
        body.appendChild(el('div', null, n.text));
        body.appendChild(el('small', null, fmtListTime(n.timestamp)));
        row.appendChild(body);
        if (n.userId === this.me.uid) {
          const del = el('button', 'btn btn-inline btn-danger');
          del.innerHTML = '<i class="fas fa-trash"></i>';
          del.onclick = async () => { await this.db.ref(`public_notes/${n.id}`).remove(); this.loadNotes(); };
          row.appendChild(del);
        }
        list.appendChild(row);
      });
      // clean up every expired note, not just mine. Your database rules must allow
      // deleting a note once expiresAt < now (see the notes I gave with this file);
      // where they don't, the delete is refused quietly and the note is still hidden.
      const old = await this.db.ref('public_notes').orderByChild('expiresAt').endAt(now).once('value');
      old.forEach(s => { s.ref.remove().catch(() => {}); });
    } catch (e) { list.appendChild(el('div', 'empty', 'Could not load notes: ' + e.message)); }
  },

  async postNote() {
    const text = $id('noteInput').value.trim();
    if (!text) return;
    const now = this.now();
    try {
      await this.db.ref('public_notes').push({ text, userId: this.me.uid, timestamp: now, expiresAt: now + 24 * 3600 * 1000 });
      $id('noteInput').value = '';
      await this.loadNotes();
    } catch (e) { this.toast('Could not post: ' + e.message); }
  },
});
