// Every body part on editweird.com. To add a part, add one line to PARTS at the bottom of its section.
// Units: a fighter is about 4.5 tall. Parts face +z. The fighter's own left side is +x.
const INK = '#23123d', SKIN = '#f0a56b', BONE = '#fff3d6', STEEL = '#9fb4d8';
const lineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const shade = (c, a) => '#' + new THREE.Color(c).lerp(new THREE.Color(a > 0 ? '#ffffff' : INK), Math.abs(a)).getHexString();

// ---------- shapes (each is 2 units wide before scaling) ----------
const geos = {};
const geo = (key, make) => geos[key] || (geos[key] = make());
const ballGeo = () => geo('ball', () => new THREE.SphereGeometry(1, 28, 20));
const boxGeo = () => geo('box', () => {           // a cube with soft corners
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], k = Math.pow(v.reduce((t, a) => t + Math.pow(Math.abs(a), 6), 0), 1 / 6);
    const q = v.map(a => a / k), m = new THREE.Vector3(...q.map(a => Math.sign(a) * Math.pow(Math.abs(a), 5))).normalize();
    p.setXYZ(i, ...q); n.setXYZ(i, m.x, m.y, m.z);
  }
  return g;
});
const cylGeo = t => geo('cyl' + t, () => new THREE.CylinderGeometry(t, 1, 2, 28));
const ringGeo = t => geo('ring' + t, () => new THREE.TorusGeometry(1, t, 12, 36));
const pillGeo = (r, L) => geo('pill' + r.toFixed(3) + '_' + L.toFixed(3), () => {
  const pts = [], h = Math.max(L / 2 - r, 0);
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(Math.cos(a) * r, .0001), Math.sin(a) * r - h)); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(Math.cos(a) * r, .0001), Math.sin(a) * r + h)); }
  return new THREE.LatheGeometry(pts, 24);
});

function put(g, ge, c, p, s, r, line = .022) {
  s = typeof s === 'number' ? [s, s, s] : s || [1, 1, 1];
  const m = new THREE.Mesh(ge, new THREE.MeshToonMaterial({ color: c }));
  m.position.set(...(p || [0, 0, 0])); m.scale.set(...s); m.rotation.set(...(r || [0, 0, 0])); m.castShadow = true;
  if (line) {
    if (!ge.boundingBox) ge.computeBoundingBox();
    const b = ge.boundingBox.getSize(new THREE.Vector3()), o = new THREE.Mesh(ge, lineMat);
    o.scale.set(1 + 2 * line / (b.x * s[0]), 1 + 2 * line / (b.y * s[1]), 1 + 2 * line / (b.z * s[2]));
    o.raycast = () => {}; o.userData.line = true; m.add(o);
  }
  g.add(m); return m;
}
const ball = (g, c, p, s, r, l) => put(g, ballGeo(), c, p, s, r, l);
const box = (g, c, p, s, r, l) => put(g, boxGeo(), c, p, s, r, l);
const cyl = (g, c, p, s, r, top = 1, l) => put(g, cylGeo(top), c, p, s, r, l);
const cone = (g, c, p, s, r, l) => put(g, cylGeo(.02), c, p, s, r, l);
const ring = (g, c, p, s, r, tube = .2, l) => put(g, ringGeo(tube), c, p, s, r, l);
const pill = (g, c, p, r, L, rot) => put(g, pillGeo(r, L), c, p, 1, rot);
const two = f => { f(-1); f(1); };

function eyes(g, x, y, z, r, iris = INK) {
  two(s => { ball(g, '#ffffff', [s * x, y, z], [r, r, r * .6], null, .014); ball(g, iris, [s * x * .9, y, z + r * .45], r * .5, null, 0); });
}
const brows = (g, x, y, z, c = INK, w = .13) => two(s => box(g, c, [s * x, y, z], [w, .035, .04], [0, 0, s * .32], 0));
const teeth = (g, y, z, w, n, up) => { for (let i = 0; i < n; i++) cone(g, '#ffffff', [(i - (n - 1) / 2) * w, y, z], [w * .45, .05, .03], [up ? 0 : Math.PI, 0, 0], .008); };

// ---------- limbs: drawn from y = 0 down to y = -L. "low" is the forearm or shin ----------
const LIMB = {
  human(g, c, L, r) { pill(g, c, [0, -L / 2, 0], r, L + r); },
  muscle(g, c, L, r, low) { pill(g, c, [0, -L / 2, 0], r * .95, L + r); ball(g, c, [0, -L * .4, 0], [r * (low ? 1.4 : 1.7), L * .36, r * (low ? 1.35 : 1.65)]); },
  noodle(g, c, L, r) { pill(g, c, [0, -L / 2, 0], r * .48, L + r * .5); },
  robot(g, c, L, r, low) { ball(g, shade(c, -.4), [0, 0, 0], r * .95); cyl(g, STEEL, [0, -L / 2, 0], [r * .5, L / 2, r * .5]); box(g, c, [0, -L * .55, 0], [r * 1.15, L * .3, r * 1.15]); box(g, low ? '#ffcf24' : '#ff5d5d', [0, -L * .55, r * 1.1], [r * .5, .04, .03], null, 0); },
  bone(g, c, L, r) { cyl(g, c, [0, -L / 2, 0], [r * .42, L / 2, r * .42]); two(s => { ball(g, c, [s * r * .4, -.02, 0], r * .55); ball(g, c, [s * r * .4, -L + .04, 0], r * .5); }); },
  tentacle(g, c, L, r, low) { for (let i = 0; i < 6; i++) { const k = r * (low ? 1.0 - i * .08 : 1.3 - i * .05); ball(g, i % 2 ? c : shade(c, .25), [0, -L * i / 5.4, 0], [k, L * .13, k]); } for (let i = 1; i < 5; i++) ball(g, '#ffd9ec', [0, -L * i / 5, r * .95], r * .28, null, .01); },
  spring(g, c, L, r) { for (let i = 0; i < 7; i++) ring(g, i % 2 ? c : shade(c, .3), [0, -L * (i + .5) / 7, 0], [r * .95, r * .95, r * .95], [Math.PI / 2 + .2, 0, 0], .24, .014); },
  cactus(g, c, L, r) { pill(g, c, [0, -L / 2, 0], r * 1.1, L + r); for (let i = 0; i < 9; i++) { const a = i * 2.4; cone(g, BONE, [Math.cos(a) * r * 1.25, -L * (i + .7) / 9.5, Math.sin(a) * r * 1.25], [.025, .07, .025], [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5], .008); } },
  yeti(g, c, L, r) { for (let i = 0; i < 4; i++) ball(g, i % 2 ? c : shade(c, -.12), [0, -L * (i + .4) / 4, 0], [r * (1.65 - i * .1), L * .19, r * (1.6 - i * .1)]); },
  baggy(g, c, L, r, low) { cyl(g, c, [0, -L / 2, 0], [r * (low ? 1.75 : 1.5), L * .52, r * (low ? 1.7 : 1.45)], null, .8); if (low) ring(g, shade(c, -.3), [0, -L * .98, 0], [r * 1.7, r * 1.7, r * 1.7], [Math.PI / 2, 0, 0], .1); },
  chicken(g, c, L, r, low) { if (low) { cyl(g, '#ff9d1e', [0, -L / 2, 0], [r * .33, L / 2, r * .33]); for (let i = 1; i < 5; i++) ring(g, '#e37a00', [0, -L * i / 5, 0], r * .34, [Math.PI / 2, 0, 0], .12, 0); } else ball(g, c, [0, -L * .42, 0], [r * 1.7, L * .58, r * 1.6]); },
  peg(g, c, L, r, low) { cyl(g, low ? '#b5713a' : c, [0, -L / 2, 0], [r * (low ? .45 : 1), L * .53, r * (low ? .45 : 1)], null, low ? 1.9 : 1.1); }
};

