// AI practice: voice call over (mock) Gemini Live, hold, hang up, note, AI scorecard; typed call; trainer AI draft from a recording.
const { chromium } = require('playwright');
const Portal = require('./portal-ticket');
const B = process.env.BASE || 'http://127.0.0.1:8787';
const OUT = process.env.OUT || '.';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let step = 0;
const ok = (msg) => console.log(`✅ ${++step}. ${msg}`);

/* 🎭 A trainee picks a practice call on the Scenario Picker, a tab of 🗂 Call Logs & Scenario Picker;
   the call then runs on ☎ their Console, the one phone they take every call on. A trainer picks the
   call the Console will play on the same screen, and tries one on 🛡 Admin → 🤖 AI calls. */
const toPicker = async (pg) => { await pg.goto(B + '/#/logs/scenarios'); await pg.waitForSelector('.screen-tabs a.on, #adminPop a.on', { state: 'attached' }); };
const playCall = async (pg, sid) => {
  await pg.goto(B + '/#/logs/scenarios');
  await pg.waitForSelector('.screen-tabs a.on, #adminPop a.on', { state: 'attached' });
  const track = await pg.evaluate((id) => (App.scen[id] || {}).track, sid);
  await pg.click(`#stk [data-track="${track}"]`);
  await pg.click(`[data-pick="${sid}"]`);
  await pg.goto(B + '/#/console');
  await pg.waitForSelector('#dialer .dialpad');
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
  });
  const mk = async () => { const c = await browser.newContext({ permissions: ['microphone'], viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); return p; };
  const te = await mk();
  await te.goto(Portal.trainee(B, 'Riley Santos', 'B093026'));
  await te.waitForSelector('#device .lcd');

  // Voice practice call: picked on 🎭 the Scenario Picker, taken on ☎ the Console
  await toPicker(te);
  await te.waitForSelector('.scen[data-id="ft_rc_appt"]');
  // 🎲 Surprise me on a line with no calls says so (it used to do nothing), and rings nothing
  {
    const empty = await te.evaluate(() => { const progs = App.cfg.programs || [];
      for (const p of progs) for (const t of Object.keys(App.cfg.tracks)) if (!App.cfg.scenarios.some((s) => s.track === t && s.ai !== false && (!s.program || s.program === p.k))) return { p: p.k, t };
      return null; });
    if (empty) {
      await te.click(`#tpg [data-prog="${empty.p}"]`); await te.click(`#trk [data-track="${empty.t}"]`);
      await te.waitForSelector('.practice-grid .empty');
      await te.click('#surprise');
      await te.waitForSelector('#toast .toast:has-text("No practice calls on this line yet")', { timeout: 3000 });
      if (await te.evaluate(() => !!(App.p && App.p.status && App.p.status !== 'ended'))) throw new Error('🎲 Surprise me on a line with no calls should ring nothing');
      ok(`🎲 Surprise me on a line with no calls (${empty.p} · ${empty.t}) says there are none`);
      await te.click('#tpg [data-prog=""]'); await te.click('#trk [data-track="reception"]');
      await te.waitForSelector('.scen[data-id="ft_rc_appt"]');
    } else console.log('(every line has calls: no empty line to try 🎲 Surprise me on)');
  }
  await te.check('#optTr');
  await te.screenshot({ path: OUT + '/10-practice-picker.png', fullPage: true });
  await te.click('.scen[data-id="ft_rc_appt"] button');
  await te.waitForSelector('.lcd.ringing', { timeout: 10000 });
  if (!/#\/phone$/.test(await te.evaluate(() => location.hash))) throw new Error('A trainee\'s practice call should run on ☎ their Console: ' + await te.evaluate(() => location.hash));
  ok('Practice call picked on 🎭 the Scenario Picker rings ☎ the trainee\'s Console');
  await te.click('[data-act="answer"]');
  await te.waitForSelector('.lcd.live', { timeout: 15000 });
  ok('Answered: connected to the AI caller over Gemini Live (stand-in)');
  await te.waitForFunction(() => document.querySelectorAll('#trLines .tl').length >= 2, null, { timeout: 15000 });
  const lines = await te.$$eval('#trLines .tl', (x) => x.map((e) => e.textContent));
  ok('Microphone audio streams up; the caller answers; both sides are transcribed: ' + JSON.stringify(lines.slice(0, 2)));
  await te.fill('[data-k="caller"]', 'Maria Santos, client');
  await te.click('[data-act="hold"]'); await sleep(800); await te.click('[data-act="hold"]');
  ok('Hold and resume on a practice call');
  await te.screenshot({ path: OUT + '/11-practice-live.png' });
  await sleep(4500);
  await te.click('[data-act="hangup"]');
  await te.waitForSelector('#submitNote');
  await te.fill('[data-k="callback"]', '(555) 010-4417');
  await sleep(300);
  await te.click('#submitNote');
  await te.waitForFunction(() => /Good, with Improvements Needed/.test(document.querySelector('#work').textContent), null, { timeout: 20000 });
  const score = await te.textContent('#work .score-big');
  ok(`Note submitted and the AI scored the call (${score})`);
  await te.screenshot({ path: OUT + '/12-practice-scored.png' });
  await te.click('a.btn-primary[href^="#/call/"]');
  await te.waitForFunction(() => /AI scorecard/.test(document.body.textContent));
  const rec = await te.$('[data-act="loadrec"]');
  ok(`Full scorecard opens${rec ? ', with the practice recording' : ''}`);

  // Typed practice call
  await toPicker(te);
  await te.waitForSelector('#optTyped');
  await te.check('#optTyped');
  await te.click('.scen[data-id="ft_rc_appt"] button');
  await te.waitForSelector('.lcd.ringing', { timeout: 10000 });
  await te.click('[data-act="answer"]');
  await te.waitForSelector('#typeIn', { timeout: 10000 });
  await te.fill('#typeIn', 'Thank you for calling LSH Training Law Group, this is Riley. How may I help you?');
  await te.press('#typeIn', 'Enter');
  await te.waitForFunction(() => /chiropractor/.test(document.querySelector('#trLines').textContent), null, { timeout: 10000 });
  ok('Typed practice call: the caller answers in text');
  await te.click('[data-act="hangup"]');
  await te.waitForSelector('#submitNote');

  // Trainer drafts a scorecard with AI from a live call's recording (the call from the live test)
  const tr = await mk();
  await tr.goto(Portal.trainer(B, 'Coach Ana'));
  await tr.waitForSelector('#roster .tr');
  await tr.goto(B + '/#/admin/calls');
  await tr.waitForSelector('#fMode');
  await tr.selectOption('#fMode', 'live');
  await tr.waitForSelector('[data-open]');
  // open a live call that has a recording
  // the hard case on purpose: a recorded live call whose trainee hasn't submitted the note (a regrade must not wait for it)
  const id = await tr.evaluate(async () => { const calls = (await API.post('/api/calls', { mode: 'live' })).calls.filter((c) => c.recording);
    return (calls.find((c) => !c.noteSubmitted) || calls[0]).id; });
  await tr.goto(B + '/#/call/' + id);
  await tr.waitForSelector('[data-act="grade"]');
  await tr.click('#scoreForm [data-act="grade"]');
  await tr.waitForFunction(() => /Autograded/.test(document.querySelector('#scoreForm').textContent) && /Specific feedback/.test(document.querySelector('#scoreForm').innerHTML), null, { timeout: 30000 })
    .catch(async (e) => {   // say why: the call it regraded, and what the page shows instead of the grade
      const why = await tr.evaluate(async (cid) => { const c = (await API.post('/api/call', { id: cid })).call || {};
        return { id: cid, title: c.title, mode: c.mode, recording: !!c.recording, transfers: (c.transfers || []).length, autograde: c.autograde, form: (document.querySelector('#scoreForm') || {}).textContent.replace(/\s+/g, ' ').slice(0, 400) }; }, id).catch((x) => String(x));
      throw new Error(e.message.split('\n')[0] + ' :: ' + JSON.stringify(why));
    });
  const hasTr = await tr.$('.transcript');
  ok(`Trainer "✨ Grade again with AI" regrades the live call from its recording${hasTr ? ' (transcript on the page)' : ''}`);
  await tr.screenshot({ path: OUT + '/13-trainer-ai-draft.png', fullPage: true });

  // A call the trainer marks "live only" can't be practiced, and leaves no call record behind
  const sid = await tr.evaluate(async () => (await API.post('/api/scenarios/save', { scenario: { title: 'Live-only test call', track: 'reception', caller: { name: 'Test Caller', role: 'Tester' }, opening: 'Hi there.', hidden: 'Secret script.', goals: ['A goal'], ai: false } })).scenario.id);
  const count = () => te.evaluate(async () => (await API.post('/api/calls', {})).calls.length);
  const before = await count();
  const st = await te.evaluate(async (sid) => { try { await API.post('/api/ai/start', { scenarioId: sid }); return 200; } catch (e) { return e.status; } }, sid);
  const after = await count();
  if (st !== 403 || after !== before) throw new Error(`live-only practice: status ${st}, calls ${before} → ${after}`);
  ok('A live-only call can\'t be practiced and leaves no call record');

  // 🤖 The trainer sends an AI caller: the trainee's real phone (My phone) rings, the AI plays the caller, the trainer follows it live
  await te.evaluate(() => { location.hash = '#/phone'; });
  await te.waitForSelector('#device .lcd');
  const ext = await te.evaluate(() => App.myExt);
  await playCall(tr, 'ft_rc_appt');
  for (const d of ext) await tr.click(`#dialer [data-dk="${d}"]`);
  await tr.click('#roster [data-act="airing"]');
  await te.waitForSelector('#device .lcd.ringing', { timeout: 10000 });
  if (!/SANTOS MARIA/.test(await te.textContent('#device .lcd'))) throw new Error('The AI call should show the caller ID: ' + await te.textContent('#device .lcd'));
  // 🤖 AI calls has a page of its own, off the trainer's line
  await tr.goto(B + '/#/admin/aicalls');
  await tr.waitForSelector('#aiBox');
  if (await tr.$('#dialer')) throw new Error('🤖 AI calls should be its own tab of 🛡 Admin, not the Console');
  await tr.waitForFunction(() => /Ringing/.test((document.querySelector('#aiCalls') || {}).textContent || ''));
  ok(`🤖 AI caller from the dialer: the trainee's own phone rings (ext ${ext}, SANTOS MARIA), and 🤖 AI calls — a tab of 🛡 Admin — lists the call`);
  // 🎭 AI caller setup: the trainer picks the calls to draw from, the voice and who to ring
  await te.click('[data-act="decline"]');
  await tr.waitForFunction(() => /Declined/.test((document.querySelector('#aiCalls') || {}).textContent || ''));
  await tr.click('[data-act="aisetup"]');
  await tr.waitForSelector('.modal #asScens [data-asid]');
  await tr.selectOption('.modal #asVoice', 'Charon');
  await tr.click('.modal [data-asid="ft_rc_appt"]');
  await tr.click('.modal [data-aswhoall]');
  await tr.click('.modal [data-assend]');
  await te.waitForSelector('#device .lcd.ringing', { timeout: 10000 });
  await tr.waitForFunction(() => /Ringing/.test((document.querySelector('#aiCalls') || {}).textContent || '') && /🎚 Charon/.test((document.querySelector('#aiCalls') || {}).textContent || ''));
  ok('🎭 AI caller setup: the chosen call, the chosen voice (Charon) and everyone free — the console lists the call with its voice');
  await te.click('[data-act="answer"]');
  await te.waitForSelector('#device .lcd.live', { timeout: 15000 });
  await tr.waitForFunction(() => /On the call/.test((document.querySelector('#aiCalls') || {}).textContent || ''));
  // the switchboard knows too, while the trainer's own line stays free
  await tr.goto(B + '/#/console');
  await tr.waitForSelector('#roster .tr');
  await tr.waitForFunction(() => /on a call/.test((document.querySelector('#roster') || {}).textContent || ''));
  if (!/Enter an extension/i.test(await tr.textContent('#dialer .lcd'))) throw new Error("The trainer's own line should stay free while an AI call runs");
  await tr.goto(B + '/#/admin/aicalls');
  await tr.waitForSelector('[data-aifollow]');
  await tr.click('[data-aifollow]');
  await tr.waitForFunction(() => /chiropractor/.test(document.querySelector('#aiFollow').textContent), null, { timeout: 20000 });
  await te.fill('[data-k="caller"]', 'Maria Santos, client');
  await tr.waitForFunction(() => /Maria Santos, client/.test(document.querySelector('#aiFollow').textContent), null, { timeout: 10000 });
  await tr.screenshot({ path: OUT + '/14-ai-call-follow.png' });
  ok('The trainee answers and talks with the AI caller; the trainer follows the transcript and the note live (👂 Follow)');
  await tr.click('.modal [data-x]');
  await sleep(3500);
  await te.click('[data-act="hangup"]');
  await te.waitForSelector('#submitNote');
  await te.fill('[data-k="callback"]', '(555) 010-4417');
  await sleep(300);
  await te.click('#submitNote');
  await te.waitForFunction(() => /Good, with Improvements Needed/.test(document.querySelector('#work').textContent), null, { timeout: 25000 });
  await tr.waitForFunction(() => /🤖 \d+%/.test((document.querySelector('#aiCalls') || {}).textContent || ''), null, { timeout: 25000 });
  const graded = await tr.evaluate(async () => (await API.post('/api/graded', {})).calls.some((c) => c.ai && c.score != null));
  if (!graded) throw new Error('The graded AI call should be in 📋 Graded calls');
  ok('After the call, the AI reviews it: the trainee sees the scorecard, the console shows the score, and it\'s in 📋 Graded calls');
  await browser.close();
  console.log('\nALL PASSED');
})().catch((e) => { console.error('❌ FAILED at step', step + 1, e.message); process.exit(1); });
