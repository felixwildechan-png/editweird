{
const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const CATS = [['head', 'Heads', '#ff7fa5'], ['body', 'Bodies', '#ff9f45'], ['arm', 'Arms', '#ffd02e'], ['hand', 'Hands', '#9be04a'], ['fing', 'Fingers', '#3fd9ae'], ['leg', 'Legs', '#5cc0ff'], ['foot', 'Feet', '#a9a6ff'], ['other', 'Other', '#e79bff']];
const colour = Object.fromEntries(CATS.map(c => [c[0], c[2]]));
const ONE = { head: 'Head', body: 'Body', arm: 'arm', hand: 'hand', fing: 'fingers', leg: 'leg', foot: 'foot' };
const WORDS = { head: 'head heads face', body: 'body bodys bodies torso', arm: 'arm arms', hand: 'hand hands', fing: 'finger fingers', leg: 'leg legs', foot: 'foot feet feat shoe shoes', other: 'other', cast: 'fighter fighters character characters charecters third strike' };
const PAIRS = ['arm', 'hand', 'fing', 'leg', 'foot'];
const SLOTS = ['head', 'body', ...PAIRS.flatMap(c => [c + 'L', c + 'R'])];
const catOf = s => s.startsWith('o:') ? 'other' : s.replace(/[LR]$/, '');
const slotName = s => { const c = catOf(s); return PAIRS.includes(c) ? (s.endsWith('L') ? 'Left ' : 'Right ') + ONE[c] : ONE[c]; };
const byId = Object.fromEntries(PARTS.map(p => [p.id, p]));
const SWATCH = ['#f0a56b', '#8a5234', '#f0304e', '#ff8a1f', '#ffd02e', '#4ecb5c', '#16c7c0', '#2f7bff', '#7b61ff', '#ff5d8f', '#ffffff'];

// ---------- the fighter ----------
const part = id => ({ id, c: null, size: 1, wide: 1, tall: 1, off: 0 });
// order: head, body, then left,right for arm, hand, fing, leg, foot (one name means both), then extras
function make(name, head, body, arm, hand, fing, leg, foot, others, pose) {
  const s = { name, pose: pose || 'fight', p: { head: part('head.' + head), body: part('body.' + body) }, o: others.map(k => part('other.' + k)) };
  [arm, hand, fing, leg, foot].forEach((v, i) => { const [l, r] = v.split(','); s.p[PAIRS[i] + 'L'] = part(PAIRS[i] + '.' + l); s.p[PAIRS[i] + 'R'] = part(PAIRS[i] + '.' + (r || l)); });
  return s;
}
const PRESETS = [
  ['Captain Chomp', 'shark', 'muscle', 'muscle,robot', 'glove,robot', 'human,robot', 'baggy', 'trainer', ['chest', 'belt']],
  ['Plain fighter', 'brawler', 'fighter', 'human', 'human', 'human', 'baggy', 'bare', ['gi', 'band']],
  ['Sergeant Cluck', 'rooster', 'egg', 'noodle', 'glove', 'human', 'chicken', 'talon', ['shades', 'cape'], 'kick'],
  ['Bone Idle', 'skull', 'ribs', 'bone', 'human', 'bone', 'bone', 'boot', ['tophat', 'scarf'], 'stand'],
  ['Lunch Break', 'toast', 'burger', 'noodle', 'giant', 'chips', 'noodle', 'slipper', ['mohawk'], 'win'],
  ['Prickly Pete', 'pumpkin', 'cactus', 'cactus', 'hook,human', 'witch', 'peg,cactus', 'boot', ['hero'], 'fight']
].map(p => make(...p));

const slug = n => n.toLowerCase().replace(/[^a-z]/g, '');
// Third Strike fighters become ordinary, fully editable fighters
const STRIKE = CAST.map(f => {
  const s = { name: f.n, base: slug(f.n), pose: 'fight', p: {}, o: [] }, k = f.k || 1;
  const mk = (c, v) => { const [id, col] = v.split('#'); return { ...part(c + '.' + id), c: col ? '#' + col : f.skin, size: k }; };
  s.p.head = mk('head', f.head || 'face'); s.p.body = mk('body', f.body);
  PAIRS.forEach(c => { const [l, r] = (f[c] || (c === 'foot' ? 'bare' : 'human')).split(','); s.p[c + 'L'] = mk(c, l); s.p[c + 'R'] = mk(c, r || l); });
  s.o = f.o.split(' ').map(v => ({ ...mk('other', v), size: 1 }));
  return s;
});
const CARDS = STRIKE.map((s, i) => ({ id: 'cast.' + i, cat: 'cast', name: s.name, tags: 'street', type: 'Third Strike fighters' }));
const copy = o => JSON.parse(JSON.stringify(o));
const num = v => Math.min(2, Math.max(.5, +v || 1));
function clean(s) {                                 // never trust a pasted code
  const out = copy(PRESETS[0]), fix = (p, cat) => byId[p && p.id] && byId[p.id].cat === cat ? { id: p.id, c: /^#[0-9a-f]{6}$/i.test(p.c) ? p.c : null, size: num(p.size), wide: num(p.wide), tall: num(p.tall), off: p.off ? 1 : 0 } : null;
  if (!s || !s.p) return null;
  out.name = String(s.name || '').slice(0, 24); out.pose = POSES[s.pose] ? s.pose : 'fight'; out.base = CAST.some(f => slug(f.n) === s.base) ? s.base : 'ryu'; out.px = s.px ? 1 : 0;
  SLOTS.forEach(k => { out.p[k] = fix(s.p[k], catOf(k)) || out.p[k]; });
  out.o = (Array.isArray(s.o) ? s.o : []).map(p => fix(p, 'other')).filter((p, i, a) => p && a.findIndex(q => q && q.id === p.id) === i).slice(0, 25);
  return out;
}

// arm: [forward, outward, elbow]   leg: [forward, outward, knee]
const POSES = {
  stand: { n: 'Stand', armL: [-.1, .22, -.2], armR: [-.1, .22, -.2], legL: [0, .1, 0], legR: [0, .1, 0], lean: 0, yaw: 0, curl: .25 },
  fight: { n: 'Fight', armL: [-.95, .25, -1.25], armR: [-.45, .45, -1.75], legL: [-.5, .2, .55], legR: [.2, .28, .4], lean: .08, yaw: -.5, curl: 1.1 },
  kick: { n: 'Kick', armL: [-.5, .7, -1.2], armR: [.3, .8, -.9], legL: [.12, .05, .1], legR: [-1.6, .12, .12, 1], lean: -.28, yaw: -.75, curl: 1.1 },
  win: { n: 'Win', armL: [-2.75, .3, -.25], armR: [-2.75, .3, -.25], legL: [0, .22, 0], legR: [0, .22, 0], lean: -.06, yaw: 0, curl: .1 }
};

let S = null, sel = 'head', cat = 'all', side = 'LR', hist = [], hi = -1;
try { S = clean(JSON.parse(localStorage.editweird)); } catch (e) {}
if (window.claude && window.claude.hot && window.claude.hot.data && window.claude.hot.data.p) S = clean(window.claude.hot.data) || S;
S = S || copy(PRESETS[0]);
const get = k => k.startsWith('o:') ? S.o.find(p => p.id === k.slice(2)) : S.p[k];

// ---------- 3D ----------
let ren, thumbRen;
try { ren = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { say('This browser cannot show 3D. Try the latest Chrome, Safari or Firefox.', 1); throw e; }
const view = $('view'), cv = ren.domElement;
view.prepend(cv);
ren.setPixelRatio(Math.min(devicePixelRatio, 2));
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
const lights = sc => { sc.add(new THREE.HemisphereLight('#ffffff', '#c9b8ff', .62)); const d = new THREE.DirectionalLight('#fff4dc', .62); d.position.set(3.5, 8, 6); sc.add(d); return d; };
const scene = new THREE.Scene(), sun = lights(scene), cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -5 });
const floor = new THREE.Group(); scene.add(floor);
const grid = new THREE.GridHelper(20, 20, '#ffffff', '#d4fff5'); grid.material.transparent = true; grid.material.opacity = .6; floor.add(grid);
const axis = (c, r) => { const m = new THREE.Mesh(new THREE.BoxGeometry(20, .02, .035), new THREE.MeshBasicMaterial({ color: c })); m.rotation.y = r; floor.add(m); };
axis('#ff3d6e', 0); axis('#2f7bff', Math.PI / 2);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ color: INK, opacity: .35 }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = .012; shadow.receiveShadow = true; floor.add(shadow);

const selMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide });
let flick = [];
let root = null, torso = null, torsoY = 0, gamePose = null, ends = {};
const tint = p => p.c || byId[p.id].d;
const ray = new THREE.Raycaster();
function measure(g, head) {                        // lets masks, scars and clothes fit whatever is underneath
  g.updateMatrixWorld(true);
  const hit = (o, d) => { ray.set(o, d); const h = ray.intersectObject(g, true)[0]; return h && h.point; };
  const front = (x, y) => { const h = hit(V(x, y, 5), V(0, 0, -1)); return h ? h.z : head ? .4 : .28; };
  const at = y => { const f = hit(V(0, y, 5), V(0, 0, -1)), b = hit(V(0, y, -5), V(0, 0, 1)), w = hit(V(5, y, 0), V(-1, 0, 0)); const zf = f ? f.z : .3, zb = b ? b.z : -.3; return { w: w ? w.x : .4, d: (zf - zb) / 2, cz: (zf + zb) / 2 }; };
  const a = at(head ? .3 : 1), b = at(head ? .84 : .28), tops = [-.13, .13].map(x => hit(V(x, 5, -.03), V(0, -1, 0))).filter(Boolean);   // off centre, so fins and aerials don't count
  return { front, w: a.w, d: a.d, cz: a.cz, w2: b.w, d2: b.d, top: tops.length ? Math.max(...tops.map(t => t.y)) + .02 : 1 };
}
function build() {
  flameStep++;
  if (root) { scene.remove(root); root.traverse(o => { if (o.isMesh && !o.userData.line) o.material.dispose(); }); }
  root = new THREE.Group(); torso = new THREE.Group(); root.add(torso);
  const pose = gamePose || POSES[S.pose], feet = [], group = k => { const g = new THREE.Group(); g.userData.slot = k; g.visible = !(get(k) || {}).off; return g; };
  const draw = (k, ...a) => { const g = group(k), p = get(k); byId[p.id].f(g, tint(p), ...a); return g; };
  const extras = (g, where) => { const on = h => S.o.filter(p => byId[p.id].at === where && (byId[p.id].type === 'Hair') === h), hair = on(true);
    const wear = (ps, x) => { x.sh = byId[S.p.body.id].sh || .62; ps.forEach(p => { const e = draw('o:' + p.id, x); e.scale.set(p.size * p.wide, p.size * p.tall, p.size); g.parent.add(e); }); };
    const x = measure(g, where === 'head'); wear(hair, x);
    if (hair.length) { const y = measure(g.parent, true); x.hat = { ...x, top: y.top, w2: y.w2, d2: y.d2 }; }   // hats sit on top of hair
    on(false).forEach(p => wear([p], byId[p.id].type === 'Hats' && x.hat ? { ...x.hat, cz: -.04 } : x));
  };

  const B = S.p.body, bx = B.size * B.wide, by = B.size * B.tall, bw = new THREE.Group(), bg = draw('body');
  bw.add(bg); extras(bg, 'body'); bw.scale.set(bx, by, B.size); torso.add(bw);

  const H = S.p.head, hw = new THREE.Group(), hg = draw('head');
  cyl(hg, H.id === 'head.brawler' || byId[H.id].skin ? tint(H) : shade(tint(H), -.12), [0, .02, 0], [.17, .17, .17]);
  hw.add(hg); extras(hg, 'head'); hw.position.y = 1.42 * by; hw.scale.set(H.size * H.wide, H.size * H.tall, H.size); hw.rotation.set(pose.nod || 0, (gamePose ? -.58 : -pose.yaw * .55) - (pose.twist || 0) * .7, 0); torso.add(hw);
  torso.rotation.set(pose.lean, pose.twist || 0, 0); torso.position.y = pose.dy || 0;

  ['L', 'R'].forEach(d => {
    const s = d === 'L' ? 1 : -1;
    const limb = (k, L, r, rot, x, y, into) => {     // two joined pieces, returns the far end
      const p = S.p[k + d], l = L * p.size * p.tall, w = r * p.size * p.wide, a = new THREE.Group(), b = new THREE.Group(), end = new THREE.Group();
      a.position.set(s * x, y, 0); a.rotation.set(rot[0], 0, s * rot[1]);
      a.add(draw(k + d, l, w, false)); b.position.y = -l; b.rotation.x = rot[2]; b.add(draw(k + d, l, w * .86, true));
      end.position.y = -l; b.add(end); a.add(b); into.add(a); return end;
    };
    const wrist = limb('arm', .7, .165, pose['arm' + d], (byId[B.id].sh || .62) * bx, 1.22 * by, torso);
    const hp = S.p['hand' + d], hand = new THREE.Group(), hs = hp.size * (pose.big === 'hand' + d ? 1.3 : 1); hand.scale.set(hs * hp.wide, hs * hp.tall, hs); hand.add(draw('hand' + d)); wrist.add(hand); ends['hand' + d] = hand;
    S.o.filter(p => byId[p.id].at === 'hand').forEach(p => { const e = draw('o:' + p.id); e.scale.setScalar(p.size); hand.add(e); });
    if (!byId[hp.id].nf) {
      const fp = S.p['fing' + d], F = byId[fp.id], k = byId[hp.id].fk || 1, L = .13 * fp.size * fp.tall, r = .046 * fp.size * fp.wide, fg = new THREE.Group(); fg.scale.setScalar(k);
      const finger = (y, z, rx, curl) => { const a = group('fing' + d), b = new THREE.Group(); F.f(a, tint(fp), L, r, false); F.f(b, tint(fp), L, r * .92, true); a.position.set(0, y, z); a.rotation.set(rx, 0, -s * curl); b.position.y = -L * (F.k || 1); b.rotation.z = -s * curl; a.add(b); fg.add(a); };
      [-.135, -.045, .045, .135].forEach(z => finger(-.34, z, 0, pose.curl)); pose.curl > .8 ? finger(-.2, .2, .35, 1.25) : finger(-.14, .18, -.75, pose.curl * .3); hand.add(fg);
    }
    const lr = pose['leg' + d], ankle = limb('leg', .78, .2, lr, .23 * bx, 0, root), fp = S.p['foot' + d], foot = new THREE.Group();
    if (!lr[3]) ankle.rotation.x = -(lr[0] + lr[2]);
    foot.scale.set(fp.size * fp.wide, fp.size, fp.size * fp.tall); foot.add(draw('foot' + d)); ankle.add(foot); S.o.filter(p => byId[p.id].at === 'foot').forEach(p => { const e = draw('o:' + p.id); e.scale.setScalar(p.size); foot.add(e); }); feet.push(foot); ends['foot' + d] = foot;
  });
  root.rotation.set(pose.tip || 0, pose.yaw, 0, 'YXZ'); root.updateMatrixWorld(true);
  flick = []; const q = new THREE.Quaternion();
  root.traverse(o => { if (o.userData.upright) { o.parent.getWorldQuaternion(q); o.quaternion.copy(q.invert()); } if (o.userData.flick) flick.push(o); });
  root.position.y = 'lift' in pose ? pose.lift : -Math.min(...(pose.tip ? [root] : feet).map(f => new THREE.Box3().setFromObject(f).min.y));
  root.position.x = (pose.dx || 0) * Math.sin(pose.yaw); torsoY = torso.position.y; scene.add(root); mark();
}
function mark() { root.traverse(o => { if (o.userData.line) { let g = o; while (g && !g.userData.slot) g = g.parent; o.material = g && g.userData.slot === sel ? selMat : lineMat; } }); }

