/* =========================================================================
   figures.js — the little white people that live around the site.

   Fig.joints(pose)  -> where every joint is for a pose
   Fig.render(j, o)  -> SVG for those joints (soft white body, grey outline)
   Fig.mix(j1, j2, u)-> blend two sets of joints (for smooth pose changes)

   A pose: { x, y, h, dir, anchor, lean, nod, l1, l2, a1, a2, seat }
     x, y    where they touch the ground (feet, or bottom if anchor: "hip")
     h       standing height in px
     dir     1 faces right, -1 faces left
     l1, l2  legs  [thigh angle, knee bend]   (1 = near leg, 2 = far leg)
     a1, a2  arms  [shoulder angle, elbow bend] or { to: {x, y} } to reach a point
     angles are degrees: 0 points straight down, 90 points the way they face

   At the bottom: the figures placed on other pages (reader on the "L" of
   iLearn, etc). Those are static drawings with small CSS idle motions,
   so "reduce motion" stops them automatically.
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
    const hipY = p.anchor === "hip" ? p.y - (p.seat ?? .1 * h) : p.y - Math.max(g1.fy, g2.fy);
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

  // o: { hand1, hand2: "thumb" | "mitt", sash, hair: "tuft" | "bone", bang, rays, book, op, cls }
  function render(j, o = {}) {
    const h = j.h, d = j.d, P = p => `${f(p.x)},${f(p.y)}`;
    const ow = Math.max(.8, h * .015);                    // outline thickness
    const tw = h * .21, lw = h * .092;                     // torso / limb thickness
    const line = (pts, w, cls) => `<path class="${cls}" stroke-width="${f(w)}" d="M${pts.map(P).join(" L")}"/>`;
    const tube = (pts, w) => line(pts, w + ow * 2, "o") + line(pts, w, "w");
    const legs = [[j.hip, j.k1, j.f1], [j.hip, j.k2, j.f2]];
    const torso = [j.hip, j.neck];
    const hand = (w, e, kind) => {
      if (kind === "thumb") {                           // fist with the thumb up
        const r = h * .07;
        return `<circle class="o" cx="${f(w.x)}" cy="${f(w.y)}" r="${f(r + ow)}"/>` + line([{ x: w.x, y: w.y - r * .3 }, { x: w.x + d * r * .15, y: w.y - r * 2 }], h * .055 + ow * 2, "o") +
               line([{ x: w.x, y: w.y - r * .3 }, { x: w.x + d * r * .15, y: w.y - r * 2 }], h * .055, "w") + `<circle class="w" cx="${f(w.x)}" cy="${f(w.y)}" r="${f(r)}"/>`;
      }
      const r = lw * .58;                               // small round mitten
      return `<circle class="o" cx="${f(w.x)}" cy="${f(w.y)}" r="${f(r + ow)}"/><circle class="w" cx="${f(w.x)}" cy="${f(w.y)}" r="${f(r)}"/>`;
    };
    const foot = (k, ft) => {                            // small flat foot pointing forward
      const toe = { x: ft.x + d * h * .05, y: ft.y + h * .004 };
      return line([ft, toe], lw * .8 + ow * 2, "o") + line([ft, toe], lw * .8, "w");
    };
    let s = "";
    // far arm (behind the body)
    s += tube([j.sh, j.e2, j.w2], lw) + hand(j.w2, j.e2, o.hand2);
    // body: legs + torso as one shape
    s += legs.map(l => line(l, lw + ow * 2, "o")).join("") + line(torso, tw + ow * 2, "o") + foot(j.k1, j.f1) + foot(j.k2, j.f2);
    s += legs.map(l => line(l, lw, "w")).join("") + line(torso, tw, "w");
    if (o.sash) s += `<path class="sash sash-${o.sash}" stroke-width="${f(h * .06)}" d="M${P({ x: j.neck.x - d * tw * .3, y: j.neck.y + h * .01 })} L${P({ x: j.hip.x + d * tw * .32, y: j.hip.y - h * .02 })}"/>`;
    // near arm
    s += tube([j.sh, j.e1, j.w1], lw) + hand(j.w1, j.e1, o.hand1);
    // head, with the soft shadow under it
    s += `<ellipse class="shade" cx="${f(j.neck.x)}" cy="${f(j.neck.y + h * .015)}" rx="${f(tw * .48)}" ry="${f(h * .03)}"/>`;
    s += `<circle class="o" cx="${f(j.head.x)}" cy="${f(j.head.y)}" r="${f(j.hr + ow)}"/><circle class="w" cx="${f(j.head.x)}" cy="${f(j.head.y)}" r="${f(j.hr)}"/>`;
    const r = j.hr, hx = j.head.x, hy = j.head.y;
    if (o.hair === "tuft") s += `<path class="hair" stroke-width="${f(h * .035)}" d="M${f(hx - d * r * .7)},${f(hy - r * .55)} q${f(d * r * .1)},${f(-r * .75)} ${f(d * r * .55)},${f(-r * .5)} q${f(d * r * .15)},${f(-r * .45)} ${f(d * r * .6)},${f(-r * .05)} q${f(d * r * .45)},${f(0)} ${f(d * r * .4)},${f(r * .45)}"/>`;
    if (o.hair === "bone") {
      s += `<path class="hair" stroke-width="${f(h * .05)}" d="M${f(hx - d * r * .85)},${f(hy - r * .5)} q${f(-d * r * .8)},${f(r * .2)} ${f(-d * r * .75)},${f(r * 1.3)}"/>`;
      const b1 = { x: hx - d * r * 1.25, y: hy - r * .85 }, b2 = { x: hx - d * r * .55, y: hy - r * .2 };   // little bone tying the ponytail
      s += `<path class="bone" stroke-width="${f(h * .022)}" d="M${P(b1)} L${P(b2)}"/><circle class="bone" cx="${f(b1.x)}" cy="${f(b1.y)}" r="${f(h * .016)}"/><circle class="bone" cx="${f(b2.x)}" cy="${f(b2.y)}" r="${f(h * .016)}"/>`;
    }
    if (o.book) {                                        // open purple book held in front
      const c = { x: (j.w1.x + j.w2.x) / 2 + d * h * .02, y: (j.w1.y + j.w2.y) / 2 - h * .03 }, bw = h * .17, bh = h * .13;
      s += `<g transform="translate(${f(c.x)},${f(c.y)}) rotate(${f(-12 * d)})"><g class="book"><path d="M0,${f(bh * .1)} L${f(-bw / 2)},${f(-bh * .05)} L${f(-bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/><path d="M0,${f(bh * .1)} L${f(bw / 2)},${f(-bh * .05)} L${f(bw / 2)},${f(-bh)} L0,${f(-bh * .85)} Z"/><path class="spine" d="M0,${f(bh * .1)} L0,${f(-bh * .85)}"/></g></g>`;
    }
    if (o.bang) {                                        // red "!" over their head
      const bx = hx - d * r * 1.2, by = hy - r * 1.5;
      s += `<g class="bang" opacity="${f(o.bang)}" transform="translate(${f(bx)},${f(by)}) rotate(${f(-18 * d)})"><path stroke-width="${f(h * .07)}" d="M0,${f(-h * .22)} L0,${f(-h * .07)}"/><circle cx="0" cy="${f(h * .015)}" r="${f(h * .04)}"/></g>`;
    }
    if (o.rays) {                                        // orange "ta-da" lines around them
      const c = { x: (j.neck.x + j.hip.x) / 2, y: j.neck.y - h * .05 };
      let rays = "";
      for (let k = 0; k < 8; k++) {
        const a = rad(-160 + k * 45 + (k % 2) * 8), r0 = h * .5, r1 = h * .62;
        rays += `M${f(c.x + Math.cos(a) * r0)},${f(c.y + Math.sin(a) * r0 * .9)} L${f(c.x + Math.cos(a) * r1)},${f(c.y + Math.sin(a) * r1 * .9)} `;
      }
      s += `<path class="rays" opacity="${f(o.rays)}" stroke-width="${f(h * .04)}" d="${rays}"/>`;
    }
    return `<g class="fig ${o.cls || ""}" opacity="${f(o.op ?? 1)}">${s}</g>`;
  }

  window.Fig = { joints, render, mix, draw: (p, o) => render(joints(p), o) };

  /* ===================== figures on the other pages ===================== */
  function decorate() {
    const t = document.querySelector(".page-title");
    if (!t) return;
    const word = t.textContent.trim().toLowerCase();
    const spot = {
      ilearn: "reader",        // sitting on the "L", reading
      projects: "lying",       // lying on top of the word, one knee up
      art: "sitting",          // sitting on the "a", hugging knees
      accessibility: "thumb"   // thumbs up at the end of the word
    }[word];
    if (!spot) return;

    t.setAttribute("aria-label", t.textContent.trim());
    t.classList.add("has-fig");
    const text = t.textContent;
    const at = spot === "reader" ? text.indexOf("L") : spot === "sitting" ? text.indexOf("a") : -1;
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
      const h = E * 1.15;
      let g = "";
      if (spot === "reader") {
        const L = t.querySelector(".fig-letter");
        const stem = L.offsetLeft + E * .36;                   // back leans on the L's upright
        const p = { x: stem + h * .17, y: base - E * .055, h, dir: 1, anchor: "hip", seat: h * .09, lean: -6, nod: 14, l1: [118, 112], l2: [110, 104] };
        const j0 = Fig.joints(p);
        const book = { x: j0.k1.x + h * .02, y: j0.k1.y - h * .1 };
        p.a1 = { to: { x: book.x + h * .03, y: book.y } }; p.a2 = { to: { x: book.x - h * .05, y: book.y + h * .02 } };
        g = `<g class="idle-read">${Fig.draw(p, { book: true })}</g>`;
      } else if (spot === "lying") {
        const w = t.offsetWidth;
        const p = { x: w * .55, y: base - xh - E * .005, h, dir: 1, anchor: "hip", seat: h * .1, lean: -90, nod: 0, l1: [93, 0], l2: [140, 100], a1: [-20, -40] };
        const j0 = Fig.joints(p);
        p.a2 = { to: { x: j0.head.x + h * .02, y: j0.head.y - h * .1 } };   // hand behind the head
        const j = Fig.joints(p);
        g = `<g class="idle-lie" style="transform-origin:${f(j.hip.x)}px ${f(j.hip.y)}px">${Fig.render(j)}</g>`;
      } else if (spot === "sitting") {
        const T = t.querySelector(".fig-letter");
        const top = base - xh;                                  // the top of the "a"
        const p = { x: T.offsetLeft + T.offsetWidth * .3 + SL * xh, y: top, h, dir: 1, anchor: "hip", seat: h * .08, lean: -12, nod: 8, l1: [132, 100], l2: [124, 92] };
        const j0 = Fig.joints(p);
        p.a1 = { to: { x: j0.k1.x - h * .02, y: j0.k1.y + h * .03 } }; p.a2 = { to: { x: j0.k2.x - h * .04, y: j0.k2.y + h * .05 } };
        g = `<g class="idle-sit" style="transform-origin:${f(p.x)}px ${f(p.y)}px">${Fig.draw(p)}</g>`;
      } else if (spot === "thumb") {
        const x = t.querySelector(".base-mark").offsetLeft + E * .35;
        const p = { x, y: base, h: h * .95, dir: -1, l1: [4, 4], l2: [-4, 4], a1: [70, 85], nod: -6 };
        const j0 = Fig.joints(p);
        p.a2 = { to: { x: j0.hip.x + h * .06, y: j0.hip.y - h * .02 }, flip: true };
        g = `<g class="idle-thumb" style="transform-origin:${f(x)}px ${f(base)}px">${Fig.draw(p, { hand1: "thumb" })}</g>`;
      }
      svg.innerHTML = g;
    }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
    addEventListener("resize", draw);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate); else decorate();
})();
