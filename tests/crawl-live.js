// 🕷 The crawlers: checks on the LIVE site that everything is working as expected (.github/workflows/crawlers.yml).
//   CRAWL=public   No sign-in. Every file the page loads, the build that's live (the one on main), the API and the
//                  Switchboard refusing what isn't signed in (and not erroring), the sign-in page opening in Chrome with
//                  no errors, and the sites LSH CommX opens (LSH CaseWorX, the LSH Training Portal) answering.
//   CRAWL=trainer  Signed in as a trainer named "🤖 Site check" with the trainers' fallback passphrase (TRAINER_PASSPHRASE).
//                  Reads only: it places no call and changes nothing. The API answers every trainer screen needs, then the
//                  Console in Chrome: the switchboard beside the dialer (level with it), the 👥 dropdown on the screen
//                  when it's there, every 🛡 Admin tab and the Class view opening, with no page errors.
// The logs are public (a public repository): they say what was checked and how many, never a trainee's name or a call.
// SITE=<address> to check another copy (a preview, or a local `wrangler dev`); EXPECT_BUILD=<stamp> to check the build.
const { chromium } = require('playwright');
const WebSocket = require('ws');
const SITE = (process.env.SITE || 'https://lshringchannel.legalsupporthelp.workers.dev').replace(/\/+$/, '');
const CRAWL = process.env.CRAWL || 'public';
// Every request has 30 seconds: a host that stalls fails its check instead of holding the crawl up.
const fetch = (u, o) => globalThis.fetch(u, Object.assign({ signal: AbortSignal.timeout(30000) }, o || {}));
let step = 0, failed = 0;
const ok = (msg) => console.log(`✅ ${++step}. ${msg}`);
const bad = (msg) => { failed++; console.log(`❌ ${++step}. ${msg}`); };
// A check that fails on its own: the crawl carries on, so one run reports everything that's wrong.
async function check(name, fn) {
  try { const said = await fn(); ok(said || name); } catch (e) { bad(`${name}: ${String((e && e.message) || e).slice(0, 300)}`); }
}
const post = async (path, body, token) => {
  const r = await fetch(SITE + path, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body || {}) });
  let data = null; try { data = await r.json(); } catch (e) { data = null; }
  return { status: r.status, data };
};
const want = (cond, msg) => { if (!cond) throw new Error(msg); };
// What a page does wrong: errors thrown, errors logged, and the site's own requests that fail.
function watch(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ').replace(/https?:\/\/[^/]+/g, '').replace(/\s+/g, ' ').trim() + ' [' + page.url().replace(SITE, '') + ']'));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_BLOCKED_BY_CLIENT|Permissions policy/i.test(m.text())) problems.push('console error: ' + m.text().slice(0, 200)); });
  page.on('requestfailed', (r) => { if (r.url().startsWith(SITE) && !/\/ws$/.test(r.url())) problems.push('request failed: ' + r.url().replace(SITE, '') + ' ' + ((r.failure() || {}).errorText || '')); });
  page.on('response', (r) => { if (r.url().startsWith(SITE) && r.status() >= 500) problems.push(`HTTP ${r.status()}: ${r.url().replace(SITE, '')}`); });
  return problems;
}