// ---------- camera ----------
const C = { a: .25, b: .12, d: 12 }; let W = 1, Hh = 1;
const aim = () => { const fit = Math.max(1, .95 / (W / Hh)); cam.position.set(Math.sin(C.a) * Math.cos(C.b), Math.sin(C.b), Math.cos(C.a) * Math.cos(C.b)).multiplyScalar(C.d * fit).add(V(0, 2.15, 0)); cam.lookAt(0, 2.15, 0); gizmo(); };
const AX = [['X', '#ff6d8d', V(1, 0, 0), Math.PI / 2, 0], ['Y', '#9be04a', V(0, 1, 0), 0, 1.5], ['Z', '#6fb8ff', V(0, 0, 1), 0, 0]];
$('gizmo').innerHTML = AX.map(a => `<line id="l${a[0]}" stroke="${a[1]}" stroke-width="5"/>`).join('') + AX.map((a, i) => `<g id="g${a[0]}" data-i="${i}" role="button" tabindex="0" aria-label="${['View from the side', 'View from above', 'View from the front'][i]}"><circle r="20" fill="transparent"/><circle r="13" fill="${a[1]}" stroke="${INK}" stroke-width="2.5"/><text>${a[0]}</text></g>`).join('');
function gizmo() { cam.updateMatrixWorld(); const q = cam.quaternion.clone().invert(); AX.forEach(a => { const v = a[2].clone().applyQuaternion(q), x = v.x * 36, y = -v.y * 36; $('l' + a[0]).setAttribute('x2', x); $('l' + a[0]).setAttribute('y2', y); $('g' + a[0]).setAttribute('transform', `translate(${x} ${y})`); }); }
const snap = i => { C.a = AX[i][3]; C.b = AX[i][4]; aim(); };
$('gizmo').onclick = e => { const g = e.target.closest('g'); if (g) snap(+g.dataset.i); };
$('gizmo').onkeydown = e => { const g = e.target.closest('g'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); snap(+g.dataset.i); } };
const zoom = k => { C.d = Math.min(24, Math.max(4, C.d * k)); aim(); };
const ptr = new Map(); let moved = 0, pinch = 0;
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; };
cv.onpointermove = e => {
  const o = ptr.get(e.pointerId); if (!o) return;
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [p, q] = [...ptr.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
  C.a -= dx * .009; C.b = Math.min(1.5, Math.max(-.12, C.b + dy * .007)); aim();
};
cv.onpointercancel = e => { ptr.delete(e.pointerId); moved = 99; };
cv.onpointerup = e => {
  ptr.delete(e.pointerId); if (moved > 6 || ptr.size) return;
  const r = cv.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam);
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const h = ray.intersectObject(root, true).find(h => shown(h.object)); if (!h) return;
  let g = h.object; while (g && !g.userData.slot) g = g.parent; if (g) pick(g.userData.slot);
};
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
const size = new ResizeObserver(() => { W = view.clientWidth || 1; Hh = view.clientHeight || 1; ren.setSize(W, Hh, false); cam.aspect = W / Hh; cam.updateProjectionMatrix(); aim(); });
const tick = t => { if (!calm && torso) torso.position.y = torsoY + Math.sin(t / 420) * .018;
  if (!calm) flick.forEach(o => { o.scale.y = o.userData.flick.y * (.75 + .3 * Math.sin(t / 60 + o.userData.flick.ph) + .15 * Math.sin(t / 23 + o.userData.flick.ph * 3)); }); ren.render(scene, cam); requestAnimationFrame(tick); };

