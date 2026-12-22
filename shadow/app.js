import { judge, makeRng, TARGET } from './model.js?v=20261222f';
import { createStage, smooth, ready } from './stage.js?v=20261222f';
import { createTrick, LOSE } from './trick.js?v=20261222f';
import { flatStage, flatTrick } from './flat.js?v=20261222f';
import { createReal } from './real.js?v=20261222f';

const N = 100, BETS = [50, 100, 200, 400];
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], clamp01 = v => Math.min(1, Math.max(0, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(hover: none) and (pointer: coarse)').matches;

// ---------- language ----------
const IT = {
  title: 'Prova a ingannare l’ombra.', dek: 'L’ombra è un test. Separa i trader bravi da quelli fortunati. Riesci a farla sbagliare?', start: 'Prova',
  gameH: '100 trader che non sanno niente.', gameB: 'Una scommessa costa la sua probabilità di vincere: 40 centesimi per il 40%. Paga 1 $ o niente, e si può vendere prima della fine.', coinN: 'Il vecchio test', coinD: 'vede solo quelle tenute fino alla fine', shadN: 'L’ombra', shadD: 'copia ogni scommessa e ogni vendita',
  q: 'Quando vendono?', pHold: 'Mai prima', pStop: 'Se perdono', pTake: 'Se vincono', good: 'Rendili bravi', own: 'Crea la tua regola', again: 'Estrai altri 100 trader',
  lLoss: 'Vendi quando il prezzo è sceso del', lGain: 'Vendi quando è a questo punto della strada verso 1 $', lBets: 'Scommesse per trader',
  trickH: 'Perché il vecchio test ci casca',
  s0: 'Un trader fa 30 scommesse a 50 centesimi. Ognuna è un testa o croce equo. In tutto paga 15 $.', s1: '20 scommesse iniziano ad andare male. Il trader le vende a 25 centesimi l’una e recupera 5 $.', s2: 'Le altre 10 vincono e pagano 1 $ l’una. Sono 10 $.',
  s3: 'Il vecchio test, una moneta pesata, guarda solo le scommesse tenute fino alla fine. Vede 10 scommesse e 10 vittorie. Con la fortuna capita una volta su 1.024, quindi dice “bravo”.', s4: 'L’ombra le ha copiate tutte e 30. Vede 15 $ spesi e 15 $ tornati. Il trader non ha guadagnato niente, e l’ombra non lo chiama bravo.',
  dolH: 'Perché l’ombra è difficile da ingannare', dolP: 'Parte con un dollaro e lo scommette come fa il trader. Per dire “bravo”, quel dollaro deve diventare 20 $. Se i prezzi sono equi, con la fortuna ci arriva al massimo una volta su 20, qualunque regola di vendita inventi.',
  r0: 'Ora i conti veri. Ogni punto è un conto su Polymarket, un sito dove si scommette su eventi reali. Ho messo alla prova gli scambi da ottobre a dicembre 2026.', r1: 'hanno battuto i prezzi: la loro ombra ha trasformato 1 $ in 20 $. Altri 142, in arancione, hanno fatto peggio del caso.', r2: 'non hanno ancora un verdetto. A più della metà di loro non sarebbe bastata nemmeno una serie perfetta per arrivare a 20 $.',
  agH: 'Succede due volte?', agP: 'Un giro precedente, sugli scambi da agosto a ottobre, aveva trovato 310 conti che battevano i prezzi. Se fosse stata solo fortuna, adesso non dovrebbero andare meglio degli altri.', of: 'su 100', agA: 'di quei 310 ci è riuscito di nuovo (119 conti)', agB: 'di tutti gli altri ci è riuscito (1,2%)',
  gH: 'Cosa avevo previsto, prima di guardare', gP: 'Ho scritto sei previsioni prima di mettere alla prova gli scambi da ottobre a dicembre. Quattro erano giuste, due sbagliate. La fascia verde è quello che avevo previsto, il punto è quello che è successo. I punti sono punti percentuali: dal 15% al 38% sono 23 punti.', gR: 'Giusta', gW: 'Sbagliata',
  g1: 'Il vecchio test è severo con i conti che vendono spesso in guadagno. Per loro dice “peggio del caso” almeno 5 punti più spesso che per i conti che lo fanno meno.', g1b: '5 o più', g1v: '23,2 punti in più', g2: 'Eppure quegli stessi conti chiudono più spesso in guadagno.', g2b: 'più di 0', g2v: '14,9 punti in più',
  g3: 'I conti che hanno battuto i prezzi una volta ci riescono di nuovo almeno 5 volte più spesso degli altri.', g3b: '5 o più', g3v: '33 volte', g4: 'Più del 95% dei conti resta senza verdetto.', g4b: 'più del 95%', g4v: '96,9%', g5: 'Tra lo 0,3% e l’1% dei conti batte i prezzi.', g5b: 'da 0,3% a 1%', g5v: '2,0%',
  g6: 'L’ombra dice “peggio del caso” quasi con la stessa frequenza per i conti che vendono più spesso e meno spesso in guadagno: meno di 2 punti di distanza.', g6b: 'meno di 2', g6v: '5,25 punti',
  gL: 'Cosa mi hanno insegnato quelle sbagliate', gL1: 'L’ultima è la più importante. Avevo deciso che il nuovo test era confermato solo se le prime due e l’ultima si avveravano tutte. Secondo la mia stessa regola, non lo è.',
  gL2: 'Credo che la mia regola avesse un difetto: dava per scontato che i due gruppi fossero ugualmente bravi. I conti che vendono più spesso in guadagno hanno anche chiuso più spesso in positivo, quindi un buon test dovrebbe distinguerli. Ma questa spiegazione l’ho trovata dopo aver visto il risultato, quindi va ancora provata su dati nuovi.',
  gL3: 'Il 2,0% da solo non prova niente, perché la sola fortuna può portare a 20 $ fino al 5% delle ombre. Il segnale più forte è che 38 su 100 ci sono riusciti di nuovo.', gL4: 'I primi due andamenti li avevo già visti in dati più vecchi. Le previsioni erano salvate sul mio computer prima dell’analisi, quindi sull’ordine devi fidarti di me.', lPre: 'Leggi le previsioni come le avevo scritte',
  lCode: 'Guarda le regole, il codice e cosa non ha funzionato', lHome: 'Guarda le quattro fasi',
  foot1: 'I 100 trader sono una simulazione che gira nel tuo browser e non invia niente. I 13.434 conti sono dati pubblici di Polymarket (SII-WANGZJ/Polymarket_data), senza commissioni. Il limite di 1 su 20 è la disuguaglianza di Ville, dimostrata da Jean Ville nel 1939. Ricerca di uno studente, non un consiglio di investimento.', foot2: 'Ricerca e sito di Andrea Gervasoni per TKS Iterate, dicembre 2026.',
  foot3: 'Banconota da 1 $: scansione di pubblico dominio, Wikimedia Commons, un solo lato, a scopo educativo. Non ha corso legale. Moneta di Traiano: foto di Classical Numismatic Group, CC BY-SA 2.5, via Wikimedia Commons, colorata. three.js e Lenis: MIT.',
};
for (const k in IT) IT[k] = IT[k].replace(/(\d) \$/g, '$1\u00a0$$');
const EN = Object.fromEntries($$('[data-t]').map(e => [e.dataset.t, e.textContent]));
const kept = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
const guesses = $$('[data-guess]').map(el => ({ el, scale: el.querySelector('[data-scale]') }));
for (const { el } of guesses) { el.style.setProperty('--d', reduced ? 1 : 0); el.classList.toggle('is-there', reduced); }
let lang = (new URLSearchParams(location.search).get('lang') || kept()) === 'it' ? 'it' : 'en';
const L = (en, it) => (lang === 'it' ? it : en);
const usd = v => { const n = v >= 100 ? Math.round(v).toLocaleString(L('en-US', 'it-IT')) : v.toFixed(2).replace('.', L('.', ',')); return L('$' + n, n + ' $'); };
function setLang() {
  document.documentElement.lang = lang; document.title = L('Try to fool the shadow', 'Prova a ingannare l’ombra');
  for (const e of $$('[data-t]')) e.textContent = (lang === 'it' ? IT : EN)[e.dataset.t];
  for (const a of $$('[data-home]')) a.href = L('../', '../?lang=it');
  const b = $('[data-lang-toggle]'); b.textContent = L('IT', 'EN'); b.lang = L('it', 'en'); b.setAttribute('aria-label', L('Italiano', 'English'));
  $('.real__text b').textContent = L('13,434', '13.434'); $$('.real__text b')[2].textContent = L('13,020', '13.020');
  $('[data-dots]').setAttribute('aria-label', L('13,434 dots: 272 green, 142 orange, the rest dim', '13.434 punti: 272 verdi, 142 arancioni, gli altri spenti'));
  for (const c of $$('[data-hundred]')) c.setAttribute('aria-label', L(`${c.dataset.hundred} of 100 dots lit`, `${c.dataset.hundred} punti accesi su 100`));
}

// ---------- the 100 traders ----------
const PRESET = { hold: { loss: 0, gain: 0, bets: 2 }, stop: { loss: 5, gain: 0, bets: 2 }, take: { loss: 0, gain: 5, bets: 2 } };
const S = { ...PRESET.hold, edge: 0 };
let seed = 20261221, run = 0, people = [], hot = -1, started = false, touched = false, stage = null, trick = null;
// verdicts arrive in a diagonal wave
const ORDER = Array.from({ length: N }, (_, i) => i).sort((a, b) => (a % 10 + (a / 10 | 0)) - (b % 10 + (b / 10 | 0)) || a - b);
const TINT = v => (v === 1 ? 'up' : v === -1 ? 'down' : 'none');

function controls() {
  $('[data-good]').setAttribute('aria-pressed', String(S.edge > 0));
  for (const k of ['loss', 'gain', 'bets']) {
    const v = S[k], input = $(`[data-s=${k}]`); input.value = v;
    const text = k === 'bets' ? String(BETS[v]) : v ? `${v * 10}%` : L('never', 'mai');
    $(`[data-o=${k}]`).textContent = text; input.setAttribute('aria-valuetext', text);
  }
  for (const b of $$('[data-p]')) { b.setAttribute('aria-pressed', String(started && Object.entries(PRESET[b.dataset.p]).every(([k, v]) => S[k] === v))); b.classList.toggle('is-next', !touched && b.dataset.p === 'stop'); }
}
const tally = k => { let up = 0, down = 0; for (const x of people) if (x) { up += x[k] === 1; down += x[k] === -1; } return { up, down }; };
function start() {
  const id = ++run, rng = makeRng(seed), rule = { bets: BETS[S.bets], loss: S.loss ? S.loss / 10 : null, gain: S.gain ? S.gain / 10 : null, edge: S.edge / 100 };
  started = true; people = Array(N).fill(null); hot = -1; if (stage) stage.hot = -1; $('[data-tip]').hidden = $('[data-tip2]').hidden = true; controls(); words(false); count();
  let done = 0;
  const step = () => {
    if (id !== run) return;
    const t0 = performance.now();
    while (done < N && performance.now() - t0 < 9) { const i = ORDER[done++], x = people[i] = judge(rng, rule); if (stage) { stage.flip(0, i, TINT(x.coin)); stage.flip(1, i, TINT(x.shadow), .12); } }
    count();
    if (done < N) setTimeout(step, 12); else { words(true); paths(); }
  };
  requestAnimationFrame(step);
}
function count() { // with no skill every verdict is a mistake; with skill the finds are what counts
  ['coin', 'shadow'].forEach((k, j) => { const t = tally(k); $(`[data-n="${j}"]`).textContent = S.edge ? t.up : t.up + t.down; $(`[data-w="${j}"]`).textContent = S.edge ? L('found', 'trovati') : t.up + t.down === 1 ? L('mistake', 'errore') : L('mistakes', 'errori'); });
}
const GREEN = () => `<span class="key">${L('Green', 'Verde')}</span>`, ORANGE = () => `<span class="key key--down">${L('orange', 'arancione')}</span>`;
// the last word is always about the shadow: at fair prices it should average at most 10 mistakes, 5 per side
function holds() { const s = tally('shadow'), n = s.up + s.down; return n <= 10 ? L(`The shadow holds: ${n} ${n === 1 ? 'mistake' : 'mistakes'}.`, `L’ombra regge: ${n} ${n === 1 ? 'errore' : 'errori'}.`) : L(`The shadow makes ${n}, more than usual. Draw 100 new traders: does it happen again?`, `L’ombra ne fa ${n}, più del solito. Estrai altri 100 trader: succede ancora?`); }
function words(done) {
  $('[data-game-h]').textContent = S.edge ? L('100 traders who are really good.', '100 trader davvero bravi.') : (lang === 'it' ? IT : EN).gameH;
  $('[data-game-p]').innerHTML = S.edge
    ? L(`Each win ${S.edge} more bets in 100 than the price says. ${GREEN()} is now right, ${ORANGE()} is a mistake.`, `Vincono ${S.edge} scommesse su 100 in più di quanto dice il prezzo. ${GREEN()} ora è giusto, ${ORANGE()} è un errore.`)
    : L(`Two tests judge them. ${GREEN()} is “skilled”, ${ORANGE()} is “worse than luck”: here both are mistakes.`, `Due test li giudicano. ${GREEN()} è “bravo”, ${ORANGE()} è “peggio del caso”: qui sono entrambi errori.`);
  const c = tally('coin'), s = tally('shadow'), cw = c.up + c.down, sw = s.up + s.down, el = $('[data-say]');
  if (!done) { el.textContent = '\u00a0'; return; }
  let t;
  if (S.edge) t = s.up < c.up && S.bets < 3 ? L('The shadow is more careful, so it needs more bets to be sure.', 'L’ombra è più prudente, quindi le servono più scommesse per essere sicura.') : c.down > 10 ? L(`The old test calls ${c.down} good traders worse than luck.`, `Il vecchio test giudica ${c.down} trader bravi peggio del caso.`) : L('Both tests find most of them.', 'Entrambi i test ne trovano la maggior parte.');
  else if (!S.loss && !S.gain) t = touched ? L('If nobody sells early, both tests are nearly right.', 'Se nessuno vende prima, entrambi i test sbagliano poco.') : L('Both tests are nearly right. Now make the traders sell when they’re losing.', 'Entrambi i test sbagliano poco. Ora fai vendere i trader quando perdono.');
  else if (cw >= 60) t = c.up > c.down ? L(`They still know nothing. The old test now calls ${c.up === N ? 'all of them' : c.up + ' of them'} skilled. ${holds()}`, `Non sanno ancora niente, eppure il vecchio test ora ne chiama bravi ${c.up === N ? 'cento su cento' : c.up}. ${holds()}`) : L(`They still know nothing, and the old test calls ${c.down === N ? 'all of them' : c.down + ' of them'} worse than luck. ${holds()}`, `Non sanno niente come prima, ma il vecchio test ne giudica ${c.down === N ? 'cento su cento' : c.down} peggio del caso. ${holds()}`);
  else if (S.loss && S.gain && cw < 20) t = L('They sold almost everything, so the old test has little left to judge.', 'Hanno venduto quasi tutto, quindi al vecchio test resta poco da giudicare.');
  else t = L(`The old test makes ${cw} mistakes, the shadow ${sw}.`, `Il vecchio test fa ${cw} errori, l’ombra ${sw}.`);
  el.textContent = t;
  const top = people.filter(x => x && x.top >= TARGET).length;
  $('[data-cap]').textContent = L(`Your 100 traders, one line each. A line shows the record set by that dollar so far, so it can only climb or stay flat. ${top} reached $20.`, `I tuoi 100 trader, una linea ciascuno. La linea mostra il record raggiunto finora da quel dollaro, quindi può solo salire o restare ferma. ${top} ${top === 1 ? 'è arrivata' : 'sono arrivate'} a 20 $.`);
  $('[data-paths]').setAttribute('aria-label', $('[data-cap]').textContent);
}

// ---------- the dollars, drawn from the scroll ----------
function fit(cv, h) {
  const w = cv.clientWidth, r = Math.min(3, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = h + 'px'; }
  const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h];
}
const LO = .93, HI = 200; let plot = null, drawn = reduced ? 1 : 0, hotLine = -1;
function paths() {
  const cv = $('[data-paths]'), small = cv.clientWidth < 700, [g, w, h] = fit(cv, small ? 380 : 540), l = small ? 54 : 62, r = small ? 8 : 20, top = 14, bot = 34;
  const X = f => l + f * (w - l - r), Y = v => top + (Math.log(HI) - Math.log(Math.min(HI, Math.max(LO, v)))) / Math.log(HI / LO) * (h - top - bot);
  plot = { X, Y, w, h, l, r }; const end = X(drawn);
  g.fillStyle = 'rgba(53,94,59,.1)'; g.fillRect(l, top, w - l - r, Y(20) - top);
  g.font = `300 ${small ? 18 : 24}px Newsreader, serif`; g.textBaseline = 'middle'; g.textAlign = 'right';
  for (const v of [1, 5, 20, 100]) { g.fillStyle = v === 20 ? '#355E3B' : '#5B5953'; g.fillText(L('$' + v, v + ' $'), l - 10, Y(v)); }
  g.textAlign = 'left'; g.fillStyle = '#355E3B'; g.fillText(L('skilled', 'bravo'), l + 12, top + (small ? 16 : 22));
  g.save(); g.beginPath(); g.rect(l, 0, Math.max(0, end - l), h); g.clip();
  const line = (x, c, lw, a) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(0), Y(1)); x.path.forEach((v, i) => g.lineTo(X((i + 1) / x.path.length), Y(v))); g.stroke(); g.globalAlpha = 1; };
  const all = people.filter(Boolean), dim = hotLine >= 0;
  for (const x of all) if (x.top < TARGET) line(x, '#141412', 1.2, dim ? .1 : .26);
  for (const x of all) if (x.top >= TARGET) line(x, '#2F7A42', 3, dim ? .3 : 1);
  if (people[hotLine]) line(people[hotLine], people[hotLine].top >= TARGET ? '#2F7A42' : '#141412', 3.5, 1);
  g.restore();
  g.strokeStyle = '#355E3B'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(l, Y(20)); g.lineTo(w - r, Y(20)); g.stroke();
  g.strokeStyle = '#141412'; g.beginPath(); g.moveTo(l, Y(1)); g.lineTo(w - r, Y(1)); g.stroke();
  g.fillStyle = '#5B5953'; g.font = '17px Newsreader, serif'; g.fillText(L('first bet', 'prima scommessa'), l, h - 12); g.textAlign = 'right'; g.fillText(L('last bet', 'ultima scommessa'), w - r, h - 12);
}
const word = v => (v === 1 ? L('skilled', 'bravo') : v === -1 ? L('worse than luck', 'peggio del caso') : L('no verdict', 'nessun verdetto'));
function tip(el, i, x, y, w, h) {
  const p = people[i]; el.hidden = !p; if (!p) return;
  el.replaceChildren(...[L(`Trader ${i + 1}`, `Trader ${i + 1}`), L(`The dollar got as far as ${usd(p.top)}`, `Il dollaro è arrivato a ${usd(p.top)}`), L(`Old test: ${word(p.coin)}`, `Vecchio test: ${word(p.coin)}`), L(`Shadow: ${word(p.shadow)}`, `Ombra: ${word(p.shadow)}`)].map(s => Object.assign(document.createElement('div'), { textContent: s })));
  el.style.left = Math.max(8, Math.min(w - el.offsetWidth - 8, x + 18)) + 'px'; el.style.top = Math.max(8, Math.min(h - el.offsetHeight - 8, y - el.offsetHeight - 16)) + 'px';
}
{
  const cv = $('[data-paths]'), off = () => { hotLine = -1; $('[data-tip2]').hidden = true; paths(); };
  cv.addEventListener('pointermove', e => {
    if (!plot) return; const b = cv.getBoundingClientRect(), f = Math.min(.999, clamp01((e.clientX - b.left - plot.l) / (plot.w - plot.l - plot.r))), y = e.clientY - b.top;
    let best = -1, d = 36; people.forEach((x, i) => { if (!x) return; const q = Math.abs(plot.Y(x.path[Math.floor(f * x.path.length)]) - y); if (q < d) { d = q; best = i; } });
    if (best < 0) return off(); if (best !== hotLine) { hotLine = best; paths(); } tip($('[data-tip2]'), best, e.clientX - b.left, y, plot.w, plot.h);
  });
  cv.addEventListener('pointerleave', off);
}

