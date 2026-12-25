/* =========================================================================
   divers.js — one girl walks in from the left, one from the right; each climbs
   the tall "h", and dive off it one after the other into the pond below
   the name. A splash, rings on the water, and then their heads come up
   and they tread water there, bobbing. Hover or tap the name and they wave.

   Plays once per visit (per tab). "Reduce motion" (system setting or the
   Aa panel) skips straight to the end. The girls are drawn by swimmers.js.

   Everything is drawn from frame(t): the scene depends only on the time t
   (seconds) and where the letters are.
   ?dive replays it, ?dive-t=3.5 freezes one moment (handy for checking).
   ========================================================================= */
(() => {
  const sig = document.querySelector("h1 .sig");
  if (!sig || !window.Fig || !window.Swim) return;
  const text = sig.textContent;
  // one girl dives off the h of the first name, the other off the h of the last name
  const low = text.toLowerCase(), sp = low.indexOf(" ");
  const hA = low.indexOf("h"), hB = low.lastIndexOf("h");
  if (hA < 1 || hB === hA || sp < 0) return;
  document.body.classList.add("has-cave");

  /* ---------- 1. wrap each letter so we can find it ---------- */
  sig.setAttribute("aria-hidden", "true");
  const sr = document.createElement("span");
  sr.className = "vh"; sr.textContent = text;
  sig.after(sr);
  sig.textContent = "";
  const spans = [...text].map(c => { const s = document.createElement("span"); s.textContent = c; sig.append(s); return s; });
  const baseMark = document.createElement("span");
  baseMark.className = "base-mark";
  sig.append(baseMark);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "cave dive");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("dive-flat");
  svg.innerHTML = `<defs>${Swim.DEFS}<style>.dive-flat path:not([fill="none"]):not(.stickw *),.dive-flat ellipse:not([fill="none"]):not(.stickw *),.dive-flat circle:not(.drop):not([fill="none"]):not(.stickw *){stroke:none}</style><clipPath id="above-water"><rect x="-4000" y="-4000" width="8000" height="4000"/></clipPath><linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="below-water" maskUnits="userSpaceOnUse" x="-4000" y="0" width="8000" height="4000"><rect x="-4000" y="0" width="8000" height="40" fill="url(#deep)"/></mask></defs><g class="scene"></g>`;
  sig.append(svg);
  const scene = svg.querySelector(".scene");
  const waterRect = svg.querySelector("#above-water rect"), belowRect = svg.querySelector("#below-water rect");

  /* ---------- 2. measuring the name ---------- */
  const ctx = document.createElement("canvas").getContext("2d");
  let G = null;
  function measure() {
    const cs = getComputedStyle(sig);
    const E = parseFloat(cs.fontSize);
    const slant = cs.fontStyle === "normal" ? 0 : Math.tan(13 * Math.PI / 180);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${E}px ${cs.fontFamily}`;
    const asc = c => c.trim() ? ctx.measureText(c).actualBoundingBoxAscent : 0;
    const base = baseMark.offsetTop;
    // the tops of the letters they can stand on (neighbours at the same height merge into one)
    const plats = [];
    spans.forEach((s, n) => {
      const a = /[ij]/.test(text[n]) ? asc("u") : asc(text[n]);   // stand on the stem of an i, not its dot
      if (a < E * 0.3) return;
      const y = base - a, x0 = s.offsetLeft + slant * a + E * 0.02, x1 = s.offsetLeft + s.offsetWidth + slant * a - E * 0.02;
      const put = (x0, x1, y) => {
        const last = plats[plats.length - 1];
        if (last && Math.abs(last.y - y) < E * 0.03 && x0 - last.x1 < E * 0.12 && last.n2 >= n - 1) { last.x1 = x1; last.n2 = n; last.y = Math.min(last.y, y); }
        else plats.push({ x0, x1, y, n1: n, n2: n });
      };
      // h, k, b are tall only at the stem on the left (d on the right); the rest of the letter is at x-height
      const xa = asc("u"), yx = base - xa, sx = slant * xa, w = x1 - x0, st = w * .36;
      if (/[hkb]/.test(text[n])) { put(x0, x0 + st, y); put(x0 + st + sx - slant * a, x1 + sx - slant * a, yx); }
      else if (text[n] === "d") { put(x0 + sx - slant * a, x1 - st + sx - slant * a, yx); put(x1 - st, x1, y); }
      else put(x0, x1, y);
    });
    const hpA = plats.find(p => p.n1 <= hA && p.n2 >= hA), hpB = plats.find(p => p.n1 <= hB && p.n2 >= hB);
    if (!hpA || !hpB || hpA === plats[0]) return null;
    const h = Math.max(26, E * 0.62);                     // figure height
    const water = base + E * 0.36;                        // the pond's surface, in the gap under the name
    const sa = spans[sp - 1], sb = spans[sp + 1];
    const gap = (sa.offsetLeft + sa.offsetWidth + sb.offsetLeft) / 2;   // the space between first and last name
    const last = plats[plats.length - 1];
    // A comes in from the left and dives right off the h of "preisha";
    // B comes in from the right and dives left off the h of "mishra"; they meet in the gap
    const eA = hpA.x1 - E * 0.06, eB = hpB.x0 + E * 0.1;
    const A = { dir: 1, hp: hpA, from: plats[0].x0 + E * 0.1, to: eA, splash: gap - E * 0.08, meet: gap - E * 0.3 };
    const B = { dir: -1, hp: hpB, from: last.x1 - E * 0.1, to: eB, splash: gap + E * 0.08, meet: gap + E * 0.3 };
    A.head = A.splash - E * .28; B.head = B.splash + E * .28;   // they come up side by side in the gap, not on top of each other
    // a little race: both swim off to the left, side by side, then stop and turn to play face to face
    A.meet = A.head - E * 1.15; B.meet = A.meet + h * 1.02;
    spans.forEach((el, n) => { if (n === hA || n === hB) { el.style.display = "inline-block"; el.style.transformOrigin = `50% ${base - el.offsetTop}px`; } });
    waterRect.setAttribute("height", 4000 + water); for (const el of [belowRect, belowRect.parentNode]) el.setAttribute("y", water);   // what is under the water fades out with depth, before the line of text below
    belowRect.setAttribute("height", h * .36);
    return { E, base, plats, h, water, A, B, gap };
  }

  // feet height at x: on a letter, or mid-hop between two letters
  // the soles sit a touch below the ankle point the pose stands on
  function ground(x) { const g = ground0(x); return { ...g, y: g.y + G.h * .045 }; }
  function ground0(x) {
    const P = G.plats, pad = G.E * 0.07;
    for (let j = 0; j < P.length; j++) {
      const p = P[j], q = P[j + 1];
      let lo = Math.min(p.x1, q ? q.x0 : 0) - pad, hi = Math.max(p.x1, q ? q.x0 : 0) + pad;
      if (hi - lo < G.E * .22) { const m = (lo + hi) / 2; lo = m - G.E * .11; hi = m + G.E * .11; }
      if (q && x > lo && x < hi) {
        const s = (x - lo) / (hi - lo);
        const lift = G.E * 0.06 + Math.abs(p.y - q.y) * 0.3;
        return { y: p.y + (q.y - p.y) * s - lift * 4 * s * (1 - s), air: true, k: Math.sin(Math.PI * s) };
      }
      if (x >= p.x0 - pad && x <= p.x1 + pad) return { y: p.y, air: false };
    }
    return { y: x < P[0].x0 ? P[0].y : P[P.length - 1].y, air: false };
  }

  /* ---------- 3. timeline (seconds) ---------- */
  const T = {
    // A is nervous: she peeks over the edge, backs off, gets egged on by B, then goes for a clean dive.
    // B is the bold one: she skips in, backs up for a run-up and cannonballs in, soaking A.
    A: { walk: [0, 2.4], ready: 4.7, spring: 5.2, enter: 6.8, up: 7.4, swim: [12.2, 14.1] },
    B: { walk: [0.1, 2.5], ready: 8.35, spring: 8.5, enter: 9.95, up: 10.6, swim: [12.45, 14.3] },
    play: 14.5,
    end: 14.8
  };
  /* ---------- the physics ----------
     One gravity g for everything: both girls, every drop, the jets. It is set by A's dive (she peaks H above
     the h and is in the air for T seconds) and measured in ems, so the scene is the same at any size. */
  const DEPTH = 1;                                                        // depth of the lake in ems: waves travel at c = sqrt(g d)
  function setPhysics() {
    const a = ballistic(G.A, T.A); G.g = a.g; G.c = Math.sqrt(a.g * DEPTH * G.E);
    const b = ballistic(G.B, T.B, a.g); T.B.enter = T.B.spring + b.T;     // B falls with the same g, so her leap sets her flight time
  }
  // centre of mass, from body-segment mass fractions
  const com = j => {
    const m = [[.08, j.head, j.head], [.5, j.hip, j.neck], [.1, j.hip, j.k1], [.1, j.hip, j.k2], [.06, j.k1, j.f1], [.06, j.k2, j.f2], [.027, j.sh, j.e1], [.027, j.sh, j.e2], [.023, j.e1, j.w1], [.023, j.e2, j.w2]];
    let x = 0, y = 0; for (const [w, a, b] of m) { x += w * (a.x + b.x) / 2; y += w * (a.y + b.y) / 2; }
    return { x, y };
  };
  // she turns about her centre of mass, and it is that point that flies the parabola: how far to shift the figure
  // (drawn turned by rot degrees about its hip) so that holds. c0 = centre of mass from the hip at take-off
  const aboutCom = (j, rot, c0) => { const c = com(j), a = rot * Math.PI / 180, x = c.x - j.hip.x, y = c.y - j.hip.y; return { x: c0.x - (x * Math.cos(a) - y * Math.sin(a)), y: c0.y - (x * Math.sin(a) + y * Math.cos(a)) }; };
  // the h is a stiff spring: it gives under the push-off, then rings down as a damped oscillator
  function dip(t, S) {
    const D = G.E * .075;
    if (t < S.ready) return 0;
    if (t < S.spring) { const u = prog(t, S.ready, S.spring); return D * ease(clamp((u - .3) / .42)) * (1 - ease(clamp((u - .78) / .22))); }
    const a = t - S.spring;
    return -D * .8 * Math.exp(-4.2 * a) * Math.sin(30 * a);
  }
  // the water surface: each splash sends out a train of waves at speed c, weaker as they spread (1/sqrt r) and with time
  const WAVE = 1.05;                                                      // wavelength, in ems
  function eta(x, t) {
    const E = G.E; let y = 0;
    for (const [x0, t0, A] of [[G.A.splash, T.A.enter, .05], [G.B.splash, T.B.enter, .19]]) {
      const a = t - t0, r = Math.abs(x - x0), lag = a * G.c - r;          // lag > 0: the front has passed
      if (a <= 0 || lag <= 0) continue;
      y -= A * E * clamp(lag / (.3 * E)) * Math.sqrt(r / (r + .5 * E)) * Math.exp(-lag / (2.6 * E)) * Math.sqrt(E / (E + r)) * 1.5 * Math.sin(2 * Math.PI * lag / (WAVE * E));
    }
    return y;
  }
  // she rides it: up, down, and tilting with the slope
  function ride(t, P, S, fig) {
    if (t < S.up || !fig) return fig;
    const x = lerp(P.head, P.meet, travel(prog(t, S.swim[0], S.swim[1]))), e = G.E * .12;
    const up = eta(x, t), tilt = Math.atan((eta(x + e, t) - eta(x - e, t)) / (2 * e)) * 180 / Math.PI * .55;
    return `<g transform="translate(0 ${f(up)}) rotate(${f(tilt)} ${f(x)} ${f(G.water)})">${fig}</g>`;
  }
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const f = v => Math.round(v * 100) / 100;
  const mid = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
  const travel = u => { const a = .14; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };
  const J = Swim.joints, M = Fig.mix;
  // smooth, never-repeating wobble (sum of incommensurate sines), -1..1
  const wob = (t, k = 0) => (Math.sin(t * 1.13 + k) * .5 + Math.sin(t * 2.71 + k * 1.7) * .3 + Math.sin(t * 4.37 + k * 2.3) * .2);
  // a living body standing still: breathing, a slow weight shift onto one hip (contrapposto), loose arms
  const alive = (p, t, k) => {
    const breath = Math.sin(t * 1.7 + k), shift = Math.tanh(Math.sin(t * .42 + k) * 2.2);   // which leg she's resting on, -1..1
    return { ...p,
      l1: [p.l1[0] + 4 * shift, p.l1[1] + Math.max(0, -shift) * 16], l2: [p.l2[0] + 4 * shift, p.l2[1] + Math.max(0, shift) * 16],
      lean: (p.lean || 0) + 1.5 * wob(t * .5, k), curl: (p.curl || 0) + 2.5 * breath - 2 * shift, nod: (p.nod || 0) + 2.5 * wob(t * .7, k + 3),
      a1: Array.isArray(p.a1) ? [p.a1[0] + 4 * wob(t * .8, k + 1) - 3 * shift, p.a1[1] + 6 + 4 * wob(t, k + 2)] : p.a1,
      a2: Array.isArray(p.a2) ? [p.a2[0] + 4 * wob(t * .8, k + 5) + 3 * shift, p.a2[1] + 8 + 4 * wob(t, k + 6)] : p.a2,
      bob: (p.bob || 0) + breath * p.h * .006 };
  };
  const env = (t, a, b, c, e) => ease(prog(t, a, b)) * (1 - ease(prog(t, c, e)));   // ramps up a..b, holds, ramps down c..e
  const pulse = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI));          // 0 -> 1 -> 0 between a and b

  /* ---------- 4. poses ---------- */
  const walkPose = (ph, h = 40, skip = 0) => {
    const s = Math.sin(ph), c = Math.cos(ph), sl = Math.sin(ph - .45);           // arms swing a beat behind the legs
    const lift = 40 + 50 * skip;
    return { l1: [(26 + 24 * skip * Math.max(0, s)) * s, 5 + lift * Math.max(0, c) ** 1.4 + 6 * Math.max(0, -c)], l2: [-(26 + 24 * skip * Math.max(0, -s)) * s, 5 + lift * Math.max(0, -c) ** 1.4 + 6 * Math.max(0, c)],
             a1: [-(22 + 30 * skip) * sl, 24 + 30 * skip - 10 * sl], a2: [(22 + 30 * skip) * sl, 24 + 30 * skip + 10 * sl], lean: 6 - 4 * skip + 1.5 * Math.cos(2 * ph), nod: 2 - 6 * skip - 3 * Math.cos(2 * ph),
             t1: .7 * Math.max(0, -s), t2: .7 * Math.max(0, s), curl: 3 + 4 * skip * Math.abs(c),   // the back foot peels off the ground toes-last
             bob: h * (.022 + .09 * skip) * Math.abs(Math.cos(ph)) };            // she rises over each step (B skips: a real little hop)
  };
  const runPose = (ph, h = 40) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return { l1: [50 * s, 10 + 90 * Math.max(0, -c)], l2: [-50 * s, 10 + 90 * Math.max(0, c)],
             a1: [78 + 14 * s, 18, 0], a2: [66 - 14 * s, 26, 0], lean: 16, curl: 8, nod: -14, t1: Math.max(0, -s), t2: Math.max(0, s), bob: h * .07 * Math.abs(c) };   // arms flung out ahead (ref 4)   // pumping arms, knees up
  };
  const STAND = { l1: [3, 3], l2: [-3, 3], a1: [6, 10], a2: [-5, 8] };
  const HOP = { l1: [45, 80], l2: [20, 70], a1: [-20, 30], a2: [-30, 30], lean: 6 };
  const CROUCH = { l1: [38, 70], l2: [30, 64], a1: [-55, 20, -10], a2: [-62, 22, -10], lean: 14, curl: 22, nod: 10 };   // knees bent, arms swung back
  const REACH = { l1: [4, 2], l2: [-2, 2], a1: [172, 4, 0], a2: [166, 6, 0], lean: 8, curl: -6, nod: -6, t1: 1, t2: 1 };          // up on her toes, arms over her head
  const STREAM = { l1: [2, 0], l2: [-3, 0], a1: [178, 0, 0], a2: [176, 0, 0], lean: 0, curl: 0, nod: -12, t1: 1, t2: 1 };        // straight as an arrow

  /* ---------- faces: what each of them feels at time t ---------- */
  const blinks = (t, k) => { const c = (t + k) % 3.7; return c < .13 || (c > .3 && c < .4 && k > 1); };
  function face(t, d) {
    const F = (eyes, mouth, brow = 0, look = [0, 0]) => ({ eyes, mouth, brow, look }), S = d > 0 ? T.A : T.B, O = d > 0 ? T.B : T.A;
    const rest = (mouth = "smile", brow = 0, look = [0, 0]) => F(blinks(t, d > 0 ? 0 : 1.9) ? "blink" : "open", mouth, brow, look);
    if (t < S.walk[1]) return d > 0 ? rest("smile", -.3, [.6, -.6]) : F("open", "laugh", .2);
    if (d > 0) {
      if (t < 2.6) return rest("smile", -.6, [.6, -1]);
      if (t < 3.3) return F("wide", "gasp", -1, [.7, -1]);                          // that is a long way down
      if (t < 4.05) return F(t < 3.6 ? "shut" : "open", "worry", -1, [.6, .4]);
      if (t < S.ready) return F("open", "smile", .7, [.5, 0]);                       // ok. ok. going.
      if (t < S.spring) return F("open", "o", 1, [.6, -.3]);
      if (t < S.up) return t < S.spring + 1.25 ? F("happy", "smile") : F("blink", "o", .4);
      if (t < S.up + .55) return F("shut", "gasp");
      if (t < S.up + 1.1) return F("happy", "laugh");
      if (t > 8.0 && t < O.enter) return F("open", "laugh", 0, [.4, .8]);
      if (t >= O.enter && t < O.enter + .8) return F("shut", "laugh");
    } else {
      if (t > 3.5 && t < 4.4) return F("happy", "laugh");
      if (t > O.spring && t < O.enter) return F("wide", "laugh", 0, [.5, -.2]);
      if (t >= O.enter && t < O.enter + .7) return F("wide", "gasp");
      if (t > 7.4 && t < S.spring) return F("open", "smile", 1, [.6, 0]);
      if (t >= S.spring && t < S.up) return t < S.spring + .85 ? F("wide", "laugh") : F("shut", "laugh");
      if (t >= S.up && t < S.up + 1) return F("happy", "laugh");
    }
    if (t > S.swim[0] && t < S.swim[1]) return rest(Math.sin(t * 7.2) > .2 ? "laugh" : "smile", .5);
    const sp = splashPlay(t, d);
    if (sp.sneak > .3) return d > 0 ? F("open", "smile", 1, [.8, .5]) : F("open", "smile", -.3, [.8, -1]);
    if (sp.hit > .25) return F("shut", sp.hit > .7 ? "gasp" : "laugh");
    if (sp.wind > .1 || sp.sweep > .1) return F("open", "laugh", 1, [.7, 0]);
    if (sp.giggle > .1) return F("happy", "laugh");
    return waveNow(d > 0 ? 0 : 1.7) > .3 ? F("happy", "laugh") : rest("smile", 0, [.6, 0]);
  }
  // draw her: her face for this moment, and her hair moved along to it. rot turns the whole figure about (cx, cy)
  const draw = (who, t, j, o = {}) => {
    const { rot = 0, cx = 0, cy = 0, op, waterY, flying } = o;
    j.face = face(t, who === "wave" ? 1 : -1);
    const s = Swim.paint(j, { who, op, locks: Swim.hair(who, t, j, who, { rot, cx, cy, waterY, flying }) });
    return rot ? `<g transform="rotate(${f(rot)} ${f(cx)} ${f(cy)})">${s}</g>` : s;
  };

  // one diver: the scene for her at time t
  function diver(t, S, P, who, other) {
    const { E, h, water } = G, hp = P.hp, d = P.dir;
    // walking in along the letters to the top of her h (A from the left, B from the right)
    if (t < S.ready) {
      const u = travel(prog(t, S.walk[0], S.walk[1]));
      const bold = who === "pony", k = d > 0 ? 0 : 2.3;
      // backing off the edge (A, scared) or backing up for a run-up (B)
      const back = bold ? env(t, 7.45, 7.9, 8.0, S.ready) * E * .12 : env(t, 3.2, 3.55, 4.25, S.ready) * E * .12;
      const backing = bold ? (t > 7.45 && t < 7.9) : (t > 3.2 && t < 3.55), returning = bold ? (t > 8.0 && t < S.ready) : (t > 4.25 && t < S.ready);
      const x = lerp(P.from, P.to, u) - d * back, walking = t > S.walk[0] && t < S.walk[1];
      const g = ground(x);
      const ph = walking ? Math.abs(x - P.from) / (E * .2) : -back / (E * .05);
      let p = { x, y: g.y, h, dir: d, ...STAND };
      if (walking) p = { ...p, ...walkPose(ph, h, bold ? 1 : 0) };
      else if (bold && returning) p = { ...p, ...runPose(back / (E * .045), h) };
      else if (backing || returning) p = { ...p, ...walkPose(ph * (backing ? -1 : 1), h * .7) };
      else {
        p = alive(p, t, k);
        const since = t - S.walk[1];
        // arriving: she rocks back a little as she stops, then settles
        const settle = since > 0 && since < .7 ? Math.sin(since / .7 * Math.PI) * Math.exp(-since * 2) : 0;
        p.lean += -9 * settle; p.a1 = [p.a1[0] + 14 * settle, p.a1[1]]; p.a2 = [p.a2[0] - 10 * settle, p.a2[1]];
        if (!bold) {
          // peers over the edge, too far: arms windmill to catch her balance
          const peek = pulse(t, 2.6, 3.3), flail = pulse(t, 2.85, 3.3);
          p.lean += 10 * peek; p.curl = (p.curl || 0) + 30 * peek; p.nod += 20 * peek;
          if (flail > 0) { p.a1 = [lerp(p.a1[0], 120 + 70 * Math.sin(t * 17), flail), 10]; p.a2 = [lerp(p.a2[0], 60 + 70 * Math.sin(t * 17 + 2), flail), 10]; }
          // backed off: hands pressed to her chest, nervous little bounce, then a big "ok, ok" nod
          const nerves = env(t, 3.5, 3.7, 4.05, 4.25);
          if (nerves > 0) { const sh = J(p).sh; p = { ...p, a1: { to: { x: sh.x + d * h * .07, y: sh.y + h * .07 } }, a2: { to: { x: sh.x + d * h * .05, y: sh.y + h * .1 } }, lean: p.lean - 3 * nerves, curl: (p.curl || 0) + 12 * nerves, bob: (p.bob || 0) + h * .02 * nerves * Math.abs(Math.sin(t * 13)) }; }
          const yes = pulse(t, 4.0, 4.3);
          p.nod += 18 * yes * Math.sin((t - 4.0) * 30);
          // shakes her arms out on the edge, then sets
          const shake = pulse(t, S.ready - .05 - .3, S.ready);
          if (shake > 0) { p.a1 = [p.a1[0] + 14 * shake * Math.sin(t * 40), p.a1[1] + 12 * shake]; p.a2 = [p.a2[0] - 14 * shake * Math.sin(t * 40 + 1), p.a2[1] + 12 * shake]; }
        } else {
          // B eggs A on: arm up, waving her over, bouncing on her toes
          const egg = env(t, 3.55, 3.7, 4.2, 4.4);
          if (egg > 0) p = { ...p, a1: [lerp(p.a1[0], 120 + 25 * Math.sin(t * 15), egg), lerp(p.a1[1], 10 + 60 * Math.max(0, Math.sin(t * 15)), egg)], a2: [lerp(p.a2[0], 115 + 25 * Math.sin(t * 15 + 2), egg), lerp(p.a2[1], 10 + 60 * Math.max(0, Math.sin(t * 15 + 2)), egg)], bob: (p.bob || 0) + h * .05 * egg * Math.abs(Math.sin(t * 8)), lean: p.lean + 2 * egg, curl: (p.curl || 0) - 8 * egg, t1: egg * Math.abs(Math.sin(t * 8)), t2: egg * Math.abs(Math.sin(t * 8)) };
          // claps above her head and bounces while A dives; hands go to her face as A hits the water
          const cheer = t > other.spring && t < other.enter + 1 ? Math.sin(clamp((t - other.spring) / 1.6) * Math.PI) : 0;
          if (cheer > 0) {
            const clap = Math.abs(Math.sin(t * 9));
            p = { ...p, a1: [lerp(p.a1[0], 150, cheer) - 10 * clap, 12 + 30 * clap * cheer], a2: [lerp(p.a2[0], 140, cheer) + 6 * clap, 14 + 30 * clap * cheer],
                  bob: (p.bob || 0) + h * .06 * cheer * Math.abs(Math.sin(t * 4.5)), nod: p.nod - 8 * cheer, curl: (p.curl || 0) - 12 * cheer, t1: .8 * cheer * Math.abs(Math.sin(t * 4.5)), t2: .8 * cheer * Math.abs(Math.sin(t * 4.5)) };
            const gasp = pulse(t, other.enter - .1, other.enter + .7);
            if (gasp > 0) { const hd = J(p).head; p = { ...p, a1: { to: { x: hd.x + d * h * .05, y: hd.y + h * .06 } }, a2: { to: { x: hd.x + d * h * .02, y: hd.y + h * .09 } }, nod: p.nod + 10 * gasp, lean: p.lean + 8 * gasp }; }
          }
          // a crouch, "ready, set" at the back of her run-up
          const set = pulse(t, 7.85, 8.05);
          p = { ...p, l1: [p.l1[0] + 30 * set, p.l1[1] + 50 * set], l2: [p.l2[0] + 20 * set, p.l2[1] + 46 * set], lean: p.lean + 10 * set, curl: (p.curl || 0) + 20 * set, a1: [p.a1[0] - 40 * set, p.a1[1]], a2: [p.a2[0] + 40 * set, p.a2[1]] };
        }
      }
      if (g.air) p = { ...p, ...Object.fromEntries(Object.entries(HOP).map(([k, v]) => [k, Array.isArray(v) ? v.map((a, i) => lerp(p[k] ? p[k][i] : 0, a, g.k)) : lerp(p[k] || 0, v, g.k)])) };
      const op = d > 0 ? clamp((x - (G.plats[0].x0 - E * .35)) / (E * .25)) : clamp(((G.plats[G.plats.length - 1].x1 + E * .35) - x) / (E * .25));
      return draw(who, t, J(p), { op });
    }
    // on the edge: crouch, swing the arms, rise onto her toes
    if (t < S.spring) {
      const u = prog(t, S.ready, S.spring);
      const base = { x: P.to, y: hp.y + h * .045 + dip(t, S), h, dir: d };
      const j0 = J({ ...base, ...STAND, lean: 4 });
      const half = J({ ...base, l1: [18, 34], l2: [14, 30], a1: [-38, 16], a2: [-44, 18], lean: 16, nod: 12 });   // first, shallow dip
      const fwd = J({ ...base, l1: [8, 12], l2: [6, 10], a1: [70, 8], a2: [62, 10], lean: 8, nod: 4 });          // arms swing forward, she rises a touch
      const j1 = J({ ...base, ...CROUCH, l1: [44, 82], l2: [36, 74], lean: 32 });                                 // the real crouch, arms all the way back
      const j2 = J({ ...base, ...REACH });
      const plant = J({ ...base, ...runPose(1.2, h), l1: [30, 70], l2: [-10, 40], lean: 18, a1: [-60, 60], a2: [-50, 60] });   // B's last running step, arms back
      const seg = who === "pony" ? [[0, .45, plant, plant], [.45, 1, plant, J({ ...base, ...REACH, a1: [150, 30], a2: [140, 30], l1: [70, 100] })]]
                                 : [[0, .22, j0, half], [.22, .42, half, fwd], [.42, .72, fwd, j1], [.72, 1, j1, j2]];
      const [a, b, p0, p1] = seg.find(([a, b]) => u <= b) || seg[3];
      // a held beat at the bottom of the crouch, then she explodes up
      const w = (u - a) / (b - a), e = b === 1 ? w * w * (2.4 - 1.4 * w) : ease(w);
      const j = M(p0, p1, e);
      return draw(who, t, j);
    }
    // the dive: a real projectile. She leaves the h with velocity (vx, -vy); gravity g pulls her down:
    //   x(t) = x0 + vx t,  y(t) = y0 - vy t + g t^2 / 2     ->  a parabola
    // g, vy and vx are solved so she peaks H above the take-off and enters the water at the splash point
    // after the flight time T. Her body turns to follow her velocity, so she goes in head first.
    if (t < S.up) {
      const B = ballistic(P, S);
      const tt = t - S.spring;
      if (tt > B.T * 1.35) return "";
      const x = B.x0 + B.vx * tt, y = B.y0 - B.vy * tt + B.g * tt * tt / 2;
      const ang = Math.atan2(-B.vy + B.g * tt, B.vx) * 180 / Math.PI;     // direction of travel
      const turn = ang + 90 * d;                                          // head along the velocity
      const fu = clamp(tt / B.T);
      const pike = Math.sin(clamp(fu / .7) * Math.PI);                          // folds a little at the top of the arc
      const trail = Math.max(0, 1 - fu * 2.2);                                  // legs still bent from the push-off
      // swan dive (ref 3): arms flung wide like wings, back arched, legs long and together, head up;
      // the arms only sweep together over her head just before she goes in
      const wings = ease(clamp(fu / .25)) * (1 - ease(clamp((fu - .62) / .25)));
      const flight = { ...STREAM, l1: [2 + 8 * trail - 6 * wings, 30 * trail], l2: [-3 + 14 * trail - 2 * wings, 40 * trail],
                       curl: -26 * wings + 6 * pike * (1 - wings), lean: -6 * wings, nod: -12 - 18 * wings,
                       a1: [lerp(178, 105, wings), 6 * wings, 0], a2: [lerp(174, -115, wings), 6 * wings, 0] };
      if (who === "pony") {
        // cannonball: she leaps up and out with both arms thrown overhead, then grabs her knees and drops in, tipping back a little
        const at = { x, y, h, dir: d, anchor: "hip", seat: 0 };
        const off = J({ ...at, ...REACH, a1: [150, 30], a2: [140, 30], l1: [70, 100] });
        const star = J({ ...at, l1: [30, 50], l2: [8, 70], a1: [172, 8], a2: [164, 8], curl: -8, nod: -6, lean: -4, t1: .6, t2: .6 });
        const TUCK = { l1: [118, 148], l2: [108, 144], lean: 8, curl: 30, nod: 6, t1: .8, t2: .8 };
        const knees = J({ ...at, ...TUCK }), tuck = J({ ...at, ...TUCK, a1: { to: mid(knees.k1, knees.f1, .45) }, a2: { to: mid(knees.k2, knees.f2, .45) } });
        const jt = M(M(off, star, ease(clamp(tt / (B.T * .2)))), tuck, ease(clamp((fu - .38) / .2)));
        // no torque in the air, so L = I w is fixed: tucking cuts her moment of inertia to about a third and she turns ~3x faster
        const inertia = q => lerp(1, .34, ease(clamp((q - .38) / .2)));
        let turned = 0, whole = 0; for (let i = 0; i < 40; i++) { const q = (i + .5) / 40; whole += 1 / inertia(q); if (q < fu) turned += 1 / inertia(q); }
        const spin = -d * 40 * turned / whole, c0j = off, c0 = { x: com(c0j).x - c0j.hip.x, y: com(c0j).y - c0j.hip.y }, o = aboutCom(jt, spin, c0);
        return `<g clip-path="url(#above-water)"><g transform="translate(${f(o.x)} ${f(o.y)})">${draw(who, t, jt, { rot: spin, cx: x, cy: y, flying: true })}</g></g>`;
      }
      const j = M(J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...REACH }), J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...flight }), ease(clamp(tt / (B.T * .35))));
      const r0 = J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...REACH }), a0 = (Math.atan2(-B.vy, B.vx) * 180 / Math.PI + 90) * Math.PI / 180, q = com(r0), qx = q.x - r0.hip.x, qy = q.y - r0.hip.y;
      const o = aboutCom(j, turn, { x: qx * Math.cos(a0) - qy * Math.sin(a0), y: qx * Math.sin(a0) + qy * Math.cos(a0) });
      return `<g clip-path="url(#above-water)"><g transform="translate(${f(o.x)} ${f(o.y)})">${draw(who, t, j, { rot: turn, cx: x, cy: y, flying: true })}</g></g>`;
    }
    // up, then swimming over to the gap between the names, then playing: scooping water at each other
    const k = d > 0 ? 0 : 1.7;
    const rise = ease(prog(t, S.up, S.up + .6));
    const sw = prog(t, S.swim[0], S.swim[1]), swimming = sw > 0 && sw < 1;
    const x = lerp(P.head, P.meet, travel(sw)) + (sw >= 1 ? Math.sin(t * .45 + k) * E * .015 : 0) + shove(t, d);
    // buoyancy: the deeper she sits the harder the water pushes back, so she pops up past her float line like a cork
    // and settles: a damped spring, y = y0 e^(-ct) cos(wt)
    const since = Math.max(0, t - S.up), bob = Math.sin(t * 2.1 + k) * h * .02 * clamp(since / 3);
    const y = water + h * .56 + h * .8 * Math.exp(-1.35 * since) * Math.cos(5.4 * since) + bob;
    const facing = swimming ? Math.sign(P.meet - P.head) || d : d;   // at play they face each other: A (from the left) looks right, B looks left
    // treading water: hands scull in slow figure-eights, never quite in time with each other
    const sc1 = Math.sin(t * 2.3 + k + 1 + .6 * wob(t * .4, k)), sc2 = Math.sin(t * 2.05 + k + .4 * wob(t * .5, k + 2));
    let p = { x, y, h, dir: facing, ...STAND, l1: [10 + 8 * sc2, 30], l2: [-10 - 8 * sc1, 20],
              a1: [44 + 14 * sc1, 58 + 10 * Math.cos(t * 4.6 + k)], a2: [38 + 14 * sc2, 62 + 10 * Math.cos(t * 4.1 + k)],
              nod: -4 + 5 * wob(t * .6, k + 4), lean: 3 * wob(t * .45, k + 7), curl: 4 * wob(t * .5, k + 9), t1: .5, t2: .5 };
    // just up: shakes the water off her head, then (A) slicks her hair back with both hands, or (B) cracks up laughing
    const up = t - S.up;
    if (up > 0 && up < 1.6 && !swimming) {
      const shk = Math.exp(-up * 3) * Math.sin(up * 26);
      p.nod += 22 * shk; p.lean += 8 * shk;
      if (d > 0) {
        const slick = pulse(up, .3, .75), sw = clamp((up - .3) / .45);
        if (slick > 0) { const hd = J(p).head; const tx = hd.x + d * h * lerp(.1, -.06, sw), ty = hd.y - h * lerp(.02, .1, Math.sin(sw * Math.PI)); p = { ...p, a1: { to: { x: tx, y: ty } }, a2: { to: { x: tx - d * h * .03, y: ty + h * .02 } }, nod: p.nod - 14 * slick }; }
      } else {
        const lol = pulse(up, .15, .45);
        p = { ...p, nod: p.nod - 16 * lol, lean: p.lean - 4 * lol, curl: (p.curl || 0) - 14 * lol + 6 * lol * Math.sin(t * 18), bob: (p.bob || 0) + h * .03 * lol * Math.abs(Math.sin(t * 18)), a1: [lerp(p.a1[0], 90, lol), lerp(p.a1[1], 90, lol)] };
      }
    }
    // A, already in the water, cheers B on: both arms up, waving; then B's cannonball soaks her and she flinches away
    if (d > 0 && !swimming && t > S.up) {
      const go = env(t, 8.0, 8.2, 9.3, 9.6);
      if (!Array.isArray(p.a1)) p = { ...p, a1: [44, 58] };
      if (!Array.isArray(p.a2)) p = { ...p, a2: [38, 62] };
      if (go > 0) p = { ...p, a1: [lerp(p.a1[0], 160 + 20 * Math.sin(t * 13), go), 15], a2: [lerp(p.a2[0], 150 + 20 * Math.sin(t * 13 + 1.5), go), 15], bob: (p.bob || 0) + h * .04 * go * Math.abs(Math.sin(t * 7)) };
      const soak = pulse(t, T.B.enter, T.B.enter + .9);
      if (soak > 0) p = { ...p, dir: -d, nod: p.nod + 18 * soak, lean: p.lean + 6 * soak, curl: (p.curl || 0) + 22 * soak, a1: [lerp(p.a1[0], 120, soak), lerp(p.a1[1], 80, soak)], a2: [lerp(p.a2[0], 110, soak), lerp(p.a2[1], 90, soak)] };
    }
    if (swimming) {
      // front crawl, lying flat in the water (like the references): head at the waterline looking ahead,
      // one arm recovers OVER the water with a high bent elbow while the other reaches out and pulls UNDER it,
      // a small flutter kick behind with pointed toes. The parts under the surface show faintly through the water.
      // Pose angles are in her body frame (0 = towards her feet, 180 = past her head); the whole figure is then
      // turned so her head points the way she swims and her front faces the bottom.
      const into = ease(clamp(Math.min(sw / .18, (1 - sw) / .18)));     // tips forward into the stroke, and back up at the end
      const c = (t - S.swim[0]) * 2 * Math.PI * 1.15;                     // stroke clock
      const stroke = ph => {
        const u = ((ph / (2 * Math.PI)) % 1 + 1) % 1;                     // 0 = hand enters ahead, .5 = hand leaves the water by her hip
        if (u < .5) { const w = u / .5; return [180 - 180 * w, 20 + 75 * Math.sin(Math.PI * w), 10]; }        // pull: catch, bend under her, push past the hip
        const v = (u - .5) / .5; return [-180 * v, -120 * Math.sin(Math.PI * v), -25];                          // recovery over the top: elbow high, forearm hanging toward the water
      };
      const kick = Math.sin(c * 3);
      const tread = J(p);
      const swimP = { x: tread.hip.x, y: lerp(tread.hip.y, water + h * .085, into), h, dir: facing, anchor: "hip", seat: 0,
                      lean: 0, curl: -8, nod: -52 + 8 * Math.sin(c), a1: stroke(c), a2: stroke(c + Math.PI),
                      l1: [-4 + 10 * kick, 6 + 8 * Math.max(0, kick)], l2: [-4 - 10 * kick, 6 + 8 * Math.max(0, -kick)], t1: 1, t2: 1 };
      const j = M(tread, J(swimP), into);
      const rot = facing * 80 * into, hx = j.hip.x, hy = j.hip.y;
      const body = draw(who, t, j, { rot, cx: hx, cy: hy, waterY: water });
      // white water: a little splash where the reaching hand goes in, and kick froth behind her feet
      let fx = "";
      for (const ph of [c, c + Math.PI]) {
        const u = ((ph / (2 * Math.PI)) % 1 + 1) % 1;
        if (u < .12 && into > .5) { const a = u / .12, ex = hx + facing * h * .62; for (let n = 0; n < 4; n++) fx += `<circle class="drop" cx="${f(ex + facing * (n - 1.5) * h * .05 * (1 + a))}" cy="${f(water - h * (.05 + .12 * Math.sin(Math.PI * a)) * (1 - Math.abs(n - 1.5) / 3))}" r="${f(h * .025)}" opacity="${f(1 - a)}"/>`; }
      }
      if (into > .5) for (let n = 0; n < 3; n++) { const q = (t * 6 + n / 3) % 1; fx += `<circle class="drop" cx="${f(hx - facing * h * (.35 + .25 * q))}" cy="${f(water - h * .06 * Math.sin(Math.PI * q))}" r="${f(h * .02)}" opacity="${f((1 - q) * .8)}"/>`; }
      return `<g mask="url(#below-water)" opacity=".28">${body}</g><g clip-path="url(#above-water)">${body}</g>${fx}`;
    }
    const sp = splashPlay(t, d);
    // the sneak (ref 2): A sinks to eye level and drifts in toward B, who tips her head down to watch her
    if (sp.sneak > 0) {
      if (d > 0) p = { ...p, y: p.y + h * .2 * sp.sneak, x: p.x + G.E * .1 * sp.sneak, nod: p.nod - 6 * sp.sneak, a1: [lerp(p.a1[0], 70, sp.sneak), 40], a2: [lerp(p.a2[0], 60, sp.sneak), 50] };
      else p = { ...p, nod: p.nod + 22 * sp.sneak, curl: (p.curl || 0) + 8 * sp.sneak, lean: p.lean + 4 * sp.sneak };
    }
    // splashing (ref 1): she draws her near arm back low, then sweeps it forward flat across the surface,
    // leaning into it and throwing a sheet of water at her friend; then she laughs
    if (sp.wind > 0) p = { ...p, a1: [lerp(p.a1[0], -40, sp.wind), lerp(p.a1[1], 50, sp.wind), 30], a2: [lerp(p.a2[0], 30, sp.wind), 60], lean: p.lean - 6 * sp.wind, curl: (p.curl || 0) - 6 * sp.wind, nod: p.nod + 6 * sp.wind };
    if (sp.sweep > 0) p = { ...p, a1: [lerp(-40, 115, sp.sweep), lerp(50, 5, sp.sweep), lerp(30, -25, sp.sweep)], a2: [lerp(30, 95, sp.sweep), lerp(60, 20, sp.sweep)], lean: p.lean + 10 * Math.sin(sp.sweep * Math.PI), curl: (p.curl || 0) + 14 * Math.sin(sp.sweep * Math.PI) };
    if (sp.giggle > 0) p = { ...p, nod: p.nod - 16 * sp.giggle, curl: (p.curl || 0) - 10 * sp.giggle + 5 * sp.giggle * Math.sin(t * 20), bob: (p.bob || 0) + h * .02 * sp.giggle * Math.abs(Math.sin(t * 15)) };
    // getting splashed: turns her face away, flat hand up to block it, leans back, laughing
    if (sp.hit > 0) p = { ...p, nod: p.nod + 26 * sp.hit, curl: (p.curl || 0) - 14 * sp.hit + 5 * sp.hit * Math.sin(t * 20), lean: p.lean - 10 * sp.hit,
                          a1: [lerp(p.a1[0], 120, sp.hit), lerp(p.a1[1], 70, sp.hit), lerp(15, -70, sp.hit)], a2: [lerp(p.a2[0], 70, sp.hit), lerp(p.a2[1], 80, sp.hit)],
                          bob: (p.bob || 0) + h * .02 * sp.hit * Math.abs(Math.sin(t * 16)) };
    const w = waveNow(k);
    if (w > 0 && sp.sweep <= 0) p = { ...p, a1: [lerp(40, 150 + 14 * Math.sin(t * 10), w), lerp(60, 45 + 25 * Math.sin(t * 10), w)] };
    const body = draw(who, t, J(p), { waterY: water });
    const lap = h * (.2 + .015 * Math.sin(t * 2.6 + k)), sp0 = clamp(rise * 1.4);       // the water closing around her, with a bit of her showing through it
    return `<g mask="url(#below-water)" opacity=".32">${body}</g><g clip-path="url(#above-water)">${body}</g><path class="foam" opacity="${f(sp0)}" d="M${f(x - lap)},${f(water)} q${f(lap)},${f(h * .055)} ${f(2 * lap)},0 q${f(-lap)},${f(h * .022)} ${f(-2 * lap)},0Z"/>`;
  }
  // playtime. First the sneak: A sinks to eye level and creeps up on B (1.5 s); then she pops up with a splash,
  // and from then on they take turns: every 2 s one sweeps a sheet of water at the other, who blocks it, laughing.
  const SNEAK = 1.5, PER = 2;
  function playClock(t) {
    if (t < T.play) return null;
    const t0 = T.play + SNEAK;
    if (t < t0) return { sneak: ease(clamp((t - T.play) / .6)) * (1 - ease(clamp((t - t0 + .25) / .25))) };
    const n = Math.floor((t - t0) / PER), u = (t - t0) / PER - n;
    return { n, u, fromA: n % 2 === 0 };
  }
  function splashPlay(t, d) {
    const z = { sneak: 0, wind: 0, sweep: 0, giggle: 0, hit: 0 }, c = playClock(t);
    if (!c) return z;
    if (c.sneak !== undefined) return { ...z, sneak: c.sneak };
    const mine = c.fromA === (d > 0), u = c.u;
    if (mine) return { ...z, wind: c.n === 0 ? 0 : pulse(u, 0, .22), sweep: u > .18 && u < .42 ? ease((u - .18) / .24) : u >= .42 && u < .6 ? 1 - ease((u - .42) / .18) : 0, giggle: pulse(u, .45, .95) };
    return { ...z, hit: pulse(u, .3, .85) };
  }
  // momentum: throwing the water forward pushes her back, and catching it pushes her friend back; the water's drag stops them
  function shove(t, d) {
    const c = playClock(t);
    if (!c || c.sneak !== undefined) return 0;
    const kick = a => a <= 0 ? 0 : G.h * .13 * Math.min(1, a / .16) * Math.exp(-2.6 * Math.max(0, a - .16)), s = c.u * PER;
    return -d * kick(c.fromA === (d > 0) ? s - .4 : s - THROW[1]);
  }
  const THROW = [.44, 1.02];                                              // when the water leaves her hand and when it lands, in seconds
  // the thrown water, drawn like cartoon water: a fat ribbon that leaps off her hand in an arc, with fingers at its
  // front edge, then bursts over her friend
  const water2 = pts => { const d = Swim.closed(pts); return `<path class="wet" d="${d}"/>`; };
  function playDrops(t) {
    const c = playClock(t);
    if (!c || c.sneak !== undefined || c.u < .22 || c.u > .92) return "";
    const P = c.fromA ? G.A : G.B, Q = c.fromA ? G.B : G.A, h = G.h, dir = Math.sign(Q.meet - P.meet);
    const x0 = P.meet + dir * h * .3, x1 = Q.meet - dir * h * .1, y0 = G.water, TF = THROW[1] - THROW[0], g = G.g, vy = (h * .26 + g * TF * TF / 2) / TF;
    const at = q => ({ x: lerp(x0, x1, q), y: y0 - vy * q * TF + g * (q * TF) ** 2 / 2 });      // thrown at the speed that lands it on her face
    let out = "";
    const s = (c.u * PER - THROW[0]) / TF;
    if (s < 1.25) {
      const hd = clamp(s * 1.1), tl = clamp((s - .4) * 1.35), A = [], B = [];
      if (hd - tl > .02) {
        for (let i = 0; i <= 6; i++) {
          const q = lerp(tl, hd, i / 6), p = at(q), p2 = at(q + .01), l = Math.hypot(p2.x - p.x, p2.y - p.y) || 1, n = { x: (p2.y - p.y) / l, y: -(p2.x - p.x) / l }, w = h * (.015 + .075 * lerp(.4, 1, clamp(s * 1.6)) * (i / 6) ** 1.3) * dir;
          A.push({ x: p.x + n.x * w, y: p.y + n.y * w }); B.push({ x: p.x - n.x * w, y: p.y - n.y * w });
        }
        const e = at(hd), g = at(hd + .01), u = { x: (g.x - e.x), y: (g.y - e.y) }, l = Math.hypot(u.x, u.y) || 1, tip = (k, m) => ({ x: e.x + (u.x / l * k * z + u.y / l * m * z * dir) * h, y: e.y + (u.y / l * k * z - u.x / l * m * z * dir) * h });
        const j = .02 * Math.sin(t * 30), z = lerp(.35, 1, clamp(s * 1.6));       // the fingers grow as it flies
        out += water2([...A, tip(.1 + j, .13), tip(.13 + j, .09), tip(.055, .05), tip(.15 - j, .04), tip(.17 - j, .0), tip(.06, -.03), tip(.1 + j, -.06), tip(.09 + j, -.1), ...B.reverse()]);
        out += `<path class="wet-in" d="${Swim.open([.3, .5, .7, .85].map(k => at(lerp(tl, hd, k))))}"/>`;
      }
      for (let i = 0; i < 9; i++) { const q = s * (1.12 - i * .04), p = at(q); if (q > .02 && p.y < y0) out += `<circle class="drop" cx="${f(p.x + (i % 3 - 1) * h * .03)}" cy="${f(p.y - h * (.07 + .05 * (i % 4)) * q)}" r="${f(h * (.012 + .008 * (i % 3)))}"/>`; }
    }
    const b = (c.u * PER - THROW[1]) / .8;                                        // the burst on her friend's face
    if (b > 0 && b < 1) {
      const cx = Q.meet - dir * h * .1, cy = G.water - h * .27, R = h * .3 * Math.sqrt(b) * 1.1;
      if (b < .4) {
        const pts = [];
        for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * Math.PI, r = R * (i % 2 ? .74 : .95 + .14 * Math.sin(i * 5.1)) * (1 - b * .3); pts.push({ x: cx - dir * h * .06 + Math.cos(a) * r * .75, y: cy + Math.sin(a) * r }); }
        out += `<g opacity="${f(1 - b / .4 * .6)}">${water2(pts)}</g>`;
      }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI + .3, v = h * (.4 + .16 * (i % 3)); const tb = b * .8, x = cx + Math.cos(a) * v * tb * 2 + dir * h * .25 * tb, y = cy + Math.sin(a) * v * tb * 2.4 + g * tb * tb / 2; if (y < G.water) out += `<circle class="drop" cx="${f(x)}" cy="${f(y)}" r="${f(h * (.022 - .006 * (i % 3)) * (1 - b * .4))}"/>`; }
    }
    return out;
  }
  // solve the jump: peak height H above the hip at take-off, flight time T to the water
  function ballistic(P, S, g0) {
    const { E, h, water } = G, hp = P.hp;
    const x0 = P.to, y0 = hp.y - h * .525, xs = P.splash, ys = water + h * .2, Hp = E * (P.dir < 0 ? .42 : .85), D = ys - y0;
    const roots = Math.sqrt(2 * Hp) + Math.sqrt(2 * (Hp + D));            // up to the peak, then down to the water: T = roots / sqrt(g)
    const T = g0 ? roots / Math.sqrt(g0) : S.enter - S.spring, g = g0 || (roots / T) ** 2;
    return { x0, y0, T, g, vy: Math.sqrt(2 * g * Hp), vx: (xs - x0) / T, Hp };
  }
  /* ---------- what is happening, in symbols ----------
     The parabola is traced as they fly, with arrows for the velocity v (changing) and gravity g (always the same).
     Then one short line at a time, next to the thing it explains, while it happens. */
  const arrow = (x, y, dx, dy, label, side = 1) => {
    const L = Math.hypot(dx, dy); if (L < G.E * .06) return "";
    const u = dx / L, v = dy / L, k = G.E * .05, X = x + dx, Y = y + dy, fs = Math.max(10, G.E * .14);
    return `<path class="vec" d="M${f(x)},${f(y)}L${f(X)},${f(Y)}M${f(X - u * k - v * k * .6)},${f(Y - v * k + u * k * .6)}L${f(X)},${f(Y)}L${f(X - u * k + v * k * .6)},${f(Y - v * k - u * k * .6)}"/><text x="${f(x + dx * .7 + side * G.E * .07)}" y="${f(y + dy * .7 + fs * .3)}" text-anchor="${side > 0 ? "start" : "end"}" font-size="${f(fs)}">${label}</text>`;
  };
  function trace(t, P, S) {
    const tt = t - S.spring, B = ballistic(P, S, G.g), E = G.E;
    if (tt < 0 || tt > B.T + 1.2) return "";
    const fade = tt < B.T ? 1 : clamp(1 - (tt - B.T) / 1.2), upto = Math.min(tt, B.T);
    let d = "";
    for (let k = 0; k <= 30; k++) { const s = upto * k / 30; d += (k ? "L" : "M") + f(B.x0 + B.vx * s) + "," + f(B.y0 - B.vy * s + B.g * s * s / 2); }
    let out = `<path class="arc" d="${d}"/>`;
    if (tt < B.T * .93) {
      const x = B.x0 + B.vx * tt - P.dir * G.h * .45, y = B.y0 - B.vy * tt + B.g * tt * tt / 2, k = .11;
      out += arrow(x, y, B.vx * k, (B.g * tt - B.vy) * k, "v", -P.dir) + arrow(x - P.dir * E * .22, y, 0, E * .34, "g", -P.dir);
    }
    return `<g class="phys" opacity="${f(fade * .95)}">${out}</g>`;
  }
  // [from, to, x, y, anchor, equation, caption]
  function says(t) {
    const { E, A, B, water, h } = G, sub = s => `<tspan class="lo" dy="${f(E * .03)}">${s}</tspan><tspan dy="${f(-E * .03)}">\u200b</tspan>`, jet = T.B.enter + JET, p0 = T.play + SNEAK;
    const list = [
      [T.A.ready + .15, T.A.spring + .35, A.to - h * .55, A.hp.y - h * .62, "end", "½kx² = ½mv²", "the h springs back"],
      [T.A.spring + .5, T.A.enter + .2, A.to + E * .72, A.hp.y - E * .5, "start", "y = v₀t − ½gt²", "she flies a parabola"],
      [T.A.up + .15, T.A.up + 1.6, A.head - h * .5, water - h * .12, "end", "mÿ + cẏ + ky = 0", "she bobs and settles"],
      [T.B.spring + .5, T.B.enter + .5, B.splash - E * .28, B.hp.y - E * .34, "end", "L = Iω", "tuck in, spin faster"],
      [jet + .15, jet + 1.8, B.splash + E * .3, B.hp.y - E * .3, "start", "h = v²/2g", "the water jets back"],
      [T.B.enter + 1.0, T.A.swim[0] + .1, A.head - h * .5, water - h * .12, "end", "c = √(gd)", "waves lift her up"],
      [p0 + .45, p0 + 1.8, A.meet - h * .5, water - h * .12, "end", `m${sub(1)}v${sub(1)} = −m${sub(2)}v${sub(2)}`, "both girls recoil"]
    ];
    let out = "";
    for (const [a, b, x, y, anchor, eq, cap] of list) {
      if (t < a || t > b) continue;
      const o = ease(clamp((t - a) / .22)) * (1 - ease(clamp((t - b + .3) / .3))), fs = Math.max(14, E * .215);
      out += `<g opacity="${f(o)}" transform="translate(0 ${f((1 - ease(clamp((t - a) / .3))) * E * .06)})"><text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-size="${f(fs)}">${eq}</text><text class="cap" x="${f(x)}" y="${f(y + fs * .85)}" text-anchor="${anchor}" font-size="${f(Math.max(9.5, E * .13))}">${cap}</text></g>`;
    }
    return out && `<g class="phys says">${out}</g>`;
  }
  const JET = .62;                                                       // seconds from the cannonball to the jet
  // the splash where she goes in: a crown of pointed fingers of water that shoots up, opens out and falls back,
  // throwing drops. tall and wide are in ems: a clean dive is slim, a cannonball is enormous
  function splash(t, x, t0, tall, wide) {
    const { E, water, g } = G, a = t - t0;
    let s = "";
    if (a > 0 && a < 2.6) {
      const crown = (H, W, n, cls) => {                                    // thrown up at sqrt(2gH), so it is back down after 2 sqrt(2H/g)
        const u = clamp(a / (2 * Math.sqrt(2 * H / g))), up = 4 * H * u * (1 - u);
        if (up < E * .02) return "";
        const pts = [{ x: x - W * (.5 + .2 * u), y: water + E * .03 }];
        for (let i = 0; i < n; i++) {                                         // each finger: a neck, then a fat round tip that leans outward
          const v = (i + .5) / n * 2 - 1, hh = up * (1 - .68 * Math.abs(v) ** 1.2) * (.9 + .1 * Math.sin(i * 2.6 + n)), fan = W * (.42 + .7 * u * (hh / H)), r = W * (.3 / n) * (1.25 - .5 * u), cx = x + v * fan * 1.1;
          const base = x + v * W * (.4 + .5 * u);
          pts.push({ x: lerp(base, cx, .6) - r * .75, y: water - hh * .62 }, { x: cx - r, y: water - hh + r * .5 }, { x: cx + v * r * .5, y: water - hh - r * .5 }, { x: cx + r, y: water - hh + r * .5 }, { x: lerp(base, cx, .6) + r * .75, y: water - hh * .62 });
          if (i < n - 1) { const v2 = (i + 1) / n * 2 - 1; pts.push({ x: x + v2 * W * (.42 + .45 * u), y: water - up * (1 - .6 * v2 * v2) * (.36 - .2 * u) }); }
        }
        pts.push({ x: x + W * (.5 + .2 * u), y: water + E * .03 });
        return `<path class="${cls}" d="${Swim.closed(pts)}"/>`;
      };
      s += crown(E * tall, E * wide, wide > .8 ? 7 : 4, "wet back") + crown(E * tall * .6, E * wide * .85, wide > .8 ? 5 : 3, "wet");
      // the hole she punched in the water closes and squeezes a thin jet straight up (a Worthington jet); its tip pinches off
      if (wide > .8) {
        const tj = a - JET, HJ = E * 1.75, vj = Math.sqrt(2 * g * HJ), top = vj * tj - g * tj * tj / 2;
        if (tj > 0 && top > 0) {
          const body = Math.min(top, HJ * .72 * Math.sin(Math.min(1, tj / (2 * vj / g)) * Math.PI) + E * .02), w = E * .085 * (1 - .45 * tj / (2 * vj / g)), sway = Math.sin(tj * 9) * E * .012;
          s += `<path class="wet" d="${Swim.closed([{ x: x - w * 3.2, y: water + E * .03 }, { x: x - w * 1.1, y: water - body * .16 }, { x: x - w * .62 + sway * .5, y: water - body * .6 }, { x: x - w * .75 + sway, y: water - body * .93 }, { x: x + sway, y: water - body - w * .5 }, { x: x + w * .75 + sway, y: water - body * .93 }, { x: x + w * .62 + sway * .5, y: water - body * .6 }, { x: x + w * 1.1, y: water - body * .16 }, { x: x + w * 3.2, y: water + E * .03 }])}"/>`;
          if (top > body + w * 1.4) { const sq = 1 + .14 * Math.sin(tj * 26); s += `<ellipse class="wet" cx="${f(x)}" cy="${f(water - top)}" rx="${f(w * .85 * sq)}" ry="${f(w * .85 / sq)}"/>`; }
        }
      }
      const n = wide > .8 ? 26 : 13;
      for (let k = 0; k < n; k++) {
        const ang = (-155 + 130 * k / (n - 1)) * Math.PI / 180, v = E * (1.5 + tall * 1.35) * (.75 + .35 * Math.sin(k * 7.3) ** 2);
        const dx = Math.cos(ang) * v * a * .75, dy = Math.sin(ang) * v * a + g * a * a / 2, land = -2 * Math.sin(ang) * v / g;
        if (a > land) s += ring(t, x + Math.cos(ang) * v * land * .75, t0 + land, .7, .09);      // each drop leaves its own little ring where it lands
        else if (dy < 0) s += `<circle class="drop" cx="${f(x + dx)}" cy="${f(water + dy)}" r="${f(E * (.016 + .011 * (k % 3)) * Math.max(.4, 1 - a * .4))}"/>`;
      }
    }
    // the wave train seen from above: crests one wavelength apart, all moving out at c, the same ones that lift her
    for (let k = 0; k < 4; k++) {
      const R = G.c * a - (k + .25) * WAVE * E;
      if (a > 0 && R > E * .05) { const o = (wide > .8 ? .95 : .7) * Math.exp(-a / 1.15) * Math.sqrt(E / (E + R)) * 1.3; if (o > .03) s += `<ellipse class="ring" cx="${f(x)}" cy="${f(water + E * .015)}" rx="${f(R)}" ry="${f(R * .13)}" opacity="${f(Math.min(.8, o))}"/>`; }
    }
    return s;
  }
  function ring(t, x, t0, dur, size) {
    const p = (t - t0) / dur;
    if (p <= 0 || p >= 1) return "";
    const rx = G.E * (.04 + size * ease(p));
    return `<ellipse class="ring" cx="${f(x)}" cy="${f(G.water + G.E * .015)}" rx="${f(rx)}" ry="${f(rx * .18)}" opacity="${f(.75 * (1 - p))}"/>`;
  }

  /* ---------- 5. drawing a moment ---------- */
  let hoverOn = false, tapUntil = 0, hoverV = 0, done = false;
  const waveNow = k => (done ? ease(clamp(hoverV * 1.2 - (k ? .2 : 0))) : 0);
  function frame(t) {
    if (!G) return;
    let s = "";
    // once they're up, a slow ring now and then around each of them
    for (const [P, S, ph] of [[G.A, T.A, 0], [G.B, T.B, 1.6]]) {
      // a wake while swimming, slow rings once they've stopped
      if (t > S.swim[0] && t < S.swim[1] + .5) { for (let n = 0; n < 5; n++) { const t0 = S.swim[0] + n * .3; if (t0 < S.swim[1]) s += ring(t, lerp(P.head, P.meet, travel(prog(t0, S.swim[0], S.swim[1]))), t0, 1.6, .2); } }
      if (t > S.swim[1]) { const per = 3.4, c = Math.floor((t - S.swim[1] - ph) / per); for (let n = c - 1; n <= c; n++) s += ring(t, P.meet, S.swim[1] + ph + n * per, 3.2, .3); }
    }
    s += trace(t, G.A, T.A) + trace(t, G.B, T.B);
    s += `<g opacity="${f(Math.min(1, Math.max(0, t / .45)))}">${ride(t, G.B, T.B, diver(t, T.B, G.B, "pony", T.A)) + ride(t, G.A, T.A, diver(t, T.A, G.A, "wave", T.B))}</g>` + playDrops(t);   // they fade in standing on the first and last letters
    s += splash(t, G.A.splash, T.A.enter - .04, .85, .5) + splash(t, G.B.splash, T.B.enter - .08, 1.25, 1.35) + says(t);
    scene.innerHTML = s;
    for (const [n, P, S] of [[hA, G.A, T.A], [hB, G.B, T.B]]) { const v = dip(t, S); spans[n].style.transform = Math.abs(v) > .15 ? `scaleY(${(1 - v / (G.base - P.hp.y)).toFixed(4)})` : ""; }
  }

  /* ---------- 6. playback ---------- */
  const h1 = sig.closest("h1");
  h1.addEventListener("mouseenter", () => { hoverOn = true; });
  h1.addEventListener("mouseleave", () => { hoverOn = false; });
  h1.addEventListener("touchstart", () => { tapUntil = performance.now() + 1800; }, { passive: true });
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const hidden = () => document.documentElement.classList.contains("no-figs");
  let t0 = 0, raf = 0;
  function tick(now) {
    const t = (now - t0) / 1000;
    if (t < 0) { scene.innerHTML = ""; raf = requestAnimationFrame(tick); return; }   // waiting for the pen to finish her name
    if (t >= T.end) return finish();
    frame(t);
    raf = requestAnimationFrame(tick);
  }
  function idle(now) {
    if (!done || !G) return;
    hoverV += ((hoverOn || now < tapUntil ? 1 : 0) - hoverV) * .12;
    frame(T.end + (now - t0) / 1000);
    raf = requestAnimationFrame(idle);
  }
  function finish() {
    cancelAnimationFrame(raf);
    done = true;
    svg.classList.add("done");
    frame(T.end);
    try { sessionStorage.setItem("dive-seen", "1"); } catch {}
    if (!calm() && !hidden()) { t0 = performance.now(); raf = requestAnimationFrame(idle); }
  }
  function play() {
    done = false; svg.classList.remove("done");
    cancelAnimationFrame(raf);
    t0 = performance.now();
    if (document.body.classList.contains("pen")) {          // wait for the pen to finish her name, then start walking
      t0 = Infinity;
      document.addEventListener("pen:done", () => { t0 = performance.now() + 250; }, { once: true });
    }
    raf = requestAnimationFrame(tick);
  }
  addEventListener("resize", () => { const g = measure(); if (g) { G = g; setPhysics(); if (done) frame(T.end); } });
  document.addEventListener("a11y:change", () => { if (!G) return; if (calm() || hidden()) { if (!done) finish(); else { cancelAnimationFrame(raf); frame(T.end); } } else if (done) { t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(idle); } });

  let seen = false; try { seen = sessionStorage.getItem("dive-seen") === "1"; } catch {}
  const params = new URLSearchParams(location.search);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    G = measure();
    if (!G) return;
    setPhysics();
    if (params.has("dive-t")) { frame(+params.get("dive-t")); window.diveFrame = frame; return; }
    if (calm() || hidden() || (seen && !params.has("dive"))) finish();
    else play();
  });
})();