// ---------- little pictures of each part ----------
const pics = {}; let queue = [];
const ts = new THREE.Scene(), tc = new THREE.PerspectiveCamera(28, 1, .1, 50); lights(ts);
function photo(p) {
  if (!thumbRen) { thumbRen = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbRen.setSize(150, 150, false); }
  const g = new THREE.Group(), x = { front: () => p.at === 'head' ? .4 : .28, w: .45, d: .3, cz: 0, w2: .4, d2: .28, top: 1, sh: .62 };
  if (p.cat === 'arm' || p.cat === 'leg') { const r = p.cat === 'arm' ? .165 : .2, b = new THREE.Group(); p.f(g, p.d, .7, r, false); p.f(b, p.d, .7, r * .86, true); b.position.y = -.7; b.rotation.x = p.cat === 'arm' ? -.7 : .5; g.add(b); }
  else if (p.cat === 'fing') [-.135, -.045, .045, .135].forEach(z => { const a = new THREE.Group(), b = new THREE.Group(); p.f(a, p.d, .13, .046, false); p.f(b, p.d, .13, .042, true); b.position.y = -.13 * (p.k || 1); a.add(b); a.position.x = z; g.add(a); });
  else p.f(g, p.d, x);
  g.rotation.y = p.cat === 'hand' ? -1.1 : p.cat === 'arm' || p.cat === 'leg' ? -.9 : /wings|tail|cape/.test(p.id) ? 2.6 : -.45;
  ts.add(g); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V(0, 0, 0)), r = b.getSize(V(0, 0, 0)).length() / 2;
  tc.position.copy(c).add(V(0, r * .5, r * 3.9)); tc.lookAt(c); thumbRen.render(ts, tc); ts.remove(g);
  g.traverse(o => { if (o.isMesh && !o.userData.line) o.material.dispose(); });
  return pics[p.id] = thumbRen.domElement.toDataURL();
}
function portrait(s) {                              // head and shoulders of a whole fighter
  const keep = [S, root, torso, torsoY, sel]; S = s; root = null; sel = ''; build();
  const g = root; scene.remove(g); [S, root, torso, torsoY, sel] = keep;
  if (!thumbRen) photo(PARTS[0]);
  ts.add(g); g.updateMatrixWorld(true);
  let h; g.traverse(o => { if (o.userData.slot === 'head') h = o; });
  const c = h.getWorldPosition(V(0, 0, 0)), k = s.p.head.size;
  tc.position.copy(c).add(V(-.2, .5, 5.4 * k)); tc.lookAt(c.x, c.y + .05, c.z); thumbRen.render(ts, tc); ts.remove(g);
  g.traverse(o => { if (o.isMesh && !o.userData.line) o.material.dispose(); });
  return thumbRen.domElement.toDataURL();
}
const snapPart = id => pics[id] || (pics[id] = id.startsWith('cast.') ? portrait(STRIKE[+id.slice(5)]) : photo(byId[id]));
function develop() { queue.splice(0, 5).forEach(i => { if (i.isConnected) i.src = snapPart(i.dataset.p); }); if (queue.length) requestAnimationFrame(develop); }

