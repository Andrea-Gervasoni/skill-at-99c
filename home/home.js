import { createTable } from './table.js?v=20261222b';
import { smooth } from '../shadow/stage.js?v=20261222b';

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
  table?.layout();
  for (const a of $$('[data-site]')) a.href = a.dataset.site + (lang === 'it' ? '?lang=it' : '');
  const b = $('[data-lang-toggle]'); b.textContent = lang === 'it' ? 'EN' : 'IT'; b.setAttribute('aria-label', lang === 'it' ? 'English' : 'Italiano');
}

// ---------- the table ----------
// on a phone the objects take the space the words leave free: under the title, or above each chapter
const room = i => i ? innerHeight - $$('[data-ch]')[i - 1].offsetHeight - 26 : $('[data-hero]').offsetHeight;
let table = null; try { document.documentElement.classList.add('is-live'); document.documentElement.classList.toggle('is-tall', innerWidth / innerHeight < .9); table = createTable({ canvas: $('[data-table]'), phone, reduced, room }); document.fonts.ready.then(() => table.layout()); } catch { document.documentElement.classList.remove('is-live', 'is-tall'); /* the page stays a plain list of four phases */ }
const story = $('[data-story]'), names = $$('[data-name]'), chapters = $$('[data-ch]'), dots = $$('[data-go]'), hero = $('[data-hero]');
const STEP = 1.15; // screens of scroll for each phase
let lenis = null, sizeKey = '';
if (table && !reduced && window.Lenis) lenis = new window.Lenis({ lerp: phone ? .1 : .085, wheelMultiplier: .9 });

function go(n, instant) {
  const y = table ? story.offsetTop + n * STEP * innerHeight : n ? chapters[n - 1].offsetTop - 80 : 0;
  if (lenis && !instant) lenis.scrollTo(y, { duration: Math.min(2.4, 1.2 + Math.abs(y - scrollY) / innerHeight * .25) }); else if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y);
}
const show = (el, o, y) => { el.style.opacity = o; el.style.visibility = o < .01 ? 'hidden' : 'visible'; el.style.transform = `translateY(${y.toFixed(1)}px)`; };
function frame(ms) {
  lenis?.raf(ms);
  const top = story.getBoundingClientRect().top, H = innerHeight, u = Math.min(4, Math.max(0, -top / (H * STEP)));
  if (story.getBoundingClientRect().bottom > 0) {
    table.u = u; table.frame(ms / 1000);
    const key = innerWidth + 'x' + H; if (key !== sizeKey) { sizeKey = key; document.documentElement.classList.toggle('is-tall', table.tall); }
    const o = 1 - smooth(.06, .3, u); show(hero, o, -u * 90);
    names.forEach((a, i) => { const [x, y] = table.anchor(i); a.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` + (table.tall ? ' translateY(-50%)' : ' translateX(-50%)'); a.style.opacity = o; a.style.visibility = o < .01 ? 'hidden' : 'visible'; });
    chapters.forEach((c, i) => { const q = u - (i + 1), a = smooth(-.34, -.08, q), b = i === 3 ? 1 : 1 - smooth(.1, .32, q); show(c, a * b, (1 - a) * 34 - (1 - b) * 34); });
  }
  const now = Math.round(u); dots.forEach(d => { const on = +d.dataset.go === now; if (d.classList.contains('is-on') !== on) { d.classList.toggle('is-on', on); on ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'); } });
  if (ms > 300) document.documentElement.classList.add('is-lit');
  requestAnimationFrame(frame);
}
for (const a of $$('[data-go],[data-name]')) a.addEventListener('click', e => { e.preventDefault(); go(+(a.dataset.go ?? a.dataset.name)); });
addEventListener('pointermove', e => table?.light(e.clientX / innerWidth * 2 - 1));
$('[data-lang-toggle]').addEventListener('click', () => { lang = lang === 'it' ? 'en' : 'it'; try { localStorage.setItem('lang', lang); } catch {} const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(null, '', u); setLang(); });
setLang(); if (table) requestAnimationFrame(frame);
const open = () => { const n = ['', '#learn', '#build', '#iterate', '#create'].indexOf(location.hash); if (n > 0) go(n, true); };
if ('scrollRestoration' in history && location.hash) history.scrollRestoration = 'manual';
addEventListener('hashchange', open); requestAnimationFrame(() => requestAnimationFrame(open));
