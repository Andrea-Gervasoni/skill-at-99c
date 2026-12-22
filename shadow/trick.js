// Thirty bets at 50 cents, one trader, no skill: what the weighted coin sees and what the shadow sees.
// The arithmetic is exact at fair prices: from 50 cents a price falls to 25 before it reaches $1 two times
// in three, so 20 bets are sold at 25 cents ($5) and 10 pay $1 ($10). Paid 30 x 50 cents = $15.
// Every pose is a function of the scroll, so it runs backwards as well as forwards.
import * as THREE from '../js/vendor/three.module.min.js';
import { coinKit, studio, makeRenderer, smooth } from './stage.js?v=20261222e';

export const LOSE = new Set([1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 15, 16, 17, 19, 21, 22, 24, 25, 27, 28]);
export function createTrick({ canvas, phone }) {
  const renderer = makeRenderer(canvas, phone, true); renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 80);
  scene.environment = studio(renderer, 0xd9d5cb, [[8, 3, 0xffffff, -3, 6, 4], [3, 7, 0xfff6e6, 6, 1, 3], [8, 3, 0xc9d3c6, 0, -4, 4]]);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d3c6, .5));
  const key = new THREE.DirectionalLight(0xfffaf0, 2.2); key.position.set(-5, 7, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); key.shadow.radius = 4; key.shadow.bias = -.0004; scene.add(key);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .2 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const N = 30, coins = coinKit(renderer, N, .13, .36, 1.6, .4); scene.add(coins);
  const PX = .88, C = { silver: new THREE.Color(0xf2f2f2), up: new THREE.Color(0x8fd49d), down: new THREE.Color(0xf59468) };
  let a = 0, b = 0, cols = 10;
  const set = Array.from({ length: N }, (_, i) => { const lose = LOSE.has(i); return { lose, n: lose ? a++ : b++ }; });
  // ten across on a wide scene, five on a narrow one: winners on top, a gap, then the bets sold early
  const deal = () => { const rows = N / cols, win = 10 / cols, mid = (rows - 1) / 2; set.forEach((k, i) => { k.x0 = (i % cols - (cols - 1) / 2) * PX; k.z0 = (Math.floor(i / cols) - mid) * PX; k.x1 = (k.n % cols - (cols - 1) / 2) * PX; k.z1 = (Math.floor(k.n / cols) + (k.lose ? win : 0) - mid) * PX + (k.lose ? .45 : -.45); }); };
  let W = 1, H = 1;
  const layout = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); const vf = Math.tan(THREE.MathUtils.degToRad(13)), d = (cols = W / H < 1.35 ? 5 : 10, deal(), Math.max((cols * PX / 2 + .6) / (vf * camera.aspect), (cols === 5 ? 3.55 : 2.9) / vf)); camera.position.set(0, Math.sin(.95) * d, Math.cos(.95) * d); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); };
  layout(); new ResizeObserver(layout).observe(canvas);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  return {
    // p runs 0..5: all bets, losers sold, winners paid, what the coin sees, what the shadow sees
    frame(p) {
      const hide = smooth(2.9, 3.3, p) * (1 - smooth(3.9, 4.3, p));
      set.forEach((k, i) => {
        const w = (k.n % 10) * .016, go = smooth(.85 + w, 1.2 + w, p), win = smooth(1.88 + w, 2.2 + w, p), turn = k.lose ? go : win;
        const x = k.x0 + (k.x1 - k.x0) * go, z = k.z0 + (k.z1 - k.z0) * go, lift = Math.sin(turn * Math.PI) * .7;
        e.set(turn * Math.PI, 0, 0); q.setFromEuler(e); e.set(0, ((i * 7) % 5 - 2) * .1, 0); q.premultiply(q2.setFromEuler(e));
        const size = k.lose ? 1 - hide : 1;
        m.compose(v.set(x, .065 + lift, z), q, s.setScalar(Math.max(.0001, size))); coins.setMatrixAt(i, m);
        coins.setColorAt(i, c.copy(turn < .5 ? C.silver : k.lose ? C.down : C.up));
      });
      coins.instanceMatrix.needsUpdate = true; coins.instanceColor.needsUpdate = true; renderer.render(scene, camera);
    },
    // left end of the line above the winners (top) or below the bets sold early
    at(top) { v.set(-(cols / 2) * PX + .06, 0, (top ? -1 : 1) * ((N / cols - 1) / 2 * PX + .45 + .5)).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; },
  };
}
