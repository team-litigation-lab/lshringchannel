/* =========================================================
   The Switchboard: one Durable Object that is the phone system.
   ---------------------------------------------------------
   • Every open phone (a trainee's softphone, a trainer's console)
     holds a WebSocket here (hibernation API, so an idle class costs
     nothing). Its attachment says who it is and what it's doing.
   • Live calls: the trainer rings a trainee, every tab the trainee
     has open rings, the first to answer takes the call, and the two
     browsers exchange WebRTC offers, answers and ICE candidates
     through here. The audio itself goes browser to browser (or
     through the TURN relay), never through this object.
   • Hold, mute, transfer, the trainee's note and the trainer's
     checklist travel as small messages, and the call record keeps
     the timings the scorecard uses (rings, holds, transfers).
   • A dropped connection gets a grace period to come back before
     the call is ended; an unanswered call rings out as "missed".
   • Call records, trainees and trainer-written scenarios are kept in
     this object's SQLite storage (strongly consistent, so a trainer
     sees the trainee's submitted note the moment it is sent).
   ========================================================= */
import { DurableObject } from 'cloudflare:workers';
import { SCENARIOS, cleanScenario, openCall, lineOf, LINES, NOTE_FORMS, TRACKS, FIRM, CASES, weightedScore, DEFAULT_SETTINGS, traineeView, voiceOk, courseCall, programOk } from './scenarios.js';
import { reportGradedCall, splitName } from './portal.js';
import { threadById, traineeThread, dueBeats, nextBeatAt, msgScore, lineOfThread, msgProgramOk, roleProgram } from './messaging.js';

const RING_MS = 45000;     // an unanswered call rings out after 45 seconds
const GRACE_MS = 30000;    // a dropped phone has 30 seconds to reconnect before its call ends
const MAX_CALL_MS = 2 * 3600 * 1000;
const TRAINER_EXT = 8000;   // trainers' own desk extensions: 8001, 8002, … (trainees are 7001 and up)
const MAX_CONF = 2;         // how many more trainees a trainer can merge into one call
const AUDIO_WAIT = 3 * 60000;   // autograding waits this long after a call for its recording …
const NOTE_WAIT = 10 * 60000;   // … and this long for the trainee to submit the note
const OPEN = 1;

const now = () => Date.now();
const newId = () => new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomUUID().replace(/-/g, '').slice(0, 8);

function cleanNote(track, note) {
  const form = NOTE_FORMS[(TRACKS[track] || TRACKS.reception).note];
  const out = {};
  form.fields.forEach((f) => { const v = note && note[f.k]; if (v != null && v !== '') out[f.k] = String(v).slice(0, f.type === 'textarea' ? 4000 : 400); });
  return out;
}

