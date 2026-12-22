// 13,434 real accounts, one dot each. Counts from iterate/RESULTS_SHADOW.md in the research repository.
export const REAL = { all: 13434, beats: 272, loses: 142 };
const ease = x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export function createReal(canvas) {
  const g = canvas.getContext('2d'), N = REAL.all;
  // a fixed shuffle: which cell each verdict starts from
  const cell = Uint16Array.from({ length: N }, (_, i) => i); let s = 20261221;
  for (let i = N - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1), t = cell[i]; cell[i] = cell[j]; cell[j] = t; }
  let W = 0, H = 0, r = 1, cols = 1, c = 1, last = -1;
  const size = () => { r = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * r; canvas.height = H * r; cols = Math.max(1, Math.ceil(Math.sqrt(N * W / H))); while (Math.ceil(N / cols) * (W / cols) > H) cols++; c = W / cols; last = -1; };
  size(); new ResizeObserver(() => { const p = last; size(); draw(p < 0 ? 0 : p); }).observe(canvas);
  function draw(p) { // 0..3: all alike, the verdicts light up, the verdicts gather
    if (p === last || !W) return; last = p;
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
    const on = ease((p - .8) / .45), mv = ease((p - 1.55) / .75), back = ease((p - 2.1) / .4), d = c * .58, R = REAL.beats + REAL.loses;
    g.fillStyle = `rgba(233,229,216,${.78 - .56 * on + .34 * back})`;
    for (let i = R; i < N; i++) { // the rest slides into the cells that the verdicts leave
      const a = cell[i], x0 = a % cols, y0 = (a / cols) | 0, x1 = i % cols, y1 = (i / cols) | 0;
      g.fillRect((x0 + (x1 - x0) * mv) * c + (c - d) / 2, (y0 + (y1 - y0) * mv) * c + (c - d) / 2, d, d);
    }
    for (let i = 0; i < R; i++) {
      const a = cell[i], x0 = a % cols, y0 = (a / cols) | 0, x1 = i % cols, y1 = (i / cols) | 0, up = i < REAL.beats, big = d * (1 + on * .55);
      g.fillStyle = on < .02 ? 'rgba(233,229,216,.78)' : up ? '#7fd08f' : '#ee7a45';
      g.fillRect((x0 + (x1 - x0) * mv) * c + (c - big) / 2, (y0 + (y1 - y0) * mv) * c + (c - big) / 2, big, big);
    }
  }
  return { draw };
}
