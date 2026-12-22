// One dark table, four pools of light, one object per phase: a coin on its edge, a bundle of a hundred
// notes, one note with its shadow, and a place where only the shadow is there. The scroll moves the camera.
import * as THREE from '../js/vendor/three.module.min.js';
import { coinKit, studio, makeRenderer, smooth, standingNote } from '../shadow/stage.js?v=20261222d';

const mix = (a, b, t) => a + (b - a) * t, INK = 0x030303, L = 3.5, Hn = L * 446 / 1024;
const A = new URL('../assets/', import.meta.url).href;
const rnd = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s) - .5; };

function bundle(phone) {
  const g = new THREE.Group(), N = 100, T = .0115, edge = document.createElement('canvas'); edge.width = 256; edge.height = 4;
  const c = edge.getContext('2d'); for (let i = 0; i < 256; i++) { const v = 205 + rnd(i, 1) * 34; c.fillStyle = `rgb(${v},${v - 6},${v - 24})`; c.fillRect(i, 0, 1, 4); }
  const side = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(edge), roughness: .9 });
  const face = new THREE.TextureLoader().load(A + (phone ? 'bill-front-1024.webp' : 'bill-front-2048.webp')); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8;
  const top = new THREE.MeshStandardMaterial({ map: face, roughness: .8 });
  const notes = new THREE.InstancedMesh(new THREE.BoxGeometry(L, T * .8, Hn), [side, side, top, side, side, side], N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // k 0: a strapped bundle; k 1: the strap is gone and the notes rise and open like a staircase, breathing
  const p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let was = -1;
  const spread = (k, t) => {
    if (k < .001 && was === 0) return; was = k < .001 ? 0 : k;
    for (let i = 0; i < N; i++) { const f = i / (N - 1); q.setFromEuler(e.set(0, rnd(i, 2) * .012 + k * f * (1 + .1 * Math.sin(t * 1.1 + f * 3)), 0)); m.compose(p.set(rnd(i, 3) * .035, T * (i + .5) * (1 + k * .75) + k * .03 * Math.sin(t * 1.7 + f * 6) * f, rnd(i, 4) * .03), q, one); notes.setMatrixAt(i, m); }
    notes.instanceMatrix.needsUpdate = true; const o = 1 - smooth(.02, .3, k); strap.visible = o > .01; strap.castShadow = o > .5; strap.material.forEach(x => { x.opacity = o; });
  };
  notes.castShadow = notes.receiveShadow = true; notes.frustumCulled = false;
  const s = document.createElement('canvas'); s.width = 256; s.height = 720; const x = s.getContext('2d'), tex = new THREE.CanvasTexture(s); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const paint = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#EDEBE3'; x.fillRect(0, 0, 256, 720); x.fillStyle = '#141412'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 104px "Geist Mono", monospace'; x.fillText('$100', 128, 360); tex.needsUpdate = true; };
  paint(); document.fonts?.load('400 104px "Geist Mono"').then(paint);
  const paper = new THREE.MeshStandardMaterial({ color: 0xe6e3da, roughness: .7, transparent: true }), strap = new THREE.Mesh(new THREE.BoxGeometry(.56, N * T + .02, Hn + .05), [paper, paper, new THREE.MeshStandardMaterial({ map: tex, roughness: .7, transparent: true }), paper, paper, paper]);
  strap.position.y = N * T / 2 + .004; strap.castShadow = strap.receiveShadow = true;
  spread(0, 0); g.userData.spread = spread;
  g.add(notes, strap); g.rotation.y = -.42; return g;
}

// nothing stands here yet: the shadow falls, and a dashed outline marks the place
function absent() {
  const g = new THREE.Group(), w = 2.9, h = 1.9, d = .12;
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); ghost.position.y = h / 2; ghost.castShadow = true;
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), new THREE.LineDashedMaterial({ color: 0xebe7db, dashSize: .09, gapSize: .08, transparent: true, opacity: .75 })); line.computeLineDistances(); line.position.set(0, h / 2, d / 2);
  g.add(ghost, line); g.rotation.y = -.2; return g;
}

