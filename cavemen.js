/* =========================================================================
   cavemen.js — two little cave people walk along the top of the name,
   meet at the dot of the "i", try to start a fire with a stick, a spark
   jumps over to the "." and catches, and the fire turns into a lightbulb.

   Plays once per visit (per tab). Click the lightbulb to watch it again.
   "Reduce motion" (system setting or the Aa panel) skips straight to the end.

   Everything is drawn from frame(t), so the scene at any moment only
   depends on the time t (seconds) and where the letters are on screen.
   ========================================================================= */
(() => {
  const sig = document.querySelector("h1 .sig");
  if (!sig) return;
  const text = sig.textContent;
  const iAt = text.toLowerCase().indexOf("i");
  if (iAt < 1 || iAt > text.length - 2) return;
  const dotAt = text.lastIndexOf(".") > iAt ? text.lastIndexOf(".") : -1;
  document.body.classList.add("has-cave");

  /* ---------- 1. wrap each letter so we can find it ---------- */
  sig.setAttribute("aria-hidden", "true");
  const sr = document.createElement("span");           // screen readers still hear the plain name
  sr.className = "vh"; sr.textContent = text;
  sig.after(sr);
  sig.textContent = "";
  const spans = [...text].map((c, n) => {
    const s = document.createElement("span");
    s.className = "ch" + (n === dotAt ? " p-dot" : "");
    s.textContent = c;
    sig.append(s);
    return s;
  });
  const baseMark = document.createElement("span");      // zero-size box that sits on the baseline
  baseMark.className = "base-mark";
  sig.append(baseMark);

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "cave");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `
    <defs>
      <radialGradient id="cave-glass" cx="50%" cy="38%" r="62%">
        <stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#ffe9a8"/><stop offset="1" stop-color="#ffd27f"/>
      </radialGradient>
      <radialGradient id="cave-glow"><stop offset="0" stop-color="#ffd27f" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27f" stop-opacity="0"/></radialGradient>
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
    const base = baseMark.offsetTop;
    const ch = spans.map((s, n) => {
      const c = s.textContent;
      const asc = c.trim() ? ctx.measureText(c).actualBoundingBoxAscent : 0;
      return { n, c, x: s.offsetLeft, w: s.offsetWidth, asc };
    });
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
    const ci = ch[iAt];
    const dotRise = ci.asc - E * 0.055;
    const dot = { x: ci.x + ci.w * 0.5 + SLANT * dotRise, y: base - dotRise };
    const pd = dotAt >= 0 ? ch[dotAt] : null;
    const fire = pd ? { x: pd.x + pd.w * 0.5 + SLANT * E * 0.05, y: base - E * 0.1 } : { x: dot.x, y: dot.y - E * 0.05 };
    const h = Math.max(22, E * 0.6);                    // figure height
    svg.style.setProperty("--cave-sw", Math.max(1.5, E * 0.04) + "px");
    const A = { from: left[0].x0 + E * 0.06, to: left[left.length - 1].x1 - E * 0.07 };
    const B = { from: right[right.length - 1].x1 - E * 0.06, to: right[0].x0 + E * 0.07 };
    return { E, base, plats, dot, fire, h, A, B, sw: Math.max(1.5, E * 0.04) };
  }

  // feet height at x: on a letter, or mid-hop between two letters
  function ground(x) {
    const P = G.plats, pad = G.E * 0.07;
    for (let j = 0; j < P.length; j++) {
      const p = P[j], q = P[j + 1];
      if (q && x > p.x1 - pad && x < q.x0 + pad) {
        const s = (x - (p.x1 - pad)) / ((q.x0 + pad) - (p.x1 - pad));
        const lift = G.E * 0.14 + Math.abs(p.y - q.y) * 0.5;
        return { y: p.y + (q.y - p.y) * s - lift * 4 * s * (1 - s), air: true };
      }
      if (x >= p.x0 - pad && x <= p.x1 + pad) return { y: p.y, air: false };
    }
    let best = P[0];
    for (const p of P) if (Math.abs((p.x0 + p.x1) / 2 - x) < Math.abs((best.x0 + best.x1) / 2 - x)) best = p;
    return { y: best.y, air: false };
  }

  /* ---------- 3. timeline (seconds) ---------- */
  const T = { walk: 3.2, greet: 4.0, stick: 4.3, fizzle: 5.8, retry: 6.6, sparks: 7.3, leap: 8.3, catch: 9.1, morph: 10.6, lit: 11.3, end: 12.2 };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const rad = d => d * Math.PI / 180;
  const f = v => Math.round(v * 100) / 100;

  /* ---------- 4. a stick figure ---------- */
  // pose angles are degrees; 0 = straight down, positive = toward the way they face
  function figure(o) {
    const h = G.h, d = o.dir, L = { th: .2 * h, sh: .2 * h, to: .3 * h, ua: .16 * h, fa: .15 * h, hr: .12 * h };
    const legPt = (a, k) => {
      const kx = Math.sin(rad(a)) * L.th, ky = Math.cos(rad(a)) * L.th;
      return { kx, ky, fx: kx + Math.sin(rad(a - k)) * L.sh, fy: ky + Math.cos(rad(a - k)) * L.sh };
    };
    const l1 = legPt(o.l1[0], o.l1[1]), l2 = legPt(o.l2[0], o.l2[1]);
    const hipH = Math.max(l1.fy, l2.fy);                 // keep the lower foot on the ground
    const hip = { x: o.x - (l1.fy >= l2.fy ? l1.fx : l2.fx) * d * (o.plant ? 1 : 0), y: o.y - hipH - (o.bob || 0) };
    const lean = rad(o.lean || 0);
    const sh = { x: hip.x + Math.sin(lean) * L.to * d, y: hip.y - Math.cos(lean) * L.to };
    const hd = { x: sh.x + Math.sin(lean + rad(o.nod || 0)) * (L.hr + .04 * h) * d, y: sh.y - Math.cos(lean + rad(o.nod || 0)) * (L.hr + .04 * h) };
    const P = (p, dx, dy) => `${f(p.x + dx * d)},${f(p.y + dy)}`;
    const arm = a => {
      if (a.to) {                                        // reach for a point (2-bone IK)
        const dx = a.to.x - sh.x, dy = a.to.y - sh.y, D = Math.min(Math.hypot(dx, dy), L.ua + L.fa - .01);
        const base = Math.atan2(dy, dx), cos = (L.ua ** 2 + D ** 2 - L.fa ** 2) / (2 * L.ua * D);
        const ang = base + Math.acos(clamp(cos, -1, 1)) * d * (a.flip ? -1 : 1);
        const e = { x: sh.x + Math.cos(ang) * L.ua, y: sh.y + Math.sin(ang) * L.ua };
        const hand = { x: sh.x + Math.cos(base) * D, y: sh.y + Math.sin(base) * D };
        return `M${f(sh.x)},${f(sh.y)} L${f(e.x)},${f(e.y)} L${f(hand.x)},${f(hand.y)}`;
      }
      const ex = Math.sin(rad(a[0])) * L.ua, ey = Math.cos(rad(a[0])) * L.ua;
      return `M${f(sh.x)},${f(sh.y)} l${f(ex * d)},${f(ey)} l${f(Math.sin(rad(a[0] + a[1])) * L.fa * d)},${f(Math.cos(rad(a[0] + a[1])) * L.fa)}`;
    };
    const leg = l => `M${f(hip.x)},${f(hip.y)} l${f(l.kx * d)},${f(l.ky)} L${f(hip.x + l.fx * d)},${f(hip.y + l.fy)}`;
    // fur tunic: from the front shoulder, slanting down past the hip, zig-zag hem
    const ux = Math.sin(lean) * d, uy = -Math.cos(lean);            // up along the body
    const nx = Math.cos(lean) * d, ny = Math.sin(lean);             // forward
    const at = (k, m) => `${f(hip.x + ux * k * h + nx * m * h)},${f(hip.y + uy * k * h + ny * m * h)}`;
    const tunic = `M${at(.29, .02)} L${at(.27, -.06)} L${at(-.13, -.1)} L${at(-.09, -.05)} L${at(-.14, 0)} L${at(-.09, .05)} L${at(-.13, .1)} Z`;
    const r = L.hr, hx = hd.x, hy = hd.y;
    const hair = o.who === "a"
      ? `<path class="hair" d="M${P(hd, -r * .9, -r * .3)} q${f(-.1 * r * d)},${f(-r * 1.1)} ${f(r * .7 * d)},${f(-r * 1.0)} q${f(.3 * r * d)},${f(-r * .5)} ${f(.9 * r * d)},${f(-.1 * r)} q${f(.6 * r * d)},${f(.1 * r)} ${f(.5 * r * d)},${f(.7 * r)}"/>`
      : `<path class="hair" d="M${P(hd, -r * .95, -r * .2)} q${f(-r * .9 * d)},${f(r * .4)} ${f(-r * .7 * d)},${f(r * 1.6)}"/>` +
        `<path class="bone" d="M${P(hd, -r * .7, -r * 1.25)} L${P(hd, r * .6, -r * .75)}"/>` +
        `<circle class="bone-end" cx="${f(hx - r * .7 * d)}" cy="${f(hy - r * 1.25)}" r="${f(r * .22)}"/><circle class="bone-end" cx="${f(hx + r * .6 * d)}" cy="${f(hy - r * .75)}" r="${f(r * .22)}"/>`;
    return `<g class="fig fig-${o.who}" opacity="${f(o.op ?? 1)}">
      <path class="tunic" d="${tunic}"/>
      <path d="${leg(l1)}"/><path d="${leg(l2)}"/>
      <path d="M${f(hip.x)},${f(hip.y)} L${f(sh.x)},${f(sh.y)}"/>
      <path d="${arm(o.a1)}"/><path d="${arm(o.a2)}"/>
      <circle class="head" cx="${f(hx)}" cy="${f(hy)}" r="${f(r)}"/>${hair}
    </g>`;
  }
  const STAND = { l1: [4, 0], l2: [-4, 0], a1: [10, 12], a2: [-6, 10] };
  const walkPose = ph => ({
    l1: [26 * Math.sin(ph), 30 * clamp(-Math.cos(ph), 0)], l2: [-26 * Math.sin(ph), 30 * clamp(Math.cos(ph), 0)],
    a1: [-24 * Math.sin(ph), 20], a2: [24 * Math.sin(ph), 20], bob: Math.abs(Math.cos(ph)) * G.h * .03
  });
  const HOP = { l1: [35, 70], l2: [10, 60], a1: [-40, 40], a2: [-60, 50] };

  /* ---------- 5. the whole scene at time t ---------- */
  function frame(t) {
    const { E, h, dot, fire } = G;
    let out = "";

    // where each of them is
    const walkU = prog(t, 0, T.walk);
    const xA = lerp(G.A.from, G.A.to, walkU), xB = lerp(G.B.from, G.B.to, walkU);
    const gA = ground(xA), gB = ground(xB);
    const walking = t < T.walk;
    const op = clamp(t / 0.35);

    // the stick, and where its top is
    const stickIn = prog(t, T.stick - .3, T.stick), stickOut = prog(t, T.catch, T.catch + .5);
    const rubbing = (t > T.stick && t < T.fizzle) || (t > T.retry && t < T.leap + .2);
    const fast = t > T.retry ? 2.1 : 1;
    const osc = rubbing ? Math.sin(t * 26 * fast) : 0;
    const tilt = osc * 7;
    const stickLen = E * 0.3;
    const stTop = { x: dot.x + Math.sin(rad(tilt)) * stickLen, y: dot.y - E * .04 - Math.cos(rad(tilt)) * stickLen };
    const onStick = k => ({ x: lerp(dot.x, stTop.x, k), y: lerp(dot.y - E * .04, stTop.y, k) });

    // A: walks in from the left, works the stick
    let a = { who: "a", x: xA, y: gA.y, dir: 1, op, ...STAND };
    if (walking) Object.assign(a, gA.air ? HOP : walkPose((xA - G.A.from) / (h * .32)));
    else if (t < T.greet) { const w = Math.sin((t - T.walk) * 18); Object.assign(a, { a1: [155 + w * 15, 20], a2: [-6, 10] }); }
    else if (t < T.catch) {
      const slump = t > T.fizzle && t < T.retry;
      const reach = ease(stickIn);
      a.lean = slump ? 18 : 12;
      a.nod = slump ? 25 : 10;
      if (slump) { a.a1 = [8, 4]; a.a2 = [-4, 4]; }
      else if (reach < 1) { a.a1 = [lerp(10, 70, reach), 30]; a.a2 = [lerp(-6, 60, reach), 30]; }
      else { const p1 = onStick(.85), p2 = onStick(.55); a.a1 = { to: { x: p1.x - osc * E * .03, y: p1.y } }; a.a2 = { to: { x: p2.x + osc * E * .03, y: p2.y } }; }
      a.l1 = [14, 18]; a.l2 = [-6, 10];
    } else if (t < T.morph) {
      const jump = prog(t, T.catch, T.catch + .45);
      const cheer = Math.sin((t - T.catch) * 14);
      Object.assign(a, { bob: Math.sin(jump * Math.PI) * h * .35, a1: [165 + cheer * 10, 10], a2: [150 - cheer * 10, 10], l1: [jump < 1 ? 25 : 4, jump < 1 ? 50 : 0], l2: [jump < 1 ? 5 : -4, jump < 1 ? 40 : 0] });
      if (t > T.catch + .5) a.bob = Math.abs(Math.sin((t - T.catch - .5) * 7)) * h * .12;
    } else if (t < T.end - .3) {
      Object.assign(a, { a1: [150, 20], a2: [140, 20], nod: -12 });
    } else {
      Object.assign(a, { a1: { to: { x: xA + h * .1, y: gA.y - h * .4 }, flip: true }, a2: { to: { x: xA - h * .04, y: gA.y - h * .4 } }, nod: -8 });
    }

    // B: walks in from the right, watches, blows on it
    let b = { who: "b", x: xB, y: gB.y, dir: -1, op, ...STAND };
    if (walking) Object.assign(b, gB.air ? HOP : walkPose((G.B.from - xB) / (h * .32)));
    else if (t < T.greet) { b.bob = Math.abs(Math.sin((t - T.walk) * 9)) * h * .12; b.a1 = [60, 70]; b.a2 = [-20, 30]; }
    else if (t < T.fizzle) { Object.assign(b, { lean: 28, nod: 12, l1: [24, 40], l2: [8, 40], a1: { to: { x: xB - h * .14, y: gB.y - h * .22 } }, a2: { to: { x: xB - h * .02, y: gB.y - h * .2 } } }); }
    else if (t < T.retry) { const s = ease(prog(t, T.fizzle, T.fizzle + .3)); Object.assign(b, { a1: [lerp(10, 100, s), lerp(12, -90, s)], a2: [lerp(-6, -60, s), lerp(10, -60, s)], nod: s * -6 }); }
    else if (t < T.leap) { Object.assign(b, { lean: 38, nod: 22, l1: [30, 50], l2: [10, 50], a1: { to: { x: xB - h * .16, y: gB.y - h * .26 } }, a2: { to: { x: xB - h * .05, y: gB.y - h * .2 } } }); }
    else if (t < T.catch) {
      const turn = t > (T.leap + .35);
      Object.assign(b, { dir: turn ? 1 : -1, nod: -15, a1: [30, 30], a2: [-10, 20] });
    } else if (t < T.morph) {
      const jump = prog(t, T.catch, T.catch + .45);
      const cheer = Math.sin((t - T.catch) * 14 + 1);
      Object.assign(b, { dir: 1, bob: Math.sin(jump * Math.PI) * h * .35, a1: [160 + cheer * 10, 10], a2: [150 - cheer * 10, 10], l1: [jump < 1 ? 25 : 4, jump < 1 ? 50 : 0], l2: [jump < 1 ? 5 : -4, jump < 1 ? 40 : 0] });
      if (t > T.catch + .5) b.bob = Math.abs(Math.sin((t - T.catch - .5) * 7 + 1)) * h * .12;
    } else {
      Object.assign(b, { dir: 1, a1: [45, 40], a2: [20, 30], nod: -12 });
    }

    // smoke from the dot
    let fx = "";
    const smoke = (from, to, n, gap) => {
      for (let k = 0; k < n; k++) {
        const born = from + k * gap, age = t - born, life = 1.3;
        if (age < 0 || age > life || born > to) continue;
        const u = age / life;
        fx += `<circle class="smoke" cx="${f(dot.x + Math.sin(age * 4 + k) * E * .06 + u * E * .08)}" cy="${f(dot.y - E * .06 - u * E * .55)}" r="${f(E * (.025 + u * .06))}" opacity="${f(.55 * (1 - u))}"/>`;
      }
    };
    smoke(T.stick + .5, T.fizzle + .2, 12, .12);
    smoke(T.retry + .2, T.leap, 20, .09);

    // sparks
    for (let k = 0; k < 26; k++) {
      const born = T.sparks + k * .038, age = t - born, life = .45;
      if (age < 0 || age > life || born > T.leap) continue;
      const ang = rad(-90 + Math.sin(k * 12.9898) * 70), sp = E * (1 + (k * 7 % 5) * .25);
      const x = dot.x + Math.cos(ang) * sp * age, y = dot.y - E * .04 + Math.sin(ang) * sp * age + 3 * E * age * age;
      fx += `<circle class="spark" cx="${f(x)}" cy="${f(y)}" r="${f(E * .018)}" opacity="${f(1 - age / life)}"/>`;
    }

    // the big spark that jumps to the "."
    const fly = prog(t, T.leap, T.catch);
    if (t > T.leap && t < T.catch + .05) {
      for (let k = 6; k >= 0; k--) {
        const u = ease(clamp(fly - k * .035)), arc = E * .7;
        const x = lerp(dot.x, fire.x, u), y = lerp(dot.y - E * .05, fire.y, u) - arc * 4 * u * (1 - u);
        fx += `<circle class="spark big" cx="${f(x)}" cy="${f(y)}" r="${f(E * (.035 - k * .004))}" opacity="${f(1 - k / 7)}"/>`;
      }
    }

    // stick (behind A's hands)
    let stick = "";
    const sOp = stickIn * (1 - stickOut);
    if (sOp > 0) {
      const drop = stickOut * E * .25;
      if (stickIn < 1) {                                  // A pulls it out from behind their back
        const sx = lerp(xA - h * .1, dot.x, ease(stickIn)), sy = lerp(gA.y - h * .3, dot.y - E * .04, ease(stickIn));
        stick = `<path class="stick" opacity="${f(sOp)}" d="M${f(sx)},${f(sy)} l${f(-stickLen * .3 * (1 - stickIn))},${f(-stickLen)}"/>`;
      } else stick = `<path class="stick" opacity="${f(sOp)}" d="M${f(dot.x - drop * .3)},${f(dot.y - E * .04 + drop)} L${f(stTop.x - drop * .6)},${f(stTop.y + drop)}"/>`;
    }

    // B's breath while blowing
    if (t > T.retry + .3 && t < T.leap) {
      for (let k = 0; k < 3; k++) {
        const u = ((t * 2.4 + k / 3) % 1);
        const x0 = xB - h * .32, y0 = gB.y - h * .74 + k * h * .05;
        fx += `<path class="puff" opacity="${f(.7 * (1 - u))}" d="M${f(lerp(x0, dot.x + E * .06, u))},${f(y0 + (dot.y - y0) * u * .6)} l${f(-E * .06)},0"/>`;
      }
    }

    // fire on the "." and then the lightbulb
    let light = "";
    const grow = ease(prog(t, T.catch, T.catch + .6)), morph = ease(prog(t, T.morph, T.lit));
    const bh = E * 0.62, s = bh / 80, bx = fire.x, by = fire.y + E * .04;   // bulb: 80 units tall, base tip at (30, 84)
    if (t > T.catch - .05) {
      const glowR = E * (.35 + .25 * grow + .2 * morph) * (1 + .05 * Math.sin(t * 9));
      light += `<circle class="glow" cx="${f(bx)}" cy="${f(by - bh * .62)}" r="${f(glowR)}" opacity="${f(Math.max(grow, morph) * .9)}"/>`;
    }
    if (t > T.catch && morph < 1) {
      const fh = E * .52 * grow * (1 - morph * .6) * (1 + .08 * Math.sin(t * 17) + .05 * Math.sin(t * 29));
      const fw = fh * .62 * (1 + .06 * Math.sin(t * 23));
      const sway = Math.sin(t * 11) * fh * .08;
      const flame = (w, hh, cls) => `<path class="${cls}" d="M${f(bx)},${f(fire.y)} C${f(bx + w * .55)},${f(fire.y)} ${f(bx + w * .55 + sway)},${f(fire.y - hh * .45)} ${f(bx + sway * 2)},${f(fire.y - hh)} C${f(bx - w * .55 + sway)},${f(fire.y - hh * .45)} ${f(bx - w * .55)},${f(fire.y)} ${f(bx)},${f(fire.y)} Z"/>`;
      light += `<g opacity="${f(1 - morph)}">${flame(fw, fh, "flame")}${flame(fw * .55, fh * .6, "flame-in")}</g>`;
    }
    if (morph > 0) {
      const pop = morph < 1 ? 0.6 + 0.4 * morph + Math.sin(morph * Math.PI) * .12 : 1;
      light += `<g class="cv-bulb" opacity="${f(morph)}" transform="translate(${f(bx)},${f(by)}) scale(${f(s * pop)}) translate(-30,-84)">
        <circle class="halo" cx="30" cy="30" r="34"/>
        <path class="glass" d="M30 4 C45 4 54 15 54 28 C54 38 47 44 42 50 C40 53 39 56 39 59 L21 59 C21 56 20 53 18 50 C13 44 6 38 6 28 C6 15 15 4 30 4 Z"/>
        <path class="filament" d="M24 59 L25 40 l2 -5 l2 5 l2 -5 l2 5 L36 59"/>
        <path class="gleam" d="M14 22 C15 15 20 10 26 9"/>
        <rect class="cap" x="20" y="59" width="20" height="6" rx="3"/><rect class="cap" x="21" y="65.5" width="18" height="5.5" rx="2.75"/><rect class="cap" x="22.5" y="71.5" width="15" height="5" rx="2.5"/>
        <path class="cap" d="M25 77 h10 q-.5 6 -5 7 q-4.5 -1 -5 -7 z"/>
        <path class="rays" opacity="${f(prog(t, T.lit - .2, T.lit + .2))}" d="M30 -4 v-6 M8 6 l-4 -4 M52 6 l4 -4 M-1 28 h-6 M61 28 h6 M7 49 l-4 4 M53 49 l4 4"/>
        <rect class="hit" x="-6" y="-8" width="72" height="96" fill="transparent"/>
      </g>`;
    }

    scene.innerHTML = light + stick + figure(a) + figure(b) + fx;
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
    if (params.has("cave-t")) { frame(+params.get("cave-t")); window.caveFrame = frame; return; }   // ?cave-t=8.5 freezes a moment (for checking)
    if (calm() || (seen && !params.has("cave"))) finish();
    else play();
  });
})();
