// End-to-end: a trainer rings a trainee, live WebRTC audio, hold, transfer, coaching, note, hang-up, recording, scoring, reload mid-call.
const { chromium } = require('playwright');
const Portal = require('./portal-ticket');
const B = process.env.BASE || 'http://127.0.0.1:8787';
const OUT = process.env.OUT || '.';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let step = 0;
const ok = (msg) => console.log(`✅ ${++step}. ${msg}`);

/* 🎛 The Console's main screen is ☎ the dialer and nothing else, so the two things that used to sit
   beside it are reached from the dialer's own keys: 🎭 Call to play opens the Scenario Picker on
   🗂 Call Logs & Scenario Picker (the next screen), and ☎ Switchboard folds the board out. */
const playCall = async (pg, sid) => {
  // 🎭 Call to play opens the Scenario Picker in a tab of its own: the Console stays where it is, and
  // the call picked over there reaches the dialer on its own.
  const was = await pg.evaluate(() => location.hash);
  const [picker] = await Promise.all([pg.context().waitForEvent('page'), pg.click('#roster [data-act="playpick"]')]);
  await picker.waitForSelector('.screen-tabs a.on, #adminPop a.on', { state: 'attached' });
  const track = await picker.evaluate((id) => (App.scen[id] || {}).track, sid);
  await picker.click(`#stk [data-track="${track}"]`);
  await picker.click(`[data-pick="${sid}"]`);
  await picker.waitForSelector('[data-act="done"]');
  await picker.close();
  await pg.waitForFunction((id) => Console.pick.scenarioId === id, sid, { timeout: 10000 });
  if ((await pg.evaluate(() => location.hash)) !== was) throw new Error('🎭 Call to play should leave the Console where it is, not navigate away from it');
  await pg.waitForSelector('#dialer .dialpad');
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
  });
  const mk = async () => { const c = await browser.newContext({ permissions: ['microphone'], viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); }); return p; };
  const tr = await mk(), te = await mk();

  // Both open LSH CommX from the LSH Training Portal: no sign-in form
  await te.goto(Portal.trainee(B, 'Jamie Cruz', 'B093026'));
  await te.waitForSelector('#device .lcd');
  ok('Trainee opened LSH CommX from the Portal: signed in, phone is showing');

  // LSH CommX's own link has no sign-in form for anyone to guess at
  const other = await mk();
  await other.goto(B + '/');
  await other.waitForSelector('#toPortal');
  if (await other.$('#fTrainee, #tn, #tp')) throw new Error('A trainee sign-in form is still there');
  const live = await other.evaluate(async () => (await fetch('/api/auth/trainee', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Jamie Cruz', batch: 'B093026', pin: '0000' }) })).status);
  if (live !== 401 && live !== 404) throw new Error('The old trainee sign-in still answers: ' + live);
  await other.close();
  ok('LSH CommX\'s own link shows the way to the Portal, with no trainee sign-in form (and the old sign-in is gone)');
  await tr.goto(Portal.trainer(B, 'Coach Ana'));
  await tr.waitForSelector('#roster .tr[data-tid]');
  // 🧑‍💼 This test has the trainer answer transfers as the extension (the firm's staff answering is e2e-staff.js).
  await tr.click('#roster label:has(#pkStaff)');
  await tr.waitForFunction(() => !document.querySelector('#pkStaff').checked);
  const ext = (await tr.textContent('#roster .tr[data-tid] .bt')).match(/ext (\d+)/);
  if (!ext || ext[1] !== '7001') throw new Error('The trainee should have desk extension 7001: ' + (await tr.textContent('#roster .tr[data-tid] .bt')));
  if (!/ext 7001/.test(await te.textContent('#device .dev-head'))) throw new Error('The trainee\'s phone should show its extension');
  if ((await tr.evaluate(() => App.me.name)) !== 'Coach Ana') throw new Error('The trainer should be signed in under their Portal name');
  ok('Trainer opened LSH CommX from the Portal (on the Console, as Coach Ana); trainee appears on the switchboard with desk extension 7001 (also on their phone)');

  /* ⌨ The trainee's phone is built as the trainer's dialer is, keypad and all. A trainee takes calls
     rather than places them, so the number keyed in is looked up in the firm's directory and the big
     key only comes alive on a call, to hand the caller over. */
  for (const d of '201') await te.click(`#device [data-dk="${d}"]`);
  const keyed = await te.evaluate(() => ({ lcd: document.querySelector('#device .lcd').textContent, dial: document.querySelector('#device .lcd-dial').textContent.trim(), off: document.querySelector('#device .dial-call').disabled }));
  if (keyed.dial !== '201' || !/Firm extension/.test(keyed.lcd) || !/Marcus Reyes/.test(keyed.lcd)) throw new Error('The keypad should look the extension up in the directory: ' + JSON.stringify(keyed));
  if (!keyed.off) throw new Error('A trainee takes calls: the call key should stay dead while the phone is idle');
  await te.keyboard.press('Escape');
  await te.waitForFunction(() => !document.querySelector('#device .lcd-dial'));
  ok('⌨ The trainee\'s phone has the dialer\'s keypad: 201 finds Atty. Marcus Reyes, the call key stays dead while idle, and Esc clears the screen');

  /* ☎ With no call on, the Console is the switchboard and the phone and nothing else — the trainer's
     console beside it. The screen's foot says which lines ring this phone. */
  const idleDesk = await te.evaluate(() => ({
    solo: document.querySelector('#phoneGrid').classList.contains('solo'),
    work: getComputedStyle(document.querySelector('#work')).display,
    cols: getComputedStyle(document.querySelector('#phoneGrid')).gridTemplateColumns.split(' ').length,
    cid: (document.querySelector('#device .lcd-cid') || {}).textContent || ''
  }));
  if (!idleDesk.solo || idleDesk.work !== 'none' || idleDesk.cols !== 2) throw new Error('An idle Console should be the board and the phone and nothing else: ' + JSON.stringify(idleDesk));
  if (!/Main .*Intake/.test(idleDesk.cid)) throw new Error('The screen should say which lines ring this phone: ' + JSON.stringify(idleDesk));
  ok(`☎ With no call on, the trainee's Console is the board and the phone and nothing else, and the screen's foot says which lines ring it (${idleDesk.cid.trim()})`);

  // Trainee raises a hand
  await te.click('[data-act="hand"]');
  await tr.waitForSelector('#roster .hand-wave');
  ok('Trainee "Ask for a call" shows ✋ on the trainer switchboard');
  await te.screenshot({ path: OUT + '/01-trainee-idle.png' });

  /* 🎭 The call to play is picked on 🗂 Call Logs & Scenario Picker, the next screen, and comes back on
     the dialer's own screen; then the trainer dials the trainee's extension on the keypad and rings. */
  await playCall(tr, 'ft_rc_offer');
  if (!/An Offer With a Deadline/.test(await tr.textContent('#dialer .lcd-cid'))) throw new Error('The dialer\'s screen should name the call the Scenario Picker put on it');
  if (!/Call to play: An Offer With a Deadline/.test(await tr.textContent('#roster .board-opts'))) throw new Error('🎭 Call to play should name the call it will play');
  if (!/LIBERTY CREST INS/.test(await tr.textContent('#dialer .lcd-cid'))) throw new Error('The dialer should show the caller ID the trainee will see');
  if (!(await tr.isChecked('#pkGraded'))) throw new Error('New live calls should start as graded mock calls');
  if (!(await tr.$('#roster #pkGraded')) || !(await tr.$('#roster [data-act="airing"]')) || !(await tr.$('#roster [data-act="classview"]')) || !(await tr.$('#roster [data-act="playpick"]'))) throw new Error('How the call is placed (graded, record, hide ID, the AI callers, 🎭 Call to play and the Class view) belongs at the foot of the switchboard');
  for (const d of '7001') await tr.click(`#dialer [data-dk="${d}"]`);
  await tr.waitForFunction(() => /Ready to call/.test(document.querySelector('#dialer .lcd').textContent) && /Jamie Cruz/.test(document.querySelector('#dialer .lcd').textContent));
  if ((await tr.textContent('#dlNum')).trim() !== '7001') throw new Error('The dialer shows ' + await tr.textContent('#dlNum'));
  ok('🎭 Call to play opened the Scenario Picker in its own tab, the Console stayed put, and the call picked there reached the dialer — then 7001 on the keypad finds Jamie Cruz ("Ready to call") with the caller ID the trainee will see');
  // 🔊 Speaker on the dialer: lights up, shows on the screen, sends the call audio to the speaker output
  await tr.click('#dialer [data-act="speaker"]');
  await tr.waitForSelector('#dialer .key.spk.on');
  if (!/SPEAKER/.test(await tr.textContent('#dialer .lcd-badges'))) throw new Error('The dialer screen should show SPEAKER');
  if (!(await tr.evaluate(() => VoIP.Speaker.on && JSON.parse(localStorage.getItem('mcv_speaker')).on))) throw new Error('Speaker state not kept');
  await tr.screenshot({ path: OUT + '/02-trainer-picker.png', fullPage: true });
  await tr.click('#dialer [data-act="speaker"]');
  await tr.waitForSelector('#dialer .key.spk:not(.on)');
  ok('🔊 Speaker key turns on (lit, SPEAKER on the screen, kept on this computer) and back off');
  await tr.click('#dialer [data-act="miccheck"]');
  await tr.waitForSelector('.modal [data-out="speaker"]', { timeout: 10000 });
  const outs = await tr.$$eval('.modal [data-out="speaker"] option', (o) => o.length);
  await tr.click('.modal [data-out="test-speaker"]');
  await tr.click('.modal [data-x]');
  ok(`🎧 Audio check lists the outputs for the headset and the speaker (${outs} choices) and plays a test tone`);
  // 👁 A trainee who isn't on a call opens the CMS in its own tab: the trainer's console (free) watches them by itself.
  await te.context().route(/lshcasemanagementtraining/, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>CMS</title><h1 id="cms">CMS stand-in</h1>' }));
  await tr.context().route(/lshcasemanagementtraining/, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>CMS</title><h1 id="cms">CMS Watch live stand-in</h1>' }));
  const [cmsTab] = await Promise.all([te.context().waitForEvent('page'), te.evaluate(() => App.openCase(''))]);
  await tr.waitForSelector('#cmsWatch:not(.hidden) iframe.cms-frame[src*="watch="]', { timeout: 10000 });
  const offSrc = new URL(await tr.getAttribute('#cmsWatch iframe', 'src'));
  if (offSrc.searchParams.get('watch') !== 'Jamie Cruz') throw new Error('Off a call, the console should watch the trainee who opened the CMS: ' + offSrc);
  await tr.waitForSelector('#roster [data-cmswatch]', { state: 'attached' });
  await tr.waitForFunction(() => /has LSH CaseWorX open/.test(document.querySelector('#cmsWatch .cms-msg').textContent));
  await cmsTab.close();
  await tr.waitForFunction(() => /closed LSH CaseWorX/.test(document.querySelector('#cmsWatch .cms-msg').textContent), null, { timeout: 10000 });
  if (await tr.$('#roster [data-cmswatch]')) throw new Error('The switchboard should drop 👁 once the trainee closes the CMS');
  await tr.click('#cmsWatch [data-cmsw="close"]');
  await tr.waitForSelector('#cmsWatch.hidden', { state: 'attached' });
  ok('👁 Off a call, a trainee opened the CMS in its own tab: the free console opened the CMS\'s Watch live on them by itself, 👁 on their switchboard row, and it says when they close it');
  await tr.click('[data-act="ring"]');
  await te.waitForSelector('.lcd.ringing');
  const cid = await te.textContent('.lcd-name');
  const ringWork = await te.evaluate(() => ({ solo: document.querySelector('#phoneGrid').classList.contains('solo'), work: getComputedStyle(document.querySelector('#work')).display }));
  if (ringWork.solo || ringWork.work === 'none') throw new Error('The panes a call needs should come up when a call does: ' + JSON.stringify(ringWork));
  ok(`Trainee phone rings with caller ID "${cid}", and the panes a call needs come up beside the phone`);
  await te.screenshot({ path: OUT + '/03-trainee-ringing.png' });
  // 📞 Answer sits right under the screen while it rings (the screen doesn't stretch to the switchboard's length).
  const ans = await te.evaluate(() => { const b = document.querySelector('#device [data-act="answer"]').getBoundingClientRect(), l = document.querySelector('#device .lcd').getBoundingClientRect(); return { bottom: Math.round(b.bottom), gap: Math.round(b.top - l.bottom), vh: innerHeight }; });
  if (ans.bottom > ans.vh || ans.gap > 80) throw new Error('📞 Answer should be in sight, right under the screen, while it rings: ' + JSON.stringify(ans));
  await sleep(1500);
  await te.click('[data-act="answer"]');
  await te.waitForSelector('.lcd.live', { timeout: 20000 });
  await tr.waitForSelector('#dialer .lcd-timer', { timeout: 20000 });
  ok('Answered: both sides connected over WebRTC');
  if (!/GRADED/.test(await tr.textContent('#dialer'))) throw new Error('The dialer should show GRADED');
  if (!/Ext 7001/.test(await tr.textContent('#dialer .lcd'))) throw new Error('The dialer should show who is on the line');

  // Audio flows both ways
  await sleep(3000);
  const inb = async (p, path) => p.evaluate(async (path) => {
    const pc = path === 'p' ? App.p.rtc.pc : App.t.rtc.pc;
    // the fake microphone beeps with silence between: listen for 2 seconds and keep the loudest moment
    let bytes = 0, level = 0, pair = '';
    for (let i = 0; i < 20; i++) {
      const st = await pc.getStats();
      st.forEach((s) => { if (s.type === 'inbound-rtp' && s.kind === 'audio') { bytes = s.bytesReceived; level = Math.max(level, s.audioLevel || 0); } if (s.type === 'candidate-pair' && s.nominated) pair = s.state; });
      await new Promise((r) => setTimeout(r, 100));
    }
    return { bytes, level, pair };
  }, path);
  const a1 = await inb(te, 'p'), a2 = await inb(tr, 't');
  if (!(a1.bytes > 2000 && a2.bytes > 2000)) throw new Error('No audio: ' + JSON.stringify({ a1, a2 }));
  if (!(a1.level > 0.05 && a2.level > 0.05)) throw new Error('Audio arrives but is (nearly) silent: ' + JSON.stringify({ a1, a2 }));
  ok(`Audio both ways: trainee received ${a1.bytes} B (level ${a1.level.toFixed(3)}), trainer received ${a2.bytes} B (level ${a2.level.toFixed(3)})`);

  // 🔊 Speaker on a call: the trainee's phone and the trainer's dialer, and the call keeps playing
  await te.click('#device [data-act="speaker"]');
  await te.waitForFunction(() => /SPEAKER/.test(document.querySelector('#device .lcd-badges').textContent) && document.querySelector('#device .key.spk.on'));
  await tr.click('#dialer [data-act="speaker"]');
  await tr.waitForFunction(() => /SPEAKER/.test(document.querySelector('#dialer .lcd-badges').textContent));
  await sleep(1200);
  const playing = await Promise.all([te, tr].map((p) => p.evaluate(() => { const a = document.getElementById('remoteAudio'); return !!a.srcObject && !a.paused; })));
  if (!playing.every(Boolean)) throw new Error('The call stopped playing when the speaker came on: ' + playing);
  await te.click('#device [data-act="speaker"]');
  await tr.click('#dialer [data-act="speaker"]');
  await te.waitForFunction(() => !/SPEAKER/.test(document.querySelector('#device .lcd-badges').textContent));
  await tr.waitForFunction(() => !/SPEAKER/.test(document.querySelector('#dialer .lcd-badges').textContent));
  ok('🔊 Speaker on the call (trainee phone and trainer dialer): shown on both screens, the call keeps playing, and back to the headset');

  // 🔉 The volume slider sets the call's loudness and is kept on this computer; a call the browser won't play yet waits for a click.
  const setVol = (p, sel, v) => p.$eval(sel + ' [data-act="volume"]', (el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await setVol(te, '#device', 0.4); await setVol(tr, '#dialer', 0.6);
  const vols = await Promise.all([te, tr].map((p) => p.evaluate(() => ({ el: document.getElementById('remoteAudio').volume, kept: localStorage.getItem('mcv_volume'), app: App.volume }))));
  if (Math.abs(vols[0].el - 0.4) > 0.01 || vols[0].kept !== '0.4' || Math.abs(vols[1].el - 0.6) > 0.01 || vols[1].kept !== '0.6') throw new Error('The volume slider should set the call audio and be kept: ' + JSON.stringify(vols));
  const rescued = await te.evaluate(async () => {
    const a = document.createElement('audio'); a.srcObject = document.getElementById('remoteAudio').srcObject; document.body.appendChild(a);
    let n = 0; const real = a.play.bind(a);
    a.play = () => (++n === 1 ? Promise.reject(Object.assign(new Error('blocked'), { name: 'NotAllowedError' })) : real());
    VoIP.playAudio(a); await new Promise((r) => setTimeout(r, 50));
    document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise((r) => setTimeout(r, 300));
    const out = { tries: n, playing: !a.paused }; a.pause(); a.remove(); return out;
  });
  if (rescued.tries !== 2 || !rescued.playing) throw new Error('A call the browser held back should start on the next click: ' + JSON.stringify(rescued));
  await setVol(te, '#device', 1); await setVol(tr, '#dialer', 1);
  ok(`🔉 The volume slider sets the call's loudness (trainee ${vols[0].el}, trainer ${vols[1].el}) and is kept on this computer; call audio the browser holds back starts on the next click`);

  // 🔎 Case lookup comes first on a live call: search, preview the file, mark the one the call is
  // about, and the trainer sees which file the trainee chose.
  if (!(await te.isVisible('[data-pane="lookup"].on #lkQ'))) throw new Error('🔎 Case lookup should be the first pane on a live call');
  await te.fill('#lkQ', 'MC-');
  await te.waitForSelector('#lkHits [data-case]');
  const caseId = await te.getAttribute('#lkHits [data-case]', 'data-case');
  await te.click(`#lkHits [data-case="${caseId}"]`);
  await te.waitForSelector('.case-body [data-case-use]');
  if (!/Preview/.test(await te.textContent('.case-body'))) throw new Error('The case file should be previewed in the lookup');
  await te.click('.case-body [data-case-use]');
  await te.waitForSelector('#lkPicked .ok-box');
  await tr.waitForFunction((id) => new RegExp(id).test(document.querySelector('#caseBox').textContent), caseId);
  const cms = await te.evaluate(async (id) => (await API.post('/api/cms-link', { caseId: id })), caseId);
  if (!/mock=/.test(cms.url) || !/from=ringchannel/.test(cms.url)) throw new Error('The CMS link should open the case file: ' + JSON.stringify(cms));
  ok(`🔎 Case lookup is the first screen on a live call: ${caseId} previewed, chosen as the case file, shown on the trainer's console, and it opens in the CMS (${cms.authed ? 'signed in with a Portal ticket' : 'plain link: no Portal secret on this test site'})`);

  // Every Training Library file in the CMS is in Case lookup (not only the ones a call is about): MC-37 and MC-51
  // are Schuyler Beauchamp's two files. "Open in LSH CaseWorX" opens the CMS beside the call, in a frame that a redraw keeps.
  await te.fill('#lkQ', 'schuyler beauchamp');
  await te.waitForFunction(() => document.querySelectorAll('#lkHits [data-case]').length === 2);
  const sb = await te.$$eval('#lkHits [data-case]', (els) => els.map((x) => x.dataset.case).sort().join(' '));
  if (sb !== 'MC-37 MC-51') throw new Error('Case lookup should find both of Schuyler Beauchamp\'s files: ' + sb);
  await te.route(/lshcasemanagementtraining/, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>CMS</title><h1 id="cms">CMS stand-in</h1>' }));
  await tr.route(/lshcasemanagementtraining/, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>CMS</title><h1 id="cms">CMS Watch live stand-in</h1>' }));
  // 📝 After their first notes, the trainee opens LSH CaseWorX from the Note tab: it opens under the note, the note stays.
  await te.click('[data-tab="note"]');
  await te.fill('#work [data-pane="note"] textarea >> nth=0', 'Caller asking about her case; verifying identity.');
  await te.click('#work [data-act="cmsnote"]');
  await te.waitForSelector('#cmsSplit:not(.hidden) iframe.cms-frame[src*="from=ringchannel"]');
  if (!(await te.isVisible('[data-tab="note"].on'))) throw new Error('Opening LSH CaseWorX from the Note tab should stay on the note');
  if (!/verifying identity/.test(await te.inputValue('#work [data-pane="note"] textarea >> nth=0'))) throw new Error('The note should be kept when LSH CaseWorX opens');
  ok('📝 After their first notes the trainee opened LSH CaseWorX from the Note tab: it opens under the note, which stays in sight');
  await te.click('[data-tab="lookup"]');
  await te.click('[data-tab="lookup"]');   // the search, folded away by LSH CaseWorX, opens again
  await te.fill('#lkQ', 'schuyler beauchamp');
  await te.waitForSelector('#lkHits [data-case="MC-37"]');
  await te.click('#lkHits [data-case="MC-37"]');
  await te.click('.case-body [data-case-open="MC-37"]');
  await te.waitForSelector('#cmsSplit:not(.hidden) iframe.cms-frame[src*="from=ringchannel"]');
  if (!(await te.isVisible('[data-tab="lookup"].on')) || !(await te.$('[data-pane="lookup"].lk-folded'))) throw new Error('Opening the CMS should stay on 🔎 Case lookup, with the search folded to one bar');
  const frameEl = await te.$('#cmsSplit iframe');
  await (await frameEl.contentFrame()).waitForSelector('#cms');
  await te.screenshot({ path: OUT + '/17-trainee-cms-split.png' });
  // 💻 Laptops: at 1366 × 768 and 1280 × 720 the Console fits (no sideways scroll), the CMS has room and zooms to fit.
  for (const [w, h] of [[1366, 768], [1280, 720]]) {
    await te.setViewportSize({ width: w, height: h });
    await te.waitForTimeout(400);
    const lap = await te.evaluate(() => {
      const vp = document.querySelector('#cmsSplit .cms-vp').getBoundingClientRect();
      return { scroll: document.documentElement.scrollWidth - innerWidth, cmsW: Math.round(vp.width), cmsH: Math.round(vp.height), zoom: document.querySelector('#cmsSplit .z-val').textContent };
    });
    if (lap.scroll > 1) throw new Error(`At ${w}×${h} the Console should fit without sideways scrolling: ` + JSON.stringify(lap));
    if (lap.cmsW < 560 || lap.cmsH < 360) throw new Error(`At ${w}×${h} the CMS should have room: ` + JSON.stringify(lap));
    if (parseInt(lap.zoom, 10) >= 100) throw new Error(`At ${w}×${h} the CMS should zoom out to fit: ` + JSON.stringify(lap));
    await te.screenshot({ path: `${OUT}/20-trainee-laptop-${w}.png` });
    ok(`💻 ${w}×${h}: the Console fits the laptop (no sideways scroll), the CMS ${lap.cmsW}×${lap.cmsH} at ${lap.zoom}`);
  }
  await te.click('#cmsSplit [data-z="+"]');
  if (!/%/.test(await te.textContent('#cmsSplit .z-val'))) throw new Error('The CMS zoom should show its size');
  await te.evaluate(() => { try { localStorage.removeItem('mcv_cms_z_trainee'); } catch (e) {} });
  await te.setViewportSize({ width: 1360, height: 900 });
  if (await te.$('#tside .rail')) await te.click('#tside .rail');   // the laptop fold: the trainee opens the board again
  // 👁 …and the trainer's console watches it: the CMS's Watch live on this trainee, by name and batch, under the call.
  await tr.waitForSelector('#cmsWatch:not(.hidden) iframe.cms-frame[src*="watch="]');
  const wsrc = new URL(await tr.getAttribute('#cmsWatch iframe', 'src'));
  if (wsrc.searchParams.get('watch') !== 'Jamie Cruz' || !wsrc.searchParams.get('watchBatch')) throw new Error('The trainer should watch the trainee\'s CMS by name and batch: ' + wsrc);
  // Beside the dialer, in the script's place: the script, checklist and note step aside while the trainee's CMS is up.
  const side = await tr.evaluate(() => {
    const d = document.querySelector('#dialer').getBoundingClientRect(), w = document.querySelector('#cmsWatch').getBoundingClientRect();
    const shown = (sel) => { const e = document.querySelector(sel); return !!e && e.getClientRects().length > 0; };
    return { beside: w.left > d.right - 2 && w.top < d.bottom, script: shown('.dial-side .script-card'), checklist: shown('.dial-side .live-cols') };
  });
  if (!side.beside || side.script || side.checklist) throw new Error('The trainee\'s CMS should sit beside the dialer in the script\'s place: ' + JSON.stringify(side));
  await tr.click('#dialer [data-cmsjump]');
  await tr.screenshot({ path: OUT + '/18-trainer-watches-cms.png' });
  await tr.evaluate(() => { document.querySelector('#cmsWatch iframe').dataset.kept = '1'; });
  await tr.click('#cmsWatch [data-cmsw="script"]');   // 🎭 Script: the script is back, the CMS folds to its bar (still loaded)
  await tr.waitForSelector('.dial-side .script-card', { state: 'visible' });
  if (await tr.isVisible('#cmsWatch .cms-vp')) throw new Error('🎭 Script should fold the CMS to its bar');
  await tr.click('#cmsWatch [data-cmsw="script"]');
  await tr.waitForSelector('#cmsWatch .cms-vp', { state: 'visible' });
  if (!(await tr.$('#cmsWatch iframe[data-kept="1"]'))) throw new Error('The trainee\'s CMS should stay loaded through 🎭 Script');
  await tr.click('#cmsWatch [data-cmsw="script"]');   // the rest of the call needs the checklist
  ok('👁 The trainee opened the CMS: the trainer\'s console opened the CMS\'s Watch live on them (Jamie Cruz, ' + wsrc.searchParams.get('watchBatch') + ') beside the dialer, in the script\'s place (🎭 Script brings the script back, the CMS stays loaded)');
  await te.evaluate(() => { document.querySelector('#cmsSplit iframe').dataset.kept = '1'; });
  // 📝 Note: the note and LSH CaseWorX together (the trainee writes their first notes, then works the file under them).
  await te.click('[data-tab="note"]');
  if (!(await te.isVisible('#cmsSplit iframe[data-kept="1"]'))) throw new Error('LSH CaseWorX should stay open under the 📝 Note tab');
  if (!(await te.isVisible('#work [data-pane="note"] textarea, #work [data-pane="note"] input'))) throw new Error('The note should show above LSH CaseWorX');
  await te.click('[data-tab="dir"]');
  if (!(await te.isHidden('#cmsSplit'))) throw new Error('The CMS frame should hide on 📇 Directory');
  await te.click('[data-tab="lookup"]');
  if (!(await te.isVisible('#cmsSplit iframe[data-kept="1"]'))) throw new Error('The CMS frame should be kept (not reloaded) across tabs');
  if (await te.$('#device .dev-collapse, #device [data-act="meetshare"]')) throw new Error('The phone should have no ◀ Collapse tab and no 📺 Share in Meet');
  ok('🗂 Case lookup has every CMS Training Library file (Schuyler Beauchamp: MC-37 and MC-51), and "Open in LSH CaseWorX" opens it beside the call, kept while the trainee switches tabs');

  // Live note
  await te.click('[data-tab="note"]');
  await te.fill('[data-k="caller"]', 'Greg Hollis, adjuster at Liberty Crest');
  await te.fill('[data-k="callback"]', '(555) 010-7788');
  await tr.waitForFunction(() => /Greg Hollis/.test(document.querySelector('#liveNote').textContent) && /010-7788/.test(document.querySelector('#liveNote').textContent));
  ok('Trainer sees the trainee\'s note as it is typed');

  // 📺 Class view for Google Meet: plays the trainee's side of the call, shows the note, never the script
  const [cv] = await Promise.all([tr.context().waitForEvent('page'), tr.click('#roster [data-act="classview"]')]);
  cv.on('pageerror', (e) => console.log('CLASS VIEW ERROR', e.message));
  await cv.waitForSelector('#cvStart');
  // The class audio starts by itself where the browser lets a page play (this test's browser does); otherwise it's a click.
  await sleep(500);
  const autoOn = await cv.evaluate(() => document.querySelector('#cvStart').disabled);
  if (!autoOn) await cv.click('#cvStart');
  if (!autoOn) throw new Error('The Class view should start its own audio when the browser allows it');
  if (await cv.$('.cv-quiet')) throw new Error('With the class audio on, the Class view should not say the class can\'t hear');
  await cv.waitForFunction(() => /Playing the call/.test(document.querySelector('#cvAudioState').textContent), null, { timeout: 10000 });
  await sleep(1500);
  // Listen to what this tab itself plays (its own AudioContext's output), which is what Meet's "share tab audio" sends:
  // an <audio> element here would sound from the console's tab instead (Chrome plays a WebRTC stream through the first window).
  const cvAudio = await cv.evaluate(async () => {
    const o = window.ClassAudio, s = o.stream, an = o.an;
    // The fake microphone beeps with silence between, so listen for 2 seconds and keep the loudest moment.
    const d = new Uint8Array(an.fftSize); let peak = 0;
    for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 50)); an.getByteTimeDomainData(d); d.forEach((v) => (peak = Math.max(peak, Math.abs(v - 128)))); }
    return { via: o.via, ctx: o.ctx.state, ownWindow: o.ctx instanceof AudioContext, live: s.getAudioTracks()[0].readyState, peak };
  });
  if (!(cvAudio.via === 'webaudio' && cvAudio.ctx === 'running' && cvAudio.ownWindow && cvAudio.live === 'live' && cvAudio.peak > 0)) throw new Error('Class view audio: ' + JSON.stringify(cvAudio));
  await tr.waitForFunction(() => document.getElementById('remoteAudio').muted === true, null, { timeout: 5000 });
  ok(`Class view plays the call (level ${cvAudio.peak}) and the console goes quiet so the trainer doesn't hear it twice`);
  await te.waitForFunction(() => /class is listening/.test(document.querySelector('#device').textContent), null, { timeout: 5000 });
  ok('The trainee\'s phone reminds them the class is listening in Meet (mute the Meet tab)');
  // 🔊 Speaker with the Class view on: the console is quiet and the Class view plays the call, so the Class view's sound follows the key.
  await tr.evaluate(() => { const S = VoIP.Speaker; S._route = S.route; S.route = async () => ({ list: [], headset: 'default', speaker: 'spk-test', headsetName: 'Headset', speakerName: 'Speakers', separate: true }); });
  await cv.evaluate(() => { window.__sinks = []; const c = ClassAudio.ctx; let cur = c.sinkId || ''; Object.defineProperty(c, 'sinkId', { get: () => cur, configurable: true }); c.setSinkId = async (id) => { cur = id; window.__sinks.push(id); }; });
  await tr.click('#dialer [data-act="speaker"]');
  await cv.waitForFunction(() => window.__sinks.includes('spk-test'), null, { timeout: 5000 });
  await tr.click('#dialer [data-act="speaker"]');
  await cv.waitForFunction(() => window.__sinks[window.__sinks.length - 1] === '', null, { timeout: 5000 });
  await tr.evaluate(() => { const S = VoIP.Speaker; S.route = S._route; delete S._route; });
  ok('🔊 Speaker with the Class view on: the Class view (what Meet shares) moves to the speakers and back with the console\'s key');
  const cvText = await cv.textContent('#cvBody');
  if (!/Jamie Cruz/.test(cvText) || !/Greg Hollis, adjuster at Liberty Crest/.test(cvText) || !/LIBERTY CREST INS/.test(cvText)) throw new Error('Class view content: ' + cvText.slice(0, 300));
  if (/Your offer on Robert Chen|What you know|An Offer With a Deadline/.test(await cv.textContent('body'))) throw new Error('Class view shows the script or the title during the call');
  ok('Class view shows the trainee, caller ID and live note, and never the script');

  // Hold with hold music
  await te.click('[data-act="hold"]');
  await tr.waitForFunction(() => /ON HOLD/.test(document.querySelector('#dialer').textContent));
  await cv.waitForFunction(() => /Caller on hold/.test(document.querySelector('#cvBody').textContent), null, { timeout: 5000 });
  await sleep(1500);
  const heldLevel = await inb(tr, 't');
  ok(`Hold: trainer sees "on hold" (hold music level ${heldLevel.level.toFixed(3)})`);
  await te.click('[data-act="hold"]');
  await tr.waitForFunction(() => !/ON HOLD/.test(document.querySelector('#dialer').textContent));
  ok('Resume: hold cleared on the trainer console');

  /* 👥 Merge calls (a conference): a second trainee is rung into the call on the line, the trainer's
     browser mixes the voices, everyone hears everyone, and the trainer can drop them again. */
  const te2 = await mk();
  await te2.goto(Portal.trainee(B, 'Riley Santos', 'B093026'));
  await te2.waitForSelector('#device .lcd');
  await tr.click('#dialer [data-act="merge"]');
  await tr.waitForSelector('.modal [data-merge]');
  await tr.click('.modal [data-merge]');
  await te2.waitForSelector('.lcd.ringing', { timeout: 20000 });
  await sleep(800);
  await te2.click('[data-act="answer"]');
  await te2.waitForSelector('.lcd.live', { timeout: 20000 });
  await tr.waitForFunction(() => /CONFERENCE/.test(document.querySelector('#dialer .lcd-badges').textContent), null, { timeout: 20000 });
  await te2.waitForFunction(() => /Conference call/.test(document.querySelector('#device').textContent));
  await te.waitForFunction(() => /Conference call/.test(document.querySelector('#device').textContent));
  await sleep(3500);
  const mix = await tr.evaluate(() => ({ legs: App.t.mix ? App.t.mix.legs.size : 0, mic: VoIP.Mic.track().id,
    out: [App.t.rtc.outRaw.id, ...App.t.legs.map((l) => l.rtc.outRaw.id)] }));
  if (mix.legs !== 2) throw new Error('Both people on the call should be in the mix: ' + JSON.stringify(mix));
  if (mix.out.some((id) => id === mix.mic) || new Set(mix.out).size !== 2) throw new Error('Each person should get their own mix, not the bare microphone: ' + JSON.stringify(mix));
  const m1 = await inb(te2, 'p'), m2 = await inb(te, 'p');
  if (!(m1.bytes > 2000 && m2.bytes > 2000)) throw new Error('No conference audio: ' + JSON.stringify({ m1, m2 }));
  if (!/Riley Santos/.test(await tr.textContent('#confBox'))) throw new Error('The conference panel should list the merged trainee');
  ok(`👥 Merged a second trainee into the call: both get their own mix (${m1.bytes} B and ${m2.bytes} B received), and the console lists who is on the line`);
  await tr.click('#confBox [data-drop]');
  await te2.waitForFunction(() => !document.querySelector('.lcd.live'), null, { timeout: 20000 });
  await tr.waitForFunction(() => !/CONFERENCE/.test(document.querySelector('#dialer .lcd-badges').textContent));
  const back = await tr.evaluate(() => ({ mix: !!App.t.mix, out: App.t.rtc.outRaw.id, mic: VoIP.Mic.track().id, legs: App.t.legs.length }));
  if (back.mix || back.legs || back.out !== back.mic) throw new Error('Dropping the last merged trainee should put the call back on the microphone: ' + JSON.stringify(back));
  await sleep(2500);
  const m3 = await inb(te, 'p');
  if (!(m3.bytes > m2.bytes)) throw new Error('The first call should carry on after the conference ends: ' + JSON.stringify({ m2, m3 }));
  ok('⏏ Dropped the merged trainee: their phone hung up and the first call carries on, back on the plain microphone');
  const legCall = await te2.evaluate(async () => (await API.post('/api/calls', { limit: 5 })).calls[0]);
  if (!legCall || !legCall.conf) throw new Error('The merged trainee\'s call should be marked as a conference: ' + JSON.stringify(legCall));
  const queue = await tr.evaluate(async () => (await API.post('/api/calls', { needsReview: true, limit: 100 })).calls.map((c) => c.id));
  if (queue.includes(legCall.id)) throw new Error('A conference leg should not wait in the trainer\'s "needs review" queue');
  ok('The merged trainee\'s call log says 👥 Conference (graded with the call they joined), and it never sits in the trainer\'s "needs review" queue');

  /* ☎ The trainee's switchboard, built as the trainer's console is: the board in the same dark case as
     the phone, joined to it with no gap and ending on the same line — one piece of equipment. */
  const tdeck = await te.evaluate(() => {
    const b = document.querySelector('#tside').getBoundingClientRect(), d = document.querySelector('#device').getBoundingClientRect();
    const card = document.querySelector('#tside .roster'), brand = document.querySelector('#tside .side-brand');
    return { gap: Math.round(d.left - b.right), ends: Math.round(Math.abs(b.bottom - d.bottom)),
      brand: !!brand, deck: card ? getComputedStyle(card).backgroundColor : '',
      phoneDeck: getComputedStyle(document.querySelector('#device')).backgroundColor,
      openSide: getComputedStyle(document.querySelector('#device')).borderTopLeftRadius };
  });
  if (tdeck.gap > 2) throw new Error('The trainee board should sit against the phone, with no gap: ' + JSON.stringify(tdeck));
  if (tdeck.ends > 2) throw new Error('The trainee board and phone should end on the same line: ' + JSON.stringify(tdeck));
  if (!tdeck.brand) throw new Error('The trainee board should carry the LSH mark, as the console does: ' + JSON.stringify(tdeck));
  if (tdeck.deck !== tdeck.phoneDeck) throw new Error('The trainee board and phone should be the same case: ' + JSON.stringify(tdeck));
  if (tdeck.openSide !== '0px') throw new Error("The phone's left side should be open where the board meets it: " + JSON.stringify(tdeck));
  if (!/Riley Santos|Jamie Cruz/.test(await te.textContent('#tside'))) throw new Error('The trainee switchboard should list their batch');
  if (!/Coach Ana/.test(await te.textContent('#tside'))) throw new Error('The trainee switchboard should show the trainer who is on');
  await te.click('#tside [data-fold]');
  await te.waitForSelector('#tside .rail');
  await te.click('#tside .rail');
  await te.waitForSelector('#tside .roster');
  // The console's switchboard is part of the phone: it stays put.
  if (await tr.$('#roster [data-fold]')) throw new Error('The switchboard is part of the phone: it should not fold away');
  if (!(await tr.$('#roster .tr'))) throw new Error('The console\'s switchboard should be there beside the dialer');
  ok('☎ The trainee\'s switchboard is built as the console is — the LSH mark over the board, the same dark case as the phone, joined with no gap and ending on the same line — and it minimizes to a rail and back; on the console the switchboard stays with the phone');

  // Transfer → trainer answers "no answer". Keyed in on the phone's own keypad, as on a desk phone.
  if (!(await te.$('[data-pane="dir"] [data-act="transfer-to"][data-ext="201"]'))) throw new Error('📇 Directory should still offer ↪ Transfer on a live call');
  for (const d of '201') await te.click(`#device [data-dk="${d}"]`);
  await te.waitForFunction(() => !document.querySelector('#device .dial-call').disabled);
  await te.click('#device .dial-call');
  await tr.waitForSelector('.xfer-panel');
  const scenSays = await tr.textContent('.xfer-panel');
  ok(`↪ Transfer keyed in on the trainee's keypad reaches the trainer (${/not available/.test(scenSays) ? 'panel says Reyes is not available' : 'no availability note'})`);
  await tr.screenshot({ path: OUT + '/04-trainer-live.png', fullPage: true });
  await tr.click('[data-xfer="no-answer"]');
  await te.waitForFunction(() => /No answer at ext 201/.test(document.querySelector('#device').textContent));
  ok('Trainee is told "No answer at ext 201"');
  await te.screenshot({ path: OUT + '/05-trainee-transfer-noanswer.png' });
  await te.click('[data-act="hold"]');   // resume back to the caller

  // Coaching time-out
  await tr.click('[data-act="coach"]');
  await te.waitForFunction(() => /Coaching time-out/.test(document.querySelector('#device').textContent));
  await tr.click('[data-act="coach"]');
  await te.waitForFunction(() => !/Coaching time-out/.test(document.querySelector('#device').textContent));
  ok('Coaching time-out shows on the trainee phone and clears');
  await cv.screenshot({ path: OUT + '/09-class-view.png' });
  await cv.close();
  await tr.waitForFunction(() => document.getElementById('remoteAudio').muted === false, null, { timeout: 5000 });
  ok('Closing the Class view brings the call audio back to the console');

  // Checklist tick
  await tr.click('#goals input[data-goal="0"]');
  await tr.click('#goals input[data-goal="2"]');

  // A second trainer tab doesn't take the call over by itself
  const tr2 = await tr.context().newPage();
  await tr2.goto(B + '/#/console');
  await tr2.waitForSelector('[data-act="takehere"]', { timeout: 15000 });
  await sleep(2500);
  const still = await inb(te, 'p');
  if (!(still.bytes > a1.bytes)) throw new Error('Audio stopped when a second tab opened');
  const liveBar = await tr.$('#dialer .lcd-timer');
  if (!liveBar) throw new Error('The first tab lost the call');
  await tr2.close();
  ok('A second trainer tab shows "on a call in another tab" and leaves the call alone');

  // Reload the trainee's page mid-call → reconnect
  await te.reload();
  await te.waitForSelector('[data-act="rejoin"]', { timeout: 15000 });
  await te.click('[data-act="rejoin"]');
  await te.waitForSelector('.lcd.live', { timeout: 20000 });
  await sleep(3000);
  const a3 = await inb(te, 'p');
  if (!(a3.bytes > 1000)) throw new Error('No audio after rejoin: ' + JSON.stringify(a3));
  ok(`Trainee page reloaded mid-call and reconnected (audio ${a3.bytes} B)`);

  // Reload the trainer's console mid-call → it resumes
  await tr.reload();
  await tr.waitForSelector('#dialer .lcd-timer', { timeout: 20000 });
  await sleep(4000);
  const a4 = await inb(tr, 't');
  if (!(a4.bytes > 1000)) throw new Error('No audio after trainer reload: ' + JSON.stringify(a4));
  ok(`Trainer console reloaded mid-call and resumed (audio ${a4.bytes} B)`);

  // Trainee keeps typing, then trainer ends the call
  await te.click('[data-tab="note"]');
  await te.fill('[data-k="need"]', 'Offer of $65,000 on claim LC-25-99812 (Robert Chen), open until Friday 5:00 PM. Wants to know if the client will accept.');
  await te.selectOption('[data-k="urgency"]', 'Urgent');
  await te.fill('[data-k="routed"]', 'Tried Atty. Reyes (201), no answer. Priority message to Atty. Reyes and Grace Kim (313).');
  await te.fill('[data-k="initials"]', 'JC');
  await sleep(1200);
  await tr.click('[data-act="hangup"]');
  await te.waitForSelector('#submitNote');
  const ended = await te.evaluate(() => ({ banner: !!document.querySelector('#work .warn-box'), inTabs: !!document.querySelector('#work .work-tabs #submitNote'), heading: !!document.querySelector('#work .note-form h3') }));
  if (ended.banner || !ended.inTabs || ended.heading) throw new Error('After the call: no call-ended banner, Submit my note in the tab row, no heading over the note: ' + JSON.stringify(ended));
  ok('Trainer ended the call; trainee sees the wrap-up');
  await tr.waitForFunction(() => /Recording saved|couldn't be saved|wasn't recorded/.test(document.querySelector('#stage').textContent), null, { timeout: 20000 });
  const recMsg = await tr.textContent('#endedInfo');
  if (!/Recording saved/.test(recMsg)) throw new Error('Recording: ' + recMsg);
  ok('Trainer console saved the call recording');
  await te.click('#submitNote');
  await te.waitForFunction(() => /Note submitted/.test(document.querySelector('#work').textContent));
  ok('Trainee submitted the note');
  await te.screenshot({ path: OUT + '/06-trainee-submitted.png' });

  // The AI grades the call by itself (recording + note), on the Reception Mock Calls Metrics
  await tr.waitForFunction(() => /Autograded/.test((document.querySelector('#endedInfo') || {}).textContent || ''), null, { timeout: 30000 });
  ok('Nobody clicked anything: the call was autograded once the note was in (the console says so)');
  await tr.click('a[href^="#/call/"]');
  await tr.waitForSelector('#scoreForm');
  await tr.waitForFunction(() => /Autograded from the recording/.test(document.querySelector('#scoreForm').textContent), null, { timeout: 20000 });
  const rows = await tr.$$eval('#scoreForm table.sheet tbody tr', (x) => x.length);
  if (rows !== 15) throw new Error('Expected 14 Reception metrics + the weighted average, got ' + rows);
  const avgText = await tr.textContent('#scAvg');
  ok(`The scorecard has the 14 Reception metrics filled in by the AI from the recording, weighted average ${avgText}`);
  await tr.waitForSelector('#trCard');
  ok('The AI transcribed the recording (transcript on the review page)');
  const hasRec = await tr.$('[data-act="loadrec"]');
  if (!hasRec) throw new Error('No recording on the review page');
  await tr.click('[data-act="loadrec"]');
  await tr.waitForSelector('audio.rec');
  const dur = await tr.evaluate(() => new Promise((r) => { const a = document.querySelector('audio.rec'); const f = () => r(a.duration); if (a.readyState >= 1) f(); else a.onloadedmetadata = f; setTimeout(() => r(a.duration), 4000); }));
  ok(`Review page plays the recording (${isFinite(dur) ? dur.toFixed(1) + ' s' : 'webm, duration streamed'})`);
  const [dl] = await Promise.all([tr.waitForEvent('download'), tr.click('#recDl')]);
  const dlName = dl.suggestedFilename();
  if (!/^Mock call - Jamie Cruz - An Offer With a Deadline - \d{4}-\d{2}-\d{2}\.webm$/.test(dlName)) throw new Error('Download name: ' + dlName);
  ok(`The recording downloads as "${dlName}"`);
  const goalsYes = await tr.$$eval('.seg button.yes.on', (x) => x.length);
  ok(`The call's checklist carries ${goalsYes} goals marked met`);
  await tr.click('[data-sc="approve"]');
  await tr.waitForFunction(() => /Sent/.test(document.querySelector('#scoreForm').textContent));
  ok('Trainer approved the AI grade and sent it with one click');
  const hdr = await tr.textContent('#callStatus');
  if (!/Sent/.test(hdr)) throw new Error('The header still says: ' + hdr);
  const naTop = await tr.evaluate(() => { const d = document.querySelector('[data-crit="0"]'); const b = d.querySelectorAll('button'); return b[b.length - 1].offsetTop - b[0].offsetTop; });
  if (naTop > 4) throw new Error('The n/a button wraps under the 1 to 5 scores');
  ok('The header shows "Sent" after approving, and each metric\'s scores fit on one line');
  await tr.screenshot({ path: OUT + '/07-trainer-scorecard.png', fullPage: true });
  // Editing after sending: "Save draft" keeps the changes from the trainee until they're sent
  await tr.fill('[data-f="summary"]', 'DRAFT CHANGES NOT SENT');
  await tr.click('[data-sc="save"]');
  await tr.waitForFunction(() => /Unsent changes/.test(document.querySelector('#scoreForm').textContent));
  ok('"Save draft" after sending keeps the edits as unsent changes');

  // 📋 Graded calls: the report and its CSV
  await tr.goto(B + '/#/admin/graded');
  await tr.waitForSelector('table.graded td.gcell');
  if (!(await tr.$('#adminPop a.on[href="#/admin/graded"]')) || (await tr.$('.screen-tabs'))) throw new Error('📋 Graded Calls should be on 🛡 Admin ▾ in the top bar, with no tab strip on the page');
  const gRow = await tr.textContent('table.graded tbody tr');
  if (!/Jamie Cruz/.test(gRow) || !/\d+%/.test(gRow)) throw new Error('Graded report row: ' + gRow);
  const [csv] = await Promise.all([tr.waitForEvent('download'), tr.click('#gCsv')]);
  const csvText = require('fs').readFileSync(await csv.path(), 'utf8');
  if (!/Introduction of Law Firm and Name \(score\)/.test(csvText) || !/Jamie Cruz/.test(csvText) || !/Tone of Voice \(feedback\)/.test(csvText)) throw new Error('CSV: ' + csvText.slice(0, 300));
  ok(`Graded calls report shows Jamie's Reception grade, and the CSV export has every metric's score and feedback (${csv.suggestedFilename()})`);
  await tr.screenshot({ path: OUT + '/10-graded-report.png', fullPage: true });

  /* 📊 🛡 Admin → Trainee Monitoring (Utilization): how much of the phone each trainee has used — live
     calls taken and the time on the line, the calls that rang out, the holds and transfers they used, the
     live average, and their own practice calls kept apart from it. ⬇ Export CSV takes the table away. */
  await tr.goto(B + '/#/admin/monitoring');
  await tr.waitForSelector('table.list tbody tr');
  const u = await tr.evaluate(() => {
    const head = [...document.querySelectorAll('table.list thead th')].map((t) => t.textContent.trim());
    const row = [...document.querySelectorAll('table.list tbody tr')].find((r) => /Jamie Cruz/.test(r.textContent));
    // Each cell leads with the figure, with the detail under it in a smaller line.
    const cell = (name) => { const td = row && row.children[head.indexOf(name)]; return td && td.childNodes[0] ? td.childNodes[0].textContent.trim() : ''; };
    return { head, calls: cell('Live calls'), line: cell('On the line'), holds: cell('Holds'), xfer: cell('Transfers'),
      avg: cell('Live average'), practice: cell('Practice'), totals: (document.querySelector('.stats') || {}).textContent || '' };
  });
  for (const col of ['Live calls', 'On the line', 'Rang out', 'Holds', 'Transfers', 'Live average', 'Practice']) {
    if (!u.head.includes(col)) throw new Error(`Trainee Monitoring is missing the "${col}" column: ${JSON.stringify(u.head)}`);
  }
  if (!/^[1-9]/.test(u.calls)) throw new Error('Jamie took live calls, so Trainee Monitoring should count them: ' + JSON.stringify(u));
  if (!/\d+:\d\d|\d+ s/.test(u.line)) throw new Error('Trainee Monitoring should show the time Jamie spent on the line: ' + JSON.stringify(u));
  if (!/^[1-9]/.test(u.holds)) throw new Error('Jamie used Hold, so it should be counted: ' + JSON.stringify(u));
  if (!/^[1-9]/.test(u.xfer)) throw new Error('Jamie used Transfer, so it should be counted: ' + JSON.stringify(u));
  if (!/\d+%/.test(u.avg)) throw new Error('Trainee Monitoring should show the live average: ' + JSON.stringify(u));
  if (!/call/.test(u.practice)) throw new Error('Trainee Monitoring should show practice calls apart from the live ones: ' + JSON.stringify(u));
  if (!/Live calls taken/.test(u.totals) || !/On the line, all told/.test(u.totals)) throw new Error('Trainee Monitoring should total the batch: ' + u.totals);
  const [ucsv] = await Promise.all([tr.waitForEvent('download'), tr.click('[data-act="csv"]')]);
  const uText = require('fs').readFileSync(await ucsv.path(), 'utf8');
  if (!/Live calls taken/.test(uText) || !/On the line \(s\)/.test(uText) || !/Jamie Cruz/.test(uText)) throw new Error('Trainee Monitoring CSV: ' + uText.slice(0, 300));
  ok(`📊 Admin → Trainee Monitoring: Jamie's utilization (${u.calls} live calls, ${u.line} on the line, ${u.holds} hold(s), ${u.xfer} transfer(s), ${u.avg} average, practice kept apart), the batch totalled, and the CSV export (${ucsv.suggestedFilename()})`);
  await tr.screenshot({ path: OUT + '/16-trainee-monitoring.png', fullPage: true });

  /* 🗂 A trainee has two screens and no more: ☎ Console, and Call Logs & Scenario Picker with its own
     tabs (Call Logs, 🎭 Scenario Picker and 💬 Automated Messaging). An old address (#/calls) opens
     that screen on the Call Logs tab. */
  await te.goto(B + '/#/calls');
  await te.waitForSelector('[data-open]');
  const teBar = await te.evaluate(() => ({
    nav: [...document.querySelectorAll('#nav a')].map((a) => a.getAttribute('href')),
    tabs: [...document.querySelectorAll('.screen-tabs a')].map((a) => a.getAttribute('href')),
    on: (document.querySelector('.screen-tabs a.on') || {}).getAttribute && document.querySelector('.screen-tabs a.on').getAttribute('href'),
    hash: location.hash
  }));
  if (teBar.nav.join() !== '#/phone,#/logs') throw new Error('A trainee\'s top bar should be ☎ Console and 🗂 Call Logs & Scenario Picker: ' + JSON.stringify(teBar));
  if (teBar.tabs.join() !== '#/logs/calls,#/logs/scenarios,#/logs/clientmessaging,#/logs/messaging' || teBar.on !== '#/logs/calls' || teBar.hash !== '#/logs/calls') throw new Error('The trainee\'s screen: ' + JSON.stringify(teBar));
  ok('🗂 A trainee has two screens: ☎ Console and Call Logs & Scenario Picker (its Call Logs, 🎭 Scenario Picker and 💬 Automated Messaging tabs), and an old #/calls link opens it on Call Logs');
  const row = await te.textContent('[data-open]');
  if (!/%/.test(row)) throw new Error('No score in My calls: ' + row);
  ok(`Trainee's My calls shows the score (${row.match(/\d+%/)[0]})`);
  await te.click('[data-open]');
  await te.waitForFunction(() => /Your trainer's review/.test(document.body.textContent));
  await te.waitForFunction(() => /WEIGHTED AVERAGE/.test(document.body.textContent) && /Introduction of Law Firm and Name/.test(document.body.textContent));
  ok('The trainee sees the graded scorecard: every metric with its score and feedback, and the weighted average');
  await te.screenshot({ path: OUT + '/08-trainee-review.png', fullPage: true });
  const hidden = await te.evaluate(() => /Your offer on Robert Chen/.test(document.body.textContent));
  if (hidden) throw new Error('Trainee can see the caller script!');
  if (await te.evaluate(() => /DRAFT CHANGES NOT SENT/.test(document.body.textContent))) throw new Error('The trainee sees an unsent draft');
  ok('Trainee reads the trainer\'s review; the caller\'s script stays hidden');
  await te.screenshot({ path: OUT + '/08-trainee-review.png', fullPage: true });

  // Missed call: trainer rings, nobody answers → cancel
  await te.goto(B + '/#/phone');
  await te.waitForSelector('#device .lcd');
  await tr.goto(B + '/#/console');
  await tr.waitForSelector('#dialer .dialpad');
  /* 🎛 The Console: ☎ the switchboard joined to the dialer with how the next call is placed at its
     foot, and nothing else beside them — the calls to play and their preview are on the next screen. */
  const deck = await tr.evaluate(() => {
    const r = (s) => { const el = document.querySelector(s); return el ? el.getBoundingClientRect() : null; };
    const d = r('#dialer'), sb = r('#roster'), op = r('#roster .board-opts');
    const sc = document.querySelector('#roster');
    return { gap: Math.round(d.left - sb.right), endsTogether: Math.round(Math.abs(sb.bottom - d.bottom)),
      picker: !!r('#pkList'), preview: !!r('#scenPreview'), dialerOpts: !!r('#dialer .board-opts'),
      optsOnBoard: !!op && op.bottom <= sb.bottom + 1 && op.top >= sb.top,
      beside: [...document.querySelectorAll('#stage > * > *')].filter((el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().left >= d.right - 1).length,
      noScroll: !!sc && sc.scrollHeight <= sc.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(sc).overflowY) };
  });
  if (deck.gap > 2) throw new Error('The switchboard should be attached to the dialer, with no gap: ' + JSON.stringify(deck));
  if (deck.endsTogether > 2) throw new Error('The switchboard and the dialer should end on the same line: ' + JSON.stringify(deck));
  if (deck.picker || deck.preview || deck.beside) throw new Error('Nothing sits beside the dialer: the calls to play and the call picked are on the next screen: ' + JSON.stringify(deck));
  if (!deck.optsOnBoard || deck.dialerOpts) throw new Error('How the next call is placed belongs at the foot of the switchboard, not on the dialer: ' + JSON.stringify(deck));
  if (!deck.noScroll) throw new Error('The board should run as one piece with the phone, never scrolling inside itself: ' + JSON.stringify(deck));
  // A late reflow of the phone (a web font arriving, the window changing) must not leave the board short.
  const reflow = await tr.evaluate(async () => {
    const hint = document.querySelector('#dialer .dev-hint');
    if (hint) hint.textContent += ' ' + 'A longer line that rewraps the phone and makes it taller. '.repeat(3);
    await new Promise((r) => setTimeout(r, 400));
    const d = document.querySelector('#dialer').getBoundingClientRect(), sb = document.querySelector('#roster').getBoundingClientRect();
    return Math.round(Math.abs(sb.bottom - d.bottom));
  });
  if (reflow > 2) throw new Error('The board should follow the dialer when it reflows, not stay at the height it was first measured at: ' + reflow);
  ok('🎛 The Console is one desk: the switchboard and the dialer as one piece ending on the same line with nothing scrolling inside and how the next call is placed at the board\'s foot — and nothing beside them, the calls to play being a screen of their own');
  // 👥 A long batch online goes in a dropdown: the board stays the dialer's length, and the list pops out over it.
  const crowd = await tr.evaluate(async () => {
    const real = App.presence.trainees, was = Console.pick.traineeId, dial = Console.pick.dial;
    App.presence = Object.assign({}, App.presence, { trainees: real.concat(Array.from({ length: 12 }, (_, i) => ({ id: 'fake' + i, name: 'Trainee ' + String.fromCharCode(65 + i), batch: 'B999999', status: 'available', ext: String(7100 + i), hand: false, handAt: 0 }))) });
    Console.onPresence();
    await new Promise((r) => setTimeout(r, 300));
    const gap = () => Math.round(Math.abs(document.querySelector('#roster').getBoundingClientRect().bottom - document.querySelector('#dialer').getBoundingClientRect().bottom));
    const pop = document.querySelector('#roster #onPop');
    const out = { n: App.presence.trainees.length, pop: !!pop, inline: document.querySelectorAll('#roster > .tr[data-tid]').length, gap: gap(), sum: pop ? pop.querySelector('summary').textContent : '' };
    pop.querySelector('summary').click(); await new Promise((r) => setTimeout(r, 200));
    out.listed = document.querySelectorAll('#onPop .off-list .tr[data-tid]').length; out.openGap = gap();
    const lr = document.querySelector('#onPop .off-list').getBoundingClientRect(); out.onScreen = lr.top >= 0 && lr.bottom <= innerHeight;
    document.querySelector('#onPop .off-list .tr[data-tid="fake3"] .nm').click(); await new Promise((r) => setTimeout(r, 200));
    out.closed = !document.querySelector('#onPop').open; out.picked = (document.querySelector('#roster > .tr.sel') || {}).dataset ? document.querySelector('#roster > .tr.sel').dataset.tid : null;
    App.presence = Object.assign({}, App.presence, { trainees: real }); Console.onPresence();
    await new Promise((r) => setTimeout(r, 200));
    out.back = !document.querySelector('#roster #onPop');
    Console.pick.traineeId = was; Console.pick.dial = dial; Console.onPresence();
    return out;
  });
  if (!(crowd.pop && crowd.gap <= 2 && crowd.openGap <= 2 && crowd.sum.includes(crowd.n + ' online') && crowd.listed === crowd.n && crowd.onScreen && crowd.closed && crowd.picked === 'fake3' && crowd.back)) throw new Error('A long batch online should go in a dropdown beside an even board: ' + JSON.stringify(crowd));
  ok(`👥 ${crowd.listed} trainees online go in a dropdown: the board stays the dialer's length, open or closed, the open list stays on the screen, and the one picked from it stays in sight`);
  // An open call: no script picked. The line key picks the line (Intake), and the trainer improvises the caller.
  await te.route(/lshcasemanagementtraining/, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>CMS</title><h1 id="cms">CMS stand-in</h1>' }));
  await tr.click('#dialer [data-line="intake"]');
  await tr.waitForFunction(() => /Open call: no script/.test(document.querySelector('#dialer .lcd-cid').textContent) && /Intake Line/.test(document.querySelector('#dialer .lcd-cid').textContent));
  for (const d of '7001') await tr.click(`#dialer [data-dk="${d}"]`);
  await tr.click('[data-act="ring"]');
  await te.waitForSelector('.lcd.ringing');
  const oc = await te.textContent('#device .lcd');
  if (!/WIRELESS CALLER/.test(oc) || !/Intake Line/.test(oc)) throw new Error('Open call on the trainee phone: ' + oc);
  await te.click('[data-act="answer"]');
  await tr.waitForSelector('#dialer .lcd-timer', { timeout: 20000 });
  // 📋 An intake call opens LSH CaseWorX by itself, on its Intake program (the trainee finds the intake sheet there),
  // and the trainer's console watches it: 🎭 Script brings the call's card back.
  await te.waitForSelector('#cmsSplit:not(.hidden) iframe.cms-frame[src*="program=intake"]', { timeout: 10000 });
  await tr.waitForSelector('#cmsWatch:not(.hidden) [data-cmsw="script"]:not(.hidden)', { timeout: 10000 });
  await tr.click('#cmsWatch [data-cmsw="script"]');
  const ocStage = await tr.textContent('#dialSide');
  if (!/Open call: no script/.test(ocStage) || !/No checklist on an open call/.test(ocStage)) throw new Error('Open call stage: ' + ocStage.slice(0, 200));
  await tr.selectOption('#ocCase', 'MC-02');
  await tr.waitForFunction(() => !document.querySelector('#ocCaseText').classList.contains('hidden'));
  if (!/Potential client: full name/.test(await te.textContent('#work [data-pane="note"]'))) throw new Error('The trainee should get the Intake note on an Intake open call');

  await tr.screenshot({ path: OUT + '/15-open-call.png', fullPage: true });
  await tr.click('[data-act="hangup"]');
  await tr.waitForSelector('#dialer [data-act="newcall"]');
  await tr.click('#dialer [data-act="newcall"]');
  ok('Open call with no script: the Intake line key rings WIRELESS CALLER on the Intake Line; the trainer gets an open-call card (case files to play from) and the trainee the Intake note, with LSH CaseWorX open right away on Intake');
  await te.goto(B + '/#/phone');
  await te.waitForSelector('#device .lcd');
  // A fresh call to hand on: the trainer rings Jamie with a scripted call.
  await playCall(tr, 'ft_rc_appt');
  for (const d of '7001') await tr.click(`#dialer [data-dk="${d}"]`);
  await tr.click('[data-act="ring"]');
  await te.waitForSelector('.lcd.ringing', { timeout: 20000 });
  await te.click('[data-act="answer"]');
  await tr.waitForSelector('#dialer .lcd-timer', { timeout: 20000 });
  /* ↪ Transfer on: the trainer hands the caller to another trainee. Their phone rings, and when they
     answer the first trainee's call ends (scored as it stands) and the line carries on with the new one. */
  const firstCall = await tr.evaluate(() => App.t.callId);
  await tr.click('#dialer [data-act="handover"]');
  await tr.waitForSelector('.modal [data-merge]');
  await tr.click('.modal [data-merge]');
  await te2.waitForSelector('.lcd.ringing', { timeout: 20000 });
  if (!/transferred to you/i.test(await te2.textContent('#device'))) throw new Error('The transferred-to trainee should be told where the call came from');
  await sleep(600);
  await te2.click('[data-act="answer"]');
  await te2.waitForSelector('.lcd.live', { timeout: 20000 });
  await tr.waitForFunction((id) => App.t && App.t.callId !== id && App.t.status === 'live', firstCall, { timeout: 25000 });
  await te.waitForFunction(() => /passed the caller to another desk/.test(document.querySelector('#device').textContent), null, { timeout: 20000 });
  const moved = await tr.evaluate(() => ({ name: App.t.trainee.name, from: App.t.handoverFrom, legs: (App.t.legs || []).length, mix: !!App.t.mix }));
  if (moved.name !== 'Riley Santos' || moved.from !== 'Jamie Cruz' || moved.legs || moved.mix) throw new Error('The line should carry on with the trainee the caller was transferred to: ' + JSON.stringify(moved));
  await sleep(2500);
  const h1 = await inb(te2, 'p');
  if (!(h1.bytes > 2000)) throw new Error('No audio after the transfer: ' + JSON.stringify(h1));
  const handed = await tr.evaluate(async (id) => (await API.post('/api/call', { id })).call, firstCall);
  if (handed.status !== 'ended') throw new Error("The first trainee's call should have ended when the caller was transferred on: " + handed.status);
  ok(`↪ Transferred the caller to a second trainee: their phone rang and told them who it came from, the first call ended and is scored as it stands, and the line carries on (${h1.bytes} B)`);
  await tr.click('[data-act="hangup"]');
  await te2.waitForFunction(() => !document.querySelector('.lcd.live'), null, { timeout: 20000 });
  await tr.waitForSelector('#dialer [data-act="newcall"]');
  await tr.click('#dialer [data-act="newcall"]');
  await te.goto(B + '/#/phone');
  await te.waitForSelector('#device .lcd');
  await te2.close();
  // Typing on the keyboard dials too; a firm extension isn't a trainee; Esc clears; Enter rings
  await playCall(tr, 'ft_rc_appt');
  if (!(await tr.$('#dialer [data-line="reception"].on'))) throw new Error('Picking a Reception call should put the dialer on the Reception line');
  await tr.keyboard.type('201');
  await tr.waitForFunction(() => /Firm extension/.test(document.querySelector('#dialer .lcd').textContent) && /Marcus Reyes/.test(document.querySelector('#dialer .lcd').textContent));
  await tr.keyboard.press('Escape');
  await tr.waitForFunction(() => document.querySelector('#dlNum').textContent.trim() === '');
  await tr.keyboard.type('7001');
  await tr.waitForFunction(() => /Ready to call/.test(document.querySelector('#dialer .lcd').textContent));
  await tr.keyboard.press('Enter');
  await te.waitForSelector('.lcd.ringing');
  ok('Keyboard dialing: 201 shows the firm\'s Atty. Reyes (not a trainee), Esc clears, 7001 + Enter rings');
  await te.click('[data-act="decline"]');
  await tr.waitForSelector('#dialer .dialpad');
  ok('Declined call: the trainer is told and the dialer is ready for the next call');
  for (const w of [1024, 390]) {
    await tr.setViewportSize({ width: w, height: 844 });
    await sleep(300);
    const over = await tr.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 1) {
      const wide = await tr.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
        .filter((e) => ![...e.children].some((c) => c.getBoundingClientRect().right > innerWidth + 1)).slice(0, 6).map((e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${[...e.classList].join('.')} (${Math.round(e.getBoundingClientRect().right)}px)`));
      throw new Error(`The console is ${over}px too wide at ${w}px: ${wide.join(', ')}`);
    }
    await tr.screenshot({ path: `${OUT}/14-dialer-${w}.png`, fullPage: true });
  }
  ok('The console and its dialer fit a tablet (1024 px) and a phone (390 px) without sideways scrolling');

  await browser.close();
  console.log('\nALL PASSED');
})().catch(async (e) => { console.error('❌ FAILED at step', step + 1, e.message); process.exit(1); });
