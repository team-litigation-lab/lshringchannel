// End-to-end: 🛟 the fallback relay and the louder microphone.
// A call sends a louder microphone (CallAudio: a boost and a limiter). A call whose two browsers can't reach each other
// directly (forced here with mcv_force_relay) falls back to sending its audio through the switchboard, and both ends
// hear each other: the trainee's phone and the trainer's dialer both go live, with the voice arriving both ways.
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
  // The loudest moment of what this end hears from the other (the fake microphone beeps with silence between).
  const heard = (p, who) => p.evaluate(async (who) => {
    const rtc = who === 'p' ? App.p.rtc : App.t.rtc;
    const ctx = new AudioContext(); await ctx.resume();
    const an = ctx.createAnalyser(); an.fftSize = 2048; ctx.createMediaStreamSource(rtc.remote).connect(an);
    const buf = new Float32Array(an.fftSize); let peak = 0;
    for (let i = 0; i < 30; i++) { an.getFloatTimeDomainData(buf); for (const v of buf) peak = Math.max(peak, Math.abs(v)); await new Promise((r) => setTimeout(r, 100)); }
    ctx.close(); return Math.round(peak * 1000) / 1000;
  }, who);
  try {
    const te = await mk(), tr = await mk();
    await te.goto(Portal.trainee(B, 'Jamie Relay', 'B121026')); await te.waitForSelector('#device .lcd');
    const ext = await te.evaluate(async () => { for (let i = 0; i < 50 && !App.myExt; i++) await new Promise((r) => setTimeout(r, 100)); return App.myExt; });
    await tr.goto(Portal.trainer(B, 'Coach Relay')); await tr.waitForSelector('#roster .tr[data-tid]');
    if (await tr.isChecked('#pkStaff')) { await tr.click('#roster label:has(#pkStaff)'); await tr.waitForFunction(() => !document.querySelector('#pkStaff').checked); }

    const call = async () => {
      if ((await tr.evaluate(() => Console.pick.dial)) !== ext) for (const d of ext) await tr.click(`#dialer [data-dk="${d}"]`);
      await tr.waitForFunction(() => /Ready to call/.test(document.querySelector('#dialer .lcd').textContent));
      await tr.click('[data-act="ring"]');
      await te.waitForSelector('.lcd.ringing');
      await te.click('[data-act="answer"]');
      await te.waitForSelector('.lcd.live', { timeout: 20000 });
      await tr.waitForSelector('#dialer .lcd-timer', { timeout: 20000 });
    };
    const hangup = async () => {
      await tr.click('[data-act="hangup"]');
      await te.waitForFunction(() => !document.querySelector('.lcd.live'), null, { timeout: 20000 });
      await tr.waitForSelector('#dialer [data-act="newcall"]');
      await tr.click('#dialer [data-act="newcall"]');
      await te.goto(B + '/#/phone'); await te.waitForSelector('#device .lcd');
    };

    /* A direct call: the louder microphone goes out, and the call stays direct. */
    await call();
    await te.waitForTimeout(1500);
    const loud = await Promise.all([[te, 'p'], [tr, 't']].map(([p, w]) => p.evaluate((w) => { const r = w === 'p' ? App.p.rtc : App.t.rtc; return { mode: r.mode, boosted: r.audio.running() && r.sender.track !== VoIP.Mic.track() && r.sender.track.kind === 'audio', state: r.pc.connectionState }; }, w)));
    if (!loud.every((x) => x.mode === 'direct' && x.boosted && x.state === 'connected')) throw new Error('A direct call should send the louder microphone: ' + JSON.stringify(loud));
    const d1 = await heard(te, 'p'), d2 = await heard(tr, 't');
    if (!(d1 > 0.05 && d2 > 0.05)) throw new Error('The louder microphone should still be heard on a direct call: ' + JSON.stringify({ d1, d2 }));
    ok(`🔊 A direct call sends the louder microphone both ways (the trainee hears ${d1}, the trainer ${d2}) and stays direct`);
    await hangup();

    /* 🛟 A network that blocks the direct route: the call falls back to the switchboard. */
    await tr.evaluate(() => localStorage.setItem('mcv_force_relay', '1'));
    await call();
    await te.waitForFunction(() => App.p && App.p.rtc && App.p.rtc.mode === 'relay', null, { timeout: 15000 });
    await tr.waitForFunction(() => App.t && App.t.rtc && App.t.rtc.mode === 'relay', null, { timeout: 15000 });
    await te.waitForTimeout(1500);
    const r1 = await heard(te, 'p'), r2 = await heard(tr, 't');
    if (!(r1 > 0.05 && r2 > 0.05)) throw new Error('The relayed call should carry the voice both ways: ' + JSON.stringify({ r1, r2 }));
    const shown = await te.evaluate(() => App.p.status);
    if (shown !== 'live') throw new Error('The trainee\'s phone should be live on a relayed call: ' + shown);
    if (!/RELAY/.test(await tr.textContent('#dialer'))) throw new Error('The dialer should say the call is relayed');
    await tr.screenshot({ path: OUT + '/40-relay-call.png' });
    ok(`🛟 A call that can't connect directly falls back to the switchboard: both ends live, the voice arriving both ways (the trainee hears ${r1}, the trainer ${r2}), RELAY on the dialer`);

    // Hold on a relayed call: the caller hears the hold music, and the voice comes back after.
    await te.click('[data-act="hold"]');
    await te.waitForFunction(() => App.p.held && !!App.p.music);
    const m1 = await heard(tr, 't');
    await te.click('[data-act="hold"]');
    await te.waitForFunction(() => !App.p.held);
    await te.waitForTimeout(800);
    const back = await heard(tr, 't');
    if (!(m1 > 0.02 && back > 0.05)) throw new Error('Hold music and the voice after it should go through the relay: ' + JSON.stringify({ m1, back }));
    ok(`On hold, the relayed caller hears the hold music (${m1}), and the trainee's voice after it (${back})`);
    await hangup();
    await tr.evaluate(() => localStorage.removeItem('mcv_force_relay'));

    console.log('\nALL PASSED');
  } catch (e) {
    console.log('❌ FAILED at step ' + (step + 1), e.message);
    process.exitCode = 1;
  } finally { await browser.close(); }
})();
