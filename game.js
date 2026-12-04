// Animations for the game's sprite sheet: 32 clips of 8 frames, one clip per half row.
// The clip order, cell size and PHOTOS must match src/weird/weird_fighter.c in the game.
const SHEET = { cols: 16, rows: 16, w: 192, h: 160, ox: 96, oy: 150, px: 23.5 };   // px = pixels per unit of height
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i] || 0, t)) : typeof a === 'number' ? a + (b - a) * t : t < .5 ? a : b;
const blend = (p, q, t) => { const o = {}; for (const k in { ...p, ...q }) o[k] = mix(k in p ? p[k] : 0, k in q ? q[k] : 0, t); if (!('lift' in p && 'lift' in q)) { delete o.lift; if (t >= .5 ? 'lift' in q : 'lift' in p) o.lift = (t >= .5 ? q : p).lift; } return o; };
const GAME_POSES = (() => {
  const out = [], TAU = Math.PI * 2, each = f => { for (let i = 0; i < 8; i++) out.push(f(i)); };
  // arm: [forward, outward, elbow]   leg: [forward, outward, knee, 1 if the foot should not stay flat]
  // leg that puts the foot z in front of the hips, with the hips h above the ground
  const foot = (z, h, up = 0, out = .13) => { const y = h - up, d = Math.min(1.555, Math.hypot(z, y)), k = 2 * Math.acos(d / 1.56); return [-Math.atan2(z, y) - k / 2, out, k, 0]; };
  // planted feet l and r, hips at height h and moved forward by s
  const feet = (l, r, h, s = 0) => ({ legL: foot(l - s, h), legR: foot(r - s, h), dx: s });
  const base = { armL: [-1.05, .2, -1.35], armR: [-.65, .3, -1.8], ...feet(.5, -.5, 1.42), lean: .1, twist: -.2, yaw: 1.05, curl: 1.1 };
  const pose = (from, more) => ({ ...from, ...more });
  const low = pose(base, { ...feet(.5, -.42, .78), lean: .36, armL: [-1.25, .2, -1.2], armR: [-.95, .3, -1.6] });
  const air = pose(base, { legL: [-1.15, .12, 1.6, 1], legR: [-.35, .14, 1.3, 1], lean: .12, dx: 0, lift: 1.5 });
  // play a list of [frame, pose] with smooth movement in between
  const keys = list => each(i => { let n = list.findIndex(k => k[0] >= i); if (n < 0) return list[list.length - 1][1]; if (!n) return list[0][1]; const [a, p] = list[n - 1], [b, q] = list[n], t = (i - a) / (b - a); return blend(p, q, t * t * (3 - 2 * t)); });
  // point an arm straight at the opponent whatever the body is doing (up: how far above level, in radians)
  const reach = (p, arm, up, elbow = -.03) => {
    const turn = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)], l = p.lean || 0;
    let [x, z] = turn(Math.cos(up), 0, p.yaw), y = Math.sin(up);
    [y, z] = [y * Math.cos(l) + z * Math.sin(l), z * Math.cos(l) - y * Math.sin(l)]; [x, z] = turn(x, z, p.twist || 0);
    return { ...p, [arm]: [Math.atan2(-z, -y), Math.asin(x) * (arm === 'armL' ? 1 : -1), elbow] };
  };
  // attack: frames 0-2 wind up, 3-4 hit, 5-7 return
  const hit = (from, wind, strike, limb, after) => {
    const w = pose(from, wind); let s = pose(from, strike), big; if ('aim' in strike) { s = reach(s, limb.replace('hand', 'arm'), strike.aim); big = limb; delete s.aim; }
    const f = after ? pose(s, after) : blend(s, from, -.04);
    out.push(blend(from, w, .55), w, blend(w, s, .3), { ...s, big, trail: [limb, w, s] }, { ...f, big }, blend(f, from, .3), blend(f, from, .65), blend(f, from, .92));
  };
  each(i => { const s = Math.sin(i / 8 * TAU), c = Math.cos(i / 8 * TAU); return pose(base, { ...feet(.5, -.5, 1.4 + s * .055, c * .05), armL: [-1.05 + c * .09, .2, -1.35 - s * .08], armR: [-.65 - c * .08, .3, -1.8 + s * .08], lean: .1 + c * .03 }); });                          // 0 idle
  each(i => { const t = i / 8 * TAU, st = a => [Math.cos(a) * .52, Math.max(0, -Math.sin(a)) * .34], [a, u] = st(t), [b, v] = st(t + Math.PI), h = 1.43 + Math.cos(t * 2) * -.04; return pose(base, { legL: foot(a, h, u), legR: foot(b, h, v), armL: [-1.0 - b * .25, .2, -1.35], armR: [-.65 - a * .25, .3, -1.75], twist: -.2 + a * .25 }); });   // 1 walk
  each(i => i < 4 ? blend(base, low, [.25, .55, .85, 1][i]) : pose(low, { ...feet(.5, -.42, .78 + Math.sin((i - 4) / 4 * TAU) * .025) }));                                                                                     // 2 crouch
  keys([[0, pose(air, { legL: [-.35, .1, .35, 1], legR: [.2, .12, .25, 1], armL: [-2.3, .4, -.7], armR: [-1.9, .5, -.9], lean: -.05 })], [3, air], [4, pose(air, { legL: [-1.4, .14, 1.9, 1] })], [7, pose(air, { legL: [-.6, .15, .7, 1], legR: [.1, .2, .45, 1], armL: [-1.4, .8, -.5], armR: [-1.1, .9, -.6] })]]);          // 3 jump
  each(i => pose(air, { legL: [-1.9, .12, 2.1, 1], legR: [-1.6, .14, 2.2, 1], armL: [-1.2, .1, -1.7], armR: [-1.1, .1, -1.8], lean: .6, tip: i / 8 * TAU, lift: 2.5 }));                                                        // 4 somersault
  keys([[0, pose(base, { ...feet(.5, -.5, 1.2, .2), lean: .4 })], [2, pose(base, { legL: [-1.1, .1, .8, 1], legR: [.75, .1, .25, 1], lean: .45, dx: .2 })], [5, pose(base, { ...feet(.8, -.6, 1.15, .1), lean: .35 })], [7, base]]);            // 5 dash
  keys([[0, pose(base, { ...feet(.5, -.5, 1.2, -.2), lean: -.1 })], [2, pose(base, { legL: [-.7, .1, .3, 1], legR: [-.1, .1, .9, 1], lean: -.2, dx: -.1 })], [5, pose(base, { ...feet(.6, -.7, 1.15, -.1), lean: .05 })], [7, base]]);           // 6 hop back
  const cover = { armL: [-1.65, -.1, -1.45], armR: [-1.5, -.12, -1.6] };
  keys([[0, blend(base, pose(base, { ...cover }), .6)], [1, pose(base, { ...cover, ...feet(.5, -.6, 1.3, -.25), lean: -.22 })], [7, pose(base, { ...cover, ...feet(.5, -.55, 1.36, -.08), lean: -.08 })]]);                                       // 7 block
  keys([[0, blend(low, pose(low, { ...cover }), .6)], [1, pose(low, { ...cover, ...feet(.5, -.5, .74, -.2), lean: .08 })], [7, pose(low, { ...cover, lean: .2 })]]);                                                                            // 8 crouching block
  hit(base, { armL: [-.5, .2, -2.3], twist: .25, ...feet(.5, -.5, 1.36, -.12) }, { aim: .02, twist: -.75, yaw: 1.2, ...feet(.8, -.6, 1.3, .35), lean: .16, armR: [-.9, .15, -2.1] }, 'handL');   // 9 jab
  hit(base, { armR: [-.75, .75, -2.35], twist: -.85, ...feet(.5, -.5, 1.32, -.2) }, { aim: .08, twist: .8, ...feet(.85, -.7, 1.24, .45), lean: .2, armL: [-.8, .2, -2.2] }, 'handR');   // 10 cross
  hit(base, { armR: [-2.5, .75, -1.5], twist: -1.1, ...feet(.4, -.65, 1.2, -.4), lean: -.22 }, { aim: -.12, twist: 1.05, ...feet(1.2, -.95, .98, .75), lean: .42, armL: [.35, .5, -1.6] }, 'handR');   // 11 haymaker
  const chamber = [-1.55, .1, 2.1, 1];
  hit(base, { legL: foot(0, 1.5), legR: [-1.1, .1, 1.6, 1], lean: 0 }, { legL: foot(-.1, 1.48), legR: [-1.12, .06, .06, 1], lean: -.1, dx: .25 }, 'footR');                                                                                     // 12 low kick
  hit(base, { legL: foot(0, 1.5), legR: chamber, lean: -.15, yaw: .7 }, { legL: foot(-.2, 1.48), legR: [-1.65, .06, .03, 1], lean: -.38, dx: .35, yaw: 1.3, armR: [.35, .5, -.9] }, 'footR');                                                    // 13 side kick
  hit(base, { legL: foot(0, 1.45), legR: [-.6, .5, 1.9, 1], lean: .1, yaw: .1, twist: -.5 }, { legL: foot(-.2, 1.5), legR: [-2.2, .06, .02, 1], lean: -.6, dx: .35, yaw: 1.35, armR: [.6, .6, -.5], armL: [-.5, .7, -1.2] }, 'footR', { yaw: 1.7 });   // 14 high kick
  hit(low, { armL: [-.5, .2, -2.3], twist: .2 }, { aim: .02, twist: -.75, yaw: 1.2, ...feet(.7, -.42, .78, .3), lean: .2, armR: [-.9, .15, -2.1] }, 'handL');   // 15 crouching jab
  hit(low, { armR: [.2, .3, -1.4], twist: -.7, ...feet(.5, -.42, .66) }, { armR: [-2.85, .05, -.15], twist: .9, ...feet(.5, -.45, 1.45, .2), lean: -.12, armL: [-.4, .4, -1.9] }, 'handR');                                                       // 16 rising punch
  hit(low, { legR: [-1.7, .1, 2.2, 1], legL: foot(-.1, .72), lean: .1 }, { legL: foot(-.25, .7), legR: [-1.2, .05, .04, 1], lean: -.08, dx: .2 }, 'footR');                                                                                     // 17 crouching kick
  hit(low, { legL: foot(-.1, .68), legR: [-1.0, .7, 1.2, 1], yaw: -.5, lean: .3 }, { legL: foot(-.3, .62), legR: [-1.25, .05, .02, 1], lean: -.25, dx: .45, yaw: 1.25, armR: [.7, .5, -.2], armL: [-.8, .6, -.8] }, 'footR', { yaw: 1.7 });     // 18 sweep
  hit(air, { armR: [-2.5, .6, -1.5], twist: -.9, lean: -.1 }, { aim: -.6, twist: .95, lean: .4, armL: [.2, .6, -1.4], legR: [.15, .14, 1.5, 1] }, 'handR');   // 19 jumping punch
  hit(air, { legR: [-1.6, .1, 2.1, 1] }, { legR: [-1.12, .06, .03, 1], legL: [-1.2, .15, 2.1, 1], lean: -.05, armL: [-.8, .7, -.9], armR: [.4, .7, -.7] }, 'footR');                                                                              // 20 jumping kick
  const cup = { armL: [-.2, -.35, -1.75], armR: [.35, .05, -1.75], twist: .85, ...feet(.55, -.55, 1.18, -.3), lean: .12, curl: .3 }, push = { armL: [-1.5, -.1, -.08], armR: [-1.5, -.1, -.08], twist: 0, ...feet(.95, -.8, 1.0, .45), lean: .22, curl: .05 };
  keys([[0, blend(base, pose(base, cup), .6)], [2, pose(base, cup)], [3, pose(base, { ...push, lean: .32 })], [4, pose(base, push)], [7, blend(pose(base, push), base, .85)]]);                                                                    // 21 fireball
  const rise = { ...air, armR: [-3.0, .04, -.04], armL: [-.1, .4, -1.7], legL: [-1.5, .1, 2.0, 1], legR: [.15, .1, .25, 1], lean: -.1, twist: .8, lift: 1.6 }, dip = pose(low, { armR: [.3, .25, -1.5], twist: -.8, ...feet(.5, -.4, .68, .1) });
  out.push(blend(base, dip, .7), dip, blend(dip, pose(base, { armR: [-1.8, .05, -1.2], twist: .3, ...feet(.5, -.4, 1.2, .2) }), .7), { ...rise, trail: ['handR', dip, rise] }, { ...rise, yaw: 2.2 }, { ...rise, yaw: 3.6, armR: [-2.7, .2, -.3] }, { ...blend(rise, air, .6), yaw: 5.4 }, { ...blend(rise, air, .95), yaw: 1.05 + TAU });   // 22 rising uppercut
  each(i => { const p = y => ({ ...air, legL: [.05, .05, .15, 1], legR: [-1.6, .12, .03, 1], armL: [-.6, 1.0, -.6], armR: [-.4, 1.0, -.6], lean: 0, twist: 0, lift: 1.6, yaw: y }); const y = 1.05 + i / 8 * TAU; return { ...p(y), trail: ['footR', p(y - 1.1), p(y)] }; });                                          // 23 spinning kick
  const ouch = pose(base, { ...feet(.5, -.65, 1.3, -.35), lean: -.5, twist: .5, nod: -.45, armL: [-.6, .6, -.7], armR: [-.1, .7, -.8], curl: .4 });
  keys([[0, blend(base, ouch, .75)], [1, ouch], [3, blend(ouch, base, .15)], [7, blend(ouch, base, .9)]]);                                                                                                                                       // 24 hit
  const oof = pose(low, { ...feet(.5, -.5, .74, -.3), lean: -.15, twist: .4, nod: -.4, armL: [-.7, .6, -.7], armR: [-.3, .7, -.8], curl: .4 });
  keys([[0, blend(low, oof, .75)], [1, oof], [3, blend(oof, low, .15)], [7, blend(oof, low, .9)]]);                                                                                                                                              // 25 crouching hit
  const limp = { ...base, armL: [-1.6, .6, -.3], armR: [-1.4, .7, -.3], legL: [-.9, .15, .5, 1], legR: [-.5, .18, .6, 1], lean: .35, twist: 0, dx: 0, curl: .3, nod: -.3 };
  keys([[0, { ...limp, tip: -.5, lift: 1.6 }], [3, { ...limp, tip: -1.15, lift: 1.4 }], [7, { ...limp, tip: -1.9, lift: 1.1, legL: [-.4, .15, .4, 1] }]]);                                                                                       // 26 knocked flying
  const flat = { ...limp, armL: [-.15, .75, -.2], armR: [-.1, .75, -.2], legL: [-.05, .15, .1, 1], legR: [-.12, .18, .2, 1], lean: 0, tip: -1.57, nod: 0 };
  keys([[0, flat], [2, { ...flat, lean: .7, legL: [-1.5, .12, 2.0, 1], legR: [-1.2, .12, 2.0, 1], tip: -1.1 }], [4, pose(low, { tip: -.15, lean: .55, curl: .4 })], [5, low], [7, base]]);                                                       // 27 get up
  keys([[0, pose(base, { armL: [-1.4, .35, -.5], armR: [-1.4, .35, -.5], twist: 0, ...feet(.8, -.5, 1.3, .35), lean: .25, curl: .4 })], [2, pose(base, { armL: [-1.3, -.1, -1.2], armR: [-1.3, -.1, -1.2], twist: -.5, ...feet(.5, -.5, 1.1), lean: 0 })], [5, pose(base, { armL: [-2.2, 0, -.3], armR: [-2.2, 0, -.3], yaw: -.6, twist: .7, ...feet(.5, -.5, 1.3), lean: .3 })], [7, base]]);   // 28 throw
  each(i => { const u = Math.abs(Math.sin(i / 8 * Math.PI)); return pose(base, { ...feet(.12, -.12, 1.5 - u * .12), yaw: .5, twist: 0, lean: -.08, armR: [-2.7 - u * .25, .15, -.9 + u * .8], armL: [.25, .75, -1.6], nod: -.12 * u }); });       // 29 win
  keys([[0, ouch], [4, pose(base, { ...feet(.35, -.35, .9), lean: .6, nod: .4, twist: 0, armL: [-.6, .05, -.1], armR: [-.6, .05, -.1], curl: .3 })], [7, pose(base, { ...feet(.3, -.35, .7), lean: .75, nod: .5, twist: 0, armL: [-.8, .05, -.1], armR: [-.8, .05, -.1], curl: .3 })]]);   // 30 lose
  each(i => ({ ...flat, legL: [-.05 - [.5, .35, .15, 0, 0, 0, 0, 0][i], .15, .1, 1], lean: [.35, .2, .08, 0, 0, 0, 0, 0][i] }));                                                                                                                // 31 lying down
  return out;
})();

