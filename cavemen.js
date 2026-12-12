/* =========================================================================
   cavemen.js — two cavewomen walk along the top of the name and meet at
   the dot of the "i". One twirls a stick on it, the other blows, the dot
   catches fire, and the fire turns into a lightbulb.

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
    <defs>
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
      if (q && !(p.n2 < iAt && q.n1 > iAt) && x > p.x1 - pad && x < q.x0 + pad) {
        const s = (x - (p.x1 - pad)) / ((q.x0 + pad) - (p.x1 - pad));
        const lift = G.E * 0.16 + Math.abs(p.y - q.y) * 0.6;
        return { y: p.y + (q.y - p.y) * s - lift * 4 * s * (1 - s), air: true };
      }
      if (x >= p.x0 - pad && x <= p.x1 + pad) return { y: p.y, air: false };
    }
    return { y: G.A.y, air: false };
  }

  /* ---------- 3. timeline (seconds) ---------- */
  const T = { walk: 3.0, meet: 3.4, stick: 3.8, blow: 5.0, sparks: 5.6, catch: 6.4, back: 6.9, morph: 7.7, lit: 8.4, end: 9.0 };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const rad = d => d * Math.PI / 180;
  const f = v => Math.round(v * 100) / 100;
  // walking: speed up gently, cruise, slow down to a stop
  const travel = u => { const a = .12; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };

  /* ---------- 4. poses ---------- */
  const walkPose = ph => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return { l1: [24 * s, 6 + 34 * Math.max(0, c) ** 1.4], l2: [-24 * s, 6 + 34 * Math.max(0, -c) ** 1.4], a1: [-18 * s, 18], a2: [18 * s, 18], lean: 4 };
  };
  const STAND = { l1: [3, 3], l2: [-3, 3], a1: [6, 10], a2: [-5, 8] };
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
    const rubbing = t > T.stick && t < T.catch;
    const osc = rubbing ? Math.sin(t * (t > T.blow ? 46 : 30)) : 0;
    const len = E * .3, foot = { x: dot.x, y: dot.y - dot.r * .6 };
    const top = { x: foot.x + Math.sin(rad(osc * 5)) * len, y: foot.y - Math.cos(rad(osc * 5)) * len };
    const onStick = k => ({ x: lerp(foot.x, top.x, k), y: lerp(foot.y, top.y, k) });

    /* ----- A (from the left): twirls the stick on the dot ----- */
    const baseA = { x: xA, y: A.y, h, dir: 1, ...STAND };
    const p1 = onStick(.92), p2 = onStick(.62);
    const drill = J({ ...baseA, x: A.to, lean: 16, nod: 16, l1: [30, 52], l2: [-4, 30], a1: { to: { x: p1.x - osc * E * .03, y: p1.y } }, a2: { to: { x: p2.x + osc * E * .03, y: p2.y } } });
    const watchA = J({ ...baseA, nod: -12, a1: [8, 14] });
    let ja;
    if (t < T.walk) {
      const g = ground(xA);
      ja = J({ ...baseA, y: g.y, ...(g.air ? HOP : walkPose(Math.PI * (xA - A.from) / (h * .34))) });
    } else if (t < T.catch) {
      ja = M(J(baseA), drill, ease(prog(t, T.meet, T.stick)));
    } else {
      const step = walkPose(Math.PI * (A.to - xA) / (h * .2));
      ja = M(drill, J({ ...baseA, ...step, lean: -4, nod: -10 }), ease(prog(t, T.catch, T.catch + .25)));
      if (bu >= 1) ja = M(J({ ...baseA, ...step, nod: -10 }), watchA, ease(prog(t, T.back + .3, T.back + .55)));
    }

    /* ----- B (from the right): cups her hands and blows on it ----- */
    const baseB = { x: xB, y: B.y, h, dir: -1, ...STAND };
    const lean = J({ ...baseB, x: B.to, lean: 22, nod: 14, l1: [24, 40], l2: [6, 30], a1: [70, 60], a2: [60, 60] });
    const blow = J({ ...baseB, x: B.to, lean: 34, nod: 22, l1: [30, 52], l2: [8, 42], a1: { to: { x: dot.x + E * .14, y: dot.y - E * .02 } }, a2: { to: { x: dot.x + E * .2, y: dot.y + E * .02 } } });
    const watchB = J({ ...baseB, nod: -12, a1: [30, 70], a2: [-5, 8] });
    let jb;
    if (t < T.walk) {
      const g = ground(xB);
      jb = J({ ...baseB, y: g.y, ...(g.air ? HOP : walkPose(Math.PI * (B.from - xB) / (h * .34) + 1)) });
    } else if (t < T.blow) {
      jb = M(J(baseB), lean, ease(prog(t, T.meet, T.stick + .2)));
    } else if (t < T.catch) {
      jb = M(lean, blow, ease(prog(t, T.blow, T.blow + .3)));
    } else {
      const step = walkPose(Math.PI * (xB - B.to) / (h * .2) + 1);
      jb = M(blow, J({ ...baseB, ...step, lean: -4, nod: -10 }), ease(prog(t, T.catch, T.catch + .25)));
      if (bu >= 1) jb = M(J({ ...baseB, ...step, nod: -10 }), watchB, ease(prog(t, T.back + .3, T.back + .55)));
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

    // the dot → ember → fire → lightbulb
    const grow = ease(prog(t, T.catch, T.morph)), morph = ease(prog(t, T.morph, T.lit));
    const bh = E * .52, s = bh / 80, by = dot.y + dot.r * .4;   // bulb is 80 units tall, base tip at (30, 84)
    let light = "";
    if (t > T.catch - .05) {
      const r = E * (.3 + .3 * grow + .15 * morph) * (1 + .05 * Math.sin(t * 9));
      light += `<circle class="glow" cx="${f(dot.x)}" cy="${f(dot.y - E * .25)}" r="${f(r)}" opacity="${f(Math.max(grow, morph))}"/>`;
    }
    if (morph < 1) {
      const heat = clamp(prog(t, T.sparks, T.catch) * .6 + grow);
      light += `<circle class="dot" cx="${f(dot.x)}" cy="${f(dot.y)}" r="${f(dot.r)}" style="fill:rgb(255,${Math.round(255 - 120 * heat)},${Math.round(255 - 200 * heat)})" opacity="${f(1 - morph)}"/>`;
    }
    if (t > T.catch && morph < 1) {
      const fh = E * .42 * grow * (1 - morph * .6) * (1 + .08 * Math.sin(t * 17) + .05 * Math.sin(t * 29)) + E * .06;
      const fw = fh * .6 * (1 + .06 * Math.sin(t * 23));
      const sway = Math.sin(t * 11) * fh * .08, fy = dot.y + dot.r * .3;
      const flame = (w, hh, cls) => `<path class="${cls}" d="M${f(dot.x)},${f(fy)} C${f(dot.x + w * .55)},${f(fy)} ${f(dot.x + w * .55 + sway)},${f(fy - hh * .45)} ${f(dot.x + sway * 2)},${f(fy - hh)} C${f(dot.x - w * .55 + sway)},${f(fy - hh * .45)} ${f(dot.x - w * .55)},${f(fy)} ${f(dot.x)},${f(fy)} Z"/>`;
      light += `<g opacity="${f(1 - morph)}">${flame(fw, fh, "flame")}${flame(fw * .55, fh * .6, "flame-in")}</g>`;
    }
    if (morph > 0) {
      const pop = morph < 1 ? .6 + .4 * morph + Math.sin(morph * Math.PI) * .12 : 1;
      light += `<g class="cv-bulb" opacity="${f(morph)}" transform="translate(${f(dot.x + E * .02)},${f(by)}) scale(${f(s * pop)}) translate(-30,-84)">
        <circle class="halo" cx="30" cy="30" r="34"/>
        <path class="glass" d="M30 4 C45 4 54 15 54 28 C54 38 47 44 42 50 C40 53 39 56 39 59 L21 59 C21 56 20 53 18 50 C13 44 6 38 6 28 C6 15 15 4 30 4 Z"/>
        <path class="filament" d="M24 59 L25 40 l2 -5 l2 5 l2 -5 l2 5 L36 59"/>
        <path class="gleam" d="M14 22 C15 15 20 10 26 9"/>
        <rect class="cap" x="20" y="59" width="20" height="6" rx="3"/><rect class="cap" x="21" y="65.5" width="18" height="5.5" rx="2.75"/><rect class="cap" x="22.5" y="71.5" width="15" height="5" rx="2.5"/>
        <path class="cap" d="M25 77 h10 q-.5 6 -5 7 q-4.5 -1 -5 -7 z"/>
        <path class="rays" opacity="${f(prog(t, T.lit - .2, T.lit + .2))}" d="M30 -4 v-6 M8 6 l-4 -4 M52 6 l4 -4 M-1 28 h-6 M61 28 h6 M7 49 l-4 4 M53 49 l4 4"/>
        <rect x="-6" y="-8" width="72" height="96" fill="transparent"/>
      </g>`;
    }

    scene.innerHTML = back + light + Fig.render(ja, { hair: "pony", op }) + Fig.render(jb, { hair: "bun", op }) + fx;
  }

  /* ---------- 6. playback ---------- */
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  let t0 = 0, raf = 0, done = false;
  function tick(now) {
    if (!G) return;
    const t = (now - t0) / 1000;
    if (t >= T.end) return finish();
    frame(t);
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    cancelAnimationFrame(raf);
    done = true;
    if (G) frame(T.end);
    svg.classList.add("done");
    try { sessionStorage.setItem("cave-seen", "1"); } catch {}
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
  document.addEventListener("a11y:change", () => { if (calm() && !done && G) finish(); });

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