const PARTS = [];
// add(category, key, name, default colour, search words, build function, extra settings)
const add = (cat, key, name, d, tags, f, o) => PARTS.push({ id: cat + '.' + key, cat, name, d, tags, f, ...o });

// ---------- heads: the neck joins at y = 0 ----------
add('head', 'brawler', 'Brawler', SKIN, 'human man fighter face', (g, c) => { box(g, c, [0, .55, 0], [.4, .48, .4]); box(g, c, [0, .24, .06], [.33, .18, .37]); box(g, '#5b2b1c', [0, 1.02, -.03], [.43, .14, .43]); two(s => ball(g, c, [s * .43, .55, 0], [.08, .13, .1])); eyes(g, .17, .62, .38, .1); brows(g, .18, .77, .42, '#5b2b1c'); ball(g, shade(c, -.1), [0, .5, .44], [.08, .1, .09]); box(g, INK, [0, .27, .42], [.15, .03, .03], null, 0); });
add('head', 'shark', 'Shark', '#4fb3e8', 'fish jaws animal sea', (g, c) => { ball(g, c, [0, .58, 0], [.46, .5, .5]); cone(g, c, [0, .72, .52], [.36, .42, .27], [Math.PI / 2 - .05, 0, 0]); ball(g, '#ffffff', [0, .33, .22], [.36, .2, .42]); ball(g, '#a3173f', [0, .42, .5], [.27, .1, .2], null, 0); teeth(g, .48, .66, .085, 5); teeth(g, .37, .62, .085, 5, true); cone(g, c, [0, 1.18, -.12], [.07, .3, .24], [-.35, 0, 0]); eyes(g, .33, .8, .27, .09); });
add('head', 'cyclops', 'Cyclops', '#8ad04a', 'one eye monster', (g, c) => { ball(g, c, [0, .55, 0], [.48, .54, .45]); ball(g, '#ffffff', [0, .66, .34], [.27, .27, .18]); ball(g, '#ff4f87', [0, .66, .47], [.14, .14, .08], null, 0); ball(g, INK, [0, .66, .53], .06, null, 0); box(g, shade(c, -.35), [0, .97, .36], [.26, .05, .07], null, 0); box(g, INK, [0, .25, .37], [.2, .05, .05], null, 0); teeth(g, .27, .43, .1, 3, true); cone(g, BONE, [0, 1.16, 0], [.08, .16, .08]); });
add('head', 'robot', 'Robot', '#ff7a3c', 'machine android metal', (g, c) => { box(g, c, [0, .55, 0], [.46, .42, .4]); box(g, INK, [0, .64, .38], [.36, .14, .05]); two(s => { ball(g, '#5dfff0', [s * .16, .64, .43], [.08, .08, .03], null, 0); cyl(g, STEEL, [s * .5, .55, 0], [.11, .07, .11], [0, 0, Math.PI / 2]); }); for (let i = -2; i < 3; i++) box(g, INK, [i * .09, .33, .4], [.025, .07, .03], null, 0); cyl(g, STEEL, [0, 1.08, 0], [.025, .14, .025]); ball(g, '#ff3d6e', [0, 1.25, 0], .08); });
add('head', 'skull', 'Skull', BONE, 'skeleton bone dead spooky', (g, c) => { ball(g, c, [0, .66, 0], [.44, .42, .46]); box(g, c, [0, .28, .1], [.27, .17, .28]); two(s => ball(g, INK, [s * .17, .62, .37], [.13, .14, .1], null, 0)); cone(g, INK, [0, .45, .42], [.06, .07, .05], null, 0); for (let i = -2; i < 3; i++) box(g, INK, [i * .09, .25, .37], [.012, .09, .03], null, 0); });
add('head', 'pumpkin', 'Pumpkin', '#ff8a1f', 'halloween jack lantern spooky', (g, c) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ball(g, i % 2 ? c : shade(c, -.1), [Math.sin(a) * .22, .52, Math.cos(a) * .22], [.3, .46, .3]); } cyl(g, '#3f9a3a', [0, 1.06, 0], [.07, .13, .07], [0, 0, .25]); two(s => cone(g, '#ffee57', [s * .19, .64, .46], [.11, .1, .05], null, .012)); box(g, '#ffee57', [0, .35, .5], [.24, .06, .04], null, .012); });
add('head', 'frog', 'Frog', '#4ecb5c', 'toad animal green', (g, c) => { ball(g, c, [0, .45, 0], [.56, .4, .46]); two(s => { ball(g, c, [s * .29, .83, .08], .19); ball(g, '#ffe14d', [s * .3, .85, .2], [.13, .13, .09], null, .01); ball(g, INK, [s * .3, .85, .28], [.08, .035, .03], null, 0); }); box(g, shade(c, -.55), [0, .38, .4], [.38, .025, .08], null, 0); ball(g, '#ff6f91', [0, .28, .44], [.12, .08, .09]); });
add('head', 'rooster', 'Rooster', '#ffffff', 'chicken bird cock animal', (g, c) => { ball(g, c, [0, .55, 0], [.38, .52, .38]); for (let i = 0; i < 4; i++) ball(g, '#f0304e', [0, 1.08 + (i === 1 ? .08 : 0), .2 - i * .14], [.06, .15, .1]); cone(g, '#ffb01e', [0, .55, .52], [.14, .22, .12], [Math.PI / 2, 0, 0]); two(s => ball(g, '#f0304e', [s * .07, .3, .38], [.06, .13, .06])); eyes(g, .2, .7, .3, .09); });
add('head', 'alien', 'Alien', '#b6f06a', 'space ufo martian', (g, c) => { ball(g, c, [0, .78, -.03], [.48, .5, .46]); cone(g, c, [0, .33, .03], [.4, .34, .36], [Math.PI, 0, 0]); two(s => ball(g, INK, [s * .2, .64, .34], [.12, .2, .1], [0, 0, s * -.45], 0)); two(s => ball(g, '#ffffff', [s * .17, .71, .44], .03, null, 0)); box(g, INK, [0, .3, .25], [.07, .018, .04], null, 0); });
add('head', 'tv', 'Telly', '#ff5d8f', 'television screen retro box', (g, c) => { box(g, c, [0, .55, 0], [.56, .44, .36]); box(g, '#16c7c0', [-.08, .55, .32], [.38, .33, .07]); two(s => box(g, INK, [-.08 + s * .14, .64, .39], [.04, .09, .02], null, 0)); box(g, INK, [-.08, .4, .39], [.15, .03, .02], null, 0); ball(g, '#ffe14d', [.42, .72, .36], .06); ball(g, '#ffe14d', [.42, .52, .36], .06); two(s => cyl(g, INK, [s * .16, 1.16, 0], [.02, .22, .02], [0, 0, -s * .55], 1, 0)); });
add('head', 'toast', 'Toast', '#e6a34c', 'bread food breakfast', (g, c) => { box(g, shade(c, -.35), [0, .5, 0], [.42, .45, .15]); two(s => ball(g, shade(c, -.35), [s * .2, .88, 0], [.3, .2, .15])); box(g, '#ffe2a3', [0, .5, .06], [.36, .38, .12], null, 0); two(s => ball(g, '#ffe2a3', [s * .19, .86, .06], [.24, .14, .115], null, 0)); eyes(g, .15, .62, .18, .08); ball(g, '#a3173f', [0, .35, .18], [.12, .07, .03], null, 0); });
add('head', 'bull', 'Bull', '#a8552f', 'cow horns animal minotaur', (g, c) => { ball(g, c, [0, .6, 0], [.42, .48, .42]); ball(g, '#f7b7a3', [0, .33, .36], [.3, .2, .2]); two(s => { ball(g, INK, [s * .1, .35, .55], .04, null, 0); cone(g, BONE, [s * .52, .98, 0], [.1, .28, .1], [0, 0, -s * .75]); ball(g, c, [s * .46, .7, 0], [.16, .08, .06], [0, 0, s * -.3]); }); ring(g, '#ffcf24', [0, .23, .55], .08, null, .2, .01); eyes(g, .19, .72, .34, .08); brows(g, .19, .84, .39); });
add('head', 'wolf', 'Wolf', '#5b6275', 'werewolf dog fox beast animal monster', (g, c) => { ball(g, c, [0, .6, -.04], [.38, .42, .38]); ball(g, c, [0, .43, .36], [.19, .15, .3]); ball(g, '#e4e7ee', [0, .32, .34], [.17, .09, .24]); ball(g, INK, [0, .5, .64], [.07, .05, .05], null, 0); teeth(g, .33, .55, .05, 4); teeth(g, .27, .52, .05, 2, true); two(s => { cone(g, c, [s * .24, 1.02, -.08], [.11, .3, .07], [0, 0, -s * .3]); cone(g, '#e4e7ee', [s * .24, .98, -.02], [.05, .17, .02], [0, 0, -s * .3], 0); cone(g, '#e4e7ee', [s * .34, .36, .14], [.06, .12, .05], [0, 0, s * 2.5], .012); }); eyes(g, .15, .66, .32, .06); brows(g, .16, .74, .36, INK, .12); });

