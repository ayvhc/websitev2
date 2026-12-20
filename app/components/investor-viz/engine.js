/*
 * Investor visualization engine.
 *
 * One persistent SVG follows a single black dot through five scenes:
 *   0 Without Being Asked   - the dot swims down while the crowd moves sideways
 *   1 The Founder           - the dot stretches each corner of a pentagon like a rubber band
 *   2 The Team              - two dots join; each hops and its skill icon pops up
 *   3 Pain Intensity        - their orbits become rings that flow outward
 *   4 The Rest of the Puzzle - the rings break into a rotating 3D particle sphere
 *
 * Every scene and transition writes into one flat numeric state vector; a single
 * renderer applies it to a fixed pool of SVG elements. Transitions blend from the
 * actual on-screen snapshot, intermediate transitions are never skipped, and
 * reverse scrolling plays them backwards.
 *
 * API: createInvestorViz(svgElement, options) -> { goTo(n), jump(n), cut(n), replay(),
 *      setSpeed(x), state(), pause(), resume(), destroy(), config }
 */
export function createInvestorViz(svg, options) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const CFG = Object.assign({
    t12: 1.8,          // scene 1 -> 2
    t23: 1.6,          // scene 2 -> 3
    t34: 2.9,          // scene 3 -> 4 (orbits laying rings)
    t45: 2.6,          // scene 4 -> 5
    iconDur: 0.55,     // per icon emergence
    iconStagger: 0.3,
    pulse: 2.2,        // seconds for the rings to move out by one spacing
    rotY: 20,          // seconds per revolution around Y
    rotX: 55,          // seconds per revolution around X
    blendIn: 0.3,      // fraction of a transition used to absorb the snapshot
    settle: 0.45,      // seconds of blending into the next idle
    catchUp: 1.7,      // speed-up when more transitions are queued
    onChange: null
  }, options || {});

  /* ---------- math ---------- */
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const easeInQuad = t => t * t;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeInOutSine = t => -(Math.cos(Math.PI * t) - 1) / 2;
  const easeOutBack = (t, c1 = 1.70158) => { const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
  const deg = r => ((r * 180 / Math.PI) % 360 + 360) % 360;
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- geometry constants (viewBox 1000 x 1000) ---------- */
  const C = 500;
  const MAIN_R = 7, SIDE_R = 5;
  const PR0 = 150;                      // starting (small) pentagon circumradius
  const H0 = PR0 * Math.cos(Math.PI / 5); // its edge distance from the centre
  // scene 2: the dot pushes each corner out by a different amount, in this order
  const CORNER_ORDER = [0, 2, 4, 1, 3];
  const CORNER_PUSH = [78, 120, 10, 58, 36];  // top, upper right (most), lower right, lower left (medium), upper left (less)   // top, upper right, lower right, lower left, upper left
  const R0 = 65, SP = 70, NRING = 3;    // concentric rings (radii 100, 170, 240 at rest; 170 = slide 3 spacing)
  const SR = 300, FOCAL = 1100;         // sphere radius, perspective focal length
  const SIDE_D = 170;                   // scene 3 spacing

  /* ---------- state vector layout ---------- */
  const N = 80, NR = 10, SPI = 8;   // ring slots; slots 8-9 are spiral transfer trails (r=start, k=end radius)
  const M = 0, TP = 10;       // main: x y r o trailOp, then TP trail points (x y), dot end first
  const PE = M + 5 + TP * 2;  // pentagon: 10 coords, o, draw, 5 edge bulges, ghost o
  const IC = PE + 18;         // icons: 3 x (scale o dy)
  const RG = IC + 9, RF = 5;      // rings: 8 x (r o f rot k)  (6 concentric + 2 orbit tails)
  const PT = RG + NR * RF, PF = 8; // particles: x y r gray o z trailLen trailOp
  const LEN = PT + N * PF;

  const setM = (s, x, y, r, o, tl, to) => {   // straight vertical trail of length tl above the dot
    s[M] = x; s[M + 1] = y; s[M + 2] = r; s[M + 3] = o; s[M + 4] = to;
    for (let i = 0; i < TP; i++) { s[M + 5 + i * 2] = x; s[M + 6 + i * 2] = y - tl * i / (TP - 1); }
  };
  const setI = (s, k, sc, o, dy) => { const b = IC + k * 3; s[b] = sc; s[b + 1] = o; s[b + 2] = dy; };
  const setR = (s, i, r, o, f, rot, k) => { const b = RG + i * RF; s[b] = r; s[b + 1] = o; s[b + 2] = f; s[b + 3] = rot; s[b + 4] = k; };
  const setP = (s, i, x, y, r, g, o, z, tl, to) => { const b = PT + i * PF; s[b] = x; s[b + 1] = y; s[b + 2] = r; s[b + 3] = g; s[b + 4] = o; s[b + 5] = z; s[b + 6] = tl; s[b + 7] = to; };

  /* ---------- precomputed data ---------- */
  // Scene 1 crowd: 6 rows x 5, loosely jittered, gap around the centre row
  // 4 rows in a compact band; dots only show inside the middle of the frame (see writeCrowd)
  const ROWS = [320, 425, 575, 680], CW = 1100, CROWD_V = 38;
  const crowd = [];
  { const rnd = mulberry32(11);
    for (let r = 0; r < ROWS.length; r++) for (let c = 0; c < 5; c++)
      crowd.push({ x0: c * CW / 5 + (r % 2) * CW / 10 + (rnd() - .5) * 46, y: ROWS[r] + (rnd() - .5) * 18 }); }

  // Pentagon base angles, vertex up
  const PANG = [0, 1, 2, 3, 4].map(k => -Math.PI / 2 + k * TAU / 5);

  // Scene 4 -> 5 particles: ring fragments and their sphere destinations
  const RING_N = [15, 26, 37];                     // 78 particles, proportional to radius
  const PHI = RING_N.map((_, i) => i * 0.31);
  const FLAT = [];
  RING_N.forEach((n, i) => { for (let j = 0; j < n; j++) FLAT.push({ ring: i, th: PHI[i] + TAU * (j + .5) / n }); });
  const NP = FLAT.length;
  { const rnd = mulberry32(5), golden = Math.PI * (3 - Math.sqrt(5)), targets = [];
    for (let j = 0; j < NP; j++) {
      const yy = 1 - 2 * (j + .5) / NP, rad = Math.sqrt(1 - yy * yy), th = j * golden + (rnd() - .5) * .35;
      const rr = SR * (0.42 + 0.58 * Math.sqrt(rnd()));
      targets.push({ x: Math.cos(th) * rad * rr, y: yy * rr, z: Math.sin(th) * rad * rr });
    }
    // match ring fragments to targets by screen angle, so motion stays mostly radial
    const fa = FLAT.map((f, i) => ({ i, a: ((f.th % TAU) + TAU) % TAU })).sort((a, b) => a.a - b.a);
    const ta = targets.map((t, i) => ({ i, a: (Math.atan2(t.y, t.x) + TAU) % TAU })).sort((a, b) => a.a - b.a);
    fa.forEach((f, k) => { FLAT[f.i].t = targets[ta[k].i]; });
  }
  const WY = TAU / CFG.rotY, WX = TAU / CFG.rotX, TILT = 0.38;
  const T45S = 0.6 * CFG.t45;                     // seconds of rotation ramp inside the transition
  const AY_END = WY * T45S / 2, AX_END = TILT + WX * T45S / 2;
  const rot5 = { ay: AY_END, ax: AX_END };

  function project(x, y, z, ay, ax) {
    const ca = Math.cos(ay), sa = Math.sin(ay), cb = Math.cos(ax), sb = Math.sin(ax);
    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
    const y2 = y * cb - z1 * sb, z2 = y * sb + z1 * cb;
    const k = FOCAL / (FOCAL + z2);
    return [C + x1 * k, C + y2 * k, z2, k];
  }
  function depthParticle(s, i, X, Y, z, k, alpha) {
    const d = clamp((z + SR) / (2 * SR));
    setP(s, i, X, Y, 3.4 * k, lerp(.30, .80, d), alpha * lerp(1, .42, d), z, 0, 0);
  }

  /* ---------- building blocks ---------- */
  function blank(s) {
    s.fill(0);
    setM(s, C, C, MAIN_R, 1, 0, 0);
    writePent(s, C, C, null, 1, 0, 1, null, 0);
    for (let i = 0; i < NR; i++) setR(s, i, 100, 0, 1, 0, 0);
    for (let i = 0; i < N; i++) setP(s, i, C, C, 0, .7, 0, 0, 0, 0);
  }
  function writeCrowd(s, G, camY, alpha) {
    for (let i = 0; i < crowd.length; i++) {
      const c = crowd[i];
      let x = (c.x0 - CROWD_V * G) % CW; if (x < 0) x += CW; x -= 50;
      const edge = smooth(190, 300, x) * (1 - smooth(700, 810, x));   // fade in/out well inside the frame
      const o = alpha * edge;
      setP(s, i, x, c.y - camY, 4, .72, o, 0, 30, o);
    }
  }
  // Pentagon defined by its five edge lines (normal angle, distance h from centre).
  // Edge k runs from vertex k to vertex k+1; vertex k = intersection of edges k-1 and k.
  const ENORM = PANG.map(a => a + Math.PI / 5);
  function pentVerts(cx, cy, h) {
    const V = [];
    for (let k = 0; k < 5; k++) {
      const j = (k + 4) % 5;
      const a1 = ENORM[j], a2 = ENORM[k];
      const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
      const det = c1 * s2 - s1 * c2;
      V.push([cx + (h[j] * s2 - h[k] * s1) / det, cy + (c1 * h[k] - c2 * h[j]) / det]);
    }
    return V;
  }
  const H_REG = [H0, H0, H0, H0, H0];
  function writePent(s, cx, cy, h, sc, o, draw, bulge, ghostO) {
    const hh = (h || H_REG).map(v => v * sc);
    const V = pentVerts(cx, cy, hh);
    for (let k = 0; k < 5; k++) { s[PE + k * 2] = V[k][0]; s[PE + k * 2 + 1] = V[k][1]; s[PE + 12 + k] = bulge ? bulge[k] : 0; }
    s[PE + 10] = o; s[PE + 11] = draw; s[PE + 17] = ghostO;
  }
  // fades in near the centre, then lightens steadily outward to nothing at the edge
  const ringOp = u => smooth(0, .22, u) * Math.pow(clamp(1 - u), 1.1) * .95;

  /* =================== IDLE ANIMATIONS (t = seconds in scene) =================== */
  // Scene 1: the dot swims down, then back up, in spring-like strokes: a quick push, a glide,
  // a small overshoot and a settle. Each stroke travels a slightly different distance.
  // The trail points away from the direction of travel and its length follows the speed.
  const BOB = { amp: 56, stroke: 2.1, move: 1.35, over: .07, trail: .75, maxTrail: 60, deadzone: 3, sway: 9 };
  const hash = k => { const x = Math.sin(k * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
  // 0 -> 1: eases in gently, glides past the target by a few percent, then settles back with a soft wobble
  function springStep(tau) {
    if (tau < BOB.move) return (1 + BOB.over) * easeInOutSine(tau / BOB.move);
    const sp = tau - BOB.move, k = 4.5, w = 9;
    return 1 + BOB.over * Math.exp(-k * sp) * (Math.cos(w * sp) + k / w * Math.sin(w * sp));
  }
  const strokeTarget = k => C + (k % 2 === 0 ? 1 : -1) * BOB.amp * (.72 + .5 * hash(k));   // even strokes go down
  function bobY(t) {
    const D = BOB.stroke;
    t = Math.max(t, 0);
    const k = Math.floor(t / D), tau = t - k * D;
    const from = k <= 0 ? C : strokeTarget(k - 1), to = strokeTarget(Math.max(k, 0));
    const endFix = (1 - springStep(D)) * smooth(0, 1, tau / D);   // lands exactly on target by the stroke's end
    return from + (to - from) * (springStep(tau) + endFix);
  }
  function idle1(t, s, G) {
    blank(s);
    writeCrowd(s, G, 0, 1);
    const y = bobY(t), v = (bobY(t + 1 / 240) - bobY(t - 1 / 240)) * 120;   // + is downward
    const x = C + BOB.sway * Math.sin(TAU * t / 7.3);
    // softer response: a dead zone ignores the small settle wobble, and the length eases toward its cap
    const raw = v * BOB.trail, mag = Math.max(0, Math.abs(raw) - BOB.deadzone);
    const tl = Math.sign(raw) * BOB.maxTrail * (1 - Math.exp(-mag / BOB.maxTrail));   // + puts the trail above
    setM(s, x, y, MAIN_R, 1, tl, Math.abs(tl) > 1 ? .5 * smooth(1, 8, Math.abs(tl)) : 0);
  }

  // Scene 2: the dot pushes each edge once. Every push leaves that edge further out by a
  // different amount, so the small pentagon becomes a new, irregular one. Then everything rests.
  const PUSH_T = { rest: .35, reach: .5, stretch: .58, hold: .24, back: .85 };   // dot touches each corner for 0.82 s
  PUSH_T.push = PUSH_T.stretch + PUSH_T.hold;
  const PUSH_L = PUSH_T.rest + PUSH_T.reach + PUSH_T.push + PUSH_T.back;   // seconds per edge
  const SEQ2_END = 5 * PUSH_L + .4;
  // corner k sits at distance rad[k] from the centre along PANG[k]; edges stay straight
  function writePentR(s, cx, cy, rad, sc, o, draw, ghostO) {
    for (let k = 0; k < 5; k++) {
      s[PE + k * 2] = cx + rad[k] * sc * Math.cos(PANG[k]); s[PE + k * 2 + 1] = cy + rad[k] * sc * Math.sin(PANG[k]);
      s[PE + 12 + k] = 0;
    }
    s[PE + 10] = o; s[PE + 11] = draw; s[PE + 17] = ghostO;
  }
  const CORNER_GAP = MAIN_R / Math.sin(.3 * Math.PI);   // dot centre to corner when touching both edges (108° corner)
  function scene2State(t) {
    const rad = [PR0, PR0, PR0, PR0, PR0];
    let d = 0, k = 0;
    const done = Math.min(5, Math.floor(t / PUSH_L));
    for (let n = 0; n < done; n++) rad[CORNER_ORDER[n]] += CORNER_PUSH[CORNER_ORDER[n]];
    const OVER = 40, STRAIN = 6;   // how far past its new place the band is stretched, plus a last bit of strain while held
    const recoil = (D, sp) => (OVER + STRAIN) * Math.exp(-4.2 * sp) * Math.cos(10 * sp) + D * .05 * Math.exp(-4 * sp) * Math.sin(9 * sp);
    if (done > 0) {   // the last pushed corner is still springing back
      const kp = CORNER_ORDER[done - 1], sp = t - (done - 1) * PUSH_L - (PUSH_T.rest + PUSH_T.reach + PUSH_T.push);
      rad[kp] += recoil(CORNER_PUSH[kp], sp);
    }
    if (done < 5) {
      k = CORNER_ORDER[done];
      const D = CORNER_PUSH[k], c = t - done * PUSH_L, rOld = rad[k], contact = rOld - CORNER_GAP;
      const t1 = PUSH_T.rest, t2 = t1 + PUSH_T.reach, t3 = t2 + PUSH_T.push;
      if (c < t1) d = 0;
      else if (c < t2) d = contact * easeInQuad((c - t1) / PUSH_T.reach);
      else if (c < t3) {
        const c2 = c - t2;
        if (c2 < PUSH_T.stretch) d = contact + (D + OVER) * (1 - Math.pow(1 - c2 / PUSH_T.stretch, 2.2)); // slows as the band tightens
        else { const h = (c2 - PUSH_T.stretch) / PUSH_T.hold; d = contact + D + OVER + STRAIN * easeInOutSine(h) + .8 * Math.sin(h * Math.PI * 6) * Math.sin(h * Math.PI); }
        rad[k] = d + CORNER_GAP;                         // the corner sticks to the dot the whole time
      } else {
        const x = Math.min((c - t3) / PUSH_T.back, 1), sp = c - t3;
        d = (contact + D + OVER + STRAIN) * (1 - easeOutBack(x, 1.25));   // the band snaps and flings the dot back
        rad[k] = rOld + D + recoil(D, sp);              // corner settles at its new, further-out place
      }
    }
    const ghost = .9 * smooth(PUSH_T.rest + PUSH_T.reach, PUSH_T.rest + PUSH_T.reach + .5, t);
    return { rad, dx: d * Math.cos(PANG[k]), dy: d * Math.sin(PANG[k]), ghost };
  }
  function idle2(t, s) {
    blank(s);
    const st = scene2State(t);
    setM(s, C + st.dx, C + st.dy, MAIN_R, 1, 0, 0);
    writePentR(s, C, C, st.rad, 1, 1, 1, st.ghost);
  }

  const ICON_X = [C - SIDE_D, C, C + SIDE_D];
  // Scene 3: each dot hops and its icon pops up above it: middle (bulb), then right (wrench),
  // then left (bar chart). Each hop starts before the previous icon has finished appearing.
  const HOP = { order: [1, 2, 0], first: .25, gap: .55, dur: .6, height: 26, iconLag: .18 };
  function hop(x) {            // 0..1 -> height fraction: quick rise, softer fall, small landing dip
    if (x <= 0 || x >= 1.25) return 0;
    if (x < 1) return Math.sin(Math.PI * Math.pow(x, .8));
    const l = (x - 1) / .25; return -.12 * Math.sin(Math.PI * l);
  }
  function idle3(t, s) {
    blank(s);
    const lift = [0, 0, 0];
    for (let n = 0; n < 3; n++) {
      const k = HOP.order[n], tj = HOP.first + n * HOP.gap;
      lift[k] = HOP.height * hop((t - tj) / HOP.dur);
      const tk = tj + HOP.iconLag, x = (t - tk) / CFG.iconDur;
      if (x <= 0) setI(s, k, 0, 0, 0);
      else if (x < 1) setI(s, k, .55 + .45 * easeOutBack(x, 1.6), smooth(0, .5, x), 20 * (1 - easeOutCubic(x)));
      else setI(s, k, 1, 1, -3 * Math.sin(TAU * (t - tk - CFG.iconDur) / 4.6 + k * .9) * smooth(0, 1, t - tk - CFG.iconDur));
    }
    setP(s, 0, C - SIDE_D, C - lift[0], SIDE_R, .62, 1, 0, 0, 0);
    setP(s, 1, C + SIDE_D, C - lift[2], SIDE_R, .62, 1, 0, 0, 0);
    setM(s, C, C - lift[1], MAIN_R, 1, 0, 0);
  }

  // Scene 4: rings flow outward at a constant speed. A new ring fades in at the centre as the
  // outermost one fades away, so the spacing and weight stay even the whole time.
  function idle4(t, s) {
    blank(s);
    const ph = (.5 + t / CFG.pulse) % 1;
    for (let i = 0; i < NRING; i++) {
      const u = (i + ph) / NRING;
      setR(s, i, R0 + (i + ph) * SP, ringOp(u), 1, 0, 0);
    }
    setM(s, C, C, MAIN_R + .7 * Math.sin(TAU * t / CFG.pulse), 1, 0, 0);
  }

  function idle5(t, s) {
    blank(s);
    const ay = AY_END + WY * t, ax = AX_END + WX * t;
    rot5.ay = ay; rot5.ax = ax;
    for (let j = 0; j < NP; j++) {
      const q = FLAT[j].t, P = project(q.x, q.y, q.z, ay, ax);
      depthParticle(s, j, P[0], P[1], P[2], P[3], 1);
    }
  }

  /* =================== TRANSITIONS (p = 0..1, forward direction) =================== */
  function A12(p) {   // dot's screen offset while the camera tracks it
    if (p < .2) return 46 * easeInOutSine(p / .2);
    if (p < .56) return 46 - 110 * easeInOutSine((p - .2) / .36);
    if (p < .8) return -64 + 64 * easeInQuad((p - .56) / .24);
    const x = (p - .8) / .2; return 15 * Math.sin(Math.PI * x) * Math.exp(-1.2 * x) * (1 - x);
  }
  const CAM12 = 900;
  const cam12 = p => CAM12 * easeInOutCubic(clamp(p / .86));
  function T12(p, ctx, s) {
    blank(s);
    const cam = cam12(p);
    writeCrowd(s, ctx.G, cam, 1 - smooth(.3, .75, p));
    const wy = q => A12(clamp(q)) + cam12(clamp(q));
    const v = Math.abs(wy(p + .01) - wy(p - .01)) / .02 / CFG.t12;
    const fadeT = 1 - smooth(.8, .97, p);
    setM(s, C, C + A12(p), MAIN_R, 1, clamp(36 + v * .07, 20, 150) * fadeT + 0.01, .5 * fadeT);
    writePent(s, C, C + CAM12 - cam, null, 1, 1, easeInOutCubic(clamp((p - .3) / .45)), null, 0);
  }

  function T23(p, ctx, s) {
    blank(s);
    const st = scene2State(SEQ2_END), fadeP = 1 - smooth(.1, .6, p);
    writePentR(s, C, C, st.rad, 1 + .05 * easeOutCubic(p), fadeP, 1, st.ghost * (1 - smooth(.05, .5, p)));
    const eL = easeOutCubic(clamp((p - .28) / .52)), eR = easeOutCubic(clamp((p - .48) / .52));   // left arrives first, then right
    setP(s, 0, lerp(-60, C - SIDE_D, eL), C, SIDE_R, .62, smooth(.28, .4, p), 0, 0, 0);
    setP(s, 1, lerp(1060, C + SIDE_D, eR), C, SIDE_R, .62, smooth(.48, .6, p), 0, 0, 0);
  }

  // Both dots first orbit together at their slide 3 distance, each drawing half of the middle ring.
  // When it closes, one spirals inward to draw the inner ring and the other outward for the outer one.
  const MOVE = .55, SPLIT = .5, LAST = SPLIT + MOVE + 1;   // revolutions: shared half-turn, curved transfer, own ring
  const REV = LAST / Math.pow(.86, 1.35);               // rings complete at p = 0.86, then the dots fade into them
  const ORBITERS = [
    { pi: 1, off: 0,       to: R0 + 2.5 * SP, half: 1, ring: 2, spiral: 8 },   // right dot: outer ring
    { pi: 0, off: Math.PI, to: R0 + .5 * SP,  half: 6, ring: 0, spiral: 9 }    // left dot: inner ring
  ];
  const orbitR = (a, to) => lerp(SIDE_D, to, easeInOutSine(clamp((a - SPLIT) / MOVE)));
  // In the last part of the transition the rings start drifting outward, reaching exactly the
  // scene 4 flow speed at the end, so the hand-off has no stop-and-start.
  const DRIFT_P0 = .6;
  const drift34 = p => { const q = Math.max(0, p - DRIFT_P0) * CFG.t34; return q * q / (2 * (1 - DRIFT_P0) * CFG.t34 * CFG.pulse); };
  function T34(p, ctx, s) {
    blank(s);
    const dr = drift34(p);
    const e = clamp(p / .16);
    for (let k = 0; k < 3; k++) setI(s, k, 1 - .7 * easeInQuad(e), 1 - smooth(0, 1, e), -8 * e);
    const a = REV * Math.pow(p, 1.35);         // revolutions travelled; speed rises gently
    const fade = smooth(.8, 1, p);             // dots absorbed into their final rings
    for (const D of ORBITERS) {
      const r = orbitR(a, D.to) + dr * SP, th = TAU * a + D.off;
      setP(s, D.pi, C + r * Math.cos(th), C + r * Math.sin(th), SIDE_R - 2 * fade, .62, 1 - fade, 0, 0, 0);
      // shared middle ring: each dot draws its half; once closed, ring 1 alone holds the full circle
      const opMid = ringOp((1.5 + dr) / NRING);
      if (a < SPLIT) setR(s, D.half, SIDE_D, opMid * (.6 + .8 * a), a, deg(D.off), 0);
      else if (D.half === 1) setR(s, 1, SIDE_D + dr * SP, opMid, 1, 0, 0);
      // curved transfer: only the dot moves; no trail until it reaches its own radius
      const arrive = SPLIT + MOVE, f = clamp(a - arrive);
      // own ring, drawn from the point of arrival
      if (f > 0) setR(s, D.ring, D.to + dr * SP, ringOp((D.ring + .5 + dr) / NRING) * (.6 + .4 * f), f, deg(TAU * arrive + D.off), 0);
    }
  }

  function T45(p, ctx, s) {
    blank(s);
    const dlt = .22 * easeOutCubic(clamp(p / .45));
    const ringFade = 1 - smooth(.28, .46, p), frag = .92 * smooth(.15, .4, p);
    const rr = [];
    for (let i = 0; i < NRING; i++) {
      rr[i] = R0 + (i + .5 + dlt) * SP;
      setR(s, i, rr[i], ringOp((i + .5 + dlt) / NRING) * ringFade, 1, deg(PHI[i]), frag);
    }
    const sR = clamp((p - .4) / .6), s3 = easeInOutCubic(sR);
    let ay = WY * T45S * sR * sR / 2, ax = TILT * easeInOutSine(sR) + WX * T45S * sR * sR / 2;
    if (ctx.dir < 0) { const w = 1 - smooth(0, .6, ctx.q); ay += ctx.eay * w; ax += ctx.eax * w; }
    const alpha = smooth(.28, .44, p);
    for (let j = 0; j < NP; j++) {
      const F = FLAT[j], r = rr[F.ring];
      const x = lerp(r * Math.cos(F.th), F.t.x, s3), y = lerp(r * Math.sin(F.th), F.t.y, s3), z = lerp(0, F.t.z, s3);
      const P = project(x, y, z, ay, ax);
      depthParticle(s, j, P[0], P[1], P[2], P[3], alpha);
    }
  }

  const IDLE = [idle1, idle2, idle3, idle4, idle5];
  const SETTLED = [2.5, SEQ2_END, 3.2, 0, 0];  // idle time used after reverse transitions
  const CUT_T = [2.5, 0, 0, 0, 0];             // idle time used when a scene is picked directly
  const TRANS = [T12, T23, T34, T45];
  const DUR = () => [CFG.t12, CFG.t23, CFG.t34, CFG.t45];

  /* =================== RENDERER =================== */
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); e._c = {}; return e; };
  const A = (e, k, v) => { if (e._c[k] !== v) { e._c[k] = v; e.setAttribute(k, v); } };
  const f2 = v => Math.round(v * 100) / 100;

  svg.textContent = '';
  const gRings = el('g', { fill: 'none', 'stroke-width': 1.8 }, svg);
  const rings = [];
  for (let i = 0; i < NR; i++) rings.push(i < SPI ? el('circle', { cx: C, cy: C, r: 100, stroke: '#2b2b2b', opacity: 0 }, gRings)
                                       : el('path', { stroke: '#2b2b2b', 'stroke-linecap': 'round', opacity: 0 }, gRings));
  const ghostPent = el('path', { fill: 'none', stroke: '#c9c9c9', 'stroke-width': 1.6, 'stroke-linejoin': 'round', opacity: 0 }, svg);
  const pent = el('path', { fill: 'none', stroke: '#333', 'stroke-width': 1.8, 'stroke-linejoin': 'round', opacity: 0 }, svg);
  const gTrails = el('g', { stroke: '#cdcdcd', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, svg);
  const trails = []; for (let i = 0; i < N; i++) trails.push(el('line', { opacity: 0 }, gTrails));
  const mainTrail = el('path', { fill: 'none', stroke: '#000', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }, svg);
  const gParts = el('g', {}, svg);
  const parts = []; for (let i = 0; i < N; i++) parts.push(el('circle', { r: 0, opacity: 0 }, gParts));
  const ICONS = [
    // bar chart
    'M-20 18H20 M-15 18V6H-8V18 M-3.5 18V-4H3.5V18 M8 18V-16H15V18',
    // light bulb
    'M-6 8C-6 2-14-1-14-9A14 14 0 1 1 14-9C14-1 6 2 6 8Z M-6 13H6 M-3.5 18H3.5 M-3 8V0L0-3 3 0V8',
    // wrench (engineering)
    'M-18.2 12.9 L-18.8 15.0 L-18.2 17.1 L-16.5 18.5 L-15.0 18.8 L-13.5 18.5 L-12.3 17.7 L5.1 0.2 L7.0 0.8 L10.0 1.0 L11.9 0.6 L14.6 -0.7 L16.7 -2.7 L17.8 -4.3 L18.6 -6.1 L19.0 -8.0 L19.0 -10.0 L18.1 -13.0 L11.5 -6.5 L6.5 -11.5 L13.0 -18.1 L11.0 -18.8 L8.0 -19.0 L5.2 -18.2 L3.4 -17.3 L1.3 -15.3 L0.2 -13.7 L-0.6 -11.9 L-1.0 -10.0 L-1.0 -8.0 L-0.2 -5.1Z M-12.5 12.5m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0'
  ];
  const gIcons = el('g', { fill: 'none', stroke: '#2e2e2e', 'stroke-width': 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  const icons = ICONS.map(d => { const g = el('g', { opacity: 0 }, gIcons); el('path', { d }, g); return g; });
  const main = el('circle', { cx: C, cy: C, r: MAIN_R, fill: '#000' }, svg);

  const order = Array.from({ length: N }, (_, i) => i);

  function render(s) {
    // main dot + vertical trail
    { const ty = s[M + 6 + (TP - 1) * 2] - s[M + 1], st = s[M + 4] > .004 ? Math.min(Math.abs(ty) / 900, .1) : 0;
      A(main, 'transform', st > .005 ? 'translate(' + f2(s[M]) + ' ' + f2(s[M + 1]) + ') scale(' + f2(1 / Math.sqrt(1 + st)) + ' ' + f2(1 + st) + ') translate(' + f2(-s[M]) + ' ' + f2(-s[M + 1]) + ')' : ''); }
    A(main, 'cx', f2(s[M])); A(main, 'cy', f2(s[M + 1])); A(main, 'r', f2(s[M + 2])); A(main, 'opacity', f2(s[M + 3]));
    const tlen = Math.hypot(s[M + 5 + (TP - 1) * 2] - s[M], s[M + 6 + (TP - 1) * 2] - s[M + 1]);
    if (s[M + 4] > .004 && tlen > 1) {
      // smooth curve through the wake points (Catmull-Rom to cubic Bezier), starting just behind the dot
      const P = []; for (let i = 0; i < TP; i++) P.push([s[M + 5 + i * 2], s[M + 6 + i * 2]]);
      const dx0 = P[1][0] - P[0][0], dy0 = P[1][1] - P[0][1], l0 = Math.hypot(dx0, dy0) || 1, gap = Math.min(3, l0 * .5);
      P[0] = [P[0][0] + dx0 / l0 * gap, P[0][1] + dy0 / l0 * gap];
      let d = 'M' + f2(P[0][0]) + ' ' + f2(P[0][1]);
      for (let i = 0; i < TP - 1; i++) {
        const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, TP - 1)];
        d += 'C' + f2(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f2(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
             f2(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f2(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f2(p2[0]) + ' ' + f2(p2[1]);
      }
      A(mainTrail, 'd', d); A(mainTrail, 'opacity', f2(s[M + 4]));
    } else A(mainTrail, 'opacity', 0);

    // ghost of the original pentagon
    if (s[PE + 17] > .004) {
      const G = pentVerts(C, C, H_REG);
      A(ghostPent, 'd', G.map((v, k) => (k ? 'L' : 'M') + f2(v[0]) + ' ' + f2(v[1])).join('') + 'Z');
      A(ghostPent, 'opacity', f2(s[PE + 17]));
    } else A(ghostPent, 'opacity', 0);

    // pentagon; a pressed edge bows outward around its middle
    const po = s[PE + 10];
    if (po > .004) {
      let d = '', per = 0, px = s[PE], py = s[PE + 1];
      d = 'M' + f2(px) + ' ' + f2(py);
      for (let k = 0; k < 5; k++) {
        const n = (k + 1) % 5, x0 = s[PE + k * 2], y0 = s[PE + k * 2 + 1], x1 = s[PE + n * 2], y1 = s[PE + n * 2 + 1];
        const bl = s[PE + 12 + k];
        const tx = k < 4 ? x1 : s[PE], ty = k < 4 ? y1 : s[PE + 1];
        if (bl > .3) {
          // the edge bows outward around its middle, like a stretched band
          const qx = (x0 + x1) / 2 + Math.cos(ENORM[k]) * 2 * bl, qy = (y0 + y1) / 2 + Math.sin(ENORM[k]) * 2 * bl;
          d += 'Q' + f2(qx) + ' ' + f2(qy) + ' ' + f2(tx) + ' ' + f2(ty);
          per += Math.hypot(qx - x0, qy - y0) + Math.hypot(x1 - qx, y1 - qy);
          if (k === 4) d += 'Z';
          continue;
        }
        per += Math.hypot(x1 - x0, y1 - y0);
        d += (k < 4 ? 'L' + f2(x1) + ' ' + f2(y1) : 'Z');
      }
      A(pent, 'd', d); A(pent, 'opacity', f2(po));
      const dr = s[PE + 11];
      A(pent, 'stroke-dasharray', dr >= .999 ? 'none' : f2(per * dr) + ' ' + f2(per + 1));
    } else A(pent, 'opacity', 0);

    // icons
    for (let k = 0; k < 3; k++) {
      const b = IC + k * 3, o = s[b + 1];
      if (o > .004) {
        A(icons[k], 'transform', 'translate(' + ICON_X[k] + ' ' + f2(392 + s[b + 2]) + ') scale(' + f2(s[b] * 1.4) + ')');
        A(icons[k], 'opacity', f2(o));
      } else A(icons[k], 'opacity', 0);
    }

    // spiral transfer trails: from radius r to radius k over MOVE turns, starting at angle rot
    for (let i = SPI; i < NR; i++) {
      const b = RG + i * RF, o = s[b + 1], f = s[b + 2], e = rings[i];
      if (o < .004 || f < .002) { A(e, 'opacity', 0); continue; }
      const r0 = s[b], r1 = s[b + 4], a0 = s[b + 3] * Math.PI / 180, steps = 48;
      let d = '';
      for (let j = 0; j <= steps; j++) {
        const x = f * j / steps, a = a0 + TAU * MOVE * x, r = lerp(r0, r1, easeInOutSine(x));
        d += (j ? 'L' : 'M') + f2(C + r * Math.cos(a)) + ' ' + f2(C + r * Math.sin(a));
      }
      A(e, 'd', d); A(e, 'opacity', f2(o));
    }
    // rings and orbit trails
    for (let i = 0; i < SPI; i++) {
      const b = RG + i * RF, o = s[b + 1], e = rings[i];
      if (o < .004) { A(e, 'opacity', 0); continue; }
      const r = Math.max(s[b], .1), circ = TAU * r, f = s[b + 2], k = s[b + 4];
      A(e, 'r', f2(r)); A(e, 'opacity', f2(o));
      A(e, 'transform', 'rotate(' + f2(s[b + 3]) + ' ' + C + ' ' + C + ')');
      if (k > .001 && i < NRING) {
        const seg = circ / RING_N[i];
        A(e, 'stroke-dasharray', f2(seg * (1 - k)) + ' ' + f2(seg * k)); A(e, 'stroke-dashoffset', f2(-seg * k / 2));
      } else if (f < .999) {
        A(e, 'stroke-dasharray', f2(f * circ) + ' ' + f2(circ)); A(e, 'stroke-dashoffset', 0);
      } else { A(e, 'stroke-dasharray', 'none'); A(e, 'stroke-dashoffset', 0); }
    }

    // particle trails (indexed by particle)
    for (let i = 0; i < N; i++) {
      const b = PT + i * PF, e = trails[i];
      if (s[b + 7] > .004 && s[b + 6] > .5) {
        A(e, 'x1', f2(s[b] + 6)); A(e, 'x2', f2(s[b] + 6 + s[b + 6]));
        A(e, 'y1', f2(s[b + 1])); A(e, 'y2', f2(s[b + 1])); A(e, 'opacity', f2(s[b + 7]));
      } else A(e, 'opacity', 0);
    }

    // particles, painted far-to-near by reassigning pool circles (no DOM reordering)
    let depth = false;
    for (let i = 0; i < N; i++) if (s[PT + i * PF + 5] !== 0) { depth = true; break; }
    if (depth) order.sort((a, b) => s[PT + b * PF + 5] - s[PT + a * PF + 5] || a - b);
    else for (let i = 0; i < N; i++) order[i] = i;
    for (let k = 0; k < N; k++) {
      const b = PT + order[k] * PF, e = parts[k], o = s[b + 4];
      if (o < .004) { A(e, 'opacity', 0); continue; }
      const g = Math.round(255 * s[b + 3]);
      A(e, 'cx', f2(s[b])); A(e, 'cy', f2(s[b + 1])); A(e, 'r', f2(s[b + 2]));
      A(e, 'fill', 'rgb(' + g + ',' + g + ',' + g + ')'); A(e, 'opacity', f2(o));
    }
  }

  /* =================== CONTROLLER =================== */
  const out = new Float64Array(LEN), T = new Float64Array(LEN);
  let clock = 0, speed = 1;
  let cur = 0, target = 0, mode = 'idle', idleStart = -CUT_T[0], tr = null, post = null, lastTrans = null, cutting = false;
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // elements hidden in the snapshot don't blend: the target state controls their entrance
  const visAt = (s, i) => {
    if (i < PE) return true;
    if (i < IC) return s[PE + 10] > .01;
    if (i < RG) return s[IC + Math.floor((i - IC) / 3) * 3 + 1] > .01;
    if (i < PT) { const b = RG + Math.floor((i - RG) / RF) * RF; return (i - RG) % RF !== 3 && s[b + 1] > .01; }
    return s[PT + Math.floor((i - PT) / PF) * PF + 4] > .01;
  };
  function makeMask(S0) { const m = new Uint8Array(LEN); for (let i = 0; i < LEN; i++) m[i] = visAt(S0, i) ? 1 : 0; return m; }
  function combine(Tv, S0, T0, mask, w, dst) {
    const k = 1 - w;
    for (let i = 0; i < LEN; i++) dst[i] = mask[i] ? Tv[i] + k * (S0[i] - T0[i]) : Tv[i];
  }
  function clampState(s) {
    s[M + 3] = clamp(s[M + 3]); s[M + 2] = Math.max(0, s[M + 2]); s[M + 4] = clamp(s[M + 4]);
    s[PE + 10] = clamp(s[PE + 10]); s[PE + 11] = clamp(s[PE + 11]); s[PE + 17] = clamp(s[PE + 17]);
    for (let k = 0; k < 5; k++) s[PE + 12 + k] = Math.max(0, s[PE + 12 + k]);
    for (let k = 0; k < 3; k++) { s[IC + k * 3] = Math.max(0, s[IC + k * 3]); s[IC + k * 3 + 1] = clamp(s[IC + k * 3 + 1]); }
    for (let i = 0; i < NR; i++) { const b = RG + i * RF; s[b + 1] = clamp(s[b + 1]); s[b + 2] = clamp(s[b + 2]); if (i < SPI) s[b + 4] = clamp(s[b + 4]); }
    for (let i = 0; i < N; i++) { const b = PT + i * PF; s[b + 2] = Math.max(0, s[b + 2]); s[b + 4] = clamp(s[b + 4]); s[b + 7] = clamp(s[b + 7]); }
  }

  function evalTrans(t, q, buf) {
    const p = t.dir > 0 ? q : 1 - q;
    TRANS[t.idx](p, { dir: t.dir, q, G: clock, eay: t.eay, eax: t.eax }, buf);
  }
  function evalIdle(buf) { IDLE[cur](clock - idleStart, buf, clock); }

  function startStep() {
    if (cur === target || mode === 'trans') return;
    const dir = target > cur ? 1 : -1, idx = dir > 0 ? cur : cur - 1, to = cur + dir;
    const queued = Math.abs(target - to) > 0;
    tr = { idx, dir, from: cur, to, start: clock, dur: DUR()[idx] / (queued ? CFG.catchUp : 1),
           S0: out.slice(), T0: new Float64Array(LEN), eay: 0, eax: 0 };
    if (idx === 3 && dir < 0) { tr.eay = wrapPi(rot5.ay - AY_END); tr.eax = wrapPi(rot5.ax - AX_END); }
    tr.mask = makeMask(tr.S0);
    evalTrans(tr, 0, tr.T0);
    mode = 'trans'; post = null;
    notify();
  }

  function finishStep() {
    cur = tr.to; lastTrans = { from: tr.from, to: tr.to };
    idleStart = clock - (tr.dir > 0 ? (cur === 3 ? drift34(1) * CFG.pulse : 0) : SETTLED[cur]);
    mode = 'idle'; tr = null;
    const T0 = new Float64Array(LEN); evalIdle(T0);
    post = { S0: out.slice(), T0, start: clock, mask: makeMask(out) };
    notify();
    startStep();
  }

  function step() {
    if (mode === 'trans') {
      const q = (clock - tr.start) / tr.dur;
      if (q >= 1) { evalTrans(tr, 1, T); combine(T, tr.S0, tr.T0, tr.mask, 1, out); finishStep(); }
    }
    if (mode === 'trans') {
      const q = clamp((clock - tr.start) / tr.dur);
      evalTrans(tr, q, T);
      combine(T, tr.S0, tr.T0, tr.mask, smooth(0, CFG.blendIn, q), out);
    } else {
      evalIdle(T);
      if (post) {
        const w = smooth(0, 1, (clock - post.start) / CFG.settle);
        combine(T, post.S0, post.T0, post.mask, w, out);
        if (w >= 1) post = null;
      } else out.set(T);
    }
    clampState(out);
    render(out);
  }

  /* ---------- loop, visibility, reduced motion ---------- */
  let raf = 0, lastTs = 0, visible = true;
  function frame(ts) {
    raf = 0;
    if (!visible || document.hidden || reduced) return;
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 1 / 20) : 0;
    lastTs = ts;
    clock += dt * speed;
    step();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !reduced) { lastTs = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); else stop(); });
    io.observe(svg);
  }
  const onVisibility = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVisibility);
  let cutTimer = 0;

  function notify() { if (CFG.onChange) CFG.onChange(api.state()); }

  /* ---------- public interface ---------- */
  function cutNow(n) {
    cur = target = n; mode = 'idle'; tr = null; post = null;
    idleStart = clock - CUT_T[n];
    step(); notify();
  }
  const api = {
    /** Request a scene (0-4). Intermediate transitions always play, in order. */
    goTo(n) {
      n = clamp(Math.round(n), 0, 4);
      target = n;
      if (cutting) return;
      if (reduced) { cutWithFade(n); return; }
      if (mode === 'idle') startStep(); else notify();
    },
    /** Jump straight to a scene's idle animation (no transition). */
    cut(n) { cutWithFade(clamp(Math.round(n), 0, 4)); },
    /** Replay the last transition, or the transition into the current scene. */
    replay() {
      const lt = lastTrans || (cur > 0 ? { from: cur - 1, to: cur } : { from: 1, to: 0 });
      cutWithFade(lt.from, () => { if (!reduced) api.goTo(lt.to); else cutWithFade(lt.to); });
    },
    setSpeed(x) { speed = x; },
    state() { return { scene: cur, target, mode, from: tr ? tr.from : null, to: tr ? tr.to : null }; },
    pause: stop, resume: start,
    /** Show a scene's settled idle state immediately, with no transition or fade. */
    jump(n) { cutNow(clamp(Math.round(n), 0, 4)); },
    destroy() {
      stop(); clearTimeout(cutTimer);
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      svg.textContent = '';
    },
    config: CFG
  };
  function cutWithFade(n, after) {
    cutting = true;
    svg.classList.add('is-cutting');
    clearTimeout(cutTimer);
    cutTimer = setTimeout(() => {
      cutNow(n);
      svg.classList.remove('is-cutting');
      cutting = false;
      if (after) after();
    }, reduced ? 0 : 170);
  }

  cutNow(0);
  start();
  return api;
}
