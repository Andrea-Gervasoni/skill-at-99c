// The dark stage: a $1 note with a long shadow, then 200 real coins on the same floor.
// One camera, one floor, one renderer. The page tells it how far the scroll has gone and what each
// coin should say; nothing here knows about the statistics.
import * as THREE from '../js/vendor/three.module.min.js';

export const TINT = { none: 0xe4e1d8, up: 0x8fe8a4, down: 0xffa074, wait: 0x77746d };
const clamp01 = v => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const A = new URL('../assets/', import.meta.url).href;

// resolves when every picture of the scenes has arrived (or failed), at once if there are none
let busy = false; const waiting = [], M = THREE.DefaultLoadingManager;
M.onStart = () => { busy = true; }; M.onLoad = () => { busy = false; waiting.splice(0).forEach(f => f()); };
export const ready = () => Promise.allSettled([busy ? new Promise(f => waiting.push(f)) : 0, document.fonts.load('300 90px Newsreader')]);

// ---------- shared by both 3D scenes: the photographed coin of the main page ----------
export function coinKit(renderer, N, T = 0.09, R = 0.26, bump = 2, metal = .5) {
  const loader = new THREE.TextureLoader();
  const tex = (url, rot, color) => { const t = loader.load(A + url); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.center.set(.5, .5); t.rotation = rot; return t; };
  const face = (n, rot) => new THREE.MeshStandardMaterial({ map: tex(`coin-${n}.webp`, rot, true), bumpMap: tex(`coin-${n}-bump.webp`, rot), bumpScale: bump, metalness: metal, roughness: .42 });
  const rc = document.createElement('canvas'); rc.width = 512; rc.height = 8; const g = rc.getContext('2d');
  for (let i = 0; i < 512; i += 8) { g.fillStyle = '#fff'; g.fillRect(i, 0, 4, 8); g.fillStyle = '#000'; g.fillRect(i + 4, 0, 4, 8); }
  const reeds = new THREE.CanvasTexture(rc);
  const edge = new THREE.MeshStandardMaterial({ color: 0xbcbcbc, metalness: .8, roughness: .42, bumpMap: reeds, bumpScale: 1.5 });
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(R, R, T, 44), [edge, face('obverse', Math.PI / 2), face('reverse', -Math.PI / 2)], N);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const white = new THREE.Color(1, 1, 1); for (let i = 0; i < N; i++) mesh.setColorAt(i, white);
  return mesh;
}
export function studio(renderer, bg, lamps) {
  const s = new THREE.Scene(); s.background = new THREE.Color(bg);
  for (const [w, h, c, x, y, z] of lamps) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  return new THREE.PMREMGenerator(renderer).fromScene(s, .03).texture;
}
export function makeRenderer(canvas, phone, alpha) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha });
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.75 : 2));
  return r;
}

// a $1 note standing on its long edge, bent the way a real one has to be to stand
export function standingNote(phone) {
  const L = 3.5, Hn = L * 446 / 1024, seg = 60, note = new THREE.Group();
  const bend = z => { const g = new THREE.PlaneGeometry(L, Hn, seg, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (L / 2), v = p.getY(i) / Hn; p.setXYZ(i, Math.sin(u * 1.02) * L / 2 / 1.08, p.getY(i) + Hn / 2, z - .62 * Math.cos(u * 1.25) + .05 * Math.sin(u * 5 + v * 2) * (v + .5)); } g.computeVertexNormals(); return g; };
  const bill = new THREE.TextureLoader().load(A + (phone ? 'bill-front-1024.webp' : 'bill-front-2048.webp')); bill.colorSpace = THREE.SRGBColorSpace; bill.anisotropy = 8;
  const nrm = new THREE.TextureLoader().load(A + 'bill-normal-1024.webp');
  const front = new THREE.Mesh(bend(0), new THREE.MeshStandardMaterial({ map: bill, normalMap: nrm, normalScale: new THREE.Vector2(.5, .5), roughness: .8, side: THREE.FrontSide }));
  const back = new THREE.Mesh(bend(-.012), new THREE.MeshStandardMaterial({ color: 0xcfc8b4, roughness: .9, side: THREE.BackSide }));
  front.castShadow = back.castShadow = true; front.material.shadowSide = THREE.DoubleSide; note.add(front, back); note.rotation.y = -.2; return note;
}

