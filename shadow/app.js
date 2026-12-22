import { judge, makeRng, TARGET } from './model.js';

const N = 200, BETS = [50, 100, 200, 400];
const INK = '#141412', BRICK = '#B4532A', FAINT = '#A5A299', RULE = '#C4C1B8', GREY = '#5B5953';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

// ---------- language ----------
const IT = {
  back: 'Skill at 99¢', title: 'Prova a ingannare l’ombra',
  dek: '200 trader inventati comprano contratti a prezzi equi e non sanno niente. Tu decidi quando vendono. Due test di abilità li giudicano, e un test onesto non dovrebbe dire quasi mai “bravo”.',
  ruleH: 'La tua regola di vendita', pHold: 'Non vendere mai prima', pStop: 'Vendi chi perde', pTake: 'Vendi chi vince', pEdge: 'Dai loro vera abilità',
  lLoss: 'Vendi quando il prezzo è sceso del', lGain: 'Vendi quando ha fatto questa parte di strada verso 1 $', lBets: 'Scommesse per trader', lEdge: 'Vera abilità: probabilità in più di vincere ogni scommessa',
  verH: 'I due verdetti', coinN: 'Moneta pesata', coinD: 'guarda solo le scommesse tenute fino alla fine', shadN: 'Ombra da un dollaro', shadD: 'copia ogni scommessa e ogni vendita',
  kUp: 'giudicato bravo', kDown: 'giudicato peggio del caso', kNo: 'nessun verdetto', again: 'Estrai altri 200 trader',
  pathH: 'Che fine ha fatto ogni dollaro', pathD: 'Ogni linea è il massimo contante che un’ombra ha avuto fino a quel momento, partendo da 1 $. Se arriva a 20 $, il test dice “bravo”. Indica un trader per seguire la sua linea.',
  whyH: 'Perché è difficile ingannarla',
  why1: 'La moneta pesata confronta ogni trader con 1.000 gemelli immaginari che vincono tanto spesso quanto dice il prezzo. Funziona per le scommesse tenute fino alla fine. Se vendi prima quelle che vanno male, da giudicare restano solo quelle vincenti.',
  why2: 'L’ombra parte con un dollaro, diviso fra cinque robot. Copiano ogni nuova scommessa e ogni vendita allo stesso prezzo. A prezzi equi nessun robot guadagna in media, qualunque cosa faccia il trader. Un teorema del 1939 di Jean Ville dice allora che un dollaro così arriva a 20 $ al massimo una volta su 20.',
  why3: 'Quindi, senza vera abilità, in media possono arrivarci fino a 10 trader su 200. Una singola estrazione può stare un po’ sopra o sotto la propria media: estrai di nuovo per vedere di quanto.',
  lCode: 'Regole, codice e risultati su 13.434 conti reali',
  foot1: 'Simulazione, non dati di mercato. Gira nel tuo browser e non invia niente. Ricerca di uno studente, non un consiglio di investimento.', foot2: 'Andrea Gervasoni, TKS, dicembre 2026.',
};
const EN = Object.fromEntries($$('[data-t]').map(e => [e.dataset.t, e.textContent]));
let lang = new URLSearchParams(location.search).get('lang') === 'it' ? 'it' : 'en';
const L = (en, it) => (lang === 'it' ? it : en);
const usd = v => { const n = v >= 100 ? Math.round(v).toLocaleString(L('en-US', 'it-IT')) : v.toFixed(2).replace('.', L('.', ',')); return L('$' + n, n + ' $'); };
function setLang() {
  document.documentElement.lang = lang;
  for (const e of $$('[data-t]')) e.textContent = (lang === 'it' ? IT : EN)[e.dataset.t];
  $('[data-lang-toggle]').textContent = L('Italiano', 'English');
  $('[data-lang-toggle]').lang = L('it', 'en');
  document.title = (lang === 'it' ? IT : EN).title;
}

// ---------- state ----------
const PRESET = { hold: { loss: 0, gain: 0, bets: 2, edge: 0 }, stop: { loss: 5, gain: 0, bets: 2, edge: 0 }, take: { loss: 0, gain: 5, bets: 2, edge: 0 }, edge: { loss: 0, gain: 0, bets: 2, edge: 10 } };
const S = { ...PRESET.stop };
let seed = 20261221, run = 0, people = [], hot = -1;

function controls() {
  for (const k of ['loss', 'gain', 'bets', 'edge']) {
    const v = S[k], input = $(`[data-s=${k}]`); input.value = v;
    const text = k === 'bets' ? String(BETS[v]) : k === 'edge' ? (v ? L(`+${v} points`, `+${v} punti`) : L('none', 'nessuna')) : v ? `${v * 10}%` : L('never', 'mai');
    $(`[data-o=${k}]`).textContent = text; input.setAttribute('aria-valuetext', text);
  }
  for (const b of $$('[data-p]')) b.setAttribute('aria-pressed', String(Object.entries(PRESET[b.dataset.p]).every(([k, v]) => S[k] === v)));
}

