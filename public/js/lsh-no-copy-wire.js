/* 🛡 lsh-no-copy-wire.js — tells js/lsh-no-copy.js who is signed in on LSH CommX.
   A trainee (App.me, role not 'a') turns the trainee protections on, with their Portal name in the watermark; a trainer
   (App.trainer(): the console, 🛡 Admin, the Class view) and the signed-out "Open LSH CommX from the Portal" page leave the
   page unrestricted. App.header() runs on every screen (App.go) and on the signed-out page (App.showLogin sets App.me to
   null first), so this follows it. Load it after js/app.js and js/lsh-no-copy.js. */
(function () {
  'use strict';
  if (!window.lshNoCopy || !window.App || typeof App.header !== 'function') return;
  let last = '';
  function sync() {
    const me = App.me;
    const role = !me ? '' : App.trainer() ? 'trainer' : 'trainee';
    const name = role === 'trainee' ? String(me.name || me.id || '').split('--')[0] : '';
    const key = role + '|' + name;
    if (key === last) return;
    last = key;
    window.lshNoCopy.setUser(role ? { role, name } : null);
  }
  const header0 = App.header;
  App.header = function () {
    const r = header0.apply(this, arguments);
    sync();
    return r;
  };
  sync();
})();
