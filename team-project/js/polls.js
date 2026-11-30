/* =====================================================================
   Gaze · polls.js
   Polls in group chats: creating polls, voting and live results.
   ===================================================================== */

Object.assign(app, {
  /* ---------- polls (group chats) ---------- */

  openPollCreator() {
    $id('pollQuestion').value = '';
    $id('pollMulti').checked = false;
    this.pollDraft = ['', ''];
    this.renderPollOptions();
    $('#pollModal').modal('show');
    setTimeout(() => $id('pollQuestion').focus(), 300);
  },

  renderPollOptions() {
    const box = $id('pollOptions');
    box.textContent = '';
    this.pollDraft.forEach((v, i) => {
      const row = el('div', 'poll-opt-row');
      const inp = el('input', 'form-control');
      inp.maxLength = 60; inp.placeholder = `Option ${i + 1}`; inp.setAttribute('aria-label', `Poll option ${i + 1}`); inp.value = v;
      inp.oninput = () => { this.pollDraft[i] = inp.value; };
      row.appendChild(inp);
      if (this.pollDraft.length > 2) {
        const x = el('button', 'btn btn-inline btn-ghost');
        x.type = 'button'; x.title = 'Remove option'; x.setAttribute('aria-label', 'Remove option');
        x.innerHTML = '<i class="fas fa-times"></i>';
        x.onclick = () => { this.pollDraft.splice(i, 1); this.renderPollOptions(); };
        row.appendChild(x);
      }
      box.appendChild(row);
    });
    $id('pollAddOpt').classList.toggle('hidden', this.pollDraft.length >= 6);
  },

  addPollOption() {
    if (this.pollDraft.length >= 6) return;
    this.pollDraft.push('');
    this.renderPollOptions();
    const inputs = $id('pollOptions').querySelectorAll('input');
    inputs[inputs.length - 1].focus();
  },

  async createPoll() {
    const c = this.currentChat; if (!c || c.type !== 'group') return;
    const question = $id('pollQuestion').value.trim();
    const opts = this.pollDraft.map(x => x.trim()).filter(Boolean);
    if (!question) return this.toast('Ask a question first.');
    if (opts.length < 2) return this.toast('Add at least two options.');
    if (new Set(opts.map(o => o.toLowerCase())).size !== opts.length) return this.toast('Each option needs to be different.');
    const options = {};
    opts.forEach((o, i) => { options['o' + i] = o; });
    const data = { senderId: this.me.uid, timestamp: TS(), poll: { question, options, multi: $id('pollMulti').checked } };
    try {
      const ref = this.db.ref(`chats/${c.id}/messages`).push();
      await ref.set(data);
      this.updateInbox(c, msgPreview(data), ref.key);
      $('#pollModal').modal('hide');
    } catch (e) { this.toast('Could not create poll: ' + e.message); }
  },

  renderPoll(mid, m) {
    const poll = m.poll || {};
    const box = el('div', 'poll' + (poll.multi ? ' multi' : ''));
    box.appendChild(el('div', 'poll-q', poll.question || 'Poll'));
    const votes = this.pollVotes[mid] || {};
    const counts = {}, voters = {};
    let people = 0;
    Object.keys(votes).forEach(u => {
      const picks = Object.keys(votes[u] || {});
      if (picks.length) people++;
      picks.forEach(o => { counts[o] = (counts[o] || 0) + 1; (voters[o] = voters[o] || []).push(this.firstName(u)); });
    });
    const mine = votes[this.me.uid] || {};
    Object.keys(poll.options || {}).sort().forEach(o => {
      const b = el('button', 'poll-opt' + (mine[o] ? ' mine' : ''));
      b.type = 'button';
      const fill = el('span', 'fill');
      fill.style.width = (people ? Math.round((counts[o] || 0) / people * 100) : 0) + '%';
      b.appendChild(fill);
      const mark = el('span', 'mark');
      if (mine[o]) mark.innerHTML = '<i class="fas fa-check"></i>';
      b.appendChild(mark);
      b.appendChild(el('span', 'txt', poll.options[o]));
      b.appendChild(el('span', 'cnt', counts[o] ? String(counts[o]) : ''));
      if (voters[o]) b.title = 'Voted: ' + voters[o].join(', ');
      b.onclick = e => { e.stopPropagation(); this.votePoll(mid, o, !!poll.multi); };
      box.appendChild(b);
    });
    box.appendChild(el('div', 'poll-meta', `${people} ${people === 1 ? 'person' : 'people'} voted` + (poll.multi ? ' · Multiple answers allowed' : '')));
    return box;
  },

  votePoll(mid, opt, multi) {
    const c = this.currentChat; if (!c) return;
    const ref = this.db.ref(`chats/${c.id}/pollVotes/${mid}/${this.me.uid}`);
    const mine = (this.pollVotes[mid] || {})[this.me.uid] || {};
    let p;
    if (multi) p = mine[opt] ? ref.child(opt).remove() : ref.child(opt).set(true);
    else p = mine[opt] ? ref.remove() : ref.set({ [opt]: true }); // tapping your choice again removes it
    p.catch(e => this.toast('Could not vote: ' + e.message));
  },

  refreshPolls() {
    Object.keys(this.msgData).forEach(mid => {
      const m = this.msgData[mid];
      if (!m.poll || m.deleted) return;
      const old = this.msgEls[mid] && this.msgEls[mid].querySelector('.poll');
      if (old) old.replaceWith(this.renderPoll(mid, m));
    });
  },
});
