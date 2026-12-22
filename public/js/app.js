/* =========================================================
   LSH CommX: the app shell
   Sign-in, routes, the Switchboard connection, and the parts both
   the trainee's phone and the trainer's console use: the phone's
   screen, the note form, case lookup, the firm directory, dialogs.
   Pages: trainee.js (📞 Phone, 🎧 Practice), console.js (🎛 Console),
   review.js (🗂 Calls, a call's review, 📚 Scenarios, 👥 Trainees, ⚙️ Setup).
   ========================================================= */
(function () {
  'use strict';
  const { esc } = U;

  const App = window.App = {
    volume: VoIP.volume(),   // 🔉 the call volume slider, kept on this computer (VoIP.setVolume)
    cfg: null, me: null, board: null, views: {}, route: { name: '', arg: '', sub: '' }, leave: null,
    callLink: { track: '', line: '', program: '', graded: false },   // what a Call Sim link from the Portal asked for
    msgLink: { thread: '', program: '', graded: false, used: false },   // … and what a messaging link asked for (💬 Automated Messaging)
    p: null,          // the trainee's call (live or practice)
    t: null,          // the trainer's live call
    presence: { trainees: [], trainers: [] }, trainersOnline: 0,
    status: 'available', hand: false, tickers: []
  };
  App.trainer = () => !!(App.me && App.me.role === 'a');

  App.register = (name, view) => { App.views[name] = view; };
  /* A page renders into #appHost when a screen's tabs are hosting it (🗂 Call Logs & Scenario Picker,
     🛡 Admin), and into #app when it has the page to itself. */
  App.host = () => document.getElementById('appHost') || document.getElementById('app');
  // True on a page whether it has the screen to itself or a screen's tab is hosting it.
  App.at = (name) => App.route.name === name || App.route.sub === name;
  // The live call this tab is on, kept per tab: after a reload the tab picks its own call back up,
  // while a second tab only offers to move the call to itself.
  App.ownCall = (id) => { try { if (id === undefined) return sessionStorage.getItem('mcv_call'); if (id) sessionStorage.setItem('mcv_call', id); else sessionStorage.removeItem('mcv_call'); } catch (e) { return null; } };

  // 🏠 LSH CommX opens from the LSH Training Portal: ?ticket=… signs a trainee in on their phone and an administrator in
  // on the console (the Worker checks it, src/portal.js). ?admin=1 (an older Portal) opens the trainers' fallback sign-in.
  // Both leave the address at once.
  //
  // 📞 The Call Sim is LSH CommX's: the Portal's LSH Elev8 page, the courses and the programs all open it here
  // (/api/launch?tool=ringchannel&to=calls → ?track=&line=&program=&graded=1#/practice). Those are kept in App.callLink and
  // leave the address too: 🎧 Practice opens on that line, with the program the call counts in, and a graded call rings at
  // once with a caller the trainee doesn't see first (trainee.js).
  function fromPortal() {
    let ticket = '', admin = false;
    const link = { track: '', line: '', program: '', graded: false };
    const msg = { kind: '', thread: '', program: '', role: '', graded: false, used: false };
    try {
      const u = new URL(location.href);
      ticket = u.searchParams.get('ticket') || ''; admin = u.searchParams.get('admin') === '1';
      link.track = (u.searchParams.get('track') || u.searchParams.get('flow') || '').trim().toLowerCase().slice(0, 20);
      link.line = (u.searchParams.get('line') || '').trim().slice(0, 80);
      link.program = (u.searchParams.get('program') || '').trim().toUpperCase().slice(0, 4);
      link.graded = u.searchParams.get('graded') === '1' || u.searchParams.get('mode') === 'graded' || u.searchParams.get('random') === '1';
      /* The two texting simulators, as the Portal's links read: 💬 Automated Messaging (?messaging=1)
         and 💬 Client Messaging (?messages=1), each with &thread=, &program= and &mode=graded. A Client
         Messaging link's program is its tab (reception, intake, cm, md, pd, ea), not a course code. */
      if (u.searchParams.get('messages') === '1') {
        msg.kind = 'client';
        msg.role = (u.searchParams.get('program') || '').trim().toLowerCase().slice(0, 12);
        msg.program = '';
      } else if (u.searchParams.get('messaging') === '1' || u.searchParams.has('thread')) {
        msg.kind = 'auto';
        msg.program = link.program;
      }
      if (msg.kind) {
        msg.thread = (u.searchParams.get('thread') || '').trim().toLowerCase().slice(0, 40);
        msg.graded = link.graded;
        /* A messaging link always opens its texting Sim, with or without a thread: without one it opens the Sim's
           picker, not the role's home (the ☎ Console for a trainer, which is what a bare ?messaging=1 used to land on). */
        if (!location.hash || location.hash === '#/' || location.hash === '#') u.hash = msg.kind === 'client' ? '#/logs/clientmessaging' : '#/logs/messaging';
      }
      const taken = ['ticket', 'admin', 'track', 'flow', 'line', 'program', 'graded', 'mode', 'random', 'messaging', 'messages', 'thread'].filter((k) => u.searchParams.has(k));
      if (taken.length) { taken.forEach((k) => u.searchParams.delete(k)); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
    } catch (e) { /* an odd address: nothing to take */ }
    App.callLink = link;
    App.msgLink = msg;
    return { ticket, admin };
  }

  /* ⬇ Install: LSH CommX as its own app (Chrome and Edge): its own window, icon, and Start menu / Dock / taskbar
     entry, no browser bars. The browser offers it once the page qualifies (manifest.webmanifest, sw.js). */
  App.installed = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  App.installPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); App.installPrompt = e; App.header(); const g = document.getElementById('gateInstall'); if (g) g.classList.remove('hidden'); });
  window.addEventListener('appinstalled', () => { App.installPrompt = null; App.header(); U.toast('Installed: open LSH CommX from your Start menu, Dock or taskbar.', 'ok'); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  App.install = async function () {
    const e = App.installPrompt;
    if (!e) return U.toast('In Chrome or Edge, open the browser menu (⋮) → "Install LSH CommX" (or "Apps → Install this site as an app").');
    e.prompt();
    try { await e.userChoice; } catch (err) { /* closed */ }
    App.installPrompt = null; App.header();
  };

  App.boot = async function () {
    window.addEventListener('hashchange', () => App.go());
    const portal = fromPortal();
    if (portal.ticket) {
      try {
        const res = await API.post('/api/auth/portal', { ticket: portal.ticket });
        API.signIn(res);   // the page opens on that role's home (App.go): the console for a trainer, the phone for a trainee
      } catch (e) {
        return App.showLogin({ notice: e.message, error: true });
      }
    } else if (portal.admin && !(API.me && API.me.role === 'a')) return App.showLogin({ trainer: true });
    if (!API.token) return App.showLogin();
    try { App.cfg = await API.post('/api/config'); }
    catch (e) {
      if (e.status === 401) return App.showLogin();
      document.getElementById('app').innerHTML = `<div class="card err-box">Couldn't load the phone system: ${esc(e.message)} <button class="btn btn-sm" onclick="location.reload()">Try again</button></div>`;
      return;
    }
    App.me = App.cfg.me;
    App.scen = Object.fromEntries(App.cfg.scenarios.map((s) => [s.id, s]));
    // The Class view window only mirrors the console that opened it: it has no phone line of its own.
    App.isClassView = /^#\/class\b/.test(location.hash) && App.trainer();
    if (App.isClassView) document.body.classList.add('classview'); else App.connect();
    setInterval(App.tick, 500);
    App.go();
  };

  /* 🧭 The top bar. Three buttons for a trainer, two for a trainee, and one screen behind each:
       ☎ Console                        the dialer, and nothing else on the main screen
       🗂 Call Logs & Scenario Picker   (trainees) the next screen: the call log, and the calls to practice
       🛡 Admin (trainers)              Call Logs · Trainee Monitoring · Graded Calls · 🎭 Scenario Picker · 💬 Client Messaging ·
                                        🤖 Automated Messaging · 🤖 AI calls · 🎧 Try practice · ⚙️ Setup — a trainer's
                                        Call Logs & Scenario Picker tabs live here, so the bar has no second button for them
       🏠 Main Portal (trainers)        back to the LSH Training Portal
     Every other page is a tab of one of those screens, so the bar never grows: `App.screenOf` says
     which button a page lights up, and `App.ALIAS` sends an old address to the screen that holds it. */
  // Its full name, with the short one the bar falls back to where it would otherwise wrap (CSS).
  const LOGS_LABEL = '🗂 Call Logs<span class="long"> &amp; Scenario Picker</span>';
  App.navItems = function () {
    return App.trainer()
      ? [['console', '🎛 Console'], ['admin', '🛡 Admin']]
      : [['phone', '☎ Console'], ['logs', LOGS_LABEL]];
  };
  // A trainer's every page besides the Console is under 🛡 Admin; a trainee's is on the Call Logs screen.
  App.screenOf = function (name) {
    if (name === 'console' || name === 'phone') return App.trainer() ? 'console' : 'phone';
    return App.trainer() ? 'admin' : 'logs';
  };
  // One home per page: an old address (or a link from inside a page) opens the screen that now holds it.
  App.ALIAS = { calls: 'logs/calls', scenarios: 'logs/scenarios', messaging: 'logs/messaging', clientmessaging: 'logs/clientmessaging', graded: 'admin/graded', trainees: 'admin/monitoring', monitoring: 'admin/monitoring', aicalls: 'admin/aicalls', setup: 'admin/setup' };

  /* 🎛 The mock call mode (trainers, on the top bar): what shows beside the dialer while they play the caller.
       ☎ Reception · Intake   the trainee's LSH CaseWorX screen, live, as soon as they open it (console.js watchCms)
       📅 Calendaring         the trainee's Google Calendar Sim on the Portal (console.js watchCal), the trainee on the call
     Kept on this browser (rc_mock_mode). */
  App.mockMode = () => { try { return localStorage.getItem('rc_mock_mode') === 'calendar' ? 'calendar' : 'cms'; } catch (e) { return 'cms'; } };
  App.setMockMode = function (v) {
    try { localStorage.setItem('rc_mock_mode', v === 'calendar' ? 'calendar' : 'cms'); } catch (e) {}
    U.toast(v === 'calendar' ? '📅 Calendaring: the trainee\'s Google Calendar Sim shows beside your dialer on a call.' : '☎ Reception · Intake: the trainee\'s LSH CaseWorX shows beside your dialer when they open it.');
    if (window.Console && typeof Console.modeChanged === 'function') Console.modeChanged();
  };
  /* 🛡 Admin ▾ on the top bar: its pages (Call Logs, Trainee Monitoring, Graded Calls, …) drop down from the bar, so
     no page carries a strip of tabs and the Console is the console alone. The menu floats over the page (fixed, under
     the button), as the bar's nav scrolls sideways and would clip it. */
  function adminMenu(on) {
    const tabs = App.adminTabs().filter((t) => t.label);
    const cur = on ? App.adminTabs().find((t) => t.k === (App.route.arg || 'calls')) : null;
    const lit = cur ? (cur.under || cur.k) : '';
    const curTab = tabs.find((t) => t.k === lit);
    return `<button type="button" class="nav-menu-btn ${on ? 'on' : ''}" onclick="App.toggleAdminMenu(event)" aria-haspopup="true" aria-expanded="false">🛡 Admin${curTab ? ` <span class="nav-cur">· ${curTab.label}</span>` : ''} ▾</button>`
      + `<div class="nav-pop hidden" id="adminPop" role="menu">${tabs.map((t) => `<a role="menuitem" href="#/admin/${t.k}" class="${t.k === lit ? 'on' : ''}">${t.label}</a>`).join('')}</div>`;
  }
  App.toggleAdminMenu = function (ev) {
    if (ev) ev.stopPropagation();
    const pop = document.getElementById('adminPop'), btn = document.querySelector('.nav-menu-btn'); if (!pop || !btn) return;
    const open = pop.classList.toggle('hidden') === false;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { const r = btn.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pop.offsetWidth - 8)) + 'px'; pop.style.top = (r.bottom + 8) + 'px'; }
  };
  const closeAdminMenu = () => { const pop = document.getElementById('adminPop'); if (pop && !pop.classList.contains('hidden')) { pop.classList.add('hidden'); const b = document.querySelector('.nav-menu-btn'); if (b) b.setAttribute('aria-expanded', 'false'); } };
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav-menu-btn')) closeAdminMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAdminMenu(); });
  window.addEventListener('resize', closeAdminMenu);
  App.header = function () {
    const nav = document.getElementById('nav'), who = document.getElementById('who');
    if (!App.me) { nav.innerHTML = ''; who.innerHTML = ''; return; }
    const here = App.screenOf(App.route.name);
    const portal = App.trainer() && App.cfg && App.cfg.portal
      ? `<a href="${esc(App.cfg.portal)}" title="The LSH Training Portal: its 🎓 LSH Academy Index">🏠 Main Portal</a>` : '';
    const mode = App.trainer() ? `<label class="hdr-mode" title="What shows beside your dialer while you play the caller">Mode <select onchange="App.setMockMode(this.value)" aria-label="Mock call mode">
        <option value="cms"${App.mockMode() === 'cms' ? ' selected' : ''}>☎ Reception · Intake (🗂 LSH CaseWorX)</option><option value="calendar"${App.mockMode() === 'calendar' ? ' selected' : ''}>📅 Calendaring (Calendar Sim)</option></select></label>` : '';
    nav.innerHTML = App.navItems().map(([k, l]) => k === 'admin' && App.adminTabs ? adminMenu(here === k) : `<a href="#/${k}" class="${here === k ? 'on' : ''}">${l}${k === 'logs' && App.unread ? '<span class="dot"></span>' : ''}</a>`).join('') + mode + portal;
    const install = App.installPrompt && !App.installed() ? '<button type="button" class="hdr-install" onclick="App.install()" title="Install LSH CommX as an app: its own window and icon">⬇ Install</button>' : '';
    who.innerHTML = `${install}<span class="who-wrap"><button type="button" class="chip who-btn" onclick="App.toggleOnline(event)" aria-haspopup="true" aria-expanded="false" title="Who is online now"><span class="who-me">${App.trainer() ? '🎓 Trainer' : '🎧 Trainee'} · ${esc(App.me.name)}${App.me.batch ? ' · ' + esc(App.me.batch) : ''}</span><span class="who-n" id="whoN">${App.onlineCount()}</span> ▾</button><div class="who-pop hidden" id="whoPop" role="dialog" aria-label="Who is online"></div></span><button type="button" title="Signed in as ${esc(App.me.name)}" onclick="App.logout()">Log out</button>`;
  };

  // 🟢 Who is online: the header's chip opens a list of everyone on LSH CommX now, trainers and trainees apart. It comes from the
  // switchboard's presence: a trainer sees every trainee who is on; a trainee sees the trainers and their own batch.
  App.onlineLists = function () {
    const trainers = (App.desks || []).map((d) => ({ name: d.name, sub: d.ext ? 'ext ' + d.ext : '', call: !!d.call }));
    const raw = App.trainer() ? ((App.presence && App.presence.trainees) || []) : (App.peers || []);
    const trainees = raw.map((x) => ({ name: x.name || x.id, sub: [x.batch, x.ext ? 'ext ' + x.ext : ''].filter(Boolean).join(' · '), call: !!x.call, me: !!x.me }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    trainers.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return { trainers, trainees };
  };
  App.onlineCount = function () { const l = App.onlineLists(); return '🟢 ' + (l.trainers.length + l.trainees.length) + ' online'; };
  App.drawOnline = function () {
    const n = document.getElementById('whoN'); if (n) n.textContent = App.onlineCount();
    const pop = document.getElementById('whoPop'); if (!pop || pop.classList.contains('hidden')) return;
    const l = App.onlineLists();
    const row = (x) => `<li><span class="dot-on${x.call ? ' busy' : ''}" title="${x.call ? 'On a call' : 'Online'}"></span><b>${esc(x.name)}${x.me ? ' (you)' : ''}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}${x.call ? '<em>📞 on a call</em>' : ''}</li>`;
    const sec = (title, list, none) => `<h4>${title} <span>${list.length}</span></h4>${list.length ? `<ul>${list.map(row).join('')}</ul>` : `<p class="none">${none}</p>`}`;
    pop.innerHTML = sec('🎓 Trainers', l.trainers, 'No trainer is online.') + sec('🎧 Trainees', l.trainees, App.trainer() ? 'No trainee is online.' : 'No one from your batch is online.');
  };
  App.toggleOnline = function (ev) {
    if (ev) ev.stopPropagation();
    const pop = document.getElementById('whoPop'), btn = document.querySelector('.who-btn'); if (!pop) return;
    const open = pop.classList.toggle('hidden') === false;
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) App.drawOnline();
  };
  document.addEventListener('click', (e) => { const pop = document.getElementById('whoPop');
    if (pop && !pop.classList.contains('hidden') && !e.target.closest('.who-wrap')) { pop.classList.add('hidden'); const b = document.querySelector('.who-btn'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const pop = document.getElementById('whoPop'); if (pop && !pop.classList.contains('hidden')) App.toggleOnline(); } });

  App.go = function () {
    if (!App.me) return App.showLogin();
    const def = App.trainer() ? 'console' : 'phone';
    const h = location.hash.replace(/^#\/?/, '');
    let [name, arg] = h.split('/');
    if (App.isClassView) name = 'class';
    // An old address opens the screen that now holds the page (#/graded → #/admin/graded).
    if (!App.isClassView && !arg && App.ALIAS[name]) { history.replaceState(null, '', '#/' + App.ALIAS[name]); [name, arg] = App.ALIAS[name].split('/'); }
    // A trainer's Call Logs & Scenario Picker tabs are 🛡 Admin's (#/logs/scenarios → #/admin/scenarios).
    if (!App.isClassView && name === 'logs' && App.trainer()) { name = 'admin'; history.replaceState(null, '', '#/admin/' + (arg || 'calls')); }
    if (!App.views[name] || (App.views[name].trainer && !App.trainer()) || (App.views[name].trainee && App.trainer())) { name = def; arg = ''; if (location.hash !== '#/' + def) { history.replaceState(null, '', '#/' + def); } }
    if (App.leave) { try { App.leave(); } catch (e) {} App.leave = null; }
    App.route = { name, arg: arg ? decodeURIComponent(arg) : '', sub: '' };
    App.header();
    App.onCallBar();
    const main = document.getElementById('app');
    main.onclick = main.onchange = main.oninput = null;
    // Leaving a screen with tabs (🛡 Admin, 🗂 Call Logs): its tab's box goes too. Left in place, the next page drew inside it,
    // and a tab still loading (⚙️ Setup's figures) then wrote over that page (the Console lost its switchboard).
    const host = document.getElementById('appHost');
    if (host && !['admin', 'logs'].includes(name)) main.innerHTML = '';
    window.scrollTo(0, 0);
    App.views[name].render(App.route.arg);
  };
  App.nav = (hash) => { if (location.hash === hash) App.go(); else location.hash = hash; };

  App.logout = function () {
    if ((App.p && ['ringing', 'connecting', 'live'].includes(App.p.status)) || (App.t && ['ringing', 'connecting', 'live'].includes(App.t.status))) {
      if (!confirm('You are on a call. Log out and end it?')) return;
    }
    try { if (App.board) App.board.close(); } catch (e) {}
    API.signOut(); location.hash = '#/'; location.reload();
  };

  /* ---------- sign-in ---------- */
  // Not signed in: LSH CommX has no sign-in form. It opens from the LSH Training Portal (signed in there), so this
  // shows the way to the Portal, with the trainers' passphrase folded away for when the Portal is down.
  App.showLogin = async function (opts) {
    opts = opts || {};
    App.me = null; App.header();
    const app = document.getElementById('app');
    let st = {};
    try { st = await API.post('/api/auth/status'); } catch (e) { st = {}; }
    const portal = st.portal || 'https://cm-training-activity.pages.dev/programs.html';
    app.innerHTML = `<div class="login gate">
      <div class="login-hero"><div class="big">☎</div><h1>LSH CommX</h1>
        <p>The training phone for Reception, Calendar and Intake mock calls: your trainer rings, you answer, handle the call and take the note, and the call is recorded and graded.</p></div>
      ${opts.notice ? `<div class="${opts.error ? 'err-box' : 'note-box'}" id="loginNotice" style="margin-bottom:16px">${esc(opts.notice)}</div>` : ''}
      ${st.configured === false ? '<div class="warn-box" style="margin-bottom:16px">LSH CommX isn\'t set up yet: add the <b>ADMIN_PASSPHRASE</b> secret in Cloudflare (see the README).</div>' : ''}
      <div class="card gate-card">
        <h2>🏠 Open LSH CommX from the LSH Training Portal</h2>
        <p>There's no separate sign-in. Sign in on the Portal, then open <b>☎ LSH CommX</b> from 🎓 LSH Academy Index (trainers: also from Master Control). You arrive signed in: trainees on their phone, trainers on the console.</p>
        <a class="btn btn-orange btn-lg" id="toPortal" href="${esc(portal)}">Go to the LSH Training Portal →</a>
        <p class="small ${App.installPrompt && !App.installed() ? '' : 'hidden'}" id="gateInstall" style="margin:14px auto 0"><button type="button" class="btn btn-sm" onclick="App.install()">⬇ Install LSH CommX as an app</button> its own window and icon, like a desktop phone app.</p>
        <details class="gate-fallback" ${opts.trainer ? 'open' : ''}><summary>Trainer: is the Portal down?</summary>
          <form id="fTrainer" style="margin-top:10px">
            <div class="field"><label class="f" for="an">Your name (trainees see it)</label><input class="input" id="an" autocomplete="name" placeholder="e.g. Coach Ana" required></div>
            <div class="field"><label class="f" for="ap">Trainer passphrase</label><input class="input" id="ap" type="password" autocomplete="current-password" required></div>
            <button class="btn btn-primary" style="width:100%">Open the console</button>
            <div class="err-box hidden" id="aErr" style="margin-top:10px"></div>
          </form>
        </details>
      </div>
      <p class="muted small" style="text-align:center;margin-top:18px">Use Chrome or Edge on a computer with a headset. The caller, the firm and every case are fictional.</p>
    </div>`;
    const fail = (id, e) => { const el = document.getElementById(id); el.textContent = e.message; el.classList.remove('hidden'); };
    if (opts.trainer) { const f = U.$('#an'); if (f) f.focus(); }
    document.getElementById('fTrainer').onsubmit = async (ev) => {
      ev.preventDefault();
      try {
        const res = await API.post('/api/auth/admin', { name: U.$('#an').value, passphrase: U.$('#ap').value });
        API.signIn(res); location.hash = '#/console'; location.reload();
      } catch (e) { fail('aErr', e); }
    };
  };

  /* ---------- the Switchboard connection ---------- */
  App.connect = function () {
    const b = App.board = new VoIP.Board();
    const net = document.getElementById('netbar');
    b.on('up', (m) => { net.classList.add('hidden'); App.connected = true; App.myExt = (m.me && m.me.ext) || ''; App.cms.resend = App.cms.sent === true; App.cms.sent = null; (App.trainer() ? Console : Trainee).onUp(m); App.cmsReport(); });
    b.on('down', () => { App.connected = false; setTimeout(() => { if (!App.connected) net.classList.remove('hidden'); }, 2500); });
    b.on('presence', (m) => {
      App.desks = m.desks || [];   // the trainers who are on, each with their own extension
      if (App.trainer()) { App.presence = { trainees: m.trainees || [], trainers: m.trainers || [] }; Console.onPresence(); }
      else { App.trainersOnline = m.trainers || 0; App.peers = m.peers || []; Trainee.onPresence(); }
      App.drawOnline();
    });
    b.on('error', (m) => U.toast(m.msg, 'error'));
    b.on('cms-at', (m) => { if (App.cms.sent && m.at) App.cms.since = m.at; });   // 🗂 when the switchboard says LSH CaseWorX was opened
    b.on('trouble', () => { API.post('/api/me').catch(() => {}); });
    b.on('*', (m) => { if (!['hello', 'presence', 'error', 'cms-at', 'au'].includes(m.t)) (App.trainer() ? Console : Trainee).onBoard(m); });
    b.on('graded', (m) => { if (App.gradedHook) App.gradedHook(m); });
    b.connect();
  };

  /* 🗂 Whether this trainee has LSH CaseWorX open: beside the call (#cmsSplit's frame) or in a tab opened from here
     (watched until it's closed). The switchboard tells the trainers, and their console opens LSH CaseWorX'
     👁 Watch live on this trainee. A CMS tab opened some other way (the Portal) can't be seen from here. */
  App.cms = { tabs: new Set(), sent: null, since: 0, resend: false };
  App.cmsOpen = function () {
    App.cms.tabs.forEach((w) => { try { if (!w || w.closed) App.cms.tabs.delete(w); } catch (e) { App.cms.tabs.delete(w); } });
    return !!(window.Trainee && Trainee.cmsShown && Trainee.cmsShown()) || App.cms.tabs.size > 0;
  };
  App.cmsReport = function () {
    if (!App.me || App.trainer() || !App.board || !App.connected) return;
    const on = App.cmsOpen();
    if (on === App.cms.sent) return;
    // since: when it was first opened, kept across a reconnect; resend: the same opening, told again after a reconnect.
    if (on && !App.cms.since) App.cms.since = Date.now();
    if (!on) App.cms.since = 0;
    App.board.send({ t: 'cms-open', on, since: App.cms.since, resend: on && App.cms.resend });
    App.cms.sent = on; App.cms.resend = false;
  };
  setInterval(() => { try { App.cmsReport(); } catch (e) {} }, 2000);

  App.tick = function () {
    const n = Date.now();
    U.$$('[data-since]').forEach((el) => { const s = Number(el.dataset.since); if (s) el.textContent = U.dur(n - s); });
    U.$$('[data-rings]').forEach((el) => { const s = Number(el.dataset.rings); if (s) el.textContent = 'Ring ' + U.rings(n - s); });
    U.$$('[data-clock]').forEach((el) => { el.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); });
    App.tickers.forEach((f) => { try { f(n); } catch (e) {} });
  };

  // A banner while you're on a call on another page.
  App.onCallBar = function () {
    const bar = document.getElementById('oncall');
    const c = App.trainer() ? App.t : App.p;
    const active = c && ['ringing', 'calling', 'connecting', 'live'].includes(c.status);
    const home = App.trainer() ? 'console' : 'phone';
    if (!active || App.at(home) || (App.trainer() && App.at('practice'))) { bar.classList.add('hidden'); return; }
    const who = App.trainer() ? (c.trainee && c.trainee.name) : (c.callerId && c.callerId.name);
    bar.innerHTML = `<span>📞 ${c.status === 'ringing' ? 'Ringing' : 'On a call'}${who ? ' · ' + esc(who) : ''}</span><span data-since="${c.answeredAt || c.ringAt || ''}">${U.since(c.answeredAt || c.ringAt)}</span><a href="#/${home}">Go back to the call →</a>`;
    bar.classList.remove('hidden');
  };

  /* ---------- panels the person can minimize ----------
     The console's two sidebars and the trainee's switchboard fold away to a thin rail, and stay
     that way on this computer. */
  App.folded = function (key, set) {
    try {
      if (set === undefined) return localStorage.getItem('mcv_fold_' + key) === '1';
      localStorage.setItem('mcv_fold_' + key, set ? '1' : '0');
    } catch (e) {}
    return !!set;
  };
  App.foldKey = (key, label, title) => `<button type="button" class="fold-btn" data-fold="${esc(key)}" title="${esc(title ? 'Minimize ' + title : 'Minimize ' + label)}" aria-label="${esc('Minimize ' + (title || label))}" aria-expanded="true"><span class="fb-ic">«</span> Minimize</button>`;
  // The thin rail a folded panel leaves behind: click it to bring the panel back.
  App.railHTML = (key, label, icon) => `<button type="button" class="rail" data-fold="${esc(key)}" title="Maximize ${esc(label)}" aria-label="Maximize ${esc(label)}" aria-expanded="false"><span class="rail-ic">${icon}</span><span class="rail-label">${esc(label)}</span><span class="rail-max">» Maximize</span></button>`;

  /* 🗂 A CMS frame (the trainee's LSH CaseWorX beside the call, the trainer's watch of it), sized for any screen:
     − / + zoom it (LSH CaseWorX is laid out for a wide screen: on a laptop it fits at 80–90%), and the bar under it
     sets its height (double-click: back to the window's). Until someone zooms, it fits itself to the room it
     has. Both kept on this computer. */
  App.cmsFrameHTML = (title) => `<div class="cms-vp"><iframe class="cms-frame" title="${esc(title)}" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <div class="cms-grip" title="Drag to make LSH CaseWorX taller or shorter (double-click: back to the window's height)" role="separator" aria-orientation="horizontal"><span></span></div>`;
  App.zoomHTML = () => '<span class="cms-zoom" title="Zoom LSH CaseWorX: smaller fits more of it on a laptop"><button type="button" data-z="-" aria-label="Zoom out">−</button><b class="z-val">100%</b><button type="button" data-z="+" aria-label="Zoom in">+</button></span>';
  App.grip = function (box, key) {
    const vp = box.querySelector('.cms-vp'), f = box.querySelector('.cms-frame'), g = box.querySelector('.cms-grip'); if (!vp || !f || !g) return;
    const K = 'mcv_cms_h_' + (key || 'trainee'), Z = 'mcv_cms_z_' + (key || 'trainee');
    const get = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } };
    const put = (k, v) => { try { if (v) localStorage.setItem(k, String(v)); else localStorage.removeItem(k); } catch (e) {} };
    const h = get(K); if (h >= 300) vp.style.height = h + 'px';
    // Zoom: the one chosen, else a fit (LSH CaseWorX reads well from about 1100 px across; never under 70 %).
    const fit = () => Math.max(0.7, Math.min(1, Math.floor((vp.clientWidth || 1100) / 1100 * 20) / 20));
    const setZ = (z) => {
      z = Math.max(0.5, Math.min(1.25, Math.round(z * 20) / 20));
      vp.style.setProperty('--z', z);
      const v = box.querySelector('.z-val'); if (v) v.textContent = Math.round(z * 100) + '%';
      return z;
    };
    let z = setZ(get(Z) || fit());
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-z]'); if (!b) return;
      z = setZ(z + (b.dataset.z === '+' ? 0.05 : -0.05)); put(Z, z);
    });
    const v = box.querySelector('.z-val');
    if (v) { v.style.cursor = 'pointer'; v.title = 'Click: fit LSH CaseWorX to this space'; v.onclick = () => { put(Z, 0); z = setZ(fit()); }; }
    if (window.ResizeObserver) new ResizeObserver(() => { if (!get(Z)) z = setZ(fit()); }).observe(vp);
    g.ondblclick = () => { vp.style.height = ''; put(K, 0); };
    g.onpointerdown = (e) => {
      e.preventDefault();
      const y0 = e.clientY, h0 = vp.getBoundingClientRect().height;
      f.style.pointerEvents = 'none';   // the frame would swallow the drag
      g.setPointerCapture(e.pointerId);
      g.onpointermove = (m) => { vp.style.height = Math.max(300, Math.round(h0 + m.clientY - y0)) + 'px'; };
      g.onpointerup = () => { g.onpointermove = g.onpointerup = null; f.style.pointerEvents = ''; put(K, parseInt(vp.style.height, 10) || 0); };
    };
  };

  /* ---------- dialogs ---------- */
  App.modal = function ({ title, body, foot, wide, onClose, deck }) {
    const back = document.createElement('div');
    back.className = 'modal-back' + (deck ? ' deck' : '');   // deck: the switchboard's navy case, for what opens from the phone
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" style="${wide ? 'width:min(900px,100%)' : ''}"><div class="modal-head"><h3>${title}</h3><button class="btn btn-ghost btn-sm" data-x aria-label="Close">✕</button></div><div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
    document.body.appendChild(back);
    const close = () => { back.remove(); document.removeEventListener('keydown', key); onClose && onClose(); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-x]')) close(); });
    return { el: back, close };
  };

  // 🎧 Audio check: the microphone's level, and where the call plays (headset, or the speaker key's speakers), each with a test tone.
  App.micCheck = async function () {
    const Sp = VoIP.Speaker;
    const m = App.modal({ deck: true, title: '🎧 Audio check', body: `<p class="small muted">Say a few words: the bar should move. Then test the headset and the speaker.</p>
      <div class="meter"><i id="mcLevel"></i></div><p class="small" id="mcMsg" style="margin-top:10px">Opening the microphone…</p>
      <div id="mcIn"></div><div id="mcOut"></div>`, onClose: () => { stopMeter && stopMeter(); offMic && offMic(); if (!busy()) VoIP.Mic.close(); } });
    const busy = () => (App.p && ['connecting', 'live'].includes(App.p.status)) || (App.t && ['ringing', 'connecting', 'live'].includes(App.t.status));
    let stopMeter = null, offMic = null;
    // 🎤 The microphone in use, its level, and a choice of microphone (a headset's, rather than the laptop's).
    const showMic = (s) => {
      stopMeter && stopMeter();
      const label = (s.getAudioTracks()[0] || {}).label || 'microphone';
      const bt = VoIP.Mic.isBluetooth();
      m.el.querySelector('#mcMsg').innerHTML = `✅ Microphone: <b>${esc(label)}</b>.` + (bt ? '<span class="warn-box small" style="display:block;margin-top:8px">🎧 This is a Bluetooth headset. While its microphone is on, Bluetooth switches it to call mode, which sounds thinner and quieter. The call plays in that headset. A wired or USB headset sounds clearer.</span>' : '');
      stopMeter = VoIP.meter(s, (lv) => { const el = m.el.querySelector('#mcLevel'); if (el) el.style.width = Math.round(lv * 100) + '%'; });
    };
    const drawIn = async () => {
      const box = m.el.querySelector('#mcIn'); if (!box) return;
      const list = (await VoIP.Mic.inputs()).filter((d) => !['default', 'communications', ''].includes(d.deviceId));
      if (list.length < 2) { box.innerHTML = ''; return; }
      const now = VoIP.Mic.settings().deviceId, sel = VoIP.Mic.chosen;
      box.innerHTML = `<div class="out-row"><label class="f">🎤 Microphone</label><select class="input" data-in="mic"><option value="">Automatic (${esc(VoIP.Mic.label().replace(/^(Default|Communications) - /, '') || 'the computer\'s default')})</option>` +
        list.map((d) => `<option value="${esc(d.deviceId)}" ${d.deviceId === sel ? 'selected' : ''}>${esc(d.label || 'Microphone')}${!sel && d.deviceId === now ? ' ✓' : ''}</option>`).join('') + '</select></div>';
    };
    try {
      showMic(await VoIP.Mic.open());
      drawIn();
      offMic = VoIP.Mic.onChange((next) => { showMic(next); drawIn(); draw(); });
      m.el.querySelector('#mcIn').addEventListener('change', async (e) => {
        if (e.target.dataset.in !== 'mic') return;
        await VoIP.Mic.choose(e.target.value);
      });
    } catch (e) { m.el.querySelector('#mcMsg').innerHTML = `<span class="err-box" style="display:block">${esc(e.message)}</span>`; }
    // The outputs (their names show once the microphone is allowed).
    const box = m.el.querySelector('#mcOut');
    const draw = async () => {
      const r = await Sp.route();
      const opts = (sel, auto) => (auto ? `<option value="">Automatic (${esc(auto)})</option>` : '') + r.list.filter((d) => d.deviceId !== 'communications').map((d) => `<option value="${esc(d.deviceId)}" ${d.deviceId === sel ? 'selected' : ''}>${esc(d.deviceId === 'default' ? 'The computer\'s default output' + (d.label ? ` (${d.label.replace(/^Default - /, '')})` : '') : d.label || 'Audio output')}</option>`).join('');
      box.innerHTML = !Sp.supported() ? '<p class="small warn-box" style="margin-top:12px">This browser plays every sound on the computer\'s default output, so the 🔊 Speaker key can\'t switch it: use Chrome or Edge. <button class="btn btn-sm" data-out="test-default">🔊 Play a test tone</button></p>'
        : `<div class="out-row"><label class="f">🎧 Headset <span class="muted">(speaker off)</span></label><select class="input" data-out="headset">${opts(Sp.headset, r.headsetName)}</select><button class="btn btn-sm" data-out="test-headset">▶ Test</button></div>
           <div class="out-row"><label class="f">🔊 Speaker <span class="muted">(speaker on)</span></label><select class="input" data-out="speaker">${opts(Sp.speaker, r.speakerName)}</select><button class="btn btn-sm" data-out="test-speaker">▶ Test</button></div>
           <p class="small muted">${r.separate ? `The 🔊 Speaker key moves the call from <b>${esc(r.headsetName)}</b> to <b>${esc(r.speakerName)}</b>.` : 'The headset and the speaker are the same output here: plug in a headset, or choose the speaker above.'} Speaker is <b>${Sp.on ? 'on' : 'off'}</b>.</p>`;
    };
    const test = async (id) => {
      try {
        const c = new (window.AudioContext || window.webkitAudioContext)();
        if (id && c.setSinkId) await c.setSinkId(id === 'default' ? '' : id);
        const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 660; g.gain.value = 0.06;
        o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.5);
        setTimeout(() => c.close().catch(() => {}), 900);
      } catch (e) { U.toast('Couldn\'t play on that output: ' + e.message, 'error'); }
    };
    box.addEventListener('change', async (e) => {
      const k = e.target.dataset.out; if (k !== 'headset' && k !== 'speaker') return;
      Sp[k] = e.target.value === 'default' && k === 'headset' ? '' : e.target.value; Sp.store(); await Sp.apply(); draw();
    });
    box.addEventListener('click', async (e) => {
      const k = e.target.closest('[data-out]') && e.target.closest('[data-out]').dataset.out; if (!k || !k.startsWith('test-')) return;
      const r = await Sp.route();
      test(k === 'test-speaker' ? r.speaker : k === 'test-headset' ? r.headset : '');
    });
    draw();
  };

  // 🔊 The speaker key (both phones): the call moves between the headset and the speakers.
  App.toggleSpeaker = async function (redraw) {
    const r = await VoIP.Speaker.toggle();
    if (r.note) U.toast(r.note, r.on ? '' : 'error');
    if (redraw) redraw();
  };

  /* ---------- the phone's screen (trainee side, live and practice) ---------- */
  /* The screen. `dial` (the trainee's keypad) draws the number being keyed in, the way the
     trainer's dialer does: on its own while the phone is idle, under the caller during a call. */
  App.lcdHTML = function (p, idle, dial, cid) {
    const status = p ? p.status : 'idle';
    const lineLabel = p && p.lineLabel ? p.lineLabel : 'LSH Training Law Group';
    const lineNo = p && p.lineNumber ? p.lineNumber : App.cfg.firm.mainLine;
    let main = '';
    const dialLine = dial ? `<div class="lcd-dial">${esc(dial.num)}<span class="caret"></span></div>` : '';
    if (!p || status === 'idle') main = dial
      ? `<div class="lcd-state ${dial.cls || ''}">${esc(dial.state)}</div>${dialLine}<div class="lcd-name sm">${esc(dial.name || '')}</div><div class="lcd-sub">${esc(dial.sub || '')}</div>`
      : `<div class="lcd-state">${idle.state}</div><div class="lcd-name" style="font-size:18px">${idle.title}</div><div class="lcd-sub">${idle.sub || ''}</div>`;
    else if (status === 'ringing') main = `<div class="lcd-state">Incoming call · ${esc(p.lineLabel)}</div><div class="lcd-name">${esc(p.callerId.name)}</div><div class="lcd-num">${esc(p.callerId.number)}</div><div class="lcd-sub" data-rings="${p.ringAt}">${U.ringText(p.ringAt)}</div>`;
    else if (status === 'connecting') main = `<div class="lcd-state">Connecting…</div><div class="lcd-name">${esc(p.callerId.name)}</div><div class="lcd-num">${esc(p.callerId.number)}</div>`;
    else if (status === 'live') main = `<div class="lcd-state">${p.held ? 'Caller on hold' : 'Connected'}</div><div class="lcd-name">${esc(p.callerId.name)}</div><div class="lcd-num">${esc(p.callerId.number)}</div>${dial ? `<div class="lcd-dial sm">${esc(dial.num)}</div><div class="lcd-sub ${dial.cls || ''}">${esc(dial.state)}${dial.name ? ' · ' + esc(dial.name) : ''}</div>` : `<div class="lcd-timer" data-since="${p.answeredAt}">${U.since(p.answeredAt)}</div>`}`;
    else main = `<div class="lcd-state">Call ended</div><div class="lcd-name" style="font-size:18px">${esc(p.callerId ? p.callerId.name : '')}</div><div class="lcd-timer" style="color:#94a3b8">${U.dur((p.endedAt || Date.now()) - (p.answeredAt || p.endedAt || Date.now()))}</div><div class="lcd-sub">${esc(p.endNote || '')}</div>`;
    const badges = [];
    if (p && status === 'live') {
      if (p.rec) badges.push('<span class="lb rec">REC</span>');
      if (p.held) badges.push(`<span class="lb hold">HOLD <span data-since="${p.holdAt}">${U.since(p.holdAt)}</span></span>`);
      if (p.muted) badges.push('<span class="lb mute">MUTED</span>');
      if (p.coaching) badges.push('<span class="lb coach">⏸ COACHING</span>');
      if (p.peerLost) badges.push('<span class="lb warn">CALLER RECONNECTING</span>');
      if (p.quality) badges.push(`<span class="lb" title="${p.quality.rtt != null ? p.quality.rtt + ' ms' : ''}${p.quality.relay ? ' · via relay' : ''}"><span class="bars q${p.quality.bars}"><i></i><i></i><i></i><i></i></span></span>`);
      if (p.mode === 'ai') badges.push(`<span class="lb">${p.voice === 'text' ? 'TYPED' : 'AI CALLER'}</span>`);
    }
    if (p && ['ringing', 'connecting', 'live'].includes(status) && VoIP.Speaker.on) badges.push('<span class="lb spk">🔊 SPEAKER</span>');
    return `<div class="lcd ${status}"><div class="lcd-top"><span>${esc(lineLabel)} ${esc(lineNo)}</span><span data-clock></span></div><div class="lcd-main">${main}</div><div class="lcd-badges">${badges.join('')}</div>${cid ? `<div class="lcd-cid">${cid}</div>` : ''}</div>`;
  };

  // The keys under the screen: Answer / Decline while it rings; Mute, Hold, Transfer and Hang up on a
  // call (🔊 Speaker sits on the keypad's dial row, where the trainer's dialer keeps it).
  App.keysHTML = function (p, idleKeys) {
    const status = p ? p.status : 'idle';
    if (status === 'ringing') return `<div class="dev-keys"><button class="key answer pulse wide" data-act="answer"><span class="ic">📞</span>Answer</button><button class="key hang wide" data-act="decline"><span class="ic">✖</span>Decline</button></div>`;
    if (status === 'connecting' || status === 'live') {
      const dis = status !== 'live' ? 'disabled' : '';
      const xfer = p.transfer && p.transfer.state === 'ringing' && p.mode === 'ai';
      // 👥 Merge (another trainee into the call) on a live call with the trainer; an AI practice call has nobody to bridge it.
      const merge = p.mode === 'live';
      const txOn = p.transfer && ['ringing', 'consult'].includes(p.transfer.state);
      return `<div class="dev-keys ${merge ? 'four' : 'three'}">
        <button class="key mute ${p.muted ? 'on' : ''}" data-act="mute" ${dis}><span class="ic">${p.muted ? '🔇' : '🎙'}</span>${p.muted ? 'Unmute' : 'Mute'}</button>
        <button class="key ${p.held ? 'on' : ''}" data-act="hold" ${dis || (xfer ? 'disabled' : '')}><span class="ic">⏸</span>${p.held ? 'Resume' : 'Hold'}</button>
        ${merge ? `<button class="key conf" data-act="merge" ${dis || (txOn || p.merged || p.peer ? 'disabled' : '')} title="${p.peer ? 'A practice call between trainees has no bridge for a third phone' : p.merged ? 'You were merged into this call' : 'Ring another trainee into the call: once they answer, everyone hears everyone'}"><span class="ic">👥</span>Merge</button>` : ''}
        <button class="key" data-act="transfer" ${dis || (xfer || txOn ? 'disabled' : '')}><span class="ic">↪</span>Transfer</button>
        <button class="key hang wide" data-act="hangup"><span class="ic">☎</span>Hang up</button></div>`;
    }
    return idleKeys || '';
  };

  /* ---------- the workspace: note, case lookup, directory, rules ---------- */
  App.formFor = (track) => App.cfg.forms[(App.cfg.tracks[track] || App.cfg.tracks.reception).note];

  App.noteFormHTML = function (track, note, locked, opts) {
    const form = App.formFor(track);
    note = note || {};
    const f = (x) => {
      const v = note[x.k] || '';
      const dis = locked ? 'disabled' : '';
      let input;
      if (x.type === 'textarea') input = `<textarea class="input" data-k="${x.k}" rows="2" ${dis}>${esc(v)}</textarea>`;
      else if (x.type === 'select') input = `<select class="input" data-k="${x.k}" ${dis}>${x.options.map((o) => `<option ${o === v ? 'selected' : ''} value="${esc(o)}">${esc(o || 'Choose…')}</option>`).join('')}</select>`;
      else input = `<input class="input" data-k="${x.k}" value="${esc(v)}" ${dis}>`;
      return `<div class="field" ${x.short ? 'style="max-width:260px"' : ''}><label class="f">${esc(x.label)}</label>${input}</div>`;
    };
    return `<div class="note-form">${opts && opts.bare ? '' : `<h3 style="margin-bottom:10px">📝 ${esc(form.title)}</h3>`}${form.fields.map(f).join('')}</div>`;
  };
  App.readNote = (root) => { const o = {}; U.$$('[data-k]', root).forEach((el) => { if (el.value.trim()) o[el.dataset.k] = el.value; }); return o; };

  /* 🔎 Case lookup: the front desk's search of the firm's case files. On a live call it's the first
     thing on screen: the trainee searches, previews the file, marks the one the call is about (their
     trainer sees which file they picked, and the grade says whether it was the right one) and can open
     it in LSH CaseWorX signed in as themselves. */
  App.lookupHTML = function (p) {
    const picked = p && p.caseId ? App.cfg.cases[p.caseId] : null;
    return `<p class="small muted">Search the firm's case files the way the front desk does: by the caller's name, a phone number, a date of birth or a case number (MC-xx). Nothing shows until you search.</p>
      <input class="input" id="lkQ" placeholder="🔎 Name, phone, DOB or MC number…" autocomplete="off">
      <div id="lkPicked">${picked ? pickedHTML(picked) : ''}</div><div id="lkHits"></div>`;
  };
  const pickedHTML = (c) => `<div class="ok-box small" style="margin:10px 0">📁 Working from <b>${esc(c.id)} · ${esc(c.name)}</b> — your trainer can see the file you chose. <button class="btn btn-sm" data-case-clear="1">Choose another</button></div>`;

  // Opens a case file in LSH CaseWorX, signed in (a fresh Portal ticket; see src/portal.js).
  App.openCase = async function (caseId, btn) {
    const label = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Opening LSH CaseWorX…'; }
    // The tab is opened first, so the browser doesn't treat it as a pop-up once the link comes back.
    const tab = window.open('', '_blank');
    try {
      const r = await API.post('/api/cms-link', { caseId });
      if (tab) { tab.location = r.url; if (!App.trainer()) { App.cms.tabs.add(tab); App.cmsReport(); } } else window.open(r.url, '_blank', 'noopener');
      if (!r.authed) U.toast('LSH CaseWorX will ask you to come in from the LSH Training Portal (no Portal secret is set on this site).');
    } catch (e) {
      if (tab) tab.close();
      U.toast('Couldn\'t open the case file in LSH CaseWorX: ' + e.message, 'error');
    }
    if (btn) { btn.disabled = false; btn.textContent = label; }
  };

  App.bindLookup = function (root, opts) {
    const o = Array.isArray(opts) ? { hide: opts } : (opts || {});
    const hide = o.hide || [], live = !!o.live, onPick = o.onPick, onOpen = o.onOpen;
    const q = U.$('#lkQ', root), out = U.$('#lkHits', root), picked = U.$('#lkPicked', root);
    if (!q) return;
    const cases = Object.values(App.cfg.cases).filter((c) => !hide.includes(c.id));
    const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
    q.oninput = () => {
      const v = q.value.trim(), n = norm(v);
      if (n.length < 2) { out.innerHTML = ''; return; }
      const hits = cases.filter((c) => norm(c.id + c.name + c.text).includes(n) || c.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(v.toLowerCase())));
      out.innerHTML = hits.length ? hits.map((c) => `<div class="lookup-hit" data-case="${c.id}"><b>${esc(c.id)} · ${esc(c.name)}</b> <span class="muted small">${esc(c.title)}</span></div>`).join('')
        : `<div class="empty small">No case on file matches “${esc(v)}”.</div>`;
    };
    const setPicked = (id) => {
      if (onPick) onPick(id);
      if (picked) picked.innerHTML = id && App.cfg.cases[id] ? pickedHTML(App.cfg.cases[id]) : '';
      U.$$('[data-case]', out).forEach((x) => x.classList.toggle('mine', x.dataset.case === id));
    };
    if (picked) picked.onclick = (e) => { if (e.target.closest('[data-case-clear]')) setPicked(''); };
    out.onclick = (e) => {
      const cms = e.target.closest('[data-case-open]');
      if (cms) { if (onOpen) onOpen(cms.dataset.caseOpen); else App.openCase(cms.dataset.caseOpen, cms); return; }
      const use = e.target.closest('[data-case-use]');
      if (use) { setPicked(use.dataset.caseUse); return; }
      const hit = e.target.closest('[data-case]'); if (!hit || hit.classList.contains('open')) return;
      const c = App.cfg.cases[hit.dataset.case];
      U.$$('.lookup-hit.open', out).forEach((x) => { x.classList.remove('open'); const pre = x.querySelector('.case-body'); if (pre) pre.remove(); });
      hit.classList.add('open');
      hit.insertAdjacentHTML('beforeend', `<div class="case-body"><div class="case-head small muted">📁 Preview · case file ${esc(c.id)}</div><pre class="case">${esc(c.text)}</pre>
        <div class="row">${live ? `<button class="btn btn-sm btn-green" data-case-use="${esc(c.id)}">✅ This is the case file</button>` : ''}
        <button class="btn btn-sm" data-case-open="${esc(c.id)}" title="Opens ${esc(c.id)} in LSH CaseWorX, signed in as you${onOpen ? ', beside the call' : ''}">🗂 Open ${esc(c.id)} in LSH CaseWorX${onOpen ? '' : ' ↗'}</button></div></div>`);
    };
  };

  App.directoryHTML = function (canTransfer) {
    const f = App.cfg.firm;
    return `<p class="small muted">${esc(f.name)} (fictional) · Main ${esc(f.mainLine)} · Intake ${esc(f.intakeLine)} · ${esc(f.hours)}</p>
      ${f.directory.map((d) => `<div class="dir-row"><span class="ext">${esc(d.ext)}</span><div style="flex:1"><b>${esc(d.name)}</b><div class="small muted">${esc(d.role)}</div></div>${canTransfer ? `<button class="btn btn-sm" data-act="transfer-to" data-ext="${esc(d.ext)}">↪ Transfer</button>` : ''}</div>`).join('')}`;
  };
  App.rulesHTML = function (track) {
    const t = App.cfg.tracks[track || 'reception'];
    return `<h4>Front-desk rules</h4><ol class="rules small">${App.cfg.firm.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>
      ${t ? `<h4>${esc(t.label)} call reminders</h4><ul class="small">${t.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
  };

  // Pick where to transfer the caller.
  App.pickTransfer = function (cb) {
    const m = App.modal({ deck: true, title: '↪ Transfer the call', body: `<p class="small muted">The caller hears hold music while the extension rings. Tell the caller before you transfer them.</p>${App.directoryHTML(true)}` });
    m.el.addEventListener('click', (e) => { const b = e.target.closest('[data-act="transfer-to"]'); if (!b) return; m.close(); cb(b.dataset.ext); });
  };
  App.dirEntry = (ext) => App.cfg.firm.directory.find((d) => d.ext === ext);

  // Desktop notification when a call rings and the tab isn't in front.
  App.notify = function (title, body) {
    try {
      if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
      const n = new Notification(title, { body, tag: 'mcv-call', requireInteraction: true });
      n.onclick = () => { window.focus(); n.close(); };
      App._note = n;
    } catch (e) {}
  };
  App.clearNotify = () => { try { if (App._note) App._note.close(); } catch (e) {} App._note = null; };
  let titleFlash = null;
  App.flashTitle = function (on, text) {
    clearInterval(titleFlash);
    if (!on) { document.title = 'LSH CommX'; return; }
    let f = false;
    titleFlash = setInterval(() => { document.title = (f = !f) ? text : 'LSH CommX'; }, 900);
  };

  // The grade: the weighted average of the scored metrics (1 to 5) and as a percentage (as src/scenarios.js weightedScore).
  App.weighted = function (track, criteria) {
    const w = ((App.cfg.settings && App.cfg.settings.weights) || {})[track] || {};
    let sum = 0, wsum = 0;
    (criteria || []).forEach((c) => {
      if (!c || !(c.score >= 1 && c.score <= 5)) return;
      const k = Number(w[c.name]); const wt = Number.isFinite(k) && k >= 0 ? k : 1;
      sum += c.score * wt; wsum += wt;
    });
    if (!wsum) return null;
    const avg = sum / wsum;
    return { avg: Math.round(avg * 100) / 100, pct: Math.round(avg * 20) };
  };

  // 🎚 The voice an AI caller speaks with: "to suit the caller" picks one from the caller's gender.
  App.voiceOptions = function (picked) {
    return `<option value="">🎚 Voice: to suit the caller</option>${(App.cfg.voices || []).map((v) => `<option value="${esc(v.id)}" ${v.id === picked ? 'selected' : ''}>🎚 ${esc(v.label)} · ${esc(v.desc)} (${v.gender === 'm' ? 'male' : 'female'})</option>`).join('')}`;
  };

  App.levelBadge = (l) => `<span class="badge lvl-${esc(l)}">${esc(l)}</span>`;
  App.trackBadge = (t) => { const x = App.cfg.tracks[t]; return x ? `<span class="badge ${t === 'intake' ? 'violet' : t === 'calendar' ? 'blue' : t === 'claims' ? 'green' : 'orange'}">${x.icon} ${esc(x.label)}</span>` : ''; };
})();