// ---------- bodies: hips at y = 0, shoulders near y = 1.25 ----------
const shorts = (g, c) => box(g, c, [0, .04, 0], [.39, .22, .27]);
add('body', 'fighter', 'Fighter', SKIN, 'human normal torso chest', (g, c) => { shorts(g, '#2f7bff'); ball(g, c, [0, .5, 0], [.37, .48, .25]); box(g, c, [0, 1.0, 0], [.53, .37, .29]); two(s => box(g, shade(c, .12), [s * .24, 1.04, .24], [.2, .15, .08], null, 0)); box(g, INK, [0, .25, 0], [.4, .06, .29]); });
add('body', 'muscle', 'Muscle mountain', SKIN, 'strong huge torso chest abs', (g, c) => { shorts(g, '#f0304e'); ball(g, c, [0, .5, 0], [.4, .5, .28]); ball(g, c, [0, 1.06, -.04], [.72, .42, .34]); two(s => { ball(g, shade(c, .1), [s * .28, 1.06, .22], [.3, .22, .16]); for (let i = 0; i < 3; i++) ball(g, shade(c, .1), [s * .12, .72 - i * .16, .24], [.11, .075, .06], null, .01); }); box(g, '#ffcf24', [0, .25, 0], [.42, .07, .3]); }, { sh: .76 });
add('body', 'robot', 'Robot chest', '#ff7a3c', 'machine metal android torso', (g, c) => { box(g, shade(c, -.4), [0, .04, 0], [.34, .2, .26]); cyl(g, STEEL, [0, .38, 0], [.18, .22, .18]); box(g, c, [0, .97, 0], [.56, .42, .34]); box(g, '#16c7c0', [-.13, 1.05, .33], [.27, .18, .04]); ball(g, '#ffe14d', [.33, 1.15, .34], .07); ball(g, '#ff3d6e', [.33, .95, .34], .07); });
add('body', 'ribs', 'Rib cage', BONE, 'skeleton bone spooky torso', (g, c) => { box(g, c, [0, .05, 0], [.33, .13, .2]); for (let i = 0; i < 8; i++) ball(g, c, [0, .22 + i * .15, -.06], [.1, .085, .1]); for (let i = 0; i < 5; i++) ring(g, c, [0, .62 + i * .15, .02], [.32 + i * .035, .24, .4], [Math.PI / 2, 0, 0], .13, .014); box(g, c, [0, 1.33, 0], [.55, .05, .08]); });
add('body', 'barrel', 'Barrel', '#b5713a', 'wood round pirate torso', (g, c) => { ball(g, c, [0, .72, 0], [.6, .78, .52]); [.35, 1.08].forEach(y => ring(g, STEEL, [0, y, 0], [.55, .48, .5], [Math.PI / 2, 0, 0], .08)); cyl(g, STEEL, [0, .72, .52], [.08, .06, .08], [Math.PI / 2, 0, 0]); });
add('body', 'burger', 'Burger', '#f2a541', 'food hamburger torso', (g, c) => { ball(g, c, [0, .12, 0], [.56, .24, .46]); cyl(g, '#7a3b22', [0, .42, 0], [.6, .13, .5]); box(g, '#ffd02e', [0, .58, 0], [.58, .05, .5]); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ball(g, '#63cf4a', [Math.cos(a) * .5, .7, Math.sin(a) * .42], [.17, .07, .14]); } cyl(g, '#f0304e', [0, .8, 0], [.56, .07, .46]); ball(g, c, [0, .98, 0], [.6, .42, .5]); for (let i = 0; i < 9; i++) ball(g, BONE, [Math.sin(i * 2.1) * .3, 1.16 + (i % 3) * .03, .36 - (i % 3) * .06], [.03, .045, .03], null, 0); });
add('body', 'cactus', 'Cactus', '#36b36a', 'plant spiky desert torso', (g, c) => { pill(g, c, [0, .68, 0], .46, 1.6); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = .12 + i * .054; cone(g, BONE, [Math.cos(a) * .5, y, Math.sin(a) * .5], [.03, .09, .03], [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5], .008); } ball(g, '#ff5d8f', [.22, 1.3, .3], .1); });
add('body', 'spring', 'Spring', '#ffc914', 'coil bouncy torso', (g, c) => { shorts(g, '#7b61ff'); for (let i = 0; i < 8; i++) ring(g, i % 2 ? c : shade(c, -.18), [0, .3 + i * .115, 0], [.35, .3, .35], [Math.PI / 2 + .12, 0, 0], .17); box(g, '#7b61ff', [0, 1.24, 0], [.52, .13, .28]); });
add('body', 'egg', 'Egg', '#fff0c9', 'round humpty food torso', (g, c) => { ball(g, c, [0, .66, 0], [.58, .8, .52]); for (let i = 0; i < 6; i++) box(g, INK, [-.35 + i * .14, .62 + (i % 2) * .1, .49 - Math.abs(i - 2.5) * .03], [.09, .018, .03], [0, 0, i % 2 ? .65 : -.65], 0); });

// ---------- arms and legs ----------
const limbs = (cat, list) => list.forEach(([k, n, d, t]) => add(cat, k, n, d, t, LIMB[k]));
limbs('arm', [['human', 'Fighter arm', SKIN, 'human normal'], ['muscle', 'Muscle arm', SKIN, 'strong biceps huge'], ['noodle', 'Noodle arm', '#ffd97a', 'thin weak spaghetti'], ['robot', 'Robot arm', '#ff7a3c', 'machine metal'], ['bone', 'Bone arm', BONE, 'skeleton spooky'], ['tentacle', 'Tentacle', '#e05bb8', 'octopus squid sea'], ['spring', 'Spring arm', '#ffc914', 'coil bouncy'], ['cactus', 'Cactus arm', '#36b36a', 'plant spiky'], ['yeti', 'Yeti arm', '#dff4ff', 'fur hairy snow monster'], ['baggy', 'Baggy sleeve', '#2f7bff', 'clothes shirt']]);
limbs('leg', [['human', 'Fighter leg', SKIN, 'human normal'], ['muscle', 'Muscle leg', SKIN, 'strong huge thigh'], ['baggy', 'Baggy trousers', '#f5f5ff', 'karate clothes pants'], ['chicken', 'Chicken leg', '#ffffff', 'bird rooster thin'], ['robot', 'Robot leg', '#ff7a3c', 'machine metal'], ['bone', 'Bone leg', BONE, 'skeleton spooky'], ['peg', 'Peg leg', '#2f7bff', 'pirate wood'], ['tentacle', 'Tentacle leg', '#e05bb8', 'octopus squid'], ['spring', 'Spring leg', '#ffc914', 'coil bouncy'], ['noodle', 'Noodle leg', '#ffd97a', 'thin spaghetti'], ['cactus', 'Cactus leg', '#36b36a', 'plant spiky'], ['yeti', 'Yeti leg', '#dff4ff', 'fur hairy snow']]);