// Pictures below the animations, for the character select screen and the opening.
// see: how much of the fighter is in shot, in head heights. up: where the top of the head goes. cx: where the head goes across.
const PHOTOS = [
  { x: 0, w: 448, h: 256, see: 1.6, up: .07, cx: .4, pose: { ...GAME_POSES[0], yaw: .75, twist: 0, armL: [-.9, .25, -1.75], armR: [-.15, .4, -.9] } },          // chest up
  { x: 448, w: 448, h: 256, see: 1.02, up: .08, cx: .5, pose: { ...GAME_POSES[0], yaw: .7, twist: 0, nod: .06, armL: [-.2, .2, -.4], armR: [-.2, .2, -.4] } },     // face
  { x: 896, w: 448, h: 256, see: 1.9, up: .1, cx: .4, pose: { ...GAME_POSES[92], yaw: .8, lean: .12, dx: 0 } },                                                 // throwing a punch
  { x: 1344, w: 64, h: 48, see: 1.15, up: .05, cx: .5, pose: { ...GAME_POSES[0], yaw: .7, twist: 0, armL: [-.2, .2, -.4], armR: [-.2, .2, -.4] } },              // little face
  { x: 1408, w: 40, h: 24, see: .95, up: .03, cx: .5, pose: { ...GAME_POSES[0], yaw: .7, twist: 0, armL: [-.2, .2, -.4], armR: [-.2, .2, -.4] } }                // tiny face
];
const PHOTO_H = 256, NAME = { x: 1344, y: 48, w: 128, h: 24 }, TILTED = { x: 1344, y: 72, w: 128, h: 96 };
