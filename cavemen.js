/* =========================================================================
   cavemen.js — two little cave people walk along the top of the name,
   meet at the dot of the "i" and try to start a fire on it with a stick.
   The dot catches, the fire grows, and then it turns into a lightbulb.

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
    const h = Math.max(24, E * 0.7);                    // figure height
    const lp = left[left.length - 1], rp = right[0];
    const A = { from: left[0].x0 + E * 0.05, to: lp.x1 - E * 0.08, y: lp.y };
    const B = { from: right[right.length - 1].x1 - E * 0.05, to: rp.x0 + E * 0.08, y: rp.y };
    // where they jump back to when the fire catches
    A.back = Math.max(left[0].x0 + E * .1, A.to - E * .42);
    const tall = right.slice(1).find(p => p.y < rp.y - E * .1);   // the "h" if there is one
    B.backP = tall || right[Math.min(1, right.length - 1)];
    B.back = tall ? (tall.x0 + tall.x1) / 2 : Math.min(B.backP.x1 - E * .05, B.to + E * .42);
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
  const T = { walk: 3.0, greet: 3.7, stick: 4.1, flop: 5.5, up: 6.8, retry: 7.1, sparks: 7.7, catch: 8.6, celebrate: 9.2, morph: 10.4, lit: 11.2, rest: 11.4, end: 12.2 };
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
    return { l1: [28 * s, 6 + 40 * Math.max(0, c) ** 1.4], l2: [-28 * s, 6 + 40 * Math.max(0, -c) ** 1.4], a1: [-24 * s, 28], a2: [24 * s, 28], lean: 6, nod: 4 };
  };
  const STAND = { l1: [3, 4], l2: [-3, 4], a1: [10, 16], a2: [-6, 14] };
  const CROUCH = { l1: [40, 85], l2: [20, 75], a1: [-30, 40], a2: [-45, 40], lean: 18 };
  const TUCK = { l1: [60, 100], l2: [35, 95], a1: [150, 10], a2: [130, 20], lean: 4 };
  const STAR = s => ({ l1: [26, 0], l2: [-26, 0], a1: [158 + s * 6, 6], a2: [-158 - s * 6, -6], lean: 0, nod: -8 });
  const J = Fig.joints, M = Fig.mix;                    // M blends two sets of joints, so any pose can blend into any other

  // a jump from (x0,y0) to (x1,y1): crouch, fly, land
  function jump(t, t0, dur, x0, y0, x1, y1, height) {
    const u = prog(t, t0, t0 + dur);
    if (u < .22) return { x: x0, y: y0, pose: CROUCH };
    if (u < .8) { const v = (u - .22) / .58; return { x: lerp(x0, x1, v), y: lerp(y0, y1, v) - height * 4 * v * (1 - v), pose: TUCK }; }
    return { x: x1, y: y1, pose: u < .92 ? CROUCH : STAND };
  }

  /* ---------- 5. the whole scene at time t ---------- */
  function frame(t) {
    const { E, h, dot, A, B } = G;
    let back = "", fx = "";

    const wu = travel(prog(t, 0, T.walk));
    const xA = lerp(A.from, A.to, wu), xB = lerp(B.from, B.to, wu);
    const op = clamp(t / .35);

    // the stick and its wobble while they rub it
    const stickIn = prog(t, T.stick - .35, T.stick);
    const rubbing = (t > T.stick && t < T.flop) || (t > T.retry && t < T.catch);
    const osc = rubbing ? Math.sin(t * (t > T.retry ? 52 : 30)) : 0;
    const len = E * .32, foot = { x: dot.x, y: dot.y - dot.r * .6 };
    const top = { x: foot.x + Math.sin(rad(osc * 6)) * len, y: foot.y - Math.cos(rad(osc * 6)) * len };
    const onStick = k => ({ x: lerp(foot.x, top.x, k), y: lerp(foot.y, top.y, k) });

    /* ----- A (caveman, from the left) ----- */
    let ja; const oa = { sash: "a", hair: "tuft" };
    const baseA = { x: xA, y: A.y, h, dir: 1, ...STAND };
    const drillA = (lean, kneel, sh) => {
      const p1 = onStick(.9), p2 = onStick(.6);
      return J({ ...baseA, lean, nod: lean + 2, l1: [kneel, kneel + 8], l2: [-8, 12], a1: { to: { x: p1.x - osc * sh, y: p1.y } }, a2: { to: { x: p2.x + osc * sh, y: p2.y } } });
    };
    const cheerA = { ...baseA, x: A.back, a1: [150, 20], a2: [140, 20], nod: -14 };
    if (t < T.walk) {
      const g = ground(xA);
      ja = J({ ...baseA, y: g.y, ...(g.air ? TUCK : walkPose(Math.PI * (xA - A.from) / (h * .36))) });
    } else if (t < T.greet) {
      const w = Math.sin((t - T.walk) * 16);
      ja = M(J(baseA), J({ ...baseA, a1: [150 + w * 14, 25] }), ease(prog(t, T.walk, T.walk + .2)));
    } else if (t < T.flop) {
      const reach = ease(stickIn), hold = drillA(14, 16, E * .035);
      ja = reach < 1 ? M(J({ ...baseA, a1: [-40, 30], a2: [-50, 30] }), hold, reach) : hold;
    } else if (t < T.up) {
      // worn out: flops onto their back
      const lie = J({ ...baseA, x: xA - h * .1, anchor: "hip", seat: h * .11, lean: -90, l1: [96, 0], l2: [145, 105], a1: [-60, -40], a2: [-175, 20] });
      ja = t < T.up - .3 ? M(drillA(14, 16, 0), lie, ease(prog(t, T.flop, T.flop + .35))) : M(lie, J(baseA), ease(prog(t, T.up - .3, T.up)));
    } else if (t < T.catch) {
      ja = M(J(baseA), drillA(16, 18, E * .04), ease(prog(t, T.up, T.retry)));
    } else if (t < T.celebrate) {
      const jmp = jump(t, T.catch, .6, A.to, A.y, A.back, A.y, h * .5);
      ja = J({ ...baseA, x: jmp.x, y: jmp.y, ...jmp.pose });
      oa.bang = 1;
    } else if (t < T.rest) {
      const k = (t - T.celebrate) * 7.5, air = Math.max(0, Math.sin(k));
      ja = J({ ...baseA, x: A.back, bob: air * h * .28, ...(air > .05 ? STAR(Math.sin(k * 2)) : CROUCH) });
      if (t >= T.morph + .4) ja = J(cheerA);
    } else {
      const j0 = J({ ...baseA, x: A.back });
      const fin = J({ ...baseA, x: A.back, a1: [55, 95], nod: -6, a2: { to: { x: j0.hip.x - h * .08, y: j0.hip.y - h * .03 }, flip: true } });
      ja = M(J(cheerA), fin, ease(prog(t, T.rest, T.rest + .35)));
      if (t > T.rest + .2) oa.hand1 = "thumb";
    }

    /* ----- B (cavewoman, from the right) ----- */
    let jb; const ob = { sash: "b", hair: "bone" };
    const baseB = { x: xB, y: B.y, h, dir: -1, ...STAND };
    const hug = (x, y, dir) => {
      const p = { x, y, h, dir, anchor: "hip", seat: h * .08, lean: -12, nod: 10, l1: [132, 100], l2: [124, 92] };
      const j0 = J(p);
      return J({ ...p, a1: { to: { x: j0.k1.x - dir * h * .02, y: j0.k1.y + h * .04 } }, a2: { to: { x: j0.k2.x - dir * h * .04, y: j0.k2.y + h * .05 } } });
    };
    const watchB = J({ ...baseB, lean: 32, nod: 14, l1: [26, 46], l2: [10, 44], a1: { to: { x: B.to - h * .16, y: B.y - h * .24 } }, a2: { to: { x: B.to - h * .05, y: B.y - h * .22 } } });
    const armsOut = { ...baseB, x: B.back, y: B.backP.y, a1: [100, 0], a2: [-100, 0], nod: -6 };
    if (t < T.walk) {
      const g = ground(xB);
      jb = J({ ...baseB, y: g.y, ...(g.air ? TUCK : walkPose(Math.PI * (B.from - xB) / (h * .36) + 1)) });
    } else if (t < T.greet) {
      const w = Math.sin((t - T.walk) * 16 + 1.5);
      jb = M(J(baseB), J({ ...baseB, a1: [150 + w * 14, 25] }), ease(prog(t, T.walk + .1, T.walk + .3)));
    } else if (t < T.flop) {
      jb = M(J(baseB), watchB, ease(prog(t, T.greet, T.greet + .3)));
    } else if (t < T.up) {
      // disappointed: sits down, hugging knees
      const sit = hug(xB + h * .05, B.y, -1);
      jb = t < T.up - .3 ? M(watchB, sit, ease(prog(t, T.flop + .1, T.flop + .45))) : M(sit, J(baseB), ease(prog(t, T.up - .3, T.up)));
    } else if (t < T.catch) {
      const blow = J({ ...baseB, lean: 40, nod: 26, l1: [32, 54], l2: [12, 52], a1: { to: { x: xB - h * .18, y: B.y - h * .28 } }, a2: { to: { x: xB - h * .06, y: B.y - h * .22 } } });
      jb = M(J(baseB), blow, ease(prog(t, T.up, T.retry)));
    } else if (t < T.celebrate) {
      const jmp = jump(t, T.catch + .05, .6, B.to, B.y, B.back, B.backP.y, h * .55);
      jb = J({ ...baseB, x: jmp.x, y: jmp.y, ...jmp.pose });
      ob.bang = 1;
    } else if (t < T.rest) {
      const k = (t - T.celebrate) * 7.5 + 1.2, air = Math.max(0, Math.sin(k));
      jb = J({ ...baseB, x: B.back, y: B.backP.y, bob: air * h * .28, ...(air > .05 ? STAR(Math.sin(k * 2)) : CROUCH) });
      if (t >= T.morph + .4) { jb = J(armsOut); ob.rays = ease(prog(t, T.morph + .4, T.lit)); }
    } else {
      jb = M(J(armsOut), hug(B.back, B.backP.y, -1), ease(prog(t, T.rest + .3, T.rest + .7)));
      ob.rays = 1 - ease(prog(t, T.rest + .2, T.rest + .5));
    }

    /* ----- effects ----- */
    const smoke = (from, to, n, gap) => {
      for (let k = 0; k < n; k++) {
        const born = from + k * gap, age = t - born, life = 1.3;
        if (age < 0 || age > life || born > to) continue;
        const u = age / life;
        fx += `<circle class="smoke" cx="${f(dot.x + Math.sin(age * 4 + k) * E * .06 + u * E * .08)}" cy="${f(dot.y - E * .08 - u * E * .6)}" r="${f(E * (.025 + u * .07))}" opacity="${f(.5 * (1 - u))}"/>`;
      }
    };
    smoke(T.stick + .4, T.flop + .1, 12, .1);
    smoke(T.retry + .1, T.catch + .2, 20, .08);
    for (let k = 0; k < 24; k++) {                       // sparks
      const born = T.sparks + k * .036, age = t - born, life = .45;
      if (age < 0 || age > life || born > T.catch + .1) continue;
      const ang = rad(-90 + Math.sin(k * 12.9898) * 75), sp = E * (1 + (k * 7 % 5) * .25);
      const x = dot.x + Math.cos(ang) * sp * age, y = dot.y + Math.sin(ang) * sp * age + 3 * E * age * age;
      fx += `<circle class="spark" cx="${f(x)}" cy="${f(y)}" r="${f(E * .018)}" opacity="${f(1 - age / life)}"/>`;
    }
    if (t > T.retry && t < T.catch) {                    // her breath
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
    const grow = ease(prog(t, T.catch, T.celebrate + .4)), morph = ease(prog(t, T.morph, T.lit));
    const bh = E * .62, s = bh / 80, by = dot.y + dot.r * .4;   // bulb is 80 units tall, base tip at (30, 84)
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
      const fh = E * .55 * grow * (1 - morph * .6) * (1 + .08 * Math.sin(t * 17) + .05 * Math.sin(t * 29)) + E * .06;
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

    oa.op = ob.op = op;
    scene.innerHTML = back + light + Fig.render(ja, oa) + Fig.render(jb, ob) + fx;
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