// ---------- hands: wrist at y = 0, thumb side is +z. nf = no separate fingers ----------
add('hand', 'human', 'Fighter hand', SKIN, 'human normal palm', (g, c) => box(g, c, [0, -.17, 0], [.1, .19, .18]));
add('hand', 'glove', 'Boxing glove', '#f0304e', 'boxer punch mitt', (g, c) => { cyl(g, '#ffffff', [0, -.05, 0], [.17, .09, .17]); ball(g, c, [0, -.34, .02], [.25, .29, .28]); ball(g, c, [0, -.26, .26], [.11, .18, .12], [-.3, 0, 0]); }, { nf: 1 });
add('hand', 'claw', 'Crab claw', '#ff5a36', 'pincer lobster sea', (g, c) => { ball(g, c, [0, -.2, 0], [.17, .24, .24]); cone(g, c, [0, -.52, .17], [.12, .28, .13], [Math.PI + .2, 0, 0]); cone(g, c, [0, -.5, -.15], [.1, .24, .1], [Math.PI - .2, 0, 0]); }, { nf: 1 });
add('hand', 'hook', 'Pirate hook', STEEL, 'captain metal', (g, c) => { cyl(g, '#5b2b1c', [0, -.08, 0], [.12, .12, .12], null, 1.3); cyl(g, c, [0, -.27, 0], [.035, .1, .035]); put(g, geo('hook', () => new THREE.TorusGeometry(1, .22, 10, 28, Math.PI * 1.35)), c, [0, -.5, 0], .15, [0, Math.PI / 2, 1.9]); }, { nf: 1 });
add('hand', 'paw', 'Paw', '#f4b860', 'cat dog bear animal', (g, c) => { ball(g, c, [0, -.2, 0], [.18, .23, .24]); for (let i = 0; i < 4; i++) ball(g, c, [0, -.39, (i - 1.5) * .11], [.1, .09, .07]); }, { nf: 1 });
add('hand', 'robot', 'Robot hand', STEEL, 'machine metal palm', (g, c) => { cyl(g, '#ff7a3c', [0, -.03, 0], [.13, .06, .13]); box(g, c, [0, -.19, 0], [.12, .17, .2]); ball(g, '#5dfff0', [0, -.19, 0], [.14, .06, .06], null, 0); });
add('hand', 'giant', 'Giant hand', SKIN, 'huge big palm', (g, c) => box(g, c, [0, -.26, 0], [.17, .29, .3]), { fk: 1.65 });
add('hand', 'flipper', 'Flipper', '#3fa7d6', 'seal penguin sea', (g, c) => ball(g, c, [0, -.34, 0], [.06, .4, .22]), { nf: 1 });

// ---------- fingers: one joint, drawn from y = 0 down to y = -L. tip marks the last joint ----------
add('fing', 'human', 'Fighter fingers', SKIN, 'human normal', (g, c, L, r) => pill(g, c, [0, -L / 2, 0], r, L + r));
add('fing', 'claws', 'Claws', '#4ecb5c', 'sharp monster nails', (g, c, L, r, tip) => tip ? cone(g, BONE, [0, -L * .75, 0], [r * .95, L * .8, r * .95], [Math.PI, 0, 0]) : pill(g, c, [0, -L / 2, 0], r, L + r));
add('fing', 'sausage', 'Sausages', '#e0603f', 'fat food hot dog', (g, c, L, r) => pill(g, c, [0, -L / 2, 0], r * 1.35, L + r * 1.8));
add('fing', 'bone', 'Bony fingers', BONE, 'skeleton spooky', (g, c, L, r) => { cyl(g, c, [0, -L / 2, 0], [r * .5, L / 2, r * .5]); ball(g, c, [0, 0, 0], r * .85); ball(g, c, [0, -L, 0], r * .75); });
add('fing', 'witch', 'Witch fingers', '#9bd15a', 'long nails spooky', (g, c, L, r, tip) => { pill(g, c, [0, -L * .7, 0], r * .75, L * 1.45); if (tip) cone(g, '#7b2cff', [0, -L * 1.75, 0], [r * .6, L * .45, r * .6], [Math.PI, 0, 0]); }, { k: 1.4 });
add('fing', 'robot', 'Robot fingers', STEEL, 'machine metal', (g, c, L, r) => { box(g, c, [0, -L / 2, 0], [r * .9, L * .42, r * .9]); ball(g, '#ff7a3c', [0, 0, 0], r * .8); });
add('fing', 'sucker', 'Sucker tips', '#8ad04a', 'frog gecko sticky', (g, c, L, r, tip) => { pill(g, c, [0, -L / 2, 0], r * .7, L + r); if (tip) ball(g, shade(c, .3), [0, -L, 0], r * 1.6); });
add('fing', 'chips', 'Chips', '#ffd02e', 'fries food potato', (g, c, L, r) => box(g, c, [0, -L * .55, 0], [r * .85, L * .62, r * .85]));

// ---------- feet: ankle at y = 0, the sole is near y = -0.22 ----------
add('foot', 'bare', 'Bare foot', SKIN, 'human toes normal', (g, c) => { box(g, c, [0, -.1, .12], [.16, .12, .3]); for (let i = 0; i < 5; i++) ball(g, c, [(i - 2) * .07, -.15, .43], [.045, .06, .07], null, .012); });
add('foot', 'sandal', 'Sandals', '#b5652d', 'shoes flip flops geta summer', (g, c) => { box(g, SKIN, [0, -.1, .12], [.15, .1, .29]); for (let i = 0; i < 5; i++) ball(g, SKIN, [(i - 2) * .065, -.14, .4], [.04, .05, .06], null, .012); box(g, c, [0, -.21, .13], [.18, .035, .33]); box(g, c, [0, -.05, .2], [.16, .03, .04], null, .012); box(g, c, [0, -.07, -.05], [.16, .03, .04], null, .012); });
add('foot', 'trainer', 'Trainers', '#f0304e', 'sneaker shoe sport', (g, c) => { box(g, c, [0, -.06, .1], [.19, .14, .32]); box(g, '#ffffff', [0, -.18, .11], [.21, .06, .36]); for (let i = 0; i < 3; i++) box(g, '#ffffff', [0, .06 - i * .015, .16 + i * .08], [.1, .015, .02], null, 0); });
add('foot', 'boot', 'Stomper boots', '#4a3b8f', 'shoe army heavy', (g, c) => { cyl(g, c, [0, .1, 0], [.2, .2, .2]); box(g, c, [0, -.09, .13], [.2, .13, .32]); box(g, INK, [0, -.2, .12], [.22, .06, .36]); two(s => ball(g, '#ffcf24', [s * .12, .05, .18], .04, null, .01)); });
add('foot', 'talon', 'Talons', '#ff9d1e', 'bird chicken claw', (g, c) => { [-.5, 0, .5].forEach(a => { pill(g, c, [Math.sin(a) * .2, -.15, Math.cos(a) * .2], .05, .42, [Math.PI / 2, 0, -a]); cone(g, INK, [Math.sin(a) * .44, -.16, Math.cos(a) * .44], [.04, .08, .04], [Math.PI / 2, 0, -a], 0); }); pill(g, c, [0, -.15, -.12], .05, .28, [Math.PI / 2, 0, 0]); ball(g, c, [0, -.06, 0], .1); });
add('foot', 'duck', 'Duck feet', '#ffb01e', 'webbed bird flipper', (g, c) => { box(g, c, [0, -.17, .2], [.28, .05, .34]); [-1, 0, 1].forEach(i => ball(g, c, [i * .19, -.17, .52], [.1, .05, .11])); cyl(g, c, [0, -.06, 0], [.08, .1, .08]); });
add('foot', 'robot', 'Robot foot', STEEL, 'machine metal', (g, c) => { box(g, c, [0, -.1, .1], [.22, .12, .34]); box(g, '#ff7a3c', [0, -.1, .4], [.18, .09, .08]); ball(g, '#ff7a3c', [0, .02, 0], .13); });
add('foot', 'hoof', 'Hoof', '#5b2b1c', 'horse bull goat animal', (g, c) => { cyl(g, c, [0, -.11, .05], [.21, .12, .24], null, .75); box(g, INK, [0, -.12, .25], [.015, .1, .05], null, 0); ball(g, BONE, [0, .04, 0], [.19, .1, .19]); });
add('foot', 'skate', 'Roller skate', '#16c7c0', 'wheels shoe', (g, c) => { box(g, c, [0, .02, .08], [.18, .16, .3]); box(g, '#ffffff', [0, -.13, .08], [.14, .03, .3]); two(s => [-.1, .28].forEach(z => cyl(g, '#ff5d8f', [s * .13, -.21, z], [.09, .05, .09], [0, 0, Math.PI / 2]))); });
add('foot', 'slipper', 'Bunny slippers', '#ffb3d1', 'rabbit shoe fluffy', (g, c) => { ball(g, c, [0, -.09, .14], [.21, .15, .34]); two(s => { ball(g, c, [s * .09, .16, .22], [.05, .17, .05], [-.4, 0, s * -.2]); ball(g, INK, [s * .08, -.02, .44], .025, null, 0); }); ball(g, '#ff4f87', [0, -.07, .48], .03, null, 0); });