// ---------- 100 coins, 38 or 1 lit ----------
const face = new Image(); face.src = '../assets/coin-obverse.webp'; face.onload = () => hundred();
let green = null;
function tinted() { // the same photographed coin, in green
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 63, 0, 7); g.clip(); g.drawImage(face, 0, 0, 128, 128); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#9fdcae'; g.fillRect(0, 0, 128, 128); return c;
}
function hundred() {
  if (!face.naturalWidth) return; green ??= tinted();
  for (const cv of $$('[data-hundred]')) { const n = +cv.dataset.hundred, w = cv.clientWidth, [g] = fit(cv, w), c = w / 10, r = c * .44;
    for (let i = 0; i < 100; i++) { const x = (i % 10 + .5) * c, y = ((i / 10 | 0) + .5) * c, on = i < n; g.save(); g.globalAlpha = on ? 1 : .26; g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(on ? green : face, x - r, y - r, 2 * r, 2 * r); g.restore(); } }
}

// ---------- scenes ----------
const light = () => document.documentElement.classList.add('is-lit');
// free space for the coins, between the heading and the buttons
const room = tall => [$('.game__head').offsetTop + $('.game__head').offsetHeight + (tall ? 14 : 100), $('.dock').offsetHeight + (tall ? 16 : 34)];
try { stage = createStage({ canvas: $('[data-stage]'), phone, reduced, room }); } catch { stage = flatStage({ canvas: $('[data-stage]'), room }); }
try { trick = createTrick({ canvas: $('[data-coins]'), phone }); } catch { trick = flatTrick({ canvas: $('[data-coins]') }, LOSE); }
const real = createReal($('[data-dots]'));
const play = $('[data-play]'), hero = $('[data-hero]'), game = $('[data-game]'), nav = $('[data-nav]'), trickS = $('[data-trick]'), realS = $('[data-real]');
const boards = $$('[data-board]'), steps = $$('[data-step]'), reals = $$('[data-r]'), labs = { up: $('[data-lab=up]'), down: $('[data-lab=down]'), ten: $('[data-lab=ten]'), paid: $('[data-lab=paid]'), sum: $('[data-lab=sum]') };
const along = el => { const r = el.getBoundingClientRect(); return { p: clamp01(-r.top / Math.max(1, r.height - innerHeight)), on: r.top < innerHeight && r.bottom > 0, top: r.top, bottom: r.bottom }; };
// one text at a time: visible in the middle of its turn, gone before the next one comes
const turn = (els, p) => els.forEach((e, k) => { const a = k === 0 ? 1 : smooth(k - .02, k + .16, p), b = k === els.length - 1 ? 1 : 1 - smooth(k + .8, k + .97, p), o = a * b; e.style.opacity = o; e.style.visibility = o < .01 ? 'hidden' : 'visible'; e.style.transform = `translateY(${(1 - a) * 26 - (1 - b) * 26}px)`; });
const place = (el, x, y, o = 1) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.opacity = o; };

