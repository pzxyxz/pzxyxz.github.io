/* =========================================================================
   cavemen.js — two cavewomen walk along the top of the name and meet at
   the dot of the "i". One twirls a stick on it, the other blows, and the
   dot catches fire. They fetch chairs and make s'mores. The fire becomes a
   diya; one lifts it and lights her friend's diya, who lights the candle
   that has formed on the dot. One blows it out like a birthday candle. The
   candle becomes a lantern, which one carries off; then a lightbulb, which
   the other carries off. What's left on the "i" is a light switch that
   visitors can flip on and off (remembered on this device).

   Plays once per visit (per tab).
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
    A.out = left[0].x0 - E * .3;                      // just off the start of the name
    B.out = right[right.length - 1].x1 + E * .3;      // just off the end of it
    // their seats: well clear of the dot so each beat has room. B perches on the next letter (the tall h)
    const rp2 = right[1];
    A.seat = Math.min(lp.x0 + E * .16, A.to - E * .4);
    B.seat = rp2 ? Math.min(rp2.x1 - E * .08, (rp2.x0 + rp2.x1) / 2 + E * .05) : B.back;
    A.sy = A.y; B.sy = rp2 ? rp2.y : B.y;
    return { E, base, plats, dot, h, A, B, sigX: sig.offsetLeft, sigY: sig.offsetTop };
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
        const lift = G.E * 0.11 + Math.abs(p.y - q.y) * 0.35;   // small, tidy hops
        return { y: p.y + (q.y - p.y) * s - lift * 4 * s * (1 - s), air: true, k: Math.sin(Math.PI * s) };
      }
      if (x >= p.x0 - pad && x <= p.x1 + pad) return { y: p.y, air: false };
    }
    return { y: x < P[0].x0 ? P[0].y : P[P.length - 1].y, air: false };
  }

  /* ---------- 3. timeline (seconds) ---------- */
  const FULL = {
    walk: 3, meet: 3.4, stick: 3.8, tired: 4.55, blow: 5, sparks: 5.6, catch: 6.4, back: 6.9, laugh: 7.3,
    // one beat at a time, with a breath between beats so each one reads on its own
    // chairs (both at once, mirrored) and s'mores
    outA: 7.7, outA2: 8.9, outB: 7.7, outB2: 9.1, inA: 9.3, inA2: 10.5, inB: 9.3, inB2: 10.6, sitA: 10.7, sitB: 10.75,
    roast: 11.4, eat: 12.8, eat2: 13.4,
    // the fire becomes a diya; A carries it over and lights B's diya
    diya: 13.9, upA: 14.6, goA: 14.9, liftA: 15.4, upB: 15.6, goB: 15.9, holdB: 16.3, touch: 16.6, bLit: 17.0,
    backA: 17.3, downA: 17.9,
    // once A has sat down, a candle grows on the dot and B lights it
    candle: 18.3, lightC: 18.8, cLit: 19.3, backB: 19.7, downB: 20.3,
    // birthday
    clap: 20.9, standA: 20.9, blowA: 21.7, out: 22.0, cheer: 22.1,
    // the lantern leaves with A
    lantern: 22.9, grabL: 23.4, turnA: 23.7, leaveA: 23.9, goneA: 25.6,
    // then the bulb with B, and the switch is what's left
    bulb: 26.1, standB: 26.4, toB: 26.8, grabB: 27.4, turnB: 27.7, leaveB: 27.9, goneB: 30.0,
    sw: 30.3, end: 30.8
  };
  // the short version everyone sees: after the fire it evolves on the dot while they watch, then they head off
  // (it reuses the light code above by pushing the long story's beats out of reach)
  const SHORT = { ...Object.fromEntries(Object.entries(FULL).map(([k, v]) => [k, v > FULL.laugh ? 99 : v])),
    diya: 7.6, backA: 8.45, candle: 8.3, cLit: 8.3, lantern: 9.0, leaveA: 9.85, bulb: 9.7,
    sw: 10.5, leaveB: 10.8, sUp: 10.6, sFlip: 11.35, sRet: 11.65, sSitB: 11.9, sSitA: 12.15, books: 12.55, end: 13.3 };
  let T = SHORT, full = false;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const rad = d => d * Math.PI / 180;
  const f = v => Math.round(v * 100) / 100;
  const travel = u => { const a = .12; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };

  /* ---------- 4. poses ---------- */
  const walkPose = ph => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return { l1: [26 * s, 5 + 40 * Math.max(0, c) ** 1.4 + 6 * Math.max(0, -c)], l2: [-26 * s, 5 + 40 * Math.max(0, -c) ** 1.4 + 6 * Math.max(0, c)],
             a1: [-20 * s, 22 - 8 * s], a2: [20 * s, 22 + 8 * s], lean: 5, nod: 3 + 2 * Math.cos(2 * ph) };
  };
  const STAND = { l1: [3, 3], l2: [-3, 3], a1: [6, 10], a2: [-5, 8] };
  const REST = { l1: [8, 14], l2: [-5, 2], a1: [4, 14], a2: [-7, 10], lean: -1 };
  const HOP = { l1: [45, 80], l2: [20, 70], a1: [-20, 30], a2: [-30, 30], lean: 6 };
  const J = Fig.joints, M = Fig.mix;

  /* ---------- 5. props ---------- */
  const P = (x, y) => `${f(x)},${f(y)}`;
  function flame(t, x, y, size, k = 0) {
    if (size <= .2) return "";
    const fh = size * (1 + .08 * Math.sin(t * 17 + k) + .05 * Math.sin(t * 29 + k)), fw = fh * .58, sw = Math.sin(t * 11 + k) * fh * .08;
    const one = (w, hh, cls) => `<path class="${cls}" d="M${P(x, y)} C${P(x + w * .55, y)} ${P(x + w * .55 + sw, y - hh * .45)} ${P(x + sw * 2, y - hh)} C${P(x - w * .55 + sw, y - hh * .45)} ${P(x - w * .55, y)} ${P(x, y)} Z"/>`;
    return one(fw, fh, "flame") + one(fw * .55, fh * .6, "flame-in");
  }
  const diya = (t, x, y, E, lit, k) =>                   // small clay oil lamp, flame at the spout
    `<path class="clay" d="M${P(x - E * .11, y - E * .05)} Q${P(x - E * .1, y + E * .005)} ${P(x, y)} Q${P(x + E * .07, y)} ${P(x + E * .13, y - E * .055)} L${P(x + E * .14, y - E * .065)} Q${P(x + E * .05, y - E * .058)} ${P(x, y - E * .058)} Q${P(x - E * .08, y - E * .062)} ${P(x - E * .11, y - E * .05)} Z"/>` +
    flame(t, x + E * .13, y - E * .065, E * .12 * lit, k);
  const candle = (t, x, y, E, lit) =>
    `<ellipse class="dish" cx="${f(x)}" cy="${f(y - E * .01)}" rx="${f(E * .1)}" ry="${f(E * .022)}"/><rect class="wax" x="${f(x - E * .04)}" y="${f(y - E * .24)}" width="${f(E * .08)}" height="${f(E * .23)}" rx="${f(E * .014)}"/>` +
    `<path class="wick" d="M${P(x, y - E * .24)} L${P(x, y - E * .27)}"/>` + flame(t, x, y - E * .265, E * .15 * lit, 2);
  const lantern = (t, x, y, E, s = 1) => {             // y = bottom of the lantern
    const e = E * s;
    return `<path class="handle" d="M${P(x - e * .07, y - e * .36)} Q${P(x, y - e * .5)} ${P(x + e * .07, y - e * .36)}"/><rect class="metal" x="${f(x - e * .1)}" y="${f(y - e * .06)}" width="${f(e * .2)}" height="${f(e * .06)}" rx="${f(e * .012)}"/>` +
      `<path class="chimney" d="M${P(x - e * .045, y - e * .06)} C${P(x - e * .11, y - e * .12)} ${P(x - e * .1, y - e * .22)} ${P(x - e * .04, y - e * .3)} L${P(x + e * .04, y - e * .3)} C${P(x + e * .1, y - e * .22)} ${P(x + e * .11, y - e * .12)} ${P(x + e * .045, y - e * .06)} Z"/>` +
      flame(t, x, y - e * .08, e * .13, 3) + `<rect class="metal" x="${f(x - e * .06)}" y="${f(y - e * .36)}" width="${f(e * .12)}" height="${f(e * .06)}" rx="${f(e * .012)}"/>`;
  };
  const bulb = (x, y, E, s = 1, rays = 0) => {          // y = tip of the base
    const sc = E * .52 / 80 * s;
    return `<g transform="translate(${f(x)},${f(y)}) scale(${f(sc)}) translate(-30,-84)" class="cv-bulb">
      <circle class="halo" cx="30" cy="30" r="34"/>
      <path class="glass" d="M30 4 C45 4 54 15 54 28 C54 38 47 44 42 50 C40 53 39 56 39 59 L21 59 C21 56 20 53 18 50 C13 44 6 38 6 28 C6 15 15 4 30 4 Z"/>
      <path class="filament" d="M24 59 L25 40 l2 -5 l2 5 l2 -5 l2 5 L36 59"/>
      <path class="gleam" d="M14 22 C15 15 20 10 26 9"/>
      <rect class="cap" x="20" y="59" width="20" height="6" rx="3"/><rect class="cap" x="21" y="65.5" width="18" height="5.5" rx="2.75"/><rect class="cap" x="22.5" y="71.5" width="15" height="5" rx="2.5"/>
      <path class="cap" d="M25 77 h10 q-.5 6 -5 7 q-4.5 -1 -5 -7 z"/>
      <path class="rays" opacity="${f(rays)}" d="M30 -4 v-6 M8 6 l-4 -4 M52 6 l4 -4 M-1 28 h-6 M61 28 h6 M7 49 l-4 4 M53 49 l4 4"/></g>`;
  };
  const chair = (x, y, dir, h, op = 1) => {             // little wooden chair, seat at h*.21, back behind her
    const sh = h * .21, fr = x + dir * h * .08, bk = x - dir * h * .07;
    return `<path class="chair" opacity="${f(op)}" stroke-width="${f(Math.max(1, h * .045))}" d="M${P(fr, y)} L${P(fr, y - sh)} M${P(bk - dir * h * .01, y)} L${P(bk, y - sh)} L${P(bk - dir * h * .03, y - sh - h * .22)} M${P(bk, y - sh)} L${P(fr + dir * h * .02, y - sh)}"/>`;
  };
  const at = (x, y, op, scale, inner) => op > 0 ? `<g opacity="${f(op)}" transform="translate(${f(x)},${f(y)}) scale(${f(scale)}) translate(${f(-x)},${f(-y)})">${inner}</g>` : "";
  const popIn = (t, t0) => { const u = clamp((t - t0) / .4); return { op: u, s: .7 + .3 * u + Math.sin(u * Math.PI) * .1 }; };

  /* ---------- 6. where the two of them are at time t (pure, so moments can be blended) ---------- */
  function poses(t) {
    const { E, h, dot, A, B } = G;
    const near = (x, a, b) => ease(prog(t, a, b)) * (1 - ease(prog(t, x, x + (b - a))));   // in at a..b, out at x..
    const breath = k => Math.sin(t * 2.1 + k) * h * .008;
    const by = dot.y + dot.r * .4, cx = dot.x;           // where things stand on the dot

    /* ----- shared helpers for the two of them ----- */
    const walkTo = (x0, x1, t0, t1, y0, extra = {}) => {   // walk along the letter tops, hopping gaps
      const u = travel(prog(t, t0, t1)), x = lerp(x0, x1, u), g = ground(x), dir = Math.sign(x1 - x0) || 1;
      let j = J({ x, y: g.y, h, dir, ...STAND, ...walkPose(Math.PI * Math.abs(x - x0) / (h * .34)), ...extra });
      if (g.air) j = M(j, J({ x, y: g.y, h, dir, ...STAND, ...HOP, ...extra }), g.k);
      return j;
    };
    const rest = (x, y, dir, extra = {}) => J({ x, y, h, dir, ...REST, bob: breath(dir), ...extra });
    const sitOn = (x, y, dir, extra = {}) => J({ x, y: y - h * .21, h, dir, anchor: "hip", seat: 0, lean: -3, nod: -6, l1: [86, 86], l2: [80, 78], a1: [24, 50], a2: [14, 46], bob: breath(dir) * .6, ...extra });
    // sitting on the top of a letter, feet dangling over its face, swinging gently
    // sitting on the top of a letter, feet dangling over its face, swinging gently.
    // mode: "rest" (hands on the ledge), "yay" (arms up), "read" (A, book up), "write" (B, notebook on her lap), "wave" (at you)
    const ledge = (x, dir, tt, ph, mode = "rest") => {
      const y = ground(x).y, sw = Math.min(1, Math.max(0, tt - T.end + .6));
      const s1 = 16 * sw * Math.sin(tt * 2.2 + ph), s2 = 16 * sw * Math.sin(tt * 2.2 + ph + 2.1);
      const p = { x, y, h, dir, anchor: "hip", seat: h * .04, lean: 2, nod: 8, l1: [84, 84 - s1], l2: [80, 80 - s2], bob: breath(ph) * .5 };
      const j0 = J(p), lap = { x: j0.hip.x + dir * h * .17, y: j0.hip.y - h * .03 };
      if (mode === "yay") Object.assign(p, { lean: -4, nod: -10, a1: [150, 10], a2: [140, 20] });
      else if (mode === "wave") Object.assign(p, { lean: -2, nod: -8, a1: [150 + 20 * Math.sin(tt * 12 + ph), 25], a2: { to: lap } });
      else if (mode === "read") {
        const glance = Math.max(0, Math.sin((tt % 9) / 9 * Math.PI * 2 - 4.6)) ** 3;     // looks up from the page now and then
        Object.assign(p, { nod: lerp(24, -2, glance), a1: { to: { x: j0.hip.x + dir * h * .2, y: j0.hip.y - h * .16 + glance * h * .03 } }, a2: { to: { x: j0.hip.x + dir * h * .14, y: j0.hip.y - h * .11 + glance * h * .03 } } });
      } else if (mode === "write") {
        const k = (tt + 3) % 8, think = k > 6.6 ? Math.sin((k - 6.6) / 1.4 * Math.PI) : 0;   // stops to think, pencil to her chin
        const pen = { x: lap.x + dir * h * .02 + Math.sin(tt * 13) * h * .015, y: lap.y - h * .03 + Math.abs(Math.sin(tt * 6.5)) * h * .012 };
        const chin = { x: j0.head.x + dir * j0.hr * 1.2, y: j0.head.y + j0.hr * 1.3 };
        Object.assign(p, { nod: lerp(28, 4, think), a1: { to: { x: lerp(pen.x, chin.x, think), y: lerp(pen.y, chin.y, think) } }, a2: { to: { x: lap.x - dir * h * .03, y: lap.y } } });
      } else { p.a1 = { to: { x: j0.hip.x - dir * h * .1, y: y - h * .01 } }; p.a2 = { to: { x: j0.hip.x + dir * h * .02, y: y - h * .01 } }; }
      return J(p);
    };
    const reach = (j0, pose, target, extra = {}) => J({ ...pose, ...extra, a1: { to: target } });
    const turn = (x, y, from, u, extra = {}) => M(J({ x, y, h, dir: from, ...STAND, ...extra }), J({ x, y, h, dir: -from, ...STAND, ...extra }), ease(u));

    /* ----- the stick (lighting the fire) ----- */
    const wu = travel(prog(t, 0, T.walk));
    const bu = ease(prog(t, T.catch + .1, T.back + .3));
    const xA0 = t < T.catch ? lerp(A.from, A.to, wu) : lerp(A.to, A.back, bu);
    const xB0 = t < T.catch ? lerp(B.from, B.to, wu) : lerp(B.to, B.back, bu);
    const stickIn = prog(t, T.stick - .3, T.stick);
    const rubbing = t > T.stick && t < T.catch && !(t > T.tired && t < T.blow);
    const osc = rubbing ? Math.sin(t * (t > T.blow ? 46 : 30)) : 0;
    const len = E * .3, foot = { x: dot.x, y: dot.y - dot.r * .6 };
    const top = { x: foot.x + Math.sin(rad(osc * 5)) * len, y: foot.y - Math.cos(rad(osc * 5)) * len };
    const onStick = k => ({ x: lerp(foot.x, top.x, k), y: lerp(foot.y, top.y, k) });

    /* ===================== A (ponytail, from the left) ===================== */
    let ja, opA = clamp(t / .35), carryA = null;          // carryA: what's in her hand
    const p1 = onStick(.92), p2 = onStick(.62), push = Math.abs(osc);
    const drill = J({ x: A.to, y: A.y, h, dir: 1, lean: 16 + 3 * push, nod: 16, l1: [30 + 4 * push, 52 + 6 * push], l2: [-4, 30], a1: { to: { x: p1.x - osc * E * .03, y: p1.y } }, a2: { to: { x: p2.x + osc * E * .03, y: p2.y } } });
    const restA = (x, extra) => rest(x, ground(x).y, 1, extra);
    const sitA = extra => sitOn(A.seat, A.sy, 1, extra);
    if (t < T.walk) {
      ja = walkTo(A.from, A.to, 0, T.walk, A.y);
      if (t > T.walk - .25) ja = M(ja, restA(xA0), ease(prog(t, T.walk - .25, T.walk)));
    } else if (t < T.meet + .1) {
      ja = M(restA(xA0), restA(xA0, { nod: -6, a1: [118 + 10 * Math.sin((t - T.walk) * 16), 30] }), near(T.meet - .1, T.walk + .2, T.walk + .4));
    } else if (t < T.catch) {
      ja = M(restA(A.to), drill, ease(prog(t, T.meet + .1, T.stick)));
      const tired = near(T.blow - .15, T.tired, T.tired + .15);
      if (tired > 0) { const j0 = restA(A.to); ja = M(ja, restA(A.to, { lean: -5, nod: -8, a1: { to: { x: j0.head.x + h * .05, y: j0.head.y - h * .03 } }, a2: [-12, 20] }), tired); }
    } else if (t < T.outA) {
      const j0 = restA(xA0);
      const startle = J({ x: xA0, y: A.y, h, dir: 1, ...walkPose(Math.PI * (A.to - xA0) / (h * .22)), lean: -10, nod: -12, a1: { to: { x: j0.sh.x + h * .07, y: j0.sh.y + h * .06 } }, a2: { to: { x: j0.sh.x + h * .03, y: j0.sh.y + h * .09 } } });
      ja = M(drill, startle, ease(prog(t, T.catch, T.catch + .15)));
      if (t > T.back) ja = M(startle, restA(A.back, { nod: 10, lean: 4, bob: Math.abs(Math.sin(t * 15)) * h * .03 * (1 - prog(t, T.back + .2, T.laugh)) }), ease(prog(t, T.back, T.back + .2)));
    } else if (t < T.inA) {
      // off to fetch a chair
      ja = M(restA(A.back), walkTo(A.back, A.out, T.outA, T.outA2, A.y), ease(prog(t, T.outA, T.outA + .2)));
      opA = 1 - prog(t, T.outA2 - .25, T.outA2);
    } else if (t < T.sitA) {
      // back with the chair held in front of her
      const j0 = walkTo(A.out, A.seat + h * .12, T.inA, T.inA2, A.y);
      const hold = { x: j0.hip.x + h * .15, y: j0.hip.y - h * .02 };
      ja = walkTo(A.out, A.seat + h * .12, T.inA, T.inA2, A.sy, { a1: { to: hold }, a2: { to: { x: hold.x - h * .04, y: hold.y + h * .02 } } });
      if (t > T.inA2) ja = M(ja, J({ x: A.seat + h * .12, y: A.sy, h, dir: 1, ...STAND, lean: 20, nod: 14, l1: [24, 40], l2: [4, 20], a1: { to: { x: A.seat + h * .16, y: A.sy - h * .22 } } }), ease(prog(t, T.inA2, T.inA2 + .2)));
      opA = prog(t, T.inA, T.inA + .25);
    } else if (t < T.upA) {
      const roasting = near(T.eat, T.roast - .1, T.roast + .25);
      const j0 = sitA();
      const grip = { x: j0.hip.x + h * .17, y: j0.hip.y - h * .1 };
      const mouth = { x: j0.head.x + h * .1, y: j0.head.y + h * .07 };
      const eating = near(T.eat2 - .2, T.eat, T.eat + .3);
      const g = { x: lerp(grip.x, mouth.x, eating), y: lerp(grip.y, mouth.y, eating) };
      ja = M(M(J({ x: A.seat + h * .12, y: A.sy, h, dir: 1, ...STAND }), sitA(), ease(prog(t, T.sitA, T.sitA + .35))),
             sitA({ a1: { to: g }, a2: { to: { x: g.x - h * .04, y: g.y + h * .03 } }, nod: -6 + 10 * eating }), Math.max(roasting, eating));
    } else if (t < T.backA) {
      // stands, walks to the dot, lifts the diya and holds it out to her friend
      const stand = M(sitA(), restA(A.seat + h * .05), ease(prog(t, T.upA, T.goA)));
      ja = t < T.goA ? stand : walkTo(A.seat + h * .05, A.to, T.goA, T.liftA, A.sy);
      if (t > T.liftA - .1) {
        const lift = ease(prog(t, T.liftA - .1, T.liftA + .2)), out = ease(prog(t, T.touch - .2, T.touch));
        const tgt = { x: lerp(cx, cx + E * .02, out), y: lerp(by - E * .02, dot.y - E * .34, out) };
        ja = M(ja, restA(A.to, { lean: 14 * (1 - out) + 6, nod: 12, a1: { to: tgt } }), lift);
        if (t > T.liftA + .15) carryA = { kind: "diya", lit: 1 };
      }
    } else if (t < T.standA) {
      // back to her chair, diya set down at her feet
      ja = walkTo(A.to, A.seat + h * .05, T.backA, T.downA, A.sy, { a1: [40, -10] });
      carryA = { kind: "diya", lit: 1 };
      if (t > T.downA) {
        ja = M(ja, sitA({ lean: 14, nod: 10, a1: { to: { x: A.seat + h * .22, y: A.sy - h * .03 } } }), ease(prog(t, T.downA, T.downA + .3)));
        if (t > T.downA + .3) { carryA = null; ja = M(ja, sitA(), ease(prog(t, T.downA + .3, T.downA + .55))); }
      }
    } else if (t < T.grabL) {
      // birthday: she gets up, blows the candle out, cheers
      const stand = M(sitA(), restA(A.seat + h * .05), ease(prog(t, T.standA, T.standA + .3)));
      ja = t < T.standA + .3 ? stand : walkTo(A.seat + h * .05, A.to, T.standA + .3, T.blowA, A.sy);
      if (t > T.blowA - .1) ja = M(ja, restA(A.to, { lean: 30, nod: 22, l1: [24, 40], l2: [2, 16], a1: [40, 40], a2: [-30, 30] }), near(T.cheer, T.blowA - .1, T.blowA + .15));
      if (t > T.cheer) ja = M(ja, restA(A.to, { nod: -10, a1: [155, 10], a2: [140, 20], bob: Math.abs(Math.sin((t - T.cheer) * 9)) * h * .03 }), near(T.grabL - .15, T.cheer, T.cheer + .2));
    } else {
      // takes the lantern and walks away with it
      const grab = ease(prog(t, T.grabL, T.grabL + .25));
      ja = M(restA(A.to), restA(A.to, { lean: 18, nod: 14, a1: { to: { x: cx, y: by - E * .45 } } }), grab * (1 - ease(prog(t, T.turnA - .05, T.turnA + .1))));
      if (t > T.grabL + .2) carryA = { kind: "lantern" };
      if (t > T.turnA) ja = turn(A.to, A.y, 1, prog(t, T.turnA, T.leaveA), { a1: [40, -10] });
      if (t > T.leaveA) ja = walkTo(A.to, A.out, T.leaveA, T.goneA, A.y, { a1: [40, -10] });
      opA = 1 - prog(t, T.goneA - .3, T.goneA);
    }

    /* ===================== B (bun, from the right) ===================== */
    let jb, opB = clamp(t / .35), carryB = null;
    const restB = (x, extra) => rest(x, ground(x).y, -1, extra);
    const sitB = extra => sitOn(B.seat, B.sy, -1, extra);
    const handsOnKnees = (() => { const p = { x: B.to, y: B.y, h, dir: -1, lean: 26, nod: 12, l1: [26, 44], l2: [8, 34] }, j0 = J(p); return J({ ...p, bob: breath(1.7), a1: { to: { x: j0.k1.x, y: j0.k1.y - h * .02 } }, a2: { to: { x: j0.k2.x - h * .02, y: j0.k2.y - h * .02 } } }); })();
    const blowPose = J({ x: B.to, y: B.y, h, dir: -1, lean: 34, nod: 22, l1: [30, 52], l2: [8, 42], a1: { to: { x: dot.x + E * .14, y: dot.y - E * .02 } }, a2: { to: { x: dot.x + E * .2, y: dot.y + E * .02 } } });
    if (t < T.walk) {
      jb = walkTo(B.from, B.to, 0, T.walk, B.y);
      if (t > T.walk - .25) jb = M(jb, restB(xB0), ease(prog(t, T.walk - .25, T.walk)));
    } else if (t < T.meet + .1) {
      jb = M(restB(xB0), restB(xB0, { nod: -6, bob: Math.abs(Math.sin((t - T.walk) * 9)) * h * .04, l1: [4, 6], l2: [-4, 6], a1: [150 + 16 * Math.sin((t - T.walk) * 18), 22] }), near(T.meet - .05, T.walk, T.walk + .15));
    } else if (t < T.blow) {
      jb = M(restB(B.to), handsOnKnees, ease(prog(t, T.meet + .1, T.stick + .2)));
      const pat = near(T.blow - .3, T.tired + .05, T.tired + .25);
      if (pat > 0) jb = M(jb, restB(B.to, { lean: 10, nod: 6, a1: { to: { x: ja.sh.x + h * .05, y: ja.sh.y + h * .02 } } }), pat);
    } else if (t < T.catch) {
      jb = M(handsOnKnees, blowPose, ease(prog(t, T.blow, T.blow + .3)));
    } else if (t < T.outB) {
      const j0 = restB(xB0);
      const startle = J({ x: xB0, y: B.y, h, dir: -1, ...walkPose(Math.PI * (xB0 - B.to) / (h * .22) + 1), lean: -10, nod: -12, a1: { to: { x: j0.sh.x - h * .07, y: j0.sh.y + h * .05 } }, a2: { to: { x: j0.sh.x - h * .03, y: j0.sh.y + h * .08 } } });
      jb = M(blowPose, startle, ease(prog(t, T.catch, T.catch + .15)));
      if (t > T.back) { const j1 = restB(B.back); jb = M(startle, restB(B.back, { nod: 12, lean: 6, bob: Math.abs(Math.sin(t * 15 + 1)) * h * .03 * (1 - prog(t, T.back + .2, T.laugh)), a1: { to: { x: j1.head.x - h * .07, y: j1.head.y + h * .05 } } }), ease(prog(t, T.back, T.back + .2))); }
    } else if (t < T.inB) {
      jb = M(restB(B.back), walkTo(B.back, B.out, T.outB, T.outB2, B.y), ease(prog(t, T.outB, T.outB + .2)));
      opB = 1 - prog(t, T.outB2 - .25, T.outB2);
    } else if (t < T.sitB) {
      const j0 = walkTo(B.out, B.seat - h * .12, T.inB, T.inB2, B.y);
      const hold = { x: j0.hip.x - h * .15, y: j0.hip.y - h * .02 };
      jb = walkTo(B.out, B.seat - h * .12, T.inB, T.inB2, B.y, { a1: { to: hold }, a2: { to: { x: hold.x + h * .04, y: hold.y + h * .02 } } });
      if (t > T.inB2) jb = M(jb, J({ x: B.seat - h * .12, y: B.sy, h, dir: -1, ...STAND, lean: 20, nod: 14, l1: [24, 40], l2: [4, 20], a1: { to: { x: B.seat - h * .16, y: B.sy - h * .22 } } }), ease(prog(t, T.inB2, T.inB2 + .2)));
      opB = prog(t, T.inB, T.inB + .25);
    } else if (t < T.upB) {
      const roasting = near(T.eat + .1, T.roast, T.roast + .3);
      const j0 = sitB();
      const grip = { x: j0.hip.x - h * .17, y: j0.hip.y - h * .1 };
      const mouth = { x: j0.head.x - h * .1, y: j0.head.y + h * .07 };
      const eating = near(T.eat2 - .1, T.eat + .1, T.eat + .4);
      const g = { x: lerp(grip.x, mouth.x, eating), y: lerp(grip.y, mouth.y, eating) };
      jb = M(M(J({ x: B.seat - h * .12, y: B.sy, h, dir: -1, ...STAND }), sitB(), ease(prog(t, T.sitB, T.sitB + .35))),
             sitB({ a1: { to: g }, a2: { to: { x: g.x + h * .04, y: g.y + h * .03 } }, nod: -6 + 10 * eating }), Math.max(roasting, eating));
    } else if (t < T.backB) {
      // stands, walks over, takes out her own diya and holds it to her friend's
      const stand = M(sitB(), restB(B.seat - h * .05), ease(prog(t, T.upB, T.goB)));
      jb = t < T.goB ? stand : walkTo(B.seat - h * .05, B.to, T.goB, T.holdB, B.y);
      if (t > T.holdB - .1) {
        const out = ease(prog(t, T.holdB, T.touch)), down = ease(prog(t, T.lightC, T.cLit - .1));
        const tgt = { x: lerp(B.to - h * .14, cx + E * .1, out), y: lerp(B.y - h * .3, dot.y - E * .32, out) };
        const wick = { x: cx + E * .03, y: by - E * .27 };
        const hand = { x: lerp(tgt.x, wick.x + E * .13, down), y: lerp(tgt.y, wick.y + E * .05, down) };
        jb = M(jb, restB(B.to, { lean: 10 + 14 * down, nod: 12, a1: { to: hand } }), ease(prog(t, T.holdB - .1, T.holdB + .15)));
        carryB = { kind: "diya", lit: prog(t, T.bLit - .15, T.bLit + .1), op: ease(prog(t, T.holdB - .1, T.holdB + .15)) };
      }
    } else if (t < T.clap) {
      jb = walkTo(B.to, B.seat - h * .05, T.backB, T.downB, B.y, { a1: [40, -10] });
      carryB = { kind: "diya", lit: 1 };
      if (t > T.downB) {
        jb = M(jb, sitB({ lean: 14, nod: 10, a1: { to: { x: B.seat - h * .22, y: B.sy - h * .03 } } }), ease(prog(t, T.downB, T.downB + .3)));
        if (t > T.downB + .3) { carryB = null; jb = M(jb, sitB(), ease(prog(t, T.downB + .3, T.downB + .5))); }
      }
    } else if (t < T.standB) {
      // claps along while her friend blows out the candle
      const c = Math.abs(Math.sin((t - T.clap) * 12)), j0 = sitB();
      jb = M(sitB(), sitB({ nod: -10, a1: { to: { x: j0.sh.x - h * (.15 + .05 * c), y: j0.sh.y + h * .03 } }, a2: { to: { x: j0.sh.x - h * (.15 - .03 * c), y: j0.sh.y + h * .04 } } }), near(T.lantern + .4, T.clap, T.clap + .2));
    } else {
      // takes the bulb and walks off with it
      const stand = M(sitB(), restB(B.seat - h * .05), ease(prog(t, T.standB, T.toB)));
      jb = t < T.toB ? stand : walkTo(B.seat - h * .05, B.to, T.toB, T.grabB, B.y);
      if (t > T.grabB - .1) jb = M(jb, restB(B.to, { lean: 16, nod: 4, a1: { to: { x: cx, y: by - E * .55 } } }), ease(prog(t, T.grabB - .1, T.grabB + .15)) * (1 - ease(prog(t, T.turnB - .05, T.turnB + .1))));
      if (t > T.grabB + .15) carryB = { kind: "bulb" };
      if (t > T.turnB) jb = turn(B.to, B.y, -1, prog(t, T.turnB, T.leaveB), { a1: [60, 40] });
      if (t > T.leaveB) jb = walkTo(B.to, B.out, T.leaveB, T.goneB, B.y, { a1: [60, 40] });
      opB = 1 - prog(t, T.goneB - .3, T.goneB);
    }
    if (!full && t >= T.laugh) {
      // they watch the light evolve, leaning in a little each time it changes...
      let pulse = 0;
      for (const k of [T.diya, T.candle, T.lantern, T.bulb]) pulse = Math.max(pulse, near(k + .45, k, k + .2));
      const wow = near(T.sw, T.bulb + .1, T.bulb + .35);
      ja = restA(A.back, { nod: 10 + 4 * pulse - 18 * wow, lean: 4 + 6 * pulse - 6 * wow, a1: [6 + 140 * wow, 10], bob: breath(1) });
      jb = restB(B.back, { nod: 10 + 4 * pulse - 18 * wow, lean: 4 + 6 * pulse - 6 * wow, a1: [6 + 140 * wow, 10], bob: breath(2) });
      // ...then A walks up and flips the new switch on, B cheers, and they sit on their letters to enjoy it
      const sx = dot.x - E * .22, plate = { x: dot.x - E * .04, y: dot.y + dot.r - E * .16 };
      if (t > T.sUp && t < T.sRet) {
        const press = near(T.sFlip + .08, T.sFlip - .1, T.sFlip);
        ja = M(walkTo(A.back, sx, T.sUp, T.sUp + .45, A.y), restA(sx, { lean: 8, nod: -10 + 6 * press, a1: { to: { x: plate.x, y: plate.y - E * .04 + E * .07 * press } } }), ease(prog(t, T.sUp + .4, T.sFlip - .2)));
      } else if (t >= T.sRet) ja = walkTo(sx, A.back, T.sRet, T.sRet + .45, A.y);
      const cheer = near(T.sSitB - .1, T.sFlip + .05, T.sFlip + .25);
      if (cheer > 0) jb = M(jb, restB(B.back, { nod: -12, a1: [150, 10], a2: [140, 20], bob: Math.abs(Math.sin((t - T.sFlip) * 10)) * h * .035 }), cheer);
      const a = ledge(A.back, 1, t, 0), b = ledge(B.back, -1, t, 1.7);
      if (t > T.sSitA) ja = M(ja, a, ease(prog(t, T.sSitA, T.sSitA + .45)));
      if (t > T.sSitB) jb = M(jb, b, ease(prog(t, T.sSitB, T.sSitB + .45)));
      // once it's over: if a visitor flips the switch, they cheer too
      // settled in, they get their books out: A reads, B writes
      const st = study(t);
      if (st > 0) { ja = M(ja, ledge(A.back, 1, t, 0, "read"), st); jb = M(jb, ledge(B.back, -1, t, 1.7, "write"), st); }
      // hover the name and they look up and wave at you; flip the switch and they cheer
      const w = waveNow(), c = cheerNow();
      if (w > 0) { ja = M(ja, ledge(A.back, 1, t, 0, "wave"), w); jb = M(jb, ledge(B.back, -1, t, 1.7, "wave"), w); }
      if (c > 0) { ja = M(ja, ledge(A.back, 1, t, 0, "yay"), c); jb = M(jb, ledge(B.back, -1, t, 1.7, "yay"), c); }
      carryA = carryB = null;
    }
    return { ja, opA, carryA, jb, opB, carryB, near, breath, by, cx, rubbing, osc, len, foot, top, onStick, stickIn, wu, bu, xA0, xB0 };
  }

  // every time a beat starts, ease out of the pose she was just in (no snaps between beats)
  const KEYS_A = () => !full ? [T.laugh, T.sUp, T.sRet, T.sRet + .45, T.sSitA] : [T.outA, T.inA, T.inA2, T.sitA, T.upA, T.goA, T.liftA, T.backA, T.downA, T.standA, T.blowA, T.grabL, T.turnA, T.leaveA];
  const KEYS_B = () => !full ? [T.laugh, T.sSitB] : [T.outB, T.inB, T.inB2, T.sitB, T.upB, T.goB, T.holdB, T.backB, T.downB, T.clap, T.standB, T.toB, T.turnB, T.leaveB];
  const study = t => !full && T.books ? ease(prog(t, T.books, T.books + .55)) : 0;
  // hovering the name (or tapping it) makes them wave; eased in the idle loop
  let hoverOn = false, tapUntil = 0, hoverV = 0;
  const waveNow = () => (done && !full ? ease(hoverV) : 0);
  // a visitor flicking the switch after the story makes them cheer
  let cheerAt = -1e9;
  function cheerNow() {
    if (!done || full) return 0;
    const d = (performance.now() - cheerAt) / 1000;
    return d < 0 ? 0 : ease(clamp(d / .15)) * (1 - ease(clamp((d - .8) / .3)));
  }
  function smoothPoses(t) {
    const P = poses(t), W = .18;
    for (const k of KEYS_A()) if (t >= k && t < k + W) P.ja = M(poses(k - 1e-3).ja, P.ja, ease((t - k) / W));
    for (const k of KEYS_B()) if (t >= k && t < k + W) P.jb = M(poses(k - 1e-3).jb, P.jb, ease((t - k) / W));
    return P;
  }

  /* ---------- 7. the whole scene at time t ---------- */
  function frame(t) {
    const { E, h, dot, A, B } = G;
    let back = "", props = "", fx = "";
    let { ja, opA, carryA, jb, opB, carryB, near, breath, by, cx, rubbing, osc, len, foot, top, onStick, stickIn, wu, bu, xA0, xB0 } = smoothPoses(t);

    /* ----- chairs and the diyas set down beside them ----- */
    const chairA = t < T.sitA ? 0 : 1 - prog(t, T.leaveA + .2, T.leaveA + .7), chairB = t < T.sitB ? 0 : 1 - prog(t, T.leaveB + .2, T.leaveB + .7);
    if (t > T.inA && t < T.sitA) props += at(ja.w1.x, ja.w1.y, opA, 1, chair(ja.w1.x + h * .03, ja.w1.y + h * .2, 1, h)) ;   // carrying it
    if (t > T.inB && t < T.sitB) props += at(jb.w1.x, jb.w1.y, opB, 1, chair(jb.w1.x - h * .03, jb.w1.y + h * .2, -1, h));
    if (t >= T.sitA) props += chair(A.seat, A.sy, 1, h, chairA);
    if (t >= T.sitB) props += chair(B.seat, B.sy, -1, h, chairB);
    if (t > T.downA + .3) props += at(A.seat + h * .2, A.sy, chairA * (1 - prog(t, T.downA + .6, T.downA + 1)), 1, diya(t, A.seat + h * .2, A.sy, E, 1, 4));
    if (t > T.downB + .3) props += at(B.seat - h * .2, B.sy, chairB * (1 - prog(t, T.downB + .6, T.downB + 1)), 1, diya(t, B.seat - h * .2, B.sy, E, 1, 5));

    /* ----- s'mores sticks ----- */
    for (const [j, dir, k0] of [[ja, 1, 0], [jb, -1, .1]]) {
      const show = (t > T.roast - .1 + k0 && t < T.eat2) ? 1 - prog(t, T.eat2 - .25, T.eat2) : 0;
      if (show <= 0) continue;
      const eating = prog(t, T.eat + k0, T.eat + k0 + .3);
      const tip = { x: lerp(cx - dir * E * .07, j.w1.x + dir * h * .1, eating), y: lerp(dot.y - E * .2 + Math.sin(t * 3 + k0 * 9) * E * .01, j.w1.y - h * .07, eating) };
      const toast = prog(t, T.roast + .3, T.eat - .1);
      const bite = 1 - prog(t, T.eat + k0 + .25, T.eat + k0 + .45);
      back += `<path class="stick" opacity="${f(show)}" d="M${P(j.w1.x - dir * h * .02, j.w1.y + h * .02)} L${P(tip.x, tip.y)}"/>`;
      if (bite > 0) fx += `<circle class="mallow" opacity="${f(show)}" cx="${f(tip.x)}" cy="${f(tip.y)}" r="${f(E * .03 * bite)}" style="fill:rgb(${Math.round(255 - 40 * toast)},${Math.round(250 - 110 * toast)},${Math.round(240 - 170 * toast)})"/>`;
    }

    /* ----- the lighting stick, smoke, sparks, breath ----- */
    const smoke = (x, y, from, to, n, gap, rise = .4) => {
      for (let k = 0; k < n; k++) {
        const born = from + k * gap, age = t - born, life = 1.3;
        if (age < 0 || age > life || born > to) continue;
        const u = age / life;
        fx += `<circle class="smoke" cx="${f(x + Math.sin(age * 4 + k) * E * .05 + u * E * .07)}" cy="${f(y - u * E * rise)}" r="${f(E * (.015 + u * .04))}" opacity="${f(.35 * (1 - u))}"/>`;
      }
    };
    smoke(dot.x, dot.y - E * .08, T.stick + .5, T.catch + .2, 26, .1);
    smoke(cx, by - E * .29, T.out, T.out + .3, 4, .07, .3);                 // the blown-out candle
    for (let k = 0; k < 22; k++) {
      const born = T.sparks + k * .036, age = t - born, life = .45;
      if (age < 0 || age > life || born > T.catch + .05) continue;
      const ang = rad(-90 + Math.sin(k * 12.9898) * 75), sp = E * (1 + (k * 7 % 5) * .25);
      fx += `<circle class="spark" cx="${f(dot.x + Math.cos(ang) * sp * age)}" cy="${f(dot.y + Math.sin(ang) * sp * age + 3 * E * age * age)}" r="${f(E * .018)}" opacity="${f(1 - age / life)}"/>`;
    }
    const puffs = (jj, dir, x1, y1) => {
      const mouth = { x: jj.head.x + dir * jj.hr * 1.1, y: jj.head.y + jj.hr * .3 };
      for (let k = 0; k < 3; k++) {
        const u = (t * 2.6 + k / 3) % 1;
        fx += `<path class="puff" opacity="${f(.8 * (1 - u))}" d="M${P(lerp(mouth.x, x1, u), lerp(mouth.y, y1, u) + (k - 1) * E * .03)} l${f(dir * E * .07)},0"/>`;
      }
    };
    if (t > T.blow + .3 && t < T.catch) puffs(jb, -1, dot.x + E * .05, dot.y - E * .02);
    if (t > T.blowA && t < T.out + .05) puffs(ja, 1, cx - E * .02, by - E * .27);
    const drop = prog(t, T.catch, T.catch + .5);
    if (stickIn > 0 && drop < 1) {
      if (stickIn < 1) { const u = ease(stickIn), b0 = { x: lerp(xA0 - h * .12, foot.x, u), y: lerp(A.y - h * .3, foot.y, u) }; back += `<path class="stick" opacity="${f(stickIn)}" d="M${P(b0.x, b0.y)} l${f(-len * .4 * (1 - u))},${f(-len)}"/>`; }
      else { const dx = -drop * E * .3, dy = drop * drop * E * .6; back += `<path class="stick" opacity="${f(1 - drop)}" d="M${P(foot.x + dx, foot.y + dy)} L${P(top.x + dx - drop * E * .2, top.y + dy + drop * E * .15)}"/>`; }
    }

    /* ----- the light on the dot: fire → diya → candle → lantern → bulb → switch ----- */
    let light = "", glow = 0, gy = dot.y - E * .22;
    const grow = ease(clamp((t - T.catch) / .8));
    const heat = clamp(prog(t, T.sparks, T.catch) * .6 + grow);
    const fireOp = t < T.catch ? 0 : 1 - prog(t, T.diya, T.diya + .3);
    const dotOp = 1 - prog(t, T.diya, T.diya + .3);
    if (dotOp > 0) light += `<circle class="dot" cx="${f(cx)}" cy="${f(dot.y)}" r="${f(dot.r)}" style="fill:rgb(255,${Math.round(255 - 120 * heat)},${Math.round(255 - 200 * heat)})" opacity="${f(dotOp)}"/>`;
    if (fireOp > 0) {
      const logs = ease(prog(t, T.laugh, T.laugh + .4));      // a couple of little logs appear under it
      light += `<g opacity="${f(fireOp)}"><path class="log" opacity="${f(logs)}" stroke-width="${f(E * .03)}" d="M${P(cx - E * .09, by + E * .005)} L${P(cx + E * .07, by - E * .035)} M${P(cx - E * .07, by - E * .035)} L${P(cx + E * .09, by + E * .005)}"/>${flame(t, cx, dot.y + dot.r * .3, E * (.06 + .3 * grow))}</g>`;
      glow = Math.max(glow, grow * fireOp);
    }
    // the diya: appears on the dot, then lifted by A
    const diyaOp = prog(t, T.diya, T.diya + .3);
    if (diyaOp > 0 && !carryA && t < T.backA) { light += at(cx, by, diyaOp * (1 - prog(t, T.backA - .3, T.backA)), popIn(t, T.diya).s, diya(t, cx - E * .02, by, E, 1, 1)); glow = Math.max(glow, diyaOp * .7); }
    // the candle that forms on the dot
    const cOp = prog(t, T.candle, T.candle + .35) * (1 - prog(t, T.lantern, T.lantern + .3));
    const cLit = prog(t, T.cLit - .1, T.cLit + .1) * (1 - prog(t, T.out - .1, T.out + .05));
    if (cOp > 0) { light += at(cx, by, cOp, popIn(t, T.candle).s, candle(t, cx, by, E, cLit)); glow = Math.max(glow, cLit * .8); }
    // the lantern
    const lOp = prog(t, T.lantern, T.lantern + .35);
    if (lOp > 0 && !carryA && t < T.leaveA) { light += at(cx, by, lOp * (1 - prog(t, T.leaveA - .3, T.leaveA)), popIn(t, T.lantern).s, lantern(t, cx, by, E, .85)); glow = Math.max(glow, lOp * .85); }
    // the bulb
    const bOp = prog(t, T.bulb, T.bulb + .35);
    if (bOp > 0 && !carryB && t < T.leaveB) { light += at(cx, by, bOp * (1 - prog(t, T.leaveB - .3, T.leaveB)), popIn(t, T.bulb).s, bulb(cx + E * .02, by, E, 1, prog(t, T.bulb + .2, T.bulb + .5))); glow = Math.max(glow, bOp); }
    if (glow > 0) light = `<circle class="glow" cx="${f(cx)}" cy="${f(gy)}" r="${f(E * (.3 + .02 * Math.sin(t * 9)))}" opacity="${f(glow * .75)}"/>` + light;

    // things in their hands
    const held = (c, j, dir, op) => {
      if (!c) return "";
      const w = j.w1;
      if (c.kind === "diya") return at(w.x, w.y, (c.op ?? 1) * op, 1, `<circle class="glow" cx="${f(w.x)}" cy="${f(w.y - E * .1)}" r="${f(E * .13)}" opacity="${f(c.lit * .5)}"/>` + diya(t, w.x - dir * E * .02, w.y + E * .015, E, c.lit, dir > 0 ? 6 : 7));
      if (c.kind === "lantern") return at(w.x, w.y, op, 1, `<circle class="glow" cx="${f(w.x)}" cy="${f(w.y + E * .2)}" r="${f(E * .2)}" opacity=".55"/>` + lantern(t, w.x, w.y + E * .43 * .85, E, .85));
      if (c.kind === "bulb") return at(w.x, w.y, op, 1, bulb(w.x, w.y + E * .04, E, .65, 1));
      return "";
    };

    // the switch (a real button sits over it once the scene ends)
    const sw = popIn(t, T.sw);
    if (!full && !done) setLights(t >= T.sFlip);
    placeSwitch(sw.op, sw.s, t >= T.end);

    // their books (drawn here so they can move between hands and lap)
    const st = study(t), bk = popIn(t, T.books || 99);
    if (st > 0 || bk.op > 0) {
      const w = waveNow(), c = cheerNow(), away = Math.max(w, c);
      const lapOf = (j, dir) => ({ x: j.hip.x + dir * h * .17, y: j.hip.y - h * .05 });
      // A's book: up in her hands while reading, on her lap when she waves
      const mid = { x: (ja.w1.x + ja.w2.x) / 2 + h * .02, y: (ja.w1.y + ja.w2.y) / 2 - h * .02 }, la = lapOf(ja, 1);
      const bc = { x: lerp(mid.x, la.x, away), y: lerp(mid.y, la.y, away) }, bw = h * .16, bh = h * .11;
      fx += at(bc.x, bc.y, bk.op, bk.s, `<g class="book" transform="translate(${f(bc.x)},${f(bc.y)}) rotate(${f(lerp(-14, -4, away))})"><path d="M0,${f(bh * .1)} L${f(-bw / 2)},${f(-bh * .05)} L${f(-bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/><path d="M0,${f(bh * .1)} L${f(bw / 2)},${f(-bh * .05)} L${f(bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/></g>`);
      // B's notebook on her lap, pencil in her hand
      const lb = lapOf(jb, -1);
      fx += at(lb.x, lb.y, bk.op, bk.s, `<path class="notebook" d="M${P(lb.x - h * .1, lb.y)} L${P(lb.x + h * .08, lb.y)} L${P(lb.x + h * .07, lb.y - h * .035)} L${P(lb.x - h * .11, lb.y - h * .035)} Z"/>`);
      if (away < .95) fx += `<path class="pencil" opacity="${f(bk.op * (1 - away))}" stroke-width="${f(Math.max(1, h * .045))}" d="M${P(jb.w1.x, jb.w1.y)} l${f(h * .02)},${f(-h * .09)}"/>`;
    }

    scene.innerHTML = back + light + props +
      Fig.render(ja, { hair: "pony", op: opA, knock: true }) + held(carryA, ja, 1, opA) +
      Fig.render(jb, { hair: "bun", op: opB, knock: true }) + held(carryB, jb, -1, opB) + fx;
  }

  /* ---------- 8. the light switch ---------- */
  const h1 = sig.closest("h1");
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "light-switch";
  btn.setAttribute("aria-label", "Light switch");
  btn.innerHTML = '<span class="plate" aria-hidden="true"><span class="rocker"></span></span>';
  h1.append(btn);
  // a pendant bulb hangs over the i on a thin cord; the switch turns it on (style.css .pendant)
  const pend = document.createElement("div");
  pend.className = "pendant"; pend.setAttribute("aria-hidden", "true");
  pend.innerHTML = '<span class="cord"></span><span class="halo"></span><svg viewBox="-11 0 22 30"><rect class="cap" x="-3.2" y="0" width="6.4" height="5" rx="1"/><path class="glass" d="M-3 5 C-3 9 -9 11 -9 18 A9 9 0 0 0 9 18 C9 11 3 9 3 5 Z"/><path class="wire" d="M-2.2 9 L-2.2 15 Q0 19 2.2 15 L2.2 9"/></svg>';
  (h1.offsetParent || document.body).prepend(pend);
  const store = { get: () => { try { const v = localStorage.getItem("lights"); return v === null ? null : v === "on"; } catch { return null; } }, set: v => { try { localStorage.setItem("lights", v ? "on" : "off"); } catch {} } };
  const setLights = on => { document.body.classList.toggle("lights-on", on); btn.setAttribute("aria-pressed", on); };
  setLights(!!store.get());
  h1.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hoverOn = true; });
  h1.addEventListener("pointerleave", () => { hoverOn = false; });
  h1.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") tapUntil = performance.now() + 2200; });
  let clicks = [];
  btn.addEventListener("click", () => {
    const on = !document.body.classList.contains("lights-on"); setLights(on); store.set(on);
    cheerAt = performance.now();
    // a little secret: flick it three times quickly and they come back for the whole story
    const now = performance.now(); clicks = clicks.filter(c => now - c < 1200).concat(now);
    if (clicks.length >= 3 && !calm()) { clicks = []; play(true); }
  });
  function placeSwitch(op, scale, ready) {
    const E = G.E, w = E * .2, hh = E * .3;
    Object.assign(btn.style, { width: w + "px", height: hh + "px", left: (G.sigX + G.dot.x - w / 2) + "px", top: (G.sigY + G.dot.y + G.dot.r - hh) + "px", opacity: op, transform: `scale(${scale})`, visibility: op > 0 ? "visible" : "hidden" });
    btn.disabled = !ready; btn.tabIndex = ready ? 0 : -1;
    // the warm light spreads from the switch
    document.documentElement.style.setProperty("--lamp-x", (h1.offsetLeft + G.sigX + G.dot.x) + "px");
    // the bulb hangs in the gap above the line of small caps, so it never covers text
    const kick = h1.previousElementSibling, gapTop = kick ? kick.offsetTop : h1.offsetTop;
    pend.style.setProperty("--bulb-y", Math.max(40, gapTop - 40) + "px");
    const nav = document.querySelector("nav"); if (nav) pend.style.setProperty("--nav-bottom", (nav.getBoundingClientRect().bottom - pend.parentElement.getBoundingClientRect().top + 4) + "px");
  }

  /* ---------- 9. playback ---------- */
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
    if (!full) {
      setLights(store.get() ?? true);              // the story ends with the light on, unless they've turned it off before
      if (!calm()) { const i0 = performance.now(); const idle = now => { if (!done || full || !G || calm()) return; hoverV += ((hoverOn || now < tapUntil ? 1 : 0) - hoverV) * .12; frame(T.end + ((now - i0) / 1000) % 60); raf = requestAnimationFrame(idle); }; raf = requestAnimationFrame(idle); }
    }
    try { sessionStorage.setItem("cave-seen", "1"); } catch {}
  }
  function play(long = false) {
    full = long; T = long ? FULL : SHORT;
    G = measure();
    if (!G) return;
    done = false; svg.classList.remove("done");
    cancelAnimationFrame(raf);
    t0 = performance.now();
    raf = requestAnimationFrame(tick);
  }
  addEventListener("resize", () => { const g = measure(); if (!g) return; G = g; if (done) frame(T.end); });
  const hidden = () => document.documentElement.classList.contains("no-figs");
  document.addEventListener("a11y:change", () => { if ((calm() || hidden()) && !done && G) finish(); });

  let seen = false; try { seen = sessionStorage.getItem("cave-seen") === "1"; } catch {}
  const params = new URLSearchParams(location.search);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    G = measure();
    if (!G) return;
    if (params.get("cave") === "full") { full = true; T = FULL; }
    if (params.has("cave-t")) { frame(+params.get("cave-t")); window.caveFrame = frame; window.caveG = () => G; return; }
    if (calm() || hidden() || (seen && !params.has("cave"))) finish();
    else play(full);
  });
})();
