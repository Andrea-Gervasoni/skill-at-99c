// The same two scenes as plain circles, for browsers without WebGL. Same calls, same numbers, no 3D.
import { smooth } from './stage.js?v=20261222d';
const mix = (a, b, t) => a + (b - a) * t;
const DARK = { none: '#cfccc3', up: '#7FD08F', down: '#EE7A45', wait: '#4a4844' }, PAPER = { none: '#8f8c85', up: '#355E3B', down: '#B4532A' };
function surface(cv) {
  // a canvas that already failed to give a 3D context is replaced, so that it can still give a 2D one
  const c = cv.cloneNode(false); cv.replaceWith(c); const g = c.getContext('2d'); let W = 1, H = 1;
  const size = () => { const r = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * r); c.height = Math.round(H * r); g.setTransform(r, 0, 0, r, 0, 0); };
  size(); new ResizeObserver(size).observe(c);
  return { get W() { return W; }, get H() { return H; }, clear: () => g.clearRect(0, 0, W, H), dot(x, y, r, color) { if (r <= 0) return; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
}

export function flatStage({ canvas, room }) {
  const s = surface(canvas), tint = Array(200).fill('wait'); let u = 0, hot = -1;
  const box = () => {
    const { W, H } = s, tall = W / H < .85, [top, bot] = room(tall), free = H - top - bot;
    const c = tall ? Math.min((free - 24) / 20, W * .6 / 10) : Math.min(free / 10, W * .36 / 10);
    return { tall, c, at: tall ? [[20, top], [20, top + 10 * c + 24]] : [[W * .27 - 5 * c, top], [W * .73 - 5 * c, top]] };
  };
  return {
    layout() {}, set u(x) { u = x; }, set hot(i) { hot = i; }, get tall() { return box().tall; }, light() {},
    flip(b, i, k) { tint[b * 100 + i] = k; },
    frame() { const { c, at } = box(), a = smooth(.6, .98, u); s.clear(); if (a) tint.forEach((k, i) => { const [x, y] = at[i / 100 | 0], j = i % 100; s.dot(x + (j % 10 + .5) * c, y + ((j / 10 | 0) + .5) * c, c * (j === hot ? .47 : .4) * a, DARK[k]); }); },
    anchor(k) { const { tall, c, at } = box(), [x, y] = at[k]; return tall ? [x + 10 * c + 14, y] : [x, y - 12, 10 * c]; },
    pick(x, y) { const { c, at } = box(); for (const [bx, by] of at) { const q = Math.floor((x - bx) / c), r = Math.floor((y - by) / c); if (q >= 0 && q < 10 && r >= 0 && r < 10) return r * 10 + q; } return -1; },
  };
}

export function flatTrick({ canvas }, LOSE) {
  const s = surface(canvas); let a = 0, b = 0;
  const set = Array.from({ length: 30 }, (_, i) => { const lose = LOSE.has(i); return { lose, n: lose ? a++ : b++ }; });
  const box = () => { const { W, H } = s, cols = W / H < 1.35 ? 5 : 10, rows = 30 / cols, c = Math.min((W - 40) / cols, (H - 130) / (rows + 1)); return { cols, rows, c, x: (W - cols * c) / 2, y: (H - (rows + 1) * c) / 2 }; };
  return {
    frame(p) {
      const { cols, c, x, y } = box(), hide = smooth(2.9, 3.3, p) * (1 - smooth(3.9, 4.3, p)), go = smooth(.85, 1.3, p), win = smooth(1.88, 2.3, p); s.clear();
      set.forEach((k, i) => { const cx = mix(i % cols, k.n % cols, go) + .5, cy = mix((i / cols | 0) + .5, k.lose ? (k.n / cols | 0) + 10 / cols + 1 : k.n / cols | 0, go) + .5; s.dot(x + cx * c, y + cy * c, c * .4 * (k.lose ? 1 - hide : 1), (k.lose ? go : win) < .5 ? PAPER.none : PAPER[k.lose ? 'down' : 'up']); });
    },
    at(top) { const { rows, c, x, y } = box(); return [x + c * .1, top ? y : y + (rows + 1) * c + 4]; },
  };
}
