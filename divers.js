/* =========================================================================
   divers.js — one girl walks in from the left, one from the right; each climbs
   the tall "h", and dive off it one after the other into the pond below
   the name. A splash, rings on the water, and then their heads come up
   and they tread water there, bobbing. Hover or tap the name and they wave.

   Plays once per visit (per tab). "Reduce motion" (system setting or the
   Aa panel) skips straight to the end. The figures are drawn by figures.js.

   Everything is drawn from frame(t): the scene depends only on the time t
   (seconds) and where the letters are.
   ?dive replays it, ?dive-t=3.5 freezes one moment (handy for checking).
   ========================================================================= */
(() => {
  const sig = document.querySelector("h1 .sig");
  if (!sig || !window.Fig) return;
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
  svg.innerHTML = `<defs>${Fig.KO}<clipPath id="above-water"><rect x="-4000" y="-4000" width="8000" height="4000"/></clipPath><clipPath id="below-water"><rect x="-4000" y="0" width="8000" height="4000"/></clipPath></defs><g class="scene"></g>`;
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
      const a = asc(text[n]);
      if (a < E * 0.3) return;
      const y = base - a, x0 = s.offsetLeft + slant * a + E * 0.02, x1 = s.offsetLeft + s.offsetWidth + slant * a - E * 0.02;
      const last = plats[plats.length - 1];
      if (last && Math.abs(last.y - y) < E * 0.03 && x0 - last.x1 < E * 0.12 && last.n2 === n - 1) { last.x1 = x1; last.n2 = n; last.y = Math.min(last.y, y); }
      else plats.push({ x0, x1, y, n1: n, n2: n });
    });
    const hpA = plats.find(p => p.n1 <= hA && p.n2 >= hA), hpB = plats.find(p => p.n1 <= hB && p.n2 >= hB);
    if (!hpA || !hpB || hpA === plats[0]) return null;
    const h = Math.max(20, E * 0.5);                      // figure height
    const water = base + E * 0.36;                        // the pond's surface, in the gap under the name
    const sa = spans[sp - 1], sb = spans[sp + 1];
    const gap = (sa.offsetLeft + sa.offsetWidth + sb.offsetLeft) / 2;   // the space between first and last name
    const last = plats[plats.length - 1];
    // A comes in from the left and dives right off the h of "preisha";
    // B comes in from the right and dives left off the h of "mishra"; they meet in the gap
    const eA = hpA.x1 - E * 0.06, eB = hpB.x0 + E * 0.1;
    const A = { dir: 1, hp: hpA, from: plats[0].x0 - E * 0.3, to: eA, splash: eA + E * 0.5, meet: gap - E * 0.3 };
    const B = { dir: -1, hp: hpB, from: last.x1 + E * 0.3, to: eB, splash: eB - E * 0.5, meet: gap + E * 0.3 };
    A.head = A.splash + E * .08; B.head = B.splash - E * .08;
    // a little race: both swim off to the left, side by side, then stop and turn to play face to face
    A.meet = A.head - E * 1.0; B.meet = A.meet + E * .5;
    waterRect.setAttribute("height", 4000 + water); belowRect.setAttribute("y", water);
    return { E, base, plats, h, water, A, B, gap };
  }

  // feet height at x: on a letter, or mid-hop between two letters
  function ground(x) {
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
    A: { walk: [0, 2.4], ready: 4.7, spring: 5.2, enter: 6.45, up: 7.2, swim: [10.3, 12.0] },
    B: { walk: [0.1, 2.5], ready: 8.35, spring: 8.5, enter: 9.6, up: 10.3, swim: [10.6, 12.2] },
    play: 12.4,
    end: 12.7
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const f = v => Math.round(v * 100) / 100;
  const travel = u => { const a = .14; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };
  const J = Fig.joints, M = Fig.mix;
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

  // hair and hem have inertia: a damped spring driven by how fast her head is moving (frame to frame)
  const inert = {};
  function sway(key, t, head, d) {
    let s = inert[key];
    if (!s || t < s.t || t - s.t > .2) s = inert[key] = { t, x: head.x, y: head.y, a: 0, v: 0, sk: 0 };
    const dt = Math.max(1e-3, t - s.t), vx = (head.x - s.x) / dt, vy = (head.y - s.y) / dt, E = G.E;
    const target = clamp((vx * d) / (E * 2.2) - vy / (E * 4), -.4, 1.3);          // forward speed lifts it out behind, rising lets it drop
    const k = 90, c = 9;                                                         // stiffness, damping
    s.v += (k * (target - s.a) - c * s.v) * dt; s.a += s.v * dt;
    s.sk += ((-clamp(vx / (E * 3), -1, 1)) * d - s.sk) * Math.min(1, dt * 8);
    s.t = t; s.x = head.x; s.y = head.y;
    return { swing: s.a, skirt: s.sk * d };
  }
  // hair with real physics: a chain of points (Verlet), tied to her head, pulled by gravity, slowed by the air,
  // and kept from folding into her head by a gentle pull toward "down her back". It's simulated in page space,
  // so when she jumps, falls, spins or stops, it lags, streams and swings on its own.
  const hairSim = {};
  function hairPts(key, t, j, kind, rot = 0, cx = 0, cy = 0) {
    const R = Fig.hairRoot(j, kind), a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const toW = p => ({ x: cx + (p.x - cx) * ca - (p.y - cy) * sa, y: cy + (p.x - cx) * sa + (p.y - cy) * ca });
    const toL = p => ({ x: cx + (p.x - cx) * ca + (p.y - cy) * sa, y: cy - (p.x - cx) * sa + (p.y - cy) * ca });
    const root = toW(R), n = kind === "bun" ? 5 : 7, len = j.h * (kind === "bun" ? .22 : .42), sl = len / (n - 1);
    const bw = toW({ x: R.x + R.back.x, y: R.y + R.back.y }), back = { x: bw.x - root.x, y: bw.y - root.y };
    let s = hairSim[key];
    if (!s || t < s.t - 1e-6 || t - s.t > .25) {
      const p = Array.from({ length: n }, (_, i) => ({ x: root.x + back.x * sl * i * .5, y: root.y + sl * i * .85 }));
      s = hairSim[key] = { t, p, q: p.map(v => ({ ...v })) };
    }
    const dt = Math.min(.05, Math.max(0, t - s.t)), steps = 3, h = dt / steps, g = j.h * 22;
    for (let k = 0; k < steps && dt > 0; k++) {
      for (let i = 1; i < n; i++) {
        const P = s.p[i], Q = s.q[i], vx = (P.x - Q.x) * .93, vy = (P.y - Q.y) * .93;   // .93: air drag
        Q.x = P.x; Q.y = P.y;
        P.x += vx + back.x * j.h * 3 * h * h * (n - i) / n; P.y += vy + g * h * h;
      }
      for (let it = 0; it < 4; it++) {
        s.p[0].x = root.x; s.p[0].y = root.y;
        for (let i = 1; i < n; i++) {
          const A = s.p[i - 1], B = s.p[i], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, e = (L - sl) / L;
          if (i === 1) { B.x -= dx * e; B.y -= dy * e; } else { A.x += dx * e * .5; A.y += dy * e * .5; B.x -= dx * e * .5; B.y -= dy * e * .5; }
        }
      }
    }
    s.p[0].x = root.x; s.p[0].y = root.y; s.t = t;
    return s.p.map(toL);
  }
  const withSway = (key, t, j, d, o) => { const w = sway(key, t, j.head, d); return Fig.paint(j, { ...o, swing: w.swing, skirt: w.skirt, hairPts: hairPts(key, t, j, o.hair) }); };

  // one diver: the scene for her at time t
  function diver(t, S, P, hair, other) {
    const { E, h, water } = G, hp = P.hp, d = P.dir;
    // walking in along the letters to the top of her h (A from the left, B from the right)
    if (t < S.ready) {
      const u = travel(prog(t, S.walk[0], S.walk[1]));
      const bold = hair === "bun", k = d > 0 ? 0 : 2.3;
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
      return withSway(hair, t, J(p), d, { hair, op, knock: true });
    }
    // on the edge: crouch, swing the arms, rise onto her toes
    if (t < S.spring) {
      const u = prog(t, S.ready, S.spring);
      const base = { x: P.to, y: hp.y, h, dir: d };
      const j0 = J({ ...base, ...STAND, lean: 4 });
      const half = J({ ...base, l1: [18, 34], l2: [14, 30], a1: [-38, 16], a2: [-44, 18], lean: 16, nod: 12 });   // first, shallow dip
      const fwd = J({ ...base, l1: [8, 12], l2: [6, 10], a1: [70, 8], a2: [62, 10], lean: 8, nod: 4 });          // arms swing forward, she rises a touch
      const j1 = J({ ...base, ...CROUCH, l1: [44, 82], l2: [36, 74], lean: 32 });                                 // the real crouch, arms all the way back
      const j2 = J({ ...base, ...REACH });
      const plant = J({ ...base, ...runPose(1.2, h), l1: [30, 70], l2: [-10, 40], lean: 18, a1: [-60, 60], a2: [-50, 60] });   // B's last running step, arms back
      const seg = hair === "bun" ? [[0, .45, plant, plant], [.45, 1, plant, J({ ...base, ...REACH, a1: [150, 30], a2: [140, 30], l1: [70, 100] })]]
                                 : [[0, .22, j0, half], [.22, .42, half, fwd], [.42, .72, fwd, j1], [.72, 1, j1, j2]];
      const [a, b, p0, p1] = seg.find(([a, b]) => u <= b) || seg[3];
      // a held beat at the bottom of the crouch, then she explodes up
      const w = (u - a) / (b - a), e = b === 1 ? w * w * (2.4 - 1.4 * w) : ease(w);
      const j = M(p0, p1, e);
      return withSway(hair, t, j, d, { hair, knock: true });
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
      if (hair === "bun") {
        // cannonball: knees hugged to her chest, tumbling slowly backwards, feet first into the water
        const tk = ease(clamp(tt / (B.T * .3)));
        const TUCK = { l1: [115, 150], l2: [105, 145], lean: 8, curl: 30, nod: 18, t1: .8, t2: .8 };
        let jt = M(J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...REACH, a1: [150, 30], a2: [140, 30] }), J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...TUCK, a1: [70, 60], a2: [60, 70] }), tk);
        if (tk > .6) { const jj = J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...TUCK, a1: { to: J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...TUCK }).k1 }, a2: { to: J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...TUCK }).k2 } }); jt = M(jt, jj, (tk - .6) / .4); }
        const spin = -d * 35 * fu;
        return `<g clip-path="url(#above-water)"><g transform="rotate(${f(spin)} ${f(x)} ${f(y)})">${Fig.paint(jt, { hair, knock: true, hairPts: hairPts(hair, t, jt, hair, spin, x, y) })}</g></g>`;
      }
      const j = M(J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...REACH }), J({ x, y, h, dir: d, anchor: "hip", seat: 0, ...flight }), ease(clamp(tt / (B.T * .35))));
      return `<g clip-path="url(#above-water)"><g transform="rotate(${f(turn - (d < 0 ? 180 : 0))} ${f(x)} ${f(y)})">${Fig.paint(j, { hair, knock: true, hairPts: hairPts(hair, t, j, hair, turn - (d < 0 ? 180 : 0), x, y) })}</g></g>`;
    }
    // up, then swimming over to the gap between the names, then playing: scooping water at each other
    const k = d > 0 ? 0 : 1.7;
    const rise = ease(prog(t, S.up, S.up + .6));
    const sw = prog(t, S.swim[0], S.swim[1]), swimming = sw > 0 && sw < 1;
    const x = lerp(P.head, P.meet, travel(sw)) + (sw >= 1 ? Math.sin(t * .45 + k) * E * .015 : 0);
    const bob = Math.sin(t * 2.1 + k) * h * .025;
    const y = water + lerp(h * 1.12, h * .5, rise) + bob;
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
                      lean: 0, curl: -8, nod: -18 + 6 * Math.sin(c), a1: stroke(c), a2: stroke(c + Math.PI),
                      l1: [-4 + 10 * kick, 6 + 8 * Math.max(0, kick)], l2: [-4 - 10 * kick, 6 + 8 * Math.max(0, -kick)], t1: 1, t2: 1 };
      const j = M(tread, J(swimP), into);
      const rot = facing * 80 * into, hx = j.hip.x, hy = j.hip.y;
      const sw8 = sway(hair, t, j.head, facing), hp8 = hairPts(hair, t, j, hair, rot, hx, hy);
      const fig = o => `<g transform="rotate(${f(rot)} ${f(hx)} ${f(hy)})">${Fig.paint(j, { hair, knock: true, skirt: sw8.skirt, hairPts: hp8, ...o })}</g>`;
      // white water: a little splash where the reaching hand goes in, and kick froth behind her feet
      let fx = "";
      for (const ph of [c, c + Math.PI]) {
        const u = ((ph / (2 * Math.PI)) % 1 + 1) % 1;
        if (u < .12 && into > .5) { const a = u / .12, ex = hx + facing * h * .62; for (let n = 0; n < 4; n++) fx += `<circle class="drop" cx="${f(ex + facing * (n - 1.5) * h * .05 * (1 + a))}" cy="${f(water - h * (.05 + .12 * Math.sin(Math.PI * a)) * (1 - Math.abs(n - 1.5) / 3))}" r="${f(h * .025)}" opacity="${f(1 - a)}"/>`; }
      }
      if (into > .5) for (let n = 0; n < 3; n++) { const q = (t * 6 + n / 3) % 1; fx += `<circle class="drop" cx="${f(hx - facing * h * (.35 + .25 * q))}" cy="${f(water - h * .06 * Math.sin(Math.PI * q))}" r="${f(h * .02)}" opacity="${f((1 - q) * .8)}"/>`; }
      return `<g clip-path="url(#below-water)" opacity=".28">${fig({ knock: false })}</g><g clip-path="url(#above-water)">${fig({})}</g>${fx}`;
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
    return `<g clip-path="url(#above-water)">${withSway(hair, t, J(p), facing, { hair, knock: true })}</g>`;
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
  // the thrown water: a curling sheet off her hand (a crescent that rises and breaks up) plus drops on parabolas
  function playDrops(t) {
    const c = playClock(t);
    if (!c || c.sneak !== undefined || c.u < .22 || c.u > .8) return "";
    const P = c.fromA ? G.A : G.B, Q = c.fromA ? G.B : G.A, E = G.E, dir = Math.sign(Q.meet - P.meet);
    const x0 = P.meet + dir * E * .14, x1 = Q.meet - dir * E * .1, y0 = G.water - E * .01;
    const s = (c.u - .22) / .58, grow = ease(clamp(s / .45)), fade = 1 - ease(clamp((s - .35) / .65));
    const reach = lerp(x0, x1, grow * .85), top = E * (.2 + .06 * grow);
    // the sheet: outer and inner edges of a crescent from her hand curling over toward her friend
    const sheet = `M${f(x0)},${f(y0)} Q${f(lerp(x0, reach, .45))},${f(y0 - top * 1.15)} ${f(reach)},${f(y0 - top * .45)} Q${f(lerp(x0, reach, .55))},${f(y0 - top * .7)} ${f(x0 + dir * E * .04)},${f(y0)} Z`;
    let out = `<path class="sheet" d="${sheet}" opacity="${f(.85 * fade)}"/>`;
    for (let i = 0; i < 12; i++) {
      const q = clamp(s * (1.15 - i * .04)), x = lerp(x0, x1, q) + (i - 6) * E * .008, y = y0 - E * (.18 + (i % 4) * .03) * 4 * q * (1 - q);
      out += `<circle class="drop" cx="${f(x)}" cy="${f(y)}" r="${f(E * (.012 + .005 * (i % 3)))}" opacity="${f(.9 - s * .6)}"/>`;
    }
    return out;
  }
  // solve the jump: peak height H above the hip at take-off, flight time T to the water
  function ballistic(P, S) {
    const { E, h, water } = G, hp = P.hp;
    const x0 = P.to, y0 = hp.y - h * .45, xs = P.splash, ys = water + h * .2;
    const T = S.enter - S.spring, Hp = E * (P.dir < 0 ? .6 : .55), D = ys - y0;
    const a = T * T / 2, b = -Math.sqrt(2 * Hp) * T, c = -D;
    const s = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), g = s * s;
    return { x0, y0, T, g, vy: Math.sqrt(2 * g * Hp), vx: (xs - x0) / T, Hp };
  }
  // the path traced as she flies, with the equation of the parabola, in the notebook hand
  function trace(t, P, S) {
    const tt = t - S.spring, B = ballistic(P, S);
    if (tt < 0 || tt > B.T + 2.2) return "";
    const fade = tt < B.T ? 1 : clamp(1 - (tt - B.T) / 2.2);
    const upto = Math.min(tt, B.T);
    let d = "";
    for (let k = 0; k <= 30; k++) { const s = upto * k / 30; d += (k ? "L" : "M") + f(B.x0 + B.vx * s) + "," + f(B.y0 - B.vy * s + B.g * s * s / 2); }
    const tp = B.vy / B.g, ax = B.x0 + B.vx * tp, ay = B.y0 - B.Hp, E = G.E;
    let out = `<g class="phys" opacity="${f(fade * .95)}"><path class="arc" d="${d}"/>`;
    if (tt > tp * .6 && P.dir > 0) out += `<text x="${f(ax + E * .32)}" y="${f(ay + E * .12)}" font-size="${f(E * .1)}">y = x tanθ − gx²/(2v₀²cos²θ)</text>`;
    if (tt > tp && P.dir > 0) out += `<path class="tick" d="M${f(ax)},${f(ay - E * .03)}v${f(E * .06)}"/><text x="${f(ax - E * .1)}" y="${f(ay - E * .07)}" font-size="${f(E * .085)}">v_y = 0</text>`;
    return out + "</g>";
  }
  // a splash where she goes in, then rings spreading out on the water
  function splash(t, x, t0, big = 1) {
    const { E, water } = G;
    let s = "";
    const a = t - t0;
    if (a > 0 && a < .9) {
      for (let k = 0; k < 9; k++) {
        const ang = (-160 + 140 * k / 8) * Math.PI / 180, v = E * big * (1.1 + .35 * Math.sin(k * 7.3));
        const dx = Math.cos(ang) * v * a, dy = Math.sin(ang) * v * a + 3.2 * E * a * a;
        if (dy < 0 || a < .15) s += `<circle class="drop" cx="${f(x + dx)}" cy="${f(water + dy)}" r="${f(E * (.012 + .006 * (k % 3)))}" opacity="${f(1 - a / .9)}"/>`;
      }
      const c = Math.sin(clamp(a / .5) * Math.PI), cw = E * .14 * big, ch = E * .16 * c * big;
      if (c > .02) s += `<path class="crown" opacity="${f(c)}" d="M${f(x - cw)},${f(water)} Q${f(x - cw * .7)},${f(water - ch)} ${f(x - cw * .35)},${f(water - ch * .55)} M${f(x + cw)},${f(water)} Q${f(x + cw * .7)},${f(water - ch)} ${f(x + cw * .35)},${f(water - ch * .55)}"/>`;
    }
    for (let k = 0; k < 3; k++) s += ring(t, x, t0 + .1 + k * .32, 2.4, .55);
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
    let s = splash(t, G.A.splash, T.A.enter, 1.3) + splash(t, G.B.splash, T.B.enter, 2.2);
    // once they're up, a slow ring now and then around each of them
    for (const [P, S, ph] of [[G.A, T.A, 0], [G.B, T.B, 1.6]]) {
      // a wake while swimming, slow rings once they've stopped
      if (t > S.swim[0] && t < S.swim[1] + .5) { for (let n = 0; n < 5; n++) { const t0 = S.swim[0] + n * .3; if (t0 < S.swim[1]) s += ring(t, lerp(P.head, P.meet, travel(prog(t0, S.swim[0], S.swim[1]))), t0, 1.6, .2); } }
      if (t > S.swim[1]) { const per = 3.4, c = Math.floor((t - S.swim[1] - ph) / per); for (let n = c - 1; n <= c; n++) s += ring(t, P.meet, S.swim[1] + ph + n * per, 3.2, .3); }
    }
    s += trace(t, G.A, T.A) + trace(t, G.B, T.B);
    s += diver(t, T.B, G.B, "bun", T.A) + diver(t, T.A, G.A, "pony", T.B) + playDrops(t);
    scene.innerHTML = s;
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
  addEventListener("resize", () => { const g = measure(); if (g) { G = g; if (done) frame(T.end); } });
  document.addEventListener("a11y:change", () => { if (!G) return; if (calm() || hidden()) { if (!done) finish(); else { cancelAnimationFrame(raf); frame(T.end); } } else if (done) { t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(idle); } });

  let seen = false; try { seen = sessionStorage.getItem("dive-seen") === "1"; } catch {}
  const params = new URLSearchParams(location.search);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    G = measure();
    if (!G) return;
    if (params.has("dive-t")) { frame(+params.get("dive-t")); window.diveFrame = frame; return; }
    if (calm() || hidden() || (seen && !params.has("dive"))) finish();
    else play();
  });
})();