export function createStage({ canvas, phone, reduced, room }) {
  const renderer = makeRenderer(canvas, phone, false), scene = new THREE.Scene(), INK = 0x0f0f0e;
  scene.background = new THREE.Color(INK); scene.fog = new THREE.Fog(INK, 16, 40);
  scene.environment = studio(renderer, 0x0a0a0a, [[6, 3, 0xffffff, -4, 6, 4], [4, 6, 0xd8dde6, 6, 2, -3], [4, 6, 0xf4efe4, -6, 2, -4]]);
  scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 90);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x3c3b38, roughness: .95, metalness: 0, envMapIntensity: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  scene.add(standingNote(phone));

  const spot = (c, i, ang, pen) => { const s = new THREE.SpotLight(c, i, 0, ang, pen, 0); s.castShadow = true; s.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .02; s.shadow.radius = 5; scene.add(s, s.target); return s; };
  const lamp = spot(0xfff0d8, 7, .42, .9); lamp.target.position.set(.4, .2, -.6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1916, .22));

  // ---------- the coins: 100 traders, twice, once per test ----------
  let BZ = -13; const N = 100, P = .64, coins = coinKit(renderer, 2 * N, .09, .27, phone ? .5 : 1, .3); scene.add(coins);
  const lamp2 = spot(0xfff8ee, 0, .5, .8);
  const st = Array.from({ length: 2 * N }, (_, i) => ({ c: new THREE.Color(TINT.wait), from: new THREE.Color(TINT.wait), to: new THREE.Color(TINT.wait), t0: -9, turns: 0, yaw: (hash(i, 3) - .5) * .7, x: 0, z: 0 }));
  let W = 1, H = 1, tall = false, boards = [], hot = -1;
  const pose = { a: null, b: null };
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight; tall = W / H < .85; BZ = tall ? -21 : -13; renderer.setSize(W, H, false); camera.aspect = W / H;
    boards = tall ? [{ x: -1.75, z: BZ - 3.6 }, { x: -1.75, z: BZ + 3.6 }] : [{ x: -4.35, z: BZ }, { x: 4.35, z: BZ }];
    st.forEach((s, i) => { const b = boards[i < N ? 0 : 1], k = i % N; s.x = b.x + (k % 10 - 4.5) * P; s.z = b.z + (Math.floor(k / 10) - 4.5) * P; });
    const vf = Math.tan(THREE.MathUtils.degToRad(15)), hf = vf * camera.aspect;
    // first pose: the note, low in the frame, its shadow running away from it
    const d1 = Math.max((tall ? 2.35 : 3.5) / hf, 3.0 / vf);
    pose.d = d1; pose.a = { p: [0, .28 * d1, .96 * d1], t: [tall ? 0 : .15, tall ? .9 : .95, 0], off: tall ? .13 : .175 };
    // second pose: both boards between the heading and the buttons
    const [top, bot] = room(tall), el = tall ? 1.2 : .98, free = Math.max(160, H - top - bot);
    const hh = tall ? 7.05 : 3.2, hw = tall ? 4.85 : 8.1;
    const d2 = Math.max(hw / hf, (hh * Math.sin(el)) / (vf * free / H)) + (tall ? 1.5 : 1.8);
    pose.b = { p: [0, Math.sin(el) * d2, BZ + Math.cos(el) * d2], t: [0, 0, BZ], off: ((top + free / 2) / H - .5) };
    lamp2.position.set(-9, 14, BZ + 2); lamp2.target.position.set(0, 0, BZ); lamp2.angle = tall ? .62 : .62;
  }
  layout(); new ResizeObserver(layout).observe(canvas);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const light = { x: 0, tx: 0 };
  let u = 0, now = 0;
  function frame(t) {
    now = t; const k = smooth(.08, .98, u), a = pose.a, b = pose.b;
    light.x += (light.tx - light.x) * .05;
    const sway = reduced ? 0 : Math.sin(t * .35) * .5, lx = -4.6 + sway + light.x * 3.4;
    lamp.position.set(lx, 3.1, 5.4 - Math.abs(light.x) * .8); lamp.intensity = 7 * (1 - smooth(.45, .85, k)); lamp2.intensity = 5.4 * smooth(.12, .7, k); lamp.castShadow = k < .95; lamp2.castShadow = k > .2;
    const fg = smooth(0, .4, k); scene.fog.near = mix(pose.d * 1.02, 60, fg); scene.fog.far = mix(pose.d * 1.02 + 9, 140, fg); scene.environmentIntensity = mix(.5, 2.1, k);
    const rise = Math.sin(k * Math.PI) * 2.2;
    camera.position.set(mix(a.p[0], b.p[0], k), mix(a.p[1], b.p[1], k) + rise, mix(a.p[2], b.p[2], k));
    v.set(mix(a.t[0], b.t[0], k), mix(a.t[1], b.t[1], k), mix(a.t[2], b.t[2], k)); camera.lookAt(v);
    camera.setViewOffset(W, H, 0, -mix(a.off, b.off, k) * H, W, H); camera.updateMatrixWorld();
    for (let i = 0; i < 2 * N; i++) {
      const s = st[i], f = clamp01((t - s.t0) / .62), z = f < 1 ? Math.sin(f * Math.PI) : 0;
      if (f >= .5) s.c.copy(s.to); else s.c.copy(s.from);
      e.set((s.turns - 1 + (f < 1 ? f * f * (3 - 2 * f) : 1)) * Math.PI, 0, 0); q.setFromEuler(e); e.set(0, s.yaw, 0); q.premultiply(q2.setFromEuler(e));
      const h = i % N === hot ? .28 : 0; s.h = (s.h || 0) + (h - (s.h || 0)) * .2;
      m.compose(v.set(s.x, .05 + z * .85 + s.h, s.z), q, one); coins.setMatrixAt(i, m); coins.setColorAt(i, col.copy(s.c));
    }
    coins.instanceMatrix.needsUpdate = true; coins.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }
  const project = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  return {
    frame, layout, set u(x) { u = x; }, light: x => { light.tx = x; }, get tall() { return tall; },
    flip(board, i, tint, delay = 0) { const s = st[board * N + i], c = new THREE.Color(TINT[tint]); s.from.copy(s.c); s.to.copy(c); s.t0 = reduced ? -9 : now + delay; s.turns++; },
    set hot(i) { hot = i; },
    // where the page should hang the label of each board
    anchor(k) { const b = boards[k]; if (tall) return project(b.x + 5.4 * P, 0, b.z - 4.7 * P); const [x, y] = project(b.x - 4.9 * P, 0, b.z - 5.2 * P), [x2] = project(b.x + 4.9 * P, 0, b.z - 5.2 * P); return [x, y, x2 - x]; },
    pick(x, y) {
      ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); if (!ray.ray.intersectPlane(plane, v)) return -1;
      for (const b of boards) { const c = Math.round((v.x - b.x) / P + 4.5), r = Math.round((v.z - b.z) / P + 4.5); if (c >= 0 && c < 10 && r >= 0 && r < 10) return r * 10 + c; }
      return -1;
    },
    get stats() { return renderer.info.render; },
  };
}