let lenis = null;
if (!reduced && window.Lenis) lenis = new window.Lenis({ lerp: phone ? .1 : .085, wheelMultiplier: .9 });
function frame(ms) {
  lenis?.raf(ms); const t = ms / 1000, H = innerHeight, pl = along(play);
  if (pl.on) {
    const u = -pl.top / H, inG = smooth(.58, .84, u);
    hero.style.transform = `translateY(${-Math.max(0, u) * H * .95}px)`; hero.style.opacity = 1 - smooth(.1, .4, u); hero.inert = u > .5;
    game.style.opacity = inG; game.inert = inG < .5;
    if (stage) {
      stage.u = u; stage.frame(t); game.classList.toggle('is-tall', stage.tall);
      boards.forEach((b, k) => { const [x, y, w] = stage.anchor(k), wide = Math.max(w || 0, Math.min(400, innerWidth * .3)); b.style.width = w ? wide.toFixed(0) + 'px' : ''; place(b, w ? x - (wide - w) / 2 : x, w ? y - b.offsetHeight : y, smooth(.86, .99, u)); });
    }
  }
  if (!started && -pl.top / H > .86) start();
  const tr = along(trickS);
  if (tr.on && trick) {
    const p = tr.p * 5; trick.frame(p); turn(steps, Math.min(4.7, p));
    const [x1, y1] = trick.at(true), [x2, y2] = trick.at(false);
    labs.up.textContent = L('10 × $1 = $10', '10 × 1 $ = 10 $'); labs.down.textContent = L('20 × 25¢ = $5', '20 × 25 ¢ = 5 $');
    labs.paid.textContent = L('30 × 50¢ = $15 paid', '30 × 50 ¢ = 15 $ pagati'); labs.sum.textContent = L('$15 back, $15 paid', '15 $ tornati, 15 $ pagati');
    place(labs.paid, x1, y1 - 32, 1 - smooth(.7, .95, p)); place(labs.sum, $('.trick__scene').clientWidth - x2 - labs.sum.offsetWidth, y2 + 2, smooth(4.3, 4.6, p));
    labs.ten.textContent = L('10 wins out of 10', '10 vittorie su 10');
    const ten = smooth(3.05, 3.25, p) * (1 - smooth(3.8, 3.95, p)); place(labs.ten, x1, y1 - 32, ten); place(labs.up, x1, y1 - 32, smooth(2.2, 2.45, p) * (1 - smooth(2.7, 3, p) * (1 - smooth(4, 4.2, p)))); place(labs.down, x2, y2 + 2, smooth(1.2, 1.45, p) * (1 - smooth(2.9, 3.1, p) * (1 - smooth(4.1, 4.3, p))));
  }
  const ch = $('[data-paths]').getBoundingClientRect();
  if (ch.top < H && ch.bottom > 0 && !reduced) { const d = clamp01((H * .9 - ch.top) / (H * .75)); if (Math.abs(d - drawn) > .002) { drawn = d; paths(); } }
  const re = along(realS); if (re.on) { const p = re.p * 3; real.draw(p); turn(reals, Math.min(2.7, p)); }
  if (!reduced) for (const { el, scale } of guesses) { const r = scale.getBoundingClientRect(); if (r.top < H * 1.2 && r.bottom > -H * .2) { const d = 1 - smooth(.62, .94, r.top / H); el.style.setProperty('--d', d.toFixed(4)); el.classList.toggle('is-there', d > .97); } }
  const y = 37, dark = [play, realS, $('.foot')].some(e => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; }); nav.classList.toggle('is-dark', dark);
  requestAnimationFrame(frame);
}