function start() {
  const id = ++run, rng = makeRng(seed);
  const rule = { bets: BETS[S.bets], loss: S.loss ? S.loss / 10 : null, gain: S.gain ? S.gain / 10 : null, edge: S.edge / 100 };
  people = []; hot = -1; $('[data-tip]').hidden = true; controls(); draw(); say();
  const step = () => {
    if (id !== run) return;
    const t0 = performance.now();
    while (people.length < N && performance.now() - t0 < 14) people.push(judge(rng, rule));
    draw();
    if (people.length < N) requestAnimationFrame(step); else say();
  };
  requestAnimationFrame(step);
}

const tally = k => ({ up: people.filter(x => x[k] === 1).length, down: people.filter(x => x[k] === -1).length });
function say() {
  const el = $('[data-say]');
  if (people.length < N) { el.textContent = L('Judging 200 traders…', 'Sto giudicando 200 trader…'); for (const k of ['coin', 'shadow']) $(`[data-count=${k}]`).textContent = '\u00a0'; return; }
  const c = tally('coin'), s = tally('shadow'), cw = c.up + c.down, sw = s.up + s.down;
  for (const [k, x] of [['coin', c], ['shadow', s]]) {
    $(`[data-count=${k}]`).textContent = L(`${x.up} called skilled, ${x.down} worse than luck, ${N - x.up - x.down} no verdict`, `${x.up} giudicati bravi, ${x.down} peggio del caso, ${N - x.up - x.down} senza verdetto`);
    $(`[data-dots=${k}]`).setAttribute('aria-label', $(`[data-count=${k}]`).textContent);
  }
  $('[data-paths]').setAttribute('aria-label', L(`Highest cash of 200 shadows over time. ${people.filter(x => x.top >= TARGET).length} reached $20.`, `Massimo contante di 200 ombre nel tempo. ${people.filter(x => x.top >= TARGET).length} sono arrivate a 20 $.`));
  let t;
  if (S.edge) t = L(`These traders really have an edge. The coin finds ${c.up} of them, the shadow ${s.up}.`, `Questi trader hanno un vantaggio vero. La moneta ne trova ${c.up}, l’ombra ${s.up}.`)
    + (S.bets < 3 && s.up < c.up ? L(' The shadow is slower: give it more bets.', ' L’ombra è più lenta: dalle più scommesse.') : c.down > 20 ? L(` But the coin calls ${c.down} of them worse than luck.`, ` Ma la moneta ne giudica ${c.down} peggio del caso.`) : '');
  else t = L(`Nobody here knows anything. The coin is wrong about ${cw} traders, the shadow about ${sw}.`, `Qui nessuno sa niente. La moneta sbaglia su ${cw} trader, l’ombra su ${sw}.`)
    + (cw < 40 && S.loss && S.gain ? L(' You sold almost everything, so the coin has little left to judge.', ' Hai venduto quasi tutto, quindi alla moneta resta poco da giudicare.') : '');
  el.textContent = t;
}

// ---------- drawing ----------
function fit(cv, h) {
  const w = cv.clientWidth, r = Math.min(3, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = h + 'px'; }
  const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h];
}
const COLS = 20, ROWS = N / COLS;
function dots(k) {
  const cv = $(`[data-dots=${k}]`), c = cv.clientWidth / COLS, [g] = fit(cv, c * ROWS), R = Math.min(9, c * 0.32);
  for (let i = 0; i < N; i++) {
    const x = (i % COLS + .5) * c, y = (Math.floor(i / COLS) + .5) * c, v = people[i] ? people[i][k] : null;
    if (v === 1) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
    else if (v === -1) { g.fillStyle = BRICK; g.fillRect(x - R * .9, y - R * .9, R * 1.8, R * 1.8); }
    else { g.strokeStyle = v === null ? RULE : FAINT; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, v === null ? 1.2 : R * .72, 0, 7); g.stroke(); }
    if (i === hot) { g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(x - c / 2 + 1, y - c / 2 + 1, c - 2, c - 2); }
  }
}
const LO = 0.9, HI = 300, PAD = { l: 58, r: 12, t: 12, b: 34 };
let plot = null;
function paths() {
  const cv = $('[data-paths]'), [g, w, h] = fit(cv, cv.clientWidth < 600 ? 320 : 420);
  const X = f => PAD.l + f * (w - PAD.l - PAD.r), Y = v => PAD.t + (Math.log(HI) - Math.log(Math.min(HI, Math.max(LO, v)))) / Math.log(HI / LO) * (h - PAD.t - PAD.b);
  plot = { X, Y, w, h };
  g.font = '14px "Geist Mono", monospace'; g.textBaseline = 'middle'; g.textAlign = 'right';
  for (const v of [1, 10, 100]) { g.strokeStyle = RULE; g.lineWidth = 1; g.beginPath(); g.moveTo(PAD.l, Y(v)); g.lineTo(w - PAD.r, Y(v)); g.stroke(); g.fillStyle = GREY; g.fillText(L('$' + v, v + ' $'), PAD.l - 10, Y(v)); }
  g.save(); g.beginPath(); g.rect(PAD.l, PAD.t - 2, w - PAD.l - PAD.r, h - PAD.t - PAD.b + 4); g.clip();
  const line = (x, color, lw, a) => { g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); g.moveTo(X(0), Y(1)); x.path.forEach((v, i) => g.lineTo(X((i + 1) / x.path.length), Y(v))); g.stroke(); g.globalAlpha = 1; };
  people.forEach((x, i) => { if (i !== hot && x.top < TARGET) line(x, INK, 1, hot < 0 ? .22 : .09); });
  people.forEach((x, i) => { if (i !== hot && x.top >= TARGET) line(x, INK, 1.5, hot < 0 ? .75 : .2); });
  if (people[hot]) line(people[hot], INK, 2.5, 1);
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 1.5; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(PAD.l, Y(20)); g.lineTo(w - PAD.r, Y(20)); g.stroke(); g.setLineDash([]);
  g.fillStyle = INK; g.fillText(L('$20', '20 $'), PAD.l - 10, Y(20));
  g.fillStyle = GREY; g.font = '16px Newsreader, serif'; g.textAlign = 'left'; g.fillText(L('first bet', 'prima scommessa'), PAD.l, h - 10); g.textAlign = 'right'; g.fillText(L('last bet', 'ultima scommessa'), w - PAD.r, h - 10);
}
const draw = () => { dots('coin'); dots('shadow'); paths(); };

