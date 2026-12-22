// node tests/shadow_parity.mjs : the page's model against the Python package.
import { readFileSync } from 'node:fs';
import { runShadow, judge, makeRng, normCdf, normPpf } from '../shadow/model.js';
const cases = JSON.parse(readFileSync(new URL('./shadow_cases.json', import.meta.url)));
const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
let bad = 0;
for (const c of cases) for (const [against, want] of [[false, c.up], [true, c.mirror]]) {
  const r = runShadow(c.fills, c.markets, against);
  if (!close(r.final, want[0]) || !close(r.top, want[1])) { bad++; console.log('differs', c.name, against, r.final, r.top, want); }
}
console.log(`${cases.length} accounts, shadow and mirror: ${bad} differences from Python`);
for (const p of [0.001, 0.05, 0.4, 0.5, 0.9, 0.999]) if (Math.abs(normCdf(normPpf(p)) - p) > 2e-7) { bad++; console.log('normal distribution off at', p); }
const share = (rule, n = 1000) => { const g = makeRng(7), s = { up: 0, down: 0, coin: 0, worse: 0 };
  for (let i = 0; i < n; i++) { const r = judge(g, rule); s.up += r.shadow === 1; s.down += r.shadow === -1; s.coin += r.coin === 1; s.worse += r.coin === -1; }
  for (const k in s) s[k] /= n; return s; };
const check = (name, ok, s) => { console.log(ok ? 'ok  ' : 'FAIL', name, JSON.stringify(s)); if (!ok) bad++; };
const near = (a, b) => Math.abs(a - b) < 0.05;
// expected shares: iterate/logs/2026-12-21_shadow_criteria.log
let s = share({ bets: 200 }); check('hold, no edge', s.up < 0.05 && s.down < 0.05 && near(s.coin, 0.0415) && near(s.worse, 0.053), s);
s = share({ bets: 200, loss: 0.5 }); check('sell at half price', s.up < 0.05 && s.coin > 0.99, s);
s = share({ bets: 200, gain: 0.5 }); check('sell halfway to $1', s.up < 0.05 && s.worse > 0.99, s);
s = share({ bets: 160, edge: 0.1 }); check('edge of 10 points, 160 bets', near(s.up, 0.5335) && near(s.coin, 0.813), s);
process.exit(bad ? 1 : 0);
