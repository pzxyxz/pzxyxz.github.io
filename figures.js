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
    const L = { th: .22 * h, sh: .21 * h, to: .27 * h, hr: .15 * h, ua: .16 * h, fa: .15 * h };
    const leg = ([a, k]) => {
      const kx = Math.sin(rad(a)) * L.th, ky = Math.cos(rad(a)) * L.th;
      return { kx, ky, fx: kx + Math.sin(rad(a - k)) * L.sh, fy: ky + Math.cos(rad(a - k)) * L.sh };
    };
    const g1 = leg(p.l1 || [3, 4]), g2 = leg(p.l2 || [-3, 4]);
    const hipY = p.anchor === "hip" ? p.y - (p.seat ?? .1 * h) : p.y - Math.max(g1.fy, g2.fy, g1.ky, g2.ky);
    const hip = { x: p.x, y: hipY - (p.bob || 0) };
    const lean = rad(p.lean || 0);
    const neck = { x: hip.x + Math.sin(lean) * L.to * d, y: hip.y - Math.cos(lean) * L.to };
    const sh = { x: hip.x + Math.sin(lean) * L.to * .86 * d, y: hip.y - Math.cos(lean) * L.to * .86 };
    const hl = lean + rad(p.nod || 0);
    const head = { x: neck.x + Math.sin(hl) * (L.hr + .025 * h) * d, y: neck.y - Math.cos(hl) * (L.hr + .025 * h) };
    const arm = a => {
      if (a && a.to) {                                  // reach for a point (2-bone IK)
        const dx = a.to.x - sh.x, dy = a.to.y - sh.y, D = Math.max(.01, Math.min(Math.hypot(dx, dy), L.ua + L.fa - .01));
        const base = Math.atan2(dy, dx), c = (L.ua ** 2 + D ** 2 - L.fa ** 2) / (2 * L.ua * D);
        const ang = base + Math.acos(clamp(c, -1, 1)) * d * (a.flip ? -1 : 1);
        return { e: { x: sh.x + Math.cos(ang) * L.ua, y: sh.y + Math.sin(ang) * L.ua }, w: { x: sh.x + Math.cos(base) * D, y: sh.y + Math.sin(base) * D } };
      }
      const [s, e] = a || [8, 10];
      const el = { x: sh.x + Math.sin(rad(s)) * L.ua * d, y: sh.y + Math.cos(rad(s)) * L.ua };
      return { e: el, w: { x: el.x + Math.sin(rad(s + e)) * L.fa * d, y: el.y + Math.cos(rad(s + e)) * L.fa } };
    };
    const A1 = arm(p.a1), A2 = arm(p.a2);
    const pt = (g) => ({ k: { x: hip.x + g.kx * d, y: hip.y + g.ky }, f: { x: hip.x + g.fx * d, y: hip.y + g.fy } });
    const G1 = pt(g1), G2 = pt(g2);
    return { h, d, hip, neck, sh, head, hr: L.hr, k1: G1.k, f1: G1.f, k2: G2.k, f2: G2.f, e1: A1.e, w1: A1.w, e2: A2.e, w2: A2.w };
  }

  function mix(a, b, u) {
    const o = { ...b };
    for (const k in a) if (a[k] && typeof a[k] === "object" && "x" in a[k]) o[k] = { x: a[k].x + (b[k].x - a[k].x) * u, y: a[k].y + (b[k].y - a[k].y) * u };
    o.d = u < .5 ? a.d : b.d;
    return o;
  }

  // o: { hair: "pony" | "bun", book, op }
  // minimal style: thin white lines, a small round head, a simple A-line dress
  function render(j, o = {}) {
    const h = j.h, d = j.d, P = p => `${f(p.x)},${f(p.y)}`;
    const lw = Math.max(1.2, h * .07);
    const line = pts => `M${pts.map(P).join(" L")}`;
    // dress: from the shoulders, flaring out to just above the knees
    const ux = (j.neck.x - j.hip.x), uy = (j.neck.y - j.hip.y), ul = Math.hypot(ux, uy) || 1;
    const nx = -uy / ul, ny = ux / ul;                  // across the body
    const at = (k, m) => P({ x: j.hip.x + ux / ul * k * h + nx * m * h, y: j.hip.y + uy / ul * k * h + ny * m * h });
    const dress = `M${at(.25, -.035)} L${at(.25, .035)} L${at(-.13, .095)} Q${at(-.15, 0)} ${at(-.13, -.095)} Z`;
    const r = j.hr * .72, hx = j.head.x, hy = j.head.y;
    let hair = "";
    if (o.hair === "pony") hair = `<path class="hair-l" stroke-width="${f(lw * .9)}" d="M${f(hx - d * r * .7)},${f(hy - r * .55)} q${f(-d * r * 1.1)},${f(r * .1)} ${f(-d * r * 1.05)},${f(r * 1.4)}"/>`;
    if (o.hair === "bun") hair = `<circle class="hair" cx="${f(hx - d * r * .78)}" cy="${f(hy - r * .78)}" r="${f(r * .5)}"/>`;
    let s = `<path class="limb" stroke-width="${f(lw)}" d="${line([j.sh, j.e2, j.w2])} ${line([j.hip, j.k1, j.f1])} ${line([j.hip, j.k2, j.f2])}"/>`;
    s += `<path class="dress" d="${dress}"/>`;
    s += `<path class="limb" stroke-width="${f(lw)}" d="${line([j.sh, j.e1, j.w1])}"/>`;
    s += hair + `<circle class="head" cx="${f(hx)}" cy="${f(hy)}" r="${f(r)}"/>`;
    if (o.book) {                                        // small open book held in front
      const c = { x: (j.w1.x + j.w2.x) / 2 + d * h * .02, y: (j.w1.y + j.w2.y) / 2 - h * .02 }, bw = h * .15, bh = h * .1;
      s += `<g transform="translate(${f(c.x)},${f(c.y)}) rotate(${f(-14 * d)})"><g class="book"><path d="M0,${f(bh * .1)} L${f(-bw / 2)},${f(-bh * .05)} L${f(-bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/><path d="M0,${f(bh * .1)} L${f(bw / 2)},${f(-bh * .05)} L${f(bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/></g></g>`;
    }
    return `<g class="fig" opacity="${f(o.op ?? 1)}">${s}</g>`;
  }

  window.Fig = { joints, render, mix, draw: (p, o) => render(joints(p), o) };

  /* ===================== figures on the other pages ===================== */
  function decorate() {
    const t = document.querySelector(".page-title");
    if (!t) return;
    const word = t.textContent.trim().toLowerCase();
    const spot = word === "ilearn" ? "reader" : null;   // sitting on the "L", reading
    if (!spot) return;

    t.setAttribute("aria-label", t.textContent.trim());
    t.classList.add("has-fig");
    const text = t.textContent;
    const at = text.indexOf("L");
    if (at >= 0) {                                       // wrap the one letter they sit on
      t.innerHTML = "";
      t.append(text.slice(0, at));
      const s = document.createElement("span"); s.className = "fig-letter fig-letter-" + spot; s.textContent = text[at];
      t.append(s, text.slice(at + 1));
    }
    const mark = document.createElement("span"); mark.className = "base-mark"; t.append(mark);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "deco deco-" + spot); svg.setAttribute("aria-hidden", "true");
    t.append(svg);

    const ctx = document.createElement("canvas").getContext("2d");
    const SL = Math.tan(13 * Math.PI / 180);
    function draw() {
      const cs = getComputedStyle(t), E = parseFloat(cs.fontSize), base = mark.offsetTop;
      ctx.font = `italic 400 ${E}px ${cs.fontFamily}`;
      const xh = ctx.measureText("x").actualBoundingBoxAscent;
      const h = E * .95;
      let g = "";
      if (spot === "reader") {
        const L = t.querySelector(".fig-letter");
        const stem = L.offsetLeft + E * .44;                   // back leans on the L's upright
        const p = { x: stem + h * .17, y: base - E * .055, h, dir: 1, anchor: "hip", seat: h * .09, lean: -6, nod: 14, l1: [118, 112], l2: [110, 104] };
        const j0 = Fig.joints(p);
        const book = { x: j0.k1.x + h * .02, y: j0.k1.y - h * .1 };
        p.a1 = { to: { x: book.x + h * .03, y: book.y } }; p.a2 = { to: { x: book.x - h * .05, y: book.y + h * .02 } };
        g = `<g class="idle-read">${Fig.draw(p, { book: true, hair: "bun" })}</g>`;
      }
      svg.innerHTML = g;
    }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
    addEventListener("resize", draw);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate); else decorate();
})();
