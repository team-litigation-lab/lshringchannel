// Run by tests/run.sh. How long a sign-in lasts (src/auth.js): a trainee's 30 days from last use, so they are never
// signed out for being idle; a trainer's 8 hours. A signed-in request is answered with a fresh token. Log out and an
// archived trainee are handled elsewhere (public/js/api.js, src/worker.js) and keep working as before.
import { makeToken, readTokenString, renewToken, SESSION_IDLE_HOURS, TRAINEE_SESSION_HOURS } from '../src/auth.js';

const env = { SESSION_SECRET: 'unit-secret' };
const H = 3600 * 1000;
const realNow = Date.now;
const at = async (offsetMs, fn) => { Date.now = () => realNow() + offsetMs; try { return await fn(); } finally { Date.now = realNow; } };
const fail = (m) => { console.error('❌ ' + m); process.exit(1); };

if (SESSION_IDLE_HOURS !== 8) fail(`a trainer's idle limit is ${SESSION_IDLE_HOURS} hours, not 8`);
if (TRAINEE_SESSION_HOURS !== 720) fail(`a trainee's sign-in lasts ${TRAINEE_SESSION_HOURS} hours, not 30 days`);
for (const role of ['t', 'a']) {
  const who = role === 't' ? 'riley-santos--b100626' : 'Coach Ana';
  const L = role === 't' ? 720 : 8;   // hours
  const tok = await makeToken(env, role, who);
  const r = await readTokenString(env, tok);
  if (!r || r.role !== role || r.id !== who) fail(`a ${role} token didn't read back: ${JSON.stringify(r)}`);
  if (Math.abs(r.exp - (realNow() + L * H)) > 5000) fail(`a new ${role} sign-in lasts ${((r.exp - realNow()) / H).toFixed(2)} h, not ${L}`);
  if (!(await at((L - 1) * H, () => readTokenString(env, tok)))) fail(`a ${role} sign-in idle for ${L - 1} hours was signed out`);
  if (await at((L + 1) * H, () => readTokenString(env, tok))) fail(`a ${role} sign-in idle for ${L + 1} hours was still signed in`);
  // in use: a request 7 hours in renews it, so it runs its full time again from that use
  const fresh = await at(7 * H, async () => renewToken(env, await readTokenString(env, tok)));
  if (!fresh) fail(`a ${role} sign-in used 7 hours in wasn't renewed`);
  if (!(await at((L + 6) * H, () => readTokenString(env, fresh)))) fail(`a ${role} sign-in used 7 hours in ended before ${L} more hours`);
  if (await at((L + 8) * H, () => readTokenString(env, fresh))) fail(`a ${role} sign-in last used ${L + 1} hours ago was still signed in`);
  if (await renewToken(env, r)) fail(`a ${role} token that already runs its full time was signed again`);
}
// a token from an older rule is replaced on its next request: a trainee's 8 hours by 30 days, a trainer's 12 hours by 8
for (const [role, was, now] of [['t', 8, 720], ['a', 12, 8]]) {
  const old = await readTokenString(env, await makeToken(env, role, 'old--b1', was));
  const swapped = await readTokenString(env, await renewToken(env, old));
  if (!swapped || Math.abs(swapped.exp - (realNow() + now * H)) > 5000) fail(`an old ${was}-hour ${role} token wasn't replaced by a ${now}-hour one`);
}
// (the last character is swapped for a different one: a signature's last character is one of 16, so writing "A" over it
// left one token in 16 unchanged, and the check then failed by chance)
const tok = await makeToken(env, 't', 'x', 8);
if (await readTokenString(env, tok.slice(0, -1) + (tok.endsWith('A') ? 'E' : 'A'))) fail('an altered token was accepted');
console.log('✅ Sign-in lifetime: a trainee is never signed out for being idle (30 days, renewed with use), a trainer after 8 idle hours; older tokens moved to the new times');
