/* =====================================================================
   Gaze · calls.js
   Voice and video calls: WebRTC peer connection, signalling through Firebase, ringing, TURN servers and the call screen.
   calls/{callId}           : caller, callee, status, offer, answer, callerCandidates/*, calleeCandidates/*
   incomingCalls/{calleeUid}: pointer that makes the callee's phone ring
   ===================================================================== */

/* Fetches TURN servers from Metered (cached for an hour). If it fails, calls still try with STUN. */
let iceCache = null;
async function loadIceServers() {
  if (!TURN_CREDENTIALS_URL) return ICE_SERVERS;
  if (iceCache && Date.now() - iceCache.at < 3600000) return iceCache.list;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(TURN_CREDENTIALS_URL, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('TURN request failed: ' + res.status);
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) throw new Error('No TURN servers returned');
    iceCache = { at: Date.now(), list: ICE_SERVERS.concat(list) };
    return iceCache.list;
  } catch (e) {
    console.warn('Could not load TURN servers, using STUN only.', e.message);
    return ICE_SERVERS;
  }
}

const callManager = {
  active: null,      // the call in progress (caller or callee)
  incoming: null,    // a ringing call waiting for accept/decline
  facing: 'user',
  ringTimer: null, audioCtx: null, timerInt: null,

  bindUI() {
    $id('incoming-accept').onclick = () => this.accept();
    $id('incoming-decline').onclick = () => this.decline();
    $id('call-end').onclick = () => this.hangup();
    $id('call-mic').onclick = () => this.toggleTrack('audio', 'call-mic', 'fa-microphone', 'fa-microphone-slash');
    $id('call-cam').onclick = () => this.toggleTrack('video', 'call-cam', 'fa-video', 'fa-video-slash');
    $id('call-flip').onclick = () => this.flipCamera();
    $id('localVideo').muted = true;
  },

  /* ---------- media ---------- */
    async getMedia(kind) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Calls need HTTPS. Open the app from its https:// link.');
    }
    if (kind === 'audio') {
      try { return await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { throw new Error('Allow microphone access to make voice calls.'); }
    }
    try {
      return await navigator.mediaDevices.getUserMedia({ video: { facingMode: this.facing }, audio: true });
    } catch (e) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        app.toast('Camera unavailable, joining with audio only');
        return s;
      } catch (e2) {
        throw new Error('Allow microphone and camera access to make calls.');
      }
    }
  },
  stopStream(s) { if (s) s.getTracks().forEach(t => t.stop()); },

  /* ---------- UI ---------- */
    showCallScreen(name, status) {
    $id('call-peer-name').textContent = name;
    this.setStatus(status);
    const call = this.active;
    const hasVideo = call && call.local.getVideoTracks().length > 0;
    // voice calls: gradient background + the other person's photo instead of video
    const voiceOnly = !!call && call.kind === 'audio';
    $id('call-screen').classList.toggle('audio', voiceOnly);
    const av = $id('call-audio-avatar');
    av.classList.toggle('hidden', !voiceOnly);
    if (voiceOnly) setAvatar(av, name, (app.allUsers[call.peerUid] || {}).profileImageUrl);
    $id('localVideo').srcObject = call ? call.local : null;
    $id('localVideo').classList.toggle('hidden', !hasVideo);
    $id('localVideo').classList.remove('rear');
    $id('call-cam').classList.toggle('hidden', !hasVideo);
    $id('call-flip').classList.add('hidden');
    $id('call-mic').className = 'call-btn';
    $id('call-mic').innerHTML = '<i class="fas fa-microphone"></i>';
    $id('call-cam').className = 'call-btn' + (hasVideo ? '' : ' hidden');
    $id('call-cam').innerHTML = '<i class="fas fa-video"></i>';
    $id('call-screen').classList.remove('hidden');
    if (hasVideo && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then(d => {
        if (d.filter(x => x.kind === 'videoinput').length > 1) $id('call-flip').classList.remove('hidden');
      }).catch(() => {});
    }
  },
  setStatus(t) { $id('call-status').textContent = t; },
  hideCallScreen() {
    $id('call-screen').classList.add('hidden');
    $id('localVideo').srcObject = null;
    $id('remoteVideo').srcObject = null;
  },
  startTimer() {
    clearInterval(this.timerInt);
    const t0 = Date.now();
    this.timerInt = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      this.setStatus(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
    }, 1000);
  },

  toggleTrack(kind, btnId, onIcon, offIcon) {
    const call = this.active; if (!call) return;
    const tracks = kind === 'audio' ? call.local.getAudioTracks() : call.local.getVideoTracks();
    if (!tracks.length) return;
    const enable = !tracks[0].enabled;
    tracks.forEach(t => { t.enabled = enable; });
    const b = $id(btnId);
    b.classList.toggle('off', !enable);
    b.innerHTML = `<i class="fas ${enable ? onIcon : offIcon}"></i>`;
  },

  async flipCamera() {
    const call = this.active; if (!call) return;
    const sender = call.pc.getSenders().find(s => s.track && s.track.kind === 'video');
    if (!sender) return;
    const next = this.facing === 'user' ? 'environment' : 'user';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: next } });
      const track = s.getVideoTracks()[0];
      await sender.replaceTrack(track);
      call.local.getVideoTracks().forEach(t => { t.stop(); call.local.removeTrack(t); });
      call.local.addTrack(track);
      this.facing = next;
      $id('localVideo').srcObject = call.local;
      $id('localVideo').classList.toggle('rear', next === 'environment');
    } catch (e) { app.toast('Could not switch camera'); }
  },

  /* ---------- ringing ---------- */
  startRing() {
    this.stopRing();
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      const beep = () => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 480; g.gain.value = 0.08;
        o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.5);
        if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
      };
      beep();
      this.ringTimer = setInterval(beep, 2000);
    } catch (e) {}
  },
  stopRing() { clearInterval(this.ringTimer); this.ringTimer = null; if (navigator.vibrate) navigator.vibrate(0); },

  /* ---------- peer connection ---------- */
  createPeer(call, myCandidatePath) {
    const pc = call.pc = new RTCPeerConnection({ iceServers: call.iceServers || ICE_SERVERS });
    call.remote = new MediaStream();
    $id('remoteVideo').srcObject = call.remote;
    call.local.getTracks().forEach(t => pc.addTrack(t, call.local));

    pc.ontrack = e => {
      call.remote.addTrack(e.track);
      $id('remoteVideo').play().catch(() => {});
    };
    pc.onicecandidate = e => {
      if (e.candidate) this.sendCandidate(call, myCandidatePath, e.candidate.toJSON());
    };
    pc.oniceconnectionstatechange = () => {
      if (this.active !== call) return;
      const s = pc.iceConnectionState;
      if (s === 'connected' || s === 'completed') {
        clearTimeout(call.dropTimer);
      if (!call.connected) { call.connected = true; call.connectedAt = Date.now(); clearTimeout(call.ringTimeout); this.startTimer(); }  
      } else if (s === 'disconnected') {
        this.setStatus('Reconnecting…');
        clearTimeout(call.dropTimer);
        call.dropTimer = setTimeout(() => this.finish(call, 'Connection lost', true), 10000);
      } else if (s === 'failed') {
        this.finish(call, TURN_CREDENTIALS_URL ? 'Connection failed. Check your internet and try again.' : 'Connection failed. Add a TURN server (TURN_CREDENTIALS_URL) if this keeps happening.', true);
      }
    };
    return pc;
  },

  sendCandidate(call, path, cand) {
    if (!call.ready) { call.candBuffer.push([path, cand]); return; }
    call.ref.child(path).push(cand).catch(() => {});
  },
  flushCandidates(call) {
    call.ready = true;
    call.candBuffer.forEach(([p, c]) => call.ref.child(p).push(c).catch(() => {}));
    call.candBuffer = [];
  },
  addRemoteCandidate(call, cand) {
    if (call.pc.remoteDescription) call.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
    else call.pending.push(cand);
  },
  flushPending(call) {
    call.pending.forEach(c => call.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {}));
    call.pending = [];
  },

  /* ---------- caller ---------- */
  async startCall(peerUid, kind = 'video') {
    if (this.active || this.incoming) return app.toast('You are already in a call.');
    const peer = app.allUsers[peerUid]; if (!peer) return;
    if (app.isBlocked(peerUid)) return app.toast('Unblock them to call.');
    const p = app.presence[peerUid];
    if (!p || !p.online) app.toast(`${peer.name} looks offline. The call only rings if they open the app.`);

    let local;
    try { local = await this.getMedia(kind); } catch (e) { return app.toast(e.message); }

    const me = app.me.uid;
    const callRef = app.db.ref('calls').push();
    const call = this.active = {
      id: callRef.key, role: 'caller', kind, peerUid, ref: callRef, local,
      pending: [], candBuffer: [], ready: false, connected: false, answerSet: false, listeners: []
    };
    this.showCallScreen(peer.name, 'Calling…');
    call.iceServers = await loadIceServers();
    if (this.active !== call) return; // hung up while loading
    this.createPeer(call, 'callerCandidates');

    try {
      const offer = await call.pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: kind !== 'audio' });
      await call.pc.setLocalDescription(offer);
      await callRef.set({
        caller: me, callee: peerUid, callerName: app.myName(), status: 'ringing', kind,
        offer: { type: offer.type, sdp: offer.sdp }, createdAt: TS()
      });
      this.flushCandidates(call);
      callRef.onDisconnect().remove();
      const incRef = call.incRef = app.db.ref(`incomingCalls/${peerUid}`);
      await incRef.set({ callId: call.id, from: me, fromName: app.myName(), timestamp: TS(), kind });
      incRef.onDisconnect().remove();
      call.rang = true;
    } catch (e) {
      console.error(e);
      return this.finish(call, 'Could not start the call: ' + e.message, false);
    }

    const onVal = snap => this.onCallValue(call, snap);
    callRef.on('value', onVal);
    call.listeners.push([callRef, 'value', onVal]);
    const candRef = callRef.child('calleeCandidates');
    const onCand = s => this.addRemoteCandidate(call, s.val());
    candRef.on('child_added', onCand);
    call.listeners.push([candRef, 'child_added', onCand]);

    call.ringTimeout = setTimeout(() => {
      if (this.active === call && !call.connected) this.finish(call, 'No answer', true);
    }, 45000);
  },

  async onCallValue(call, snap) {
    if (this.active !== call) return;
    const v = snap.val();
    if (!v) return this.finish(call, 'Call ended', false);
    if (call.role === 'caller') {
      if (v.answer && !call.answerSet) {
        call.answerSet = true;
        try {
          await call.pc.setRemoteDescription(new RTCSessionDescription(v.answer));
          this.flushPending(call);
        } catch (e) { return this.finish(call, 'Could not connect', true); }
      }
      if (v.status === 'accepted') {
        this.setStatus(call.connected ? $id('call-status').textContent : 'Connecting…');
        if (call.incRef) { call.incRef.remove().catch(() => {}); call.incRef.onDisconnect().cancel(); }
      }
    }
    if (v.status === 'declined') return this.finish(call, call.role === 'caller' ? `${(app.allUsers[call.peerUid] || {}).name || 'They'} declined` : 'Call ended', false);
    if (v.status === 'ended') return this.finish(call, 'Call ended', false);
  },

  /* ---------- callee ---------- */
  onIncoming(snap) {
    const v = snap.val();
    if (!v) {
      if (this.incoming && !this.incoming.accepted) this.dismissIncoming('Missed call');
      return;
    }
    if (this.incoming && this.incoming.callId === v.callId) return;
    if (app.isBlocked(v.from)) { // blocked people can't ring you
      app.db.ref(`calls/${v.callId}/status`).set('declined').catch(() => {});
      snap.ref.remove().catch(() => {});
      return;
    }
    if (app.now() - (v.timestamp || 0) > 90000) { snap.ref.remove().catch(() => {}); return; }
    if (this.active || this.incoming) {
      app.db.ref(`calls/${v.callId}/status`).set('declined').catch(() => {});
      snap.ref.remove().catch(() => {});
      return;
    }
    this.incoming = { ...v, accepted: false };
    const u = app.allUsers[v.from] || { name: v.fromName || 'Someone' };
    $id('incoming-name').textContent = u.name;
    $id('incoming-label').textContent = v.kind === 'audio' ? 'Incoming voice call…' : 'Incoming video call…';
    setAvatar($id('incoming-avatar'), u.name, u.profileImageUrl);
    $id('incoming-call').classList.remove('hidden');
    this.startRing();
    app.systemNotify(v.kind === 'audio' ? 'Incoming voice call' : 'Incoming video call', `${u.name} is calling you`, 'call');

    // watch for the caller cancelling
    const ref = app.db.ref(`calls/${v.callId}`);
    const cb = s => { if (!s.exists() && this.incoming && this.incoming.callId === v.callId && !this.incoming.accepted) this.dismissIncoming('Missed call'); };
    ref.on('value', cb, () => {});
    this.incoming.unwatch = () => ref.off('value', cb);
  },

  dismissIncoming(msg) {
    this.stopRing();
    if (this.incoming && this.incoming.unwatch) this.incoming.unwatch();
    this.incoming = null;
    $id('incoming-call').classList.add('hidden');
    if (msg) app.toast(msg);
  },

  decline() {
    const inc = this.incoming; if (!inc) return;
    app.db.ref(`calls/${inc.callId}/status`).set('declined').catch(() => {});
    app.db.ref(`incomingCalls/${app.me.uid}`).remove().catch(() => {});
    this.dismissIncoming();
  },

  async accept() {
    const inc = this.incoming; if (!inc) return;
    inc.accepted = true;
    this.stopRing();
    if (inc.unwatch) inc.unwatch();
    $id('incoming-call').classList.add('hidden');

    let local;
    try { local = await this.getMedia(inc.kind || 'video'); }
    catch (e) { app.toast(e.message); this.incoming = null; app.db.ref(`calls/${inc.callId}/status`).set('declined').catch(() => {}); app.db.ref(`incomingCalls/${app.me.uid}`).remove().catch(() => {}); return; }

    const callRef = app.db.ref(`calls/${inc.callId}`);
    let v;
    try { v = (await callRef.once('value')).val(); } catch (e) { v = null; }
    if (!v || !v.offer || v.status !== 'ringing') {
      this.stopStream(local);
      this.incoming = null;
      app.db.ref(`incomingCalls/${app.me.uid}`).remove().catch(() => {});
      return app.toast('That call is no longer available.');
    }

    const call = this.active = {
    id: inc.callId, role: 'callee', kind: inc.kind || 'video', peerUid: inc.from, ref: callRef, local,  
      pending: [], candBuffer: [], ready: true, connected: false, answerSet: true, listeners: []
    };
    this.incoming = null;
    const name = (app.allUsers[inc.from] || {}).name || inc.fromName || 'Call';
    this.showCallScreen(name, 'Connecting…');
    call.iceServers = await loadIceServers();
    if (this.active !== call) return;
    this.createPeer(call, 'calleeCandidates');

    try {
      await call.pc.setRemoteDescription(new RTCSessionDescription(v.offer));
      const answer = await call.pc.createAnswer();
      await call.pc.setLocalDescription(answer);
      await callRef.update({ answer: { type: answer.type, sdp: answer.sdp }, status: 'accepted' });
      callRef.child('status').onDisconnect().set('ended');
      app.db.ref(`incomingCalls/${app.me.uid}`).remove().catch(() => {});
    } catch (e) {
      console.error(e);
      return this.finish(call, 'Could not connect: ' + e.message, true);
    }

    const onVal = s => this.onCallValue(call, s);
    callRef.on('value', onVal);
    call.listeners.push([callRef, 'value', onVal]);
    const candRef = callRef.child('callerCandidates');
    const onCand = s => this.addRemoteCandidate(call, s.val());
    candRef.on('child_added', onCand);
    call.listeners.push([candRef, 'child_added', onCand]);
    this.flushPending(call);
  },

  /* ---------- ending ---------- */
  hangup() {
    if (this.active) this.finish(this.active, 'Call ended', true);
  },

  finish(call, message, notifyRemote) {
    if (this.active !== call) return;
    this.active = null;
    clearTimeout(call.ringTimeout);
    clearTimeout(call.dropTimer);
    clearInterval(this.timerInt);
    call.listeners.forEach(([ref, evt, cb]) => ref.off(evt, cb));

    try {
      if (call.role === 'caller') {
        call.ref.onDisconnect().cancel();
        call.ref.remove().catch(() => {});
        if (call.incRef) { call.incRef.onDisconnect().cancel(); call.incRef.remove().catch(() => {}); }
      } else {
        call.ref.child('status').onDisconnect().cancel();
        if (notifyRemote) call.ref.child('status').set('ended').catch(() => {});
      }
    } catch (e) {}

    try { call.pc.close(); } catch (e) {}
    this.stopStream(call.local);
    this.hideCallScreen();
        // leave a call log in the chat: "📞 Voice call · 2:31" or "📞 Missed voice call"
    if (call.role === 'caller' && call.rang && app.me) {
      const label = call.kind === 'audio' ? 'voice call' : 'video call';
      const text = call.connectedAt
        ? `📞 ${label.charAt(0).toUpperCase() + label.slice(1)} · ${fmtDur((Date.now() - call.connectedAt) / 1000)}`
        : `📞 Missed ${label}`;
      app.systemMessage({ id: app.directId(call.peerUid), type: 'direct', uid: call.peerUid }, text).catch(() => {});
    }
    if (message) app.toast(message);
  },

  /* called on logout / session change */
  reset() {
    if (this.active) this.finish(this.active, null, true);
    if (this.incoming) this.dismissIncoming();
  }
};