// ---------- wiring ----------
$('[data-start]').addEventListener('click', () => { const y = innerHeight * 1.02; lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo(0, y); });
for (const input of $$('[data-s]')) input.addEventListener('input', () => { touched = true; S[input.dataset.s] = +input.value; start(); });
for (const b of $$('[data-p]')) b.addEventListener('click', () => { touched = true; Object.assign(S, PRESET[b.dataset.p]); start(); });
$('[data-good]').addEventListener('click', () => { touched = true; S.edge = S.edge ? 0 : 10; start(); });
$('[data-again]').addEventListener('click', () => { touched = true; seed = (Math.random() * 2 ** 32) >>> 0; start(); });
const sheet = $('[data-sheet]'), own = $('[data-own]'), open = on => { sheet.hidden = !on; own.setAttribute('aria-expanded', on); };
own.addEventListener('click', () => open(sheet.hidden));
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { open(false); own.focus(); } });
$('.play__stage').addEventListener('pointerdown', e => { if (!sheet.hidden && !e.target.closest('[data-sheet],[data-own]')) open(false); });
function point(e) {
  const b = play.firstElementChild.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!stage) return;
  stage.light(x / b.width * 2 - 1);
  const i = game.inert || e.target.closest('button,.sheet') || y > b.height - 170 ? -1 : stage.pick(x, y); hot = people[i] ? i : -1; stage.hot = hot; tip($('[data-tip]'), hot, x, y, b.width, b.height);
}
play.addEventListener('pointermove', point); play.addEventListener('pointerdown', point); play.addEventListener('pointerleave', () => { hot = -1; if (stage) stage.hot = -1; $('[data-tip]').hidden = true; });
$('[data-lang-toggle]').addEventListener('click', () => { lang = lang === 'it' ? 'en' : 'it'; const u = new URL(location); lang === 'it' ? u.searchParams.set('lang', 'it') : u.searchParams.delete('lang'); try { localStorage.setItem('lang', lang); } catch {} history.replaceState(null, '', u); setLang(); controls(); count(); words(started && people.every(Boolean)); paths(); stage.layout(); });
new ResizeObserver(() => { paths(); hundred(); }).observe($('main')); document.fonts?.ready.then(() => { paths(); stage.layout(); });
setLang(); controls(); words(false); hundred(); requestAnimationFrame(frame);
// the first frames are drawn behind the loading screen, then the lamps go on
const reveal = () => { light(); window.loading?.done(); };
ready().then(() => { stage.layout(); paths(); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(reveal))); });