// ---------- other: at = what it attaches to. x measures the part underneath so things fit any head or body ----------
// x.front(px, py) is how far forward the surface is there; x.top is the top of the head; x.w and x.d are half width and depth.
const other = (key, type, name, d, tags, at, f) => add('other', key, name, d, type + ' ' + tags, f, { type, at });
const stitch = (g, c, x, a, b, n) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), z = x.front(px, py) + .012; ball(g, c, [px, py, z], [.055, .028, .025], [0, 0, ang], 0); if (i % 2) box(g, INK, [px, py, z + .006], [.012, .065, .022], [0, 0, ang], 0); } };
other('gi', 'Clothes', 'Karate jacket', '#ffffff', 'gi judo top', 'body', (g, c, x) => { box(g, c, [0, .86, 0], [x.w + .05, .52, x.d + .05]); two(s => box(g, shade(c, -.28), [s * .13, 1.0, x.d + .07], [.045, .38, .03], [0, 0, s * -.35], 0)); box(g, INK, [0, .37, 0], [x.w + .03, .07, x.d + .08]); box(g, INK, [.08, .2, x.d + .1], [.05, .16, .03], [0, 0, .2]); });
other('tee', 'Clothes', 'Star T-shirt', '#ffd02e', 'tshirt top', 'body', (g, c, x) => { box(g, c, [0, .8, 0], [x.w + .05, .56, x.d + .05]); for (let i = 0; i < 5; i++) cone(g, '#f0304e', [Math.sin(i * 1.2566) * .1, .92 + Math.cos(i * 1.2566) * .1, x.d + .09], [.06, .1, .02], [0, 0, -i * 1.2566], 0); });
other('cape', 'Clothes', 'Cape', '#f0304e', 'hero cloak', 'body', (g, c, x) => { cyl(g, c, [0, .45, -x.d - .2], [.72, .95, .1], [.16, 0, 0], .62); two(s => ball(g, '#ffcf24', [s * .34, 1.3, x.d * .5], .08)); });
other('scarf', 'Clothes', 'Scarf', '#16c7c0', 'neck winter', 'body', (g, c) => { ring(g, c, [0, 1.42, 0], [.26, .26, .3], [Math.PI / 2, 0, 0], .36); box(g, c, [.2, 1.13, .36], [.09, .28, .05], [.1, 0, .15]); });
other('tutu', 'Clothes', 'Tutu', '#ff9ac6', 'skirt ballet dress', 'body', (g, c) => { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; ball(g, i % 2 ? c : shade(c, .4), [Math.cos(a) * .52, .16, Math.sin(a) * .44], [.2, .07, .16]); } });
other('belt', 'Clothes', 'Champion belt', '#ffcf24', 'gold wrestling winner', 'body', (g, c, x) => { box(g, INK, [0, .28, 0], [x.w2 + .03, .09, x.d2 + .03]); cyl(g, c, [0, .28, x.d2 + .05], [.2, .035, .17], [Math.PI / 2, 0, 0]); ball(g, '#f0304e', [0, .28, x.d2 + .1], [.07, .07, .03]); });
other('pads', 'Clothes', 'Spiky shoulders', '#7b61ff', 'armour punk pads', 'body', (g, c, x) => two(s => { ball(g, c, [s * x.sh, 1.35, 0], [.29, .2, .29]); [-.4, .15, .7].forEach(a => cone(g, STEEL, [s * (x.sh + Math.sin(a) * .25), 1.38 + Math.cos(a) * .22, 0], [.06, .13, .06], [0, 0, -s * a])); }));
other('tie', 'Clothes', 'Tie', '#f0304e', 'office smart suit', 'body', (g, c, x) => { const z = x.front(0, 1.0) + .04; box(g, c, [0, 1.25, z], [.07, .06, .04]); cone(g, c, [0, .85, z], [.12, .34, .03]); });
other('hockey', 'Masks', 'Hockey mask', '#ffffff', 'goalie face spooky', 'head', (g, c, x) => { const z = x.front(0, .55); ball(g, c, [0, .57, z], [.35, .43, .12]); two(s => ball(g, INK, [s * .14, .67, z + .1], [.07, .05, .03], null, 0)); for (let i = 0; i < 9; i++) ball(g, INK, [(i % 3 - 1) * .1, .46 - Math.floor(i / 3) * .08, z + .11], .016, null, 0); two(s => box(g, '#f0304e', [s * .2, .84, z + .07], [.03, .08, .03], [0, 0, s * .4], 0)); });
other('hero', 'Masks', 'Hero mask', INK, 'bandit superhero eye', 'head', (g, c, x) => { const z = x.front(0, .65); two(s => { ball(g, c, [s * .17, .65, z + .02], [.22, .13, .08], [0, 0, s * .15]); ball(g, '#ffffff', [s * .17, .65, z + .09], [.09, .05, .03], [0, 0, s * .2], 0); }); });
other('ninja', 'Masks', 'Ninja mask', '#4a3b8f', 'face cover', 'head', (g, c, x) => box(g, c, [0, .26, x.cz], [x.w + .03, .2, x.d + .04]));
other('gas', 'Masks', 'Gas mask', '#5a6b4a', 'breathing army', 'head', (g, c, x) => { const z = x.front(0, .5); ball(g, c, [0, .5, z], [.34, .38, .14]); two(s => { cyl(g, '#ffe14d', [s * .15, .64, z + .12], [.11, .03, .11], [Math.PI / 2, 0, 0]); cyl(g, STEEL, [s * .2, .27, z + .12], [.1, .09, .1], [Math.PI / 2, 0, s * .4]); }); });
other('eyescar', 'Scars', 'Eye scar', '#c22b4d', 'cut slash face', 'head', (g, c, x) => stitch(g, c, x, [.24, .92], [.13, .42], 7));
other('cheek', 'Scars', 'Cheek stitches', '#c22b4d', 'cut face frankenstein', 'head', (g, c, x) => stitch(g, c, x, [-.3, .48], [-.08, .36], 5));
other('chest', 'Scars', 'Chest X scar', '#c22b4d', 'cut cross slash', 'body', (g, c, x) => { stitch(g, c, x, [-.26, 1.22], [.26, .78], 9); stitch(g, c, x, [.26, 1.22], [-.26, .78], 9); });
other('belly', 'Scars', 'Belly scar', '#c22b4d', 'cut stomach stitches', 'body', (g, c, x) => stitch(g, c, x, [-.2, .5], [.2, .58], 7));
other('mohawk', 'Hair', 'Mohawk', '#ff3da5', 'punk spikes', 'head', (g, c, x) => { for (let i = 0; i < 6; i++) cone(g, i % 2 ? c : shade(c, .3), [0, x.top + .1 - Math.abs(i - 1.5) * .04, .25 - i * .12], [.07, .25, .1], [.3 - i * .22, 0, 0]); });
other('afro', 'Hair', 'Afro', '#5b2b1c', 'curly big', 'head', (g, c, x) => { for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .42 * Math.sqrt(i / 15); ball(g, c, [Math.cos(a) * r * 1.2, x.top + .16 - r * .45, Math.sin(a) * r - .1], .23); } });
other('tophat', 'Hats', 'Top hat', INK, 'smart magic', 'head', (g, c, x) => { cyl(g, c, [0, x.top, 0], [.48, .03, .48]); cyl(g, c, [0, x.top + .28, 0], [.3, .27, .3], null, 1.1); cyl(g, '#f0304e', [0, x.top + .1, 0], [.32, .06, .32]); });
other('crown', 'Hats', 'Crown', '#ffcf24', 'king queen gold', 'head', (g, c, x) => { cyl(g, c, [0, x.top + .03, 0], [.3, .09, .3]); for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; cone(g, c, [Math.sin(a) * .27, x.top + .2, Math.cos(a) * .27], [.07, .12, .06]); ball(g, '#f0304e', [Math.sin(a) * .3, x.top + .03, Math.cos(a) * .3], .04, null, .01); } });
other('band', 'Hats', 'Fighter headband', '#f0304e', 'karate ninja', 'head', (g, c, x) => { box(g, c, [0, .84, x.cz], [x.w2 + .03, .07, x.d2 + .03]); two(s => box(g, c, [s * .1, .68, x.cz - x.d2 - .14], [.05, .24, .02], [.4, 0, s * .25])); });
other('horns', 'Hats', 'Devil horns', '#f0304e', 'demon spooky', 'head', (g, c, x) => two(s => cone(g, c, [s * .23, x.top + .08, .05], [.09, .22, .09], [0, 0, -s * .3])));
other('shades', 'Extras', 'Sunglasses', INK, 'cool glasses', 'head', (g, c, x) => { const z = x.front(0, .66) + .07; two(s => box(g, c, [s * .18, .66, z], [.15, .1, .03])); box(g, c, [0, .7, z], [.08, .02, .02], null, 0); two(s => box(g, '#16c7c0', [s * .18 - .05, .69, z + .03], [.03, .05, .008], [0, 0, -.5], 0)); });
other('patch', 'Extras', 'Eye patch', INK, 'pirate', 'head', (g, c, x) => { ball(g, c, [.17, .65, x.front(.17, .65)], [.13, .13, .07]); });
other('wings', 'Extras', 'Wings', '#ffffff', 'angel bird fly', 'body', (g, c, x) => two(s => { for (let i = 0; i < 5; i++) ball(g, i % 2 ? c : shade(c, -.12), [s * (.45 + i * .17), 1.25 + i * .1 - i * i * .02, -x.d - .16], [.13, .5 - i * .05, .05], [0, 0, s * (-.25 - i * .16)]); }));
other('tail', 'Extras', 'Dragon tail', '#4ecb5c', 'lizard monkey', 'body', (g, c, x) => { for (let i = 0; i < 9; i++) { ball(g, c, [Math.sin(i * .5) * .16, .05 - i * .05 + i * i * .013, -.28 - i * .12], .17 - i * .014); if (i % 2) cone(g, '#ffcf24', [Math.sin(i * .5) * .16, .22 - i * .06 + i * i * .013, -.28 - i * .12], [.04, .08, .06]); } });
other('chain', 'Extras', 'Gold chain', '#ffcf24', 'necklace bling', 'body', (g, c, x) => { for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 2, px = a * .3, py = 1.02 + a * a * .28; ball(g, c, [px, py, x.front(px, py) + .04], .05, null, .012); } });

