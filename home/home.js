import { createTable } from './table.js?v=20261222f';
import { smooth, ready } from '../shadow/stage.js?v=20261222f';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(hover: none) and (pointer: coarse)').matches;

// ---------- language ----------
const IT = {
  title: 'Bravura o fortuna?', dek: 'Una domanda sui trader, seguita in quattro fasi.', p1: 'Learn', p2: 'Build', p3: 'Iterate', p4: 'Create',
  n1: 'due articoli', n2: 'il primo test', n3: 'il nuovo test', n4: 'Fluke',
  h1: 'Quasi tutti i vincenti hanno avuto fortuna', d1: 'Ho studiato le ricerche sulla bravura nel trading e ho scritto due articoli. Il primo parla di AI che fanno trading, il secondo di Polymarket, un sito dove si scommette su eventi reali.',
  h2: 'Skill at 99¢', d2: 'Ho ricostruito un test di bravura preso da un articolo scientifico del 2026. Su 702 conti che pagano 99 centesimi o più per vincere 1 $, ne ha chiamati bravi 613.',
  h3: 'Prova a ingannare l’ombra', d3: 'La mia prima riparazione si ingannava vendendo presto le scommesse che perdono. Il nuovo test copia ogni trader con un dollaro, e puoi provare a farlo sbagliare.',
  h4: 'Fluke', d4: 'L’ultima fase è un progetto separato che parte da qui e avrà un sito suo. Ci sto lavorando adesso.',
  m1: 'Che cosa dice la ricerca sulla fortuna, in due articoli.', m2: 'Un test di bravura del 2026, ricostruito da zero.', m3: 'Un test migliore. Puoi provare a farlo sbagliare.', m4: 'L’ultima fase, con un sito suo. Ci sto lavorando.', hint: 'Scegli una fase, oppure scorri',
  open: 'Apri il sito', read: 'Leggi l’articolo', code: 'Guarda il codice',
  foot1: 'Ricerca e siti di Andrea Gervasoni, studente a Bergamo e in The Knowledge Society (TKS), 2026. Non è un consiglio di investimento.',
  foot2: 'Banconota da 1 $: scansione di pubblico dominio, Wikimedia Commons, un solo lato, a scopo educativo. Non ha corso legale. Moneta di Traiano: foto di Classical Numismatic Group, CC BY-SA 2.5, via Wikimedia Commons, in scala di grigi. three.js e Lenis: MIT.',
};
const EN = Object.fromEntries($$('[data-t]').map(e => [e.dataset.t, e.textContent]));
const kept = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
let lang = (new URLSearchParams(location.search).get('lang') || kept()) === 'it' ? 'it' : 'en';
function setLang() {
  document.documentElement.lang = lang; document.title = lang === 'it' ? 'Bravura o fortuna?' : 'Skill or luck?';
  for (const e of $$('[data-t]')) e.textContent = (lang === 'it' ? IT : EN)[e.dataset.t];
  table?.layout(); fitTitles();
  for (const a of $$('[data-site]')) a.href = a.dataset.site + (lang === 'it' ? '?lang=it' : '');
  const b = $('[data-lang-toggle]'); b.textContent = lang === 'it' ? 'EN' : 'IT'; b.setAttribute('aria-label', lang === 'it' ? 'English' : 'Italiano');
}

// the big title becomes the title of the phase you point at: each one is set as large as the line allows
const alts = $$('[data-alt]'), h1 = $('.hero h1');
function fitTitles() {
  if (!document.documentElement.classList.contains('is-live')) return;
  const base = parseFloat(getComputedStyle(h1).fontSize), room = h1.clientWidth;
  for (const a of alts.slice(0, 4)) { const i = a.querySelector('i'); a.style.fontSize = base + 'px'; const w = i.offsetWidth; a.style.fontSize = Math.min(base, base * room / Math.max(1, w)).toFixed(1) + 'px'; }
}

