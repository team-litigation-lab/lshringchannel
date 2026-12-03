// End-to-end: 🧑‍💼 the firm's staff answer a trainee's transfer. The trainer rings a trainee; the trainee picks a
// department in the transfer picker, warm-transfers the caller, and the staff member (an AI voice on the trainee's
// phone) picks up and hears the caller announced; the trainer only follows it. A cold transfer goes straight through.
// The department, the person and the conversation are on the call's record and its review page.
const { chromium } = require('playwright');
const Portal = require('./portal-ticket');
const B = process.env.BASE || 'http://127.0.0.1:8787';
const OUT = process.env.OUT || '.';
let step = 0;
const ok = (msg) => console.log(`✅ ${++step}. ${msg}`);

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
  });
  const mk = async () => { const c = await browser.newContext({ permissions: ['microphone'], viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); return p; };
  try {
    const te = await mk(), tr = await mk();
    await te.goto(Portal.trainee(B, 'Jamie Staff', 'B120326')); await te.waitForSelector('#device .lcd');
    const ext = await te.evaluate(async () => { for (let i = 0; i < 50 && !App.myExt; i++) await new Promise((r) => setTimeout(r, 100)); return App.myExt; });
    await tr.goto(Portal.trainer(B, 'Coach Staff')); await tr.waitForSelector('#roster .tr[data-tid]');
    if (!(await tr.isChecked('#pkStaff'))) throw new Error('🧑‍💼 Staff answer transfers should be on by default');
    ok('🧑‍💼 "Staff answer transfers" is on by default on the switchboard');

    const call = async () => {
      if ((await tr.evaluate(() => Console.pick.dial)) !== ext) for (const d of ext) await tr.click(`#dialer [data-dk="${d}"]`);   // the dialer keeps the last number
      await tr.waitForFunction(() => /Ready to call/.test(document.querySelector('#dialer .lcd').textContent)).catch(async (e) => { throw new Error('Dialer: ' + await tr.textContent('#dialer .lcd')); });
      await tr.click('[data-act="ring"]');
      await te.waitForSelector('.lcd.ringing');
      await te.click('[data-act="answer"]');
      await te.waitForFunction(() => App.p && App.p.status === 'live', null, { timeout: 20000 });
      return te.evaluate(() => App.p.callId);
    };

    /* Warm transfer to Case Management. */
    const id1 = await call();
    await te.click('#device [data-act="transfer"]');
    await te.waitForSelector('.modal #txDept');
    const before = await te.$$eval('.modal .dir-row[data-dept]', (rs) => rs.filter((r) => r.getClientRects().length).length);
    if (before !== 0) throw new Error('No extension should show before a department is chosen: ' + before);
    await te.selectOption('.modal #txDept', 'casemgmt');
    const shown = await te.$$eval('.modal .dir-row[data-dept]', (rs) => rs.filter((r) => r.getClientRects().length).map((r) => r.querySelector('.ext').textContent));
    if (shown.join(' ') !== '311 312 313 314') throw new Error('Case Management should list its case managers: ' + shown);
    if (!/case status/i.test(await te.textContent('.modal #txDeptWhat'))) throw new Error('The picker should say what the department handles');
    await te.screenshot({ path: OUT + '/30-transfer-departments.png' });
    ok(`🏢 The transfer picker asks for the department first: Case Management lists ${shown.join(', ')} and says what it handles`);
    await te.click('.modal .dir-row[data-dept] [data-tx="warm"][data-ext="311"]');
    await tr.waitForFunction(() => /staff answer transfers on this call/.test(document.querySelector('#xfer').textContent), null, { timeout: 10000 });
    if (await tr.$('#xfer [data-xfer]')) throw new Error('With staff answering, the trainer has nothing to click');
    ok('The trainer sees the warm transfer to Priya Natarajan ringing, with nothing to click (the staff answer)');
    await te.waitForSelector('#staffLines', { timeout: 15000 });
    await te.waitForFunction(() => /Okay/.test(document.querySelector('#staffLines').textContent), null, { timeout: 15000 });
    if (!(await te.evaluate(() => App.p.held && !!App.p.music))) throw new Error('The caller should keep the hold music while the trainee talks to the staff member');
    await tr.waitForFunction(() => /picked up/.test(document.querySelector('#xfer').textContent) && /Okay/.test((document.querySelector('#xferLines') || {}).textContent || ''), null, { timeout: 10000 });
    await te.screenshot({ path: OUT + '/31-staff-answered.png' });
    await tr.screenshot({ path: OUT + '/32-trainer-follows-staff.png' });
    ok('🧑‍💼 Priya Natarajan picked up after two rings and spoke on the trainee\'s phone (the caller still on hold music); the trainer follows the conversation');
    await te.waitForTimeout(3500);   // the trainee announces the caller (the stand-in transcribes the microphone)
    await te.click('#device [data-act="tx-complete"]');
    await te.waitForFunction(() => App.p && App.p.status === 'ended', null, { timeout: 15000 });
    await tr.waitForFunction(() => App.t && App.t.status === 'ended', null, { timeout: 15000 });
    ok('The trainee completed the transfer: the call ended as transferred on both sides');
    const rec1 = await tr.evaluate(async (id) => (await API.post('/api/call', { id })).call, id1);
    const tx1 = (rec1.metrics.transfers || [])[0] || {};
    if (tx1.kind !== 'warm' || tx1.ext !== '311' || tx1.pickDept !== 'casemgmt' || tx1.dept !== 'casemgmt' || !tx1.staff || tx1.result !== 'connected' || !(tx1.consult || []).some((l) => l.who === 'staff')) throw new Error('The transfer should be on the record: ' + JSON.stringify(tx1));
    ok(`The record has the transfer: warm, ext 311, department picked ${tx1.pickDept} (the extension's own), answered by staff, ${tx1.consult.length} lines of the conversation`);
    await tr.goto(B + '/#/call/' + id1);
    await tr.waitForSelector('.tx-item');
    const rv = await tr.textContent('.tx-review');
    if (!/Warm transfer to Priya Natarajan/.test(rv) || !/Case Management ✓/.test(rv) || !/staff answered/.test(rv) || !/Okay/.test(rv)) throw new Error('The review page should show the transfer: ' + rv);
    await tr.screenshot({ path: OUT + '/33-review-transfer.png', fullPage: true });
    ok('The review page shows the transfer: department ✓, staff answered, and the conversation');
    await te.click('#submitNote');   // the note goes in before the next call
    await te.waitForFunction(() => /Note submitted/.test(document.querySelector('#work').textContent));
    await te.click('#work [data-act="next"]');
    await te.waitForFunction(() => !App.p || App.p.status !== 'ended', null, { timeout: 8000 }).catch(async () => { throw new Error('Trainee phone: ' + JSON.stringify(await te.evaluate(() => App.p && { s: App.p.status, sub: App.p.submitted }))); });
    await tr.goto(B + '/#/console'); await tr.waitForSelector('#dialer .dialpad');
    await tr.waitForFunction(() => !App.t, null, { timeout: 8000 }).catch(async () => { throw new Error('Trainer: ' + JSON.stringify(await tr.evaluate(() => App.t && { s: App.t.status }))); });

    /* Cold transfer to Medical Records: straight through after the rings. */
    const id2 = await call();
    await te.click('#device [data-act="transfer"]');
    await te.waitForSelector('.modal #txDept');
    await te.selectOption('.modal #txDept', 'records');
    await te.click('.modal .dir-row[data-dept] [data-tx="cold"][data-ext="400"]');
    await te.waitForFunction(() => App.p && App.p.status === 'ended', null, { timeout: 20000 });
    const rec2 = await tr.evaluate(async (id) => (await API.post('/api/call', { id })).call, id2);
    const tx2 = (rec2.metrics.transfers || [])[0] || {};
    if (tx2.kind !== 'cold' || tx2.result !== 'connected' || tx2.pickDept !== 'records' || !tx2.staff) throw new Error('The cold transfer should go through: ' + JSON.stringify(tx2));
    ok('↪ A cold transfer to Medical Records (400) rang twice and went straight through, on the record with its department');

    console.log('\nALL PASSED');
  } catch (e) {
    console.log('❌ FAILED at step ' + (step + 1), e.message);
    process.exitCode = 1;
  } finally { await browser.close(); }
})();
