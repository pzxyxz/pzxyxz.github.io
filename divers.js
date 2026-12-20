/* =========================================================================
   divers.js — the two little women walk along the top of the name, climb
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
  const hAt = text.toLowerCase().lastIndexOf("h");
  if (hAt < 1) return;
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
  svg.innerHTML = `<defs>${Fig.KO}<clipPath id="above-water"><rect x="-4000" y="-4000" width="8000" height="4000"/></clipPath></defs><g class="scene"></g>`;
  sig.append(svg);
  const scene = svg.querySelector(".scene");
  const waterRect = svg.querySelector("#above-water rect");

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
    const hp = plats.find(p => p.n1 <= hAt && p.n2 >= hAt);
    if (!hp || hp === plats[0]) return null;
    const h = Math.max(20, E * 0.5);                      // figure height
    const water = base + E * 0.36;                        // the pond's surface, in the gap under the name
    const edge = hp.x1 - E * 0.06;                        // where she stands to dive, right at the h's shoulder
    const A = { from: plats[0].x0 - E * 0.25, to: edge, splash: edge + E * 0.62, head: edge + E * 0.72 };
    const B = { from: plats[0].x0 - E * 0.55, wait: edge - E * 0.62, to: edge - E * 0.02, splash: edge + E * 0.82, head: edge + E * 1.08 };   // B waits a step back until A is in
    waterRect.setAttribute("height", 4000 + water);
    return { E, base, plats, hp, h, water, A, B };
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
    A: { walk: [0, 2.6], ready: 2.75, spring: 3.25, enter: 3.95, up: 5.5 },
    B: { walk: [0.45, 2.9], walk2: [4.3, 4.9], ready: 5.0, spring: 5.5, enter: 6.2, up: 7.4 },
    end: 8.4
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const f = v => Math.round(v * 100) / 100;
  const travel = u => { const a = .14; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };
  const J = Fig.joints, M = Fig.mix;

  /* ---------- 4. poses ---------- */
  const walkPose = ph => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return { l1: [26 * s, 5 + 40 * Math.max(0, c) ** 1.4 + 6 * Math.max(0, -c)], l2: [-26 * s, 5 + 40 * Math.max(0, -c) ** 1.4 + 6 * Math.max(0, c)],
             a1: [-20 * s, 22 - 8 * s], a2: [20 * s, 22 + 8 * s], lean: 5, nod: 3 + 2 * Math.cos(2 * ph) };
  };
  const STAND = { l1: [3, 3], l2: [-3, 3], a1: [6, 10], a2: [-5, 8] };
  const HOP = { l1: [45, 80], l2: [20, 70], a1: [-20, 30], a2: [-30, 30], lean: 6 };
  const CROUCH = { l1: [38, 70], l2: [30, 64], a1: [-55, 20], a2: [-62, 22], lean: 28, nod: 10 };   // knees bent, arms swung back
  const REACH = { l1: [4, 2], l2: [-2, 2], a1: [172, 4], a2: [166, 6], lean: 8, nod: -6 };          // up on her toes, arms over her head
  const STREAM = { l1: [2, 0], l2: [-3, 0], a1: [178, 0], a2: [176, 0], lean: 0, nod: -12 };        // straight as an arrow

  // one diver: the scene for her at time t
  function diver(t, S, P, hair) {
    const { E, h, water, hp } = G;
    // walking in along the letters to the top of the h
    if (t < S.ready) {
      // B walks to a spot a step back, waits (watching A go), then steps up to the edge herself
      const two = S.walk2 && P.wait != null;
      let x, moving, from = P.from;
      if (two && t >= S.walk[1]) {
        const u = travel(prog(t, S.walk2[0], S.walk2[1]));
        x = lerp(P.wait, P.to, u); moving = t > S.walk2[0] && t < S.walk2[1]; from = P.wait;
      } else {
        const u = travel(prog(t, S.walk[0], S.walk[1]));
        x = lerp(P.from, two ? P.wait : P.to, u); moving = t > S.walk[0] && t < S.walk[1];
      }
      const g = ground(x);
      const ph = (x - from) / (E * .2);
      const cheer = two && t > T.A.enter - .1 && t < S.walk2[0] ? Math.sin(clamp((t - T.A.enter + .1) / 1.2) * Math.PI) : 0;   // she claps for A's dive
      let p = { x, y: g.y, h, dir: 1, ...(moving ? walkPose(ph) : STAND) };
      if (cheer > 0) p = { ...p, a1: [lerp(6, 150, cheer) + 8 * Math.sin(t * 14), 10], a2: [lerp(-5, 140, cheer) - 8 * Math.sin(t * 14), 10] };
      if (g.air) p = { ...p, ...Object.fromEntries(Object.entries(HOP).map(([k, v]) => [k, Array.isArray(v) ? v.map((a, i) => lerp(p[k] ? p[k][i] : 0, a, g.k)) : lerp(p[k] || 0, v, g.k)])) };
      const op = clamp((x - (G.plats[0].x0 - E * .3)) / (E * .25));
      return Fig.render(J(p), { hair, op, knock: true });
    }
    // on the edge: crouch, swing the arms, rise onto her toes
    if (t < S.spring) {
      const u = prog(t, S.ready, S.spring);
      const j0 = J({ x: P.to, y: hp.y, h, dir: 1, ...STAND });
      const j1 = J({ x: P.to, y: hp.y, h, dir: 1, ...CROUCH });
      const j2 = J({ x: P.to, y: hp.y, h, dir: 1, ...REACH });
      const j = u < .55 ? M(j0, j1, ease(u / .55)) : M(j1, j2, ease((u - .55) / .45));
      return Fig.render(j, { hair, knock: true });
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
      const turn = ang + 90;                                              // head along the velocity
      const j = M(J({ x, y, h, dir: 1, anchor: "hip", seat: 0, ...REACH }), J({ x, y, h, dir: 1, anchor: "hip", seat: 0, ...STREAM }), ease(clamp(tt / (B.T * .5))));
      return `<g clip-path="url(#above-water)"><g transform="rotate(${f(turn)} ${f(x)} ${f(y)})">${Fig.render(j, { hair, knock: true })}</g></g>`;
    }
    // treading water: head and shoulders above the surface, bobbing; waving when asked
    const s = ease(prog(t, S.up, S.up + .7));
    const k = hair === "pony" ? 0 : 1.7;
    const bob = Math.sin(t * 2.1 + k) * h * .025;
    const x = P.head + Math.sin(t * .45 + k) * E * .04;
    const y = water + lerp(h * 1.12, h * .5, s) + bob;
    const w = waveNow(k);
    const p = { x, y, h, dir: k ? -1 : 1, ...STAND, l1: [10, 30], l2: [-10, 20], a2: [40 + 10 * Math.sin(t * 2.4 + k), 60],
      a1: w > 0 ? [lerp(40, 160 + 18 * Math.sin(t * 10), w), lerp(60, 25, w)] : [40 + 10 * Math.sin(t * 2.4 + k + 1), 60], nod: -4 };
    return `<g clip-path="url(#above-water)">${Fig.render(J(p), { hair, knock: true })}</g>`;
  }

  // solve the jump: peak height H above the hip at take-off, flight time T to the water
  function ballistic(P, S) {
    const { E, h, water, hp } = G;
    const x0 = P.to, y0 = hp.y - h * .45, xs = P.splash, ys = water + h * .2;
    const T = S.enter - S.spring, Hp = E * .16, D = ys - y0;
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
    if (tt > tp * .6) out += `<text x="${f(ax + E * .32)}" y="${f(ay + E * .12)}" font-size="${f(E * .1)}">y = x tanθ − gx²/(2v₀²cos²θ)</text>`;
    if (tt > tp) out += `<path class="tick" d="M${f(ax)},${f(ay - E * .03)}v${f(E * .06)}"/><text x="${f(ax - E * .1)}" y="${f(ay - E * .07)}" font-size="${f(E * .085)}">v_y = 0</text>`;
    return out + "</g>";
  }
  // a splash where she goes in, then rings spreading out on the water
  function splash(t, x, t0) {
    const { E, water } = G;
    let s = "";
    const a = t - t0;
    if (a > 0 && a < .9) {
      for (let k = 0; k < 9; k++) {
        const ang = (-160 + 140 * k / 8) * Math.PI / 180, v = E * (1.1 + .35 * Math.sin(k * 7.3));
        const dx = Math.cos(ang) * v * a, dy = Math.sin(ang) * v * a + 3.2 * E * a * a;
        if (dy < 0 || a < .15) s += `<circle class="drop" cx="${f(x + dx)}" cy="${f(water + dy)}" r="${f(E * (.012 + .006 * (k % 3)))}" opacity="${f(1 - a / .9)}"/>`;
      }
      const c = Math.sin(clamp(a / .5) * Math.PI), cw = E * .14, ch = E * .16 * c;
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
    let s = splash(t, G.A.splash, T.A.enter) + splash(t, G.B.splash, T.B.enter);
    // once they're up, a slow ring now and then around each of them
    for (const [P, S, ph] of [[G.A, T.A, 0], [G.B, T.B, 1.6]]) {
      if (t > S.up) { const per = 3.4, c = Math.floor((t - S.up - ph) / per); for (let n = c - 1; n <= c; n++) s += ring(t, P.head, S.up + ph + n * per, 3.2, .32); }
    }
    s += trace(t, G.A, T.A) + trace(t, G.B, T.B);
    s += diver(t, T.B, G.B, "bun") + diver(t, T.A, G.A, "pony");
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