// ---------- the table ----------
// on a phone the objects take the space the words leave free: under the title, or above each chapter
const room = i => i ? innerHeight - $$('[data-ch]')[i - 1].offsetHeight - 26 : $('[data-hero]').offsetHeight;
let table = null; try { if (window.loading?.late) throw 0; /* the plain page is already on screen: leave it as it is */ document.documentElement.classList.add('is-live'); document.documentElement.classList.toggle('is-tall', innerWidth / innerHeight < .9); table = createTable({ canvas: $('[data-table]'), phone, reduced, room }); document.fonts.ready.then(() => { table.layout(); fitTitles(); }); } catch { document.documentElement.classList.remove('is-live', 'is-tall'); /* the page stays a plain list of four phases */ }
const story = $('[data-story]'), names = $$('[data-name]'), chapters = $$('[data-ch]'), dots = $$('[data-go]'), hero = $('[data-hero]'), stage = $('.stage'), hint = $('[data-hint]');
const STEP = 1.15; // screens of scroll for each phase
let lenis = null, sizeKey = '';
if (table && !reduced && window.Lenis) lenis = new window.Lenis({ lerp: phone ? .1 : .085, wheelMultiplier: .9 });

// ---------- choosing: point at an object, reach it with Tab or the arrows, or just watch the light go round ----------
const mouse = { x: 0, y: 0, on: false, at: 0 }; let key = -1, press = -1, sel = -1, idle = 1200, said = -2, cursor = '';
// with the mouse, a phase answers only when the pointer is on its object or on its name, and rests there a moment;
// once chosen it keeps a small margin, so it does not flicker at the edge or while the object moves
const WAIT = 130, LEAVE = 180; let held = -1, asked = -1, since = 0;
const onName = (i, x, y, pad) => { const r = names[i].getBoundingClientRect(); return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad; };
const touches = (i, pad, named) => table.hit(i, mouse.x, mouse.y, pad) || (named && onName(i, mouse.x, mouse.y, pad));
function rest(want, ms) {
  if (want !== asked) { asked = want; since = ms; }
  if (want !== held && ms - since > (want < 0 ? LEAVE : WAIT)) held = want;
  return held;
}
function pointed(over, n, near) {
  if (!mouse.on) return -1;
  if (!over) return near && n && touches(n - 1, held === n - 1 ? 18 : 0, false) ? n - 1 : -1;
  if (held >= 0 && touches(held, 16, true)) return held;
  return names.findIndex((_, i) => touches(i, 0, true));
}
function zone(x, y) { // for a finger: the nearest phase, with no need to be precise
  const top = hero.offsetHeight * (table.tall ? .96 : .8); if (y < top || y > innerHeight) return -1;
  if (!table.tall) return Math.min(3, Math.floor(x / innerWidth * 4));
  let best = -1, d = 1e9; for (let i = 0; i < 4; i++) { const q = Math.abs(table.anchor(i)[1] - y); if (q < d) { d = q; best = i; } } return best;
}
function choose(u, ms) {
  const over = u < .3, n = Math.round(u);
  sel = rest(pointed(over, n, Math.abs(u - n) < .25), ms);
  if (over && sel < 0) sel = key >= 0 ? key : press;
  if (!over) press = -1;
  if (sel >= 0 || u > .15) idle = ms + 1800; else if (mouse.on && ms - mouse.at < 100) idle = Math.max(idle, ms + 4000); // while the hand is moving, the light does not wander on its own
  const tour = sel < 0 && !reduced && ms > idle ? Math.floor((ms - idle) / 3000) % 4 : -1;
  table.choose(sel >= 0 ? sel : tour, sel >= 0 ? 1 : .8);
  const s = over && !table.tall ? sel : -1;
  if (s !== said) { said = s; hero.classList.toggle('is-swapped', s >= 0); alts.forEach((a, i) => a.classList.toggle('is-on', i % 4 === s)); }
  const c = over && asked >= 0 && mouse.on ? 'pointer' : ''; if (c !== cursor) stage.style.cursor = cursor = c;
}