// ---------- panels ----------
$('tabs').innerHTML = [['all', 'All', '#ffffff'], ['cast', 'Third Strike', '#ff8f7a'], ...CATS].map(c => `<button data-c="${c[0]}" style="--c:${c[2]}">${c[1]}</button>`).join('');
$('poses').innerHTML = Object.keys(POSES).map(k => `<button data-p="${k}">${POSES[k].n}</button>`).join('');
$('sw').innerHTML = SWATCH.map(c => `<button data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('') + '<input type="color" id="col" aria-label="Any colour">';
$('preset').innerHTML += PRESETS.map((p, i) => `<option value="${i}">${p.name}</option>`).join('');
const press = (el, f) => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', f(b)));
const inUse = p => p.cat === 'cast' ? S.name === p.name : p.cat === 'other' ? S.o.some(o => o.id === p.id) : (PAIRS.includes(p.cat) ? [...side].map(d => p.cat + d) : [p.cat]).some(k => S.p[k].id === p.id);

function list() {
  const words = $('q').value.toLowerCase().split(/\s+/).filter(w => w && w !== 'left' && w !== 'right');
  const found = [...CARDS, ...PARTS].filter(p => (cat === 'all' || p.cat === cat) && words.every(w => `${p.name} ${p.tags} ${WORDS[p.cat]}`.toLowerCase().split(/\s+/).some(t => t.startsWith(w))));
  const groups = new Map(); found.forEach(p => { const k = p.type || CATS.find(c => c[0] === p.cat)[1]; groups.set(k, [...(groups.get(k) || []), p]); });
  $('list').innerHTML = [...groups].map(([k, ps]) => `<h3>${k}</h3>${ps[0].cat === 'cast' ? '<small>Pick one, then change anything. Unofficial fan-made versions, not by Capcom.</small>' : ''}<div class="cards">${ps.map(p => `<button class="card" data-id="${p.id}" aria-pressed="${inUse(p)}">${pics[p.id] ? `<img alt="" src="${pics[p.id]}">` : `<img alt="" data-p="${p.id}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`}${p.name}</button>`).join('')}</div>`).join('')
    || '<div class="none"><p>No parts match that. Try shark, robot or scar.</p><button id="clear">Show all parts</button></div>';
  press($('tabs'), b => b.dataset.c === cat); press($('sides'), b => b.dataset.s === side);
  $('sides').hidden = cat !== 'all' && !PAIRS.includes(cat);
  $('browse').style.setProperty('--cat', colour[cat] || (cat === 'cast' ? '#ff8f7a' : '#ff9fbb'));
  const busy = queue.length; queue = [...$('list').querySelectorAll('img[data-p]')]; if (queue.length && !busy) requestAnimationFrame(develop);
}
const EYE = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 10q9-12 18 0q-9 12-18 0z"/><circle cx="10" cy="10" r="2.6" fill="currentColor"/></svg>';
function panels() {
  const rows = [...SLOTS, ...S.o.map(p => 'o:' + p.id)];
  $('tree').innerHTML = rows.map(k => { const p = get(k), n = byId[p.id].name, label = k.startsWith('o:') ? n : `${slotName(k)}: ${n}`; return `<div class="row ${k === sel ? 'on' : ''} ${p.off ? 'off' : ''}"><button data-k="${k}" title="${label}"><b style="--c:${tint(p)}"></b><span>${label}</span></button><button data-eye="${k}" aria-label="${p.off ? 'Show' : 'Hide'} ${label}">${EYE}</button></div>`; }).join('');
  const p = get(sel), both = side === 'LR' && PAIRS.includes(catOf(sel));
  $('ptitle').textContent = byId[p.id].name + (both ? ' (both)' : '');
  $('props').style.setProperty('--sel', colour[catOf(sel)]);
  ['size', 'wide', 'tall'].forEach(k => { $('p-' + k).value = Math.round(p[k] * 100); $('o-' + k).value = Math.round(p[k] * 100) + '%'; });
  $('col').value = tint(p); $('remove').hidden = !sel.startsWith('o:');
  press($('poses'), b => b.dataset.p === S.pose);
  if (document.activeElement !== $('name')) $('name').value = S.name;
  $('undo').disabled = hi < 1; $('redo').disabled = hi >= hist.length - 1;
}
const refresh = () => { if (!get(sel)) sel = 'head'; build(); panels(); list(); };
function save() { const j = JSON.stringify(S); if (j !== hist[hi]) { hist = hist.slice(0, hi + 1).slice(-80); hist.push(j); hi = hist.length - 1; } try { localStorage.editweird = j; } catch (e) {} }
const done = () => { save(); refresh(); };
const step = n => { if (hist[hi + n]) { hi += n; S = JSON.parse(hist[hi]); try { localStorage.editweird = hist[hi]; } catch (e) {} refresh(); } };
let timer; function say(t, stay) { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(timer); if (!stay) timer = setTimeout(() => { $('msg').hidden = true; }, 2600); }
const targets = () => PAIRS.includes(catOf(sel)) ? (side === 'LR' ? ['L', 'R'] : [sel.slice(-1)]).map(d => get(catOf(sel) + d)) : [get(sel)];
function pick(k) { sel = k; cat = catOf(k); if (PAIRS.includes(cat) && side !== 'LR') side = k.slice(-1); $('q').value = ''; mark(); panels(); list(); }

$('list').onclick = e => {
  if (e.target.id === 'clear') { $('q').value = ''; cat = 'all'; return list(); }
  const b = e.target.closest('.card'); if (!b) return;
  const top = $('list').scrollTop;
  if (b.dataset.id.startsWith('cast.')) { S = copy(STRIKE[+b.dataset.id.slice(5)]); sel = 'head'; done(); $('list').scrollTop = top; return say(S.name + ' is ready. Click any part to change it.'); }
  const p = byId[b.dataset.id];
  if (p.cat === 'other') { const i = S.o.findIndex(o => o.id === p.id); if (i < 0) { S.o.push(part(p.id)); sel = 'o:' + p.id; } else S.o.splice(i, 1); }
  else {
    const ks = PAIRS.includes(p.cat) ? [...side].map(d => p.cat + d) : [p.cat];
    ks.forEach(k => { const o = S.p[k]; o.id = p.id; o.c = null; o.off = 0; }); sel = ks[0];
    if (p.cat === 'fing' && ks.every(k => byId[S.p['hand' + k.slice(-1)].id].nf)) say('These hands have no separate fingers. Pick Fighter hand to see them.');
  }
  done(); $('list').scrollTop = top;
};
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; $('q').value = ''; list(); $('list').scrollTop = 0; } };
$('sides').onclick = e => { const b = e.target.closest('button'); if (!b) return; side = b.dataset.s; if (side !== 'LR' && PAIRS.includes(catOf(sel))) sel = catOf(sel) + side; mark(); panels(); list(); };
$('q').oninput = () => { const v = $('q').value.toLowerCase(); cat = 'all'; if (/\bleft\b/.test(v)) side = 'L'; else if (/\bright\b/.test(v)) side = 'R'; list(); $('list').scrollTop = 0; };
$('tree').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.eye) { const p = get(b.dataset.eye); p.off = p.off ? 0 : 1; done(); } else { if (side !== 'LR' && PAIRS.includes(catOf(b.dataset.k))) side = b.dataset.k.slice(-1); pick(b.dataset.k); } };
['size', 'wide', 'tall'].forEach(k => { $('p-' + k).oninput = e => { targets().forEach(p => { p[k] = e.target.value / 100; }); build(); $('o-' + k).value = e.target.value + '%'; }; $('p-' + k).onchange = done; });
$('sw').onclick = e => { const b = e.target.closest('button'); if (b) { targets().forEach(p => { p.c = b.dataset.c; }); done(); } };
$('col').oninput = e => { targets().forEach(p => { p.c = e.target.value; }); build(); }; $('col').onchange = done;
$('reset').onclick = () => { targets().forEach(p => Object.assign(p, part(p.id))); done(); };
$('remove').onclick = () => { S.o = S.o.filter(p => 'o:' + p.id !== sel); done(); };
$('poses').onclick = e => { const b = e.target.closest('button'); if (b) { S.pose = b.dataset.p; done(); } };
$('name').oninput = e => { S.name = e.target.value; }; $('name').onchange = () => { save(); panels(); };
$('preset').onchange = e => { if (e.target.value !== '') S = copy(PRESETS[e.target.value]); e.target.value = ''; done(); };
$('undo').onclick = () => step(-1); $('redo').onclick = () => step(1);
$('rand').onclick = () => {
  const any = c => { const l = PARTS.filter(p => p.cat === c); return l[Math.floor(Math.random() * l.length)].id; };
  S.p.head = part(any('head')); S.p.body = part(any('body'));
  PAIRS.forEach(c => { const a = any(c), b = Math.random() < .25 ? any(c) : a; S.p[c + 'L'] = part(a); S.p[c + 'R'] = part(b); });
  S.o = [...new Set([any('other'), any('other')])].map(part); S.name = ''; done();
};
$('code').onclick = () => { $('ta').value = fighterCode(); $('dlg').showModal(); $('ta').select(); };
$('copy').onclick = async () => { $('ta').select(); try { await navigator.clipboard.writeText($('ta').value); $('copy').textContent = 'Copied'; } catch (e) { $('copy').textContent = 'Press Cmd or Ctrl + C'; } setTimeout(() => { $('copy').textContent = 'Copy code'; }, 2000); };
$('load').onclick = () => { let s = null; try { s = clean(JSON.parse(decodeURIComponent(escape(atob($('ta').value.trim()))))); } catch (e) {} if (s) { S = s; $('dlg').close(); done(); say('Fighter loaded'); } else { $('load').textContent = 'That code does not work'; setTimeout(() => { $('load').textContent = 'Load'; }, 2200); } };
$('close').onclick = () => $('dlg').close();
function swoosh(g, [limb, from, to], x, y) {          // a trail behind a fast hand or foot
  const { w, h, ox, oy, px } = SHEET, pts = [], n = 14, fist = limb.startsWith('hand');
  for (let i = 0; i <= n; i++) { gamePose = blend(from, to, i / n); build(); root.updateMatrixWorld(true); const v = new THREE.Box3().setFromObject(ends[limb]).getCenter(V(0, 0, 0)); pts.push([x + ox + v.x * px, y + oy - v.y * px]); }
  g.save(); g.beginPath(); g.rect(x + 1, y + 1, w - 2, h - 2); g.clip();
  (fist ? [['#ff8a1f', 13], ['#ffc914', 10], ['#fffbe0', 6]] : [['#ffc914', 11], ['#fffbe0', 6]]).forEach(([c, r]) => {
    const l = [], m = []; pts.forEach(([a, b], i) => { const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = r * i / n / (fist ? 1 : 2); l.push([a - (q[1] - p[1]) / d * t, b + (q[0] - p[0]) / d * t]); m.unshift([a + (q[1] - p[1]) / d * t, b - (q[0] - p[0]) / d * t]); });
    g.fillStyle = c; g.beginPath(); [...l, ...m].forEach(p => g.lineTo(...p)); g.fill();
  });
  g.restore();
}
function ink(g, x0, y0, W, H, w, h, under) {          // hard edges and a dark outline, separately for every w by h picture
  const d = g.getImageData(x0, y0, W, H), a = d.data, solid = new Uint8Array(W * H), line = [35, 18, 61];
  for (let i = 0; i < solid.length; i++) solid[i] = a[i * 4 + 3] > 110 ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, near = (x % w && solid[i - 1]) || (x % w < w - 1 && solid[i + 1]) || (y % h && solid[i - W]) || (y % h < h - 1 && solid[i + W]);
    if (!solid[i] && near) { a[i * 4] = line[0]; a[i * 4 + 1] = line[1]; a[i * 4 + 2] = line[2]; }
    a[i * 4 + 3] = solid[i] || near ? 255 : 0;
  }
  if (under) { const b = under.getImageData(x0, y0, W, H).data; for (let i = 0; i < a.length; i += 4) if (!a[i + 3] && b[i + 3] > 110) { a[i] = b[i]; a[i + 1] = b[i + 1]; a[i + 2] = b[i + 2]; a[i + 3] = 255; } }
  g.putImageData(d, x0, y0);
}
function chunky(g, x0, y0, W, H, w, h, k, under) {  // pixel art: k by k blocks, fewer colours, and the outline drawn at block size
  const small = (src) => { const c = document.createElement('canvas'); c.width = W / k; c.height = H / k; const t = c.getContext('2d', { willReadFrequently: true }); t.imageSmoothingQuality = 'high'; t.drawImage(src, x0, y0, W, H, 0, 0, W / k, H / k); return t; };
  const t = small(g.canvas), d = t.getImageData(0, 0, W / k, H / k), a = d.data;
  for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) a[i + j] = Math.min(255, Math.round(a[i + j] / 40) * 40 + 10);
  t.putImageData(d, 0, 0); ink(t, 0, 0, W / k, H / k, w / k, h / k, under && small(under.canvas));
  g.clearRect(x0, y0, W, H); g.imageSmoothingEnabled = false; g.drawImage(t.canvas, 0, 0, W / k, H / k, x0, y0, W, H); g.imageSmoothingEnabled = true;
}
function photos(g, y0) {                             // portraits for the select screen and the opening
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  PHOTOS.forEach(p => {
    gamePose = p.pose; build(); root.updateMatrixWorld(true);
    let head; root.traverse(o => { if (!head && o.userData.slot === 'head') head = o; });
    const b = new THREE.Box3().setFromObject(head), tall = Math.min(1.5, Math.max(.8, b.max.y - b.min.y)), see = tall * p.see, wide = see * p.w / p.h, cx = (b.min.x + b.max.x) / 2, top = b.max.y + see * p.up;
    const eye = new THREE.OrthographicCamera(cx - wide * p.cx, cx + wide * (1 - p.cx), top, top - see, .1, 60); eye.position.z = 30;
    r.setSize(p.w * 4, p.h * 4, false); ts.add(root); r.render(ts, eye); ts.remove(root);
    g.drawImage(r.domElement, p.x, y0, p.w, p.h); if (S.px) chunky(g, p.x, y0, p.w, p.h, p.w, p.h, p.w > 100 ? 4 : 2); else ink(g, p.x, y0, p.w, p.h, p.w, p.h);
  });
  r.dispose(); r.forceContextLoss();
  const n = gameName().toUpperCase(); if (!n) return;
  g.fillStyle = '#fff'; g.font = '900 24px Rubik,Arial,sans-serif'; g.textAlign = 'center';
  g.save(); g.translate(NAME.x + NAME.w / 2, y0 + NAME.y + 20); g.transform(1, 0, -.25, 1, 2, 0); g.fillText(n, 0, 0, NAME.w - 14); g.restore();
  g.save(); g.translate(TILTED.x + TILTED.w / 2, y0 + TILTED.y + TILTED.h / 2 + 8); g.transform(1, -.5, -.15, 1, 0, 0); g.fillText(n, 0, 0, TILTED.w - 14); g.restore();
}
const gameName = () => { const n = S.name.replace(/[^a-z0-9 ]/gi, '').trim().slice(0, 10).trim(); return /^[a-z]/i.test(n) ? n : ''; };
function gameSheet() {                             // every game pose as small pixel-art sprites in one picture
  const { cols, rows, w, h, ox, oy, px } = SHEET, big = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  big.setSize(w * 4, h * 4, false);
  const c = document.createElement('canvas'); c.width = cols * w; c.height = rows * h + PHOTO_H;
  const g = c.getContext('2d', { willReadFrequently: true }), eye = new THREE.OrthographicCamera(-ox / px, (w - ox) / px, oy / px, (oy - h) / px, .1, 60), keep = sel;
  eye.position.z = 30; sel = ''; g.imageSmoothingQuality = 'high';
  const back = document.createElement('canvas'); back.width = c.width; back.height = c.height;
  const bg = back.getContext('2d', { willReadFrequently: true });
  GAME_POSES.forEach((p, i) => {
    const x = i % cols * w, y = Math.floor(i / cols) * h;
    if (p.trail) swoosh(bg, p.trail, x, y);
    gamePose = p; build(); ts.add(root); big.render(ts, eye); ts.remove(root); g.drawImage(big.domElement, x, y, w, h);
  });
  big.dispose(); big.forceContextLoss();
  if (S.px) chunky(g, 0, 0, c.width, rows * h, w, h, 2, bg); else ink(g, 0, 0, c.width, rows * h, w, h, bg);
  photos(g, rows * h);
  gamePose = null; sel = keep; build();
  // the fighter's code goes after the picture, so the design can always be got back
  const png = Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]), v => v.charCodeAt(0));
  return new Blob([png, '\nEDITWEIRD ' + fighterCode()], { type: 'image/png' });
}
const fighterCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
$('gwho').innerHTML = CAST.map(f => `<option value="${slug(f.n)}">${f.n}</option>`).join('');
$('game').hidden = window.self !== window.top;
$('gpx').onchange = () => { S.px = $('gpx').checked ? 1 : 0; save(); };
$('game').onclick = () => { $('gwho').value = S.base || 'ryu'; $('gpx').checked = !!S.px; $('gdlg').showModal(); };
$('gclose').onclick = () => $('gdlg').close();
$('gsave').onclick = () => {
  const a = document.createElement('a'), n = gameName(); a.href = URL.createObjectURL(gameSheet()); a.download = `editweird-${$('gwho').value}${n && '-' + n}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  $('gsave').textContent = 'Saved'; setTimeout(() => { $('gsave').textContent = 'Save for game'; }, 2500);
};
$('png').hidden = window.self !== window.top;       // previews inside another page cannot download files
$('png').onclick = () => {
  const keep = sel; sel = ''; mark(); floor.visible = false; ren.render(scene, cam);
  const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = (S.name || 'weird fighter').replace(/[^\w -]/g, '') + '.png'; a.click();
  sel = keep; mark(); floor.visible = true; say('Picture saved with a see-through background');
};
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('dlg').open || $('gdlg').open) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); step(e.shiftKey ? 1 : -1); }
  else if (!e.metaKey && !e.ctrlKey) { const i = { 3: 0, 7: 1, 1: 2 }[e.key]; if (i !== undefined) snap(i); }   // same keys as Blender
});
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => S);

save(); refresh(); size.observe(view); requestAnimationFrame(tick);
}
