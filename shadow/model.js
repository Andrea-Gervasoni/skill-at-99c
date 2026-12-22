// The model behind the page, with no DOM in it. runShadow is a port of skill_test/shadow.py in the
// research repository; tests/shadow_parity.mjs checks it against numbers produced by the Python code.

export const BOLDNESS = [1.25, 1.5, 2, 3, 5];
export const TARGET = 20;
const CAP = 0.5, TOL = 1e-9, STEPS = 40;

// ---------- random numbers ----------
export function makeRng(seed) { // sfc32
  let a = seed >>> 0, b = 0x9e3779b9, c = 0x243f6a88, d = 1;
  const next = () => {
    const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0;
    a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 20; i++) next();
  let spare = null;
  next.normal = () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    const r = Math.sqrt(-2 * Math.log(1 - next())), th = 2 * Math.PI * next();
    spare = r * Math.sin(th); return r * Math.cos(th);
  };
  return next;
}
export function normCdf(x) { // Numerical Recipes erfc, relative error below 1.2e-7
  const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.5 * z);
  const e = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
    t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x > 0 ? 1 - e / 2 : e / 2;
}
export function normPpf(p) { // Acklam, relative error below 1.2e-9
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - 0.02425) return -normPpf(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// ---------- the shadow ----------
// f: { t, m, buyYes, price, size, outcome, payTs } arrays in time order; nMarkets; against = mirror.
// at: optional increasing times; the highest cash so far at each of them comes back in path.
export function runShadow(f, nMarkets, against = false, at = null) {
  const K = BOLDNESS.length, cash = new Float64Array(K).fill(1 / K), tied = new Float64Array(K);
  const net = new Float64Array(nMarkets), side = new Int8Array(nMarkets);
  const hold = new Float64Array(nMarkets * K), cost = new Float64Array(nMarkets * K);
  const pay = new Float64Array(nMarkets), out = new Int8Array(nMarkets).fill(-1);
  const n = f.t.length;
  for (let i = 0; i < n; i++) { pay[f.m[i]] = f.payTs[i]; out[f.m[i]] = f.outcome[i]; }
  const order = Array.from({ length: nMarkets }, (_, k) => k).sort((x, y) => pay[x] - pay[y]);
  const sum = () => { let s = 0; for (let j = 0; j < K; j++) s += cash[j]; return s; };
  let nxt = 0, top = 1, opened = 0, a = 0;
  const path = at ? new Float64Array(at.length) : null;
  const record = now => { if (at) while (a < at.length && at[a] < now) path[a++] = top; };
  for (let i = 0; i <= n; i++) {
    const now = i < n ? f.t[i] : Infinity;
    while (nxt < nMarkets && pay[order[nxt]] <= now) {
      const k = order[nxt++];
      record(pay[k]);
      if (side[k] !== 0) {
        if (out[k] >= 0 && (out[k] === 1) === (side[k] === 1)) { for (let j = 0; j < K; j++) cash[j] += hold[k * K + j]; top = Math.max(top, sum()); }
        side[k] = 0;
        for (let j = 0; j < K; j++) { const q = k * K + j; hold[q] = 0; tied[j] = Math.max(0, tied[j] - cost[q]); cost[q] = 0; }
      }
    }
    record(now);
    if (i === n) break;
    const k = f.m[i];
    if (pay[k] <= now) continue;
    const d = f.buyYes[i] ? f.size[i] : -f.size[i], old = net[k];
    let nw = old + d;
    if (Math.abs(nw) <= TOL * (Math.abs(old) + Math.abs(d))) nw = 0;
    net[k] = nw;
    if (old !== 0 && old * d < 0 && side[k] !== 0) { // the trader sells: sell the same share
      const frac = nw * old <= 0 ? 1 : 1 - Math.abs(nw) / Math.abs(old), px = side[k] === 1 ? f.price[i] : 1 - f.price[i];
      for (let j = 0; j < K; j++) {
        const q = k * K + j;
        cash[j] += hold[q] * frac * px; hold[q] *= 1 - frac;
        tied[j] = Math.max(0, tied[j] - cost[q] * frac); cost[q] *= 1 - frac;
      }
      top = Math.max(top, sum());
      if (frac === 1) side[k] = 0;
    }
    if (nw !== 0 && (old === 0 || old * nw < 0) && side[k] === 0) { // a new position: follow it
      const s = (nw > 0 ? 1 : -1) * (against ? -1 : 1), px = s === 1 ? f.price[i] : 1 - f.price[i];
      if (px > 0 && px < 1) {
        for (let j = 0; j < K; j++) {
          const g = px * (BOLDNESS[j] - 1), stake = Math.min((cash[j] + tied[j]) * g / (1 + g), cash[j] * CAP), q = k * K + j;
          cash[j] -= stake; hold[q] = stake / px; cost[q] = stake; tied[j] += stake;
        }
        side[k] = s; opened++;
      }
    }
  }
  return { final: sum(), top, opened, path };
}

// ---------- one invented trader ----------
// loss, gain: sell when the price has lost this share of what was paid, or covered this share of the
// way to $1 (null = never). edge: how much more often the contracts win than the price says.
export function inventTrader(rng, { bets, loss = null, gain = null, edge = 0 }) {
  const rows = [], p = new Float64Array(bets), won = new Uint8Array(bets), sold = new Uint8Array(bets);
  const hi = edge > 0 ? 0.85 : 0.95;
  for (let i = 0; i < bets; i++) {
    const price = 0.05 + rng() * (hi - 0.05), c = -normPpf(price), mu = normPpf(Math.min(0.999, price + edge)) + c;
    const start = Math.floor(rng() * Math.floor(STEPS * bets / 4));
    let b = 0, exit = -1, exitPrice = 0;
    for (let s = 1; s <= STEPS; s++) {
      b += rng.normal() / Math.sqrt(STEPS) + mu / STEPS;
      if (s < STEPS && exit < 0) {
        const now = normCdf((b - c) / Math.sqrt(1 - s / STEPS));
        if ((loss !== null && now <= price * (1 - loss)) || (gain !== null && now >= price + (1 - price) * gain)) { exit = s; exitPrice = now; }
      }
    }
    p[i] = price; won[i] = b > c ? 1 : 0; sold[i] = exit > 0 ? 1 : 0;
    const payTs = (start + STEPS + 1) * 10 + 5;
    rows.push([start * 10, i, 1, price, 1 / price, won[i], payTs]);
    if (exit > 0) rows.push([(start + exit) * 10 + 1, i, 0, exitPrice, 1 / price, won[i], payTs]);
  }
  rows.sort((x, y) => x[0] - y[0]);
  const col = j => rows.map(r => r[j]);
  return { fills: { t: col(0), m: col(1), buyYes: col(2), price: col(3), size: col(4), outcome: col(5), payTs: col(6) }, bets, p, won, sold };
}

// ---------- the weighted coin: 1,000 twins, only the bets held to the end ----------
export function weightedCoin(rng, { p, won, sold }, twins = 1000) {
  const P = [], Q = []; let real = 0;
  for (let i = 0; i < p.length; i++) if (!sold[i]) { P.push(p[i]); Q.push(1 / p[i]); real += (won[i] - p[i]) / p[i]; }
  if (P.length < 10) return 0;
  let base = 0; for (let i = 0; i < P.length; i++) base -= P[i] * Q[i];
  let above = 0, ties = 0;
  for (let b = 0; b < twins; b++) {
    let s = base; for (let i = 0; i < P.length; i++) if (rng() < P[i]) s += Q[i];
    if (s > real + 1e-9) above++; else if (Math.abs(s - real) <= 1e-9) ties++;
  }
  const pv = (above + ties / 2) / twins;
  return pv < 0.05 && real > 0 ? 1 : pv > 0.95 ? -1 : 0;
}

export function judge(rng, rule, points = 90) {
  const x = inventTrader(rng, rule), end = x.fills.payTs.reduce((a, b) => Math.max(a, b), 0);
  const at = Array.from({ length: points }, (_, i) => (i + 1) / points * end);
  const up = runShadow(x.fills, x.bets, false, at), down = runShadow(x.fills, x.bets, true);
  const u = up.top >= TARGET, d = down.top >= TARGET;
  return { coin: weightedCoin(rng, x), shadow: u && !d ? 1 : d && !u ? -1 : 0, top: up.top, final: up.final, path: up.path };
}