export function createTable({ canvas, phone, reduced, room }) {
  const renderer = makeRenderer(canvas, phone, false), scene = new THREE.Scene(); renderer.shadowMap.autoUpdate = false;
  scene.background = new THREE.Color(INK); scene.fog = new THREE.Fog(INK, 40, 90);
  scene.environment = studio(renderer, 0x0a0a0a, [[6, 3, 0xffffff, -4, 6, 4], [4, 6, 0xd8dde6, 6, 2, -3], [4, 6, 0xf4efe4, -6, 2, -4]]); scene.environmentIntensity = .5;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1916, .16));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3c3b38, roughness: .95, metalness: 0, envMapIntensity: 0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);

  const R = 1.02, coin = coinKit(renderer, 1, .17, R, 2.4, .45), place = [new THREE.Group(), bundle(phone), standingNote(phone), absent()]; place[0].add(coin); place.forEach(o => scene.add(o));
  // each object keeps its own share of the room's light, so the ones you left behind go dark behind the words
  const mats = place.map(o => { const s = new Set(); o.traverse(n => { if (n.material) [].concat(n.material).forEach(x => s.add(x)); }); return [...s].map(x => { if (x.isMeshStandardMaterial) x.envMap = scene.environment; return [x, x.isLineDashedMaterial ? 'opacity' : 'envMapIntensity', x.isLineDashedMaterial ? .75 : .5]; }); });
  const hemi = scene.children.find(o => o.isHemisphereLight);
  const lamps = place.map((_, i) => { const s = new THREE.SpotLight(0xfff0d8, 6, 0, .36, .85, 0); s.castShadow = true; s.shadow.mapSize.set(phone ? 768 : 1536, phone ? 768 : 1536); s.shadow.bias = -.0006; s.shadow.normalBias = .02; s.shadow.radius = 4; scene.add(s, s.target); return s; });
  const FROM = [[-3.2, 6.2, 4.4], [-3.6, 6.2, 4.4], [-4.8, 3.9, 5], [-4.4, 4.4, 5]], SIZE = [[1.02, 2.04, .1, 0], [L / 2, 1.16, Hn / 2, -.42], [L / 2, Hn, .1, -.2], [1.45, 1.9, .06, -.2]], BIG = [2.5, 3.9, 3.7, 3.5], TOP = [1, .6, .75, .95];

  let W = 1, H = 1, tall = false, at = [], poses = [], u = 0, seen = -1, px = 0, sx = 0;
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight; tall = W / H < .9; renderer.setSize(W, H, false); camera.aspect = W / H;
    at = tall ? [0, 1, 2, 3].map(i => [0, i * 4.3 - 6.45]) : [0, 1, 2, 3].map(i => [i * 4.9 - 7.35, 0]);
    place.forEach((o, i) => o.position.set(at[i][0], 0, at[i][1]));
    lamps.forEach((s, i) => { s.position.set(at[i][0] + FROM[i][0], FROM[i][1], at[i][1] + FROM[i][2]); s.target.position.set(at[i][0], .25, at[i][1]); });
    const vf = Math.tan(Math.PI / 12), hf = vf * camera.aspect;
    // the whole table: four across, or four in a column with the names beside them
    const d0 = tall ? Math.max(8.9 * H / (H - room(0)) / vf, 3.9 / hf) : Math.max(10.1 / hf, 4.7 / vf), e0 = tall ? 1.12 : .34;
    poses = [{ t: [tall ? 1.75 : 0, tall ? 0 : .6, 0], d: d0, e: e0, ox: 0, oy: tall ? room(0) / H / 2 - .025 : .185 }];
    // one place at a time: beside the words, or above them
    at.forEach(([x, z], i) => poses.push({ t: [x, TOP[i], z], d: tall ? Math.max(BIG[i] * .62 / hf, TOP[i] * 1.25 * H / (room(i + 1) - 68) / vf) : Math.max(BIG[i] * 1.12 / hf, BIG[i] * .72 / vf), e: tall ? .36 : .3, ox: tall ? 0 : .2, oy: tall ? (68 + room(i + 1)) / 2 / H - .5 : .04 }));
    renderer.shadowMap.needsUpdate = true;
  }
  // the hand: a soft lamp that follows the pointer over the table
  const hand = new THREE.SpotLight(0xfff0d8, 0, 0, .2, 1, 0); if (!phone) scene.add(hand, hand.target);
  const spot = new THREE.Vector3(0, 0, 1), ray = new THREE.Vector3(); let handX = 0, handY = 0, handOn = 0, handTo = 0;
  // chosen: how much each object is the chosen one (light); act: how far its own gesture has gone
  const chosen = [0, 0, 0, 0], act = [0, 0, 0, 0]; let focus = -1, force = 1, last = 0, turn = 0, tossAt = -9, tossTurns = 0, door = 0, lean = 0, sway = 0;
  const toward = (x, to, rate, dt) => x + (to - x) * (1 - Math.exp(-dt * rate));
  layout(); new ResizeObserver(layout).observe(canvas);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    set u(x) { u = x; }, light(x, y, on) { px = x; handX = x; handY = y; handTo = on ? 1 : 0; },
    choose(i, f = 1) { focus = i; force = f; }, chosen: i => chosen[i], get tall() { return tall; },
    frame(t) {
      const k = Math.min(3, Math.floor(u)), f = smooth(.12, .88, u - k), a = poses[k], b = poses[Math.min(4, k + 1)], g = n => mix(a[n], b[n], f);
      const dt = Math.min(.12, Math.max(0, t - last)), over = 1 - smooth(.05, .45, u); last = t; sx += (px - sx) * .06;
      for (let i = 0; i < 4; i++) { chosen[i] = toward(chosen[i], i === focus ? force : 0, 5, dt); act[i] = toward(act[i], !reduced && i === focus ? 1 : 0, i === focus ? 3.2 : 4.5, dt); }
      const any = Math.max(...chosen) * over; lean = tall ? 0 : at.reduce((s, [x], i) => s + x * chosen[i], 0) * .03 * over;
      const d = g('d') * (1 - (tall ? 0 : .035) * any), el = g('e'), yaw = sx * .07; v.set(mix(a.t[0], b.t[0], f) + lean, mix(a.t[1], b.t[1], f), mix(a.t[2], b.t[2], f));
      camera.position.set(v.x + Math.sin(yaw) * Math.cos(el) * d, v.y + Math.sin(el) * d, v.z + Math.cos(yaw) * Math.cos(el) * d); camera.lookAt(v);
      camera.setViewOffset(W, H, -g('ox') * W, -g('oy') * H, W, H); camera.updateMatrixWorld();
      // the light follows: every lamp is on over the table, only one stays on up close
      lamps.forEach((s, i) => { const near = 1 - Math.min(1, Math.abs(u - (i + 1))); const on = Math.max(1 - smooth(.3, .72, u), smooth(.38, .85, near)); const lit = on * mix(1, mix(.13, 1.3, chosen[i]), any); s.intensity = 6 * lit; place[i].visible = on > .002; mats[i].forEach(([x, key, full]) => { x[key] = full * Math.min(on, lit * 1.3); }); });
      hemi.intensity = .16 * Math.max(1 - smooth(.3, .72, u), .12);
      if (!phone) {
        handOn = toward(handOn, handTo * over, 6, dt); hand.intensity = 2.6 * handOn;
        if (handOn > .01) { ray.set(handX, -handY, .5).unproject(camera).sub(camera.position); if (ray.y < -.001) { ray.multiplyScalar(-camera.position.y / ray.y).add(camera.position); spot.x = toward(spot.x, Math.max(-14, Math.min(14, ray.x)), 9, dt); spot.z = toward(spot.z, Math.max(-6, Math.min(5, ray.z)), 9, dt); } hand.target.position.copy(spot); hand.position.set(spot.x * .8, 9, spot.z + 5); }
      }
      // 1. a coin on its edge, still turning. Choose it and it is tossed: heads or tails, nobody knows before it lands
      if (focus === 0 && act[0] > .02 && act[0] < .5 && t - tossAt > 2.2 && !reduced) { tossAt = t; tossTurns = 4 + (Math.random() < .5 ? 1 : 0); }
      const c = Math.min(1, (t - tossAt) / 1.35), up = c < .8 ? 4 * (c / .8) * (1 - c / .8) : .07 * 4 * ((c - .8) / .2) * (1 - (c - .8) / .2);
      if (c >= 1 && tossTurns) { turn += tossTurns * Math.PI; tossTurns = 0; }
      qr.setFromEuler(e.set(Math.PI / 2, 0, 0)); const w = reduced ? .5 : t * .5, spin = 1 - Math.pow(1 - Math.min(1, c / .92), 2); q.setFromEuler(e.set(0, w - .38 * Math.sin(2 * w) + .25 + turn + tossTurns * Math.PI * spin, 0)).multiply(qr); m.compose(v.set(0, R + up * (tall ? .5 : 1.25), 0), q, one); coin.setMatrixAt(0, m); coin.instanceMatrix.needsUpdate = true;
      // 2. the bundle opens. 3. the lamp walks around the note, so its shadow sweeps the table
      place[1].userData.spread(act[1], t); sway = toward(sway, act[2] * (.75 * Math.sin(t * 1.15) + .25), 5, dt);
      const [fx, fy, fz] = FROM[2], cs = Math.cos(sway), sn = Math.sin(sway); lamps[2].position.set(at[2][0] + fx * cs + fz * sn, fy, at[2][1] - fx * sn + fz * cs); place[2].rotation.y = -.2 + sway * .25;
      // 4. what is not here yet turns, and only its shadow shows it
      door = focus === 3 && !reduced ? door + dt * 1.15 : toward(door, Math.round(door / Math.PI) * Math.PI, 3.5, dt); place[3].rotation.y = -.2 + door;
      if (u < 1.9 || Math.max(...act) > .002 || u !== seen) renderer.shadowMap.needsUpdate = true; seen = u;
      renderer.render(scene, camera);
    },
    // is this point of the screen on the object itself? (its box at rest, seen from the camera, plus a margin in pixels)
    hit(i, x, y, pad = 0) {
      const [w, h, d, r] = SIZE[i], [ax, az] = at[i], c = Math.cos(r), s = Math.sin(r); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let n = 0; n < 8; n++) { const bx = n & 1 ? w : -w, bz = n & 2 ? d : -d; v.set(ax + bx * c + bz * s, n & 4 ? h : 0, az - bx * s + bz * c).project(camera); const X = (v.x + 1) / 2 * W, Y = (1 - v.y) / 2 * H; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      return x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad;
    },
    // where the name of each phase goes on the table
    anchor(i) { const [x, z] = at[i]; v.set(x + (tall ? 2.55 : 0), 0, z + (tall ? -.6 : 1.75)).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; },
    layout,
  };
}
