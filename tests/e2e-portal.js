// End-to-end: LSH CommX opens from the LSH Training Portal, with no sign-in form (?ticket=…). mock-gemini.js stands in for
// the Portal's /api/verify-ticket (PORTAL_URL points at it, and this Worker has no PORTAL_SSO_SECRET), as on the live site.
const { chromium } = require('playwright');
const Portal = require('./portal-ticket');
const B = process.env.BASE || 'http://127.0.0.1:8787';
const OUT = process.env.OUT || '.';
const PORTAL_HOME = 'http://127.0.0.1:9911/programs.html';
let step = 0;
const ok = (msg) => console.log(`✅ ${++step}. ${msg}`);


(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
  });
  const mk = async () => { const c = await browser.newContext({ permissions: ['microphone'], viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); return p; };

  // A trainee opens LSH CommX from the Portal's LSH Academy Index: straight onto their phone, the ticket gone from the address
  let te = await mk();
  const link = Portal.trainee(B, 'Riley Santos', 'B100626');
  await te.goto(link);
  await te.waitForSelector('#device .lcd');
  const me = await te.evaluate(() => ({ name: App.me.name, batch: App.me.batch, role: App.me.role, url: location.href }));
  if (me.name !== 'Riley Santos' || me.batch !== 'B100626' || me.role !== 't') throw new Error('Signed in as ' + JSON.stringify(me));
  if (/ticket=/.test(me.url) || !/#\/phone$/.test(me.url)) throw new Error('The address after sign-in: ' + me.url);
  await te.waitForFunction(() => /ext 7\d{3}/.test(document.querySelector('#device .dev-head').textContent));
  ok('From the Portal, a trainee lands on their phone (with a desk extension), signed in as their Portal name and batch; the ticket leaves the address');

  // Closing the tab doesn't sign anyone out: a trainee's sign-in lasts 30 days from last use (src/auth.js), and a
  // signed-in request is answered with a fresh 30-day token that the page keeps (public/js/api.js)
  const exp0 = await te.evaluate(() => Number(String(API.token).split('.')[2]));
  if (Math.abs(exp0 - Date.now() - 720 * 3600000) > 120000) throw new Error(`A new sign-in lasts ${((exp0 - Date.now()) / 3600000).toFixed(2)} h, not 720`);
  // a token with an hour left (signed here with the test's secret, tests/run.sh): the answer carries a fresh 30-day one
  const { makeToken } = await import('../src/auth.js');
  const tid = await te.evaluate(() => API.me.id);
  const aged = await makeToken({ ADMIN_PASSPHRASE: 'test-pass' }, 't', tid, 1);
  const r1 = await fetch(B + '/api/me', { method: 'POST', headers: { Authorization: 'Bearer ' + aged } });
  const fresh = r1.headers.get('X-Session-Token');
  if (r1.status !== 200 || !fresh || Math.abs(Number(fresh.split('.')[2]) - Date.now() - 720 * 3600000) > 120000) throw new Error(`A signed-in request with an hour left wasn't given 30 more days (${r1.status}, ${fresh})`);
  const forged = aged.split('.'); forged[2] = String(Date.now() + 8 * 3600000);
  if ((await fetch(B + '/api/me', { method: 'POST', headers: { Authorization: 'Bearer ' + forged.join('.') } })).status !== 401) throw new Error('A token with its expiry pushed out by hand was accepted');
  const expired = await makeToken({ ADMIN_PASSPHRASE: 'test-pass' }, 't', tid, -1);   // ran out an hour ago
  if ((await fetch(B + '/api/me', { method: 'POST', headers: { Authorization: 'Bearer ' + expired } })).status !== 401) throw new Error('A sign-in that had run out was still accepted');
  const reopened = await te.context().newPage();
  await te.close();
  await reopened.goto(B + '/');
  await reopened.waitForSelector('#device .lcd');
  const again = await reopened.evaluate(() => ({ name: App.me && App.me.name, url: location.href }));
  if (again.name !== 'Riley Santos') throw new Error('After closing the tab: ' + JSON.stringify(again));
  ok('Closing the tab doesn\'t sign a trainee out: opened again, LSH CommX is on their phone, signed in for 30 days from their last activity');
  te = reopened;

  // Each ticket works once: the same link from history or another browser is no use
  const copy = await mk();
  await copy.goto(link);
  await copy.waitForSelector('#loginNotice');
  if (!/already used/.test(await copy.textContent('#loginNotice')) || await copy.evaluate(() => !!App.me)) throw new Error('A used ticket: ' + await copy.textContent('#loginNotice'));
  ok('A ticket that was already used signs nobody in');

  // Not signed in: no sign-in form, just the way to the Portal
  await te.evaluate(() => App.logout());
  await te.waitForSelector('#toPortal');
  if ((await te.getAttribute('#toPortal', 'href')) !== PORTAL_HOME) throw new Error('The Portal button goes to ' + await te.getAttribute('#toPortal', 'href'));
  if (await te.$('#fTrainee, #tn, #tp')) throw new Error('There is still a trainee sign-in form');
  if (await te.isVisible('#fTrainer')) throw new Error('The trainers\' fallback should stay folded away');
  await te.screenshot({ path: OUT + '/17-open-from-portal.png' });
  ok('Signed out, LSH CommX shows the way to the Portal: no sign-in form (the trainers\' fallback is folded away)');

  // Expired and forged tickets are refused, with a reason
  await te.goto(`${B}/?ticket=${Portal.ticket({ first: 'Riley', last: 'Santos', b: 'B100626', exp: Date.now() - 1000 })}`);
  await te.waitForSelector('#loginNotice');
  if (!/expired/.test(await te.textContent('#loginNotice'))) throw new Error('Expired: ' + await te.textContent('#loginNotice'));
  await te.goto(`${B}/?ticket=${Portal.ticket({ r: 'a', n: 'Mallory', exp: Portal.exp() }, 'not-the-portal')}`);
  await te.waitForSelector('#loginNotice');
  if (await te.evaluate(() => !!App.me)) throw new Error('A forged ticket signed someone in');
  ok('An expired ticket and a ticket the Portal didn\'t sign are refused, with a reason');

  // An administrator from the Portal lands on the console, under their Portal name: no passphrase
  const tr = await mk();
  await tr.goto(Portal.trainer(B, 'Coach Ana'));
  await tr.waitForSelector('#roster');
  const t = await tr.evaluate(() => ({ role: App.me.role, name: App.me.name, hash: location.hash }));
  if (t.role !== 'a' || t.name !== 'Coach Ana' || t.hash !== '#/console') throw new Error('The trainer from the Portal: ' + JSON.stringify(t));
  // 🏠 Main Portal is a button on the top bar, last of the three (Console · Admin · Main Portal). A trainer's Call Logs &
  // Scenario Picker tabs are 🛡 Admin's, so there is no second button that opens the same pages.
  const bar = await tr.evaluate(() => [...document.querySelectorAll('#nav > a, #nav > .nav-menu-btn')].map((a) => ({ href: a.getAttribute('href') || (a.classList.contains('nav-menu-btn') ? '#/admin' : ''), text: a.textContent.trim() })));
  if (bar.length !== 3 || bar[0].href !== '#/console' || bar[1].href !== '#/admin') throw new Error('The trainer\'s top bar: ' + JSON.stringify(bar));
  if (bar[2].href !== PORTAL_HOME || !/Main Portal/.test(bar[2].text)) throw new Error('🏠 Main Portal should be the last button on the bar, to the Portal: ' + JSON.stringify(bar[2]));
  ok('From the Portal, an administrator lands on the Console as Coach Ana (no passphrase), with three buttons on the bar — 🎛 Console, 🛡 Admin and 🏠 Main Portal, which goes back to the Portal');

  // The trainee is on the switchboard, with their extension, and in 👥 Trainees
  await te.goto(Portal.trainee(B, 'Riley Santos', 'B100626'));
  await te.waitForSelector('#device .lcd');
  await tr.waitForFunction(() => /Riley Santos/.test(document.querySelector('#roster').textContent) && /ext 7\d{3}/.test(document.querySelector('#roster').textContent));
  await tr.goto(B + '/#/admin/monitoring');
  await tr.waitForFunction(() => /Riley Santos/.test(document.querySelector('#app').textContent) && /Portal/.test(document.querySelector('#app').textContent) && !/PIN/.test(document.querySelector('#app').textContent));
  // 🛡 Admin's tabs, in the order the platform spec sets: Call Logs, Trainee Monitoring, Graded Calls, then the trainer's own tools.
  const tabs = await tr.evaluate(() => [...document.querySelectorAll('#adminPop a')].map((a) => a.getAttribute('href')));
  const want = ['#/admin/calls', '#/admin/monitoring', '#/admin/graded', '#/admin/scenarios', '#/admin/clientmessaging', '#/admin/messaging', '#/admin/aicalls', '#/admin/setup'];
  if (tabs.join() !== want.join()) throw new Error('🛡 Admin\'s tabs: ' + JSON.stringify(tabs));
  if (!(await tr.$('#adminPop a.on[href="#/admin/monitoring"]'))) throw new Error('📊 Trainee Monitoring should be the open tab');
  // 🎧 Try practice is a button on 🤖 AI calls, not a tab beside it, and it lights that tab up.
  await tr.goto(B + '/#/admin/practice');
  await tr.waitForSelector('.screen-tabs a.on, #adminPop a.on', { state: 'attached' });
  const lit = await tr.evaluate(() => [...document.querySelectorAll('#adminPop a')].map((a) => a.getAttribute('href')).concat((document.querySelector('#adminPop a.on') || {}).getAttribute('href')));
  if (lit.join() !== want.concat('#/admin/aicalls').join()) throw new Error('🎧 Try practice should be a button on 🤖 AI calls, lighting that tab: ' + JSON.stringify(lit));
  ok('The trainee is on the trainer\'s switchboard with their extension, and in 🛡 Admin → 📊 Trainee Monitoring, whose tabs are Call Logs · Trainee Monitoring · Graded Calls · Scenario Picker · Client Messaging · Automated Messaging · AI calls · Setup — with 🎧 Try practice a button on 🤖 AI calls rather than a tab of its own (no PINs anywhere)');

  // A trainer's old Call Logs & Scenario Picker address opens the same tab under 🛡 Admin.
  await tr.goto(B + '/#/logs/scenarios');
  await tr.waitForSelector('#adminPop a.on[href="#/admin/scenarios"]', { state: 'attached' });
  if ((await tr.evaluate(() => location.hash)) !== '#/admin/scenarios' || !(await tr.$('#nav .nav-menu-btn.on'))) throw new Error('#/logs/scenarios should open 🛡 Admin → 🎭 Scenario Picker for a trainer');
  ok('A trainer\'s #/logs/scenarios opens 🛡 Admin → 🎭 Scenario Picker: one home for those tabs');

  // The Portal being down: the trainers' passphrase still opens the console (?admin=1 from an older Portal opens it too)
  const fb = await mk();
  await fb.goto(B + '/?admin=1');
  await fb.waitForSelector('#fTrainer', { state: 'visible' });
  if (/admin=/.test(fb.url())) throw new Error('?admin=1 stayed in the address');
  await fb.fill('#an', 'Coach Ben'); await fb.fill('#ap', 'test-pass');
  await fb.click('#fTrainer button');
  await fb.waitForSelector('#roster');
  ok('The trainers\' fallback (the Portal is down): the passphrase still opens the console');

  // Separate trainer accounts get their own desk extensions (8001 and up), and see each other's
  const ext = async (p) => p.evaluate(() => App.myExt);
  await fb.waitForFunction(() => !!App.myExt);
  const [e1, e2] = [await ext(tr), await ext(fb)];
  if (!/^80\d\d$/.test(e1) || !/^80\d\d$/.test(e2) || e1 === e2) throw new Error('Each trainer account needs its own extension: ' + JSON.stringify([e1, e2]));
  await tr.click('#nav a[href="#/console"]');
  await tr.waitForSelector('#dialer .dev-head');
  if (!new RegExp('ext ' + e1).test(await tr.textContent('#dialer .dev-head'))) throw new Error('The console should show the trainer\'s own extension');
  await tr.waitForFunction((n) => /Coach Ben/.test(document.querySelector('#roster').textContent) && new RegExp('ext ' + n).test(document.querySelector('#roster').textContent), e2);
  ok(`Separate trainer accounts have their own trainer lines (Coach Ana ext ${e1}, Coach Ben ext ${e2}) and see each other on the switchboard`);

  await browser.close();
  console.log('\nALL PASSED');
})().catch(async (e) => { console.error('❌ FAILED at step', step + 1, e.message); process.exit(1); });
