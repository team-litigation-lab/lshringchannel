/* =========================================================
   🎛 The trainer's console
   The switchboard (who is online, available, asking for a call),
   the scenario to play, and the call itself: the trainer rings the
   trainee, plays the caller over live audio with the script and a
   checklist in front of them, sees the trainee's note as it's typed,
   answers the trainee's transfers ("picks up" / "no answer" /
   "voicemail"), can pause the role-play to coach, and records the call.
   It's laid out as a desk phone, and on the main screen the dialer is
   all there is: dial the trainee's extension and 📞 rings them, with
   🔊 Speaker, Mute, the coaching time-out and how the next call is
   placed on its own keys. ☎ Switchboard folds the board out beside the
   dialer (who is online, their extensions, ✋ asked for a call) and
   🎭 Call to play opens the Scenario Picker on the next screen.
   App.t is the call: { status: ringing · connecting · live · ended, … }.
   ========================================================= */
(function () {
  'use strict';
  const { esc } = U;
  const C = window.Console = {};
  const remote = () => document.getElementById('remoteAudio');
  const active = (t) => t && ['ringing', 'connecting', 'live'].includes(t.status);
  const pick = C.pick = { dial: '', traineeId: '', scenarioId: '', track: 'reception', record: true, withhold: false, batch: '', graded: null, voice: '', aiPool: [], staff: true };
  // 🧑‍💼 The firm's staff answer the trainee's transfers (on by default; off: the trainer answers as the extension). Kept on this computer.
  try { if (localStorage.getItem('mcv_staff') === '0') pick.staff = false; } catch (e) {}
  // 📋 Graded mock call: starts as ⚙️ Setup says, then as the trainer last left it (on this computer).
  const gradedPick = () => {
    if (pick.graded === null) { let v = null; try { v = localStorage.getItem('mcv_graded'); } catch (e) {} pick.graded = v === null ? !!(App.cfg.settings && App.cfg.settings.defaultGraded) : v === '1'; }
    return pick.graded;
  };

  /* ---------- Switchboard messages ---------- */
  C.onUp = function (m) {
    const t = App.t, a = m.active;
    if (t && active(t)) {
      if (a && a.callId === t.callId && a.status === 'live') App.board.send({ t: 'resume', callId: t.callId });
      else if (!a || a.callId !== t.callId) endCall({ by: 'system', reason: 'disconnected', status: t.status === 'ringing' ? 'cancelled' : 'ended' });
      return;
    }
    // A call is on the line: this tab reloaded during it (pick it back up), or another tab has it (offer to move it here).
    if (a && a.status === 'live') {
      App.t = Object.assign(fromBrief(a), { answeredAt: a.answeredAt || Date.now() }, liveState(a.live));
      if (App.ownCall() === a.callId) takeHere(); else { App.t.status = 'elsewhere'; render(); }
    }
  };
  function takeHere() {
    const t = App.t; if (!t) return;
    t.status = 'connecting'; t.resuming = true;
    App.ownCall(t.callId);
    App.board.send({ t: 'resume', callId: t.callId });
    render();
  }
  // What was happening on the line (hold, mute, coaching, a transfer waiting for an answer).
  const liveState = (lv) => {
    lv = lv || {};
    return { traineeHeld: !!lv.held, holdAt: lv.holdAt || 0, traineeMuted: !!lv.traineeMuted, coaching: !!lv.coaching, traineeCms: !!lv.traineeCms,
      transfer: lv.transfer ? Object.assign({ at: Date.now() }, lv.transfer) : null };
  };
  C.onPresence = function () { if (App.route.name === 'console') { renderRoster(); if (!App.t) { syncDial(); renderDialer(); } cmsPresence(); } };

  const fromBrief = (m) => ({ callId: m.callId, scenario: m.scenario, trainee: m.trainee, line: m.line, lineLabel: m.lineLabel, callerId: m.callerId, record: !!m.recording, graded: !!m.graded,
    ringAt: m.createdAt || Date.now(), note: m.note || {}, ticks: m.ticks || [], metrics: m.metrics || {}, traineeHeld: false, traineeMuted: false, muted: false, transfer: null, coaching: false });

  C.onBoard = function (m) {
    const t = App.t;
    const mine = t && t.callId === m.callId;
    // 👥 Merge calls: the trainees merged into the call on the line each have their own leg.
    switch (m.t) {
      case 'conf-ringing':
        if (!t || m.parent !== t.callId) return;
        t.legs = (t.legs || []).filter((l) => l.callId !== m.callId);
        t.legs.push({ callId: m.callId, trainee: m.trainee, status: 'ringing', handover: !!m.handover, consult: !!m.consult, by: m.by || 'trainer', ringAt: m.createdAt || Date.now() });
        Sounds.beep();
        // ↪ 👥 The trainee is handing the caller on (or merging someone in) from their own phone: this console is the bridge.
        if (m.by === 'trainee') U.toast(`${m.kind === 'merge' ? '👥' : '↪'} ${m.byName || t.trainee.name} is ${m.kind === 'merge' ? 'merging' : m.kind === 'warm' ? 'warm-transferring the caller to' : 'transferring the caller to'} ${m.trainee.name}${m.kind === 'merge' ? ' into the call' : ''}${m.kind === 'warm' ? ': they talk first while you hear hold music' : ''}.`);
        renderConf(); renderDialer();
        return;
      case 'conf-failed':
        U.toast(m.reason, 'error');
        return;
      case 'conf-parties': return;   // the trainees' own phones show who else is on the call
      case 'handover': {              // a cold transfer already moved the line when the next trainee answered; a warm one moves now
        const l = t && (t.legs || []).find((x) => x.callId === m.callId);
        if (l) { U.toast(`↪ ${t.trainee.name} handed the caller to ${l.trainee.name}.`, 'ok'); handover(l); }
        return;
      }
      case 'conf-merged': {           // a warm transfer became a conference: the caller hears everyone again
        const l = t && (t.legs || []).find((x) => x.callId === m.callId);
        if (l) { l.consult = false; U.toast(`👥 ${t.trainee.name} merged ${l.trainee.name} into the call.`); confSync(); renderConf(); renderDialer(); }
        return;
      }
      case 'conf-state': {
        if (!t || m.callId !== t.callId) return;
        const keep = new Set((m.legs || []).map((x) => x.callId));
        (t.legs || []).filter((l) => !keep.has(l.callId)).forEach((l) => legEnd(l));
        renderConf(); renderDialer();
        return;
      }
    }
    const leg = t && (t.legs || []).find((l) => l.callId === m.callId);
    if (leg) return onLeg(leg, m);
    switch (m.t) {
      case 'ai-call': aiUpsert(m.call); return;
      case 'ai-failed': U.toast(m.reason, 'error'); return;
      case 'ai-line': {
        const c = C.ai.get(m.callId); if (!c) return;
        const x = c.lines.find((l) => l.id === m.id); if (x) x.text = m.text; else c.lines.push({ id: m.id, who: m.who, text: m.text });
        if (C.follow === m.callId) renderFollow();
        return;
      }
      case 'ringing':
        C.ringSent = 0;
        App.t = Object.assign(fromBrief(m), { status: 'ringing' });
        Sounds.ringback();
        render(); App.onCallBar();
        return;
      case 'ring-failed': C.ringSent = 0; U.toast(m.reason, 'error'); VoIP.Mic.close(); render(); return;
      case 'accepted':
        // Answered just as this console cancelled: end it on the line too.
        if (!mine) { App.board.send({ t: 'hangup', callId: m.callId }); return; }
        App.ownCall(t.callId);
        Sounds.stop();
        t.status = 'connecting'; t.answeredAt = Date.now(); t.ringMs = m.ringMs;
        connect(t, Date.now());
        render();
        return;
      case 'moved':
        if (!mine) return;
        Sounds.stop();
        if (t.rtc) { t.rtc.close(); t.rtc = null; }
        if (t.rec) { t.rec.stop(); t.rec = null; }   // the tab that has the call now records the rest of it
        remote().srcObject = null; VoIP.Mic.close();
        App.t = null; App.ownCall(null);
        U.toast('The call moved to your other tab.');
        render(); App.onCallBar();
        return;
      case 'transfer-cancel':
        if (mine && t.transfer) { t.transfer = null; renderTransfer(); U.toast('The trainee took the caller back.'); }
        return;
      case 'resumed':
        if (!mine) return;
        Object.assign(t, { scenario: m.scenario, trainee: m.trainee, note: m.note || t.note, ticks: m.ticks || t.ticks, metrics: m.metrics || t.metrics }, liveState(m.live));
        if (t.resuming || !t.rtc) { t.resuming = false; connect(t, Date.now()); }
        render();
        return;
      case 'signal': {
        if (!mine || !t.rtc || !m.data) return;
        if (m.data.rejoin) { connect(t, Date.now()); return; }   // the trainee's page reloaded: start a new connection
        if (m.data.gen != null && m.data.gen !== t.rtc.gen) return;
        t.rtc.handle(m.data);
        return;
      }
      case 'hold':
        if (!mine) return;
        t.traineeHeld = !!m.on; t.holdAt = m.on ? Date.now() : 0;
        if (!m.on && t.transfer && t.transfer.result) t.transfer = null;
        renderDialer();
        return;
      case 'mute': if (mine) { t.traineeMuted = !!m.on; renderDialer(); } return;
      // 👁 A trainee opened LSH CaseWorX (on a call or not): watch their LSH CaseWorX screen here.
      case 'cms-open': C.autoWatch(m.trainee); return;
      // 🗂 The trainee opened LSH CaseWorX: watch their LSH CaseWorX screen here.
      case 'cms':
        if (!mine) return;
        if (!t.traineeCms) C.scriptOn = false;   // the script steps aside for their LSH CaseWorX
        t.traineeCms = true; renderDialBadges();
        // The trainee on this call opened it: their LSH CaseWorX replaces any other watch, even one closed earlier (the toast comes with 'cms-open').
        closedFor.delete(t.trainee.id); watchCms(t.trainee, true); syncWatch();
        return;
      case 'transfer':
        if (!mine) return;
        t.transfer = { to: m.to, ext: m.ext, role: m.role, dept: m.dept || '', kind: m.kind || 'cold', unavailable: !!m.unavailable, staff: !!m.staff, lines: [], at: Date.now() };
        Sounds.beep();
        renderTransfer();
        return;
      // 🧑‍💼 The staff member at the extension answered (or its voicemail did), on the trainee's phone.
      case 'transfer-result':
        if (!mine || !t.transfer || !m.staff) return;
        t.transfer.result = m.result;
        renderTransfer();
        return;
      case 'staff-line': {
        if (!mine || !t.transfer) return;
        const ls = t.transfer.lines = t.transfer.lines || [];
        const l = ls.find((x) => x.id === m.id);
        if (l) l.text = m.text; else ls.push({ id: m.id, who: m.who, text: m.text });
        const box = U.$('#xferLines');
        if (box) { box.innerHTML = staffLinesHTML(t.transfer); box.scrollTop = box.scrollHeight; } else renderTransfer();
        return;
      }
      case 'note':
        if (!mine) return;
        { const before = t.note || {}; t.note = m.note || {}; renderLiveNote(before); }
        return;
      // 🔎 The case file the trainee opened and is working from.
      case 'case':
        if (!mine) return;
        t.caseOpen = m.caseId ? m : null;
        renderCase();
        return;
      case 'peer-lost': if (mine) { t.peerLost = true; renderDialer(); } return;
      case 'peer-back': if (mine) { t.peerLost = false; renderDialer(); } return;
      case 'ended':
        if (!mine) return;
        if (t.status === 'elsewhere') { App.t = null; render(); return; }
        endCall(m);
        return;
      case 'gone': if (mine) endCall({ by: 'system', reason: 'gone', status: m.status }); return;
      case 'graded':
        if (C.ai.has(m.callId)) { if (m.state === 'done') C.loadAi(); else aiUpsert({ callId: m.callId, grade: m.state }); }
        if (mine && t.status === 'ended') { t.grade = m.state; renderEnded(); }
        return;
    }
  };

  /* ---------- 👥 Merge calls (a conference) ----------
     The trainer is already on a call and rings another trainee into it. The extra trainee answers the
     ordinary way; this browser then mixes the voices (VoIP.Mixer) and sends each person the trainer's
     microphone plus everyone else, so all three (or four) hear one another. The conference is recorded
     as one call on the trainer's side; the merged legs aren't graded of their own. */
  /* ↪ Transfer: the trainer hands the caller to another trainee, the way a switchboard passes a call
     on. Their phone rings; when they answer, the first trainee's call ends (graded on its own, so how
     they handed the call over is part of their score) and the caller carries on with the new one. */
  function confPick(over) {
    const t = App.t;
    if (!t || t.status !== 'live') return U.toast(`${over ? 'Transfer' : 'Merge'} works once a call is connected.`, 'error');
    const on = (t.legs || []).map((l) => l.trainee.id);
    if (over && on.length) return U.toast('Drop the merged trainees before you transfer the caller on.', 'error');
    const list = (App.presence.trainees || []).filter((x) => !x.call && x.id !== t.trainee.id && !on.includes(x.id));
    const m = App.modal({ deck: true, title: over ? '↪ Transfer the caller to another trainee' : '👥 Merge another trainee into this call',
      body: `<p class="small muted">${over
        ? `Their phone rings like any call. When they answer, <b>${esc(t.trainee.name)}</b>'s call ends and you carry on with them, still as the same caller — so you can see whether the call was handed over properly. ${esc(t.trainee.name)}'s call is scored as it stands.`
        : `Their phone rings like any call. Once they answer, everyone on the call hears everyone: you (the caller), ${esc(t.trainee.name)}${(t.legs || []).length ? ', ' + (t.legs || []).map((l) => esc(l.trainee.name)).join(', ') : ''} and them. Up to two more trainees.`}</p>
        ${list.map((x) => `<div class="dir-row"><span class="ext mono">${esc(x.ext || '')}</span><div style="flex:1"><b>${esc(x.name)}</b><div class="small muted">${esc(x.batch)} · ${x.status === 'available' ? 'available' : 'away'}${x.hand ? ' · ✋ asked for a call' : ''}</div></div>
          <button class="btn btn-sm btn-green" data-merge="${esc(x.id)}">${over ? '↪ Transfer to them' : '👥 Merge in'}</button></div>`).join('') || '<div class="empty small">No other trainee is free right now.</div>'}` });
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-merge]'); if (!b) return;
      App.board.send({ t: 'conf-ring', callId: t.callId, traineeId: b.dataset.merge, handover: !!over });
      m.close();
    });
  }

  // The next trainee answered a transfer: the first call ends, and the line carries on with them.
  async function handover(l) {
    const old = App.t; if (!old) return;
    old.legs = (old.legs || []).filter((x) => x !== l);
    // A warm transfer's leg was already connected (the two trainees spoke): the line starts afresh with them.
    if (l.rtc) { l.rtc.close(); l.rtc = null; }
    if (l.audio) { VoIP.Speaker.unregister(l.audio); l.audio.srcObject = null; l.audio.remove(); l.audio = null; }
    if (old.mix) { old.mix.close(); old.mix = null; }
    const base = { scenario: old.scenario, line: old.line, lineLabel: old.lineLabel, callerId: old.callerId, record: old.record, graded: old.graded };
    endCall({ by: 'trainer', reason: 'handover' });
    App.t = Object.assign({}, base, { callId: l.callId, status: 'connecting', trainee: l.trainee, handoverFrom: old.trainee.name,
      ringAt: l.ringAt || Date.now(), answeredAt: Date.now(), note: {}, ticks: [], metrics: {},
      traineeHeld: false, traineeMuted: false, muted: false, transfer: null, coaching: false, legs: [] });
    App.ownCall(App.t.callId);
    if (l.by !== 'trainee') U.toast(`↪ ${old.trainee.name}'s call is scored as it stands; you're on the line with ${l.trainee.name} now.`, 'ok');
    connect(App.t, Date.now());
    render(); App.onCallBar();
  }

  function onLeg(l, m) {
    const t = App.t; if (!t) return;
    switch (m.t) {
      case 'accepted':
        l.status = 'connecting'; l.answeredAt = Date.now();
        if (l.handover) { handover(l); return; }
        legConnect(l, Date.now());
        renderConf(); renderDialer();
        return;
      case 'signal':
        if (!l.rtc || !m.data) return;
        if (m.data.rejoin) { legConnect(l, Date.now()); return; }
        if (m.data.gen != null && m.data.gen !== l.rtc.gen) return;
        l.rtc.handle(m.data);
        return;
      case 'hold': l.held = !!m.on; renderConf(); return;
      case 'mute': l.muted = !!m.on; renderConf(); return;
      case 'peer-lost': l.lost = true; renderConf(); return;
      case 'peer-back': l.lost = false; renderConf(); return;
      // A merged trainee pressing Transfer: on a conference there's no extension to ring, so it comes
      // back as no answer and they carry on with everyone on the line.
      case 'transfer':
        App.board.send({ t: 'transfer-result', callId: l.callId, result: 'no-answer' });
        U.toast(`${l.trainee.name} tried to transfer the caller to ${m.to}: on a conference that comes back as no answer.`);
        return;
      case 'ended': case 'gone':
        U.toast(`${l.trainee.name} left the conference.`);
        legEnd(l);
        return;
      default: return;
    }
  }

  // The trainer's own ears: each merged trainee plays in their own element (so the mix stays for the line).
  function legAudio(l) {
    if (!l.audio) {
      const a = document.createElement('audio');
      a.autoplay = true; a.setAttribute('data-leg', l.callId);
      document.body.appendChild(a);
      VoIP.Speaker.register(a);
      l.audio = a;
    }
    return l.audio;
  }

  async function legConnect(l, gen) {
    const t = App.t; if (!t) return;
    let stream;
    try { stream = await VoIP.Mic.open(); } catch (e) { return U.toast(e.message, 'error'); }
    const servers = await VoIP.ice();
    if (App.t !== t || !(t.legs || []).includes(l)) return;
    if (l.rtc) l.rtc.close();
    l.rtc = new VoIP.RtcCall({
      board: App.board, callId: l.callId, offerer: true, iceServers: servers, stream, gen,
      onRemote: (s) => {
        l.remote = s;
        const a = legAudio(l);
        a.srcObject = s; a.volume = App.volume; a.muted = C.classOn() || !!l.consult;
        VoIP.playAudio(a);
        if (t.rec) t.rec.add(s);
        l.status = 'live';
        confSync(); renderConf(); renderDialer();
      },
      onState: (st) => { l.net = st; if (st === 'connected' && l.status === 'connecting') { l.status = 'live'; renderConf(); renderDialer(); } }
    });
    l.rtc.start();
  }

  // Who hears whom. Everyone gets the trainer's microphone and every other voice, never their own.
  function confSync() {
    const t = App.t; if (!t) return;
    const live = (t.legs || []).filter((l) => l.rtc && l.remote);
    if (!live.length) {
      if (t.mix) { if (t.rtc) t.rtc.setOutgoing(VoIP.Mic.track()); t.mix.close(); t.mix = null; }
      privacy();
      return;
    }
    if (!t.mix) {
      const mic = VoIP.Mic.stream; if (!mic) return;
      t.mix = new VoIP.Mixer(mic);
    }
    t.mix.resume();
    const parties = [{ id: t.callId, stream: (t.rtc && t.rtc.remote) || null, rtc: t.rtc }, ...live.map((l) => ({ id: l.callId, stream: l.remote, rtc: l.rtc }))];
    [...t.mix.legs.keys()].forEach((id) => { if (!parties.some((p) => p.id === id)) t.mix.remove(id); });
    // ↪ A warm transfer's word between the two trainees is theirs: the caller (this console) isn't in it.
    t.mix.private = live.some((l) => l.consult);
    parties.forEach((p) => { const track = t.mix.set(p.id, p.stream); if (p.rtc && track) p.rtc.setOutgoing(track); });
    privacy();
  }
  /* While the trainee speaks to the trainee they're transferring to, the caller is on hold: this console hears hold
     music, not the two of them, and they don't hear the caller (the mix leaves this microphone out). */
  const consulting = () => !!(App.t && (App.t.legs || []).some((l) => l.consult && l.status === 'live'));
  function privacy() {
    const t = App.t; if (!t) return;
    const on = consulting();
    const quiet = C.classOn() || on;
    remote().muted = quiet;
    (t.legs || []).forEach((l) => { if (l.audio) l.audio.muted = quiet; });
    if (on && !t.holdMusic) {
      const h = Sounds.holdStream(), a = document.createElement('audio');
      a.autoplay = true; a.srcObject = h.stream; document.body.appendChild(a); VoIP.Speaker.register(a); VoIP.playAudio(a);
      t.holdMusic = { h, a };
    } else if (!on && t.holdMusic) {
      const { h, a } = t.holdMusic; t.holdMusic = null;
      h.stop(); VoIP.Speaker.unregister(a); a.srcObject = null; a.remove();
    }
  }

  function legEnd(l) {
    const t = App.t;
    if (l.rtc) { l.rtc.close(); l.rtc = null; }
    if (l.audio) { VoIP.Speaker.unregister(l.audio); l.audio.srcObject = null; l.audio.remove(); l.audio = null; }
    l.remote = null;
    if (t) {
      t.legs = (t.legs || []).filter((x) => x !== l);
      if (t.mix) t.mix.remove(l.callId);
      confSync(); renderConf(); renderDialer();
    }
  }
  function legsClose() {
    const t = App.t; if (!t) return;
    (t.legs || []).slice().forEach((l) => {
      if (['ringing', 'connecting', 'live'].includes(l.status)) App.board.send({ t: l.status === 'ringing' ? 'cancel' : 'hangup', callId: l.callId });
      legEnd(l);
    });
    if (t.mix) { t.mix.close(); t.mix = null; }
    privacy();
  }
  const confCount = () => (App.t && (App.t.legs || []).filter((l) => l.status === 'live').length) || 0;

  // 👥 Who is on the call, beside the dialer: each merged trainee, and ⏏ to drop them.
  function renderConf() {
    const el = U.$('#confBox'); const t = App.t; if (!el) return;
    const legs = (t && t.legs) || [];
    if (!legs.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="card conf-card"><div class="card-head"><h3>👥 Conference</h3><span class="spacer"></span><span class="badge green">${legs.filter((l) => l.status === 'live').length + 1} trainees on the line</span></div>
      <div class="conf-row"><span class="led live"></span><div style="flex:1"><b>${esc(t.trainee.name)}</b><div class="small muted">${esc(t.trainee.batch || '')}${t.trainee.ext ? ' · ext ' + esc(t.trainee.ext) : ''} · took the call</div></div></div>
      ${legs.map((l) => `<div class="conf-row"><span class="led ${l.status === 'live' ? 'live' : 'ringing'}"></span>
        <div style="flex:1"><b>${esc(l.trainee.name)}</b><div class="small muted">${esc(l.trainee.batch || '')}${l.trainee.ext ? ' · ext ' + esc(l.trainee.ext) : ''} · ${l.handover ? '↪ transferring the caller to them…' : l.consult ? (l.status === 'live' ? `🗣 ${esc(t.trainee.name)} is telling them about the caller (warm transfer) · you hear hold music` : `↪ ${esc(t.trainee.name)} is warm-transferring the caller to them: ringing…`) : l.status === 'ringing' ? 'ringing…' : l.status === 'connecting' ? 'connecting…' : 'merged in'}${l.held ? ' · on hold' : ''}${l.muted ? ' · muted' : ''}${l.lost ? ' · reconnecting' : ''}</div></div>
        <button class="btn btn-sm" data-drop="${esc(l.callId)}" title="Take them off the call">⏏ Drop</button></div>`).join('')}
      <p class="small muted" style="margin:8px 0 0">Everyone hears everyone: your voice goes to all of them, and their voices to each other. The recording has every voice in it.</p></div>`;
  }

  /* ---------- the call ---------- */
  // The trainee on the dialer, or why there's nobody to ring.
  function dialTarget() {
    if (pick.dial) syncDial();
    if (pick.traineeId) return null;
    const d = dialed();
    return !d ? 'Dial the trainee\'s extension, or pick them on the switchboard.'
      : d.kind === 'offline' ? `${d.t.name}'s phone isn't open: they open ☎ LSH CommX from the Portal to take calls.`
        : d.kind === 'trainer' ? `Ext ${pick.dial} is ${d.desk.name}'s trainer line. Trainers ring trainees, not each other.`
          : d.kind === 'dir' ? `Ext ${pick.dial} is ${d.dir.name}, in the firm's directory. Trainees' desks are 7001 and up.`
            : `No trainee answers at ext ${pick.dial}.`;
  }

  /* ---------- 🤖 AI calls: the AI plays the caller ----------
     The trainee's phone rings like any call; the AI plays the call picked under the dialer (or a random one on the
     line); the trainee's browser runs the conversation. Several can run at once: each shows in 🤖 AI calls, where the
     trainer follows the transcript and note live, can end it, and opens the AI's review afterwards. */
  C.ai = new Map();
  function aiRing() {
    if (!App.cfg.features.ai) return U.toast('AI callers need the Gemini keys (see ⚙️ Setup).', 'error');
    const why = dialTarget(); if (why) return U.toast(why, 'error');
    const s = App.scen[pick.scenarioId];
    if (s && s.ai === false) return U.toast(`"${s.title}" is live-only: the AI can't play it. Pick another call, or ring it yourself.`, 'error');
    App.board.send({ t: 'ai-ring', traineeId: pick.traineeId, scenarioId: pick.scenarioId || '', track: pick.track, graded: gradedPick(), voice: pick.voice || '' });
    U.toast(`🤖 Ringing ${(dialed() || {}).t ? dialed().t.name : 'the trainee'} with an AI caller${s ? ': ' + s.title : ' (a random ' + App.cfg.tracks[pick.track].label + ' call)'}.`, 'ok');
    pick.dial = ''; syncDial(); renderDialer(); renderRoster();
  }

  /* 🎭 AI caller setup: the trainer chooses which calls the AI may play (one, a few for it to draw
     from, or any call on the line), the voice it speaks with, whether the calls are graded, and which
     trainees to ring — several at once, each getting a call drawn from the chosen set. */
  function aiSetup() {
    if (!App.cfg.features.ai) return U.toast('AI callers need the Gemini keys (see ⚙️ Setup).', 'error');
    const online = (App.presence.trainees || []).filter((x) => !x.call);
    const chosen = new Set(pick.aiPool);
    const who = new Set(pick.traineeId ? [pick.traineeId] : []);
    let track = pick.track, prog = '';
    const body = () => {
      const list = App.cfg.scenarios.filter((x) => x.track === track && x.ai !== false && (!prog || !x.program || x.program === prog));
      return `<div class="ai-setup">
        <h4>🎚 The caller's voice</h4>
        <select class="input" id="asVoice">${App.voiceOptions(pick.voice)}</select>
        <h4>🎭 The calls the AI may play</h4>
        <div class="pill-tabs" id="asProg" style="margin-bottom:6px">${[{ k: '', icon: '🗂', short: 'Every program' }].concat(App.cfg.programs || []).map((p) => `<button data-asprog="${p.k}" class="${p.k === prog ? 'on' : ''}">${p.icon} ${esc(p.short)}</button>`).join('')}</div>
        <div class="pill-tabs" id="asTrack">${Object.entries(App.cfg.tracks).map(([k, x]) => `<button data-astrack="${k}" class="${k === track ? 'on' : ''}">${x.icon} ${esc(x.label)}</button>`).join('')}</div>
        <p class="small muted">Tick the calls to draw from. With none ticked, the AI plays any call on the ${esc(lineOf(track).label)}${prog ? ' for the program picked' : ''}. Each trainee gets one call drawn from what you tick.</p>
        <div class="pick-list" id="asScens">${list.map((x) => `<label class="pick ${chosen.has(x.id) ? 'on' : ''}"><input type="checkbox" data-asid="${esc(x.id)}" ${chosen.has(x.id) ? 'checked' : ''}>
          <span><b>${esc(x.title)}</b><br><span class="small muted">${esc(x.caller.name)} · ${esc(x.level)}${x.caseId ? ' · ' + esc(x.caseId) : ''}</span></span></label>`).join('') || '<div class="empty small">No call on this line can be played by the AI.</div>'}</div>
        <div class="row" style="margin:8px 0"><button class="btn btn-sm" data-asall="1">Tick all ${list.length}</button><button class="btn btn-sm" data-asnone="1">Clear</button></div>
        <h4>👥 Who to ring</h4>
        <div class="pick-list" id="asWho">${online.map((x) => `<label class="pick ${who.has(x.id) ? 'on' : ''}"><input type="checkbox" data-aswho="${esc(x.id)}" ${who.has(x.id) ? 'checked' : ''}>
          <span><b>${esc(x.name)}</b><br><span class="small muted">${esc(x.batch)}${x.ext ? ' · ext ' + esc(x.ext) : ''} · ${x.status === 'available' ? 'available' : 'away'}${x.hand ? ' · ✋ asked for a call' : ''}</span></span></label>`).join('') || '<div class="empty small">Nobody is free: trainees open 📞 My phone to take calls.</div>'}</div>
        <div class="row" style="margin:8px 0"><button class="btn btn-sm" data-aswhoall="1">Everyone free</button>
          <span class="spacer"></span><label class="check small"><input type="checkbox" id="asGraded" ${gradedPick() ? 'checked' : ''}> 📋 Graded mock calls</label></div>
      </div>`;
    };
    const m = App.modal({ deck: true, title: '🎭 Send AI callers', wide: true, body: body(),
      foot: '<button class="btn btn-primary" data-assend="1">🤖 Ring them</button><button class="btn" data-x>Cancel</button>' });
    const redraw = () => { U.$('.modal-body', m.el).innerHTML = body(); };
    m.el.addEventListener('change', (e) => {
      const s = e.target.dataset.asid, w = e.target.dataset.aswho;
      if (s) { if (e.target.checked) chosen.add(s); else chosen.delete(s); e.target.closest('.pick').classList.toggle('on', e.target.checked); }
      if (w) { if (e.target.checked) who.add(w); else who.delete(w); e.target.closest('.pick').classList.toggle('on', e.target.checked); }
      if (e.target.id === 'asVoice') pick.voice = e.target.value;
    });
    m.el.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-astrack]');
      if (tb) { track = tb.dataset.astrack; redraw(); return; }
      const pb = e.target.closest('[data-asprog]');
      if (pb) { prog = pb.dataset.asprog; redraw(); return; }
      if (e.target.closest('[data-asall]')) { App.cfg.scenarios.filter((x) => x.track === track && x.ai !== false && (!prog || !x.program || x.program === prog)).forEach((x) => chosen.add(x.id)); redraw(); return; }
      if (e.target.closest('[data-asnone]')) { chosen.clear(); redraw(); return; }
      if (e.target.closest('[data-aswhoall]')) { online.forEach((x) => who.add(x.id)); redraw(); return; }
      if (!e.target.closest('[data-assend]')) return;
      if (!who.size) return U.toast('Tick at least one trainee to ring.', 'error');
      const graded = !!U.$('#asGraded', m.el).checked;
      pick.graded = graded; try { localStorage.setItem('mcv_graded', graded ? '1' : '0'); } catch (err) {}
      pick.aiPool = [...chosen]; pick.voice = U.$('#asVoice', m.el).value;
      // none ticked: any call on the line, or with a program picked, any of that program's calls on it
      const ids = chosen.size || !prog ? [...chosen] : App.cfg.scenarios.filter((x) => x.track === track && x.ai !== false && (!x.program || x.program === prog)).map((x) => x.id);
      [...who].forEach((traineeId) => App.board.send({ t: 'ai-ring', traineeId, scenarioIds: ids, track, graded, voice: pick.voice }));
      U.toast(`🤖 Ringing ${who.size} trainee${who.size > 1 ? 's' : ''} with an AI caller${ids.length === 1 ? ': ' + App.scen[ids[0]].title : ids.length ? ' from ' + ids.length + ' calls' : ' (any ' + App.cfg.tracks[track].label + ' call)'}.`, 'ok');
      m.close();
      renderDialer();
    });
  }
  function aiUpsert(c) {
    const cur = C.ai.get(c.callId) || { lines: [] };
    C.ai.set(c.callId, Object.assign(cur, c));
    renderAiCalls(); if (C.follow === c.callId) renderFollow();
  }
  const aiLabel = (c) => c.status === 'ringing' ? `<span class="badge orange">Ringing</span>`
    : c.status === 'live' ? `<span class="badge green">On the call <span data-since="${c.answeredAt}">${U.since(c.answeredAt)}</span></span>`
      : c.status === 'missed' ? '<span class="badge red">Missed</span>' : c.status === 'declined' ? '<span class="badge red">Declined</span>' : c.status === 'cancelled' ? '<span class="badge">Busy</span>'
        : c.score != null ? `<span class="badge blue">🤖 ${c.score}%</span>` : c.grade === 'failed' ? '<span class="badge red">AI couldn\'t review</span>' : '<span class="badge amber">Ended · AI reviewing</span>';
  // 🤖 The AI calls on the line, the ones that ended and their scores: beside the call to play.
  function renderAiCalls() {
    const box = U.$('#aiBox'); if (!box) return;
    if (!U.$('#aiCalls', box)) box.innerHTML = '<div class="card" id="aiCalls"></div>';
    const el = U.$('#aiCalls', box); if (!el) return;
    const list = [...C.ai.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
    el.innerHTML = `${list.length ? '' : `<div class="empty">${App.cfg.features.ai ? 'No AI calls yet. <b>🎭 Send AI callers…</b> rings one or several trainees with an AI caller.' : 'AI callers need the Gemini keys (see ⚙️ Setup).'}</div>`}
      ${list.map((c) => `<div class="aic"><div class="aic-who"><div class="nm">${esc(c.traineeName)} ${aiLabel(c)}</div><div class="bt">${esc(c.title)}${c.voice ? ' · 🎚 ' + esc(c.voice) : ''}${c.graded ? ' · 📋 graded' : ''}</div></div>
        ${['ringing', 'live'].includes(c.status) ? `<button class="btn btn-sm" data-aifollow="${esc(c.callId)}">👂 Follow</button><button class="btn btn-sm" data-aistop="${esc(c.callId)}" title="End this AI call">⏹</button>`
          : c.status === 'ended' ? `<a class="btn btn-sm" href="#/call/${esc(c.callId)}">📋 Review</a>` : ''}</div>`).join('')}`;
  }
  // 👂 Follow: the call's transcript and the trainee's note, live.
  function renderFollow() {
    const c = C.ai.get(C.follow), box = U.$('#aiFollow'); if (!c || !box) return;
    const form = App.formFor(c.track), n = c.note || {};
    box.innerHTML = `<p class="small">${aiLabel(c)} · ${esc(c.title)}</p>
      <div class="grid2"><div><h4>💬 What's being said</h4><div class="transcript" style="max-height:340px">${c.lines.map((l) => `<div class="tl ${l.who}"><b>${l.who === 'caller' ? 'AI caller' : esc(c.traineeName)}</b>${esc(l.text)}</div>`).join('') || '<div class="empty small">Nothing yet.</div>'}</div></div>
      <div><h4>📝 ${esc(form.title)}</h4><div class="live-note">${form.fields.filter((f) => n[f.k]).map((f) => `<div class="ln"><b>${esc(f.label)}</b><span>${esc(n[f.k])}</span></div>`).join('') || '<div class="empty small">Nothing typed yet.</div>'}</div></div></div>
      ${c.status === 'ended' ? `<p style="margin-top:10px"><a class="btn btn-primary" href="#/call/${esc(c.callId)}">📋 Open the call and the AI's review</a></p>` : ''}`;
    const t = U.$('.transcript', box); if (t) t.scrollTop = t.scrollHeight;
  }
  function aiFollow(id) {
    C.follow = id;
    const m = App.modal({ deck: true, title: '👂 Following an AI call', wide: true, body: '<div id="aiFollow"></div>', onClose: () => { C.follow = null; } });
    m.el.addEventListener('click', (e) => { if (e.target.closest('a[href^="#/call/"]')) m.close(); });
    renderFollow();
  }
  C.loadAi = async function () {
    try { (await API.post('/api/ai/assigned')).calls.forEach((c) => aiUpsert(c)); } catch (e) { /* the list fills as calls come in */ }
  };

  async function ring() {
    if (active(App.t)) return U.toast('Hang up the current call first.', 'error');
    if (C.ringSent && Date.now() - C.ringSent < 5000) return;   // already ringing out
    if (!pick.dial && !pick.traineeId && C.lastDial) { setDial(C.lastDial); return; }   // 📞 on an empty screen: the last number (redial)
    const why = dialTarget(); if (why) return U.toast(why, 'error');
    // No call picked: an open call (no script) on the line chosen on the dialer.
    if (pick.scenarioId && !App.scen[pick.scenarioId]) pick.scenarioId = '';
    C.ringSent = Date.now();
    if (pick.dial) C.lastDial = pick.dial;
    try { await VoIP.Mic.open(); } catch (e) { C.ringSent = 0; return U.toast(e.message, 'error'); }
    VoIP.ice();   // warm up the TURN credentials
    App.t = null;
    const graded = gradedPick();
    App.board.send({ t: 'ring', traineeId: pick.traineeId, scenarioId: pick.scenarioId || '', track: pick.track, graded, record: (pick.record || graded) && App.cfg.features.recordings, withhold: pick.withhold, staff: pick.staff });
  }

  async function connect(t, gen) {
    let stream;
    try { stream = await VoIP.Mic.open(); } catch (e) { U.toast(e.message, 'error'); return; }
    const servers = await VoIP.ice();
    if (App.t !== t) return;
    if (t.rtc) t.rtc.close();
    t.rtc = new VoIP.RtcCall({
      board: App.board, callId: t.callId, offerer: true, iceServers: servers, stream, gen,
      onRemote: (s) => {
        const a = remote(); a.srcObject = s; a.volume = App.volume; VoIP.playAudio(a);
        C.syncAudio();
        if (t.record) { if (!t.rec) { try { t.rec = new VoIP.Recorder([stream, s]); } catch (e) { console.warn(e); } } else t.rec.add(s); }
        confSync();
      },
      onState: (st) => {
        if (App.t !== t) return;
        t.net = st;
        if (st === 'connected' && t.status === 'connecting') { t.status = 'live'; render(); }
        renderDialer();
      },
      onQuality: (q) => { if (App.t === t) { t.quality = q; renderDialBadges(); } }
    });
    t.rtc.start();
    clearTimeout(t.slowTimer);
    t.slowTimer = setTimeout(() => { if (App.t === t && t.status === 'connecting') { t.slow = true; renderDialer(); } }, 12000);
  }

  function hangup() {
    const t = App.t; if (!t) return;
    legsClose();
    if (t.status === 'ringing') App.board.send({ t: 'cancel', callId: t.callId });
    else App.board.send({ t: 'hangup', callId: t.callId });
    endCall({ by: 'trainer', reason: t.status === 'ringing' ? 'cancelled' : 'hangup', status: t.status === 'ringing' ? 'cancelled' : 'ended' });
  }

  async function endCall(m) {
    const t = App.t; if (!t || t.status === 'ended') return;
    Sounds.stop();
    legsClose();
    clearTimeout(t.slowTimer); clearTimeout(t.retryTimer);
    if (App.ownCall() === t.callId) App.ownCall(null);
    const answered = t.status !== 'ringing' && t.answeredAt;
    if (t.rtc) { t.rtc.close(); t.rtc = null; }
    remote().srcObject = null;
    VoIP.Mic.close();
    if (!answered) {
      U.toast(m.reason === 'busy' ? `${t.trainee.name} is on a practice call with the AI caller; they were told you rang.` : m.status === 'declined' || m.reason === 'declined' ? `${t.trainee.name} declined the call.` : m.reason === 'no-answer' ? `${t.trainee.name} didn't answer (missed call).` : 'Call cancelled.', m.reason === 'cancelled' ? '' : 'error');
      App.t = null; render(); App.onCallBar();
      return;
    }
    t.status = 'ended'; t.endedAt = Date.now();
    t.endNote = m.reason === 'transferred' ? `The trainee transferred the call to ${t.transfer ? t.transfer.to : 'an extension'}` : m.reason === 'disconnected' ? 'The line dropped' : m.by === 'trainee' ? 'The trainee hung up' : m.by === 'trainer' ? 'You hung up' : '';
    Sounds.endTone();
    render(); App.onCallBar();
    if (t.rec) {
      t.upload = 'saving'; renderEnded();
      try {
        const { blob, type, durMs } = await t.rec.stop();
        t.rec = null;
        if (blob.size < 2000) throw new Error('The recording was empty.');
        await API.postBlob(`/api/recording/put?id=${encodeURIComponent(t.callId)}&dur=${durMs}`, blob, type);
        // The copy the AI grades from (8 kHz WAV) and the dead air measured in it.
        t.upload = 'prep'; if (App.t === t) renderEnded();
        try { t.deadAir = (await VoIP.uploadForGrading(t.callId, blob)).deadAir; } catch (e) { t.gradeCopyError = e.message; }
        t.upload = 'done';
      } catch (e) { t.upload = 'failed'; t.uploadError = e.message; }
      if (App.t === t) renderEnded();
    }
  }

  function toggleMute() {
    const t = App.t; if (!t || t.status !== 'live') return;
    t.muted = !t.muted;
    const tr = VoIP.Mic.track(); if (tr) tr.enabled = !t.muted;
    App.board.send({ t: 'mute', callId: t.callId, on: t.muted });
    renderDialer();
  }
  function toggleCoach() {
    const t = App.t; if (!t || t.status !== 'live') return;
    t.coaching = !t.coaching;
    App.board.send({ t: 'timeout', callId: t.callId, on: t.coaching });
    renderDialer();
  }
  function transferResult(result) {
    const t = App.t; if (!t || !t.transfer) return;
    t.transfer.result = result;
    App.board.send({ t: 'transfer-result', callId: t.callId, result });
    renderTransfer();
  }
  function tick(i, on) {
    const t = App.t; if (!t) return;
    const s = new Set(t.ticks || []);
    if (on) s.add(i); else s.delete(i);
    t.ticks = [...s].sort((a, b) => a - b);
    App.board.send({ t: 'ticks', callId: t.callId, ticks: t.ticks });
  }

  /* ---------- rendering ---------- */
  function render() {
    if (App.route.name !== 'console') { App.onCallBar(); return; }
    renderRoster();
    renderStage();
  }
  C.render = render;

  /* ☎ The switchboard, beside the dialer and part of it: the trainer's own line, the other trainers
     who are on, and every phone that's open by batch — with how the next call is placed at its foot. */
  const ONLINE_INLINE = 4;   // more trainees online than this: they go in the 👥 dropdown
  /* 👥 The dropdown's list fits on the screen: it opens downwards into the room below its row, or upwards when there's
     more room above (a laptop, the row low on the screen), and scrolls inside itself, never off the foot of the page. */
  function placePop(o) {
    const list = o && o.open && o.querySelector('.off-list'); if (!list) return;
    const r = o.querySelector('summary').getBoundingClientRect(), pad = 12;
    const below = innerHeight - r.bottom - pad, above = r.top - 80 - pad;   // 80: the top bar
    const up = below < 300 && above > below;
    o.classList.toggle('up', up);
    list.style.maxHeight = Math.max(160, Math.min(460, up ? above : below)) + 'px';
  }
  window.addEventListener('resize', () => placePop(document.getElementById('onPop')));
  window.addEventListener('scroll', () => placePop(document.getElementById('onPop')), { passive: true });
  function renderRoster() {
    const side = U.$('#sideL'); if (!side) return;
    if (!U.$('#roster', side)) {
      side.innerHTML = `<div class="side-brand"><img src="lsh-logo-light.svg?v=2026.11.27-2" alt="Legal Support Help" width="646" height="397">
        <div class="sb-sub">LSH CommX · Switchboard</div></div><div class="card roster" id="roster"></div>`;
    }
    const el = U.$('#roster', side); if (!el) return;
    const all = (App.presence.trainees || []).slice();
    const batches = [...new Set([...all.map((x) => x.batch), ...(C.roster || []).map((x) => x.batch)].filter(Boolean))].sort();
    const shown = all.filter((x) => !pick.batch || x.batch === pick.batch).sort((a, b) => (b.hand - a.hand) || (a.handAt - b.handAt) || (a.status === 'available' ? -1 : 1) - (b.status === 'available' ? -1 : 1) || a.name.localeCompare(b.name));
    const online = new Set(all.map((x) => x.id));
    const offline = (C.roster || []).filter((x) => !online.has(x.id) && !x.archived && (!pick.batch || x.batch === pick.batch));
    const hands = all.filter((x) => x.hand).length;
    const desks = (App.desks || []).filter((d) => d.name !== App.me.name);
    // 👥 A long batch: the trainees online go in a dropdown (the one picked stays in sight), so the board never grows past the dialer.
    const row = (x) => `<div class="tr ${x.id === pick.traineeId ? 'sel' : ''}" data-tid="${esc(x.id)}">
          <span class="led ${x.call ? 'ringing' : x.status}"></span>
          <div style="flex:1;min-width:0"><div class="nm">${esc(x.name)} ${x.hand ? '<span class="hand-wave" title="Asked for a mock call">✋</span>' : ''}</div><div class="bt">${esc(x.batch)}${x.ext ? ` · ext <span class="mono">${esc(x.ext)}</span>` : ''} · ${x.call ? 'on a call' : x.status === 'available' ? 'available' : 'away'}${x.tabs > 1 ? ` · ${x.tabs} tabs` : ''}</div></div>
          ${x.cms ? `<button class="btn btn-sm ${C.watching && C.watching.id === x.id ? 'btn-orange' : ''}" data-cmswatch="${esc(x.id)}" title="${esc(x.name)} has LSH CaseWorX open: watch their screen under the dialer">👁</button>` : ''}
          <button class="btn btn-sm ${x.call ? '' : 'btn-green'}" data-ring="${esc(x.id)}" ${x.call || active(App.t) ? 'disabled' : ''}>📞</button></div>`;
    const sel = shown.find((x) => x.id === pick.traineeId) || null;
    const avail = shown.filter((x) => !x.call && x.status === 'available').length;
    el.innerHTML = `<div class="card-head"><h3>☎ Switchboard</h3><span class="spacer"></span><span class="badge green">${all.length} online</span>${hands ? `<span class="badge orange">✋ ${hands}</span>` : ''}</div>
      <div class="my-line"><div class="small muted">My trainer line</div><div class="nm">🎓 ${esc(App.me.name)}</div>
        <div class="bt">${App.myExt ? `ext <span class="mono">${esc(App.myExt)}</span> · ` : ''}${active(App.t) ? 'on a call' : 'free'}</div></div>
      ${desks.length ? `<div class="side-h small muted">Other trainers on</div>${desks.map((d) => `<div class="tr" style="cursor:default"><span class="led ${d.call ? 'ringing' : 'available'}"></span>
        <div style="flex:1;min-width:0"><div class="nm">🎓 ${esc(d.name)}</div><div class="bt">${d.ext ? `ext <span class="mono">${esc(d.ext)}</span> · ` : ''}${d.call ? 'on a call' : 'free'}</div></div></div>`).join('')}` : ''}
      <div class="side-h small muted">Trainees</div>
      <select class="input" id="batchSel" style="margin-bottom:10px"><option value="">All batches</option>${batches.map((b) => `<option ${b === pick.batch ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>
      ${!shown.length ? '<div class="empty small">Nobody is online. Trainees open <b>📞 My phone</b> to take calls.</div>'
        : shown.length <= ONLINE_INLINE ? shown.map(row).join('')
        : `${sel ? row(sel) : ''}<details class="off-pop on-pop" id="onPop" ${C.onOpen ? 'open' : ''}><summary class="on-sum" title="Everyone online: pick a trainee, or 📞 ring them"><span class="on-txt"><b>👥 ${shown.length} online</b><span class="on-sub">${avail} available${hands ? ` · ✋ ${hands} waiting` : ''}</span></span><span class="caret">▾</span></summary><div class="off-list">${shown.map(row).join('')}</div></details>`}
      ${offline.length ? `<details class="off-pop" id="offPop" ${C.offOpen ? 'open' : ''}><summary class="small muted" style="cursor:pointer">${offline.length} offline</summary><div class="off-list">${offline.map((x) => `<div class="tr" style="cursor:default"><span class="led"></span><div><div class="nm" style="font-weight:500">${esc(x.name)}</div><div class="bt">${esc(x.batch)}${x.ext ? ` · ext <span class="mono">${esc(x.ext)}</span>` : ''}${x.last_seen ? ' · seen ' + U.when(x.last_seen) : ''}</div></div></div>`).join('')}</div></details>` : ''}
      ${optionsHTML()}`;
    const off = U.$('#offPop', el);
    if (off) off.addEventListener('toggle', () => { C.offOpen = off.open; });
    const onp = U.$('#onPop', el);
    if (onp) { onp.addEventListener('toggle', () => { C.onOpen = onp.open; placePop(onp); }); if (onp.open) placePop(onp); }
    matchHeights();
  }

  /* How the next call is placed, on the dialer's own keys: graded, recorded, caller ID withheld, the AI
     callers and the Class view — with ☎ Switchboard, which folds the board out beside the dialer, and
     🎭 Call to play, which opens the Scenario Picker on the next screen. The main screen is the dialer
     and nothing else, so everything the trainer needs to place a call is a key on it. */
  function optionsHTML() {
    const onCall = active(App.t);
    const graded = gradedPick(), recOk = App.cfg.features.recordings, rec = (pick.record || graded) && recOk;
    const s = App.scen[pick.scenarioId];
    return `<div class="board-opts">
      <div class="side-h small muted">How the next call is placed</div>
      <div class="soft-keys">
        <label class="soft ${graded ? 'on' : ''} ${onCall ? 'dis' : ''}" title="Graded mock calls are recorded, autograded on the program's Mock Calls Metrics, and listed in 📋 Graded calls"><input type="checkbox" id="pkGraded" ${graded ? 'checked' : ''} ${onCall ? 'disabled' : ''}><i class="dot"></i>📋 Graded</label>
        <label class="soft ${rec ? 'on' : ''} ${recOk && !graded && !onCall ? '' : 'dis'}" title="${recOk ? (graded ? 'Graded calls are always recorded' : 'Record the call (both voices) for the review') : 'Recordings aren\'t set up on this site'}"><input type="checkbox" id="pkRec" ${rec ? 'checked' : ''} ${recOk && !graded && !onCall ? '' : 'disabled'}><i class="dot"></i>Record</label>
        <label class="soft ${pick.withhold ? 'on' : ''} ${onCall ? 'dis' : ''}" title="The trainee's phone shows PRIVATE CALLER instead of the caller ID"><input type="checkbox" id="pkHide" ${pick.withhold ? 'checked' : ''} ${onCall ? 'disabled' : ''}><i class="dot"></i>🙈 Hide ID</label>
        <label class="soft wide ${pick.staff ? 'on' : ''} ${onCall ? 'dis' : ''}" title="When the trainee transfers the caller, someone at the extension picks up (an AI staff member, by voice on the trainee's phone) and hears the trainee announce the caller. Off: you answer as the extension."><input type="checkbox" id="pkStaff" ${pick.staff ? 'checked' : ''} ${onCall ? 'disabled' : ''}><i class="dot"></i>🧑‍💼 Staff answer transfers</label>
      </div>
      <div class="dev-btns">
        <button type="button" class="dev-btn ai" data-act="airing" title="Ring the trainee on the dialer with an AI caller: the AI plays the call picked, you follow it live, and the AI reviews it" ${App.cfg.features.ai ? '' : 'disabled'}>🤖 AI caller</button>
        <button type="button" class="dev-btn" data-act="aisetup" title="Choose the calls the AI may play, the voice it speaks with, and the trainees to ring (several at once)" ${App.cfg.features.ai ? '' : 'disabled'}>🎭 Choose…</button>
        <button type="button" class="dev-btn wide" data-act="playpick" title="The Scenario Picker, in a tab of its own: the calls you can play, and ＋ write your own. The Console stays where it is" ${onCall ? 'disabled' : ''}>🎭 ${s ? 'Call to play: ' + esc(s.title) : 'Call to play…'}</button>
        <button type="button" class="dev-btn wide ${C.classOn() ? 'on' : ''}" data-act="classview" title="A tab to present in Google Meet: the trainee's side of the call and their note, no script">📺 ${C.classOn() ? 'Class view on' : C.classWin && !C.classWin.closed ? 'Class view: 🔇 audio off' : 'Class view'}</button>
      </div></div>`;
  }

  /* ☎ The board and the dialer are one piece: the board's case reaches down to
     the foot of the phone however short the batch is, and simply grows past it when the batch is long.
     Measured once, the board would go stale the moment anything reflowed the phone (a web font arriving
     and rewrapping its text, the window resizing, a key appearing or going), so it follows the dialer. */
  let deckWatch = null;
  function fitBoard() {
    const card = U.$('#sideL .roster'), dialer = U.$('#dialer'), brand = U.$('#sideL .side-brand');
    if (!card || !dialer) return;
    if (window.innerWidth <= 1140) { card.style.minHeight = ''; return; }
    const want = dialer.getBoundingClientRect().height - (brand ? brand.getBoundingClientRect().height : 0);
    const h = Math.max(Math.round(want), 420) + 'px';
    if (card.style.minHeight !== h) card.style.minHeight = h;
  }
  function matchHeights() {
    requestAnimationFrame(() => {
      fitBoard();
      const dialer = U.$('#dialer'), brand = U.$('#sideL .side-brand');
      if (!dialer || !window.ResizeObserver) return;
      if (deckWatch) deckWatch.disconnect();
      deckWatch = new ResizeObserver(() => fitBoard());
      deckWatch.observe(dialer);
      if (brand) deckWatch.observe(brand);
    });
  }
  window.addEventListener('resize', () => { if (App.route.name === 'console') fitBoard(); });
  // the offline pop-out closes like a menu: a click anywhere else, or Esc
  // (and so does 👥 the online dropdown: also once a trainee in it is picked or rung)
  const pops = [['offPop', 'offOpen'], ['onPop', 'onOpen']];
  document.addEventListener('click', (e) => pops.forEach(([id, k]) => {
    const o = document.getElementById(id); if (!o || !o.open) return;
    if (!o.contains(e.target) || (id === 'onPop' && e.target.closest('.off-list [data-tid]'))) { o.open = false; C[k] = false; }
  }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') pops.forEach(([id, k]) => { const o = document.getElementById(id); if (o && o.open) { o.open = false; C[k] = false; } }); });
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (App.route.name === 'console') fitBoard(); }); } catch (e) {}

  /* The stage. Before a call the main screen is ☎ the dialer and nothing else: the call to play is on the
     Scenario Picker (the next screen) and shows on the dialer's own screen. During a call the dialer is
     joined by what the trainer needs to play the caller — the script, the checklist and the trainee's note
     live — and after it by the link to the scorecard. */
  function renderStage() {
    const el = U.$('#stage'); if (!el) return;
    const t = App.t;
    if (t && t.status === 'elsewhere') {
      el.innerHTML = `<div class="card warn-box"><h3>📞 You're on a call in another tab</h3><p>With <b>${esc(t.trainee.name)}</b>: ${esc(t.scenario.title)}. Keep using that tab, or move the call here.</p>
        <button class="btn btn-green" data-act="takehere">📞 Take the call here</button></div>`;
      return;
    }
    /* Built once and kept (the trainee's LSH CaseWorX frame in it would reload if it were redrawn): the dialer, and
       beside it a column with the call's cards (#dialSide, redrawn) and the trainee's LSH CaseWorX (#cmsWatch, kept). */
    if (!U.$('#dialSide', el) || !U.$('#cmsWatch', el)) {
      el.innerHTML = `<div class="dial-stage" id="dialStage"><div class="device dialer" id="dialer"></div><div class="dial-col" id="dialCol"><div class="dial-side" id="dialSide"></div><div class="cms-split card hidden" id="cmsWatch"></div></div></div>`;
    }
    U.$('#dialStage', el).classList.toggle('solo', !t);
    syncWatch();
    if (!t) { U.$('#dialSide', el).innerHTML = ''; renderDialer(); return; }
    const side = U.$('#dialSide');
    if (t.status === 'ended') { renderEndedSide(side); renderDialer(); return; }
    const s = t.scenario;
    const scriptCard = s.open ? `<div class="card script-card">
        <div class="card-head"><h3>🎙 Open call: no script</h3><span class="spacer"></span>${App.trackBadge(s.track)}</div>
        <p>Play any caller you like. The trainee sees <b class="mono">${esc(t.callerId.name)} ${esc(t.callerId.number)}</b> on the ${esc(t.lineLabel)} and takes the ${esc(App.formFor(s.track).title.toLowerCase())}.</p>
        <p class="small muted">${esc(s.hidden)}</p>
        <div class="field" style="margin-top:10px"><label class="f">📁 Play a client on file: open a case file</label><select class="input" id="ocCase"><option value="">Choose a case…</option>${Object.values(App.cfg.cases).map((x) => `<option value="${esc(x.id)}">${esc(x.id)} · ${esc(x.name)}</option>`).join('')}</select></div>
        <pre class="case hidden" id="ocCaseText"></pre>
        <p class="small muted">The AI grades an open call on the line's Mock Calls Metrics (there's no checklist).</p>
      </div>` : null;
    side.innerHTML = `<div id="xfer"></div><div id="caseBox"></div><div id="confBox"></div>
      ${scriptCard || `<div class="card script-card">
        <div class="card-head"><h3>🎭 You are the caller</h3><span class="spacer"></span>${App.trackBadge(s.track)}${App.levelBadge(s.level)}</div>
        <h2 style="margin-bottom:2px">${esc(s.caller.name)}</h2>
        <div class="muted small">${esc(s.caller.role)} · caller ID the trainee sees: <b class="mono">${esc(t.callerId.name)} ${esc(t.callerId.number)}</b> on the ${esc(t.lineLabel)}</div>
        <div class="small muted" style="margin-top:10px">Open with:</div>
        <div class="opening">${esc(s.opening)}</div>
        ${s.dir === 'out' ? '<p class="note-box small">📤 In LSH CaseWorX the trainee places this call: you are the person they phoned. When they pick up, answer with the line above and let them say why they called.</p>' : ''}
        <h4>What you know and how you act</h4>
        <div class="persona">${esc(s.hidden)}</div>
        <h4 style="margin-top:12px">The situation</h4>
        <p class="small">${esc(s.facts)}</p>
        ${(s.unavailable || []).length ? `<p class="small">🚫 Not available for transfers: ${s.unavailable.map((x) => { const d = App.dirEntry(x); return d ? `<b>${esc(d.name)}</b> (${esc(x)})` : esc(x); }).join(', ')}</p>` : ''}
        ${s.caseId ? `<details><summary class="small" style="cursor:pointer">📁 Case file ${esc(s.caseId)}${(s.hideCases || []).includes(s.caseId) ? ' (not on file for the trainee: a first call)' : ''}</summary><pre class="case">${esc((App.cfg.cases[s.caseId] || {}).text || '')}</pre></details>` : ''}
      </div>`}
      <div class="live-cols">
        <div class="card">
          <div class="card-head"><h3>✅ Live checklist</h3><span class="spacer"></span><span class="small muted">Tick as it happens</span></div>
          <div id="goals">${(s.goals || []).length ? '' : '<div class="empty small">No checklist on an open call.</div>'}${(s.goals || []).map((g, i) => `<label class="goal ${(t.ticks || []).includes(i) ? 'done' : ''}"><input type="checkbox" data-goal="${i}" ${(t.ticks || []).includes(i) ? 'checked' : ''}><span>${esc(g)}</span></label>`).join('')}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>📝 The trainee's note</h3><span class="spacer"></span><span class="small muted">Live</span></div>
          <div class="live-note" id="liveNote"></div>
        </div>
      </div>`;
    renderDialer(); renderTransfer(); renderCase(); renderConf(); renderLiveNote();
    if (App.mockMode() === 'calendar') { if (t.trainee && t.status !== 'ended') watchCal(t.trainee, true); }   // 📅 Calendaring: their calendar beside the dialer
    else if (t.traineeCms) C.autoWatch(t.trainee, true);   // after a reload: the trainee already has LSH CaseWorX open
  }

  /* 👁 Where the trainee's LSH CaseWorX shows: beside the dialer, in the column the call's cards use (#dialCol). On a call
     the caller's script and the checklist and note step aside for it (a transfer waiting for the trainer, and the
     case file the trainee chose, stay on top); 🎭 Script brings them back with LSH CaseWorX folded to its bar, still
     loaded, and 👁 Their LSH CaseWorX goes back to it. With no call the dialer and LSH CaseWorX stand side by side. */
  function syncWatch() {
    const stage = U.$('#dialStage'), col = U.$('#dialCol'), box = U.$('#cmsWatch'); if (!stage || !col || !box) return;
    const t = App.t, watching = !!box.dataset.who, call = !!(t && t.status !== 'elsewhere');
    stage.classList.toggle('has-watch', watching);
    box.classList.toggle('hidden', !watching);
    col.classList.toggle('watching', watching && call && !C.scriptOn);
    col.classList.toggle('script-on', watching && call && !!C.scriptOn);
    const b = U.$('[data-cmsw="script"]', box);
    if (b) { b.classList.toggle('hidden', !call); b.innerHTML = C.scriptOn ? '👁 Their LSH CaseWorX' : '🎭 Script'; }
    const bc = U.$('[data-calw="script"]', box);
    if (bc) { bc.classList.toggle('hidden', !call); bc.innerHTML = C.scriptOn ? '📅 Their calendar' : '🎭 Script'; }
  }

  /* 👁 A trainee's LSH CaseWorX screen, live, beside the dialer: LSH CaseWorX' own 👁 Watch live (Master Control → Monitoring,
     its live-view.js), opened by a link (?watch=) signed in with this trainer's Portal ticket, as soon as a trainee
     opens LSH CaseWorX (beside their call, in its own tab, on a call or not; their phone tells the switchboard).
     A frame kept beside #stage (the stage redraws, and a redrawn frame reloads). It follows the trainee on the
     trainer's call; otherwise the latest trainee to open LSH CaseWorX. ✕ Close keeps it closed for that trainee
     until they open LSH CaseWorX again; 👁 on a trainee's switchboard row watches them by hand. */
  C.watching = null;          // { id, name, batch } of the trainee being watched
  const closedFor = new Set();   // trainee ids whose watch the trainer closed: kept closed until they open LSH CaseWorX again
  const cmsOf = (id) => (App.presence.trainees || []).find((x) => x.id === id && x.cms) || null;
  // On a call: on this tab, or held in another of the trainer's tabs ('elsewhere').
  const busy = (t) => !!(t && (active(t) || t.status === 'elsewhere'));
  const onCallWith = (id) => !!(busy(App.t) && App.t.trainee && App.t.trainee.id === id);
  async function watchCms(tr, quiet) {
    const box = U.$('#cmsWatch'); if (!box || !tr || !tr.name) return;
    if (App.mockMode() === 'calendar' && busy(App.t)) return;   // (📅 Calendaring: the trainee's calendar is the one beside the dialer)
    const who = tr.name, tid = tr.id || '';
    C.watching = { id: tid, name: who, batch: tr.batch || '' };
    // Already watching them (or opening it): keep the frame, a redrawn frame reloads.
    if (box.dataset.tid === tid && box.dataset.who === who && (box.dataset.loading || (U.$('.cms-frame', box) && U.$('.cms-frame', box).getAttribute('src')))) {
      cmsNote(); syncWatch();
      if (!quiet && !box.dataset.announced) announce(tr);
      return;
    }
    clearInterval(calTimer); delete box.dataset.kind; delete box.dataset.clean;
    box.dataset.who = who; box.dataset.tid = tid; box.dataset.loading = '1'; delete box.dataset.announced;
    box.innerHTML = `<div class="cms-split-head"><b>👁 ${esc(who)}'s LSH CaseWorX, live</b><span class="small muted cms-msg" style="flex:1">Opening LSH CaseWorX' Watch live, signed in as you…</span>${App.zoomHTML()}
        <button class="btn btn-sm" data-cmsw="script" title="The caller's script, the checklist and the note (LSH CaseWorX stays open)">🎭 Script</button><button class="btn btn-sm" data-cmsw="tab" title="Watch in its own browser tab">↗ New tab</button><button class="btn btn-sm" data-cmsw="close">✕ Close</button></div>
      ${App.cmsFrameHTML(who + "'s LSH CaseWorX screen")}`;
    App.grip(box, 'trainer');
    syncWatch();
    const ask = () => API.post('/api/cms-link', { watch: who, watchBatch: tr.batch || '' });
    box.onclick = async (e) => {
      const b = e.target.closest('[data-cmsw]'); if (!b) return;
      if (b.dataset.cmsw === 'close') {
        if (box.dataset.tid) closedFor.add(box.dataset.tid);
        box.innerHTML = ''; ['who', 'tid', 'loading', 'announced', 'authed'].forEach((k) => delete box.dataset[k]);
        C.watching = null; C.scriptOn = false; syncWatch(); renderRoster(); renderDialBadges(); return;
      }
      if (b.dataset.cmsw === 'script') { C.scriptOn = !C.scriptOn; syncWatch(); return; }
      const tab = window.open('', '_blank');
      try { const r = await ask(); if (tab) tab.location = r.url; } catch (err) { if (tab) tab.close(); U.toast(err.message, 'error'); }
    };
    try {
      const r = await ask();
      const f = U.$('.cms-frame', box);
      if (!f || box.dataset.tid !== tid) return;
      f.src = r.url;
      delete box.dataset.loading;
      box.dataset.authed = r.authed ? '1' : '';
      cmsNote();
      if (!quiet) announce(tr);
      renderDialBadges(); renderRoster();
    } catch (err) {
      if (box.dataset.tid !== tid) return;
      const msg = U.$('.cms-msg', box); if (msg) msg.textContent = 'Couldn\'t open LSH CaseWorX: ' + err.message;
      delete box.dataset.loading;   // no link in the frame: the next opening tries again
    }
  }
  /* 📅 Calendaring mode (the top bar's Mode): the trainee on the call, their Google Calendar Sim on the Portal beside the
     dialer — the Portal's trainer view of their calendar (as they save it, with the automated check and the CALENDAR MANAGEMENT
     MOCK CALL scorecard to fill in), signed in as this trainer (/api/cal-link, src/portal.js calendarLink). It reads their
     calendar again every 20 s (⟳ Auto, on by default) and on ↻; 🎭 Script, ↗ New tab and ✕ Close as on the LSH CaseWorX watch. */
  let calTimer = null;
  async function watchCal(tr, quiet) {
    const box = U.$('#cmsWatch'); if (!box || !tr || !tr.name) return;
    const who = tr.name, tid = tr.id || '';
    if (box.dataset.kind === 'cal' && box.dataset.tid === tid && box.dataset.who === who) { syncWatch(); return; }
    if (closedFor.has('cal:' + tid) && quiet) return;
    C.watching = { id: tid, name: who, batch: tr.batch || '' };
    box.dataset.kind = 'cal'; box.dataset.who = who; box.dataset.tid = tid; box.dataset.loading = '1'; delete box.dataset.announced;
    box.innerHTML = `<div class="cms-split-head"><b>📅 ${esc(who)}'s Google Calendar Sim</b><span class="small muted cms-msg" style="flex:1">Opening their calendar on the Training Portal, signed in as you…</span>${App.zoomHTML()}
        <label class="small" title="Read their calendar again every 20 seconds"><input type="checkbox" data-calw="auto" checked> ⟳ Auto</label>
        <button class="btn btn-sm" data-calw="reload" title="Read their calendar again now">↻</button>
        <button class="btn btn-sm" data-calw="script" title="The caller's script, the checklist and the note (the calendar stays open)">🎭 Script</button><button class="btn btn-sm" data-calw="tab" title="Open it in its own browser tab">↗ New tab</button><button class="btn btn-sm" data-calw="close">✕ Close</button></div>
      ${App.cmsFrameHTML(who + "'s Google Calendar Sim")}`;
    App.grip(box, 'trainer');
    syncWatch();
    const ask = () => API.post('/api/cal-link', { watch: who, watchBatch: tr.batch || '' });
    const reload = () => { const f = U.$('.cms-frame', box); if (f && box.dataset.clean) f.src = box.dataset.clean; };
    clearInterval(calTimer);
    calTimer = setInterval(() => { const a = U.$('[data-calw="auto"]', box); if (box.dataset.kind === 'cal' && a && a.checked && !document.hidden) reload(); }, 20000);
    box.onclick = async (e) => {
      const b = e.target.closest('[data-calw]'); if (!b || b.dataset.calw === 'auto') return;
      if (b.dataset.calw === 'close') {
        if (box.dataset.tid) closedFor.add('cal:' + box.dataset.tid);
        clearInterval(calTimer); box.innerHTML = ''; ['who', 'tid', 'loading', 'announced', 'authed', 'kind', 'clean'].forEach((k) => delete box.dataset[k]);
        C.watching = null; C.scriptOn = false; syncWatch(); renderRoster(); renderDialBadges(); return;
      }
      if (b.dataset.calw === 'script') { C.scriptOn = !C.scriptOn; syncWatch(); return; }
      if (b.dataset.calw === 'reload') { reload(); return; }
      const tab = window.open('', '_blank');
      try { const r = await ask(); if (tab) tab.location = r.url; } catch (err) { if (tab) tab.close(); U.toast(err.message, 'error'); }
    };
    try {
      const r = await ask();
      const f = U.$('.cms-frame', box);
      if (!f || box.dataset.tid !== tid || box.dataset.kind !== 'cal') return;
      f.src = r.url;
      // (read again without the ticket: it works once, and the Portal's session it opened is kept)
      try { const u = new URL(r.url); u.searchParams.delete('ticket'); box.dataset.clean = u.toString(); } catch (e2) {}
      delete box.dataset.loading;
      const msg = U.$('.cms-msg', box);
      if (msg) msg.textContent = `${who}'s calendar as they save it, with the automated check and the Calendar Management Mock Call scorecard below it.` + (r.authed ? '' : ' The Portal will ask you to sign in (no Portal secret is set on this site).');
      if (!quiet) U.toast(`📅 ${who}'s Google Calendar Sim is beside your dialer.`);
    } catch (err) {
      if (box.dataset.tid !== tid) return;
      const msg = U.$('.cms-msg', box); if (msg) msg.textContent = 'Couldn\'t open their calendar: ' + err.message;
      delete box.dataset.loading;
    }
  }
  // The top bar's Mode changed: on a call, the pane beside the dialer follows it.
  C.modeChanged = function () {
    const box = U.$('#cmsWatch'), t = App.t; if (!box) return;
    if (box.dataset.who) { clearInterval(calTimer); box.innerHTML = ''; ['who', 'tid', 'loading', 'announced', 'authed', 'kind', 'clean'].forEach((k) => delete box.dataset[k]); C.watching = null; }
    if (busy(t) && t.trainee) { if (App.mockMode() === 'calendar') watchCal(t.trainee); else if (t.traineeCms) watchCms(t.trainee, true); }
    syncWatch();
  };
  // Once per opening: a quiet watch (from presence) still gets its toast when the switchboard's 'cms-open' comes.
  function announce(tr) {
    const box = U.$('#cmsWatch'); if (box) box.dataset.announced = '1';
    U.toast(`👁 ${tr.name} opened LSH CaseWorX: their screen is beside your dialer${onCallWith(tr.id) ? ' (🎭 Script brings the script back)' : ''}.`);
  }
  // The line over the frame: still open, or closed (LSH CaseWorX' Watch live then shows their last screen).
  function cmsNote() {
    const box = U.$('#cmsWatch'), msg = box && U.$('.cms-msg', box); if (!msg || !box.dataset.who || box.dataset.loading || box.dataset.kind === 'cal') return;
    const who = box.dataset.who, open = !box.dataset.tid || !!cmsOf(box.dataset.tid);
    msg.textContent = (open ? `${who} has LSH CaseWorX open: their screen shows here, about a second behind.` : `${who} closed LSH CaseWorX (or left LSH CommX). It opens here again when they reopen it.`)
      + (box.dataset.authed ? '' : ' LSH CaseWorX will ask you to sign in (no Portal secret is set on this site): then Master Control → Monitoring → 👁 Watch live.');
  }
  /* Watch a trainee who has LSH CaseWorX open, unless the trainer is on a call with someone else (their row's 👁 is there for that).
     quiet: from presence or a redraw (a reload, back on the Console): no toast, a closed watch stays closed, and a
     watch already showing someone stays. Not quiet: the trainee has just opened LSH CaseWorX (the switchboard's 'cms-open'). */
  C.autoWatch = function (tr, quiet) {
    if (!tr || !tr.id) return;
    if (!quiet) closedFor.delete(tr.id);
    else {
      if (closedFor.has(tr.id)) return;
      const box = U.$('#cmsWatch'); if (box && box.dataset.who && box.dataset.tid !== tr.id) return;
    }
    if (busy(App.t) && App.t.trainee && App.t.trainee.id !== tr.id) {
      if (!quiet) U.toast(`👁 ${tr.name} opened LSH CaseWorX. You're on a call with ${App.t.trainee.name}: 👁 on ${tr.name}'s switchboard row shows their screen.`);
      renderRoster(); return;
    }
    if (!U.$('#cmsWatch')) {   // on another page: the Console shows it when the trainer goes back
      if (!quiet) U.toast(`👁 ${tr.name} opened LSH CaseWorX: ☎ Console shows their screen.`);
      return;
    }
    watchCms(tr, quiet);
  };
  // From the switchboard's presence: who has LSH CaseWorX open now. Opens the watch on a fresh Console, notes a closed LSH CaseWorX.
  function cmsPresence() {
    const box = U.$('#cmsWatch'); if (!box) return;
    if (box.dataset.who) { cmsNote(); return; }
    const t = App.t, open = (App.presence.trainees || []).filter((x) => x.cms && !closedFor.has(x.id));
    const pick = (busy(t) && t.trainee && open.find((x) => x.id === t.trainee.id))
      || open.slice().sort((a, b) => (b.cmsAt || 0) - (a.cmsAt || 0))[0];
    if (pick) C.autoWatch(pick, true);
  }

  /* ---------- ☎ the dialer: the trainer's desk phone ---------- */
  const PAD = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
  // Who the number on the screen reaches: a trainee whose phone is open, one whose isn't, a firm extension, or nobody.
  function dialed() {
    const d = pick.dial; if (!d) return null;
    const on = (App.presence.trainees || []).find((x) => x.ext === d);
    if (on) return { kind: 'online', t: on };
    const off = (C.roster || []).find((x) => x.ext === d && !x.archived);
    if (off) return { kind: 'offline', t: off };
    const desk = (App.desks || []).find((x) => x.ext === d);
    if (desk) return { kind: 'trainer', desk };
    const dir = App.dirEntry(d);
    if (dir) return { kind: 'dir', dir };
    return { kind: 'none' };
  }
  function syncDial() { const d = dialed(); pick.traineeId = d && d.kind === 'online' ? d.t.id : ''; }
  function setDial(v) { pick.dial = v; syncDial(); renderDialer(); renderRoster(); }
  function press(k) {
    if (App.t) return;
    Sounds.dtmf(k);
    if (pick.dial.length < 6) setDial(pick.dial + k);
    const b = U.$(`#dialer [data-dk="${k}"]`);
    if (b) { b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 130); }
  }
  const lineOf = (track) => App.cfg.lines[track === 'intake' ? 'intake' : 'main'];
  const spkTitle = () => `🔊 Speaker: ${VoIP.Speaker.on ? 'on: the call plays on the speakers. Press to go back to the headset' : 'off: the call plays in the headset. Press to put it on the speakers'} (choose them in 🎧 Audio check)`;
  const spkKey = () => `<button type="button" class="key spk ${VoIP.Speaker.on ? 'on' : ''}" data-act="speaker" title="${esc(spkTitle())}" aria-pressed="${VoIP.Speaker.on}"><span class="ic">${VoIP.Speaker.on ? '🔊' : '🔈'}</span>Speaker</button>`;

  function dialBadges(t) {
    const f = [];
    if (t) {
      if (t.graded) f.push('<span class="lb grd">📋 GRADED</span>');
      if (t.record && t.status === 'live') f.push('<span class="lb rec">REC</span>');
      if (t.status === 'live') {
        if (t.traineeHeld) f.push(`<span class="lb hold">YOU'RE ON HOLD <span data-since="${t.holdAt}">${U.since(t.holdAt)}</span></span>`);
        if (t.traineeMuted) f.push('<span class="lb mute">TRAINEE MUTED</span>');
        if (t.muted) f.push('<span class="lb mute">YOU\'RE MUTED</span>');
        if (t.coaching) f.push('<span class="lb coach">⏸ COACHING</span>');
        if (t.traineeCms) f.push('<span class="lb coach" data-cmsjump="1" style="cursor:pointer" title="The trainee has LSH CaseWorX open: click to see their screen beside your phone.">👁 THEIR LSH CASEWORX</span>');
        if (confCount()) f.push(`<span class="lb conf">👥 CONFERENCE · ${confCount() + 1}</span>`);
        if (t.peerLost) f.push('<span class="lb warn">TRAINEE RECONNECTING</span>');
        if (t.quality) f.push(`<span class="lb" title="${t.quality.rtt != null ? t.quality.rtt + ' ms round trip' : ''}${t.quality.loss ? ' · ' + t.quality.loss + '% loss' : ''}${t.quality.relay ? (t.quality.fallback ? ' · through the switchboard (the direct route is blocked on this network)' : ' · via TURN relay') : ''}"><span class="bars q${t.quality.bars}"><i></i><i></i><i></i><i></i></span>${t.quality.relay ? ' RELAY' : ''}</span>`);
      }
    }
    if (VoIP.Speaker.on && (!t || t.status !== 'ended')) f.push('<span class="lb spk">🔊 SPEAKER</span>');
    return f.join('');
  }
  function renderDialBadges() { const b = U.$('#dialer .lcd-badges'); if (b) b.innerHTML = dialBadges(App.t); }

  function renderDialer() {
    const el = U.$('#dialer'); if (!el) return;
    const t = App.t && App.t.status !== 'elsewhere' ? App.t : null;
    const status = t ? t.status : 'idle';
    const led = !App.connected ? 'offline' : status === 'ringing' ? 'ringing' : ['connecting', 'live'].includes(status) ? 'live' : 'available';
    let main, cid, keys;
    if (!t) {
      const d = dialed();
      const s = App.scen[pick.scenarioId];
      let st = 'Enter an extension', cls = '', nm = '', sub = C.lastDial ? `or pick a trainee on the switchboard · 📞 redials ${esc(C.lastDial)}` : 'or pick a trainee on the switchboard';
      if (d && d.kind === 'online') { st = d.t.call ? 'Busy: on a call' : 'Ready to call'; cls = d.t.call ? 'bad' : 'ok'; nm = d.t.name; sub = `${esc(d.t.batch)} · ${d.t.call ? 'on a call' : d.t.status === 'available' ? 'available' : 'away: they can still answer'}${d.t.hand ? ' · ✋ asked for a call' : ''}`; }
      else if (d && d.kind === 'offline') { st = 'Not signed in'; cls = 'bad'; nm = d.t.name; sub = `${esc(d.t.batch)} · their phone isn't open`; }
      else if (d && d.kind === 'trainer') { st = 'Trainer line'; nm = d.desk.name; sub = 'Another trainer\'s own desk: trainers ring trainees'; }
      else if (d && d.kind === 'dir') { st = 'Firm extension'; nm = d.dir.name; sub = 'Trainees\' desks are 7001 and up'; }
      else if (d) { st = pick.dial.length >= 4 ? 'No such extension' : 'Dialing…'; cls = pick.dial.length >= 4 ? 'bad' : ''; sub = ''; }
      main = `<div class="lcd-state ${cls}">${st}</div><div class="lcd-dial" id="dlNum">${esc(pick.dial)}<span class="caret"></span></div><div class="lcd-name sm">${esc(nm)}</div><div class="lcd-sub">${sub}</div>`;
      const oc = App.cfg.openCaller || { idName: 'WIRELESS CALLER', number: '' };
      const vName = (App.cfg.voices || []).find((v) => v.id === pick.voice);
      cid = `Calls as <b>${esc(pick.withhold ? 'PRIVATE CALLER' : s ? s.caller.idName + ' ' + s.caller.number : oc.idName + ' ' + oc.number)}</b> · ${esc(lineOf(pick.track).label)}<br>${s ? `🎭 ${esc(s.title)}` : '🎙 Open call: no script'}${vName ? ` · 🎚 ${esc(vName.label)}` : ''}`;
      keys = `<div class="line-keys" role="group" aria-label="Line">${Object.entries(App.cfg.tracks).map(([k, x]) => `<button type="button" class="${k === pick.track ? 'on' : ''}" data-line="${k}" aria-pressed="${k === pick.track}" title="${esc(x.label)} call on the ${esc(lineOf(k).label)}">${x.icon} ${esc(x.label)}</button>`).join('')}</div>
        <div class="dialpad">${PAD.map(([k, l]) => `<button type="button" class="dk" data-dk="${k}" aria-label="${k}"><b>${k}</b><small>${l || '&nbsp;'}</small></button>`).join('')}</div>
        <div class="dial-row">${spkKey()}<button type="button" class="dial-call" data-act="ring" title="Ring the trainee (Enter)" aria-label="Call">📞</button>
          <button type="button" class="key" data-act="backspace" title="Delete a digit (Esc clears)" ${pick.dial ? '' : 'disabled'}><span class="ic">⌫</span>Delete</button></div>
        <div class="dev-keys three idle-keys" role="group" aria-label="On the call">
          <button type="button" class="key" data-act="coach" disabled title="Pause the role-play to coach the trainee, then resume (once the call is connected)"><span class="ic">⏸</span>Coaching time-out</button>
          <button type="button" class="key conf" data-act="merge" disabled title="Merge another trainee into the call: their phone rings, and once they answer everyone hears everyone (once the call is connected)"><span class="ic">👥</span>Merge call</button>
          <button type="button" class="key" data-act="handover" disabled title="Hand the caller to another trainee: their phone rings, and when they answer this trainee's call ends and you carry on with the new one (once the call is connected)"><span class="ic">↪</span>Transfer on</button>
        </div>
        <p class="dev-hint">These come alive once the call is connected — and when the trainee transfers, you answer it here.</p>`;
    } else if (status === 'ended') {
      main = `<div class="lcd-state">Call ended</div><div class="lcd-name">${esc(t.trainee.name)}</div><div class="lcd-timer" style="color:#94a3b8">${U.dur(t.endedAt - t.answeredAt)}</div><div class="lcd-sub">${esc(t.endNote || '')}</div>`;
      cid = `Played <b>${esc(t.scenario.title)}</b>`;
      keys = `<div class="dev-keys"><button type="button" class="key answer wide" data-act="newcall"><span class="ic">📞</span>New call</button></div>`;
    } else {
      const live = status === 'live';
      const st = status === 'ringing' ? `Calling · <span data-rings="${t.ringAt}">${U.ringText(t.ringAt)}</span>`
        : status === 'connecting' ? (t.slow ? 'Still connecting the audio…' : 'Connecting…') : t.coaching ? 'Coaching time-out' : t.traineeHeld ? 'You\'re on hold' : 'Connected';
      main = `<div class="lcd-state ${live ? 'ok' : ''}">${st}</div><div class="lcd-name">${t.handoverFrom ? '↪ ' : ''}${esc(t.trainee.name)}</div><div class="lcd-num">${t.trainee.ext ? 'Ext ' + esc(t.trainee.ext) + ' · ' : ''}${esc(t.trainee.batch || '')}</div>${live ? `<div class="lcd-timer t" data-since="${t.answeredAt}">${U.since(t.answeredAt)}</div>` : ''}`;
      cid = `As <b>${esc(t.callerId.name)} ${esc(t.callerId.number)}</b> · ${esc(t.lineLabel)}`;
      keys = `<div class="dev-keys two">
          <button type="button" class="key mute ${t.muted ? 'on' : ''}" data-act="mute" ${live ? '' : 'disabled'}><span class="ic">${t.muted ? '🔇' : '🎙'}</span>${t.muted ? 'Unmute' : 'Mute'}</button>
          ${spkKey()}
          <button type="button" class="key coach ${t.coaching ? 'on' : ''}" data-act="coach" ${live ? '' : 'disabled'} title="Pause the role-play to coach the trainee, then resume"><span class="ic">${t.coaching ? '▶' : '⏸'}</span>${t.coaching ? 'Resume role-play' : 'Coaching time-out'}</button>
          <button type="button" class="key conf ${confCount() ? 'on' : ''}" data-act="merge" ${live ? '' : 'disabled'} title="Merge another trainee into this call: their phone rings, and once they answer everyone hears everyone"><span class="ic">👥</span>${confCount() ? 'Merge another' : 'Merge call'}</button>
          <button type="button" class="key wide" data-act="handover" ${live && !confCount() ? '' : 'disabled'} title="Hand the caller to another trainee: their phone rings, and when they answer this trainee's call ends and you carry on with the new one"><span class="ic">↪</span>Transfer on</button>
          <button type="button" class="key hang wide" data-act="hangup"><span class="ic">☎</span>${status === 'ringing' ? 'Cancel call' : 'End call'}</button></div>`;
    }
    matchHeights();
    el.innerHTML = `<div class="dev-head"><span class="led ${led}"></span><b>Trainer line</b>${App.myExt ? ` <span class="mono" title="Your own trainer extension on this switchboard">ext ${esc(App.myExt)}</span>` : ''}<span class="spacer"></span><span>${esc(App.me.name)}</span></div>
      <div class="lcd ${status === 'idle' ? 'idle' : status}"><div class="lcd-top"><span>${esc(App.cfg.firm.name || 'LSH Training Law Group')}</span><span data-clock></span></div>
        <div class="lcd-main">${main}</div><div class="lcd-badges">${dialBadges(t)}</div><div class="lcd-cid">${cid}</div></div>
      ${keys}
      <div class="dev-foot"><span title="Call volume">🔉</span><input type="range" min="0" max="1" step="0.05" value="${App.volume}" data-act="volume" aria-label="Call volume"><button type="button" class="dev-link" data-act="miccheck">🎧 Audio check</button></div>`;
    App.tick();
  }

  const staffLinesHTML = (x) => (x.lines || []).map((l) => `<div class="tl ${l.who === 'staff' ? 'caller' : 'trainee'}"><b>${l.who === 'staff' ? esc(x.to) : 'Trainee'}</b>${esc(l.text)}</div>`).join('') || '<div class="small muted">Waiting for them to speak…</div>';
  function renderTransfer() {
    const el = U.$('#xfer'); const t = App.t; if (!el) return;
    // 🧑‍💼 The firm's staff answer on this call: the trainer only follows it (the caller stays on hold music).
    if (t && t.transfer && t.transfer.staff) {
      const x = t.transfer, dl = ((App.cfg.firm.departments || []).find((d) => d.id === x.dept) || {}).label;
      const st = !x.result ? `📞 Ringing ${esc(x.to)}… ${x.unavailable ? '(the call says they\'re out: it goes to voicemail)' : 'they pick up after two rings.'}`
        : x.result === 'consult' ? `🗣 <b>${esc(x.to)} picked up</b> and is hearing the trainee announce the caller (you're on hold and can't hear them).`
        : x.result === 'connected' ? `✅ ${esc(x.to)} took the caller: the call is handed over.`
        : x.result === 'voicemail' ? `📨 ${esc(x.to)}'s voicemail picked up: the trainee should come back to you and offer a message.`
        : x.result === 'returned' ? `↩ The trainee took you back from ${esc(x.to)} without handing you over.`
        : `↩ The transfer to ${esc(x.to)} was cancelled.`;
      el.innerHTML = `<div class="xfer-panel"><div class="row"><b style="font-size:16px">↪ ${x.kind === 'warm' ? 'Warm' : 'Cold'} transfer to ${esc(x.to)} (ext ${esc(x.ext)})</b><span class="spacer"></span><span class="small">${esc(x.role || '')}${dl ? ' · ' + esc(dl) : ''}</span></div>
        <p class="small" style="margin:6px 0 0">🧑‍💼 The firm's staff answer transfers on this call: nothing to click. ${st}</p>
        ${x.result === 'consult' || (x.lines || []).length ? `<div class="transcript staff-lines" id="xferLines">${staffLinesHTML(x)}</div>` : ''}</div>`;
      const box = U.$('#xferLines', el); if (box) box.scrollTop = box.scrollHeight;
      return;
    }
    if (t && t.transfer && t.transfer.result === 'consult') {
      el.innerHTML = `<div class="xfer-panel"><b style="font-size:16px">🗣 You're ${esc(t.transfer.to)} (ext ${esc(t.transfer.ext)}) now</b>
        <p class="small" style="margin:6px 0 0">A warm transfer: the trainee should tell you who is calling and why before they hand the caller over. Answer as ${esc(t.transfer.to)} would; when the trainee completes the transfer the call ends, or they take the caller back.</p></div>`;
      return;
    }
    if (!t || !t.transfer || t.transfer.result) { el.innerHTML = t && t.transfer && t.transfer.result ? `<div class="note-box" style="margin-bottom:16px">↪ You answered the transfer to ${esc(t.transfer.to)}: <b>${t.transfer.result === 'no-answer' ? 'no answer' : t.transfer.result}</b>. The trainee is back with you when they press Resume.</div>` : ''; return; }
    const x = t.transfer;
    el.innerHTML = `<div class="xfer-panel"><div class="row"><b style="font-size:16px">↪ The trainee is ${x.kind === 'warm' ? 'warm-' : ''}transferring you to ${esc(x.to)} (ext ${esc(x.ext)})</b><span class="spacer"></span><span class="small">${esc(x.role || '')}</span></div>
      <p class="small" style="margin:6px 0 10px">${x.unavailable ? '🚫 The scenario says <b>' + esc(x.to) + ' is not available</b>.' : 'The scenario doesn\'t say this person is out.'} You decide what happens:</p>
      <div class="row">${x.kind === 'warm' ? `<button class="btn btn-green" data-xfer="consult" title="Answer as ${esc(x.to)}: the trainee introduces the caller to you, then hands them over">🗣 Picks up: talk to the trainee as ${esc(x.to)}</button>` : ''}<button class="btn ${x.kind === 'warm' ? '' : 'btn-green'}" data-xfer="connected">✅ Picks up (the call is handed over and ends)</button><button class="btn" data-xfer="no-answer">📵 No answer</button><button class="btn" data-xfer="voicemail">📨 Voicemail</button></div></div>`;
  }

  // 🔎 The case file the trainee chose in Case lookup: the right one, or not the one this call is about.
  function renderCase() {
    const el = U.$('#caseBox'); const t = App.t; if (!el) return;
    const c = t && t.caseOpen;
    if (!c) { el.innerHTML = ''; return; }
    const cls = c.right === false ? 'err-box' : c.right ? 'ok-box' : 'note-box';
    el.innerHTML = `<div class="${cls}" style="margin-bottom:16px">📁 The trainee is working from <b>${esc(c.caseId)}${c.name ? ' · ' + esc(c.name) : ''}</b>${c.right === false ? ` — this call is about <b>${esc(c.want)}</b>.` : c.right ? ' — the right case file.' : '.'}</div>`;
  }

  function renderLiveNote(before) {
    const el = U.$('#liveNote'); const t = App.t; if (!el || !t) return;
    const form = App.formFor(t.scenario.track);
    const n = t.note || {};
    const rows = form.fields.filter((f) => n[f.k]);
    el.innerHTML = rows.length ? rows.map((f) => `<div class="ln ${before && before[f.k] !== n[f.k] ? 'fresh' : ''}"><b>${esc(f.label)}</b><span>${esc(n[f.k])}</span></div>`).join('') : '<div class="empty small">Nothing typed yet.</div>';
    setTimeout(() => U.$$('.ln.fresh', el).forEach((x) => x.classList.remove('fresh')), 1600);
  }

  function renderEndedSide(el) {
    const t = App.t;
    el.innerHTML = `<div class="card"><div class="card-head"><h2>Call ended</h2><span class="spacer"></span><span class="badge">${U.dur(t.endedAt - t.answeredAt)}</span></div>
      <p><b>${esc(t.trainee.name)}</b> · ${esc(t.scenario.title)}${t.endNote ? ' · ' + esc(t.endNote) : ''}</p>
      <div id="endedInfo"></div>
      <div class="row" style="margin-top:12px"><a class="btn btn-orange" id="scoreBtn" href="#/call/${esc(t.callId)}">📋 Score this call →</a></div>
      <p class="small muted" style="margin-top:12px">The trainee is finishing and submitting their note; you'll see it on the scorecard. <b>📞 New call</b> on the dialer places the next one.</p></div>`;
    if (!t.grade && t.graded) t.grade = 'waiting';
    renderEnded();
  }
  function renderEnded() {
    const el = U.$('#endedInfo'); const t = App.t; if (!el || !t) return;
    const sb = U.$('#scoreBtn');
    if (sb) { const wait = t.upload === 'saving' || t.upload === 'prep'; sb.style.pointerEvents = wait ? 'none' : ''; sb.style.opacity = wait ? '.5' : ''; }
    const rec = !t.record ? '<p class="small muted">This call wasn\'t recorded.</p>'
      : t.upload === 'saving' ? '<p class="small">⏳ Saving the recording…</p>'
      : t.upload === 'prep' ? '<p class="small">✅ Recording saved. ⏳ Preparing it for grading…</p>'
      : t.upload === 'done' ? `<p class="small">✅ Recording saved${t.deadAir ? ` · dead air: ${t.deadAir.count ? `${t.deadAir.count} × 4 s or more (longest ${t.deadAir.longest} s)` : 'none over 4 s'}` : ''}.</p>`
      : t.upload === 'failed' ? `<p class="small err-box">The recording couldn't be saved: ${esc(t.uploadError || '')}</p>` : '';
    const ai = !App.cfg.features.ai || (App.cfg.settings && App.cfg.settings.autograde === false) ? ''
      : t.grade === 'done' ? `<p class="small">🤖 <b>Autograded.</b> <a href="#/call/${esc(t.callId)}">Open the scorecard</a> to check it and send it.</p>`
      : t.grade === 'grading' ? '<p class="small">🤖 The AI is grading the call now (it listens to the recording)…</p>'
      : t.grade === 'failed' ? '<p class="small err-box">The AI couldn\'t grade this call. Grade it on the scorecard, or try ✨ Grade again there.</p>'
      : '<p class="small">🤖 The AI grades the call as soon as the trainee submits the note (or in 10 minutes), from the recording.</p>';
    el.innerHTML = rec + ai;
  }

  /* ---------- 🎭 the call to play ----------
     The calls the trainer can play live are picked on 🗂 Call Logs & Scenario Picker, the next screen
     (review.js). The one picked shows on the dialer's own screen, and these two are how the picker
     sets it and reads it back. */
  C.pickedCall = () => { loadPick(); return App.scen[pick.scenarioId] || null; };
  C.pickCall = (id) => pickCall(id);

  /* The Scenario Picker opens in a tab of its own (🎭 Call to play), so a trainer never loses the
     Console mid-session. The call picked is kept on this computer, so the picker's tab and the
     Console's tab agree on it, and the browser's own storage event tells the Console the moment it
     changes in the other tab. */
  const PICK_KEY = 'mcv_play';
  function savePick() { try { localStorage.setItem(PICK_KEY, JSON.stringify({ id: pick.scenarioId, track: pick.track })); } catch (e) {} }
  function loadPick() {
    if (!App.cfg || !App.scen) return false;
    let v = null;
    try { v = JSON.parse(localStorage.getItem(PICK_KEY) || 'null'); } catch (e) { return false; }
    if (!v) return false;
    const id = v.id && App.scen[v.id] ? v.id : '';
    const track = App.cfg.tracks[v.track] ? v.track : pick.track;
    if (id === pick.scenarioId && track === pick.track) return false;
    pick.scenarioId = id; pick.track = track;
    return true;
  }
  C.loadPick = loadPick;
  window.addEventListener('storage', (e) => {
    if (e.key !== PICK_KEY || !loadPick()) return;
    if (App.route.name === 'console' && !active(App.t)) { renderRoster(); renderDialer(); }
    else if (App.at('scenarios')) App.views.scenarios.render();
  });

  // 🎭 Call to play: one tab, reused and brought to the front, never a pile of them.
  C.pickWin = null;
  function openPicker() {
    try {
      if (C.pickWin && !C.pickWin.closed) { C.pickWin.focus(); return; }
      C.pickWin = window.open(location.pathname + '#/admin/scenarios', 'lshscenarios');
      if (C.pickWin) { C.pickWin.focus(); return; }
    } catch (e) {}
    U.toast('The browser blocked the new tab: allow pop-ups for this site, or open 🛡 Admin → 🎭 Scenario Picker on the top bar.', 'error');
  }

  /* ---------- 📺 the Class view (a tab to present in Google Meet) ----------
     The Class view window (#/class, js/classview.js) is opened from here. It reads C.classState() and
     plays C.remoteStream(): the trainee's side of the call, hold music included. The trainer's own
     voice reaches Meet through their Meet microphone. While the Class view plays the call, this console
     stops playing it (so the trainer doesn't hear the trainee twice), and the trainee's phone is told the
     class is listening (so they mute the Meet tab and don't hear an echo). */
  C.classWin = null; C.classAudio = false;
  C.classOn = () => !!(C.classAudio && C.classWin && !C.classWin.closed);
  function openClassView() {
    if (C.classWin && !C.classWin.closed) { C.classWin.focus(); return; }
    C.classWin = window.open(location.pathname + '#/class', 'lshclassview', 'width=1200,height=760');
    if (!C.classWin) U.toast('The browser blocked the Class view window: allow pop-ups for this site, then try again.', 'error');
  }
  C.syncAudio = function () {
    if (!App.trainer() || App.isClassView) return;
    const on = C.classOn();
    const quiet = on || consulting();
    remote().muted = quiet;
    ((App.t && App.t.legs) || []).forEach((l) => { if (l.audio) l.audio.muted = quiet; });
    const t = App.t;
    if (t && t.status === 'live' && t.classSent !== on) { t.classSent = on; App.board.send({ t: 'class', callId: t.callId, on }); }
    if (C._shown !== on) { C._shown = on; renderDialer(); renderRoster(); }
  };
  setInterval(() => {
    if (C.classWin && C.classWin.closed) { C.classWin = null; C.classAudio = false; }
    C.syncAudio();
    // the 📺 key says whether the class can hear the call (Class view on, or open with its audio off)
    const k = C.classOn() ? 'on' : C.classWin ? 'quiet' : 'off';
    if (k !== C.classKey) { C.classKey = k; if (App.route.name === 'console') renderRoster(); }
  }, 1000);
  // What the class may see: never the caller's script or the goals; the call's title only once it's over.
  C.classState = function () {
    const t = App.t;
    if (!t || t.status === 'elsewhere' || !t.scenario) return { status: 'idle' };
    const form = App.formFor(t.scenario.track);
    const ended = t.status === 'ended';
    return {
      status: t.status, callId: t.callId, trainee: { name: t.trainee.name, batch: t.trainee.batch || '' },
      lineLabel: t.lineLabel, callerId: t.callerId, trackLabel: (App.cfg.tracks[t.scenario.track] || {}).label || '',
      ringAt: t.ringAt || null, answeredAt: t.answeredAt || null, endedAt: t.endedAt || null, endNote: ended ? t.endNote || '' : '',
      held: !!t.traineeHeld, holdAt: t.holdAt || 0, coaching: !!t.coaching, record: !!t.record, reconnecting: !!t.peerLost,
      transfer: t.transfer ? { to: t.transfer.to, ext: t.transfer.ext, result: t.transfer.result || null } : null,
      noteTitle: form.title, note: form.fields.filter((f) => t.note && t.note[f.k]).map((f) => ({ label: f.label, value: String(t.note[f.k]) })),
      title: ended ? t.scenario.title : null, caller: ended ? { name: t.scenario.caller.name, role: t.scenario.caller.role } : null
    };
  };
  // On a conference the class hears every trainee on the line (the trainer's own voice goes through Meet).
  /* What the Class view plays. Chrome renders a call's own (WebRTC) audio through the first window that played it,
     this console, so the Class view tab given the call's stream sent Meet silence: the class heard the trainer
     (Meet mic) but never the trainee. The Class view gets a copy instead, made here with Web Audio: ordinary audio,
     which plays in whatever tab plays it, so Meet's "share tab audio" carries it. A conference is already such a
     copy (the mixer's voices). The console's own <audio> keeps the call's stream (muted while the class listens),
     which Chrome needs to feed Web Audio. */
  /* 🎙 The class also hears the caller (the trainer) from the Class view tab, mixed with the trainee, rather than through
     the trainer's Meet microphone: Meet turns a presenter's microphone down while the shared tab plays, so the caller
     cut in and out. Off (classMe false): the trainer's voice goes through their Meet mic as before. Kept on this computer. */
  C.classMe = true;
  try { if (localStorage.getItem('mcv_class_me') === '0') C.classMe = false; } catch (e) {}
  C.setClassMe = (on) => { C.classMe = !!on; try { localStorage.setItem('mcv_class_me', on ? '1' : '0'); } catch (e) {} };
  /* One mix, one stream for the Class view, the same for the whole session (it never has to reconnect): the call's
     voices (the trainee, hold music included; or every voice of a conference) and, while a call is on, the trainer's
     microphone. Its AudioContext keeps time on the same output as the Class view's (the Speaker key) with a playback-
     sized buffer: two clocks on two different sound devices drift, and the copy between them kept running dry (the
     sound cut in and out in Meet). */
  let classMix = null;
  const mixIn = (slot, stream) => {
    const m = classMix, cur = m[slot];
    if (cur && cur.stream === stream) return;
    if (cur) { try { cur.node.disconnect(); } catch (e) {} m[slot] = null; }
    if (!stream || !stream.getAudioTracks().length) return;
    try { const node = m.ctx.createMediaStreamSource(stream); node.connect(m.dest); m[slot] = { stream, node }; } catch (e) { console.warn('class mix', e && e.message); }
  };
  C.remoteStream = function () {
    const t = App.t;
    const call = (t && t.mix ? t.mix.voices() : t && t.rtc && t.rtc.remote) || null;
    const onCall = !!(t && ['connecting', 'live'].includes(t.status));
    const me = C.classMe && onCall && VoIP.Mic.stream && VoIP.Mic.stream.getAudioTracks().some((x) => x.readyState === 'live') ? VoIP.Mic.stream : null;
    if (!classMix || classMix.ctx.state === 'closed') {
      if (!call && !me) return null;
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        const ctx = new Ctx({ latencyHint: 'playback' });
        classMix = { ctx, dest: ctx.createMediaStreamDestination(), call: null, me: null };
        VoIP.Speaker.register(ctx);
      } catch (e) { return call; }
    }
    if (classMix.ctx.state === 'suspended') classMix.ctx.resume().catch(() => {});
    mixIn('call', call); mixIn('me', me);
    return classMix.dest.stream;
  };

  /* ---------- 🤖 AI calls: its own page ----------
     The calls where the AI plays the caller: the ones ringing or on the line, the ones that ended and
     their scores, 👂 Follow for the transcript and the note live, and 🎭 Send AI callers… to start more.
     They run beside the trainer's own line, so they have the page to themselves. */
  App.register('aicalls', {
    trainer: true,
    render() {
      const app = App.host();
      app.innerHTML = `<div class="ai-page">
        <div class="card-head"><h2>🤖 AI calls</h2><span class="spacer"></span>
          <a class="btn" href="#/admin/practice" title="Take a practice call with the AI caller yourself, the way a trainee does">🎧 Try one yourself</a>
          <button class="btn btn-primary" data-act="aisetup" ${App.cfg.features.ai ? '' : 'disabled'} title="Choose the calls, the voice and who to ring">🎭 Send AI callers…</button></div>
        <p class="muted">Calls where the AI plays the caller and the trainee takes it on their own phone. Send them to one trainee or to a whole batch; follow a call as it happens, and read the AI's review when it's over. The trainer's own line is free the whole time. <b>🎧 Try one yourself</b> takes the same call, as a trainee would.</p>
        <div id="aiBox"></div></div>`;
      app.firstChild.addEventListener('click', onClick);
      renderAiCalls();
      C.loadAi();
    }
  });

  /* ---------- page ---------- */
  App.register('console', {
    trainer: true,
    async render() {
      const app = App.host();
      // The main screen is ☎ the dialer and nothing else. ☎ Switchboard folds the board out beside it.
      app.innerHTML = `<div class="console" id="consoleGrid">
        <aside class="console-side" id="sideL"></aside><div class="console-main"><div class="console-stage" id="stage"></div></div></div>`;
      App.leave = () => { document.removeEventListener('keydown', onKey); if (App.t && App.t.status === 'ended' && App.t.upload !== 'saving') App.t = null; };
      app.firstChild.addEventListener('click', onClick);
      app.firstChild.addEventListener('change', onChange);
      app.firstChild.addEventListener('input', onInput);
      document.addEventListener('keydown', onKey);
      loadPick();   // the call the picker's tab left for it
      render();
      cmsPresence();   // 👁 back on the Console: the trainee who has LSH CaseWorX open shows under the dialer
      try { C.roster = (await API.post('/api/trainees')).trainees; renderRoster(); if (!App.t) { syncDial(); renderDialer(); } } catch (e) {}
    }
  });

  function onClick(e) {
    const jump = e.target.closest('[data-cmsjump]');
    if (jump) { C.scriptOn = false; syncWatch(); const w = U.$('#dialCol'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const cw = e.target.closest('[data-cmswatch]');
    if (cw) { const x = cmsOf(cw.dataset.cmswatch); if (x) { closedFor.delete(x.id); C.scriptOn = false; watchCms(x, true); const w = U.$('#dialCol'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
    // The switchboard is the phone's contact list: a trainee's row puts their extension on the dialer; 📞 also rings.
    const ringBtn = e.target.closest('[data-ring]');
    if (ringBtn) { if (App.t) return; pickTrainee(ringBtn.dataset.ring); ring(); return; }
    const tr = e.target.closest('[data-tid]');
    if (tr) { if (!App.t) pickTrainee(tr.dataset.tid); return; }
    const dk = e.target.closest('[data-dk]');
    if (dk) { press(dk.dataset.dk); return; }
    const ln = e.target.closest('[data-line]');
    if (ln) { setTrack(ln.dataset.line); return; }
    const af = e.target.closest('[data-aifollow]'); if (af) { aiFollow(af.dataset.aifollow); return; }
    const as = e.target.closest('[data-aistop]'); if (as) { if (confirm('End this AI call? The trainee\'s phone hangs up and the call is reviewed as it is.')) App.board.send({ t: 'ai-stop', callId: as.dataset.aistop }); return; }
    const drop = e.target.closest('[data-drop]');
    if (drop) { const l = (App.t && (App.t.legs || []).find((x) => x.callId === drop.dataset.drop)); if (l) { App.board.send({ t: l.status === 'ringing' ? 'cancel' : 'hangup', callId: l.callId }); legEnd(l); } return; }
    const xf = e.target.closest('[data-xfer]');
    if (xf) { transferResult(xf.dataset.xfer); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'ring') ring();
    else if (act === 'backspace') setDial(pick.dial.slice(0, -1));
    else if (act === 'airing') aiRing();
    else if (act === 'aisetup') aiSetup();
    else if (act === 'speaker') { App.toggleSpeaker(renderDialer).then(() => { if (C.classOn() && VoIP.Speaker.on) U.toast('📺 The Class view plays the call on the speakers now. Your Meet mic will hear it from the room and the class hears the trainee twice: keep your headset on for a class in Meet.'); }); }
    else if (act === 'hangup') hangup();
    else if (act === 'mute') toggleMute();
    else if (act === 'coach') toggleCoach();
    else if (act === 'merge') confPick(false);
    else if (act === 'handover') confPick(true);
    else if (act === 'miccheck') App.micCheck();
    else if (act === 'newcall') { App.t = null; pick.dial = ''; syncDial(); render(); }   // the screen clears for the next call
    else if (act === 'takehere') takeHere();
    else if (act === 'playpick') openPicker();
    else if (act === 'classview') openClassView();
  }
  function pickTrainee(id) {
    const x = (App.presence.trainees || []).find((y) => y.id === id) || (C.roster || []).find((y) => y.id === id);
    if (x && x.ext) setDial(x.ext);
    else { pick.dial = ''; pick.traineeId = id; renderDialer(); renderRoster(); }
  }
  // The call to play: a scripted call from the library, or '' for an open call (no script).
  function pickCall(id) {
    pick.scenarioId = id && App.scen[id] ? id : '';
    if (pick.scenarioId) pick.track = App.scen[pick.scenarioId].track;
    savePick();
    if (App.route.name === 'console') { renderRoster(); renderDialer(); }
  }
  // The line (Reception, Calendar, Intake): which calls are listed, and where an open call rings.
  function setTrack(k) {
    if (!App.cfg.tracks[k]) return;
    pick.track = k;
    const s = App.scen[pick.scenarioId]; if (s && s.track !== k) pick.scenarioId = '';
    savePick();
    if (App.route.name === 'console') { renderRoster(); renderDialer(); }
  }
  // Typing on the keyboard dials too: digits, * and #; Backspace deletes, Esc clears, Enter rings.
  function onKey(e) {
    if (App.route.name !== 'console' || App.t || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal-back')) return;
    const tg = e.target;
    if (tg && tg.closest && tg.closest('textarea, select, [contenteditable], input:not([type=checkbox]):not([type=range])')) return;
    if (/^[0-9*#]$/.test(e.key)) { e.preventDefault(); press(e.key); }
    else if (e.key === 'Backspace' && pick.dial) { e.preventDefault(); setDial(pick.dial.slice(0, -1)); }
    else if (e.key === 'Escape' && pick.dial) setDial('');
    else if (e.key === 'Enter' && (pick.dial || C.lastDial) && !(tg && tg.closest && tg.closest('button, a'))) { e.preventDefault(); ring(); }
  }
  function onInput(e) {
    if (e.target.dataset && e.target.dataset.act === 'volume') {
      App.volume = Number(e.target.value); VoIP.setVolume(App.volume);
      remote().volume = App.volume;
      ((App.t && App.t.legs) || []).forEach((l) => { if (l.audio) l.audio.volume = App.volume; });
    }
  }
  function onChange(e) {
    if (e.target.id === 'batchSel') { pick.batch = e.target.value; renderRoster(); }
    else if (e.target.id === 'pkRec') { pick.record = e.target.checked; renderRoster(); renderDialer(); }
    else if (e.target.id === 'pkGraded') { pick.graded = e.target.checked; try { localStorage.setItem('mcv_graded', pick.graded ? '1' : '0'); } catch (err) {} renderRoster(); renderDialer(); }
    else if (e.target.id === 'pkHide') { pick.withhold = e.target.checked; renderRoster(); renderDialer(); }
    else if (e.target.id === 'pkStaff') { pick.staff = e.target.checked; try { localStorage.setItem('mcv_staff', pick.staff ? '1' : '0'); } catch (err) {} renderRoster(); }
    else if (e.target.id === 'ocCase') { const x = App.cfg.cases[e.target.value], pre = U.$('#ocCaseText'); if (pre) { pre.textContent = x ? x.text : ''; pre.classList.toggle('hidden', !x); } }
    else if (e.target.dataset.goal != null) { tick(Number(e.target.dataset.goal), e.target.checked); e.target.closest('.goal').classList.toggle('done', e.target.checked); }
  }
})();