export class Switchboard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS trainees (id TEXT PRIMARY KEY, name TEXT, batch TEXT, created_at INTEGER, last_seen INTEGER, archived INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS calls (id TEXT PRIMARY KEY, mode TEXT, track TEXT, scenario_id TEXT, title TEXT, trainee_id TEXT, trainee_name TEXT, batch TEXT, trainer TEXT,
      status TEXT, created_at INTEGER, answered_at INTEGER, ended_at INTEGER, reviewed INTEGER DEFAULT 0, score REAL, data TEXT)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS calls_by_trainee ON calls (trainee_id, created_at)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS calls_by_time ON calls (created_at)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scenarios (id TEXT PRIMARY KEY, data TEXT, updated_at INTEGER, deleted INTEGER DEFAULT 0)`);
    // 💬 Automated Messaging threads (src/messaging.js): the texting simulator's own records, kept apart
    // from the calls so a thread is never a call in the Call Logs, the graded calls or the metrics.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS msgs (id TEXT PRIMARY KEY, thread_id TEXT, title TEXT, trainee_id TEXT, trainee_name TEXT, batch TEXT,
      status TEXT, created_at INTEGER, ended_at INTEGER, score REAL, data TEXT)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS msgs_by_trainee ON msgs (trainee_id, created_at)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS usage (id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT, kind TEXT, at INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS tickets (sig TEXT PRIMARY KEY, exp INTEGER)`);   // Portal tickets already used
    // Each trainer account's own desk extension (8001, 8002, …), kept by their Portal name, so a
    // batch with two trainers on at once sees which line each of them is calling from.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS trainers (name TEXT PRIMARY KEY, ext TEXT, created_at INTEGER, last_seen INTEGER)`);
    this.sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS trainers_by_ext ON trainers (ext)');
    // Each trainee's PIN (a salted hash) from when LSH CommX had its own sign-in form (no longer used).
    if (!this.sql.exec(`SELECT name FROM pragma_table_info('trainees') WHERE name = 'pin'`).toArray().length) this.sql.exec('ALTER TABLE trainees ADD COLUMN pin TEXT');
    // Each trainee's desk extension (7001, 7002, …), so the trainer can dial them. The firm's own
    // directory uses 100 to 500, so a trainee's extension never clashes with a transfer.
    if (!this.sql.exec(`SELECT name FROM pragma_table_info('trainees') WHERE name = 'ext'`).toArray().length) this.sql.exec('ALTER TABLE trainees ADD COLUMN ext TEXT');
    this.sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS trainees_by_ext ON trainees (ext)');
    // Trainees who come in from the LSH Training Portal (its ticket vouches for them: no PIN needed).
    if (!this.sql.exec(`SELECT name FROM pragma_table_info('trainees') WHERE name = 'portal'`).toArray().length) this.sql.exec('ALTER TABLE trainees ADD COLUMN portal INTEGER DEFAULT 0');
    for (const t of this.sql.exec('SELECT id FROM trainees WHERE ext IS NULL ORDER BY created_at').toArray()) this.giveExt(t.id);
    // Phones ping every 20 seconds; this answers without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  /* ---------------- storage helpers ---------------- */
  row(id) {
    const r = this.sql.exec('SELECT * FROM calls WHERE id = ?', id).toArray()[0];
    if (!r) return null;
    r.data = JSON.parse(r.data || '{}');
    return r;
  }
  save(r) {
    this.sql.exec(`INSERT OR REPLACE INTO calls (id, mode, track, scenario_id, title, trainee_id, trainee_name, batch, trainer, status, created_at, answered_at, ended_at, reviewed, score, data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    r.id, r.mode, r.track, r.scenario_id, r.title, r.trainee_id, r.trainee_name, r.batch, r.trainer, r.status,
    r.created_at, r.answered_at || null, r.ended_at || null, r.reviewed ? 1 : 0, r.score == null ? null : r.score, JSON.stringify(r.data || {}));
  }
  trainee(id) { return this.sql.exec('SELECT * FROM trainees WHERE id = ?', id).toArray()[0] || null; }
  giveExt(id) {
    const top = this.sql.exec('SELECT MAX(CAST(ext AS INTEGER)) AS n FROM trainees').toArray()[0].n;
    const ext = String(Math.max(7000, Number(top) || 0) + 1);
    this.sql.exec('UPDATE trainees SET ext = ? WHERE id = ? AND ext IS NULL', ext, id);
    return ext;
  }
  // A trainer's own extension, given the first time that account opens the console and kept after that.
  trainerExt(name) {
    const n = String(name || '').trim().slice(0, 60);
    if (!n) return '';
    const cur = this.sql.exec('SELECT ext FROM trainers WHERE name = ?', n).toArray()[0];
    if (cur && cur.ext) { this.sql.exec('UPDATE trainers SET last_seen = ? WHERE name = ?', now(), n); return cur.ext; }
    const top = this.sql.exec('SELECT MAX(CAST(ext AS INTEGER)) AS n FROM trainers').toArray()[0].n;
    const ext = String(Math.max(TRAINER_EXT, Number(top) || 0) + 1);
    this.sql.exec('INSERT OR REPLACE INTO trainers (name, ext, created_at, last_seen) VALUES (?, ?, ?, ?)', n, ext, now(), now());
    return ext;
  }
  trainerList() { return this.sql.exec('SELECT name, ext, last_seen FROM trainers ORDER BY CAST(ext AS INTEGER)').toArray(); }

  scenario(id) {
    const c = this.sql.exec('SELECT data FROM scenarios WHERE id = ? AND deleted = 0', id).toArray()[0];
    if (c) return JSON.parse(c.data);
    return SCENARIOS.find((s) => s.id === id) || null;
  }

  /* ---------------- sockets ---------------- */
  open(tag) { return this.ctx.getWebSockets(tag).filter((w) => w.readyState === OPEN); }
  byCid(cid) { return cid ? this.open('c:' + cid)[0] || null : null; }
  send(ws, msg) { if (!ws) return; try { ws.send(JSON.stringify(msg)); } catch (e) { /* closing */ } }
  att(ws) { return ws.deserializeAttachment() || {}; }
  setAtt(ws, patch) { const a = Object.assign(this.att(ws), patch); ws.serializeAttachment(a); return a; }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    let who; try { who = JSON.parse(request.headers.get('X-Who') || ''); } catch (e) { who = null; }
    if (!who || !who.role || !who.id) return new Response('Unauthorized', { status: 401 });
    const prof = who.role === 't' ? this.trainee(who.id) : null;
    if (who.role === 't' && (!prof || prof.archived)) return new Response('Unknown trainee', { status: 403 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const cid = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    this.ctx.acceptWebSocket(server, ['c:' + cid, 'u:' + who.id, 'r:' + who.role]);
    const ext = who.role === 'a' ? this.trainerExt(who.id) : (prof ? prof.ext || '' : '');
    const me = { cid, role: who.role, id: who.id, name: prof ? prof.name : who.id, batch: prof ? prof.batch : '', ext, status: who.role === 't' ? 'available' : 'online', hand: false, handAt: 0, call: null, at: now() };
    server.serializeAttachment(me);
    if (prof) this.sql.exec('UPDATE trainees SET last_seen = ? WHERE id = ?', now(), who.id);
    // A phone that reconnects mid-call is told about it, so it can resume.
    const active = this.sql.exec(`SELECT id FROM calls WHERE status IN ('ringing', 'live') AND ${who.role === 't' ? 'trainee_id' : 'trainer'} = ? AND mode = 'live' ORDER BY created_at DESC LIMIT 1`, who.id).toArray()[0];
    this.send(server, { t: 'hello', cid, me, active: active ? this.brief(this.row(active.id), who.role) : null, firm: FIRM.name });
    this.presence();
    // The phone sends its token as a WebSocket subprotocol ("mcv", <token>), so it stays out of URLs and logs.
    const proto = /(^|,\s*)mcv(\s*,|$)/.test(request.headers.get('Sec-WebSocket-Protocol') || '') ? { 'Sec-WebSocket-Protocol': 'mcv' } : {};
    return new Response(null, { status: 101, webSocket: client, headers: proto });
  }

  // What each side is told about a call.
  brief(r, role) {
    const s = r.data.scenario;
    const line = lineOf(s.track);
    const b = { callId: r.id, status: r.status, line, lineLabel: LINES[line].label, lineNumber: LINES[line].number, track: s.track,
      callerId: r.data.withheld ? { name: 'PRIVATE CALLER', number: 'Unknown' } : { name: s.caller.idName, number: s.caller.number },
      createdAt: r.created_at, answeredAt: r.answered_at || null, recording: !!r.data.record, trainer: r.trainer, live: r.data.live || {}, staff: !!r.data.staff };
    if (r.data.conf) b.conf = { parent: r.data.conf.parent, handover: !!r.data.conf.handover, consult: !!r.data.conf.consult, by: r.data.conf.by || 'trainer', kind: r.data.conf.kind || '', from: r.data.conf.from || '' };
    if (r.mode === 'peer') b.peer = { name: r.data.callerName || r.trainer, ext: r.data.callerExt || '', to: r.trainee_name, toExt: (this.trainee(r.trainee_id) || {}).ext || '' };
    if (r.data.handoverFrom) b.handoverFrom = r.data.handoverFrom;
    if (role === 'a') Object.assign(b, { scenario: s, graded: !!r.data.graded, trainee: { id: r.trainee_id, name: r.trainee_name, batch: r.batch, ext: (this.trainee(r.trainee_id) || {}).ext || '' }, note: r.data.note || {}, ticks: r.data.ticks || [], metrics: r.data.metrics || {}, traineeCid: r.data.traineeCid || null });
    else Object.assign(b, { trainerCid: r.data.trainerCid || null, note: r.data.note || {}, hideCases: s.hideCases || [], caseId: r.data.caseId || '' });
    return b;
  }

  // Trainers see every phone that is open; trainees see whether a trainer is on.
  presence(exclude) {
    const all = this.ctx.getWebSockets().filter((w) => w !== exclude && w.readyState === OPEN).map((w) => [w, this.att(w)]);
    const byId = new Map();
    for (const [, a] of all) {
      if (a.role !== 't') continue;
      const cur = byId.get(a.id) || { id: a.id, name: a.name, batch: a.batch, ext: a.ext || '', status: 'away', hand: false, handAt: 0, call: null, tabs: 0 };
      cur.tabs++;
      if (a.status === 'available') cur.status = 'available';
      if (a.hand) { cur.hand = true; cur.handAt = Math.max(cur.handAt, a.handAt || 0); }
      if (a.call) cur.call = a.call;
      if (a.cms) { cur.cms = true; cur.cmsAt = cur.cmsAt && a.cmsAt ? Math.min(cur.cmsAt, a.cmsAt) : (cur.cmsAt || a.cmsAt || 0); }   // when they first opened it   // 🗂 the CMS is open in one of their tabs
      byId.set(a.id, cur);
    }
    const trainers = all.filter(([, a]) => a.role === 'a').map(([, a]) => ({ name: a.name, ext: a.ext || '', call: a.call }));
    const trainees = [...byId.values()];
    // One row per trainer account (a trainer with two tabs open is one trainer), with their own extension.
    const desks = new Map();
    for (const x of trainers) {
      const cur = desks.get(x.name) || { name: x.name, ext: x.ext, call: false };
      if (x.call) cur.call = true;
      if (x.ext) cur.ext = x.ext;
      desks.set(x.name, cur);
    }
    const onTrainers = [...desks.values()];
    for (const [w, a] of all) {
      if (a.role === 'a') this.send(w, { t: 'presence', trainees, trainers, desks: onTrainers });
      // A trainee's own switchboard panel: their batch mates and the trainers who are on.
      else this.send(w, { t: 'presence', trainers: onTrainers.length, desks: onTrainers,
        peers: trainees.filter((x) => !a.batch || !x.batch || x.batch === a.batch)
          .map((x) => ({ id: x.id, name: x.name, batch: x.batch, ext: x.ext, status: x.status, call: !!x.call, hand: !!x.hand, me: x.id === a.id })) });
    }
  }

  // The other party's phone on a call.
  relayAudio(ws, m) {
    if (typeof m.d !== 'string' || m.d.length > 4000 || !m.callId) return;
    const id = String(m.callId), t = now();
    this.auRoutes = this.auRoutes || new Map();
    let rt = this.auRoutes.get(id);
    if (!rt || rt.until < t) {
      const r = this.row(id);
      rt = r && r.status === 'live' ? { a: r.data.trainerCid, t: r.data.traineeCid, tid: r.trainee_id, peer: r.mode === 'peer', until: t + 3000 } : { none: true, until: t + 3000 };
      this.auRoutes.set(id, rt);
      if (this.auRoutes.size > 200) for (const [k, v] of this.auRoutes) if (v.until < t) this.auRoutes.delete(k);
    }
    if (rt.none) return;
    const me = this.att(ws);
    const side = rt.a && me.cid === rt.a && (me.role === 'a' || rt.peer) ? 'a' : me.role === 't' && me.cid === rt.t && me.id === rt.tid ? 't' : null;
    if (!side) return;
    this.send(this.byCid(side === 'a' ? rt.t : rt.a), { t: 'au', callId: id, g: m.g, d: m.d });
  }
  peerOf(r, role) { return this.byCid(role === 'a' ? r.data.traineeCid : r.data.trainerCid); }
  clearCallOn(id) {
    for (const w of this.ctx.getWebSockets()) { const a = this.att(w); if (a.call === id) this.setAtt(w, { call: null }); }
  }

  endCall(r, by, reason) {
    if (!r || !['ringing', 'live'].includes(r.status)) return;
    const t = now();
    const m = r.data.metrics = r.data.metrics || {};
    if (r.status === 'ringing') { r.status = reason === 'declined' ? 'declined' : reason === 'no-answer' ? 'missed' : 'cancelled'; }
    else {
      r.status = 'ended';
      m.talkMs = t - (r.answered_at || t);
      const h = (m.holds || [])[m.holds ? m.holds.length - 1 : 0];
      if (h && !h.end) h.end = t;
    }
    r.ended_at = t; m.endedBy = by; m.endReason = reason || '';
    delete r.data.lost; delete r.data.live;
    (r.data.events = r.data.events || []).push({ t: 'end', by, reason, at: t });
    this.save(r);
    // Every phone of both people hears it (a tab that reloaded mid-call isn't tied to the call yet).
    const msg = { t: 'ended', callId: r.id, by, reason, status: r.status };
    for (const w of this.ctx.getWebSockets()) {
      const a = this.att(w);
      if (a.call === r.id || (a.role === 't' && a.id === r.trainee_id) || (a.role === 'a' && (a.cid === r.data.trainerCid || a.id === r.trainer))) this.send(w, msg);
    }
    this.clearCallOn(r.id);
    this.presence();
    // A merged leg ends with the call it joined; the rest of the conference carries on without it.
    const legs = (r.data.legs || []).slice();
    if (legs.length) { r.data.legs = []; this.save(r); legs.forEach((id) => { const x = this.row(id); if (x && ['ringing', 'live'].includes(x.status)) this.endCall(x, by, 'conference-ended'); }); }
    if (r.data.conf) { const p = this.row(r.data.conf.parent); if (p && p.status === 'live') { this.txLegEnded(p, r); this.confTell(p); } }
    if (r.status === 'ended' && !r.data.conf && r.mode !== 'peer') this.scheduleGrade(r.id).catch(() => {});
  }

  /* ---------------- ↪ the trainee's own transfers to another trainee ----------------
     A trainee on a call from their trainer can hand the caller to another trainee's line, the way the trainer's
     ↪ Transfer on does (the trainer's console is the bridge either way, so the trainer stays the caller):
       cold    the other phone rings; when it's answered this call ends and the caller carries on with them;
       warm    the caller waits on hold while the trainee speaks to the other trainee first (only the two of them
               hear each other), then ↪ completes the transfer, 👥 merges all three, or takes the caller back;
       merge   👥 the other trainee is rung straight into the call: everyone hears everyone. */
  // The trainee's transfer to another trainee that is ringing or in its warm word, on this call.
  txLeg(p) { return this.legsOf(p).find((x) => x.data.conf && x.data.conf.by === 'trainee' && x.data.conf.kind !== 'merge') || null; }
  // That transfer's leg ended (not answered, declined, or the other trainee hung up): the trainee is told, and has the caller back on hold.
  txLegEnded(p, leg) {
    if (!leg.data.conf || leg.data.conf.by !== 'trainee') return;
    const tx = ((p.data.metrics && p.data.metrics.transfers) || []).find((x) => x.legId === leg.id && !x.result);
    if (!tx) return;
    tx.result = leg.status === 'ended' ? 'returned' : leg.status === 'declined' ? 'declined' : 'no-answer'; tx.done = now();
    this.setLive(p, { transfer: null, lastTransfer: { to: tx.to, ext: tx.ext, result: tx.result } });
    this.save(p);
    this.send(this.byCid(p.data.traineeCid), { t: 'transfer-result', callId: p.id, legId: leg.id, result: tx.result === 'returned' ? 'hung-up' : tx.result, to: tx.to, ext: tx.ext });
  }

  /* ↪ The caller is handed over to the trainee on this leg: the first trainee's call ends (and is graded on its own),
     and this one becomes the call on the trainer's line. The console is told first, so it moves the line over
     before it hears that the first call ended. */
  promoteLeg(r, parent) {
    const from = r.data.conf.from || (parent ? parent.trainee_name : '');
    const byTrainee = r.data.conf.by === 'trainee';
    delete r.data.conf;
    r.data.handoverFrom = from;
    this.save(r);
    const trainerWs = this.byCid(r.data.trainerCid);
    if (trainerWs) this.setAtt(trainerWs, { call: r.id });
    this.send(trainerWs, { t: 'handover', callId: r.id, from, parent: parent ? parent.id : '', by: byTrainee ? 'trainee' : 'trainer' });
    this.send(this.byCid(r.data.traineeCid), { t: 'handed', callId: r.id, from });
    if (!parent) return;
    parent.data.legs = (parent.data.legs || []).filter((id) => id !== r.id);
    if (byTrainee) {
      const tx = ((parent.data.metrics && parent.data.metrics.transfers) || []).find((x) => x.legId === r.id && !x.result);
      if (tx) { tx.result = 'connected'; tx.done = now(); }
      this.setLive(parent, { transfer: null });
    }
    this.save(parent);
    if (parent.status === 'live') this.endCall(parent, byTrainee ? 'trainee' : 'trainer', byTrainee ? 'transferred' : 'handover');
  }

  /* ---------------- 👥 conference legs ---------------- */
  // The calls merged into this one that are still on the line.
  legsOf(p) { return ((p.data && p.data.legs) || []).map((id) => this.row(id)).filter((x) => x && ['ringing', 'live'].includes(x.status)); }
  // Tells everyone on a conference who else is on it, and the trainer what each leg is doing.
  confTell(p) {
    if (!p) return;
    const legs = this.legsOf(p);
    // A trainee a transfer is ringing (or who is having a warm word with the trainee before taking the caller) isn't on the conference.
    const merged = legs.filter((x) => !(x.data.conf && (x.data.conf.consult || x.data.conf.handover)));
    const names = [p.trainee_name, ...merged.map((x) => x.trainee_name)];
    for (const r of [p, ...merged]) {
      this.send(this.peerOf(r, 'a'), { t: 'conf-parties', callId: r.id, on: merged.length > 0, trainer: p.trainer, names, others: names.filter((n) => n !== r.trainee_name) });
    }
    this.send(this.byCid(p.data.trainerCid), { t: 'conf-state', callId: p.id,
      legs: legs.map((x) => ({ callId: x.id, status: x.status, ringAt: x.created_at, answeredAt: x.answered_at || null, consult: !!(x.data.conf && x.data.conf.consult), by: (x.data.conf && x.data.conf.by) || 'trainer',
        trainee: { id: x.trainee_id, name: x.trainee_name, batch: x.batch, ext: (this.trainee(x.trainee_id) || {}).ext || '' } })) });
  }

  // What's happening on the line now (so a phone that reloads can show it again).
  setLive(r, patch) { r.data.live = Object.assign({}, r.data.live || {}, patch); }

  async armAlarm(at) {
    const cur = await this.ctx.storage.getAlarm();
    if (!cur || cur > at) await this.ctx.storage.setAlarm(at);
  }

  // Rings out unanswered calls, ends calls whose phone didn't come back, and ends calls that ran too long
  // (live calls after 2 hours; practice calls a little after their time limit, even if the tab was closed).
  async alarm() {
    const t = now();
    const aiMs = (Math.min(15, Math.max(2, Number(this.env.AI_MAX_MINUTES) || 8)) + 2) * 60000;
    let next = 0;
    const want = (at) => { next = next ? Math.min(next, at) : at; };
    for (const x of this.sql.exec(`SELECT id FROM calls WHERE status IN ('ringing', 'live')`).toArray()) {
      const r = this.row(x.id);
      if (r.mode === 'ai') {
        if (t - r.created_at >= aiMs) { r.status = 'ended'; r.ended_at = t; r.data.metrics = Object.assign({ endedBy: 'caller', endReason: 'time-limit' }, r.data.metrics || {}); this.save(r); if (r.data.assigned) { this.freePhones(r); this.tellTrainers({ t: 'ai-call', call: this.aiBrief(r) }); } }
        else want(r.created_at + aiMs);
        continue;
      }
      if (r.status === 'ringing') {
        if (t - r.created_at >= RING_MS) this.endCall(r, 'system', 'no-answer'); else want(r.created_at + RING_MS);
        continue;
      }
      const lost = r.data.lost || {};
      const gone = ['a', 't'].find((role) => lost[role] && t - lost[role] >= GRACE_MS);
      if (gone) { this.endCall(r, gone === 'a' ? 'trainer' : 'trainee', 'disconnected'); continue; }
      ['a', 't'].forEach((role) => { if (lost[role]) want(lost[role] + GRACE_MS); });
      const end = (r.answered_at || r.created_at) + MAX_CALL_MS;
      if (t >= end) this.endCall(r, 'system', 'time-limit'); else want(end);
    }
    if (next) await this.ctx.storage.setAlarm(next + 250);
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 100000) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const me = this.att(ws);
    const t = now();
    const err = (msg) => this.send(ws, { t: 'error', msg });
    // 🛟 The fallback relay's audio (public/js/phone.js CallAudio): ~17 frames a second each way, so it's passed on
    // from a small cache of who is on which call (refreshed every 3 s) instead of reading the call each time.
    if (m.t === 'au') { this.relayAudio(ws, m); return; }
    const r = m.callId ? this.row(String(m.callId)) : null;
    // Which end of the call this phone is: 'a' the caller's end (the trainer — or, on a 🤝 practice call between two
    // trainees, the trainee who dialed it), 't' the trainee who took the call. Everything below goes by the end, not the role.
    const side = !r ? null : ((me.role === 'a' || r.mode === 'peer') && r.data.trainerCid === me.cid) ? 'a' : (me.role === 't' && r.trainee_id === me.id) ? 't' : null;
    const party = !!side;

    switch (m.t) {
      case 'status':
        if (me.role === 't') { this.setAtt(ws, { status: m.status === 'away' ? 'away' : 'available' }); this.presence(); }
        return;
      case 'hand':
        if (me.role === 't') { this.setAtt(ws, { hand: !!m.up, handAt: m.up ? t : 0 }); this.presence(); }
        return;
      /* 🗂 A trainee opened (or closed) the CMS, on a call or not: every trainer's console opens the CMS's
         👁 Watch live on them, and the switchboard shows who has it open. */
      case 'cms-open': {
        if (me.role !== 't') return;
        const was = !!this.att(ws).cms;
        // Another of their tabs already had it open: not a new opening.
        const other = this.ctx.getWebSockets().some((w) => w !== ws && w.readyState === OPEN && this.att(w).role === 't' && this.att(w).id === me.id && this.att(w).cms);
        // A phone that reconnected (a network blip, a deploy) says so and keeps when it first opened the CMS; a new
        // opening is stamped here (another tab of theirs already open: its time), so no two computers' clocks are compared.
        const earliest = this.ctx.getWebSockets().filter((w) => w !== ws && w.readyState === OPEN && this.att(w).role === 't' && this.att(w).id === me.id && this.att(w).cms && this.att(w).cmsAt).map((w) => this.att(w).cmsAt);
        const since = earliest.length ? Math.min(...earliest) : m.resend && Number(m.since) > 0 && Number(m.since) <= t && t - Number(m.since) < 12 * 3600000 ? Number(m.since) : t;
        const at = this.setAtt(ws, { cms: !!m.on, cmsAt: m.on ? (was ? this.att(ws).cmsAt || since : since) : 0 }).cmsAt;
        if (m.on) this.send(ws, { t: 'cms-at', at });   // the phone keeps the switchboard's time for a reconnect
        // The trainers hear of a new opening before the presence that shows it, so the console announces it.
        if (m.on && !was && !other && !m.resend) {
          const prof = this.trainee(me.id) || {};
          const msg = { t: 'cms-open', trainee: { id: me.id, name: prof.name || me.name, batch: prof.batch || me.batch || '', ext: prof.ext || me.ext || '' }, at: t };
          for (const w of this.ctx.getWebSockets()) if (w.readyState === OPEN && this.att(w).role === 'a') this.send(w, msg);
        }
        this.presence();
        return;
      }

      /* ----- 🤖 the trainer sends an AI caller to a trainee's phone -----
         The AI plays the caller (the call picked, or a random one on the line); the trainee's phone rings like any call,
         and their browser runs the conversation (as on 🎧 Practice). The trainer follows it live (transcript and note)
         and the AI reviews it when the note is in. */
      case 'ai-ring': {
        if (me.role !== 'a') return;
        const tr = this.trainee(String(m.traineeId || ''));
        if (!tr || tr.archived) return this.send(ws, { t: 'ai-failed', reason: 'Dial a trainee first.' });
        // One call, or a few for the AI to draw from (🎭 AI caller setup), or none: a random call on the line.
        const ids = (Array.isArray(m.scenarioIds) ? m.scenarioIds : m.scenarioId ? [m.scenarioId] : []).map(String).filter(Boolean).slice(0, 60);
        let s = null;
        if (ids.length) {
          const picked = ids.map((id) => this.scenario(id)).filter(Boolean);
          if (!picked.length) return this.send(ws, { t: 'ai-failed', reason: 'That call isn\'t in the library any more.' });
          const playable = picked.filter((x) => x.ai !== false);
          if (!playable.length) return this.send(ws, { t: 'ai-failed', reason: picked.length === 1 ? `"${picked[0].title}" is live-only: the AI can't play it. Pick another call, or ring it yourself.` : 'None of those calls can be played by the AI: they are live-only.' });
          s = playable[Math.floor(Math.random() * playable.length)];
        }
        if (!s) {
          const track = TRACKS[m.track] ? m.track : 'reception';
          const pool = this.listScenarios().filter((x) => x.track === track && x.ai !== false);
          if (!pool.length) return this.send(ws, { t: 'ai-failed', reason: 'No call on this line can be played by the AI.' });
          s = pool[Math.floor(Math.random() * pool.length)];
        }
        const phones = this.open('u:' + tr.id).filter((w) => this.att(w).role === 't');
        if (!phones.length) return this.send(ws, { t: 'ai-failed', reason: `${tr.name}'s phone isn't open.` });
        if (phones.some((w) => { const a = this.att(w); if (!a.call) return false; const c = this.row(a.call); return c && ['ringing', 'live'].includes(c.status); })) return this.send(ws, { t: 'ai-failed', reason: `${tr.name} is on another call.` });
        if (this.countUsage(me.id, 'aiassign', 3600000) >= 120) return this.send(ws, { t: 'ai-failed', reason: 'That\'s a lot of AI calls this hour. Try again in a little while.' });
        this.logUsage(me.id, 'aiassign');
        const line = lineOf(s.track);
        const r2 = { id: newId(), mode: 'ai', track: s.track, scenario_id: s.id, title: s.title, trainee_id: tr.id, trainee_name: tr.name, batch: tr.batch, trainer: me.name,
          status: 'live', created_at: t, answered_at: t,
          data: { scenario: s, assigned: { by: me.name, cid: me.cid, at: t }, graded: !!m.graded, voice: voiceOk(m.voice), metrics: {}, note: {}, transcript: [], events: [{ t: 'ring', at: t }] } };
        this.save(r2);
        phones.forEach((w) => this.setAtt(w, { call: r2.id, hand: false, handAt: 0 }));
        const view = traineeView(s);
        phones.forEach((w) => this.send(w, { t: 'ai-incoming', callId: r2.id, scenario: view, line, lineLabel: LINES[line].label, lineNumber: LINES[line].number,
          callerId: view.callerId, trainer: me.name, graded: !!m.graded }));
        this.tellTrainers({ t: 'ai-call', call: this.aiBrief(r2) });
        await this.armAlarm(t + (Math.min(15, Math.max(2, Number(this.env.AI_MAX_MINUTES) || 8)) + 2) * 60000);
        this.presence();
        return;
      }
      case 'ai-answer': {   // the trainee picked up (the other tabs stop ringing)
        if (!party || r.mode !== 'ai' || !r.data.assigned || r.status !== 'live') return;
        r.data.assigned.answeredAt = t; r.answered_at = t;
        this.save(r);
        for (const w of this.open('u:' + me.id)) if (w !== ws) { this.setAtt(w, { call: null }); this.send(w, { t: 'taken', callId: r.id }); }
        this.tellTrainers({ t: 'ai-call', call: this.aiBrief(r) });
        return;
      }
      case 'ai-decline': {   // not answered: declined, busy, or rang out
        if (!party || r.mode !== 'ai' || !r.data.assigned || r.status !== 'live' || r.data.assigned.answeredAt) return;
        const why = ['declined', 'busy', 'no-answer'].includes(m.reason) ? m.reason : 'declined';
        r.status = why === 'no-answer' ? 'missed' : why === 'declined' ? 'declined' : 'cancelled'; r.ended_at = t;
        r.data.assigned.outcome = why;
        this.save(r);
        this.freePhones(r);
        this.tellTrainers({ t: 'ai-call', call: this.aiBrief(r) });
        return;
      }
      case 'ai-line': {   // what was said, as it's transcribed, for the trainer following the call
        if (!party || me.role !== 't' || r.mode !== 'ai' || !r.data.assigned || r.status !== 'live') return;
        this.tellTrainers({ t: 'ai-line', callId: r.id, who: m.who === 'caller' ? 'caller' : 'trainee', id: String(m.id || '').slice(0, 40), text: String(m.text || '').slice(0, 2000) });
        return;
      }
      case 'ai-stop': {   // a trainer ends an AI call they're following
        if (me.role !== 'a' || !r || r.mode !== 'ai' || !r.data.assigned || r.status !== 'live') return;
        for (const w of this.open('u:' + r.trainee_id)) this.send(w, { t: 'ai-stop', callId: r.id });
        return;
      }

      /* ----- 🤝 a trainee dials another trainee: a practice call between the two of them -----
         The one who dials plays the caller; the one who answers takes the call as at the front desk (Hold, Transfer
         to a firm extension, the note, Case lookup). It isn't graded or recorded, and it ends if either phone closes. */
      case 'dial': {
        if (me.role !== 't') return;
        const fail = (reason) => this.send(ws, { t: 'dial-failed', reason });
        if (me.call) { const cur = this.row(me.call); if (cur && ['ringing', 'live'].includes(cur.status)) return fail('You are already on a call.'); this.setAtt(ws, { call: null }); }
        const ext = String(m.ext || '').replace(/\D/g, '').slice(0, 6);
        const tr = this.sql.exec('SELECT * FROM trainees WHERE ext = ?', ext).toArray()[0];
        if (!tr || tr.archived) return fail(`No trainee has extension ${ext || '…'}.`);
        if (tr.id === me.id) return fail('That\'s your own extension.');
        if (this.countUsage(me.id, 'dial', 3600000) >= 60) return fail('That\'s a lot of calls this hour. Try again in a little while.');
        const phones = this.open('u:' + tr.id).filter((w) => this.att(w).role === 't');
        if (!phones.length) return fail(`${tr.name} isn't online.`);
        if (phones.some((w) => { const a = this.att(w); if (!a.call) return false; const c = this.row(a.call); return c && ['ringing', 'live'].includes(c.status); })) return fail(`${tr.name} is on another call.`);
        this.logUsage(me.id, 'dial');
        const base = openCall(String(m.track || 'reception'));
        const s = Object.assign({}, base, { title: `Practice call from ${me.name}`, facts: `A practice call between trainees: ${me.name} plays the caller.`,
          caller: Object.assign({}, base.caller, { role: `Played by ${me.name}`, idName: String(me.name || 'CALLER').toUpperCase().slice(0, 40), number: me.ext ? 'Ext ' + me.ext : '' }) });
        const r2 = { id: newId(), mode: 'peer', track: s.track, scenario_id: s.id, title: s.title, trainee_id: tr.id, trainee_name: tr.name, batch: tr.batch, trainer: me.name,
          status: 'ringing', created_at: t, data: { scenario: s, trainerCid: me.cid, callerId: me.id, callerName: me.name, callerExt: me.ext || '', graded: false, record: false, metrics: {}, note: {}, ticks: [], events: [{ t: 'ring', at: t }] } };
        this.save(r2);
        this.setAtt(ws, { call: r2.id, hand: false, handAt: 0 });
        phones.forEach((w) => { this.setAtt(w, { call: r2.id, hand: false, handAt: 0 }); this.send(w, Object.assign({ t: 'incoming' }, this.brief(r2, 't'))); });
        this.send(ws, Object.assign({ t: 'dialing' }, this.brief(r2, 't')));
        await this.armAlarm(t + RING_MS);
        this.presence();
        return;
      }

      /* ----- the trainer rings a trainee ----- */
      case 'ring': {
        if (me.role !== 'a') return;
        if (me.call) { const cur = this.row(me.call); if (cur && ['ringing', 'live'].includes(cur.status)) return err('You are already on a call. Hang up first.'); this.setAtt(ws, { call: null }); }
        // No call picked: an open call on the line of the track the trainer is on (the trainer improvises the caller).
        const s = m.scenarioId ? this.scenario(String(m.scenarioId)) : openCall(String(m.track || 'reception'));
        const tr = this.trainee(String(m.traineeId || ''));
        if (!tr) return err('Dial a trainee first.');
        if (!s) return err('That call isn\'t in the library any more. Pick another, or ring without one.');
        const phones = this.open('u:' + tr.id).filter((w) => this.att(w).role === 't');
        if (!phones.length) return this.send(ws, { t: 'ring-failed', reason: `${tr.name} isn't online.` });
        if (phones.some((w) => { const a = this.att(w); if (!a.call) return false; const c = this.row(a.call); return c && ['ringing', 'live'].includes(c.status); })) return this.send(ws, { t: 'ring-failed', reason: `${tr.name} is on another call.` });
        const r2 = { id: newId(), mode: 'live', track: s.track, scenario_id: s.id, title: s.title, trainee_id: tr.id, trainee_name: tr.name, batch: tr.batch, trainer: me.name,
          status: 'ringing', created_at: t, data: { scenario: s, trainerCid: me.cid, graded: !!m.graded, record: m.record !== false || !!m.graded, withheld: !!m.withhold, staff: m.staff !== false, metrics: {}, note: {}, ticks: [], events: [{ t: 'ring', at: t }] } };
        this.save(r2);
        this.setAtt(ws, { call: r2.id });
        phones.forEach((w) => { this.setAtt(w, { call: r2.id, hand: false, handAt: 0 }); this.send(w, Object.assign({ t: 'incoming' }, this.brief(r2, 't'))); });
        this.send(ws, Object.assign({ t: 'ringing' }, this.brief(r2, 'a')));
        await this.armAlarm(t + RING_MS);
        this.presence();
        return;
      }
      case 'cancel':
        // A cancel that crosses the trainee's answer still ends the call.
        if (side === 'a') this.endCall(r, 'trainer', r.status === 'live' ? 'hangup' : m.reason === 'no-answer' ? 'no-answer' : 'cancelled');
        return;

      /* ----- the trainee answers or declines ----- */
      case 'accept': {
        if (side !== 't') return;
        if (r.status !== 'ringing') return this.send(ws, { t: 'gone', callId: r.id, status: r.status });
        r.status = 'live'; r.answered_at = t;
        r.data.traineeCid = me.cid;
        r.data.metrics.ringMs = t - r.created_at;
        r.data.events.push({ t: 'answer', at: t });
        this.save(r);
        for (const w of this.open('u:' + me.id)) if (w !== ws) { this.setAtt(w, { call: null }); this.send(w, { t: 'taken', callId: r.id }); }
        this.setAtt(ws, { call: r.id });
        const trainer = this.byCid(r.data.trainerCid);
        this.send(trainer, { t: 'accepted', callId: r.id, traineeCid: me.cid, ringMs: r.data.metrics.ringMs });
        this.send(ws, Object.assign({ t: 'connected' }, this.brief(r, 't')));
        if (!trainer) { r.data.lost = { a: t }; this.save(r); await this.armAlarm(t + GRACE_MS); }
        await this.armAlarm(t + MAX_CALL_MS);
        this.presence();
        if (r.data.conf) {
          const parent = this.row(r.data.conf.parent);
          if (r.data.conf.handover) this.promoteLeg(r, parent);
          else if (r.data.conf.consult) {
            // ↪ A warm transfer: the two trainees speak first, and the caller stays on hold until it's handed over.
            if (parent) {
              const tx = ((parent.data.metrics && parent.data.metrics.transfers) || []).find((x) => x.legId === r.id && !x.result);
              if (tx) tx.consultAt = t;
              this.setLive(parent, { transfer: Object.assign({}, (parent.data.live || {}).transfer, { state: 'consult' }) });
              this.save(parent);
              this.send(this.byCid(parent.data.traineeCid), { t: 'tx-answered', callId: parent.id, legId: r.id, name: r.trainee_name });
            }
          } else this.confTell(parent);
        }
        return;
      }
      case 'decline':   // busy: the trainee is on a practice call
        if (side === 't' && r.status === 'ringing') this.endCall(r, 'trainee', m.busy ? 'busy' : 'declined');
        return;

      /* ----- WebRTC signaling: passed straight to the other phone ----- */
      case 'signal': {
        if (!party || r.status !== 'live') return;
        this.send(this.peerOf(r, side), { t: 'signal', callId: r.id, data: m.data });
        return;
      }

      /* ----- what happens on the call ----- */
      case 'hold': {
        if (side !== 't' || r.status !== 'live') return;
        const holds = r.data.metrics.holds = r.data.metrics.holds || [];
        const last = holds[holds.length - 1];
        if (m.on && !(last && !last.end)) holds.push({ start: t });
        if (!m.on && last && !last.end) last.end = t;
        const open = holds[holds.length - 1];
        this.setLive(r, { held: !!(open && !open.end), holdAt: open && !open.end ? open.start : 0 });
        this.save(r);
        this.send(this.peerOf(r, 't'), { t: 'hold', callId: r.id, on: !!m.on, at: t });
        return;
      }
      case 'cms':     // 🗂 the trainee opened the CMS on this call: the trainer's console watches their CMS screen
        if (!party || side !== 't' || !['connecting', 'live', 'ended'].includes(r.status)) return;
        if (!(r.data.live || {}).traineeCms) { this.setLive(r, { traineeCms: true }); this.save(r); }
        this.send(this.peerOf(r, side), { t: 'cms', callId: r.id });
        return;
      case 'mute':
        if (!party || r.status !== 'live') return;
        this.setLive(r, side === 't' ? { traineeMuted: !!m.on } : { trainerMuted: !!m.on }); this.save(r);
        this.send(this.peerOf(r, side), { t: 'mute', callId: r.id, on: !!m.on });
        return;
      /* ----- ↪ the trainee transfers the caller to a firm extension -----
         Cold: the extension rings and the trainer (the caller) says what happens: picks up, no answer or voicemail.
         Warm (kind 'warm'): the trainer can answer as the person at the extension (result 'consult'): the trainee
         announces the caller to them first, then completes the transfer (transfer-complete) or takes the caller back. */
      case 'transfer': {
        if (side !== 't' || r.status !== 'live') return;
        const d = FIRM.directory.find((x) => x.ext === String(m.ext));
        if (!d) return;
        if (this.txLeg(r)) return this.send(ws, { t: 'tx-failed', callId: r.id, reason: 'A transfer to another trainee is still on: finish it or take the caller back first.' });
        const kind = m.kind === 'warm' ? 'warm' : 'cold';
        const txs = r.data.metrics.transfers = r.data.metrics.transfers || [];
        const pending = txs[txs.length - 1];
        if (pending && !pending.result) pending.result = 'cancelled';
        // 🏢 The department the trainee picked in the transfer picker, and the one the extension is in (graded together).
        const pickDept = (FIRM.departments || []).some((y) => y.id === m.dept) ? m.dept : '';
        const staff = !!r.data.staff && r.mode !== 'peer';
        const x = { to: d.name, ext: d.ext, role: d.role, dept: d.dept || '', kind, unavailable: (r.data.scenario.unavailable || []).includes(d.ext), staff };
        const tx = { to: d.name, ext: d.ext, at: t, result: null, kind, dept: d.dept || '', pickDept, staff };
        txs.push(tx);
        // 🤝 A practice call between trainees has nobody to play the extension: it answers as the call says it would.
        if (r.mode === 'peer') {
          tx.result = x.unavailable ? 'no-answer' : 'connected'; tx.done = t;
          this.setLive(r, { transfer: null, lastTransfer: { to: tx.to, ext: tx.ext, result: tx.result } });
          this.save(r);
          this.send(ws, { t: 'transfer-result', callId: r.id, result: tx.result, to: tx.to, ext: tx.ext });
          if (tx.result === 'connected') this.endCall(r, 'trainee', 'transferred');
          return;
        }
        this.setLive(r, { transfer: x });
        this.save(r);
        this.send(this.peerOf(r, 't'), Object.assign({ t: 'transfer', callId: r.id }, x));
        // 🧑‍💼 The firm's staff answer transfers on this call (the trainer's choice): the trainee's phone rings the
        // extension, and its staff member (or its voicemail, when the call says they're out) answers there.
        if (staff) this.send(ws, { t: 'transfer-ring', callId: r.id, ext: d.ext, to: d.name, kind, unavailable: x.unavailable });
        return;
      }
      case 'staff-line': {   // 🧑‍💼 what the trainee and the staff member say, for the trainer following the call
        if (side !== 't' || r.status !== 'live' || !r.data.staff) return;
        this.send(this.peerOf(r, 't'), { t: 'staff-line', callId: r.id, id: String(m.id || '').slice(0, 40), who: m.who === 'staff' ? 'staff' : 'trainee', text: String(m.text || '').slice(0, 1500) });
        return;
      }
      case 'staff-log': {   // …and the whole conversation, kept on the transfer for the scorecard and the AI grade
        if (side !== 't' || !['live', 'ended'].includes(r.status) || !r.data.staff) return;
        const tx = (r.data.metrics.transfers || []).filter((x) => x.ext === String(m.ext || '') && x.consultAt).slice(-1)[0];
        if (!tx) return;
        tx.consult = (Array.isArray(m.lines) ? m.lines : []).slice(0, 80).map((l) => ({ who: l && l.who === 'staff' ? 'staff' : 'trainee', text: String((l && l.text) || '').slice(0, 1500) })).filter((l) => l.text);
        tx.voice = m.mode === 'text' ? 'text' : 'voice';
        this.save(r);
        return;
      }
      case 'transfer-complete': {   // warm: the trainee announced the caller, and hands them over
        if (side !== 't' || r.status !== 'live') return;
        const tx = (r.data.metrics.transfers || []).slice(-1)[0];
        if (!tx || tx.result || !tx.consultAt) return;
        tx.result = 'connected'; tx.done = t;
        this.setLive(r, { transfer: null, lastTransfer: { to: tx.to, ext: tx.ext, result: 'connected' } });
        this.save(r);
        this.endCall(r, 'trainee', 'transferred');
        return;
      }
      case 'transfer-cancel': {   // the trainee took the caller back before the extension answered (or after a warm word with it)
        if (side !== 't' || r.status !== 'live') return;
        const tx = (r.data.metrics.transfers || []).slice(-1)[0];
        if (!tx || tx.result || tx.legId) return;
        tx.result = tx.consultAt ? 'returned' : 'cancelled'; tx.done = t;
        this.setLive(r, { transfer: null });
        this.save(r);
        this.send(this.peerOf(r, 't'), { t: 'transfer-cancel', callId: r.id });
        return;
      }
      case 'transfer-result': {
        // The trainer answers as the extension, or (🧑‍💼 the staff answer transfers on this call) the trainee's phone says what happened.
        if (r.status !== 'live' || !(side === 'a' || (side === 't' && r.data.staff))) return;
        const tx = (r.data.metrics.transfers || []).slice(-1)[0];
        if (!tx || tx.result || tx.legId) return;
        const result = ['connected', 'no-answer', 'voicemail', 'consult'].includes(m.result) ? m.result : 'no-answer';
        if (result === 'consult') {   // warm: the trainer answers as the person at the extension, and the trainee speaks to them first
          if (tx.kind !== 'warm' || tx.consultAt) return;
          tx.consultAt = t;
          this.setLive(r, { transfer: Object.assign({}, (r.data.live || {}).transfer, { state: 'consult' }) });
          this.save(r);
          this.send(this.peerOf(r, side), { t: 'transfer-result', callId: r.id, result, to: tx.to, ext: tx.ext, staff: side === 't' });
          return;
        }
        tx.result = result; tx.done = t;
        this.setLive(r, { transfer: null, lastTransfer: { to: tx.to, ext: tx.ext, result } });
        this.save(r);
        this.send(this.peerOf(r, side), { t: 'transfer-result', callId: r.id, result, to: tx.to, ext: tx.ext, staff: side === 't' });
        if (result === 'connected') this.endCall(r, 'trainee', 'transferred');
        return;
      }
      case 'timeout':   // the trainer pauses the role-play to coach, then resumes it
        if (!party || r.status !== 'live' || me.role !== 'a') return;
        r.data.events.push({ t: m.on ? 'coach' : 'resume', at: t });
        this.setLive(r, { coaching: !!m.on });
        this.save(r);
        this.send(this.peerOf(r, 'a'), { t: 'timeout', callId: r.id, on: !!m.on, msg: String(m.msg || '').slice(0, 300) });
        return;
      case 'class':   // the trainer's Class view is playing this call into a Google Meet
        if (!party || me.role !== 'a' || r.status !== 'live') return;
        this.setLive(r, { classOn: !!m.on }); this.save(r);
        this.send(this.peerOf(r, 'a'), { t: 'class', callId: r.id, on: !!m.on });
        return;
      case 'note': {
        if (side !== 't' || !['live', 'ended'].includes(r.status)) return;
        if (r.data.noteSubmittedAt) return;
        r.data.note = cleanNote(r.track, m.note);
        this.save(r);
        this.send(this.byCid(r.data.trainerCid), { t: 'note', callId: r.id, note: r.data.note });
        return;
      }
      /* ----- 🔎 Case lookup: the case file the trainee is working from -----
         The trainee opens a file during the call and marks it as the one the call is about; the
         trainer sees it live (right file or wrong one), and the grade says which they worked from. */
      case 'case': {
        if (side !== 't' || !['live', 'ended'].includes(r.status)) return;
        if (r.data.noteSubmittedAt) return;
        const id = String(m.caseId || '').slice(0, 20);
        if (id && !CASES[id]) return;
        const mx = r.data.metrics = r.data.metrics || {};
        const want = (r.data.scenario && r.data.scenario.caseId) || '';
        mx.wantCase = want;
        if (id) {
          mx.casePicks = (mx.casePicks || []).slice(-19);
          if (!mx.casePicks.length || mx.casePicks[mx.casePicks.length - 1].id !== id) mx.casePicks.push({ id, at: t });
        }
        mx.caseId = id;
        mx.rightCase = want ? id === want : null;
        r.data.caseId = id;
        this.save(r);
        const msg = { t: 'case', callId: r.id, caseId: id, name: id ? CASES[id].name : '', want, right: mx.rightCase };
        if (r.data.conf) { const p = this.row(r.data.conf.parent); if (p) this.send(this.byCid(p.data.trainerCid), msg); }
        if (r.data.assigned) this.tellTrainers(msg); else this.send(this.byCid(r.data.trainerCid), msg);
        return;
      }

      /* ----- 👥 Merge calls (a conference) -----
         The trainer, already on a live call, rings a second (or third) trainee and merges them in.
         The extra trainee's phone rings like any call and they answer it the same way; the trainer's
         browser mixes the voices, so everyone on the call hears everyone. The merged legs aren't
         graded or recorded of their own: the conference is one call, recorded on the trainer's side. */
      case 'conf-ring': {
        if (me.role !== 'a') return;
        const p = r;
        const over = !!m.handover;   // ↪ hand the caller to another trainee, instead of merging them in
        if (!p || p.mode !== 'live' || p.status !== 'live' || p.data.trainerCid !== me.cid) return err(`Start a call first, then ${over ? 'transfer it' : 'merge another trainee into it'}.`);
        if (p.data.conf) return err('Merge from the first call on the line, not from a merged one.');
        const tr = this.trainee(String(m.traineeId || ''));
        if (!tr || tr.archived) return this.send(ws, { t: 'conf-failed', callId: p.id, reason: 'Dial the trainee you want to merge in.' });
        const legs = this.legsOf(p);
        if (legs.length >= MAX_CONF) return this.send(ws, { t: 'conf-failed', callId: p.id, reason: `A conference holds you and ${MAX_CONF + 1} trainees.` });
        if (tr.id === p.trainee_id || legs.some((x) => x.trainee_id === tr.id)) return this.send(ws, { t: 'conf-failed', callId: p.id, reason: `${tr.name} is already on this call.` });
        if (over && legs.length) return this.send(ws, { t: 'conf-failed', callId: p.id, reason: 'Drop the merged trainees before you transfer the caller on.' });
        const phones = this.open('u:' + tr.id).filter((w) => this.att(w).role === 't');
        if (!phones.length) return this.send(ws, { t: 'conf-failed', callId: p.id, reason: `${tr.name}'s phone isn't open.` });
        if (phones.some((w) => { const a = this.att(w); if (!a.call) return false; const c = this.row(a.call); return c && ['ringing', 'live'].includes(c.status); })) return this.send(ws, { t: 'conf-failed', callId: p.id, reason: `${tr.name} is on another call.` });
        const s = p.data.scenario;
        // A transferred call is a call of the trainee's own: graded and recorded like any other.
        const r2 = { id: newId(), mode: 'live', track: s.track, scenario_id: s.id, title: s.title + (over ? ' (transferred)' : ' (conference)'), trainee_id: tr.id, trainee_name: tr.name, batch: tr.batch, trainer: me.name,
          status: 'ringing', created_at: t, data: { scenario: s, trainerCid: me.cid, graded: over ? !!p.data.graded : false, record: over ? !!p.data.record : false, withheld: !!p.data.withheld,
            conf: { parent: p.id, handover: over, from: p.trainee_name }, metrics: {}, note: {}, ticks: [], events: [{ t: 'ring', at: t }] } };
        this.save(r2);
        p.data.legs = [...legs.map((x) => x.id), r2.id];
        this.save(p);
        phones.forEach((w) => { this.setAtt(w, { call: r2.id, hand: false, handAt: 0 }); this.send(w, Object.assign({ t: 'incoming' }, this.brief(r2, 't'))); });
        this.send(ws, Object.assign({ t: 'conf-ringing', parent: p.id, handover: over }, this.brief(r2, 'a')));
        await this.armAlarm(t + RING_MS);
        this.presence();
        this.confTell(p);
        return;
      }

      /* ----- ↪ 👥 the trainee transfers the caller to another trainee, or merges one in (see txLeg) ----- */
      case 'tx-ring': {
        if (side !== 't' || r.status !== 'live') return;
        const fail = (reason) => this.send(ws, { t: 'tx-failed', callId: r.id, reason });
        const kind = ['cold', 'warm', 'merge'].includes(m.kind) ? m.kind : 'cold';
        if (r.mode !== 'live') return fail(r.mode === 'peer' ? 'On a practice call between trainees there is no bridge for another trainee: transfer to a firm extension instead.' : 'Transfers to another trainee work on live calls.');
        if (r.data.conf) return fail('You were merged into this call: the trainee who took it transfers it on.');
        const trainerWs = this.byCid(r.data.trainerCid);
        if (!trainerWs || (r.data.lost && r.data.lost.a)) return fail('The caller\'s line is reconnecting: try again in a moment.');
        const tr = m.traineeId ? this.trainee(String(m.traineeId)) : this.sql.exec('SELECT * FROM trainees WHERE ext = ?', String(m.ext || '')).toArray()[0];
        if (!tr || tr.archived) return fail('No trainee has that extension.');
        if (tr.id === me.id) return fail('That\'s your own line.');
        const legs = this.legsOf(r);
        if (this.txLeg(r)) return fail('A transfer is already on: finish it, or take the caller back first.');
        if (kind !== 'merge' && legs.length) return fail('Drop the trainees merged into the call before you transfer it.');
        if (legs.length >= MAX_CONF) return fail(`A conference holds the caller and ${MAX_CONF + 1} trainees.`);
        if (legs.some((x) => x.trainee_id === tr.id)) return fail(`${tr.name} is already on this call.`);
        const pend = (r.data.metrics.transfers || []).slice(-1)[0];
        if (pend && !pend.result) return fail('A transfer is still ringing: take the caller back first.');
        const phones = this.open('u:' + tr.id).filter((w) => this.att(w).role === 't');
        if (!phones.length) return fail(`${tr.name}'s phone isn't open.`);
        if (phones.some((w) => { const a = this.att(w); if (!a.call) return false; const c = this.row(a.call); return c && ['ringing', 'live'].includes(c.status); })) return fail(`${tr.name} is on another call.`);
        const s = r.data.scenario;
        // A transfer may become this caller's call with the other trainee: graded and recorded like the first. A merged trainee joins this call.
        const own = kind !== 'merge';
        const r2 = { id: newId(), mode: 'live', track: s.track, scenario_id: s.id, title: s.title + (kind === 'merge' ? ' (conference)' : ' (transferred)'), trainee_id: tr.id, trainee_name: tr.name, batch: tr.batch, trainer: r.trainer,
          status: 'ringing', created_at: t, data: { scenario: s, trainerCid: r.data.trainerCid, graded: own && !!r.data.graded, record: own && !!r.data.record, withheld: !!r.data.withheld,
            conf: { parent: r.id, handover: kind === 'cold', consult: kind === 'warm', by: 'trainee', kind, from: r.trainee_name }, metrics: {}, note: {}, ticks: [], events: [{ t: 'ring', at: t }] } };
        this.save(r2);
        r.data.legs = [...legs.map((x) => x.id), r2.id];
        if (own) {
          (r.data.metrics.transfers = r.data.metrics.transfers || []).push({ to: tr.name, ext: tr.ext || '', at: t, result: null, kind, trainee: true, legId: r2.id });
          this.setLive(r, { transfer: { to: tr.name, ext: tr.ext || '', kind, trainee: true, legId: r2.id, state: 'ringing' } });
        } else (r.data.metrics.merges = r.data.metrics.merges || []).push({ to: tr.name, ext: tr.ext || '', at: t });
        r.data.events.push({ t: 'tx-' + kind, to: tr.name, at: t });
        this.save(r);
        phones.forEach((w) => { this.setAtt(w, { call: r2.id, hand: false, handAt: 0 }); this.send(w, Object.assign({ t: 'incoming' }, this.brief(r2, 't'))); });
        this.send(trainerWs, Object.assign({ t: 'conf-ringing', parent: r.id, handover: kind === 'cold', consult: kind === 'warm', by: 'trainee', kind, byName: r.trainee_name }, this.brief(r2, 'a')));
        this.send(ws, { t: 'tx-ringing', callId: r.id, legId: r2.id, to: tr.name, ext: tr.ext || '', kind });
        await this.armAlarm(t + RING_MS);
        this.presence();
        if (kind === 'merge') this.confTell(r);
        return;
      }
      case 'tx-cancel': {   // the trainee takes the caller back: the other trainee's phone stops ringing, or the warm word ends
        if (side !== 't' || r.status !== 'live') return;
        const leg = this.txLeg(r); if (!leg) return;
        const tx = (r.data.metrics.transfers || []).find((x) => x.legId === leg.id && !x.result);
        if (tx) { tx.result = tx.consultAt ? 'returned' : 'cancelled'; tx.done = t; }
        this.setLive(r, { transfer: null });
        this.save(r);
        this.endCall(leg, 'trainee', 'cancelled');
        return;
      }
      case 'tx-complete': {   // warm: the other trainee knows who's calling: hand the caller to them
        if (side !== 't' || r.status !== 'live') return;
        const leg = this.txLeg(r);
        if (!leg || leg.status !== 'live' || !leg.data.conf.consult) return;
        this.promoteLeg(leg, r);
        return;
      }
      case 'tx-merge': {   // warm: bring the caller in too, all three on one call
        if (side !== 't' || r.status !== 'live') return;
        const leg = this.txLeg(r);
        if (!leg || leg.status !== 'live' || !leg.data.conf.consult) return;
        Object.assign(leg.data.conf, { consult: false, kind: 'merge' });
        leg.data.graded = false; leg.data.record = false;
        leg.title = r.title + ' (conference)';
        this.save(leg);
        const tx = (r.data.metrics.transfers || []).find((x) => x.legId === leg.id && !x.result);
        if (tx) { tx.result = 'merged'; tx.done = t; }
        (r.data.metrics.merges = r.data.metrics.merges || []).push({ to: leg.trainee_name, at: t });
        this.setLive(r, { transfer: null });
        this.save(r);
        this.send(this.byCid(r.data.trainerCid), { t: 'conf-merged', callId: leg.id, parent: r.id });
        this.send(ws, { t: 'transfer-result', callId: r.id, legId: leg.id, result: 'merged', to: leg.trainee_name });
        this.confTell(r);
        return;
      }

      case 'ticks':   // the trainer's live checklist
        if (!party || me.role !== 'a') return;
        r.data.ticks = (Array.isArray(m.ticks) ? m.ticks : []).map(Number).filter((x) => x >= 0 && x < 30);
        this.save(r);
        return;
      case 'hangup':
        if (party) this.endCall(r, side === 'a' ? 'trainer' : 'trainee', String(m.reason || 'hangup').slice(0, 40));
        return;

      /* ----- a phone that reconnected mid-call picks the call back up ----- */
      case 'resume': {
        if (!r || r.status !== 'live' || !((me.role === 'a' && r.trainer === me.name) || (me.role === 't' && r.trainee_id === me.id))) return this.send(ws, { t: 'gone', callId: m.callId, status: r ? r.status : 'unknown' });
        // The call moves to this phone; a tab that still held it is told, so it stops.
        const oldCid = me.role === 'a' ? r.data.trainerCid : r.data.traineeCid;
        const old = oldCid && oldCid !== me.cid ? this.byCid(oldCid) : null;
        if (old) { this.setAtt(old, { call: null }); this.send(old, { t: 'moved', callId: r.id }); }
        if (me.role === 'a') r.data.trainerCid = me.cid; else r.data.traineeCid = me.cid;
        if (r.data.lost) { delete r.data.lost[me.role]; if (!Object.keys(r.data.lost).length) delete r.data.lost; }
        this.save(r);
        this.setAtt(ws, { call: r.id });
        this.send(ws, Object.assign({ t: 'resumed' }, this.brief(r, me.role)));
        // A console that reloaded can't pick the mixing back up, so a conference ends with the tab
        // that was holding it; the first call carries on.
        if (me.role === 'a' && (r.data.legs || []).length) {
          const legs = this.legsOf(r);
          r.data.legs = []; this.save(r);
          legs.forEach((x) => this.endCall(x, 'trainer', 'conference-ended'));
          if (legs.length) this.send(ws, { t: 'error', msg: `The conference with ${legs.map((x) => x.trainee_name).join(' and ')} ended when this page reloaded; you're back on the call with ${r.trainee_name}.` });
        }
        this.send(this.peerOf(r, me.role), { t: 'peer-back', callId: r.id, cid: me.cid });
        this.presence();
        return;
      }
    }
  }

  async webSocketClose(ws, code) { await this.gone(ws); try { ws.close(code === 1005 ? 1000 : code, 'bye'); } catch (e) {} }
  async webSocketError(ws) { await this.gone(ws); }

  async gone(ws) {
    const me = this.att(ws);
    if (me.call) {
      const r = this.row(me.call);
      // 🤝 A practice call between trainees has no reconnect: it ends when either phone closes.
      if (r && r.mode === 'peer' && ['ringing', 'live'].includes(r.status) && (r.data.trainerCid === me.cid || r.data.traineeCid === me.cid || (r.status === 'ringing' && r.trainee_id === me.id && !this.open('u:' + me.id).some((w) => w !== ws)))) {
        this.endCall(r, r.data.trainerCid === me.cid ? 'trainer' : 'trainee', 'disconnected');
        this.presence(ws);
        return;
      }
      if (r && r.status === 'ringing') {
        if (me.role === 'a' && r.data.trainerCid === me.cid) this.endCall(r, 'trainer', 'cancelled');
      } else if (r && r.status === 'live') {
        const mine = me.role === 'a' ? r.data.trainerCid === me.cid : r.data.traineeCid === me.cid;
        if (mine) {
          r.data.lost = Object.assign({}, r.data.lost, { [me.role]: now() });
          this.save(r);
          this.send(this.peerOf(r, me.role), { t: 'peer-lost', callId: r.id });
          await this.armAlarm(now() + GRACE_MS);
        }
      }
    }
    this.presence(ws);
  }

  /* =========================================================
     Called by the Worker (RPC). Identity is already checked there.
     ========================================================= */
  // A trainee the LSH Training Portal signed in (its ticket, src/portal.js): the Portal checked who they are, so no PIN.
  traineePortalSignIn(id, name, batch) {
    const cur = this.trainee(id);
    if (cur && cur.archived) return { error: 'This account is archived. Ask your trainer to restore it.', status: 403 };
    if (cur) this.sql.exec('UPDATE trainees SET portal = 1, last_seen = ? WHERE id = ?', now(), id);
    else { this.sql.exec('INSERT INTO trainees (id, name, batch, created_at, last_seen, portal) VALUES (?, ?, ?, ?, ?, 1)', id, name, batch, now(), now()); this.giveExt(id); }
    const t = this.trainee(id);
    return { trainee: { id: t.id, name: t.name, batch: t.batch, ext: t.ext || '' } };
  }
  // Each Portal ticket signs someone in once: a ticket copied from the address bar or history is no use.
  claimTicket(sig, exp) {
    if (!sig) return false;
    const t = now();
    this.sql.exec('DELETE FROM tickets WHERE exp < ?', t - 60000);
    if (this.sql.exec('SELECT sig FROM tickets WHERE sig = ?', sig).toArray().length) return false;
    this.sql.exec('INSERT INTO tickets (sig, exp) VALUES (?, ?)', sig, Math.max(Number(exp) || 0, t + 60000));
    return true;
  }
  getTrainee(id) { const t = this.trainee(id); if (t) delete t.pin; return t; }
  listTrainees() {
    return this.sql.exec(`SELECT t.id, t.name, t.batch, t.ext, t.created_at, t.last_seen, t.archived,
      (SELECT COUNT(*) FROM calls c WHERE c.trainee_id = t.id AND c.status = 'ended' AND c.mode = 'live') AS calls,
      (SELECT COUNT(*) FROM calls c WHERE c.trainee_id = t.id AND c.status = 'ended' AND c.mode = 'ai') AS practice,
      (SELECT AVG(score) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.reviewed = 1 AND c.score IS NOT NULL) AS avg,
      (SELECT AVG(score) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'ai' AND c.score IS NOT NULL) AS practiceAvg
      FROM trainees t ORDER BY batch, name`).toArray();
  }
  setArchived(id, archived) { this.sql.exec('UPDATE trainees SET archived = ? WHERE id = ?', archived ? 1 : 0, id); return this.getTrainee(id); }

  /* 📊 Trainee Monitoring (Utilization), on 🛡 Admin: how much of the phone each trainee has actually
     used. Live calls taken, the calls that rang out or were declined, the time they spent on the line
     (and the average call), the holds and transfers they used, and their own practice calls apart from
     the live ones (a practice call is the trainee's own, so it never counts as live work).
     The holds and the transfers are counted out of each call's metrics in its JSON; if this build of
     SQLite has no JSON functions, utilization() falls back to the rest, which are plain columns. */
  utilization() {
    const base = `SELECT t.id, t.name, t.batch, t.ext, t.created_at, t.last_seen, t.archived,
      (SELECT COUNT(*) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.status = 'ended') AS liveCalls,
      (SELECT COUNT(*) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.status = 'missed') AS missed,
      (SELECT COUNT(*) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.status = 'declined') AS declined,
      (SELECT SUM(MAX(c.ended_at - c.answered_at, 0)) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.status = 'ended' AND c.answered_at IS NOT NULL AND c.ended_at IS NOT NULL) AS talkMs,
      (SELECT COUNT(*) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.reviewed = 1 AND c.score IS NOT NULL) AS graded,
      (SELECT AVG(c.score) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.reviewed = 1 AND c.score IS NOT NULL) AS avg,
      (SELECT COUNT(*) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'ai' AND c.status = 'ended') AS practice,
      (SELECT AVG(c.score) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'ai' AND c.score IS NOT NULL) AS practiceAvg,
      (SELECT SUM(MAX(c.ended_at - c.answered_at, 0)) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'ai' AND c.status = 'ended' AND c.answered_at IS NOT NULL AND c.ended_at IS NOT NULL) AS practiceMs`;
    const held = `,
      (SELECT SUM(COALESCE(json_array_length(json_extract(c.data, '$.metrics.holds')), 0)) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.status = 'ended') AS holds,
      (SELECT SUM(COALESCE(json_array_length(json_extract(c.data, '$.metrics.transfers')), 0)) FROM calls c WHERE c.trainee_id = t.id AND c.mode = 'live' AND c.status = 'ended') AS transfers`;
    const tail = ` FROM trainees t ORDER BY batch, name`;
    try { return this.sql.exec(base + held + tail).toArray(); }
    catch (e) { return this.sql.exec(base + tail).toArray(); }
  }

  listScenarios() {
    const custom = this.sql.exec('SELECT data FROM scenarios WHERE deleted = 0 ORDER BY updated_at').toArray().map((x) => JSON.parse(x.data));
    return [...SCENARIOS, ...custom.filter((c) => !SCENARIOS.some((s) => s.id === c.id))];
  }
  saveScenario(o) {
    const s = cleanScenario(o);
    if (SCENARIOS.some((x) => x.id === s.id)) s.id = 'cu_' + crypto.randomUUID().slice(0, 8);
    this.sql.exec('INSERT OR REPLACE INTO scenarios (id, data, updated_at, deleted) VALUES (?, ?, ?, 0)', s.id, JSON.stringify(s), now());
    return s;
  }
  deleteScenario(id) { this.sql.exec('UPDATE scenarios SET deleted = 1, updated_at = ? WHERE id = ?', now(), id); return true; }

  listCalls(f) {
    f = f || {};
    const where = [], args = [];
    if (f.traineeId) { where.push('trainee_id = ?'); args.push(f.traineeId); }
    if (f.batch) { where.push('batch = ?'); args.push(f.batch); }
    if (f.mode) { where.push('mode = ?'); args.push(f.mode); }
    if (f.before) { where.push('created_at < ?'); args.push(Number(f.before)); }
    if (f.done) where.push(`status = 'ended'`);
    if (f.needsReview) where.push(`status = 'ended' AND reviewed = 0 AND data NOT LIKE '%"conf":{"parent"%'`);
    const rows = this.sql.exec(`SELECT * FROM calls ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT ?`, ...args, Math.max(1, Math.min(Math.floor(Number(f.limit)) || 50, 200))).toArray();
    return rows.map((r) => {
      const d = JSON.parse(r.data || '{}');
      return { id: r.id, mode: r.mode, track: r.track, scenarioId: r.scenario_id, title: r.title, traineeId: r.trainee_id, traineeName: r.trainee_name, batch: r.batch, trainer: r.trainer,
        status: r.status, createdAt: r.created_at, answeredAt: r.answered_at, endedAt: r.ended_at, reviewed: !!r.reviewed, score: r.score, draft: !!d.reviewDraft,
        talkMs: d.metrics && d.metrics.talkMs, ringMs: d.metrics && d.metrics.ringMs, recording: !!d.recording, ai: !!d.ai, noteSubmitted: !!d.noteSubmittedAt, reviewSeen: !!(d.review && d.review.seenAt), conf: !!d.conf,
        graded: !!d.graded, aiScore: d.aiScore != null ? d.aiScore : null, autograde: (d.autograde && d.autograde.state) || '' };
    });
  }
  getCall(id) { return this.row(id); }
  deleteCall(id) { this.sql.exec('DELETE FROM calls WHERE id = ?', id); return true; }
  /* 🧹 Clear one batch's call logs (🛡 Admin → Call Logs): every call record of that batch, and no other
     batch's. A call still ringing or on the line is left alone. With `preview` it only counts them.
     Returns the ids, so the Worker can delete their recordings from KV too. */
  clearBatchCalls(batch, preview) {
    const b = String(batch || '').trim().slice(0, 80);
    if (!b) return { ids: [] };
    const where = `batch = ? AND (status IS NULL OR status NOT IN ('ringing', 'connecting', 'live'))`;
    const ids = this.sql.exec(`SELECT id FROM calls WHERE ${where}`, b).toArray().map((r) => r.id);
    if (!preview && ids.length) this.sql.exec(`DELETE FROM calls WHERE ${where}`, b);
    return { ids };
  }

  // A practice call with the AI caller (the trainee's browser runs the call).
  async startAiCall(who, scenarioId, voice, program, graded) {
    const s = this.scenario(scenarioId);
    if (!s) return { error: 'No such scenario', status: 404 };
    if (s.ai === false && who.role !== 'a') return { error: 'This call is for live practice with a trainer only.', status: 403 };
    const t = now();
    const r = { id: newId(), mode: 'ai', track: s.track, scenario_id: s.id, title: s.title, trainee_id: who.id, trainee_name: who.name, batch: who.batch || '', trainer: '',
      status: 'live', created_at: t, answered_at: t, data: { scenario: s, voice: voiceOk(voice), program: programOk(program), graded: !!graded, byTrainer: who.role === 'a', metrics: {}, note: {}, transcript: [], events: [] } };
    this.save(r);
    await this.armAlarm(t + (Math.min(15, Math.max(2, Number(this.env.AI_MAX_MINUTES) || 8)) + 2) * 60000);
    return { id: r.id, scenario: s };
  }

  // Typed practice calls: the conversation is kept here, so the caller's lines are the AI's, not the page's.
  appendTyped(id, who, lines) {
    const r = this.row(id);
    if (!r || r.mode !== 'ai' || r.trainee_id !== who.id || r.status !== 'live') return null;
    r.data.typed = true;
    r.data.transcript = (r.data.transcript || []).concat(lines).slice(-400);
    this.save(r);
    return r.data.transcript;
  }

  /* What a phone may change on a call record once it's placed.
     Trainees: their own note (until they submit it); on AI calls also the transcript, timings and end.
     Trainers: the review. */
  async updateCall(id, who, p) {
    const r = this.row(id);
    if (!r) return { error: 'No such call' };
    const mine = who.role === 't' && r.trainee_id === who.id;
    if (who.role !== 'a' && !mine) return { error: 'Not allowed' };
    const d = r.data;
    if (mine) {
      if (p.note && !d.noteSubmittedAt) { d.note = cleanNote(r.track, p.note); if (d.assigned) r._tell = true; }
      if (p.submit && !d.noteSubmittedAt && r.status !== 'live') { d.noteSubmittedAt = now(); r._grade = 'note'; }
      if (p.seen && d.review && !d.review.seenAt) d.review.seenAt = now();
      if (r.mode === 'ai' && r.status === 'live') {
        if (Array.isArray(p.transcript) && !d.typed) d.transcript = p.transcript.slice(0, 400).map((x) => ({ who: x && x.who === 'caller' ? 'caller' : 'trainee', text: String((x && x.text) || '').slice(0, 1500) })).filter((x) => x.text);
        if (p.metrics && typeof p.metrics === 'object') {
          const m = p.metrics, n = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : undefined);
          d.metrics = { ringMs: n(m.ringMs), talkMs: n(m.talkMs), endedBy: m.endedBy === 'caller' ? 'caller' : 'trainee', endReason: String(m.endReason || '').slice(0, 40),
            holds: (Array.isArray(m.holds) ? m.holds : []).slice(0, 30).map((h) => ({ start: n(h.start), end: n(h.end) })),
            transfers: (Array.isArray(m.transfers) ? m.transfers : []).slice(0, 10).map((x) => ({ to: String(x.to || '').slice(0, 80), ext: String(x.ext || '').slice(0, 8), result: String(x.result || '').slice(0, 20) })),
            voice: m.voice === 'text' ? 'text' : 'voice' };
        }
        if (p.end) { r.status = 'ended'; r.ended_at = now(); r._grade = 'end'; if (d.assigned) r._freed = true; }
      }
    }
    // The trainee only ever sees the review that was sent; a saved draft stays with the trainer until sent.
    if (who.role === 'a' && p.review) {
      const v = p.review, str = (x, n) => String(x == null ? '' : x).slice(0, n);
      const score5 = (x) => { const n = Math.round(Number(x)); return n >= 1 && n <= 5 ? n : null; };
      const criteria = (Array.isArray(v.criteria) ? v.criteria : []).slice(0, 24).map((c) => ({ name: str(c.name, 80), score: score5(c.score), evaluation: str(c.evaluation, 1500) }));
      const sc = weightedScore(r.track, criteria, this.getSettings().weights);
      const rev = { verdict: str(v.verdict, 80), summary: str(v.summary, 3000), criteria,
        goals: (Array.isArray(v.goals) ? v.goals : []).slice(0, 20).map((g) => ({ goal: str(g.goal, 300), met: ['yes', 'partly', 'no', 'n/a'].includes(g.met) ? g.met : 'no', evidence: str(g.evidence, 500) })),
        note: str(v.note, 1500), tips: (Array.isArray(v.tips) ? v.tips : []).slice(0, 5).map((x) => str(x, 300)).filter(Boolean),
        by: who.id, savedAt: now(), avg: sc ? sc.avg : null, pct: sc ? sc.pct : null };
      if (v.send) {
        d.review = Object.assign(rev, { sentAt: now(), seenAt: null });
        delete d.reviewDraft;
        r.reviewed = 1;
        r.score = sc ? sc.pct : null;
      } else d.reviewDraft = rev;
    }
    const why = r._grade; delete r._grade;
    const sent = who.role === 'a' && p.review && p.review.send;
    const tell = r._tell || r._freed, freed = r._freed; delete r._tell; delete r._freed;
    this.save(r);
    if (freed) this.freePhones(r);
    if (tell) this.tellTrainers({ t: 'ai-call', call: this.aiBrief(r) });
    // The note is in (or a practice call ended): the call may be ready to grade. A note submitted after
    // the AI already graded without it is graded again, unless a trainer has started on the review.
    if (why) this.scheduleGrade(r.id, { again: why === 'note' && !d.review && !d.reviewDraft }).catch(() => {});
    // The review the trainer sent is the trainee's score: the Portal's course counts it (reportCall).
    if (sent) await this.reportCall(r.id);
    return { ok: true, call: r };
  }

  /* ---------------- autograding ----------------
     A call is graded once it has ended, its recording for grading is in (if it was recorded) and the
     trainee has submitted the note; or after AUDIO_WAIT / NOTE_WAIT if either never comes. The Grader
     (src/grader.js) does the grading and calls applyAutograde. `force` grades now (a trainer's
     "grade again", or a practice call the trainee submitted). */
  async scheduleGrade(id, opts) {
    opts = opts || {};
    const r = this.row(id);
    if (!r || r.status !== 'ended' || !this.env.GRADER) return null;
    if (r.mode === 'peer') return null;   // 🤝 a practice call between trainees isn't graded
    const d = r.data, st = this.getSettings();
    if (!opts.force && r.mode === 'live' && !st.autograde) return null;
    const ag = d.autograde || {};
    if (!opts.force && !opts.again && (ag.state === 'done' || ag.state === 'grading')) return ag;
    const t = now(), end = r.ended_at || t;
    let due = t;
    // A grade a trainer (or the trainee, on a practice call) asked for now stays now: a later automatic re-queue (the
    // recording's audio arriving, the note autosaving) doesn't push it back behind the note and audio waits.
    const forced = !!opts.force || (!!ag.forced && ag.state === 'queued');
    if (!forced) {
      const recorded = r.mode === 'live' ? !!d.record : !!(d.metrics && d.metrics.voice === 'voice');
      if (recorded && this.env.LSH_KV && !d.gradeAudio) due = Math.max(due, end + AUDIO_WAIT);
      if (!d.noteSubmittedAt) due = Math.max(due, end + NOTE_WAIT);
    }
    d.autograde = { state: 'queued', due, at: t };
    if (forced) d.autograde.forced = true;
    this.save(r);
    await this.env.GRADER.get(this.env.GRADER.idFromName('grader')).enqueue(id, due);
    this.tellGraded(r);
    return d.autograde;
  }
  // The recording for grading (8 kHz WAV in KV) and what the phone measured in it (dead air).
  async markGradeAudio(id, stats) {
    const r = this.row(id);
    if (!r) return null;
    r.data.gradeAudio = true;
    if (stats) r.data.audioStats = stats;
    this.save(r);
    await this.scheduleGrade(id, { again: !!(r.data.autograde && r.data.autograde.state === 'done' && !r.data.autograde.fromAudio && !r.data.review && !r.data.reviewDraft) });
    return true;
  }
  autogradeState(id, patch) {
    const r = this.row(id);
    if (!r) return null;
    r.data.autograde = Object.assign({}, r.data.autograde || {}, patch, { at: now() });
    this.save(r);
    this.tellGraded(r);
    return r.data.autograde;
  }
  // The AI's scorecard: on a practice call it's the trainee's result; on a live call it's a draft for the
  // trainer, or the trainee's review straight away when ⚙️ Setup releases AI grades automatically.
  async applyAutograde(id, grade) {
    const r = this.row(id);
    if (!r) return null;
    const d = r.data, st = this.getSettings();
    const sc = weightedScore(r.track, grade.criteria, st.weights);
    grade.at = now(); grade.ai = true;
    grade.avg = sc ? sc.avg : null; grade.pct = sc ? sc.pct : null;
    if (grade.transcript && !(d.transcript && d.transcript.length)) d.transcript = grade.transcript;
    delete grade.transcript;
    d.autograde = { state: 'done', at: now(), fromAudio: !!grade.fromAudio, model: grade.model || '' };
    if (r.mode === 'ai') { d.ai = grade; if (!r.reviewed) r.score = grade.pct; }
    else {
      d.aiDraft = grade;
      d.aiScore = grade.pct;
      if (st.autoRelease && !(d.review && !d.review.ai) && !d.reviewDraft) {
        d.review = Object.assign({}, grade, { by: 'AI grader', sentAt: now(), seenAt: null });
        r.reviewed = 1; r.score = grade.pct;
      }
    }
    this.save(r);
    this.tellGraded(r);
    // A practice call the AI graded is the trainee's score, and so is a live call whose AI grade
    // ⚙️ Setup releases: the Portal's course counts it. A live call awaiting its trainer doesn't.
    if (r.score != null) await this.reportCall(id);
    return r;
  }

  /* 📊 A graded call to the LSH Training Portal, so it counts in the trainee's course (src/portal.js
     reportGradedCall): the Portal keeps it on their Portal account and in the course's own store.
     Sent only when the trainee has a score they can see, once per score (a re-grade or a new review
     sends the new one), and never for a trainer trying 🎧 practice themselves. Best effort: if the
     Portal can't be reached (or AI_GATEWAY_SECRET isn't set here), the call stays on LSH CommX and
     why is kept on the record (data.reported). */
  async reportCall(id) {
    const r = this.row(id);
    if (!r || r.score == null) return null;
    const d = r.data || {};
    if (d.byTrainer) return null;
    if (d.reported && d.reported.ok && d.reported.score === r.score) return null;
    const name = splitName(r.trainee_name);
    if (!name) return null;
    const grade = d.review || d.ai || d.aiDraft || {};
    const res = await reportGradedCall(this.env, {
      first: name.first, last: name.last, batch: r.batch || '', username: r.trainee_id,
      call: Object.assign({
        id: r.id, title: r.title, score: Math.round(r.score), verdict: String(grade.verdict || grade.summary || '').slice(0, 400),
        secs: Math.round(Math.max(0, (r.ended_at || now()) - (r.answered_at || r.created_at)) / 1000),
        voice: (d.metrics && d.metrics.voice) || '', at: new Date(now()).toISOString()
      }, courseCall(r.track, (d.scenario && d.scenario.program) || d.program, d.scenario && d.scenario.cmsLine))
    });
    const row = this.row(id);
    if (row) { row.data.reported = { at: now(), score: r.score, ok: !!res.ok, error: res.ok ? '' : res.code || '' }; this.save(row); }
    return res;
  }

  // 🤖 AI calls a trainer sent: what the console shows, and the phones that were ringing.
  aiBrief(r) {
    const d = r.data || {}, a = d.assigned || {};
    const status = r.status === 'live' ? (a.answeredAt ? 'live' : 'ringing') : r.status;
    return { callId: r.id, traineeId: r.trainee_id, traineeName: r.trainee_name, batch: r.batch, ext: (this.trainee(r.trainee_id) || {}).ext || '', title: r.title, track: r.track,
      status, outcome: a.outcome || '', by: a.by || r.trainer || '', createdAt: r.created_at, answeredAt: a.answeredAt || null, endedAt: r.ended_at || null, graded: !!d.graded,
      note: d.note || {}, voice: d.voice || '', grade: (d.autograde && d.autograde.state) || '', score: r.score == null ? null : r.score };
  }
  freePhones(r) {
    for (const w of this.open('u:' + r.trainee_id)) if (this.att(w).call === r.id) this.setAtt(w, { call: null });
    this.presence();
  }
  tellTrainers(msg) { for (const w of this.open('r:a')) this.send(w, msg); }
  assignedCalls() {
    return this.sql.exec(`SELECT * FROM calls WHERE mode = 'ai' AND created_at > ? AND json_extract(data, '$.assigned') IS NOT NULL ORDER BY created_at DESC LIMIT 60`, now() - 12 * 3600000)
      .toArray().map((r) => { r.data = JSON.parse(r.data || '{}'); return this.aiBrief(r); });
  }

  // Open pages of the trainer and the trainee update when a call's grade changes.
  tellGraded(r) {
    const msg = { t: 'graded', callId: r.id, state: (r.data.autograde || {}).state || '' };
    for (const w of this.ctx.getWebSockets()) {
      if (w.readyState !== OPEN) continue;
      const a = this.att(w);
      if ((a.role === 'a') || (a.role === 't' && a.id === r.trainee_id)) this.send(w, msg);
    }
  }

  /* ---------------- ⚙️ settings (graded mock calls) ---------------- */
  getSettings() {
    const row = this.sql.exec(`SELECT v FROM settings WHERE k = 'grading'`).toArray()[0];
    const v = row ? JSON.parse(row.v) : {};
    const out = Object.assign({}, DEFAULT_SETTINGS, v);
    out.weights = Object.assign({ reception: {}, calendar: {}, intake: {}, claims: {} }, v.weights || {});
    return out;
  }
  saveSettings(o) {
    o = o || {};
    const cur = this.getSettings();
    const weights = {};
    for (const [track, t] of Object.entries(TRACKS)) {
      weights[track] = {};
      const w = (o.weights && o.weights[track]) || cur.weights[track] || {};
      t.rubric.forEach((m) => { const k = Number(w[m.name]); if (Number.isFinite(k) && k >= 0 && k <= 10 && k !== 1) weights[track][m.name] = Math.round(k * 100) / 100; });
    }
    const pm = Number(o.passMark);
    const v = {
      autograde: o.autograde === undefined ? cur.autograde : !!o.autograde,
      autoRelease: o.autoRelease === undefined ? cur.autoRelease : !!o.autoRelease,
      defaultGraded: o.defaultGraded === undefined ? cur.defaultGraded : !!o.defaultGraded,
      passMark: o.passMark === null || o.passMark === '' ? null : Number.isFinite(pm) && pm > 0 && pm <= 100 ? Math.round(pm) : cur.passMark,
      weights
    };
    this.sql.exec(`INSERT OR REPLACE INTO settings (k, v) VALUES ('grading', ?)`, JSON.stringify(v));
    return this.getSettings();
  }

  // 📋 Graded mock calls: every graded live call with its scorecard (the sent review, else the AI's draft).
  gradedCalls(f) {
    f = f || {};
    const args = [];
    let where = `status = 'ended' AND (mode = 'live' OR json_extract(data, '$.assigned') IS NOT NULL)`;
    if (f.batch) { where += ' AND batch = ?'; args.push(f.batch); }
    const rows = this.sql.exec(`SELECT * FROM calls WHERE ${where} ORDER BY created_at DESC LIMIT 2000`, ...args).toArray();
    const out = [];
    for (const r of rows) {
      const d = JSON.parse(r.data || '{}');
      if (!d.graded) continue;
      const card = (d.review && d.review.sentAt ? d.review : null) || d.aiDraft || d.ai || null;
      out.push({ ai: r.mode === 'ai', id: r.id, createdAt: r.created_at, traineeId: r.trainee_id, traineeName: r.trainee_name, batch: r.batch, track: r.track, title: r.title, trainer: r.trainer,
        status: d.review && d.review.sentAt ? (d.review.ai ? 'released' : 'reviewed') : d.ai ? 'released' : d.aiDraft ? 'ai' : (d.autograde && d.autograde.state) || 'pending',
        score: r.reviewed || d.ai ? r.score : d.aiScore != null ? d.aiScore : null, avg: card ? card.avg : null,
        criteria: card ? card.criteria : [], verdict: card ? card.verdict : '', summary: card ? card.summary : '',
        talkMs: d.metrics && d.metrics.talkMs, recording: !!d.recording, noteSubmitted: !!d.noteSubmittedAt });
    }
    return out;
  }

  setRecording(id, meta) {
    const r = this.row(id);
    if (!r) return null;
    r.data.recording = meta;
    this.save(r);
    return true;
  }

  /* =========================================================
     💬 The Automated Messaging simulator (src/messaging.js)
     ---------------------------------------------------------
     A thread is a record of its own: the automation's messages, the
     client's, the trainee's replies, and the scorecard at the end. A
     graded thread goes to the LSH Training Portal the way the CMS's
     💬 Client Messaging conversations do (kind: 'message'), so it
     counts in the trainee's course on its own line: 'Automated Messaging' for the
     automation's threads, 'Client Messaging' for the ones a client starts.
     ========================================================= */
  msgRow(id) {
    const r = this.sql.exec('SELECT * FROM msgs WHERE id = ?', id).toArray()[0];
    if (!r) return null;
    r.data = JSON.parse(r.data || '{}');
    return r;
  }
  msgSave(r) {
    this.sql.exec(`INSERT OR REPLACE INTO msgs (id, thread_id, title, trainee_id, trainee_name, batch, status, created_at, ended_at, score, data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    r.id, r.thread_id, r.title, r.trainee_id, r.trainee_name, r.batch, r.status, r.created_at, r.ended_at || null, r.score == null ? null : r.score, JSON.stringify(r.data || {}));
  }
  // What a page shows of a thread: the trainee's own view of it (never the contact's persona, and the
  // checklist only once the thread has ended).
  msgBrief(r) {
    const t = threadById(r.thread_id);
    const d = r.data || {};
    const done = r.status === 'ended';
    const view = traineeThread(t) || { id: r.thread_id, title: r.title };
    if (done && t) Object.assign(view, { goals: t.goals || [], contact: { name: t.contact.name, role: t.contact.role, number: t.contact.number }, caseId: t.caseId || '' });
    return {
      id: r.id, threadId: r.thread_id, title: r.title, status: r.status, createdAt: r.created_at, endedAt: r.ended_at,
      traineeId: r.trainee_id, traineeName: r.trainee_name, batch: r.batch, score: r.score,
      thread: view, program: d.program || '', graded: !!d.graded, turns: d.turns || [], sentBeats: d.sentBeats || 0,
      nextBeatAt: r.status === 'live' ? nextBeatAt(t, r.created_at, d.sentBeats || 0) : 0,
      grade: d.grade || null, grading: d.grading ? { state: d.grading.state, error: d.grading.error || '' } : null,
      reported: d.reported ? { ok: !!d.reported.ok, error: d.reported.error || '' } : null
    };
  }
  // 💬 Start a thread: the automation's first message is already on it (the beats that are due at once).
  async startMsgThread(who, threadId, program, graded) {
    const t = threadById(String(threadId || ''));
    if (!t) return { error: 'No such messaging thread', status: 404 };
    const open = this.sql.exec(`SELECT id FROM msgs WHERE trainee_id = ? AND status = 'live'`, who.id).toArray();
    for (const o of open) this.endMsgThread(o.id, who, 'left');   // one thread at a time, like one call at a time
    const at = now();
    const r = { id: newId(), thread_id: t.id, title: t.title, trainee_id: who.id, trainee_name: who.name, batch: who.batch || '',
      status: 'live', created_at: at, ended_at: null, score: null,
      data: { program: msgProgramOk(program) || roleProgram(program) || msgProgramOk(t.program) || 'FT', graded: !!graded, byTrainer: who.role === 'a', turns: [], sentBeats: 0 } };
    this.msgSave(r);
    this.deliverBeats(r.id);
    return { id: r.id, msg: this.msgBrief(this.msgRow(r.id)) };
  }
  // The automation's sequence, as far as it has come due. It sends whether or not the trainee replied.
  deliverBeats(id) {
    const r = this.msgRow(id);
    if (!r || r.status !== 'live') return null;
    const t = threadById(r.thread_id);
    const d = r.data;
    const beats = dueBeats(t, r.created_at, d.sentBeats || 0, now());
    if (!beats.length) return r;
    d.turns = (d.turns || []).concat(beats).slice(-200);
    d.sentBeats = (d.sentBeats || 0) + beats.length;
    this.msgSave(r);
    return r;
  }
  // The thread as it stands, with anything the automation owes it delivered first.
  msgThread(id, who) {
    const r = this.msgRow(id);
    if (!r || (who.role !== 'a' && r.trainee_id !== who.id)) return null;
    return this.msgBrief(this.deliverBeats(id) || r);
  }
  // The trainee's own message. The reply is the AI contact's, written by the Worker (it holds the key).
  appendMsg(id, who, text) {
    const r = this.msgRow(id);
    if (!r || r.trainee_id !== who.id || r.status !== 'live') return { error: 'This thread is closed.', status: 404 };
    const said = String(text || '').trim().slice(0, 1500);
    this.deliverBeats(id);
    const row = this.msgRow(id);
    const d = row.data;
    if (said) {
      d.turns = (d.turns || []).concat([{ who: 'trainee', text: said, at: now() }]).slice(-200);
      if (d.firstReplyAt == null) {
        const first = (d.turns || []).find((x) => x.who === 'contact');
        if (first) d.firstReplyAt = now();
      }
      this.msgSave(row);
    }
    return { msg: this.msgBrief(this.msgRow(id)) };
  }
  // The contact's reply, once the Worker has it from the AI.
  appendMsgReply(id, text) {
    const r = this.msgRow(id);
    if (!r || r.status !== 'live') return null;
    const said = String(text || '').trim().slice(0, 1500);
    if (!said) return this.msgBrief(r);
    r.data.turns = (r.data.turns || []).concat([{ who: 'contact', text: said, at: now() }]).slice(-200);
    this.msgSave(r);
    return this.msgBrief(this.msgRow(id));
  }
  // What the scorer is given: the thread, its timings, and how fast the trainee answered.
  msgForGrading(id) {
    const r = this.msgRow(id);
    if (!r) return null;
    const d = r.data || {}, turns = d.turns || [];
    const firstContact = turns.find((x) => x.who === 'contact' || x.who === 'auto');
    return {
      threadId: r.thread_id, openedAt: r.created_at, turns,
      sent: turns.filter((x) => x.who === 'trainee').length,
      secs: Math.round(Math.max(0, (r.ended_at || now()) - r.created_at) / 1000),
      firstReplySec: d.firstReplyAt && firstContact ? Math.max(0, Math.round((d.firstReplyAt - firstContact.at) / 1000)) : null
    };
  }
  endMsgThread(id, who, why) {
    const r = this.msgRow(id);
    if (!r || (who.role !== 'a' && r.trainee_id !== who.id)) return null;
    if (r.status === 'live') {
      this.deliverBeats(id);
      const row = this.msgRow(id);
      row.status = 'ended'; row.ended_at = now();
      row.data.endedBy = who.role === 'a' ? 'trainer' : 'trainee';
      if (why) row.data.endReason = String(why).slice(0, 40);
      this.msgSave(row);
    }
    return this.msgBrief(this.msgRow(id));
  }
  msgGradingState(id, patch) {
    const r = this.msgRow(id);
    if (!r) return null;
    r.data.grading = Object.assign({}, r.data.grading || {}, patch, { at: now() });
    this.msgSave(r);
    return this.msgBrief(this.msgRow(id));
  }
  // The scorecard: the trainee's result on the thread, and the Portal's copy of it.
  async applyMsgGrade(id, grade) {
    const r = this.msgRow(id);
    if (!r) return null;
    const sc = msgScore(grade.criteria);
    grade.at = now(); grade.ai = true;
    grade.avg = sc ? sc.avg : null; grade.pct = sc ? sc.pct : null;
    r.data.grade = grade;
    r.data.grading = { state: 'done', at: now(), model: grade.model || '' };
    r.score = grade.pct;
    this.msgSave(r);
    if (r.score != null && r.data.graded) await this.reportMsgThread(id);
    return this.msgBrief(this.msgRow(id));
  }
  /* 📊 A graded thread to the LSH Training Portal, so it counts in the trainee's course: the same
     /api/call-results the Call Sim posts to, with kind: 'message', which files it as the
     Portal's 💬 Client Messaging simulator on the thread's own line (lineOfThread, src/portal.js).
     Best effort, as a call's is: why it didn't go is kept on the record (data.reported). */
  async reportMsgThread(id) {
    const r = this.msgRow(id);
    if (!r || r.score == null) return null;
    const d = r.data || {};
    if (d.byTrainer || !d.graded) return null;
    if (d.reported && d.reported.ok && d.reported.score === r.score) return null;
    const name = splitName(r.trainee_name);
    if (!name) return null;
    const grade = d.grade || {};
    const res = await reportGradedCall(this.env, {
      first: name.first, last: name.last, batch: r.batch || '', username: r.trainee_id, kind: 'message',
      call: {
        id: r.id, program: msgProgramOk(d.program) || 'FT', line: lineOfThread(threadById(r.thread_id)), lesson: null, title: r.title,
        score: Math.round(r.score), verdict: String(grade.verdict || grade.summary || '').slice(0, 400),
        secs: Math.round(Math.max(0, (r.ended_at || now()) - r.created_at) / 1000), voice: '', at: new Date(now()).toISOString()
      }
    });
    const row = this.msgRow(id);
    if (row) { row.data.reported = { at: now(), score: r.score, ok: !!res.ok, error: res.ok ? '' : res.code || '' }; this.msgSave(row); }
    return res;
  }
  // The threads a page lists: a trainee's own, or every trainee's for a trainer.
  listMsgThreads(f) {
    f = f || {};
    const where = [], args = [];
    if (f.traineeId) { where.push('trainee_id = ?'); args.push(f.traineeId); }
    if (f.status) { where.push('status = ?'); args.push(String(f.status)); }
    const rows = this.sql.exec(`SELECT * FROM msgs ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT ?`,
      ...args, Math.min(200, Math.max(1, Number(f.limit) || 60))).toArray();
    return rows.map((r) => { r.data = JSON.parse(r.data || '{}'); return this.msgBrief(r); });
  }

  logUsage(who, kind) { this.sql.exec('INSERT INTO usage (who, kind, at) VALUES (?, ?, ?)', who, kind, now()); if (Math.random() < 0.02) this.sql.exec('DELETE FROM usage WHERE at < ?', now() - 7 * 86400000); }
  countUsage(who, kind, sinceMs) { return this.sql.exec('SELECT COUNT(*) AS n FROM usage WHERE who = ? AND kind = ? AND at > ?', who, kind, now() - sinceMs).toArray()[0].n; }

  stats() {
    const q = (s, ...a) => this.sql.exec(s, ...a).toArray()[0];
    return {
      trainees: q('SELECT COUNT(*) AS n FROM trainees WHERE archived = 0').n,
      online: new Set(this.ctx.getWebSockets('r:t').filter((w) => w.readyState === OPEN).map((w) => this.att(w).id)).size,
      liveNow: q(`SELECT COUNT(*) AS n FROM calls WHERE status = 'live' AND mode = 'live'`).n,
      calls: q(`SELECT COUNT(*) AS n FROM calls WHERE status = 'ended'`).n,
      toReview: q(`SELECT COUNT(*) AS n FROM calls WHERE status = 'ended' AND reviewed = 0 AND mode = 'live'`).n
    };
  }
}
