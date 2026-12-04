// Poses for the game's sprite sheet. The order and cell size must match src/weird/weird_fighter.c in the game.
const SHEET = { cols: 8, rows: 5, w: 192, h: 160, ox: 96, oy: 150, px: 23.5 };   // px = pixels per unit of height
const GAME_POSES = (() => {
  const out = [], guardL = [-.95, .25, -1.3], guardR = [-.6, .3, -1.7], legF = [-.45, .15, .5], legB = [.25, .2, .4];
  // arm: [forward, outward, elbow]   leg: [forward, outward, knee, 1 if the foot should not stay flat]
  const add = (armL, armR, legL, legR, lean = .08, more = {}) => out.push({ armL, armR, legL, legR, lean, yaw: 1.05, curl: 1.1, ...more });
  const low = [[-1.5, .25, 2.1], [-1.0, .3, 2.2]], air = [[-1.2, .12, 1.7], [-.5, .12, 1.4]];
  for (let i = 0; i < 4; i++) add([-.95 + i % 2 * .06, .25, -1.3], [-.6 - i % 2 * .05, .3, -1.7], legF, legB, .08, { dy: [0, -.03, -.06, -.03][i] });        // 0 idle
  for (let i = 0; i < 6; i++) { const s = Math.sin(i / 6 * Math.PI * 2), c = Math.cos(i / 6 * Math.PI * 2); add(guardL, guardR, [-.1 - s * .5, .1, .3 + Math.max(0, c) * .6], [-.1 + s * .5, .1, .3 + Math.max(0, -c) * .6]); }   // 4 walk
  add(guardL, guardR, ...low, .3);                                                  // 10 crouch
  add([-1.2, .3, -1.2], [-.8, .4, -1.5], ...air, .05);                              // 11 jump up
  add([-1.5, .7, -.6], [-1.1, .8, -.7], [-.5, .15, .8], [.1, .15, .7], .1);         // 12 jump down
  add([-1.5, -.1, -1.5], [-1.4, -.1, -1.6], legF, legB, -.12);                      // 13 block
  add([-1.5, -.1, -1.5], [-1.4, -.1, -1.6], ...low, .12);                           // 14 crouching block
  add(guardL, [.5, .35, -1.9], legF, legB, 0);                                      // 15 punch ready
  add([-1.55, 0, -.04], guardR, legF, legB, .12);                                   // 16 light punch
  add([-.5, .4, -1.8], [-1.6, -.05, -.02], [-.75, .15, .75], [.6, .15, .1], .28);   // 17 heavy punch
  add(guardL, guardR, legB, [-1.3, .15, 1.9, 1], -.05);                             // 18 kick ready
  add([-.7, .5, -1.2], [.1, .6, -1.1], [.1, .1, .12], [-1.5, .08, .05, 1], -.25);   // 19 light kick
  add([-.5, .7, -1.0], [.3, .8, -.8], [.12, .1, .12], [-2.1, .08, .05, 1], -.45);   // 20 heavy kick
  add(guardL, [-1.6, 0, -.04], ...low, .25);                                        // 21 crouching punch
  add(guardL, [.4, .5, -.7], low[0], [-1.35, .1, .04, 1], .05);                     // 22 sweep
  add(guardL, [-1.1, .05, -.05], ...air, .3);                                       // 23 jumping punch
  add([-.9, .6, -.9], [.2, .7, -.8], [-1.1, .1, 1.9], [-.95, .08, .04, 1], 0);      // 24 jumping kick
  add([-1.5, -.12, -.12], [-1.5, -.12, -.12], [-.8, .18, .85], [.65, .18, .1], .22, { curl: .1 });   // 25 special, palms out
  add([-.4, .4, -1.6], [-2.95, .05, -.05], [-1.1, .1, 1.5], [.15, .08, .2], -.08);  // 26 rising uppercut
  add([-.5, .6, -.8], [-.2, .7, -.9], [-.15, .2, .4], [.3, .2, .35], -.42, { curl: .4 });            // 27 hit
  add([-.6, .6, -.8], [-.3, .7, -.9], ...low, -.2, { curl: .4 });                   // 28 hit while crouching
  add([-1.5, .5, -.3], [-1.3, .5, -.3], [-.8, .15, .5, 1], [-.5, .15, .5, 1], .3, { tip: -1.15, curl: .3 });   // 29 knocked flying
  add([-.1, .7, -.2], [-.1, .7, -.2], [-.05, .15, .1, 1], [-.12, .15, .2, 1], 0, { tip: -1.57, curl: .3 });    // 30 lying down
  add([-1.45, .1, -.35], [-1.45, .1, -.35], legF, legB, .25, { curl: .7 });         // 31 grab
  add([-2.8, .3, -.25], [-2.8, .3, -.25], [0, .2, 0], [0, .2, 0], -.06, { yaw: .5 });                // 32 win
  add([-2.6, .45, -.6], [-2.6, .45, -.6], [0, .2, .1], [0, .2, .1], 0, { yaw: .5 });                 // 33 win
  add([-.3, .05, -.1], [-.3, .05, -.1], [-.2, .12, .4], [-.1, .12, .4], .5, { curl: .3 });           // 34 lose
  add([-.5, .3, -1.6], [.5, .3, -1.4], [-.9, .1, .7], [.7, .1, .5], .4);            // 35 dash
  add(guardL, [.3, .3, -1.9], ...low, .25);                                         // 36 crouching attack ready
  return out;
})();
