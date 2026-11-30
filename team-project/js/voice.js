/* =====================================================================
   Gaze · voice.js
   Voice messages: recording with MediaRecorder and sending a small audio clip.
   ===================================================================== */

const voice = {
  rec: null, stream: null, chunks: [], t0: 0, duration: 0, timer: null,
  sendOnStop: false, stopping: false, MAX_SECONDS: 60,

  supported() {
    return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  },
  pickType() {
    const types = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
    if (!MediaRecorder.isTypeSupported) return '';
    return types.find(t => MediaRecorder.isTypeSupported(t)) || '';
  },

  async start() {
    if (!app.currentChat || this.rec) return;
    if (callManager.active) return app.toast("You can't record during a call.");
    if (!this.supported()) return app.toast('Voice messages need HTTPS and an up-to-date browser.');
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { return app.toast('Allow microphone access to record voice messages.'); }

    const type = this.pickType();
    const opts = { audioBitsPerSecond: 24000 }; // keeps a 1-minute clip around 200 KB
    if (type) opts.mimeType = type;
    try { this.rec = new MediaRecorder(this.stream, opts); }
    catch (e) { this.rec = new MediaRecorder(this.stream); }

    this.chunks = [];
    this.sendOnStop = false;
    this.stopping = false;
    this.rec.ondataavailable = e => { if (e.data && e.data.size) this.chunks.push(e.data); };
    this.rec.onstop = () => this.finish();
    this.rec.start();
    this.t0 = Date.now();

    $id('chat-input').classList.add('hidden');
    $id('recording-bar').classList.remove('hidden');
    $id('rec-time').textContent = '0:00';
    this.timer = setInterval(() => {
      const s = (Date.now() - this.t0) / 1000;
      $id('rec-time').textContent = fmtDur(s);
      if (s >= this.MAX_SECONDS) this.stop(true);
    }, 250);
  },

  /* send=true sends the clip, send=false throws it away */
  stop(send) {
    if (!this.rec || this.stopping) return;
    this.stopping = true;
    this.sendOnStop = send;
    this.duration = (Date.now() - this.t0) / 1000;
    clearInterval(this.timer);
    if (this.rec.state !== 'inactive') this.rec.stop(); // finish() runs from onstop
    else this.finish();
  },

  async finish() {
    const rec = this.rec, send = this.sendOnStop, dur = this.duration, chunks = this.chunks;
    this.rec = null; this.chunks = []; this.stopping = false;
    clearInterval(this.timer);
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    this.stream = null;
    $id('recording-bar').classList.add('hidden');
    $id('chat-input').classList.remove('hidden');
    if (!send || !rec || !app.currentChat) return;
    if (dur < 1) return app.toast('That recording was too short.');

    const blob = new Blob(chunks, { type: (rec.mimeType || 'audio/webm').split(';')[0] });
    try {
      const data = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(new Error('Could not read the recording.'));
        r.readAsDataURL(blob);
      });
      if (!isAudio(data)) throw new Error('Could not read the recording.');
      if (data.length > 600000) throw new Error('That voice message is too long to send.');
      await app.sendMessage({ audio: data, duration: Math.round(dur) });
    } catch (e) { app.toast(e.message); }
  }
};