// Powers glow: they ignore the lights. Flames point up whichever way the hand turns, and flicker (see build in app.js).
let flameStep = 0;                                 // changes every time a fighter is built, so each picture of a move has different flames
const lit = (g, ge, c, p, s, o = 1, r) => {
  const m = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.position.set(...p); m.scale.set(...(typeof s === 'number' ? [s, s, s] : s)); m.rotation.set(...(r || [0, 0, 0])); g.add(m); return m;
};
function flames(g, c) {
  const f = new THREE.Group(), rnd = i => { const v = Math.sin(flameStep * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  f.position.y = -.26; f.userData.upright = true; g.add(f);
  const tongue = (col, n, r, h, o, k) => { for (let i = 0; i < n; i++) {
    const a = (i + rnd(k + i) * .6) / n * Math.PI * 2, d = r * (.4 + rnd(k + i + 20) * .6), hh = h * (.7 + rnd(k + i + 40) * .6);
    lit(f, cylGeo(.02), col, [Math.cos(a) * d, hh * .55, Math.sin(a) * d], [r * .55, hh, r * .55], o, [Math.sin(a) * .25, 0, -Math.cos(a) * .25]).userData.flick = { y: hh, ph: rnd(k + i + 60) * 9 };
  } };
  lit(f, ballGeo(), c, [0, 0, 0], .32, .45);
  tongue(c, 8, .2, .34, 1, 0);
  tongue(shade(c, .45), 6, .13, .26, 1, 100);
  tongue('#fff2b0', 4, .07, .18, 1, 200);
}
other('redeyes', 'Powers', 'Glowing red eyes', '#ff2030', 'glow laser evil angry power', 'head', (g, c, x) => two(s => {
  const z = x.front(s * .16, .65) + .015;
  lit(g, ballGeo(), c, [s * .16, .65, z], [.11, .085, .04]);
  lit(g, ballGeo(), shade(c, .75), [s * .16, .65, z + .03], [.05, .04, .02]);
  lit(g, ballGeo(), c, [s * .16, .65, z + .03], .16, .45);
}));
other('blazeeyes', 'Powers', 'Blazing eyes', '#ff2030', 'glow eye trails streaks red evil angry power rage', 'head', (g, c, x) => two(s => {
  const z = x.front(s * .16, .65) + .015;
  lit(g, ballGeo(), c, [s * .16, .65, z], [.1, .065, .04]);
  lit(g, ballGeo(), '#fff3b0', [s * .16, .65, z + .03], [.045, .035, .02]);
  lit(g, ballGeo(), c, [s * .16, .65, z + .03], .15, .45);
  for (let k = 0; k < 7; k++) {                    // a streak of light trailing back from each eye, thinning as it goes
    const t = k / 6, px = s * (.24 + t * .55), py = .68 + t * .18 + Math.sin(t * 3) * .05, pz = z - .05 - t * .5;
    lit(g, boxGeo(), k < 2 ? shade(c, .3) : c, [px, py, pz], [.1, .045 * (1 - t * .7), .05], k < 5 ? 1 : .7, [0, -s * .7, s * (.35 + t * .3)]);
  }
}));
other('bracers', 'Clothes', 'Spiked bracers', '#9fb4d8', 'steel metal armour arm guard spikes', 'hand', (g, c) => { cyl(g, c, [0, .16, 0], [.21, .15, .21], null, .92); cyl(g, shade(c, -.25), [0, .02, 0], [.22, .025, .22]); cyl(g, shade(c, -.25), [0, .3, 0], [.2, .025, .2]); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone(g, BONE, [Math.cos(a) * .22, .16, Math.sin(a) * .22], [.045, .1, .045], [Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2], .012); } });
other('chain', 'Extras', 'Arm chain', '#aab3c2', 'chains metal wrapped heavy prisoner', 'hand', (g, c) => { for (let i = 0; i < 12; i++) { const a = i * .9; ring(g, i % 2 ? c : shade(c, -.2), [Math.cos(a) * .19, .36 + i * .018, Math.sin(a) * .19], [.05, .035, .05], [i % 2 ? Math.PI / 2 : 0, a, 0], .3, .01); } });
other('runes', 'Powers', 'Glowing runes', '#ff8a1f', 'magic marks tattoo symbols glow fire', 'body', (g, c, x) => { [[-.22, 1.15], [.2, 1.05], [-.08, .82], [.15, .7]].forEach(([px, py], i) => { const z = x.front(px, py) + .01; lit(g, boxGeo(), c, [px, py, z], [.09, .015, .015], 1, [0, 0, .6 + i]); lit(g, boxGeo(), c, [px + .03, py - .03, z], [.015, .06, .015], 1, [0, 0, i * .4]); lit(g, ballGeo(), c, [px, py, z], .09, .3); }); two(s => { lit(g, boxGeo(), c, [s * (x.sh + .02), 1.18, x.d * .6], [.015, .1, .015], 1, [0, 0, s * .5]); lit(g, boxGeo(), c, [s * (x.sh + .02), 1.18, x.d * .6], [.07, .015, .015], 1); }); });
other('plate', 'Clothes', 'Shoulder plate', '#8c95a6', 'armour metal battered scratched pauldron', 'body', (g, c, x) => { ball(g, c, [x.sh + .02, 1.4, 0], [.34, .2, .32], [0, 0, -.35]); ball(g, shade(c, -.2), [x.sh + .1, 1.28, 0], [.32, .1, .3], [0, 0, -.35]); for (let i = 0; i < 3; i++) box(g, INK, [x.sh - .06 + i * .07, 1.47 - i * .03, .3], [.012, .1, .02], [0, 0, -.6], 0); two(s => ball(g, shade(c, .3), [x.sh + s * .14, 1.38, .26], .03, null, .008)); });
other('firefists', 'Powers', 'Fire fists', '#ff6a1a', 'flame flaming burning hands punch power', 'hand', (g, c) => flames(g, c));
other('mane', 'Hair', 'Shaggy mane', '#4a5062', 'fur wolf lion beast werewolf wild', 'head', (g, c, x) => { for (let i = 0; i < 14; i++) { const a = -2.2 + i / 13 * 4.4, r = .4; cone(g, i % 2 ? c : shade(c, .15), [Math.sin(a) * r, .55 + Math.cos(a) * r * .9, -.1 - Math.abs(Math.cos(a)) * .05], [.1, .22, .08], [0, 0, -a]); } for (let i = 0; i < 5; i++) cone(g, c, [(i - 2) * .12, x.top - .02, -.15], [.09, .2, .09], [-.5, 0, (i - 2) * .3]); });
other('fur', 'Extras', 'Fur tufts', '#4a5062', 'shaggy wolf werewolf beast hairy shoulders', 'body', (g, c, x) => two(s => { for (let i = 0; i < 5; i++) cone(g, i % 2 ? c : shade(c, .15), [s * (x.sh - .1 + i * .06), 1.42 - i * .07, -.05 + i * .03], [.09, .22, .08], [0, 0, -s * (.4 + i * .25)]); for (let i = 0; i < 3; i++) cone(g, shade(c, .3), [s * (.12 + i * .1), 1.3 - i * .05, x.d + .05], [.06, .14, .05], [Math.PI - .3, 0, s * .2]); }));
other('belts', 'Clothes', 'Leather belts', '#6b4226', 'brown strap buckle biker', 'body', (g, c, x) => { box(g, c, [0, .3, 0], [x.w2 + .07, .1, x.d2 + .09]); box(g, shade(c, -.2), [0, .46, 0], [x.w2 + .05, .08, x.d2 + .07], [0, 0, .12]); [[.2, .3], [-.1, .46]].forEach(([px, py]) => { box(g, '#d9a441', [px, py, x.d2 + .11], [.08, .07, .02], null, .012); box(g, c, [px, py, x.d2 + .13], [.03, .05, .02], null, 0); }); });
other('kbelt', 'Clothes', 'Karate belt', '#2f7fd0', 'sash blue black brown', 'body', (g, c, x) => { box(g, c, [0, .37, 0], [x.w + .05, .075, x.d + .1]); ball(g, c, [.1, .37, x.d + .12], [.08, .06, .05]); [[.05, -.25], [.15, .3]].forEach(([px, r]) => box(g, c, [px, .18, x.d + .13], [.055, .19, .03], [0, 0, r])); });
other('gitrim', 'Clothes', 'Trimmed jacket', '#f6efdc', 'gi karate judo training top brown', 'body', (g, c, x) => { box(g, c, [0, .86, 0], [x.w + .05, .52, x.d + .05]); two(s => box(g, '#9a5a2a', [s * .13, 1.0, x.d + .07], [.05, .4, .03], [0, 0, s * -.35], 0)); box(g, '#9a5a2a', [0, .4, x.d + .07], [.07, .06, .03], null, 0); });
other('tails', 'Hats', 'Long headband', '#e98a2c', 'karate ribbon tails flowing', 'head', (g, c, x) => { box(g, c, [0, .84, x.cz], [x.w2 + .03, .075, x.d2 + .03]); ball(g, c, [0, .82, x.cz - x.d2 - .06], .07); [[.06, .55, .5], [-.05, .7, .35]].forEach(([px, py, r], i) => { for (let k = 0; k < 4; k++) box(g, c, [px + k * .02, py - k * .05 + i * .1, x.cz - x.d2 - .2 - k * .16], [.07 - k * .008, .025, .1], [r - k * .08, 0, 0]); }); });
other('brighteyes', 'Extras', 'Bright eyes', '#1fb5b0', 'anime big eye colour color blue green', 'head', (g, c, x) => two(s => { const z = x.front(s * .14, .58) + .01; ball(g, '#ffffff', [s * .14, .58, z], [.1, .11, .04], null, .016); ball(g, c, [s * .13, .57, z + .03], [.065, .08, .02], null, 0); ball(g, INK, [s * .13, .57, z + .045], [.03, .04, .01], null, 0); ball(g, '#ffffff', [s * .11, .61, z + .055], .015, null, 0); }));
other('wraps', 'Clothes', 'Wrist wraps', '#f4f1e8', 'bandage tape wrap hands', 'hand', (g, c) => { for (let i = 0; i < 3; i++) cyl(g, c, [0, -.02 + i * .07, 0], [.19, .035, .17]); });
other('ankles', 'Clothes', 'Ankle wraps', '#d9dde6', 'bandage tape wrap feet legs', 'foot', (g, c) => { for (let i = 0; i < 3; i++) cyl(g, c, [0, .1 + i * .07, 0], [.17, .035, .17]); });

// ---------- parts made for the Third Strike fighters ----------
const halfGeo = s => geo('half' + s, () => new THREE.SphereGeometry(1, 20, 20, s * Math.PI / 2, Math.PI));   // s -1 is the fighter's right half, 1 the left
function face(g, c, skull) {
  skull(); box(g, c, [0, .26, .05], [.23, .14, .26]);
  eyes(g, .14, .58, .33, .085); brows(g, .15, .71, .37, INK, .1);
  ball(g, shade(c, -.1), [0, .48, .4], [.05, .08, .07], null, 0); box(g, INK, [0, .3, .32], [.1, .02, .03], null, 0);
}
add('head', 'face', 'Plain face', SKIN, 'human man woman bald', (g, c) => { face(g, c, () => ball(g, c, [0, .56, 0], [.37, .46, .39])); two(s => ball(g, c, [s * .37, .52, 0], [.06, .11, .08])); }, { skin: 1 });
add('head', 'split', 'Two-tone face', '#f0403a', 'half red blue fire ice', (g, c) => face(g, c, () => { put(g, halfGeo(-1), c, [0, .56, 0], [.37, .46, .39]); put(g, halfGeo(1), '#3f86ff', [0, .56, 0], [.37, .46, .39]); }), { skin: 1 });
add('head', 'iron', 'Iron mask', STEEL, 'metal robot mystery', (g, c) => { ball(g, c, [0, .55, 0], [.38, .47, .39]); box(g, shade(c, .25), [0, .5, .2], [.28, .34, .22]); two(s => box(g, INK, [s * .12, .6, .41], [.075, .035, .03], [0, 0, s * .15], 0)); box(g, INK, [0, .32, .41], [.12, .018, .03], null, 0); two(s => ball(g, shade(c, -.3), [s * .22, .78, .36], .03, null, 0)); });
add('head', 'blob', 'Shapeshifter', '#f2f0ff', 'smooth white blank alien', (g, c) => { ball(g, c, [0, .58, 0], [.33, .5, .38]); two(s => ball(g, '#ff3d6e', [s * .13, .6, .34], [.075, .03, .03], [0, 0, s * .4], 0)); }, { skin: 1 });
add('body', 'slim', 'Slim fighter', SKIN, 'human thin woman man torso', (g, c) => { box(g, '#2f7bff', [0, .04, 0], [.35, .22, .25]); ball(g, c, [0, .5, 0], [.28, .5, .21]); box(g, c, [0, 1.0, 0], [.42, .33, .25]); }, { sh: .52 });
add('body', 'split', 'Two-tone body', '#f0403a', 'half red blue fire ice strong', (g, c) => { box(g, '#ffffff', [0, .04, 0], [.39, .22, .27]); [[-1, c], [1, '#3f86ff']].forEach(([s, k]) => { put(g, halfGeo(s), k, [0, .5, 0], [.4, .5, .28]); put(g, halfGeo(s), k, [0, 1.06, -.04], [.72, .42, .34]); ball(g, shade(k, .12), [s * .28, 1.06, .22], [.27, .2, .15]); for (let i = 0; i < 3; i++) ball(g, shade(k, .12), [s * .12, .72 - i * .16, .24], [.11, .075, .06], null, .01); }); }, { sh: .76 });

const hairCap = (g, c, x) => ball(g, c, [0, x.top - .25, -.08], [.42, .33, .42]);
other('short', 'Hair', 'Short hair', '#3b2417', 'boy', 'head', (g, c, x) => { hairCap(g, c, x); [-.2, 0, .2].forEach(p => cone(g, c, [p, x.top - .1, .28], [.11, .13, .07], [2.5, 0, p], .012)); });
other('spiky', 'Hair', 'Spiky hair', '#e8402a', 'wild', 'head', (g, c, x) => { hairCap(g, c, x); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .3 * Math.sqrt(i / 12); cone(g, c, [Math.cos(a) * r * 1.2, x.top + .12 - r * .4, Math.sin(a) * r - .08], [.11, .2, .11], [Math.sin(a) * r * 2.5, 0, -Math.cos(a) * r * 2.5]); } });
other('long', 'Hair', 'Long hair', '#f7cf4a', 'girl rock', 'head', (g, c, x) => { hairCap(g, c, x); ball(g, c, [0, x.top - .62, -.27], [.4, .56, .2]); two(s => ball(g, c, [s * .37, x.top - .55, -.03], [.09, .42, .15])); });
other('pony', 'Hair', 'Ponytail', '#5b3320', 'girl braid', 'head', (g, c, x) => { hairCap(g, c, x); for (let i = 0; i < 6; i++) ball(g, c, [0, x.top - .08 - i * i * .045, -.48 - i * .07], .14 - i * .012); ring(g, '#f0304e', [0, x.top - .08, -.42], .12, null, .3); });
other('buns', 'Hair', 'Hair buns', '#4a2a1a', 'girl ox horns', 'head', (g, c, x) => { hairCap(g, c, x); two(s => { ball(g, '#ffffff', [s * .38, x.top - .04, -.08], .17); ring(g, '#ffcf24', [s * .31, x.top - .1, -.08], .12, [0, Math.PI / 2, 0], .25, .01); box(g, '#ffffff', [s * .46, x.top - .36, -.08], [.035, .2, .03], [0, 0, s * .12]); }); });
other('beard', 'Hair', 'Long beard', '#f4f1ea', 'old wise', 'head', (g, c, x) => { const z = x.front(0, .28); cone(g, c, [0, .06, z - .04], [.2, .28, .09], [Math.PI, 0, 0]); });
other('tash', 'Hair', 'Moustache', '#20130d', 'gentleman', 'head', (g, c, x) => { const z = x.front(0, .37) + .02; two(s => ball(g, c, [s * .08, .37, z], [.1, .035, .035], [0, 0, s * -.25], 0)); });
other('cap', 'Hats', 'Cap', '#2f7bff', 'baseball', 'head', (g, c, x) => { ball(g, c, [0, x.top - .2, -.05], [.44, .31, .45]); box(g, shade(c, -.2), [0, x.top - .2, .48], [.3, .03, .22], [.12, 0, 0]); });
other('fedora', 'Hats', 'Detective hat', '#8a6a42', 'fedora spy', 'head', (g, c, x) => { cyl(g, c, [0, x.top - .08, 0], [.6, .03, .62]); cyl(g, c, [0, x.top + .11, 0], [.4, .19, .42], null, .8); cyl(g, INK, [0, x.top, 0], [.41, .05, .43]); });

