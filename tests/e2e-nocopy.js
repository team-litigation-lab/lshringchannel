// End-to-end: 🛡 no copying or screenshots for a signed-in trainee (public/js/lsh-no-copy.js, told who is signed in by
// public/js/lsh-no-copy-wire.js). A trainee from the Portal gets a watermark with their name, and copy and right-click on
// the page's text are refused, while a field still takes typing and paste; Log out lifts it; a trainer (the console) has
// no watermark and can copy, and so does the signed-out page.
const { chromium } = require('playwright');
const Portal = require('./portal-ticket');
const B = process.env.BASE || 'http://127.0.0.1:8787';
let step = 0;
const ok = (msg) => console.log(`✅ ${++step}. ${msg}`);
const fail = (msg) => { throw new Error(msg); };

const mark = (p) => p.evaluate(() => { const m = document.getElementById('lsh-no-copy-mark'); return m && m.isConnected ? decodeURIComponent(getComputedStyle(m).backgroundImage) : ''; });
const prevented = (p, sel, type) => p.evaluate(([s, t]) => {
  const el = document.querySelector(s); if (!el) return null;
  const e = t === 'copy' ? new ClipboardEvent('copy', { bubbles: true, cancelable: true }) : new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  el.dispatchEvent(e); return e.defaultPrevented;
}, [sel, type]);
const tagText = (p) => p.evaluate(() => {
  const el = [...document.querySelectorAll('#app *, header *')].find((e) => !e.children.length && e.textContent.trim().length > 3 && !e.closest('input, textarea, select, button'));
  if (!el) return ''; el.id = el.id || 'nc-text'; return '#' + el.id;
});

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const mk = async () => { const c = await browser.newContext({ permissions: ['microphone', 'clipboard-read', 'clipboard-write'], viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); return p; };
  try {
    // 🎧 a trainee
    const t = await mk();
    await t.goto(Portal.trainee(B, 'Nadia Copeland', 'B122826')); await t.waitForSelector('#device .lcd');
    if (!(await mark(t)).includes('Nadia Copeland')) fail('A trainee should see a watermark with their name');
    ok('🎧 A trainee from the Portal sees a watermark with their name');
    const text = await tagText(t);
    if (!text || (await prevented(t, text, 'copy')) !== true) fail('Copying the page\'s text should be refused for a trainee');
    if ((await prevented(t, text, 'menu')) !== true) fail('Right-click on the page\'s text should be refused for a trainee');
    ok('Copy and right-click on the page are refused for a trainee');
    // the call's note is a textarea in the work pane (app.js): one like it takes typing and paste
    await t.evaluate(() => { const a = document.createElement('textarea'); a.className = 'input'; a.id = 'nc-note'; a.style.cssText = 'position:fixed;top:120px;left:20px;z-index:50;width:300px;height:60px'; document.body.appendChild(a); });
    await t.click('#nc-note'); await t.keyboard.type('Caller wants a call back');
    await t.evaluate(() => navigator.clipboard.writeText(' at 3pm'));
    await t.keyboard.press('End'); await t.keyboard.press('Control+V');
    const v = await t.inputValue('#nc-note');
    if (v !== 'Caller wants a call back at 3pm') fail('A note field should take typing and paste: ' + JSON.stringify(v));
    if ((await prevented(t, '#nc-note', 'copy')) !== false) fail('Copying inside a note field should still work');
    ok('A note field still takes typing, paste and copy');
    t.once('dialog', (d) => d.accept());
    await Promise.all([t.waitForNavigation(), t.evaluate(() => App.logout())]);
    await t.waitForTimeout(500);
    if (await mark(t)) fail('The signed-out page should have no watermark');
    const out = await tagText(t);
    if (out && (await prevented(t, out, 'copy')) !== false) fail('The signed-out page should allow copying');
    ok('Log out lifts it: the signed-out page has no watermark');

    // 🎓 a trainer
    const tr = await mk();
    await tr.goto(Portal.trainer(B, 'Coach Dee')); await tr.waitForSelector('#dialer .dialpad');
    if (await mark(tr)) fail('A trainer should have no watermark');
    const tt = await tagText(tr);
    if (!tt || (await prevented(tr, tt, 'copy')) !== false || (await prevented(tr, tt, 'menu')) !== false) fail('A trainer should be able to copy and right-click');
    ok('🎓 A trainer has no watermark and can copy and right-click');
  } finally {
    await browser.close();
  }
  console.log('No-copy test passed');
})().catch((e) => { console.error('❌', e.message); process.exit(1); });
