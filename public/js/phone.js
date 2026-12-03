/* =========================================================
   The VOIP engine
   ---------------------------------------------------------
   Board      this phone's line to the Switchboard (a WebSocket that
              reconnects on its own, pings every 20 s, and queues
              messages while it is reconnecting).
   RtcCall    one WebRTC audio call between the trainer's console and
              the trainee's phone. The trainer's side makes the offer;
              ICE candidates trickle both ways through the Switchboard.
              If the network drops, the trainer's side restarts ICE.
   Recorder   mixes both voices on the trainer's console into one
              WebM/Opus file (the trainee hears "recorded" on screen).
   Mic        opens the microphone with echo cancellation.
   ========================================================= */
(function () {
  'use strict';

  class Board {
    constructor() { this.ws = null; this.handlers = {}; this.queue = []; this.stopped = true; this.backoff = 1000; this.up = false; this.cid = null; this.fails = 0; }
    on(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); return this; }
    emit(t, m) { (this.handlers[t] || []).forEach((fn) => { try { fn(m); } catch (e) { console.error(e); } }); (this.handlers['*'] || []).forEach((fn) => { try { fn(m); } catch (e) {} }); }
    connect() {
      this.stopped = false;
      if (this.ws && this.ws.readyState <= 1) return;
      // The sign-in token travels as a subprotocol, not in the URL.
      const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
      let ws;
      try { ws = new WebSocket(url, ['mcv', API.token || '']); } catch (e) { return this.retry(); }
      this.ws = ws;
      ws.onopen = () => { this.backoff = 1000; clearInterval(this.ping); this.ping = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, 20000); };
      ws.onmessage = (ev) => {
        if (ev.data === 'pong') return;
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.t === 'hello') {
          this.up = true; this.cid = m.cid; this.fails = 0;
          this.emit('up', m);
          const q = this.queue; this.queue = [];
          q.forEach((x) => this.send(x));
        }
        this.emit(m.t, m);
      };
      ws.onclose = (ev) => {
        clearInterval(this.ping);
        const was = this.up; this.up = false;
        if (this.ws === ws) this.ws = null;
        if (was) this.emit('down', { code: ev.code });
        if (ev.code === 1008 || ev.code === 4001) return;
        this.retry();
      };
      ws.onerror = () => {};
    }
    retry() {
      if (this.stopped) return;
      // Several failures in a row: maybe the sign-in expired (a refused WebSocket can't say why).
      if (++this.fails >= 3) { this.fails = 0; this.emit('trouble', {}); }
      clearTimeout(this.rt);
      this.rt = setTimeout(() => this.connect(), this.backoff);
      this.backoff = Math.min(this.backoff * 1.7, 10000);
    }
    send(obj) {
      if (this.ws && this.ws.readyState === 1 && this.up) { this.ws.send(JSON.stringify(obj)); return true; }
      if (this.queue.length < 300) this.queue.push(obj);
      return false;
    }
    close() { this.stopped = true; clearTimeout(this.rt); clearInterval(this.ping); if (this.ws) try { this.ws.close(1000); } catch (e) {} this.ws = null; this.up = false; }
  }

  /* 🎤 The microphone. Which one: the trainee's choice in 🎧 Audio check; otherwise the computer's default, unless that is a
     laptop's built-in microphone while a headset's microphone is plugged in (Windows often leaves the default on the
     laptop): then the headset's. A headset unplugged, swapped or reconnected mid-call doesn't leave the call silent: the
     new microphone takes over (swap), and every call, mix, recording and AI caller using the old one moves to it (onChange). */
  const MIC_KEY = 'mcv_mic';
  const HEADSET_IN = /headset|headphone|earphone|earbud|airpods|buds|hands-?free|bluetooth|usb|jabra|plantronics|poly\b|logitech|sennheiser|epos|hyperx|razer|corsair|steelseries|yealink|koss|anker|soundcore/i;
  const BUILTIN_IN = /built-?in|internal|integrated|microphone array|realtek|intel|smart sound|webcam|camera|macbook|imac/i;
  const BLUETOOTH = /hands-?free|bluetooth|airpods|buds|\bbt\b/i;
  const Mic = {
    stream: null, chosen: '', listeners: new Set(),
    load() { try { this.chosen = localStorage.getItem(MIC_KEY) || ''; } catch (e) {} return this; },
    async inputs() {
      try { return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput'); } catch (e) { return []; }
    },
    // The device to ask for ('' = the computer's default).
    async pick() {
      const list = await this.inputs();
      if (this.chosen && list.some((d) => d.deviceId === this.chosen)) return this.chosen;
      const def = list.find((d) => d.deviceId === 'default') || null;
      if (!def || !def.label) return '';   // no names until the microphone is allowed: the default, and pick again once it is
      const defName = def.label.replace(/^(Default|Communications) - /, '');
      if (HEADSET_IN.test(defName) || !BUILTIN_IN.test(defName)) return '';
      const real = list.filter((d) => !['default', 'communications', ''].includes(d.deviceId));
      const headset = real.find((d) => HEADSET_IN.test(d.label) && !BUILTIN_IN.test(d.label));
      return headset ? headset.deviceId : '';
    },
    async get(id) {
      const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
      if (id) audio.deviceId = { exact: id };
      try { return await navigator.mediaDevices.getUserMedia({ audio }); }
      catch (e) {
        if (id && e && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError' || e.name === 'NotReadableError')) { delete audio.deviceId; return navigator.mediaDevices.getUserMedia({ audio }); }
        throw e;
      }
    },
    async open() {
      if (this.stream && this.stream.getAudioTracks().some((t) => t.readyState === 'live')) return this.stream;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('This browser can\'t use a microphone here. Use Chrome or Edge on a computer, over https.'), { code: 'NO_MIC' });
      let id = '';
      try {
        id = await this.pick();
        this.stream = await this.get(id);
        // The first time, the microphone's names were hidden until now: if a headset's microphone should have been used, use it.
        if (!id) { const better = await this.pick(); if (better && better !== this.settings().deviceId) { const s = await this.get(better).catch(() => null); if (s) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = s; } } }
      } catch (e) {
        const blocked = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        throw Object.assign(new Error(blocked ? 'The microphone is blocked. Click the 🔒 in the address bar, allow the microphone, then try again.' : 'No microphone was found. Plug in a headset, then try again.'), { code: 'NO_MIC' });
      }
      this.watch();
      Speaker.apply().catch(() => {});   // the headset's own earpiece (a Bluetooth headset's hands-free output) once its microphone is open
      return this.stream;
    },
    close() { if (this.stream) this.stream.getTracks().forEach((t) => { try { t.onended = null; t.stop(); } catch (e) {} }); this.stream = null; },
    track() { return this.stream ? this.stream.getAudioTracks()[0] : null; },
    settings() { const t = this.track(); try { return (t && t.getSettings && t.getSettings()) || {}; } catch (e) { return {}; } },
    label() { const t = this.track(); return t ? t.label || '' : ''; },
    isBluetooth() { return BLUETOOTH.test(this.label()); },
    isHeadset() { return HEADSET_IN.test(this.label()) && !BUILTIN_IN.test(this.label()); },
    watch() { const t = this.track(); if (t) t.onended = () => { if (this.track() === t) this.swap(true).catch(() => {}); }; },
    // Move to the microphone that should be in use now. force: even if it's the same device (the old one stopped working).
    async swap(force) {
      if (!this.stream || this.swapping) return;
      this.swapping = true;
      try {
        const old = this.track(), oldStream = this.stream;
        const id = await this.pick();
        const now = this.settings().deviceId;
        if (!force && old && old.readyState === 'live' && (id ? id === now : true)) return;
        let next;
        try { next = await this.get(id); } catch (e) { console.warn('microphone', e && e.message); return; }
        const t = next.getAudioTracks()[0];
        if (old && t) t.enabled = old.enabled;   // a muted call stays muted
        this.stream = next;
        this.watch();
        this.listeners.forEach((f) => { try { f(next, old, oldStream); } catch (e) { console.warn('microphone listener', e); } });
        if (oldStream) oldStream.getTracks().forEach((x) => { try { x.onended = null; x.stop(); } catch (e) {} });
        await Speaker.apply();
      } finally { this.swapping = false; }
    },
    // 🎧 Audio check: the trainee's choice ('' = automatic). A call in progress moves to it.
    async choose(id) {
      this.chosen = id || '';
      try { if (this.chosen) localStorage.setItem(MIC_KEY, this.chosen); else localStorage.removeItem(MIC_KEY); } catch (e) {}
      if (this.stream) await this.swap(true);
    },
    onChange(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  }.load();

  let iceCache = null;
  async function ice(fresh) {
    if (!fresh && iceCache && iceCache.at > Date.now() - 3600000) return iceCache.servers;
    try { const r = await API.post('/api/ice', fresh ? { fresh: true } : undefined); iceCache = { at: Date.now(), servers: r.iceServers, turn: r.turn }; return r.iceServers; }
    catch (e) { return [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }]; }
  }

  /* A clear voice: Opus in full band at a speech-friendly 64 kbps with loss recovery, and no DTX (discontinuous
     transmission, which clips the starts of words and makes the far end sound muffled and far away). */
  function clear(desc) {
    const sdp = String(desc.sdp || '');
    const pt = (/a=rtpmap:(\d+) opus\/48000/i.exec(sdp) || [])[1];
    if (!pt) return desc;
    const want = { maxaveragebitrate: '64000', useinbandfec: '1', usedtx: '0', maxplaybackrate: '48000', 'sprop-maxcapturerate': '48000', stereo: '0' };
    const re = new RegExp('a=fmtp:' + pt + ' ([^\\r\\n]*)');
    let out;
    if (re.test(sdp)) out = sdp.replace(re, (all, params) => {
      const p = {}; params.split(';').map((x) => x.trim()).filter(Boolean).forEach((x) => { const [k, v] = x.split('='); p[k] = v; });
      Object.assign(p, want);
      return 'a=fmtp:' + pt + ' ' + Object.entries(p).map(([k, v]) => (v === undefined ? k : k + '=' + v)).join(';');
    });
    else out = sdp.replace(new RegExp('(a=rtpmap:' + pt + ' opus\\/48000[^\\r\\n]*\\r?\\n)'), '$1a=fmtp:' + pt + ' ' + Object.entries(want).map(([k, v]) => k + '=' + v).join(';') + '\r\n');
    return { type: desc.type, sdp: out };
  }

  class RtcCall {
    /* opts: { board, callId, offerer, iceServers, stream, onRemote(stream), onState(state), onQuality(q) } */
    constructor(o) {
      // gen: which connection this is. A phone that reloads mid-call starts a new one (a new gen),
      // and the other side drops its old connection when it sees the new gen's offer.
      this.o = o; this.callId = o.callId; this.gen = o.gen || 0; this.pending = []; this.closed = false; this.restarts = 0;
      // hold: built while the phone is still ringing. Its offer and candidates wait here until release() (the call was answered).
      this.outbox = o.hold ? [] : null;
      const pc = this.pc = new RTCPeerConnection({ iceServers: o.iceServers, iceCandidatePoolSize: 2 });
      const track = o.stream.getAudioTracks()[0];
      this.sender = pc.addTrack(track, o.stream);
      // A new microphone mid-call (a headset plugged in, swapped or reconnected): the call sends it, if it was sending the old one.
      this.offMic = Mic.onChange((next, prev) => { if (!this.closed && this.sender.track === prev) this.setOutgoing(next.getAudioTracks()[0]); });
      pc.ontrack = (e) => { const s = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]); this.remote = s; o.onRemote && o.onRemote(s); };
      pc.onicecandidate = (e) => { if (e.candidate) this.signal({ candidate: e.candidate.toJSON() }); };
      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        o.onState && o.onState(st);
        if (st === 'failed') this.recover();
        if (st === 'disconnected') { clearTimeout(this.dt); this.dt = setTimeout(() => { if (pc.connectionState === 'disconnected') this.recover(); }, 4000); }
        if (st === 'connected') { this.restarts = 0; this.startStats(); }
      };
    }
    signal(data) {
      const m = { t: 'signal', callId: this.callId, data: Object.assign({ gen: this.gen }, data) };
      if (this.outbox) this.outbox.push(m); else this.o.board.send(m);
    }
    get held() { return !!this.outbox; }
    release() { const q = this.outbox || []; this.outbox = null; q.forEach((m) => this.o.board.send(m)); }
    async start() {
      if (!this.o.offerer) return;
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(clear(offer));
      this.signal({ sdp: this.pc.localDescription.toJSON() });
    }
    async handle(data) {
      if (this.closed || !data) return;
      const pc = this.pc;
      try {
        if (data.restart) { if (this.o.offerer) this.recover(true); return; }
        if (data.sdp) {
          if (data.sdp.type === 'offer' && pc.signalingState !== 'stable') await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          await pc.setRemoteDescription(data.sdp);
          const p = this.pending; this.pending = [];
          for (const c of p) await pc.addIceCandidate(c).catch(() => {});
          if (data.sdp.type === 'offer') {
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(clear(ans));
            this.signal({ sdp: pc.localDescription.toJSON() });
          }
        } else if (data.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) await pc.addIceCandidate(data.candidate).catch(() => {});
          else this.pending.push(data.candidate);
        }
      } catch (e) { console.warn('signal', e); }
    }
    // The connection dropped: the offerer restarts ICE; the answerer asks it to.
    async recover(force) {
      if (this.closed) return;
      if (!this.o.offerer) { this.signal({ restart: true }); return; }
      if (!force && this.restarts > 6) return;
      this.restarts++;
      try {
        const offer = await this.pc.createOffer({ iceRestart: true });
        await this.pc.setLocalDescription(clear(offer));
        this.signal({ sdp: this.pc.localDescription.toJSON() });
      } catch (e) { console.warn('ice restart', e); }
    }
    setOutgoing(track) { return this.sender.replaceTrack(track).catch(() => {}); }
    startStats() {
      if (this.statsTimer) return;
      let lastLost = 0, lastRecv = 0;
      this.statsTimer = setInterval(async () => {
        if (this.closed) return;
        try {
          const rep = await this.pc.getStats();
          let rtt = null, jitter = null, lost = 0, recv = 0, relay = false;
          rep.forEach((s) => {
            if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') {
              if (s.currentRoundTripTime != null) rtt = s.currentRoundTripTime * 1000;
              const lc = rep.get(s.localCandidateId), rc = rep.get(s.remoteCandidateId);
              relay = (lc && lc.candidateType === 'relay') || (rc && rc.candidateType === 'relay');
            }
            if (s.type === 'inbound-rtp' && s.kind === 'audio') { jitter = (s.jitter || 0) * 1000; lost = s.packetsLost || 0; recv = s.packetsReceived || 0; }
          });
          const dl = lost - lastLost, dr = recv - lastRecv; lastLost = lost; lastRecv = recv;
          const loss = dr + dl > 0 ? (dl / (dr + dl)) * 100 : 0;
          let bars = 4;
          if (rtt > 300 || loss > 3 || jitter > 50) bars = 3;
          if (rtt > 500 || loss > 8 || jitter > 90) bars = 2;
          if (rtt > 900 || loss > 20) bars = 1;
          this.o.onQuality && this.o.onQuality({ bars, rtt: rtt == null ? null : Math.round(rtt), loss: Math.round(loss * 10) / 10, jitter: jitter == null ? null : Math.round(jitter), relay });
        } catch (e) { /* closed */ }
      }, 2000);
    }
    close() { this.closed = true; if (this.offMic) this.offMic(); clearInterval(this.statsTimer); clearTimeout(this.dt); try { this.pc.close(); } catch (e) {} }
  }

  /* 👥 Merge calls (a conference): the trainer's browser is the bridge.
     Each person on the call gets their own mix: the trainer's microphone plus everyone else's voice,
     but never their own (that would be an echo). The mix is sent down the call that is already open,
     so nothing changes on the trainees' phones. Also hands the recorder one stream with every voice. */
  class Mixer {
    constructor(micStream) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.mic = this.ctx.createMediaStreamSource(micStream);
      this.offMic = Mic.onChange((next, prev, prevStream) => { if (prevStream !== micStream && !micStream.getAudioTracks().includes(prev)) return; micStream = next; try { this.mic.disconnect(); } catch (e) {} this.mic = this.ctx.createMediaStreamSource(next); this.wire(); });
      this.legs = new Map();   // callId → { stream, src, dest }
      this.all = this.ctx.createMediaStreamDestination();   // every trainee's voice in one stream (the Class view plays it)
    }
    // The people on the call (one entry per open leg, the first call included).
    set(id, stream) {
      let leg = this.legs.get(id);
      if (!leg) { leg = { dest: this.ctx.createMediaStreamDestination() }; this.legs.set(id, leg); }
      if (stream && leg.stream !== stream) {
        if (leg.src) { try { leg.src.disconnect(); } catch (e) {} }
        leg.stream = stream;
        try { leg.src = this.ctx.createMediaStreamSource(stream); } catch (e) { leg.src = null; }
        if (leg.src) leg.src.connect(this.all);
      }
      this.wire();
      return this.trackFor(id);
    }
    remove(id) {
      const leg = this.legs.get(id);
      if (!leg) return;
      if (leg.src) { try { leg.src.disconnect(); } catch (e) {} }
      this.legs.delete(id);
      this.wire();
    }
    // Everyone hears the trainer and each other, nobody hears themselves.
    wire() {
      try { this.mic.disconnect(); } catch (e) {}
      for (const [, leg] of this.legs) if (leg.src) { try { leg.src.disconnect(); } catch (e) {} leg.src.connect(this.all); }
      // private: a warm transfer's word between two trainees, with the caller (this microphone) left out
      for (const [id, leg] of this.legs) {
        if (!this.private) this.mic.connect(leg.dest);
        for (const [other, x] of this.legs) if (other !== id && x.src) x.src.connect(leg.dest);
      }
    }
    trackFor(id) { const leg = this.legs.get(id); return leg ? leg.dest.stream.getAudioTracks()[0] : null; }
    voices() { return this.all.stream; }   // the trainees on the call, without the trainer's own microphone
    resume() { try { if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) {} }
    close() { if (this.offMic) this.offMic(); try { this.ctx.close(); } catch (e) {} this.legs.clear(); }
  }

  // Both voices in one file. Chrome needs the remote stream to also play in an <audio> element (it does).
  class Recorder {
    constructor(streams) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.dest = this.ctx.createMediaStreamDestination();
      this.sources = [];
      streams.filter(Boolean).forEach((s) => this.add(s));
      const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      const type = types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      this.chunks = [];
      this.mr = new MediaRecorder(this.dest.stream, Object.assign({ audioBitsPerSecond: 32000 }, type ? { mimeType: type } : {}));
      this.mr.ondataavailable = (e) => { if (e.data && e.data.size) this.chunks.push(e.data); };
      this.started = Date.now();
      this.mr.start(1000);
      // the microphone changed mid-call: record the new one too (the old one has gone quiet)
      this.offMic = Mic.onChange((next, prev, prevStream) => { if ((this.streams || []).includes(prevStream) && this.mr.state !== 'inactive') this.add(next); });
    }
    add(stream) { try { const src = this.ctx.createMediaStreamSource(stream); src.connect(this.dest); this.sources.push(src); (this.streams || (this.streams = [])).push(stream); } catch (e) { console.warn('recorder', e); } }
    stop() {
      return new Promise((resolve) => {
        if (this.offMic) this.offMic();
        const done = () => {
          const type = (this.mr.mimeType || 'audio/webm').split(';')[0];
          const blob = new Blob(this.chunks, { type });
          try { this.ctx.close(); } catch (e) {}
          resolve({ blob, type, durMs: Date.now() - this.started });
        };
        if (this.mr.state === 'inactive') return done();
        this.mr.onstop = done;
        try { this.mr.stop(); } catch (e) { done(); }
      });
    }
  }

  /* A recording as 8 kHz mono WAV (phone quality, small enough for the AI to grade: up to 15 minutes),
     and the dead air in it: stretches of 4 seconds or more where nobody speaks (hold music is sound,
     so a hold isn't dead air). Returns { wav, stats: { durationSec, deadAir: { count, total, longest, gaps } } }. */
  async function toWav8k(blob) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const c = new Ctx();
    const buf = await c.decodeAudioData(await blob.arrayBuffer());
    try { c.close(); } catch (e) {}
    const rate = 8000, secs = Math.min(buf.duration, 15 * 60);
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(secs * rate)), rate);
    const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    const out = await off.startRendering();
    const pcm = out.getChannelData(0);
    const view = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const w = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); view.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); w(36, 'data'); view.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) { const s = Math.max(-1, Math.min(1, pcm[i])); view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
    return { wav: new Blob([view.buffer], { type: 'audio/wav' }), stats: deadAir(pcm, rate) };
  }

  // Silence = 200 ms frames quieter than the call's own noise floor (×3, at least -46 dB); 4 s or more in a row is dead air.
  function deadAir(pcm, rate) {
    const frame = Math.round(rate / 5), n = Math.floor(pcm.length / frame);
    const rms = new Float32Array(n);
    for (let f = 0; f < n; f++) { let s = 0; for (let i = f * frame; i < (f + 1) * frame; i++) s += pcm[i] * pcm[i]; rms[f] = Math.sqrt(s / frame); }
    const sorted = Array.from(rms).sort((a, b) => a - b);
    const floor = sorted[Math.floor(sorted.length * 0.1)] || 0;
    const thr = Math.max(0.005, floor * 3);
    const gaps = [];
    let run = 0;
    const edge = 5;   // ignore the first and last second (picking up, hanging up)
    for (let f = edge; f <= n - edge; f++) {
      if (f < n - edge && rms[f] < thr) { run++; continue; }
      if (run * 0.2 >= 4) gaps.push([Math.round((f - run) * 0.2 * 10) / 10, Math.round(run * 0.2 * 10) / 10]);
      run = 0;
    }
    const total = gaps.reduce((a, g) => a + g[1], 0);
    return { durationSec: Math.round(pcm.length / rate), deadAir: { count: gaps.length, total: Math.round(total), longest: gaps.reduce((a, g) => Math.max(a, g[1]), 0), gaps: gaps.slice(0, 20) } };
  }

  // After a call: the copy the AI grades from, uploaded with what was measured in it.
  async function uploadForGrading(callId, blob) {
    const { wav, stats } = await toWav8k(blob);
    await API.postBlob(`/api/recording/put?id=${encodeURIComponent(callId)}&kind=grade`, wav, 'audio/wav', { 'X-Audio-Stats': JSON.stringify(stats) });
    return stats;
  }

  // Microphone level (0 to 1) for the mic check and the "you're talking" light.
  function meter(stream, onLevel) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const c = new Ctx(), src = c.createMediaStreamSource(stream), an = c.createAnalyser();
    an.fftSize = 512; src.connect(an);
    const data = new Uint8Array(an.fftSize);
    let raf;
    const tick = () => { an.getByteTimeDomainData(data); let peak = 0; for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i] - 128)); onLevel(Math.min(1, peak / 64)); raf = requestAnimationFrame(tick); };
    tick();
    return () => { cancelAnimationFrame(raf); try { c.close(); } catch (e) {} };
  }

  /* 🔊 Speaker: where the call is heard, like a desk phone's speaker key.
     Off: the headset (the computer's default audio output). On: the speakers, so a room can listen.
     The call audio, the phone's sounds (ringing, ringback, keypad tones) and the AI caller all follow it.
     Chrome and Edge can send audio to a chosen output (setSinkId); the speaker is found by its name
     ("Speakers", "Built-in", "Realtek"…) unless the audio check sets one. Kept on this computer. */
  const SPK_KEY = 'mcv_speaker';
  const SPK_NAME = /speaker|built-?in|internal|realtek|lautsprecher|altavoz|haut-parleur|alto-falante|altoparlant/i;
  const NOT_SPK = /headset|headphone|earphone|earbud|airpods|buds|hands-?free|bluetooth/i;
  const Speaker = {
    on: false, headset: '', speaker: '', targets: new Set(), listeners: new Set(), followers: new Set(), lead: null, last: null,
    load() { try { Object.assign(this, JSON.parse(localStorage.getItem(SPK_KEY) || '{}')); } catch (e) {} return this; },
    store() { try { localStorage.setItem(SPK_KEY, JSON.stringify({ on: this.on, headset: this.headset, speaker: this.speaker })); } catch (e) {} },
    supported() { return !!(window.HTMLMediaElement && 'setSinkId' in HTMLMediaElement.prototype); },
    async outputs() {
      try { return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput'); } catch (e) { return []; }
    },
    // The outputs to use: { headset, speaker } device ids, their names, and whether the speaker is a different output.
    async route() {
      const list = await this.outputs();
      const real = list.filter((d) => !['default', 'communications', ''].includes(d.deviceId));
      const def = list.find((d) => d.deviceId === 'default') || real[0] || null;
      const has = (id) => id && list.some((d) => d.deviceId === id);
      // Speaker off: the output the trainee chose; otherwise, when the microphone in use is a headset's, that headset's own
      // earpiece (the output in its group: a Bluetooth headset's hands-free output, which is the only one that plays while its
      // microphone is open, or a USB headset that isn't the computer's default); otherwise the computer's default output.
      let headset = has(this.headset) ? this.headset : '';
      if (!headset && Mic.stream && (Mic.isHeadset() || Mic.isBluetooth())) {
        const g = Mic.settings().groupId;
        const own = g && real.find((d) => d.groupId === g);
        if (own) headset = own.deviceId;
      }
      if (!headset) headset = 'default';
      let speaker = has(this.speaker) ? list.find((d) => d.deviceId === this.speaker) : null;
      if (!speaker) {
        const other = real.filter((d) => !def || d.groupId !== def.groupId);
        speaker = other.find((d) => SPK_NAME.test(d.label) && !NOT_SPK.test(d.label))
          || (def && SPK_NAME.test(def.label) && !NOT_SPK.test(def.label) ? def : null)
          || other.find((d) => !NOT_SPK.test(d.label)) || null;
      }
      const name = (id) => { const d = list.find((x) => x.deviceId === id); return d ? d.label.replace(/^(Default|Communications) - /, '') : ''; };
      const speakerId = speaker ? speaker.deviceId : headset;
      const same = (a, b) => { const x = list.find((d) => d.deviceId === a), y = list.find((d) => d.deviceId === b); return a === b || (x && y && x.groupId && x.groupId === y.groupId); };
      return { list, headset, speaker: speakerId, headsetName: name(headset) || 'the computer\'s sound', speakerName: name(speakerId) || 'the computer\'s sound', separate: !same(headset, speakerId) };
    },
    async sinkId() {
      // A window that follows another (📺 the Class view follows the console that opened it): the console's key and outputs.
      if (this.lead) { try { const r = this.last = await this.lead.route(); return this.lead.on ? r.speaker : r.headset; } catch (e) { this.lead = null; } }
      const r = this.last = await this.route(); return this.on ? r.speaker : r.headset;
    },
    // A <audio> element or an AudioContext that plays call audio.
    async register(target) { if (!target) return; this.targets.add(target); try { await this.applyTo(target, await this.sinkId()); } catch (e) {} },
    unregister(target) { this.targets.delete(target); },
    async applyTo(t, id) {
      if (!t || typeof t.setSinkId !== 'function' || (t.state === 'closed')) return;
      const want = id === 'default' ? '' : id;
      if ((t.sinkId || '') === want || (t.sinkId && t.sinkId.type === 'none')) return;
      try { await t.setSinkId(want); } catch (e) { console.warn('setSinkId', e && e.message); }
    },
    async apply() {
      const id = await this.sinkId();
      await Promise.all([...this.targets].map((t) => this.applyTo(t, id)));
      this.followers.forEach((f) => { try { f(); } catch (e) { this.followers.delete(f); } });
      return id;
    },
    /* 📺 Follow another window's speaker key. The Class view plays the call while the console goes quiet, so
       its sound (the call and the ringback) must go where the console's 🔊 Speaker says, or the key does nothing. */
    follow(lead) {
      if (!lead || lead === this || this.lead === lead) return;
      this.unfollow();
      this.lead = lead;
      this._follow = () => { this.apply().catch(() => {}); };
      lead.followers.add(this._follow);
      this._follow();
    },
    unfollow() { if (this.lead && this._follow) { try { this.lead.followers.delete(this._follow); } catch (e) {} } this.lead = null; this._follow = null; },
    // Turn the speaker on or off. Returns a note when there's nothing to switch to.
    async set(on) {
      this.on = !!on; this.store();
      await this.apply();
      const r = this.last || {};
      let note = '';
      if (!this.supported()) note = 'This browser can\'t choose where sound plays: use Chrome or Edge.';
      else if (this.on && !r.separate) note = (r.list || []).length > 1 || (r.list || []).some((d) => d.label) ? `There's no separate speaker: the call plays on ${r.speakerName}. Choose one in 🎧 Audio check.` : 'Allow the microphone (🎧 Audio check) so the phone can find your speakers.';
      this.listeners.forEach((f) => { try { f(this.on); } catch (e) {} });
      return { on: this.on, note, name: this.on ? r.speakerName : r.headsetName };
    },
    toggle() { return this.set(!this.on); },
    onChange(f) { this.listeners.add(f); }
  }.load();
  let devTimer = null;
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => {
    clearTimeout(devTimer);
    devTimer = setTimeout(() => { Mic.swap(false).catch(() => {}).then(() => Speaker.apply()).catch(() => {}); }, 600);
  });
  document.addEventListener('DOMContentLoaded', () => Speaker.register(document.getElementById('remoteAudio')));

  /* ▶ Start the call audio. A browser won't play sound on a page nobody has clicked yet (after a reload in the middle of a
     call, say), and a refused play() used to be swallowed, leaving the call silent. Now the element waits for the next
     click or key anywhere on the page, and a note says so. */
  const blocked = new Set();
  function retryBlocked() {
    if (!blocked.size) return;
    [...blocked].forEach((a) => { blocked.delete(a); if (a.srcObject || a.src) a.play().catch(() => {}); });
    try { if (window.Sounds) Sounds.unlock(); } catch (e) {}
  }
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, retryBlocked, { capture: true, passive: true }));
  function playAudio(a) {
    if (!a) return;
    const p = a.play();
    if (p && p.catch) p.catch((e) => {
      if (!e || e.name !== 'NotAllowedError') return;
      const first = !blocked.size; blocked.add(a);
      if (first && window.U && U.toast) U.toast('🔇 The browser is holding the sound: click anywhere on the page to hear the call.', 'error');
    });
  }
  // 🔉 The call volume, kept on this computer (0–1).
  const VOL_KEY = 'mcv_volume';
  function volume() { try { const v = parseFloat(localStorage.getItem(VOL_KEY)); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; } catch (e) { return 1; } }
  function setVolume(v) { try { localStorage.setItem(VOL_KEY, String(v)); } catch (e) {} }

  window.VoIP = { Board, Mic, RtcCall, Recorder, Mixer, ice, toWav8k, uploadForGrading, meter, Speaker, playAudio, volume, setVolume, iceInfo: () => iceCache };
})();