// ---------- pointing at one trader ----------
function point(i, f = null) {
  if (i === hot && f === null) return;
  hot = people[i] ? i : -1; draw();
  const tip = $('[data-tip]'), x = people[hot]; tip.hidden = !x; if (!x) return;
  const word = v => v === 1 ? L('skilled', 'bravo') : v === -1 ? L('worse than luck', 'peggio del caso') : L('no verdict', 'nessun verdetto');
  tip.innerHTML = '';
  for (const s of [L(`Trader ${hot + 1}`, `Trader ${hot + 1}`), L(`highest cash ${usd(x.top)}, at the end ${usd(x.final)}`, `massimo ${usd(x.top)}, alla fine ${usd(x.final)}`), L(`coin: ${word(x.coin)}`, `moneta: ${word(x.coin)}`), L(`shadow: ${word(x.shadow)}`, `ombra: ${word(x.shadow)}`)]) { const d = document.createElement('div'); d.textContent = s; tip.append(d); }
  const fx = f ?? .62, px = plot.X(fx), y = plot.Y(x.path[Math.min(x.path.length - 1, Math.floor(fx * x.path.length))]);
  tip.style.left = Math.max(0, Math.min(plot.w - tip.offsetWidth, px + 14)) + 'px'; tip.style.top = (y - tip.offsetHeight - 14 >= 0 ? y - tip.offsetHeight - 14 : Math.min(plot.h - tip.offsetHeight, y + 18)) + 'px';
}
for (const cv of $$('[data-dots]')) {
  const at = e => { const r = cv.getBoundingClientRect(), c = r.width / COLS; return Math.floor((e.clientY - r.top) / c) * COLS + Math.max(0, Math.min(COLS - 1, Math.floor((e.clientX - r.left) / c))); };
  cv.addEventListener('pointermove', e => point(at(e))); cv.addEventListener('pointerdown', e => point(at(e))); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point(-1); });
}
$('[data-paths]').addEventListener('pointermove', e => {
  const r = e.currentTarget.getBoundingClientRect(), f = Math.max(0, Math.min(.999, (e.clientX - r.left - PAD.l) / (r.width - PAD.l - PAD.r))), y = e.clientY - r.top;
  let best = -1, d = 40; people.forEach((x, i) => { const q = Math.abs(plot.Y(x.path[Math.floor(f * x.path.length)]) - y); if (q < d) { d = q; best = i; } });
  point(best, best < 0 ? null : f);
});
$('[data-paths]').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point(-1); });

// ---------- wiring ----------
for (const input of $$('[data-s]')) input.addEventListener('input', () => { S[input.dataset.s] = +input.value; start(); });
for (const b of $$('[data-p]')) b.addEventListener('click', () => { Object.assign(S, PRESET[b.dataset.p]); start(); });
$('[data-again]').addEventListener('click', () => { seed = (Math.random() * 2 ** 32) >>> 0; start(); });
$('[data-lang-toggle]').addEventListener('click', () => { lang = lang === 'it' ? 'en' : 'it'; const u = new URL(location); lang === 'it' ? u.searchParams.set('lang', 'it') : u.searchParams.delete('lang'); history.replaceState(null, '', u); setLang(); controls(); say(); draw(); });
new ResizeObserver(draw).observe($('main'));
document.fonts?.ready.then(draw);
setLang(); start();
