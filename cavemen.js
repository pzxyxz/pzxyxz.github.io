/* =========================================================================
   cavemen.js — two cavewomen walk along the top of the name and meet at
   the dot of the "i". One twirls a stick on it, the other blows, the dot
   catches fire, and the fire then evolves the way light did: an oil lamp,
   a candle, an oil lantern, and finally a lightbulb. They sit back and enjoy it.

   Plays once per visit (per tab). Click the lightbulb to watch it again.
   "Reduce motion" (system setting or the Aa panel) skips straight to the end.
   The figures themselves are drawn by figures.js.

   Everything is drawn from frame(t): the scene at any moment depends only
   on the time t (seconds) and where the letters are.
   ?cave replays it, ?cave-t=8.5 freezes one moment (handy for checking).
   ========================================================================= */
(() => {
  const sig = document.querySelector("h1 .sig");
  if (!sig || !window.Fig) return;
  const text = sig.textContent;
  const iAt = text.toLowerCase().indexOf("i");
  if (iAt < 1 || iAt > text.length - 2) return;
  document.body.classList.add("has-cave");

  /* ---------- 1. wrap each letter so we can find it; the "i" loses its dot (we draw it) ---------- */
  sig.setAttribute("aria-hidden", "true");
  const sr = document.createElement("span");
  sr.className = "vh"; sr.textContent = text;
  sig.after(sr);
  sig.textContent = "";
  const spans = [...text].map((c, n) => {
    const s = document.createElement("span");
    s.textContent = n === iAt ? "ı" : c;
    sig.append(s);
    return s;
  });
  const baseMark = document.createElement("span");
  baseMark.className = "base-mark";
  sig.append(baseMark);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "cave");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `
    <defs>${Fig.KO}
      <radialGradient id="cave-glass" cx="50%" cy="38%" r="62%">
        <stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#ffe9a8"/><stop offset="1" stop-color="#ffd27f"/>
      </radialGradient>
      <radialGradient id="cave-glow"><stop offset="0" stop-color="#ffc56b" stop-opacity=".8"/><stop offset="1" stop-color="#ffc56b" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="scene"></g>`;
  sig.append(svg);
  const scene = svg.querySelector(".scene");

  /* ---------- 2. measuring the name ---------- */
  const ctx = document.createElement("canvas").getContext("2d");
  const SLANT = Math.tan(13 * Math.PI / 180);           // Instrument Serif italic lean
  let G = null;
  function measure() {
    const cs = getComputedStyle(sig);
    const E = parseFloat(cs.fontSize);
    ctx.font = `italic 400 ${E}px ${cs.fontFamily}`;
    const asc = c => c.trim() ? ctx.measureText(c).actualBoundingBoxAscent : 0;
    const base = baseMark.offsetTop;
    const ch = spans.map((s, n) => ({ n, x: s.offsetLeft, w: s.offsetWidth, asc: asc(n === iAt ? "ı" : text[n]) }));
    // the tops of the letters they can stand on
    const plats = [];
    for (const c of ch) {
      if (c.n === iAt || c.asc < E * 0.3) continue;
      const y = base - c.asc, x0 = c.x + SLANT * c.asc + E * 0.02, x1 = c.x + c.w + SLANT * c.asc - E * 0.02;
      const last = plats[plats.length - 1];
      if (last && Math.abs(last.y - y) < E * 0.03 && x0 - last.x1 < E * 0.12 && last.n2 === c.n - 1) { last.x1 = x1; last.n2 = c.n; last.y = Math.min(last.y, y); }
      else plats.push({ x0, x1, y, n1: c.n, n2: c.n });
    }
    const left = plats.filter(p => p.n2 < iAt), right = plats.filter(p => p.n1 > iAt);
    if (!left.length || !right.length) return null;
    // the dot of the "i" (we draw it ourselves so it can catch fire)
    const ci = ch[iAt], ascI = asc("i"), ascStem = asc("ı");
    const r = Math.min(E * .055, Math.max(E * .035, (ascI - ascStem) * .3));
    const rise = ascI - r;
    const dot = { x: ci.x + ci.w * 0.5 + SLANT * rise + E * .01, y: base - rise, r };
    const h = Math.max(20, E * 0.5);                    // figure height
    const lp = left[left.length - 1], rp = right[0];
    const A = { from: left[0].x0 + E * 0.05, to: lp.x1 - E * 0.08, y: lp.y };
    const B = { from: right[right.length - 1].x1 - E * 0.05, to: rp.x0 + E * 0.08, y: rp.y };
    // where they step back to once it catches (staying on their letter)
    A.back = Math.max(lp.x0 + E * .05, A.to - E * .2);
    B.back = Math.min(rp.x1 - E * .1, B.to + E * .08);
    return { E, base, plats, dot, h, A, B };
  }

  // feet height at x: on a letter, or mid-hop between two letters
  function ground(x) {
    const P = G.plats, pad = G.E * 0.07;
    for (let j = 0; j < P.length; j++) {
      const p = P[j], q = P[j + 1];
      // the hop between two letters: a window around the gap, never too short so it stays smooth
      let lo = Math.min(p.x1, q ? q.x0 : 0) - pad, hi = Math.max(p.x1, q ? q.x0 : 0) + pad;
      if (hi - lo < G.E * .22) { const m = (lo + hi) / 2; lo = m - G.E * .11; hi = m + G.E * .11; }
      if (q && !(p.n2 < iAt && q.n1 > iAt) && x > lo && x < hi) {
        const s = (x - lo) / (hi - lo);
        const lift = G.E * 0.16 + Math.abs(p.y - q.y) * 0.6;
        return { y: p.y + (q.y - p.y) * s - lift * 4 * s * (1 - s), air: true, k: Math.sin(Math.PI * s) };
      }
      if (x >= p.x0 - pad && x <= p.x1 + pad) return { y: p.y, air: false };
    }
    return { y: G.A.y, air: false };
  }

  /* ---------- 3. timeline (seconds) ---------- */
  const T = { walk: 3.0, meet: 3.4, stick: 3.8, tired: 4.55, blow: 5.0, sparks: 5.6, catch: 6.4, back: 6.9, lit: 9.9, sit: 10.2, end: 10.9 };
  // how light evolved, one stage each: fire, oil lamp, candle, oil lantern, lightbulb
  const STAGES = [6.4, 7.3, 8.0, 8.7, 9.4];
  const FADE = .3;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const rad = d => d * Math.PI / 180;
  const f = v => Math.round(v * 100) / 100;
  // walking: speed up gently, cruise, slow down to a stop
  const travel = u => { const a = .12; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };

  /* ---------- 4. poses ---------- */
  // a relaxed walk: soft knees, arms swinging with a little lag at the elbow, head steady
  const walkPose = ph => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return { l1: [26 * s, 5 + 40 * Math.max(0, c) ** 1.4 + 6 * Math.max(0, -c)], l2: [-26 * s, 5 + 40 * Math.max(0, -c) ** 1.4 + 6 * Math.max(0, c)],
             a1: [-20 * s, 22 - 8 * s], a2: [20 * s, 22 + 8 * s], lean: 5, nod: 3 + 2 * Math.cos(2 * ph) };
  };
  const STAND = { l1: [3, 3], l2: [-3, 3], a1: [6, 10], a2: [-5, 8] };
  // standing at rest: weight on the back leg, front knee soft, arms loose
  const REST = { l1: [8, 14], l2: [-5, 2], a1: [4, 14], a2: [-7, 10], lean: -1 };
  const HOP = { l1: [45, 80], l2: [20, 70], a1: [-20, 30], a2: [-30, 30], lean: 6 };
  const J = Fig.joints, M = Fig.mix;                    // M blends two sets of joints, so any pose can blend into any other

  /* ---------- 5. the whole scene at time t ---------- */
  function frame(t) {
    const { E, h, dot, A, B } = G;
    let back = "", fx = "";

    const wu = travel(prog(t, 0, T.walk));
    const op = clamp(t / .35);
    // after the dot catches they take a couple of small steps back to watch
    const bu = ease(prog(t, T.catch + .1, T.back + .3));
    const xA = t < T.catch ? lerp(A.from, A.to, wu) : lerp(A.to, A.back, bu);
    const xB = t < T.catch ? lerp(B.from, B.to, wu) : lerp(B.to, B.back, bu);

    // the stick and its wobble while she twirls it
    const stickIn = prog(t, T.stick - .3, T.stick);
    const rubbing = t > T.stick && t < T.catch && !(t > T.tired && t < T.blow);
    const osc = rubbing ? Math.sin(t * (t > T.blow ? 46 : 30)) : 0;
    const len = E * .3, foot = { x: dot.x, y: dot.y - dot.r * .6 };
    const top = { x: foot.x + Math.sin(rad(osc * 5)) * len, y: foot.y - Math.cos(rad(osc * 5)) * len };
    const onStick = k => ({ x: lerp(foot.x, top.x, k), y: lerp(foot.y, top.y, k) });

    const breath = k => Math.sin(t * 2.1 + k) * h * .008;            // they never stand perfectly still
    const near = (x, a, b) => ease(prog(t, a, b)) * (1 - ease(prog(t, x, x + (b - a))));   // in at a..b, out at x
    // little lean-in each time the light turns into something new
    const curious = STAGES.slice(1).reduce((m, st) => Math.max(m, Math.exp(-(((t - st - .25) / .22) ** 2))), 0);
    const sitHug = (x, y, dir, rock) => {               // sitting with her knees up, arms around them
      const p = { x: x - dir * h * .06, y, h, dir, anchor: "hip", seat: h * .05, lean: -8 + rock, nod: -14, l1: [128, 98], l2: [120, 92] };
      const j0 = J(p);
      return J({ ...p, a1: { to: { x: j0.k1.x - dir * h * .03, y: j0.k1.y + h * .05 } }, a2: { to: { x: j0.k2.x - dir * h * .05, y: j0.k2.y + h * .06 } } });
    };
    const sitBack = (x, y, dir, swing) => {             // leaning back on her hands, one foot swinging
      const p = { x: x - dir * h * .08, y, h, dir, anchor: "hip", seat: h * .05, lean: -22, nod: -18, l1: [80, 50 + swing], l2: [70, 30] };
      const j0 = J(p);
      return J({ ...p, a1: { to: { x: j0.hip.x - dir * h * .15, y: y - h * .01 }, flip: true }, a2: { to: { x: j0.hip.x - dir * h * .2, y: y - h * .01 }, flip: true } });
    };
    const idle = Math.max(0, t - T.end);                // keeps going gently after the scene ends

    /* ----- A (from the left): twirls the stick on the dot ----- */
    const restA = (x, extra = {}) => J({ x, y: A.y, h, dir: 1, ...REST, bob: breath(0), ...extra });
    const p1 = onStick(.92), p2 = onStick(.62), push = Math.abs(osc);
    const drill = J({ x: A.to, y: A.y, h, dir: 1, lean: 16 + 3 * push, nod: 16, l1: [30 + 4 * push, 52 + 6 * push], l2: [-4, 30], a1: { to: { x: p1.x - osc * E * .03, y: p1.y } }, a2: { to: { x: p2.x + osc * E * .03, y: p2.y } } });
    let ja;
    if (t < T.walk) {
      const g = ground(xA);
      ja = J({ x: xA, y: g.y, h, dir: 1, ...STAND, ...walkPose(Math.PI * (xA - A.from) / (h * .34)) });
      if (g.air) ja = M(ja, J({ x: xA, y: g.y, h, dir: 1, ...STAND, ...HOP }), g.k);   // tuck smoothly over gaps
      if (t > T.walk - .25) ja = M(ja, restA(xA), ease(prog(t, T.walk - .25, T.walk)));          // settles into her stance
    } else if (t < T.meet + .1) {
      // B waves first; A answers with a smaller wave and a little head tilt
      const w = near(T.meet - .1, T.walk + .2, T.walk + .4);
      ja = M(restA(xA), restA(xA, { nod: -6, a1: [118 + 10 * Math.sin((t - T.walk) * 16), 30] }), w);
    } else if (t < T.catch) {
      ja = M(restA(A.to), drill, ease(prog(t, T.meet + .1, T.stick)));
      // gets tired halfway: straightens up, wipes her brow, then goes again
      const tired = near(T.blow - .15, T.tired, T.tired + .15);
      if (tired > 0) {
        const j0 = restA(A.to);
        ja = M(ja, restA(A.to, { lean: -5, nod: -8, a1: { to: { x: j0.head.x + h * .05, y: j0.head.y - h * .03 } }, a2: [-12, 20] }), tired);
      }
    } else {
      // startled: hands up to her chest as she steps back...
      const j0 = restA(xA);
      const startle = J({ x: xA, y: A.y, h, dir: 1, ...walkPose(Math.PI * (A.to - xA) / (h * .22)), lean: -10, nod: -12, a1: { to: { x: j0.sh.x + h * .07, y: j0.sh.y + h * .06 } }, a2: { to: { x: j0.sh.x + h * .03, y: j0.sh.y + h * .09 } } });
      ja = M(drill, startle, ease(prog(t, T.catch, T.catch + .15)));
      // ...then they look at each other and laugh
      if (t > T.back) {
        const laugh = restA(A.back, { nod: 10, lean: 4, bob: Math.abs(Math.sin(t * 15)) * h * .03 * (1 - prog(t, T.back + .3, STAGES[1])) });
        ja = M(startle, laugh, ease(prog(t, T.back, T.back + .2)));
      }
      if (t > STAGES[1] - .1) ja = M(ja, restA(A.back, { nod: -10, lean: 7 * curious }), ease(prog(t, STAGES[1] - .1, STAGES[1] + .2)));
      if (t > STAGES[4]) {                               // the bulb: she claps
        const c = Math.abs(Math.sin((t - STAGES[4]) * 13)), j1 = restA(A.back);
        const clap = restA(A.back, { nod: -12, a1: { to: { x: j1.sh.x + h * (.15 + .05 * c), y: j1.sh.y + h * .02 } }, a2: { to: { x: j1.sh.x + h * (.15 - .03 * c), y: j1.sh.y + h * .03 } } });
        ja = M(ja, clap, near(T.sit, STAGES[4], STAGES[4] + .15));
        if (t > T.sit) ja = M(ja, sitHug(A.back, A.y, 1, Math.sin(idle * 1.3) * 2.5), ease(prog(t, T.sit, T.sit + .55)));
      }
    }

    /* ----- B (from the right): cups her hands and blows on it ----- */
    const restB = (x, extra = {}) => J({ x, y: B.y, h, dir: -1, ...REST, bob: breath(1.7), ...extra });
    const handsOnKnees = (() => { const p = { x: B.to, y: B.y, h, dir: -1, lean: 26, nod: 12, l1: [26, 44], l2: [8, 34] }, j0 = J(p); return J({ ...p, bob: breath(1.7), a1: { to: { x: j0.k1.x, y: j0.k1.y - h * .02 } }, a2: { to: { x: j0.k2.x - h * .02, y: j0.k2.y - h * .02 } } }); })();
    const blow = J({ x: B.to, y: B.y, h, dir: -1, lean: 34, nod: 22, l1: [30, 52], l2: [8, 42], a1: { to: { x: dot.x + E * .14, y: dot.y - E * .02 } }, a2: { to: { x: dot.x + E * .2, y: dot.y + E * .02 } } });
    let jb;
    if (t < T.walk) {
      const g = ground(xB);
      jb = J({ x: xB, y: g.y, h, dir: -1, ...STAND, ...walkPose(Math.PI * (B.from - xB) / (h * .34) + 1) });
      if (g.air) jb = M(jb, J({ x: xB, y: g.y, h, dir: -1, ...STAND, ...HOP }), g.k);
      if (t > T.walk - .25) jb = M(jb, restB(xB), ease(prog(t, T.walk - .25, T.walk)));
    } else if (t < T.meet + .1) {
      // a happy wave, up on her toes
      const w = near(T.meet - .05, T.walk, T.walk + .15);
      jb = M(restB(xB), restB(xB, { nod: -6, bob: Math.abs(Math.sin((t - T.walk) * 9)) * h * .04, l1: [4, 6], l2: [-4, 6], a1: [150 + 16 * Math.sin((t - T.walk) * 18), 22] }), w);
    } else if (t < T.blow) {
      jb = M(restB(B.to), handsOnKnees, ease(prog(t, T.meet + .1, T.stick + .2)));
      // when A gets tired, B reaches over to encourage her
      const pat = near(T.blow - .3, T.tired + .05, T.tired + .25);
      if (pat > 0) jb = M(jb, restB(B.to, { lean: 10, nod: 6, a1: { to: { x: ja.sh.x + h * .05, y: ja.sh.y + h * .02 } } }), pat);
    } else if (t < T.catch) {
      jb = M(handsOnKnees, blow, ease(prog(t, T.blow, T.blow + .3)));
    } else {
      const j0 = restB(xB);
      const startle = J({ x: xB, y: B.y, h, dir: -1, ...walkPose(Math.PI * (xB - B.to) / (h * .22) + 1), lean: -10, nod: -12, a1: { to: { x: j0.sh.x - h * .07, y: j0.sh.y + h * .05 } }, a2: { to: { x: j0.sh.x - h * .03, y: j0.sh.y + h * .08 } } });
      jb = M(blow, startle, ease(prog(t, T.catch, T.catch + .15)));
      if (t > T.back) {                                  // laughing, hand over her mouth
        const j1 = restB(B.back);
        const laugh = restB(B.back, { nod: 12, lean: 6, bob: Math.abs(Math.sin(t * 15 + 1)) * h * .03 * (1 - prog(t, T.back + .3, STAGES[1])), a1: { to: { x: j1.head.x - h * .07, y: j1.head.y + h * .05 } } });
        jb = M(startle, laugh, ease(prog(t, T.back, T.back + .2)));
      }
      if (t > STAGES[1] - .1) jb = M(jb, restB(B.back, { nod: -10, lean: 7 * curious }), ease(prog(t, STAGES[1] - .1, STAGES[1] + .2)));
      if (t > STAGES[3] - .1 && t < STAGES[4] + .2) {    // the lantern: chin in her hand, taking it in
        const j1 = restB(B.back);
        jb = M(jb, restB(B.back, { nod: -6, a1: { to: { x: j1.head.x - h * .05, y: j1.head.y + h * .1 } } }), near(STAGES[4], STAGES[3] - .1, STAGES[3] + .2));
      }
      if (t > STAGES[4]) {                               // the bulb: arms up, then she sits back and swings a foot
        const up = near(T.sit, STAGES[4] + .1, STAGES[4] + .3);
        jb = M(jb, restB(B.back, { nod: -16, l1: [4, 6], l2: [-4, 6], a1: [155, 10], a2: [140, 20], bob: up * h * .03 }), up);
        if (t > T.sit) jb = M(jb, sitBack(B.back, B.y, -1, 18 * Math.sin(idle * 2.2)), ease(prog(t, T.sit + .1, T.sit + .65)));
      }
    }

    /* ----- effects ----- */
    const smoke = (from, to, n, gap) => {
      for (let k = 0; k < n; k++) {
        const born = from + k * gap, age = t - born, life = 1.3;
        if (age < 0 || age > life || born > to) continue;
        const u = age / life;
        fx += `<circle class="smoke" cx="${f(dot.x + Math.sin(age * 4 + k) * E * .06 + u * E * .08)}" cy="${f(dot.y - E * .08 - u * E * .4)}" r="${f(E * (.015 + u * .04))}" opacity="${f(.35 * (1 - u))}"/>`;
      }
    };
    smoke(T.stick + .5, T.catch + .2, 26, .1);
    for (let k = 0; k < 22; k++) {                       // sparks
      const born = T.sparks + k * .036, age = t - born, life = .45;
      if (age < 0 || age > life || born > T.catch + .05) continue;
      const ang = rad(-90 + Math.sin(k * 12.9898) * 75), sp = E * (1 + (k * 7 % 5) * .25);
      const x = dot.x + Math.cos(ang) * sp * age, y = dot.y + Math.sin(ang) * sp * age + 3 * E * age * age;
      fx += `<circle class="spark" cx="${f(x)}" cy="${f(y)}" r="${f(E * .018)}" opacity="${f(1 - age / life)}"/>`;
    }
    if (t > T.blow + .3 && t < T.catch) {               // her breath
      const mouth = { x: jb.head.x - jb.hr * 1.1, y: jb.head.y + jb.hr * .3 };
      for (let k = 0; k < 3; k++) {
        const u = (t * 2.6 + k / 3) % 1;
        const x = lerp(mouth.x, dot.x + E * .05, u), y = lerp(mouth.y, dot.y - E * .02, u) + (k - 1) * E * .03;
        fx += `<path class="puff" opacity="${f(.8 * (1 - u))}" d="M${f(x)},${f(y)} l${f(-E * .07)},0"/>`;
      }
    }

    // the stick
    const drop = prog(t, T.catch, T.catch + .5);
    if (stickIn > 0 && drop < 1) {
      if (stickIn < 1) {                                  // pulled out from behind A's back
        const u = ease(stickIn), b0 = { x: lerp(xA - h * .12, foot.x, u), y: lerp(A.y - h * .3, foot.y, u) };
        back += `<path class="stick" opacity="${f(stickIn)}" d="M${f(b0.x)},${f(b0.y)} l${f(-len * .4 * (1 - u))},${f(-len)}"/>`;
      } else {
        const dx = -drop * E * .3, dy = drop * drop * E * .6;
        back += `<path class="stick" opacity="${f(1 - drop)}" d="M${f(foot.x + dx)},${f(foot.y + dy)} L${f(top.x + dx - drop * E * .2)},${f(top.y + dy + drop * E * .15)}"/>`;
      }
    }

    // the dot → fire → oil lamp → candle → lantern → lightbulb
    const W = i => {                                     // how visible stage i is right now
      const a = STAGES[i], b = STAGES[i + 1];
      return clamp((t - a) / FADE) * (b === undefined ? 1 : 1 - clamp((t - b) / FADE));
    };
    const pop = i => { const u = clamp((t - STAGES[i]) / .45); return .7 + .3 * u + Math.sin(u * Math.PI) * .1; };
    const by = dot.y + dot.r * .4, cx = dot.x;
    const P = (x, y) => `${f(x)},${f(y)}`;
    const flick = (x, y, size, k = 0) => {               // a small flickering flame standing at (x, y)
      const fh = size * (1 + .08 * Math.sin(t * 17 + k) + .05 * Math.sin(t * 29 + k)), fw = fh * .58, sw = Math.sin(t * 11 + k) * fh * .08;
      const one = (w, hh, cls) => `<path class="${cls}" d="M${P(x, y)} C${P(x + w * .55, y)} ${P(x + w * .55 + sw, y - hh * .45)} ${P(x + sw * 2, y - hh)} C${P(x - w * .55 + sw, y - hh * .45)} ${P(x - w * .55, y)} ${P(x, y)} Z"/>`;
      return one(fw, fh, "flame") + one(fw * .55, fh * .6, "flame-in");
    };
    const at = (i, inner) => { const w = W(i); return w > 0 ? `<g opacity="${f(w)}" transform="translate(${f(cx)},${f(by)}) scale(${f(pop(i))}) translate(${f(-cx)},${f(-by)})">${inner}</g>` : ""; };
    const grow = ease(clamp((t - T.catch) / .8));
    let light = "";
    if (t > T.catch - .05) {
      const r = E * (.32 + .22 * grow + .12 * W(4)) * (1 + .05 * Math.sin(t * 9));
      light += `<circle class="glow" cx="${f(cx)}" cy="${f(dot.y - E * .22)}" r="${f(r)}" opacity="${f(grow)}"/>`;
    }
    // the dot itself: heats up, then burns
    const dotOp = t < STAGES[1] ? 1 : 1 - clamp((t - STAGES[1]) / FADE);
    if (dotOp > 0) {
      const heat = clamp(prog(t, T.sparks, T.catch) * .6 + grow);
      light += `<circle class="dot" cx="${f(cx)}" cy="${f(dot.y)}" r="${f(dot.r)}" style="fill:rgb(255,${Math.round(255 - 120 * heat)},${Math.round(255 - 200 * heat)})" opacity="${f(dotOp)}"/>`;
    }
    // 1. fire, burning on the dot
    if (t > T.catch) light += at(0, flick(cx, dot.y + dot.r * .3, E * (.06 + .34 * grow)));
    // 2. oil lamp: a little clay dish with a wick at the spout (stone age to Rome)
    light += at(1, `<path class="clay" d="M${P(cx - E * .17, by - E * .07)} Q${P(cx - E * .16, by + E * .01)} ${P(cx, by)} Q${P(cx + E * .1, by)} ${P(cx + E * .2, by - E * .08)} L${P(cx + E * .21, by - E * .095)} Q${P(cx + E * .08, by - E * .085)} ${P(cx, by - E * .085)} Q${P(cx - E * .12, by - E * .09)} ${P(cx - E * .17, by - E * .07)} Z"/>` + flick(cx + E * .2, by - E * .095, E * .17, 1));
    // 3. candle in a dish
    light += at(2, `<ellipse class="dish" cx="${f(cx)}" cy="${f(by - E * .01)}" rx="${f(E * .12)}" ry="${f(E * .025)}"/><rect class="wax" x="${f(cx - E * .045)}" y="${f(by - E * .3)}" width="${f(E * .09)}" height="${f(E * .29)}" rx="${f(E * .015)}"/><path class="wick" d="M${P(cx, by - E * .3)} L${P(cx, by - E * .335)}"/>` + flick(cx, by - E * .325, E * .17, 2));
    // 4. oil lantern: glass chimney around a flame, metal base and cap, wire handle
    light += at(3, `<path class="handle" d="M${P(cx - E * .07, by - E * .36)} Q${P(cx, by - E * .5)} ${P(cx + E * .07, by - E * .36)}"/><rect class="metal" x="${f(cx - E * .1)}" y="${f(by - E * .06)}" width="${f(E * .2)}" height="${f(E * .06)}" rx="${f(E * .012)}"/>` +
      `<path class="chimney" d="M${P(cx - E * .045, by - E * .06)} C${P(cx - E * .11, by - E * .12)} ${P(cx - E * .1, by - E * .22)} ${P(cx - E * .04, by - E * .3)} L${P(cx + E * .04, by - E * .3)} C${P(cx + E * .1, by - E * .22)} ${P(cx + E * .11, by - E * .12)} ${P(cx + E * .045, by - E * .06)} Z"/>` +
      flick(cx, by - E * .08, E * .13, 3) + `<rect class="metal" x="${f(cx - E * .06)}" y="${f(by - E * .36)}" width="${f(E * .12)}" height="${f(E * .06)}" rx="${f(E * .012)}"/>`);
    // 5. the lightbulb
    const lit = W(4);
    if (lit > 0) {
      const bh = E * .52, sc = bh / 80 * pop(4);           // bulb is 80 units tall, base tip at (30, 84)
      light += `<g class="cv-bulb" opacity="${f(lit)}" transform="translate(${f(cx + E * .02)},${f(by)}) scale(${f(sc)}) translate(-30,-84)">
        <circle class="halo" cx="30" cy="30" r="34"/>
        <path class="glass" d="M30 4 C45 4 54 15 54 28 C54 38 47 44 42 50 C40 53 39 56 39 59 L21 59 C21 56 20 53 18 50 C13 44 6 38 6 28 C6 15 15 4 30 4 Z"/>
        <path class="filament" d="M24 59 L25 40 l2 -5 l2 5 l2 -5 l2 5 L36 59"/>
        <path class="gleam" d="M14 22 C15 15 20 10 26 9"/>
        <rect class="cap" x="20" y="59" width="20" height="6" rx="3"/><rect class="cap" x="21" y="65.5" width="18" height="5.5" rx="2.75"/><rect class="cap" x="22.5" y="71.5" width="15" height="5" rx="2.5"/>
        <path class="cap" d="M25 77 h10 q-.5 6 -5 7 q-4.5 -1 -5 -7 z"/>
        <path class="rays" opacity="${f(prog(t, T.lit - .3, T.lit))}" d="M30 -4 v-6 M8 6 l-4 -4 M52 6 l4 -4 M-1 28 h-6 M61 28 h6 M7 49 l-4 4 M53 49 l4 4"/>
        <rect x="-6" y="-8" width="72" height="96" fill="transparent"/>
      </g>`;
    }

    scene.innerHTML = back + light + Fig.render(ja, { hair: "pony", op, knock: true }) + Fig.render(jb, { hair: "bun", op, knock: true }) + fx;
  }

  /* ---------- 6. playback ---------- */
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  let t0 = 0, raf = 0, done = false;
  function tick(now) {
    if (!G) return;
    const t = (now - t0) / 1000;
    if (t >= T.end && !done) { done = true; svg.classList.add("done"); try { sessionStorage.setItem("cave-seen", "1"); } catch {} }
    frame(t);                                          // after the end they keep breathing, rocking and swinging a foot
    raf = requestAnimationFrame(tick);
  }
  function finish() {                                  // jump to the end (reduce motion: stays still)
    cancelAnimationFrame(raf);
    done = true;
    svg.classList.add("done");
    try { sessionStorage.setItem("cave-seen", "1"); } catch {}
    if (!G) return;
    if (calm()) frame(T.end);
    else { t0 = performance.now() - T.end * 1000; raf = requestAnimationFrame(tick); }
  }
  function play() {
    G = measure();
    if (!G) return;
    done = false; svg.classList.remove("done");
    cancelAnimationFrame(raf);
    t0 = performance.now();
    raf = requestAnimationFrame(tick);
  }
  svg.addEventListener("click", e => { if (done && !calm() && e.target.closest(".cv-bulb")) play(); });
  addEventListener("resize", () => { const g = measure(); if (!g) return; G = g; if (done) frame(T.end); });
  document.addEventListener("a11y:change", () => { if (calm() && G) finish(); });

  let seen = false; try { seen = sessionStorage.getItem("cave-seen") === "1"; } catch {}
  const params = new URLSearchParams(location.search);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    G = measure();
    if (!G) return;
    if (params.has("cave-t")) { frame(+params.get("cave-t")); window.caveFrame = frame; return; }
    if (calm() || (seen && !params.has("cave"))) finish();
    else play();
  });
})();