async function crawlPublic(browser) {
  let html = '';
  await check('The page', async () => {
    const r = await fetch(SITE + '/');
    want(r.status === 200, 'HTTP ' + r.status);
    html = await r.text();
    want(/LSH CommX|LSH COMMX/i.test(html), 'not the LSH CommX page');
    return `The page answers (HTTP 200, ${Math.round(html.length / 1024)} KB)`;
  });
  await check('The build that is live', async () => {
    const live = (/build (\d{4}\.\d{2}\.\d{2}-\d+)/.exec(html) || [])[1];
    want(live, 'no build stamp on the page');
    if (process.env.EXPECT_BUILD) want(live === process.env.EXPECT_BUILD, `the live build is ${live}, main is ${process.env.EXPECT_BUILD}: the last deploy didn't go out`);
    return `The live build is ${live}${process.env.EXPECT_BUILD ? ' (the one on main)' : ''}`;
  });
  await check('Every file the page loads', async () => {
    const files = [...new Set([...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]).filter((u) => !/^\/\//.test(u)))];
    files.push('sw.js', 'lsh-logo-light.svg');
    const broken = [];
    await Promise.all(files.map(async (f) => { const r = await fetch(SITE + '/' + f.replace(/^\//, '')); if (r.status !== 200) broken.push(`${f} (HTTP ${r.status})`); }));
    want(!broken.length, 'missing: ' + broken.join(', '));
    return `All ${files.length} files the page loads answer (scripts, styles, icons, logo, manifest, service worker)`;
  });
  let status = {};
  await check('The API is up and set up', async () => {
    const r = await post('/api/auth/status');
    want(r.status === 200 && r.data, 'HTTP ' + r.status);
    status = r.data;
    want(r.data.configured === true, 'sign-in is not set up (ADMIN_PASSPHRASE missing on the Worker)');
    return `The API is up and set up (AI ${r.data.ai ? 'on' : 'OFF'}, recordings ${r.data.recordings ? 'on' : 'OFF'})`;
  });
  await check('Signed-out requests are refused, not errors', async () => {
    const out = {};
    for (const p of ['/api/me', '/api/config', '/api/calls', '/api/ice', '/api/cms-link']) out[p] = (await post(p)).status;
    want(Object.values(out).every((s) => s === 401), 'expected 401 for each: ' + JSON.stringify(out));
    const portal = await post('/api/auth/portal', { ticket: 'not-a-ticket' });
    want(portal.status === 401 && portal.data && portal.data.error, 'a bad Portal link should be refused with a reason: HTTP ' + portal.status);
    return 'Signed-out API requests are refused (401), and a bad Portal link is turned away with a reason';
  });
  await check('The Switchboard', async () => {
    const code = await new Promise((resolve) => {
      const ws = new WebSocket(SITE.replace(/^http/, 'ws') + '/ws', ['mcv', 'not-a-token']);
      const t = setTimeout(() => { try { ws.terminate(); } catch (e) {} resolve('timeout'); }, 15000);
      // Refused: close the request too, or its socket keeps the crawler running long after it has finished.
      ws.on('unexpected-response', (req, res) => { clearTimeout(t); resolve(res.statusCode); try { res.resume(); req.destroy(); ws.terminate(); } catch (e) {} });
      ws.on('open', () => { clearTimeout(t); ws.close(); resolve('open'); });
      ws.on('error', () => {});
    });
    want(code === 401, 'expected the Switchboard to refuse a bad sign-in with 401, got ' + code);
    return 'The Switchboard (the phones\' WebSocket) answers and refuses a connection that isn\'t signed in';
  });
  await check('The sign-in page in Chrome', async () => {
    const page = await browser.newPage();
    const problems = watch(page);
    await page.goto(SITE + '/', { waitUntil: 'networkidle' });
    await page.waitForSelector('#toPortal', { timeout: 20000 });
    await page.waitForTimeout(1000);
    const href = await page.getAttribute('#toPortal', 'href');
    await page.close();
    want(!problems.length, problems.slice(0, 5).join(' · '));
    want(/^https:\/\//.test(href || ''), 'the Portal button has no address');
    return 'The sign-in page opens in Chrome with no errors, and its button goes to the LSH Training Portal';
  });
  await check('LSH CaseWorX and the LSH Training Portal', async () => {
    const cfgCms = 'https://lshcasemanagementtraining-trainingcrm.pages.dev/';
    const sites = { 'LSH CaseWorX (front desk)': cfgCms + '?program=reception&from=ringchannel', 'LSH CaseWorX (Intake)': cfgCms + '?program=intake&from=ringchannel', 'LSH Training Portal': status.portal || 'https://cm-training-activity.pages.dev/programs.html' };
    const down = [];
    for (const [n, u] of Object.entries(sites)) { const r = await fetch(u).catch(() => null); if (!r || r.status !== 200) down.push(`${n} (${r ? 'HTTP ' + r.status : 'no answer'})`); }
    want(!down.length, 'not answering: ' + down.join(', '));
    return 'The sites LSH CommX opens answer: LSH CaseWorX (front desk and Intake) and the LSH Training Portal';
  });
}

async function crawlTrainer(browser) {
  const pass = process.env.TRAINER_PASSPHRASE;
  if (!pass) { console.log('⏭ No TRAINER_PASSPHRASE secret on the repository: the signed-in crawl is skipped (see .github/workflows/crawlers.yml).'); return; }
  const NAME = '🤖 Site check';
  let token = '', me = null;
  await check('Trainer sign-in', async () => {
    const r = await post('/api/auth/admin', { passphrase: pass, name: NAME });
    want(r.status === 200 && r.data && r.data.token, 'HTTP ' + r.status + (r.data && r.data.error ? ': ' + r.data.error : ''));
    token = r.data.token; me = r.data;
    return 'A trainer signs in (the fallback passphrase)';
  });
  if (!token) return;
  let cfg = null;
  await check('What the Console loads', async () => {
    const r = await post('/api/config', {}, token);
    want(r.status === 200 && r.data, 'HTTP ' + r.status);
    cfg = r.data;
    const n = (o) => Object.keys(o || {}).length;
    want(n(cfg.cases) > 0 && n(cfg.tracks) > 0 && n(cfg.forms) > 0, 'cases, tracks or note forms are missing');
    want(cfg.firm && cfg.lines && cfg.cms, 'the firm, its lines or the LSH CaseWorX address are missing');
    return `The Console's set-up loads: ${n(cfg.cases)} case files, ${n(cfg.tracks)} lines (${Object.keys(cfg.tracks).join(', ')}), ${n(cfg.forms)} note forms, AI ${cfg.features && cfg.features.ai ? 'on' : 'OFF'}`;
  });
  await check('Call connections', async () => {
    const r = await post('/api/ice', {}, token);
    want(r.status === 200 && r.data && (r.data.iceServers || []).length, 'no ICE servers: HTTP ' + r.status);
    return `Calls get their connection servers (${r.data.iceServers.length}; ${r.data.turn ? 'with TURN' : 'direct, with the switchboard fallback'})`;
  });
  await check('The trainer screens\' data', async () => {
    const got = {};
    for (const p of ['/api/me', '/api/calls', '/api/graded', '/api/stats', '/api/trainees', '/api/utilization']) got[p] = (await post(p, {}, token)).status;
    want(Object.values(got).every((s) => s === 200), JSON.stringify(got));
    return 'Every trainer screen\'s data answers: call logs, graded calls, stats, trainees, monitoring';
  });
  await check('LSH CaseWorX sign-in link', async () => {
    const r = await post('/api/cms-link', {}, token);
    want(r.status === 200 && r.data && /^https:\/\//.test(r.data.url || ''), 'HTTP ' + r.status);
    const page = await fetch(r.data.url).catch(() => null);
    want(page && page.status === 200, 'LSH CaseWorX doesn\'t open from the link');
    return `LSH CaseWorX opens from the Console's link (${r.data.authed ? 'signed in with a Portal ticket' : 'NOT signed in: no Portal secret on the Worker'})`;
  });

  // The Console in Chrome, signed in as the site check (it shows as a trainer online while it looks, about a minute).
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['microphone'] });
  await ctx.addInitScript(([t, m]) => { try { localStorage.setItem('mcv_token', t); localStorage.setItem('mcv_me', m); } catch (e) {} }, [token, JSON.stringify({ role: 'a', id: me.id, name: me.name, batch: '' })]);
  const page = await ctx.newPage();
  const problems = watch(page);
  await check('The Console', async () => {
    await page.goto(SITE + '/#/console', { waitUntil: 'networkidle' });
    await page.waitForSelector('#roster', { timeout: 20000 });
    await page.waitForSelector('#dialer .lcd', { timeout: 20000 });
    await page.waitForFunction(() => App.connected, null, { timeout: 20000 });
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const r = document.querySelector('#roster').getBoundingClientRect(), d = document.querySelector('#dialer').getBoundingClientRect();
      return { gap: Math.round(Math.abs(r.bottom - d.bottom)), online: (App.presence.trainees || []).length, pop: !!document.querySelector('#onPop'), keys: document.querySelectorAll('#dialer [data-dk]').length };
    });
    want(m.keys >= 12, 'the dialer\'s keypad is missing');
    want(m.gap <= 2, `the switchboard and the dialer don't line up (${m.gap}px apart)`);
    if (m.online > 4) {
      want(m.pop, `${m.online} trainees online should be in the 👥 dropdown`);
      await page.click('#onPop summary');
      await page.waitForTimeout(300);
      const fit = await page.evaluate(() => { const l = document.querySelector('#onPop .off-list').getBoundingClientRect(); return { on: l.top >= 0 && l.bottom <= innerHeight, gap: Math.round(Math.abs(document.querySelector('#roster').getBoundingClientRect().bottom - document.querySelector('#dialer').getBoundingClientRect().bottom)) }; });
      await page.keyboard.press('Escape');
      want(fit.on && fit.gap <= 2, 'the 👥 dropdown should open on the screen without moving the board: ' + JSON.stringify(fit));
    }
    return `The Console opens connected: the switchboard level with the dialer, ${m.online} trainee${m.online === 1 ? '' : 's'} online${m.online > 4 ? ' (in the 👥 dropdown, which opens on the screen)' : ''}`;
  });
  const tabs = ['calls', 'monitoring', 'graded', 'scenarios', 'clientmessaging', 'messaging', 'aicalls', 'setup'];
  await check('🛡 Admin', async () => {
    const empty = [];
    for (const k of tabs) {
      await page.goto(SITE + '/#/admin/' + k);
      await page.waitForFunction(() => { const h = document.querySelector('#appHost'); return h && !/^\s*Loading…\s*$/.test(h.textContent); }, null, { timeout: 20000 }).catch(() => empty.push(k));
    }
    want(!empty.length, 'still loading after 20 s: ' + empty.join(', '));
    return `Every 🛡 Admin tab opens (${tabs.join(', ')})`;
  });
  await check('📺 Class view', async () => {
    await page.goto(SITE + '/#/console');
    await page.waitForSelector('#roster [data-act="classview"]', { timeout: 20000 });
    await page.waitForFunction(() => App.connected, null, { timeout: 20000 });
    await page.waitForTimeout(800);   // the switchboard redraws once its first presence comes in
    // Its 📺 key opens the Class view as a window of its own (it draws from the Console that opened it).
    const [cv] = await Promise.all([page.waitForEvent('popup', { timeout: 15000 }), page.evaluate(() => document.querySelector('#roster [data-act="classview"]').click())]);
    const cvProblems = watch(cv);
    await cv.waitForSelector('#cvBody', { timeout: 20000 });
    await cv.waitForTimeout(1000);
    await cv.close();
    want(!cvProblems.length, cvProblems.slice(0, 3).join(' · '));
    return 'The 📺 Class view opens from the Console';
  });
  await check('No errors on any of those pages', async () => { want(!problems.length, problems.slice(0, 5).join(' · ')); return 'No page errors, console errors or failed requests on the Console and the Admin tabs'; });
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  console.log(`🕷 ${CRAWL === 'trainer' ? 'Signed-in trainer' : 'Public'} crawl of ${SITE}\n`);
  try {
    if (CRAWL === 'trainer') await crawlTrainer(browser); else await crawlPublic(browser);
  } catch (e) { bad('The crawl stopped: ' + ((e && e.message) || e)); }
  finally { await browser.close(); }
  console.log(failed ? `\n❌ ${failed} of ${step} checks failed` : `\nALL PASSED (${step} checks)`);
  // Done: exit now, whatever is still open (a keep-alive socket, a closing browser), so a finished crawl never runs on to its time limit.
  process.exit(failed ? 1 : 0);
})();
