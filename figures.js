/* =========================================================================
   figures.js — the little white people that live around the site.

   Fig.joints(pose)  -> where every joint is for a pose
   Fig.render(j, o)  -> SVG for those joints (slim white lines, small head, dress)
   Fig.mix(j1, j2, u)-> blend two sets of joints (for smooth pose changes)

   A pose: { x, y, h, dir, anchor, lean, nod, l1, l2, a1, a2, seat }
     x, y    where they touch the ground (feet, or bottom if anchor: "hip")
     h       standing height in px
     dir     1 faces right, -1 faces left
     l1, l2  legs  [thigh angle, knee bend]   (1 = near leg, 2 = far leg)
     a1, a2  arms  [shoulder angle, elbow bend] or { to: {x, y} } to reach a point
     angles are degrees: 0 points straight down, 90 points the way they face

   At the bottom: the reader sitting on the "L" of iLearn. She is a static
   drawing with a small CSS idle motion, so "reduce motion" stops it.
   ========================================================================= */
(() => {
  const rad = d => d * Math.PI / 180;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const f = v => Math.round(v * 100) / 100;

  function joints(p) {
    const h = p.h, d = p.dir || 1;
    const L = { th: .22 * h, sh: .21 * h, to: .27 * h, hr: .15 * h, ua: .16 * h, fa: .15 * h, ft: .075 * h, hd: .06 * h, nk: .025 * h };
    if (p.build) for (const k in p.build) L[k] = p.build[k] * h;                 // other proportions (the swimmers)
    // a leg: hip -> knee -> ankle -> toe. The foot sits square to the shin; pt (0..1) points the toes
    const leg = ([a, k], pt = 0) => {
      const kx = Math.sin(rad(a)) * L.th, ky = Math.cos(rad(a)) * L.th;
      const fx = kx + Math.sin(rad(a - k)) * L.sh, fy = ky + Math.cos(rad(a - k)) * L.sh, ta = rad(a - k + 90 * (1 - pt) - 10 * pt);
      return { kx, ky, fx, fy, tx: fx + Math.sin(ta) * L.ft, ty: fy + Math.cos(ta) * L.ft };
    };
    const g1 = leg(p.l1 || [3, 4], p.t1 || 0), g2 = leg(p.l2 || [-3, 4], p.t2 || 0);
    const hipY = p.anchor === "hip" ? p.y - (p.seat ?? .1 * h) : p.y - Math.max(g1.fy, g2.fy, g1.ky, g2.ky, ...(p.build ? [g1.fy + .02 * h, g2.fy + .02 * h, g1.ty + .01 * h, g2.ty + .01 * h] : []));
    const hip = { x: p.x, y: hipY - (p.bob || 0) };
    // a two-piece spine: pelvis to waist leans by `lean`; the chest bends a further `curl` at the waist
    // (positive curls forward over the belly, negative arches back)
    const lean = rad(p.lean || 0), up = lean + rad(p.curl || 0);
    const waist = { x: hip.x + Math.sin(lean) * L.to * .42 * d, y: hip.y - Math.cos(lean) * L.to * .42 };
    const neck = { x: waist.x + Math.sin(up) * L.to * .58 * d, y: waist.y - Math.cos(up) * L.to * .58 };
    const sh = { x: waist.x + Math.sin(up) * L.to * .44 * d, y: waist.y - Math.cos(up) * L.to * .44 };
    const hl = up + rad(p.nod || 0);
    const head = { x: neck.x + Math.sin(hl) * (L.hr + L.nk) * d, y: neck.y - Math.cos(hl) * (L.hr + L.nk) };
    const arm = a => {
      if (a && a.to) {                                  // reach for a point (2-bone IK)
        const dx = a.to.x - sh.x, dy = a.to.y - sh.y, D = Math.max(.01, Math.min(Math.hypot(dx, dy), L.ua + L.fa - .01));
        const base = Math.atan2(dy, dx), c = (L.ua ** 2 + D ** 2 - L.fa ** 2) / (2 * L.ua * D);
        const ang = base + Math.acos(clamp(c, -1, 1)) * d * (a.flip ? -1 : 1);
        const e = { x: sh.x + Math.cos(ang) * L.ua, y: sh.y + Math.sin(ang) * L.ua }, w = { x: sh.x + Math.cos(base) * D, y: sh.y + Math.sin(base) * D };
        const fa = Math.atan2(w.y - e.y, w.x - e.x) + rad(a.hand ?? 15) * d;
        return { e, w, n: { x: w.x + Math.cos(fa) * L.hd, y: w.y + Math.sin(fa) * L.hd } };
      }
      // a hand on the end of the forearm, flexed a little (a[2], degrees; default 15) so the wrist reads
      const [s, e, hf = 15] = a || [8, 10];
      const el = { x: sh.x + Math.sin(rad(s)) * L.ua * d, y: sh.y + Math.cos(rad(s)) * L.ua };
      const w = { x: el.x + Math.sin(rad(s + e)) * L.fa * d, y: el.y + Math.cos(rad(s + e)) * L.fa };
      return { e: el, w, n: { x: w.x + Math.sin(rad(s + e + hf)) * L.hd * d, y: w.y + Math.cos(rad(s + e + hf)) * L.hd } };
    };
    const A1 = arm(p.a1), A2 = arm(p.a2);
    const pt = (g) => ({ k: { x: hip.x + g.kx * d, y: hip.y + g.ky }, f: { x: hip.x + g.fx * d, y: hip.y + g.fy }, t: { x: hip.x + g.tx * d, y: hip.y + g.ty } });
    const G1 = pt(g1), G2 = pt(g2);
    return { h, d, hip, waist, neck, sh, head, hr: L.hr, k1: G1.k, f1: G1.f, t1: G1.t, k2: G2.k, f2: G2.f, t2: G2.t, e1: A1.e, w1: A1.w, n1: A1.n, e2: A2.e, w2: A2.w, n2: A2.n };
  }

  function mix(a, b, u) {
    const o = { ...b };
    for (const k in a) if (a[k] && typeof a[k] === "object" && "x" in a[k]) o[k] = { x: a[k].x + (b[k].x - a[k].x) * u, y: a[k].y + (b[k].y - a[k].y) * u };
    o.d = u < .5 ? a.d : b.d;
    return o;
  }

  // o: { hair: "pony" | "bun", book, hammer, brush, beam, op, knock }
  //   knock: draw a thin halo in the page colour first, so she reads on top of letters
  // minimal style: thin white lines, a small round head, a simple A-line dress
  function render(j, o = {}) {
    const h = j.h, d = j.d, P = p => `${f(p.x)},${f(p.y)}`;
    const lw = Math.max(1.2, h * .07);
    const line = pts => `M${pts.map(P).join(" L")}`;
    // dress: from the shoulders, flaring out to just above the knees
    const ux = (j.neck.x - j.hip.x), uy = (j.neck.y - j.hip.y), ul = Math.hypot(ux, uy) || 1;
    const nx = -uy / ul, ny = ux / ul;                  // across the body
    const at = (k, m) => P({ x: j.hip.x + ux / ul * k * h + nx * m * h, y: j.hip.y + uy / ul * k * h + ny * m * h });
    // o.skirt (-1..1) lets the hem trail behind when she moves, o.flare opens it a little
    const sk = (o.skirt || 0) * .035, fl = 1 + (o.flare || 0) * .25;
    let dress = `M${at(.25, -.035)} L${at(.25, .035)} L${at(-.13, .095 * fl + sk)} Q${at(-.15 - (o.flare || 0) * .01, sk)} ${at(-.13, -.095 * fl + sk)} Z`;
    if (j.waist) {
      // bodice follows the chest (waist -> shoulders), skirt follows the pelvis (hip -> waist), so the dress bends with her
      const dir = (a, b) => { const x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
      const U = dir(j.waist, j.sh), D = dir(j.hip, j.waist), nU = { x: -U.y, y: U.x }, nD = { x: -D.y, y: D.x };
      const pt = (o0, dv, nv, k, m) => P({ x: o0.x + dv.x * k * h + nv.x * m * h, y: o0.y + dv.y * k * h + nv.y * m * h });
      dress = `M${pt(j.sh, U, nU, 0, -.035)} L${pt(j.sh, U, nU, 0, .035)} L${pt(j.waist, U, nU, 0, .04)} L${pt(j.hip, D, nD, -.13, .095 * fl + sk)} Q${pt(j.hip, D, nD, -.15 - (o.flare || 0) * .01, sk)} ${pt(j.hip, D, nD, -.13, -.095 * fl + sk)} L${pt(j.waist, U, nU, 0, -.04)} Z`;
    }
    const r = j.hr * .72, hx = j.head.x, hy = j.head.y;
    let hair = "";
    if (o.hair === "pony") {
      // o.wind (0..1) streams the ponytail out behind her, fluttering (o.windT is the clock)
      const w = o.wind || 0, fl = w * Math.sin((o.windT || 0) * 24) * r * .35, fl2 = w * Math.sin((o.windT || 0) * 31 + 1) * r * .25;
      // o.swing (radians) swings the ponytail: positive lifts it out behind her (inertia when she moves or turns)
      const th = (o.swing || 0) * d, cs = Math.cos(th), sn = Math.sin(th);
      const rot = (x, y) => [x * cs - y * sn, x * sn + y * cs];
      const [c1x, c1y] = rot(-d * r * (1.1 + .6 * w), r * (.1 - .2 * w) + fl2), [e1x, e1y] = rot(-d * r * (1.05 + 1.1 * w), r * (1.4 - 1.45 * w) + fl);
      hair = `<path class="hair-l" stroke-width="${f(lw * .9)}" d="M${f(hx - d * r * .7)},${f(hy - r * .55)} q${f(c1x)},${f(c1y)} ${f(e1x)},${f(e1y)}"/>`;
    }
    if (o.hair === "bun") { const bs = (o.swing || 0) * .25; hair = `<circle class="hair" cx="${f(hx - d * r * (.78 + bs))}" cy="${f(hy - r * (.78 - bs * .5))}" r="${f(r * .5)}"/>`; }
    const A = (sh, e, w, n) => line(n ? [sh, e, w, n] : [sh, e, w]), Lg = (k, ft, t) => line(t ? [j.hip, k, ft, t] : [j.hip, k, ft]);
    let s = `<path class="limb" stroke-width="${f(lw)}" stroke-linejoin="round" d="${A(j.sh, j.e2, j.w2, j.n2)} ${Lg(j.k1, j.f1, j.t1)} ${Lg(j.k2, j.f2, j.t2)}"/>`;
    if (j.waist) s += `<path class="limb" stroke-width="${f(lw * 1.3)}" stroke-linejoin="round" d="${line([j.hip, j.waist, j.sh])}"/>`;
    s += `<path class="dress" d="${dress}"/>`;
    s += `<path class="limb" stroke-width="${f(lw)}" stroke-linejoin="round" d="${A(j.sh, j.e1, j.w1, j.n1)}"/>`;
    s += hair + `<circle class="head" cx="${f(hx)}" cy="${f(hy)}" r="${f(r)}"/>`;
    if (o.book) {                                        // small open book held in front
      const c = { x: (j.w1.x + j.w2.x) / 2 + d * h * .02, y: (j.w1.y + j.w2.y) / 2 - h * .02 }, bw = h * .15, bh = h * .1;
      s += `<g transform="translate(${f(c.x)},${f(c.y)}) rotate(${f((-14 + (o.bookTilt || 0)) * d)})"><g class="book"><path d="M0,${f(bh * .1)} L${f(-bw / 2)},${f(-bh * .05)} L${f(-bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/><path d="M0,${f(bh * .1)} L${f(bw / 2)},${f(-bh * .05)} L${f(bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/></g></g>`;
    }
    if (o.hammer) {                                      // small hammer in the near hand
      const a = Math.atan2(j.w1.y - j.e1.y, j.w1.x - j.e1.x) + (o.hammer.tilt || 0), L1 = h * .16;
      const tip = { x: j.w1.x + Math.cos(a) * L1, y: j.w1.y + Math.sin(a) * L1 };
      const px = -Math.sin(a) * h * .045, py = Math.cos(a) * h * .045;
      s += `<path class="tool" stroke-width="${f(lw * .7)}" d="M${P(j.w1)} L${P(tip)}"/><path class="tool-head" stroke-width="${f(lw * 1.5)}" d="M${f(tip.x - px)},${f(tip.y - py)} L${f(tip.x + px)},${f(tip.y + py)}"/>`;
    }
    if (o.brush) {                                       // long paint brush; o.brush = {x, y} of the bristles
      s += `<path class="tool" stroke-width="${f(lw * .7)}" d="M${P(j.w1)} L${P(o.brush)}"/><circle class="paint" cx="${f(o.brush.x)}" cy="${f(o.brush.y)}" r="${f(h * .045)}"/>`;
    }
    if (o.fan) {                                         // little handheld fan in the near hand, blades spinning (o.fan.t)
      const c = { x: j.w1.x - d * h * .02, y: j.w1.y - h * .1 }, R = h * .075;
      let bl = "";
      for (let k = 0; k < 3; k++) { const a = (o.fan.t || 0) * 40 + k * 2.094; bl += `M${P(c)} L${f(c.x + Math.cos(a) * R * .85)},${f(c.y + Math.sin(a) * R * .85)} `; }
      s += `<path class="tool" stroke-width="${f(lw * .8)}" d="M${P(j.w1)} L${f(c.x)},${f(c.y + R)}"/><circle class="fan-cage" stroke-width="${f(lw * .6)}" cx="${f(c.x)}" cy="${f(c.y)}" r="${f(R)}"/><path class="fan-blade" stroke-width="${f(lw * .9)}" d="${bl}"/>`;
    }
    if (o.palette) {                                     // paint palette in the far hand
      const c = { x: j.w2.x + d * h * .02, y: j.w2.y - h * .01 }, R = h * .07;
      s += `<ellipse class="palette" cx="${f(c.x)}" cy="${f(c.y)}" rx="${f(R)}" ry="${f(R * .55)}"/>` +
        ["#ff8a8a", "#ffd36b", "#7fd1a8", "#8ab4ff"].map((col, k) => `<circle cx="${f(c.x + (k - 1.5) * R * .42)}" cy="${f(c.y - R * .12)}" r="${f(R * .14)}" fill="${col}"/>`).join("");
    }
    const body = `<g class="fig" opacity="${f(o.op ?? 1)}">${s}</g>`;
    return o.knock ? `<g class="fig-ko" opacity="${f(o.op ?? 1)}" filter="url(#fig-ko)">${s}</g>` + body : body;
  }

  // filter for the knockout halo (put once in each svg's <defs>)
  const KO = `<filter id="fig-ko" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d"/><feFlood class="ko-color" result="c"/><feComposite in="c" in2="d" operator="in"/></filter>`;

  window.Fig = { joints, render, mix, draw: (p, o) => render(joints(p), o), KO };


  /* ===================== figures on the page titles =====================
     iLearn   : she sits on the foot of the "L", reading, swinging her feet
     projects : she builds the "t" like a skyscraper, floor by floor
     art      : the title starts blank and she paints it in
     projects and art play once per visit (per tab); reduce motion shows the
     finished title straight away. ?fig-t=3 freezes one moment for checking. */
  function decorate() {
    const t = document.querySelector(".page-title");
    if (!t || t.classList.contains("has-chars")) return;   // chars.js draws this one
    const word = t.textContent.trim();
    const kind = { ilearn: "read", projects: "build", art: "paint" }[word.toLowerCase()];
    if (!kind) return;
    t.setAttribute("aria-label", word);
    t.classList.add("has-fig", "fig-" + kind);
    const at = kind === "read" ? word.indexOf("L") : kind === "build" ? word.lastIndexOf("t") : 0;
    const len = kind === "paint" ? word.length : 1;
    t.textContent = "";
    const ink = document.createElement("span");
    ink.className = "ink"; ink.setAttribute("aria-hidden", "true"); ink.textContent = word.slice(at, at + len);
    const pre = document.createElement("span"); pre.setAttribute("aria-hidden", "true"); pre.textContent = word.slice(0, at);
    const post = document.createElement("span"); post.setAttribute("aria-hidden", "true"); post.textContent = word.slice(at + len);
    const mark = document.createElement("span"); mark.className = "base-mark";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "deco"); svg.setAttribute("aria-hidden", "true");
    t.append(pre, ink, post, mark, svg);

    const ctx = document.createElement("canvas").getContext("2d");
    let SL = 0;
    const ease = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
    const prog = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
    let g;
    function measure() {
      const cs = getComputedStyle(t), E = parseFloat(cs.fontSize);
      SL = cs.fontStyle === "normal" ? 0 : Math.tan(13 * Math.PI / 180);
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${E}px ${cs.fontFamily}`;
      const asc = c => ctx.measureText(c).actualBoundingBoxAscent;
      g = { E, base: mark.offsetTop, xh: asc("x"), h: E * (window.CharPaint ? .8 : .78), ink: { x: ink.offsetLeft, w: ink.offsetWidth }, preW: pre.offsetWidth, tAsc: asc("t"), wordW: pre.offsetWidth + ink.offsetWidth + post.offsetWidth, wordEnd: post.offsetLeft + post.offsetWidth };
    }
    const J = joints, M = mix;
    const walk = ph => { const s = Math.sin(ph), c = Math.cos(ph); return { l1: [24 * s, 6 + 34 * Math.max(0, c) ** 1.4], l2: [-24 * s, 6 + 34 * Math.max(0, -c) ** 1.4], a1: [-18 * s, 18], a2: [18 * s, 18], lean: 4 }; };
    const STAND = { l1: [3, 3], l2: [-3, 3], a1: [6, 10], a2: [-5, 8] };
    const HOP = { l1: [45, 80], l2: [20, 70], a1: [-20, 30], a2: [-30, 30], lean: 6 };
    const KO = { knock: true };
    // preisha's coloured girl (chars.js) when it's loaded, the old line figure otherwise
    let NOW = 0;
    const R = (j, o) => window.CharPaint ? window.CharPaint(j, o, kind, NOW) : render(j, o);

    /* ----- iLearn: reading on the foot of the L ----- */
    function read(time) {
      const { E, base, xh } = g, h = g.h * 1.05;
      // sits on the end of the word (the n), feet hanging past it, so no letter is covered
      const x = g.wordEnd - E * .24 + SL * xh, y = base - xh * .95;
      const s1 = 20 * Math.sin(time * 2.4), s2 = 20 * Math.sin(time * 2.4 + 2.1);
      const glance = Math.max(0, Math.sin((time % 9) / 9 * Math.PI * 2 - 4.6)) ** 3;   // looks up from the book now and then
      // seen from the side: she holds the book up in front of her face, its pages toward her, and reads it in profile.
      // Every 2.8s she turns a page: it lifts off the book toward her, we see its face as it stands up, and it folds over.
      const PER = 2.8, ph = time % PER, flip = ph > PER - .9 ? (ph - (PER - .9)) / .9 : 0, ease = flip * flip * (3 - 2 * flip), sw = Math.sin(Math.PI * ease);
      const p = { x, y, h, dir: 1, anchor: "hip", seat: h * .04, lean: 8, nod: lerp(30, 4, glance) + sw * 4, l1: [84, 84 - s1 * .3], l2: [80, 80 - s2 * .3] };
      const j0 = J(p);
      // the open book rests on her thighs, its far edge tipped up toward her; a turning page stands up out of it and lies back down
      const th = { x: j0.k1.x - j0.hip.x, y: j0.k1.y - j0.hip.y }, tl = Math.hypot(th.x, th.y), ang = Math.atan2(th.y, th.x) - 28 * Math.PI / 180;
      const bh = h * .2, bw = h * .15, bu = { x: Math.cos(ang), y: Math.sin(ang) };
      const base0 = { x: j0.hip.x + th.x / tl * h * .07, y: j0.hip.y + th.y / tl * h * .07 - h * .035 };
      const bc = { x: base0.x + bu.x * bh * .5, y: base0.y + bu.y * bh * .5 - glance * h * .01 };
      const at = k => ({ x: bc.x + bu.x * bh * k, y: bc.y + bu.y * bh * k });
      const up = { x: bu.y, y: -bu.x };
      const tip = { x: at(.25).x + up.x * bw * sw, y: at(.25).y + up.y * bw * sw };
      p.a2 = { to: at(-.3) };
      p.a1 = { to: flip ? tip : at(.42) };
      return R(J(p), { ...KO, hair: "bun", book: true, flip: ease, bookC: bc, bookU: bu, bookW: bw, bookH: bh, profile: true });
    }

    /* ----- projects: building the t ----- */
    const FLOORS = 6, B = { walk: 1.3, down: 1.6, tool: 1.9, floor: .4, hopS: 4.3, beam: 4.7, glyph: 5.3, pose: 5.9, end: 6.4 };
    function build(time) {
      const { E, base, h, xh, tAsc, ink: T } = g;
      const sw = E * .1, sx = T.x + T.w * .36, H = tAsc;
      const fh = H / FLOORS;
      const k = clamp((time - B.tool) / B.floor, 0, FLOORS);             // floors built so far (fractional)
      const done = Math.floor(k), part = k - done;
      const pop = done < FLOORS ? (part > .66 ? ease((part - .66) / .34) : 0) : 0;
      const top = (done + pop) * fh;                                     // tower height right now
      const topX = sx + SL * top;
      const sTop = base, sX = g.wordEnd + E * .16;                       // stands just past the end of the word
      const cX = T.x - E * .1 + SL * xh;                                 // standing spot on the letter before
      let j, o = { ...KO, hair: "pony" };
      const base0 = { h, dir: 1, ...STAND };
      if (time < B.walk) {
        const x = lerp(SL * xh, cX, ease(time / B.walk));
        j = J({ ...base0, x, y: base - xh, ...walk(Math.PI * x / (h * .34)) });
      } else if (time < B.down) {
        const u = prog(time, B.walk, B.down);
        const at = { x: lerp(cX, sx, u), y: lerp(base - xh, base, u) - h * .35 * 4 * u * (1 - u) };
        j = M(J({ ...base0, ...at }), J({ ...base0, ...at, ...HOP }), Math.sin(Math.PI * u));   // tucks mid-air, lands softly
      } else if (time < B.hopS) {
        const swing = done < FLOORS ? part : 1;
        const up = swing < .45 ? ease(swing / .45) : swing < .68 ? 1 - ease((swing - .45) / .23) : 0;
        const crouch = (.6 + .4 * Math.min(1, up + (swing > .68 ? .4 : 0))) * ease(prog(time, B.tool - .3, B.tool));
        const fx = topX, fy = base - top;
        const hand = { x: fx + h * .12, y: fy - h * (.05 + .5 * up) };
        const pose = { ...base0, x: fx, y: fy, lean: 26 * crouch, nod: 20 * crouch, l1: [36 * crouch, 72 * crouch], l2: [8 * crouch, 60 * crouch], a2: [-30 * crouch, 30] };
        j = M(J({ ...pose, a1: [6, 10] }), J({ ...pose, a1: { to: hand } }), ease(prog(time, B.tool - .3, B.tool)));
        if (time > B.tool - .2) o.hammer = { tilt: -.4 - up * .8 };
      } else if (time < B.beam) {
        const u = prog(time, B.hopS, B.beam);
        const at = { x: lerp(topX, sX, u), y: lerp(base - H, sTop, u) - h * .3 * 4 * u * (1 - u) };
        const r = J({ ...base0, ...at }), l = J({ ...base0, ...at, dir: -1 });       // turns around in the air
        j = M(M(r, l, ease(prog(u, .3, .7))), J({ ...base0, ...at, dir: u > .5 ? -1 : 1, ...HOP }), Math.sin(Math.PI * u) * .9);
      } else {
        // lays the crossbar in, then leans on her finished t
        const beamPose = u => {
          const crouch = Math.sin(u * Math.PI);
          return J({ ...base0, dir: -1, x: sX, y: sTop, lean: 30 * crouch, nod: 18 * (1 - u * .5), l1: [36 * crouch, 70 * crouch], l2: [8 * crouch, 60 * crouch], a1: { to: { x: sX - h * .22, y: sTop - h * (.35 - .3 * crouch) } }, a2: { to: { x: sX - h * .14, y: sTop - h * (.32 - .28 * crouch) } } });
        };
        const stand = J({ ...base0, dir: -1, x: sX, y: sTop });
        if (time < B.glyph) j = M(stand, beamPose(prog(time, B.beam, B.glyph)), ease(prog(time, B.beam, B.beam + .2)));
        else {
          const lean = J({ ...base0, dir: -1, x: sX, y: sTop, lean: -4, nod: -6, l1: [10, 4], l2: [-14, 6], a1: { to: { x: g.wordEnd + E * .01, y: base - xh * .9 } }, a2: { to: { x: stand.hip.x + h * .07, y: stand.hip.y - h * .02 }, flip: true } });
          j = M(beamPose(1), lean, ease(prog(time, B.glyph + .2, B.end)));
          if (time > B.end) {
            // done building: she wipes her brow once, then pulls out a little fan and cools off for good, hair blowing
            const u = time - B.end;
            const wipe = J({ ...base0, dir: -1, x: sX, y: sTop, nod: -8, lean: -3, a1: { to: { x: stand.head.x - h * .03, y: stand.head.y - stand.hr * .3 } }, a2: [-8, 10] });
            const fanPose = J({ ...base0, dir: -1, x: sX, y: sTop, nod: -4, lean: -5, l1: [10, 4], l2: [-14, 6], a1: { to: { x: stand.head.x - h * .2, y: stand.head.y + h * .14 + Math.sin(u * 1.3) * h * .015 } }, a2: { to: { x: stand.hip.x + h * .07, y: stand.hip.y - h * .02 }, flip: true } });
            const kW = ease(prog(u, .2, .6)) * (1 - ease(prog(u, 1.4, 1.8))), kF = ease(prog(u, 1.6, 2.1));
            j = M(M(j, wipe, kW), fanPose, kF);
            if (kF > .3) { o.fan = { t: u }; o.wind = ease(prog(u, 2.0, 2.6)); o.windT = u; }
          }
        }
      }
      // the tower (a skewed column with floor lines), then the crossbar, then it turns into the real t
      const gl = ease(prog(time, B.glyph, B.pose));
      ink.style.opacity = gl;
      let tw = "";
      if (top > 0 && gl < 1) {
        const P = (x, y) => `${f(x)},${f(y)}`;
        tw += `<path class="tower" d="M${P(sx - sw / 2, base)} L${P(sx + sw / 2, base)} L${P(sx + sw / 2 + SL * top, base - top)} L${P(sx - sw / 2 + SL * top, base - top)} Z"/>`;
        let lines = "";
        for (let n = 1; n <= done && n < FLOORS + 1; n++) { const y = base - n * fh + fh * .5; if (n * fh <= top) lines += `M${P(sx - sw * .3 + SL * (base - y), y)} L${P(sx + sw * .3 + SL * (base - y), y)} `; }
        tw += `<path class="floors" d="${lines}"/>`;
        const bu = ease(prog(time, B.beam + .25, B.glyph));
        if (bu > 0) { const y = base - xh, cx = sx + SL * xh, bw = T.w * .42 * bu; tw += `<path class="beam" stroke-width="${f(E * .055)}" d="M${P(cx - bw * .9, y)} L${P(cx + bw * 1.1, y)}"/>`; }
        tw = `<g opacity="${f(1 - gl)}">${tw}</g>`;
      }
      return tw + R(j, o);
    }

    /* ----- art: painting the title in ----- */
    const A = { walk: 1.0, paint: 4.0, back: 4.6, end: 5.4 };
    function paint(time) {
      const { E, base, h, ink: W } = g;
      const x0 = W.x - E * .02, x1 = W.x + W.w + E * .04;
      const u = prog(time, A.walk, A.paint);
      const bx = lerp(x0, x1, u), by = base - E * (.06 + .52 * (.5 + .5 * Math.sin(u * Math.PI * 9 - Math.PI / 2)));
      const edge = time < A.walk ? x0 - E : bx + SL * (base - by) + E * .02;
      ink.style.webkitMaskImage = ink.style.maskImage = time >= A.paint ? "none" : `linear-gradient(90deg, #000 ${f(edge - W.x)}px, transparent ${f(edge - W.x + E * .12)}px)`;
      const reach = h * .3, base0 = { h, dir: 1, y: base, ...STAND };
      let j, o = { ...KO, hair: "pony" };
      const carry = time => {                          // walking in, brush resting on her shoulder
        const x = lerp(x0 - E * .9, x0 - reach, ease(clamp(time / A.walk, 0, 1)));
        const j = J({ ...base0, x, ...walk(Math.PI * x / (h * .34)), a1: [40, -30] });
        return { j, b: { x: j.w1.x + h * .05, y: j.w1.y - h * .22 } };
      };
      const painting = time => {                       // stepping along, brush sweeping up and down
        const u = prog(time, A.walk, A.paint), bx = lerp(x0, x1, u), by = base - E * (.06 + .52 * (.5 + .5 * Math.sin(u * Math.PI * 9 - Math.PI / 2)));
        const x = bx - reach * (.85 + .15 * Math.cos(u * Math.PI * 9));
        return { j: J({ ...base0, x, ...walk(Math.PI * x / (h * .5)), lean: 8, a1: { to: { x: lerp(x, bx, .55), y: lerp(base - h * .55, by, .45) } } }), b: { x: bx, y: by } };
      };
      const mixB = (p, q, k) => ({ j: M(p.j, q.j, k), b: { x: lerp(p.b.x, q.b.x, k), y: lerp(p.b.y, q.b.y, k) } });
      let st;
      if (time < A.walk) st = carry(time);
      else if (time < A.paint) st = mixB(carry(A.walk), painting(time), ease(prog(time, A.walk, A.walk + .35)));
      else {
        // steps back past the word, turns round, and looks at it, hand to her chin
        const v = ease(prog(time, A.paint, A.back));
        const x = lerp(x1 - reach, x1 + E * .35, v), ph = Math.PI * x / (h * .34);
        const wR = J({ ...base0, x, ...(v < 1 ? walk(ph) : STAND) }), wL = J({ ...base0, x, dir: -1, ...(v < 1 ? walk(ph) : STAND) });
        let j = M(wR, wL, ease(prog(v, .45, .85)));
        const think = J({ ...base0, x: x1 + E * .35, dir: -1, nod: -10, lean: -3, a2: { to: { x: x1 + E * .35 - h * .02, y: base - h * .64 } }, a1: [12, 8], l1: [6, 3], l2: [-8, 4] });
        if (time > A.back) j = M(j, think, ease(prog(time, A.back, A.back + .4)));
        const down = { j, b: { x: j.w1.x - j.d * h * .03, y: j.w1.y + h * .2 } };
        st = mixB(painting(A.paint), down, ease(prog(time, A.paint, A.paint + .3)));
        if (time > A.end) {
          // done with the title: she sets up a canvas on an easel and just keeps painting (a happy little landscape)
          const u = time - A.end;
          const xT = x1 + E * .35, cv = { x: x1 + E * 1.45, y: base - E * .62, w: E * .5, h: E * .38 }, xs = cv.x - cv.w / 2 - E * .3;
          const R = [[0, -.28], [-.08, -.02], [0, .3], [.27, .02], [-.3, -.3]];       // where each layer is on the canvas
          const L = [[0, 3], [3, 6.5], [6.5, 9], [9, 13], [13, 15]];               // when each layer gets painted
          const layer = p => { for (let k = 0; k < L.length; k++) if (p < L[k][1]) return k; return 3 + Math.floor(p / 4) % 2; };   // then keeps fussing with the tree and hills
          const bp = u => { const k = layer(u - 2), r = R[k]; return { x: cv.x + r[0] * cv.w + Math.sin(u * 9) * cv.w * .12, y: cv.y + r[1] * cv.h + Math.sin(u * 14) * cv.h * .06 }; };
          const rest = j0 => ({ j: j0, b: { x: j0.w1.x - j0.d * h * .03, y: j0.w1.y + h * .2 } });
          const S = u => {
            if (u < .3) return rest(think);
            if (u < 1.2) { const x = lerp(xT, xs, ease(prog(u, .3, 1.2))); return rest(J({ ...base0, x, ...walk(Math.PI * x / (h * .34)) })); }
            if (u < 1.9) { const e = { x: cv.x - cv.w / 2, y: cv.y }; return rest(J({ ...base0, x: xs, lean: 10, nod: 6, a1: { to: { x: e.x, y: e.y - h * .05 } }, a2: { to: { x: e.x - h * .02, y: e.y + h * .12 } } })); }
            const b = bp(u), j0 = J({ ...base0, x: xs, lean: 6, nod: 4 });
            return { j: J({ ...base0, x: xs, lean: 6, nod: 4, a1: { to: { x: lerp(j0.sh.x, b.x, .55), y: lerp(j0.sh.y, b.y, .55) } }, a2: { to: { x: j0.hip.x + h * .12, y: j0.hip.y - h * .1 } } }), b };
          };
          st = S(u);
          for (const b of [.3, 1.2, 1.9]) if (u >= b && u < b + .25) st = mixB(S(b - 1e-3), st, ease((u - b) / .25));
          if (u > 1.9) o.palette = true;
          // the easel and canvas, and what's on it so far
          const pop = ease(prog(u, 1.2, 1.7));
          if (pop > 0) {
            const P = (x, y) => `${f(x)},${f(y)}`, l = cv.x - cv.w / 2, t = cv.y - cv.h / 2, p = u - 2, rv = k => clamp((p - L[k][0]) / (L[k][1] - L[k][0]), 0, 1);
            let c = `<path class="easel" stroke-width="${f(E * .025)}" d="M${P(cv.x - cv.w * .35, base)} L${P(cv.x, t - E * .05)} L${P(cv.x + cv.w * .35, base)} M${P(cv.x, t)} L${P(cv.x + cv.w * .05, base)} M${P(l - E * .02, cv.y + cv.h / 2 + E * .02)} L${P(l + cv.w + E * .02, cv.y + cv.h / 2 + E * .02)}"/>`;
            c += `<rect class="canvas" x="${f(l)}" y="${f(t)}" width="${f(cv.w)}" height="${f(cv.h)}"/>`;
            const sky = rv(0), mt = rv(1), gr = rv(2), tr = rv(3), sun = rv(4);
            if (sky > 0) c += `<rect fill="#a9c8ff" x="${f(l)}" y="${f(t)}" width="${f(cv.w * sky)}" height="${f(cv.h * .62)}"/>`;
            if (sun > 0) c += `<circle fill="#ffd36b" cx="${f(l + cv.w * .2)}" cy="${f(t + cv.h * .2)}" r="${f(cv.h * .1 * sun)}"/>`;
            if (mt > 0) c += `<path fill="#b8a6e0" opacity="${f(mt)}" d="M${P(l, t + cv.h * .62)} L${P(l + cv.w * .3, t + cv.h * .25)} L${P(l + cv.w * .5, t + cv.h * .45)} L${P(l + cv.w * .68, t + cv.h * .3)} L${P(l + cv.w, t + cv.h * .62)} Z"/>`;
            if (gr > 0) c += `<rect fill="#8fd19e" x="${f(l)}" y="${f(t + cv.h * .62)}" width="${f(cv.w * gr)}" height="${f(cv.h * .38)}"/>`;
            if (tr > 0) { const tx = l + cv.w * .77, ty = t + cv.h * .82, th = cv.h * .55 * tr; c += `<path fill="#3f8f5f" d="M${P(tx - cv.w * .09 * tr, ty - th * .2)} L${P(tx, ty - th)} L${P(tx + cv.w * .09 * tr, ty - th * .2)} Z"/><path stroke="#8a5a34" stroke-width="${f(E * .018)}" d="M${P(tx, ty)} L${P(tx, ty - th * .2)}"/>`; }
            o.easel = `<g opacity="${f(pop)}" transform="translate(${f(cv.x)},${f(base)}) scale(${f(.85 + .15 * pop)}) translate(${f(-cv.x)},${f(-base)})">${c}</g>`;
          }
        }
      }
      j = st.j; o.brush = st.b;
      return (o.easel || "") + R(j, o);
    }

    /* ----- clock ----- */
    const draw = { read, build, paint }[kind];
    const END = { read: Infinity, build: B.end, paint: A.end }[kind];
    const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
    const key = "fig-seen-" + kind;
    let raf = 0, t0 = 0, running = false, last = 0;
    const hidden = () => document.documentElement.classList.contains("no-figs");   // "Little figures: off" in the Aa panel
    const show = time => {
      last = time; NOW = time;
      if (hidden()) { svg.innerHTML = ""; ink.style.opacity = ""; ink.style.webkitMaskImage = ink.style.maskImage = "none"; return; }
      svg.innerHTML = `<defs>${KO}</defs>` + draw(time);
    };
    const finalTime = () => ({ read: 0, build: B.end + 3, paint: A.end + 20 })[kind];   // the settled-in moment
    function tick(now) {
      const time = (now - t0) / 1000;
      if (time >= END) { try { sessionStorage.setItem(key, "1"); } catch {} }
      if (calm() && time >= END) { running = false; show(END); return; }
      show(time >= END ? END + (time - END) % 840 : time); raf = requestAnimationFrame(tick);   // after the intro they keep busy (loops)
    }
    function start(from = 0) { measure(); cancelAnimationFrame(raf); running = true; t0 = performance.now() - from * 1000; raf = requestAnimationFrame(tick); }
    const params = new URLSearchParams(location.search);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      measure();
      if (params.has("fig-t")) { show(+params.get("fig-t")); window.figFrame = t => { measure(); show(t); }; return; }
      let seen = false; try { seen = sessionStorage.getItem(key) === "1"; } catch {}
      if (calm()) show(finalTime());
      else start(seen && kind !== "read" ? END : 0);
    });
    addEventListener("resize", () => { measure(); if (!running) show(last); });
    document.addEventListener("a11y:change", () => { if (!running) show(last); if (calm() && running) { cancelAnimationFrame(raf); running = false; measure(); show(finalTime()); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate); else decorate();
})();