other('tank', 'Clothes', 'Plain top', '#ffffff', 'vest shirt tank', 'body', (g, c, x) => box(g, c, [0, .82, 0], [x.w + .04, .54, x.d + .05]));
other('crop', 'Clothes', 'Crop top', '#ffffff', 'bikini sport', 'body', (g, c, x) => box(g, c, [0, 1.06, 0], [x.w + .03, .2, x.d + .05]));
other('waist', 'Clothes', 'Waistcoat', '#3d6fd6', 'suit smart boxer', 'body', (g, c, x) => { box(g, c, [0, .82, 0], [x.w + .04, .54, x.d + .05]); cone(g, '#ffffff', [0, 1.1, x.d + .08], [.17, .24, .03], [Math.PI, 0, 0]); for (let i = 0; i < 3; i++) ball(g, '#ffcf24', [0, .78 - i * .13, x.d + .09], .03, null, 0); two(s => ball(g, '#f0304e', [s * .08, 1.28, x.d + .09], [.09, .05, .04])); });
other('braces', 'Clothes', 'Braces', '#2f8f4e', 'straps dungarees overalls', 'body', (g, c, x) => two(s => { for (let i = 0; i < 8; i++) { const y = .34 + i * .125; box(g, c, [s * .25, y, x.front(s * .25, y) + .015], [.06, .08, .03], null, 0); } }));
other('dress', 'Clothes', 'Fighting dress', '#2f7bff', 'qipao girl', 'body', (g, c, x) => { box(g, c, [0, .8, 0], [x.w + .04, .56, x.d + .05]); two(s => { box(g, c, [0, -.06, s * (x.d + .06)], [.24, .42, .03], [-s * .08, 0, 0]); box(g, '#ffcf24', [0, -.43, s * (x.d + .1)], [.24, .035, .035], null, 0); }); box(g, '#ffffff', [0, .34, 0], [x.w2 + .1, .07, x.d2 + .1]); box(g, '#ffcf24', [.1, 1.12, x.d + .07], [.2, .025, .02], [0, 0, -.5], 0); });
other('coat', 'Clothes', 'Trench coat', '#b08a55', 'long jacket spy', 'body', (g, c, x) => { box(g, c, [0, .84, 0], [x.w + .06, .56, x.d + .07]); cyl(g, c, [0, -.08, -.04], [.6, .48, .5], null, .78); box(g, INK, [0, .34, 0], [x.w + .02, .06, x.d + .1]); two(s => box(g, shade(c, -.2), [s * .14, 1.14, x.d + .08], [.07, .22, .03], [0, 0, s * -.4])); });
other('trunks', 'Clothes', 'Trunks', '#ffffff', 'shorts pants', 'body', (g, c) => box(g, c, [0, .04, 0], [.42, .24, .3]));
other('loin', 'Clothes', 'Loincloth', '#ffffff', 'cloth shorts', 'body', (g, c) => { box(g, c, [0, .05, 0], [.42, .23, .3]); two(s => box(g, c, [0, -.24, s * .31], [.17, .3, .025], [-s * .08, 0, 0])); });