function go(n, instant) {
  const y = table ? story.offsetTop + n * STEP * innerHeight : n ? chapters[n - 1].offsetTop - 80 : 0;
  if (lenis && !instant) lenis.scrollTo(y, { duration: Math.min(2.4, 1.2 + Math.abs(y - scrollY) / innerHeight * .25) }); else if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y);
}
const show = (el, o, y) => { el.style.opacity = o; el.style.visibility = o < .01 ? 'hidden' : 'visible'; el.style.transform = `translateY(${y.toFixed(1)}px)`; };
function frame(ms) {
  lenis?.raf(ms);
  const top = story.getBoundingClientRect().top, H = innerHeight, u = Math.min(4, Math.max(0, -top / (H * STEP)));
  if (story.getBoundingClientRect().bottom > 0) {
    table.u = u; choose(u, ms); table.frame(ms / 1000);
    const size = innerWidth + 'x' + H; if (size !== sizeKey) { sizeKey = size; fitTitles(); document.documentElement.classList.toggle('is-tall', table.tall); }
    const o = 1 - smooth(.06, .3, u); show(hero, o, -u * 90); show(hint, 1 - smooth(.02, .16, u), 0);
    const lit = Math.max(...names.map((_, i) => table.chosen(i)));
    names.forEach((a, i) => { const [x, y] = table.anchor(i); a.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` + (table.tall ? ' translateY(-50%)' : ' translateX(-50%)') + ` scale(${(1 + .16 * table.chosen(i)).toFixed(3)})`; a.style.opacity = o * (1 - .34 * lit * (1 - table.chosen(i) / Math.max(.01, lit))); a.style.visibility = o < .01 ? 'hidden' : 'visible'; });
    chapters.forEach((c, i) => { const q = u - (i + 1), a = smooth(-.34, -.08, q), b = i === 3 ? 1 : 1 - smooth(.1, .32, q); show(c, a * b, (1 - a) * 34 - (1 - b) * 34); });
  }
  const now = Math.round(u); dots.forEach(d => { const on = +d.dataset.go === now; if (d.classList.contains('is-on') !== on) { d.classList.toggle('is-on', on); on ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'); } });
  requestAnimationFrame(frame);
}
for (const a of $$('[data-go],[data-name]')) a.addEventListener('click', e => { e.preventDefault(); go(+(a.dataset.go ?? a.dataset.name)); });
const point = e => { if (e.pointerType !== 'mouse') return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = performance.now(); mouse.on = !e.target.closest?.('.nav,.foot'); table?.light(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1, mouse.on); };
addEventListener('pointermove', point); document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; table?.light(0, 0, false); });
if (table) {
  const over = () => scrollY < STEP * innerHeight * .3;
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && over()) press = zone(e.clientX, e.clientY); });
  stage.addEventListener('pointercancel', () => { press = -1; });
  stage.addEventListener('click', e => { if (e.target.closest('a,button') || !over()) return; const i = e.pointerType === 'mouse' ? names.findIndex((_, k) => touches(k, k === held ? 16 : 0, true)) : zone(e.clientX, e.clientY); if (i >= 0) go(i + 1); });
  names.forEach((a, i) => { a.addEventListener('focus', () => { if (a.matches(':focus-visible')) key = i; }); a.addEventListener('blur', () => { key = -1; }); a.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); names[(i + d + 4) % 4].focus(); } }); });
}
$('[data-lang-toggle]').addEventListener('click', () => { lang = lang === 'it' ? 'en' : 'it'; try { localStorage.setItem('lang', lang); } catch {} const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(null, '', u); setLang(); });
setLang(); if (table) requestAnimationFrame(frame);
// the lamps go on when everything is in place; the first frames are drawn behind the loading screen
const reveal = () => { idle = performance.now() + 1500; document.documentElement.classList.add('is-lit'); window.loading?.done(); };
if (table) ready().then(() => { table.layout(); fitTitles(); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(reveal))); }); else reveal();
const open = () => { const n = ['', '#learn', '#build', '#iterate', '#create'].indexOf(location.hash); if (n > 0) go(n, true); };
if ('scrollRestoration' in history && location.hash) history.scrollRestoration = 'manual';
addEventListener('hashchange', open); requestAnimationFrame(() => requestAnimationFrame(open));
