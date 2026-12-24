/* =========================================================================
   swimmers.js — how the two girls on the homepage are drawn.

   2D "ink and paint" cartoon drawing: one smooth outline around each shape,
   flat colour, one hard-edged shadow, big expressive faces, and long hair made
   of several locks that each swing on their own.

   Swim.joints(pose)          -> Fig.joints with taller, longer-legged proportions
   Swim.hair(key, t, j, who)  -> moves her hair along to time t (call once per frame)
   Swim.paint(j, { who, locks, op }) -> the SVG for her
   who: "wave" (long loose hair, coral suit) or "pony" (high ponytail, marigold suit)
   A pose can carry a face: { eyes, mouth, brow, look } (see head() below).
   divers.js decides where they are and what they do.
   ========================================================================= */
(() => {
  if (!window.Fig) return;
  const f = v => Math.round(v * 100) / 100, P = p => f(p.x) + "," + f(p.y);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, u) => a + (b - a) * u;
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
  const unit = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
  const mid = (a, b, u = .5) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
  const BUILD = { th: .25, sh: .245, to: .27, hr: .118, ua: .155, fa: .145, ft: .07, hd: .055, nk: .035 };
  const FLAT = true;
  const LOOK = {
    wave: { skin: "#9c5e38", shade: "#7c4527", ink: "#4a2213", hair: "#141010", hairLite: "#4d3f3d", hairInk: "#141010", suit: "#a3204e", suitShade: "#771437", trim: "#ffe9cf", lip: "#a8403a", cheek: "#e07a55", iris: "#6b3a1c" },
    pony: { skin: "#b7774a", shade: "#935a33", ink: "#552a17", hair: "#141010", hairLite: "#4d3f3d", hairInk: "#141010", suit: "#d9a23a", suitShade: "#b07a1f", trim: "#fff6e0", lip: "#b34a3e", cheek: "#ee8d68", iris: "#4d3a1c" }
  };

  const joints = p => { const j = Fig.joints({ ...p, build: BUILD }); j.face = p.face || {}; return j; };

  /* ---------- curves ---------- */
  // a smooth curve through the points (Catmull-Rom, written as cubic Béziers)
  const through = (pts, closed) => {
    const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    let d = "";
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      d += ` C${P({ x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 })} ${P({ x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 })} ${P(c)}`;
    }
    return d;
  };
  const closed = pts => `M${P(pts[0])}${through(pts, true)}Z`;
  const open = pts => `M${P(pts[0])}${through(pts)}`;

  // a limb a -> b -> c with a soft bend at b. prof: [s, front, back] rows, s = 0..1 along a-b and 1..2 along b-c.
  // front is the side she faces.
  function limb(a, b, c, d, prof, h) {
    const spine = s => {
      const w = .16;
      if (s <= 1 - w) return mid(a, b, s);
      if (s >= 1 + w) return mid(b, c, s - 1);
      const u = (s - 1 + w) / (2 * w), p = mid(a, b, 1 - w), q = mid(b, c, w);
      return mid(mid(p, b, u), mid(b, q, u), u);
    };
    const F = [], B = [], S = [];
    for (const [s, fr, bk] of prof) {
      const p = spine(s), t = unit(sub(spine(Math.min(2, s + .05)), spine(Math.max(0, s - .05)))), n = { x: t.y * d, y: -t.x * d };
      F.push(add(p, n, fr * h)); B.push(add(p, n, -bk * h)); S.push({ p, n, fr: fr * h, bk: bk * h });
    }
    const cr = f((prof[0][1] + prof[0][2]) / 2 * h), sweep = d > 0 ? 1 : 0;        // round at the top, so the shoulder and hip are soft
    const path = `M${P(F[0])}${through(F)} L${P(B[B.length - 1])}${through([...B].reverse())} A${cr},${cr} 0 0 ${sweep} ${P(F[0])}Z`;
    // the shadow: the half that faces away from the light (upper left)
    const m = S[Math.floor(S.length / 2)].n, side = m.x * -.5 + m.y * -.85 > 0 ? -1 : 1;
    const edge = side > 0 ? F : B, core = S.map(({ p, n, fr, bk }, i) => add(p, n, side * (side > 0 ? fr : bk) * [.95, .7, .4][Math.min(i, S.length - 1 - i)] || side * (side > 0 ? fr : bk) * .28));
    return { path, dark: `M${P(edge[0])}${through(edge)} L${P(core[core.length - 1])}${through([...core].reverse())}Z` };
  }
  const LEG = [[0, .058, .07], [.3, .06, .058], [.65, .047, .042], [.95, .035, .033], [1.12, .031, .035], [1.35, .025, .046], [1.65, .02, .032], [1.92, .017, .018], [2, .017, .018]];
  const ARM = [[0, .031, .033], [.3, .029, .03], [.9, .02, .021], [1.1, .02, .022], [1.35, .02, .023], [1.8, .014, .014], [2, .013, .013]];

  // foot: heel, arch, ball and toes, from the ankle to the toe joint
  function foot(ank, toe, knee, d, h) {
    const u = unit(sub(toe, ank)), s = unit(sub(ank, knee)), L = Math.hypot(toe.x - ank.x, toe.y - ank.y) * 1.22;
    let n = { x: -u.y * d, y: u.x * d };                                  // toward the sole
    const flat = 1 - Math.abs(u.x * s.x + u.y * s.y);                    // 1 = standing, 0 = pointed toes
    const q = (k, m) => ({ x: ank.x + u.x * L * k + n.x * m * h, y: ank.y + u.y * L * k + n.y * m * h });
    return closed([q(-.05, -.016), q(.4, -.013), q(.85, .002), q(1.02, .013), q(.92, .022), q(.55, lerp(.017, .017, flat)), q(.1, lerp(.016, .022, flat)), q(-.2, lerp(.008, .02, flat)), q(-.22, .002)]);
  }
  // hand: a palm, a tapered set of fingers and a thumb
  function hand(w, n, d, h) {
    const u = unit(sub(n, w)), v = { x: u.y * d, y: -u.x * d }, q = (k, m) => ({ x: w.x + (u.x * k + v.x * m) * h, y: w.y + (u.y * k + v.y * m) * h });
    return closed([q(-.008, .012), q(.014, .017), q(.032, .031), q(.039, .029), q(.032, .017), q(.055, .012), q(.074, .003), q(.072, -.005), q(.045, -.015), q(.012, -.016), q(-.008, -.012)]);
  }

  /* ---------- hair ----------
     Each lock is a chain of points (Verlet): tied to her head, pulled by gravity, slowed by the air or water,
     and pushed gently out behind her. It lives in page space, so a jump, a spin or a stop whips it around.
     [root x, root y] in head radii (x = the way she faces, y = up), length (x height), width (x head radius) */
  const LOCKS = {
    wave: [[-.15, .78, .4, .62], [-.55, .5, .47, .72], [-.72, .1, .43, .66], [-.55, -.32, .36, .52]],
    pony: [[-.72, .86, .33, .62], [-.8, .74, .38, .74], [-.7, .62, .28, .5]]
  };
  const sims = {};
  const headAxes = j => { const up = unit(sub(j.head, j.neck)); return { up, F: { x: -up.y * j.d, y: up.x * j.d }, r: j.hr }; };
  const onHead = (j, ax, x, y) => ({ x: j.head.x + (ax.F.x * x + ax.up.x * y) * ax.r, y: j.head.y + (ax.F.y * x + ax.up.y * y) * ax.r });
  // rot, cx, cy: the figure is about to be drawn turned by rot degrees about (cx, cy). waterY: hair lies on the water there.
  // flying: she's in free fall, so her hair falls no faster than she does and the air drags it out behind her
  function hair(key, t, j, who, { rot = 0, cx = 0, cy = 0, wind = 0, waterY = null, flying = false } = {}) {
    const a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), N = 8;
    const W = p => ({ x: cx + (p.x - cx) * ca - (p.y - cy) * sa, y: cy + (p.x - cx) * sa + (p.y - cy) * ca });
    const L = p => ({ x: cx + (p.x - cx) * ca + (p.y - cy) * sa, y: cy - (p.x - cx) * sa + (p.y - cy) * ca });
    const ax = headAxes(j), hc = W(j.head), bk0 = sub(W(onHead(j, ax, -1, 0)), hc), back = unit(bk0);
    const all = sims[key] || (sims[key] = []);
    return LOCKS[who].map(([rx, ry, len], k) => {
      const drag = (flying ? .83 : .955) - k * .006, grav = flying ? 7.8 : 13;
      const root = W(onHead(j, ax, rx, ry)), sl = len * j.h / (N - 1);
      let s = all[k];
      if (!s || t < s.t - 1e-6 || t - s.t > .25 || Math.hypot(root.x - s.p[0].x, root.y - s.p[0].y) > j.h * .45) {   // new, or she went under and came up elsewhere
        const p = Array.from({ length: N }, (_, i) => ({ x: root.x + back.x * sl * i * .45, y: root.y + sl * i * .88 }));
        s = all[k] = { t, p, q: p.map(v => ({ ...v })) };
      }
      const dt = Math.min(.05, Math.max(0, t - s.t)), steps = dt > 0 ? 3 : 0, st = dt / 3;
      for (let m = 0; m < steps; m++) {
        for (let i = 1; i < N; i++) {
          const A = s.p[i], Q = s.q[i], vx = (A.x - Q.x) * drag, vy = (A.y - Q.y) * drag, tail = i / N;
          Q.x = A.x; Q.y = A.y;
          const flut = Math.sin(t * 5.2 + i * .8 + k * 1.3) * (.5 + wind * 5) * tail;                 // a little life in the ends
          A.x += vx + (back.x * ((flying ? .6 : 3.2) * (1 - tail) + wind * 9) + flut * .5) * j.h * st * st;
          A.y += vy + (grav + flut * (flying ? 5 : 1)) * j.h * st * st;
          if (waterY !== null && A.y > waterY) A.y = lerp(A.y, waterY, .35);                          // floats on the surface
          const dx = A.x - hc.x, dy = A.y - hc.y, D = Math.hypot(dx, dy), R = ax.r * .82;             // never through her head
          if (D < R && i > 1) { A.x = hc.x + dx / D * R; A.y = hc.y + dy / D * R; }
        }
        for (let it = 0; it < 6; it++) {
          s.p[0].x = root.x; s.p[0].y = root.y;
          for (let i = 1; i < N; i++) {
            const A = s.p[i - 1], B = s.p[i], dx = B.x - A.x, dy = B.y - A.y, D = Math.hypot(dx, dy) || 1, e = (D - sl) / D;
            if (i === 1) { B.x -= dx * e; B.y -= dy * e; } else { A.x += dx * e * .5; A.y += dy * e * .5; B.x -= dx * e * .5; B.y -= dy * e * .5; }
          }
        }
      }
      s.p[0].x = root.x; s.p[0].y = root.y; s.t = t;
      return s.p.map(L);
    });
  }
  // a lock: full near the root, a soft S along its length, drawn to a point
  const SHAPE = { wave: [.7, .95, 1, .95, .82, .62, .36, 0], pony: [.35, .85, 1.05, 1.05, .92, .7, .4, 0] };
  function lock(pts, w, who) {
    const A = [], B = [], n = pts.length;
    pts.forEach((p, i) => {
      const t = unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), m = { x: -t.y, y: t.x }, k = w * SHAPE[who][i];
      A.push(add(p, m, k)); B.push(add(p, m, -k));
    });
    const c = pts.map((p, i) => mid(p, A[i], .35));
    return { path: `M${P(A[0])}${through(A)} ${through([...B].reverse()).replace(/^ C/, " C")}Z`, shine: open(c.slice(1, 5)) };
  }

  /* ---------- the head: a three-quarter view, in head radii (x = the way she faces, y = up) ----------
     face.eyes  "open" | "happy" (closed, smiling) | "blink" | "shut" (squeezed) | "wide"
     face.mouth "smile" | "laugh" | "gasp" | "worry" | "o" (puffed, about to dive)
     face.brow  -1 worried .. 1 determined;  face.look [x, y] -1..1 */
  let EYE = 0;
  function head(j, C, who, sw) {
    const ax = headAxes(j), H = (x, y) => onHead(j, ax, x, y), r = ax.r, fc = j.face || {};
    const path = (pts, cl) => { const q = pts.map(p => H(...p)); return cl === false ? open(q) : closed(q); };
    const ink = `stroke="${C.ink}" stroke-width="${f(sw)}" stroke-linecap="round" stroke-linejoin="round"`, line = (pts, w = 1, col = C.ink) => `<path fill="none" stroke="${col}" stroke-width="${f(sw * w)}" stroke-linecap="round" stroke-linejoin="round" d="${path(pts, false)}"/>`;
    const eyes = fc.eyes || "open", mouth = fc.mouth || "smile", brow = fc.brow || 0, [lx, ly] = fc.look || [0, 0];
    let s = "";
    const jaw = mouth === "laugh" || mouth === "gasp" ? -.1 : 0;
    // ear, face
    s += `<path fill="${C.skin}" ${ink} d="${path([[.1, .95], [.62, .72], [.88, .32], [.86, .06], [.93, -.2], [.87, -.52], [.7, -.84 + jaw * .6], [.46, -1.04 + jaw], [.2, -.96 + jaw], [-.12, -.7], [-.36, -.3], [-.5, .3]])}"/>`;
    s += `<path fill="${C.shade}" d="${path([[-.4, -.15], [-.12, -.7], [.2, -.96 + jaw], [.46, -1.04 + jaw], [.3, -.86 + jaw], [.06, -.62], [-.16, -.3], [-.2, .05]])}"/>`;
    if (!FLAT) {                                   // flat style (preisha's reference prints): no eyes, brows or mouth
    const ch = H(.24, -.5), ch2 = H(.82, -.45), ang = Math.atan2(ax.F.y, ax.F.x) * 180 / Math.PI;
    s += `<ellipse fill="${C.cheek}" opacity=".6" cx="${f(ch.x)}" cy="${f(ch.y)}" rx="${f(r * .17)}" ry="${f(r * .1)}" transform="rotate(${f(ang)} ${P(ch)})"/>`;
    // eyes: [centre x, y, half width, half height]
    for (const [ex, ey, w, hh, near] of [[.735, -.05, .1, .23, false], [.25, -.07, .19, .27, true]]) {
      if (eyes === "happy") { s += line([[ex - w * .95, ey - .1], [ex - w * .4, ey + .07], [ex + w * .3, ey + .08], [ex + w * .85, ey - .07]], 1.6); }
      else if (eyes === "blink") s += line([[ex - w * 1.2, ey + .02], [ex - w * .3, ey - .09], [ex + w * .5, ey - .09], [ex + w, ey - .02]], 1.7);
      else if (eyes === "shut") { s += line([[ex - w, ey + .1], [ex + w * .7, ey]], 1.7) + line([[ex + w * .7, ey], [ex - w, ey - .1]], 1.7); }
      else {
        // almond eyes (preisha's ask): long and narrow, the outer corner lifted, a heavy upper lid
        const o = eyes === "wide" ? 1.3 : 1, top = hh * .55 * o, bot = hh * .4 * o, W2 = w * 1.12;
        const tl = (x, y) => [x, y + (x - ex) / W2 * .07];                                        // tilt: outer corner up
        const AP = pts => path(pts.map(([x, y]) => tl(x, y)));
        s += `<path fill="#fffaf2" d="${AP([[ex - W2, ey - .03], [ex - W2 * .5, ey + top * .8], [ex + W2 * .3, ey + top], [ex + W2 * 1.05, ey + top * .15], [ex + W2 * .7, ey - bot * .7], [ex, ey - bot], [ex - W2 * .6, ey - bot * .7]])}"/>`;
        const ic0 = tl(ex + W2 * (.1 + lx * .25), ey + top * .1 + ly * .05), ic = H(...ic0), ir = near ? .135 : .095, k = eyes === "wide" ? .9 : 1;
        const el = (c, rx, ry, col) => `<ellipse fill="${col}" cx="${f(c.x)}" cy="${f(c.y)}" rx="${f(rx * r)}" ry="${f(ry * r)}" transform="rotate(${f(ang)} ${P(c)})"/>`;
        s += `<clipPath id="eye${++EYE}"><path d="${AP([[ex - W2, ey - .03], [ex - W2 * .5, ey + top * .8], [ex + W2 * .3, ey + top], [ex + W2 * 1.05, ey + top * .15], [ex + W2 * .7, ey - bot * .7], [ex, ey - bot], [ex - W2 * .6, ey - bot * .7]])}"/></clipPath>`;
        s += `<g clip-path="url(#eye${EYE})">` + el(ic, ir * k, .17 * k, C.iris) + el(ic, ir * .6 * k, .11 * k, "#160b08") + el(H(...tl(ex + W2 * (-.02 + lx * .25), ey + top * .45 + ly * .05)), .04, .045, "#fff") + `</g>`;
        // heavy upper lid line, flicked up past the outer corner; a soft lower line
        s += line([[ex - W2 * 1.1, ey + .02], [ex - W2 * .5, ey + top * .85], [ex + W2 * .3, ey + top * 1.05], [ex + W2 * 1.05, ey + top * .25], [ex + W2 * 1.35, ey + top * .55]].map(([x, y]) => tl(x, y)), near ? 2 : 1.7) +
             line([[ex - W2 * .4, ey - bot * .8], [ex + W2 * .3, ey - bot * .9], [ex + W2 * .8, ey - bot * .5]].map(([x, y]) => tl(x, y)), .6);
      }
    }
    // brows
    const by = eyes === "wide" ? .1 : 0;
    s += line([[.02, .34 + by + brow * .03], [.2, .45 + by], [.42, .41 + by - brow * .13]], 1.6, C.hair) + line([[.66, .41 + by - brow * .13], [.76, .44 + by], [.86, .34 + by + brow * .02]], 1.4, C.hair);
    // nose
    s += line([[.6, -.33], [.68, -.39], [.6, -.44]], 1.1);
    // mouth
    if (mouth === "laugh") {
      s += `<path fill="#6d1f22" ${ink} d="M${P(H(.2, -.56))} Q${P(H(.5, -.62))} ${P(H(.78, -.52))} Q${P(H(.76, -.98))} ${P(H(.48, -.97))} Q${P(H(.24, -.92))} ${P(H(.2, -.56))}Z"/>`;
      s += `<path fill="#fff" d="M${P(H(.25, -.59))} Q${P(H(.5, -.63))} ${P(H(.75, -.55))} L${P(H(.71, -.66))} Q${P(H(.5, -.73))} ${P(H(.29, -.69))}Z"/><path fill="#e2706a" d="M${P(H(.34, -.88))} Q${P(H(.5, -.76))} ${P(H(.65, -.88))} Q${P(H(.5, -.98))} ${P(H(.34, -.88))}Z"/>`;
    } else if (mouth === "gasp" || mouth === "o") {
      const c = H(.53, -.7), k = mouth === "o" ? .55 : 1;
      s += `<ellipse fill="#6d1f22" ${ink} cx="${f(c.x)}" cy="${f(c.y)}" rx="${f(r * .13 * k)}" ry="${f(r * .19 * k)}" transform="rotate(${f(ang)} ${P(c)})"/>`;
    } else if (mouth === "worry") s += line([[.32, -.74], [.42, -.67], [.53, -.72], [.63, -.66], [.72, -.71]], 1.5, C.lip);
    else s += line([[.28, -.6], [.38, -.69], [.54, -.73], [.69, -.67], [.76, -.58]], 1.3, C.lip);
    }
    // ear
    if (who === "pony") s += `<path fill="${C.skin}" ${ink} d="${path([[-.22, .08], [-.4, .12], [-.48, -.08], [-.38, -.32], [-.2, -.34]])}"/>` + line([[-.27, 0], [-.38, -.03], [-.32, -.18]], .8);
    // the front of the hair
    const hk = `fill="${C.hair}" stroke="${C.hairInk}" stroke-width="${f(sw)}" stroke-linejoin="round"`;
    if (who === "pony") {
      s += `<path ${hk} d="M${P(H(.8, .5))} C${P(H(.55, .62))} ${P(H(.2, .62))} ${P(H(-.06, .32))} C${P(H(-.12, .18))} ${P(H(-.18, .1))} ${P(H(-.2, -.12))} C${P(H(-.3, .15))} ${P(H(-.45, .15))} ${P(H(-.5, -.35))} C${P(H(-1, -.25))} ${P(H(-1.18, .3))} ${P(H(-.98, .68))} C${P(H(-.7, 1.18))} ${P(H(.0, 1.26))} ${P(H(.42, 1.02))} C${P(H(.66, .88))} ${P(H(.78, .7))} ${P(H(.8, .5))}Z"/>`;
      s += line([[.5, .82], [.05, .92], [-.45, .82]], 1.6, C.hairLite) + line([[-.02, .55], [-.4, .62], [-.66, .66]], .9, C.hairLite);
      // a loose curl in front of the ear and a wisp on the forehead
      s += `<path ${hk} d="M${P(H(.78, .52))} C${P(H(.98, .4))} ${P(H(.98, .18))} ${P(H(.9, .06))} C${P(H(.88, .24))} ${P(H(.76, .36))} ${P(H(.58, .56))}Z"/>`;
      s += `<path ${hk} stroke-width="${f(sw * .7)}" d="M${P(H(-.1, .3))} C${P(H(.04, .05))} ${P(H(-.12, -.2))} ${P(H(-.02, -.52))} C${P(H(-.24, -.3))} ${P(H(-.2, .0))} ${P(H(-.24, .2))}Z"/>`;
    } else {
      s += `<path ${hk} d="M${P(H(.52, .9))} C${P(H(.36, .62))} ${P(H(.1, .5))} ${P(H(-.06, .18))} C${P(H(-.2, -.15))} ${P(H(-.1, -.5))} ${P(H(-.24, -.98))} C${P(H(-.6, -.95))} ${P(H(-1.0, -.6))} ${P(H(-1.08, -.1))} C${P(H(-1.18, .6))} ${P(H(-.75, 1.2))} ${P(H(-.05, 1.22))} C${P(H(.2, 1.22))} ${P(H(.42, 1.1))} ${P(H(.52, .9))}Z"/>`;
      s += `<path ${hk} d="M${P(H(.5, .92))} C${P(H(.62, .7))} ${P(H(.84, .62))} ${P(H(.92, .02))} C${P(H(1.02, .5))} ${P(H(.86, .98))} ${P(H(.42, 1.08))}Z"/>`;
      s += line([[.22, .98], [-.25, .92], [-.62, .6]], 1.8, C.hairLite) + line([[-.35, .3], [-.42, -.1], [-.38, -.5]], 1, C.hairLite);
    }
    return s;
  }

  /* ---------- the whole figure ---------- */
  /* ---------- stick figures (preisha, Dec 24): white lines, no skin colour, but each keeps her black hair ---------- */
  const STICK = true, BONE = "#f7f3ec";
  const shade = hex => { const n = parseInt(hex.slice(1), 16), k = .72; return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * k).toString(16).padStart(2, "0")).join(""); };
  function hairCap(j, k) {                       // the hair over the top and back of the head, parted and swept back
    const ax = headAxes(j), H = (x, y) => onHead(j, ax, x * k, y * k);
    return closed([[-.98, -.62], [-1.12, .02], [-.96, .7], [-.48, 1.1], [.16, 1.16], [.68, .94], [1.0, .5], [.92, .32], [.66, .58], [.3, .7], [-.02, .58], [-.26, .34], [-.44, -.04], [-.56, -.62]].map(q => H(...q)));
  }
  // where the small head sits: just above the neck, so she has a real neck and not a long pole
  function stickHead(j, hk) { const r = j.hr * hk, u = unit(sub(j.head, j.neck)); return { ...j, head: add(j.neck, u, r * .95 + j.h * .028) }; }
  function stick(j, o) {
    // a jointed mannequin stickwoman (preisha's reference): thin ink outline, white fill, an egg head on a thin neck,
    // a chest block and a separate pelvis, segmented limbs with the joints showing, shins that flare to the feet
    const h = j.h, who = o.who || "wave", C = LOOK[who], hk = o.headK || .44, r = j.hr * hk, jj = stickHead(j, hk), c = jj.head, d = j.d;
    const INKC = "#241c2e", ow = Math.max(.4, h * .0055), FAR = "#c9cfdb";
    const sh = (path, fill = BONE) => `<path fill="${fill}" stroke="${INKC}" stroke-width="${f(ow)}" stroke-linejoin="round" d="${path}"/>`;
    const tube = (a, b, w0, w1, gap = h * .007) => {                       // a tapered segment with rounded ends, pulled back from the joints
      const u = unit(sub(b, a)), n = { x: -u.y, y: u.x }, A = add(a, u, gap), Bp = add(b, u, -gap);
      return `M${P(add(A, n, w0))} L${P(add(Bp, n, w1))} Q${P(add(Bp, u, w1 * 1.3))} ${P(add(Bp, n, -w1))} L${P(add(A, n, -w0))} Q${P(add(A, u, -w0 * 1.3))} ${P(add(A, n, w0))}Z`;
    };
    const hand = (w, e, fill) => { const u = unit(sub(w, e)), n = { x: -u.y, y: u.x }, a = add(w, u, h * .006), t = add(a, u, h * .056);
      return sh(`M${P(add(a, n, h * .016))} Q${P(add(mid(a, t), n, h * .036))} ${P(add(t, n, h * .006))} Q${P(add(t, u, h * .008))} ${P(add(t, n, -h * .008))} Q${P(add(mid(a, t), n, -h * .016))} ${P(add(a, n, -h * .01))}Z`, fill); };
    const foot = (f0, t0, k0, fill) => { const u = unit(sub(t0, f0)), dn = unit(sub(f0, k0)), b = add(f0, dn, h * .012);
      return sh(`M${P(add(f0, u, -h * .036))} L${P(add(b, u, -h * .038))} L${P(add(b, u, h * .06))} Q${P(add(add(b, u, h * .07), dn, -h * .024))} ${P(add(f0, u, h * .022))} Z`, fill); };
    const COL = o.col || { wave: "#e0413a", pony: "#f2b632" }[who] || "#e0413a", COLF = o.colFar || shade(COL);
    const leg = (k, f0, t0, fill, cf) => { const bt = mid(k, f0, .42);                // the shin, with a coloured boot from mid-shin down
      return sh(tube(j.hip, k, h * .026, h * .018), fill) + sh(tube(k, bt, h * .015, h * .022), fill) + sh(tube(bt, f0, h * .023, h * .034, h * .002), cf) + foot(f0, t0 || f0, k, cf); };
    const arm = (s0, e, w, fill, cf) => sh(tube(s0, e, h * .017, h * .014), fill) + sh(tube(e, w, h * .013, h * .01), fill) + hand(w, e, cf);
    // chest block and pelvis, built along the spine
    const waist = j.waist || mid(j.hip, j.neck), U = unit(sub(j.neck, waist)), N = { x: -U.y * d, y: U.x * d }, D = unit(sub(waist, j.hip)), M = { x: -D.y * d, y: D.x * d };
    const shoulder = add(j.neck, U, -h * .028), chestC = add(waist, U, h * .07), hipC = add(j.hip, D, -h * .01);
    // one smooth body: square-ish shoulders, a little chest, a narrow waist, rounded hips (a noodle-y stickwoman)
    const body = closed([add(shoulder, N, h * .046), add(chestC, N, h * .05), add(waist, N, h * .027), add(hipC, M, h * .04), add(add(hipC, D, -h * .03), M, h * .02),
                         add(add(hipC, D, -h * .03), M, -h * .022), add(hipC, M, -h * .042), add(waist, N, -h * .026), add(chestC, N, -h * .034), add(shoulder, N, -h * .042), add(j.neck, U, -h * .01)]);
    const sN = add(shoulder, N, -h * .03), sF = add(shoulder, N, h * .03);
    let s = "";
    s += arm(sF, j.e2, j.w2, FAR, COLF) + leg(j.k2, j.f2, j.t2, FAR, COLF);
    if (o.locks) {                                                                                    // her hair swinging behind
      const L = o.locks.map((pts, k) => lock(pts, LOCKS[who][k][3] * j.hr * .8, who));
      const z = hk / .8 * (who === "wave" ? 1.25 : 1.1), T = `translate(${f(c.x)},${f(c.y)}) scale(${f(z)}) translate(${f(-j.head.x)},${f(-j.head.y)})`;
      s += `<g transform="${T}">` + L.map(l => `<path fill="${C.hair}" d="${l.path}"/>`).join("") + L.map(l => `<path fill="none" stroke="${C.hairLite}" stroke-width="${f(h * .01 / z)}" stroke-linecap="round" d="${l.shine}"/>`).join("") + `</g>`;
    }
    s += leg(j.k1, j.f1, j.t1, BONE, COL);
    s += sh(tube(j.neck, c, h * .009, h * .008, 0)) + sh(body);
    if (o.coat) {                                                                                     // a long open coat, flaring out behind her and swaying
      const tm = o.time ?? performance.now() / 1000, sw = Math.sin(tm * 2.2) * h * .012, back = { x: -M.x, y: -M.y };
      const knee = add(j.hip, D, -h * .24), hemB = add(add(knee, M, -h * .1), { x: sw * d, y: 0 }), hemT = add(add(knee, M, -h * .03), D, -h * .03), hemF = add(knee, M, h * .03);
      s += sh(closed([add(shoulder, N, h * .03), add(shoulder, N, -h * .05), add(waist, N, -h * .045), add(j.hip, M, -h * .06), hemB, hemT, add(hemF, { x: sw * d * .5, y: 0 }), add(j.hip, M, h * .045), add(waist, N, h * .02)]), o.coatCol || BONE);
      s += `<path fill="none" stroke="${INKC}" stroke-width="${f(ow * .8)}" stroke-linecap="round" d="${open([add(shoulder, N, h * .028), add(waist, N, h * .016), add(j.hip, M, h * .04)])}"/>`;   // the open front edge
      s += sh(closed([add(j.neck, N, h * .02), add(add(j.neck, U, -h * .03), N, h * .04), add(add(j.neck, U, -h * .045), N, h * .012)]), o.coatCol || BONE);                                // a little collar
    }

    const ang = Math.atan2(c.y - j.neck.y, c.x - j.neck.x) * 180 / Math.PI + 90;
    const eggC = add(c, unit(sub(c, j.neck)), r * .06);
    s += `<ellipse fill="${BONE}" stroke="${INKC}" stroke-width="${f(ow)}" cx="${f(eggC.x)}" cy="${f(eggC.y)}" rx="${f(r * .84)}" ry="${f(r * 1.05)}" transform="rotate(${f(ang)} ${P(eggC)})"/>`;
    {                                                                                                 // a simple face: two eyes, brows, a little mouth, by her mood
      const A = headAxes(jj), Q = (x, y) => onHead(jj, A, x * hk, y * hk), fc = j.face || {}, mood = o.mood || { wave: "worry", pony: "grin" }[who] || "";
      const L = (pts, w = 1) => `<path fill="none" stroke="${INKC}" stroke-width="${f(ow * w)}" stroke-linecap="round" stroke-linejoin="round" d="${open(pts.map(q => Q(...q)))}"/>`;
      const eyes = fc.eyes || (mood === "calm" ? "lid" : "open"), mouth = fc.mouth || ({ worry: "worry", grin: "laugh", calm: "smile", determined: "flat", playful: "smile" }[mood] || "smile");
      const ang = Math.atan2(A.F.y, A.F.x) * 180 / Math.PI, [lx, ly] = fc.look || [0, 0];
      for (const [ex, k] of [[.3, 1], [.76, .8]]) {
        const e = Q(ex + lx * .05, .02 + ly * .04);
        if (eyes === "happy") s += L([[ex - .12 * k, -.02], [ex, .1], [ex + .12 * k, -.02]], 1.4);
        else if (eyes === "shut" || eyes === "blink") s += L([[ex - .12 * k, .02], [ex + .12 * k, .02]], 1.4);
        else { const ry = (eyes === "lid" ? .1 : eyes === "wide" ? .22 : .17) * r * k;
          s += `<ellipse fill="${INKC}" cx="${f(e.x)}" cy="${f(e.y)}" rx="${f(r * .085 * k)}" ry="${f(ry)}" transform="rotate(${f(ang + 90)} ${P(e)})"/>`;
          if (eyes === "lid") s += L([[ex - .14 * k, .12], [ex + .14 * k, .1]], 1.3); }
      }
      const bw = { worry: [[.18, .3], [.4, .38], [.66, .38], [.86, .3]], determined: [[.18, .4], [.42, .3], [.64, .3], [.88, .4]], grin: [[.16, .32], [.4, .4], [.66, .4], [.88, .34]] }[mood] || [[.17, .32], [.42, .36], [.64, .36], [.88, .32]];
      s += L(bw.slice(0, 2), 1.1) + L(bw.slice(2), .9);
      if (mouth === "laugh") s += `<path fill="${INKC}" d="${closed([Q(.36, -.4), Q(.78, -.38), Q(.7, -.62), Q(.48, -.64)])}"/>`;
      else if (mouth === "gasp" || mouth === "o") { const m = Q(.56, -.5); s += `<ellipse fill="${INKC}" cx="${f(m.x)}" cy="${f(m.y)}" rx="${f(r * .09)}" ry="${f(r * .13)}" transform="rotate(${f(ang + 90)} ${P(m)})"/>`; }
      else if (mouth === "worry") s += L([[.38, -.52], [.48, -.46], [.6, -.5], [.72, -.45]], 1.1);
      else if (mouth === "flat") s += L([[.42, -.48], [.7, -.5]], 1.2);
      else s += L([[.36, -.42], [.54, -.54], [.74, -.42]], 1.2);
    }
    if (o.cap !== false) s += `<path fill="${C.hair}" d="${hairCap(jj, hk)}"/>`;
    if (o.cap !== false) { const A = headAxes(jj), Q = (x, y) => onHead(jj, A, x * hk, y * hk); s += `<path fill="none" stroke="${C.hairLite}" stroke-width="${f(r * .14)}" stroke-linecap="round" d="${open([Q(-.7, .62), Q(-.2, .96), Q(.36, .9)])}"/>`; }
    if (who === "pony") { const q = onHead(jj, headAxes(jj), -.72 * hk / .8, .72 * hk / .8); s += `<circle fill="${C.suit}" cx="${f(q.x)}" cy="${f(q.y)}" r="${f(j.hr * .1)}"/>`; }
    if (who === "wave") {                                                                              // her red ribbon, tied at the back and trailing
      const A = headAxes(jj), Q = (x, y) => onHead(jj, A, x * hk, y * hk), tm = o.time ?? performance.now() / 1000, w = Math.sin(tm * 6) * .25;
      s += `<path fill="#e0413a" d="${closed([Q(-.85, .55), Q(-1.6, .2 + w), Q(-2.1, -.3 + w * 1.6), Q(-1.7, -.2 + w), Q(-1.0, .3)])}"/>` + `<circle fill="#e0413a" cx="${f(Q(-.9, .5).x)}" cy="${f(Q(-.9, .5).y)}" r="${f(r * .22)}"/>`;
    }
    if (who === "pony") {                                                                              // swim goggles pushed up on her head
      const A = headAxes(jj), Q = (x, y) => onHead(jj, A, x * hk, y * hk);
      s += `<path fill="none" stroke="#f2b632" stroke-width="${f(r * .16)}" d="${open([Q(-.9, .3), Q(-.2, .95), Q(.55, .85)])}"/>` + [Q(.15, 1.0), Q(.62, .82)].map(g => `<circle fill="#7fe3f0" stroke="#f2b632" stroke-width="${f(r * .1)}" cx="${f(g.x)}" cy="${f(g.y)}" r="${f(r * .2)}"/>`).join("");
    }
    if (o.extra) s += o.extra(jj, hk, sh);
    s += arm(sN, j.e1, j.w1, BONE, COL);
    return `<g class="fig swim stick"${o.op !== undefined && o.op < 1 ? ` opacity="${f(o.op)}"` : ""} filter="url(#swim-soft)">${s}</g>`;
  }
  function paint(j, o = {}) {
    if (STICK) return stick(j, o);
    const h = j.h, d = j.d, who = o.who || "wave", C = LOOK[who], sw = Math.max(.6, h * .008);
    const O = `stroke="${C.ink}" stroke-width="${f(sw * 2)}" stroke-linejoin="round"`;
    const shape = (list, fill, dark) => {                                        // outline everything first, then fill on top: no seams inside
      let s = `<path fill="${C.ink}" ${O} d="${list.map(l => l.path).join("")}"/>`;
      for (const l of list) s += `<path fill="${fill}" d="${l.path}"/>`;
      for (const l of list) if (l.dark) s += `<path fill="${dark}" d="${l.dark}"/>`;
      return s;
    };
    // the torso, along pelvis -> waist -> neck: [where, front, back]
    const U = unit(sub(j.neck, j.waist)), D = unit(sub(j.waist, j.hip)), lu = Math.hypot(j.neck.x - j.waist.x, j.neck.y - j.waist.y), ld = Math.hypot(j.waist.x - j.hip.x, j.waist.y - j.hip.y);
    const tor = (s, m) => {
      const c = s < 1 ? add(j.hip, D, ld * s) : add(j.waist, U, lu * (s - 1)), k = clamp((s - .6) / .8), t = unit(mid(D, U, k)), n = { x: -t.y * d, y: t.x * d };
      return add(c, n, m * h);
    };
    const front = [[-.5, .02], [-.2, .05], [.2, .058], [.65, .047], [1, .042], [1.25, .05], [1.5, .072], [1.68, .06], [1.85, .036], [2, .021]].map(a => tor(...a));
    const back = [[2, -.024], [1.88, -.05], [1.7, -.058], [1.35, -.046], [1, -.04], [.65, -.048], [.25, -.074], [-.15, -.078], [-.42, -.05]].map(a => tor(...a));
    const torso = { path: closed([...front, ...back]) };
    const nk = unit(sub(j.head, j.neck)), nn = { x: -nk.y * d, y: nk.x * d }, nb = add(j.neck, U, -.02 * h), nt = add(j.head, nk, -.4 * j.hr);
    const neck = { path: `M${P(add(nb, nn, .024 * h))} L${P(add(nt, nn, .016 * h))} L${P(add(nt, nn, -.026 * h))} L${P(add(nb, nn, -.028 * h))}Z` };
    const sN = tor(1.74, -.02), sF = tor(1.72, .026);                            // near and far shoulder: she's turned a little toward us
    const hN = tor(0, -.012), hF = tor(0, .012);
    const armN = [limb(sN, j.e1, j.w1, d, ARM, h), { path: hand(j.w1, j.n1, d, h) }], armF = [limb(sF, j.e2, j.w2, d, ARM, h), { path: hand(j.w2, j.n2, d, h) }];
    const legN = [limb(hN, j.k1, j.f1, d, LEG, h), { path: foot(j.f1, j.t1, j.k1, d, h) }], legF = [limb(hF, j.k2, j.f2, d, LEG, h), { path: foot(j.f2, j.t2, j.k2, d, h) }];

    let s = "";
    // hair behind her
    let locks = "";
    if (o.locks) {
      const L = o.locks.map((pts, k) => lock(pts, LOCKS[who][k][3] * j.hr * .62, who)), all = L.map(l => l.path);
      locks = `<path fill="${C.hairInk}" stroke="${C.hairInk}" stroke-width="${f(sw * 2)}" stroke-linejoin="round" d="${all.join("")}"/>` + all.map(p => `<path fill="${C.hair}" d="${p}"/>`).join("") +
        L.map(l => `<path fill="none" stroke="${C.hairLite}" stroke-width="${f(sw * 1.5)}" stroke-linecap="round" d="${l.shine}"/>`).join("");
      if (who === "pony") { const c = onHead(j, headAxes(j), -.78, .8); locks += `<circle fill="${C.suit}" ${O.replace(f(sw * 2), f(sw))} cx="${f(c.x)}" cy="${f(c.y)}" r="${f(j.hr * .26)}"/>`; }
    }
    s += shape(armF, C.shade, C.shade) + shape(legF, C.shade, C.shade);
    s += locks;
    s += shape([neck, torso, ...legN], C.skin, C.shade);
    s += `<path fill="${C.shade}" d="M${P(add(nt, nn, .016 * h))} L${P(add(nt, nn, -.026 * h))} L${P(add(nb, nn, -.028 * h))} Q${P(add(nb, nn, .0))} ${P(add(mid(nb, nt), nn, .02 * h))}Z"/>`;   // shadow under the chin
    // the swimsuit
    const suitF = front.slice(1, 7), suitB = back.slice(3, 8);
    const strapF = tor(1.62, .064), strapB = tor(1.42, -.05), top = tor(1.8, .008), pit = tor(1.5, .0);
    const suit = `M${P(suitF[0])}${through(suitF)} L${P(strapF)} Q${P(tor(1.66, .03))} ${P(add(top, U, .012 * h))} L${P(tor(1.82, -.012))} Q${P(tor(1.55, .004))} ${P(strapB)} L${P(suitB[0])}${through(suitB)} Q${P(tor(.5, -.05))} ${P(tor(.42, -.012))} Q${P(tor(.3, .03))} ${P(suitF[0])}Z`;
    s += `<path fill="${C.suit}" stroke="${C.ink}" stroke-width="${f(sw)}" stroke-linejoin="round" d="${suit}"/>`;
    s += `<path fill="${C.suitShade}" d="M${P(strapB)} L${P(suitB[0])}${through(suitB)} Q${P(tor(.5, -.05))} ${P(tor(.42, -.02))} Q${P(tor(1, -.01))} ${P(tor(1.3, -.02))}Z"/>`;
    if (who === "pony") s += `<path fill="${C.trim}" d="M${P(tor(1.08, .043))} L${P(tor(.8, .046))} Q${P(tor(.75, 0))} ${P(tor(.62, -.046))} L${P(tor(.9, -.04))} Q${P(tor(1.0, 0))} ${P(tor(1.08, .043))}Z"/>`;
    else s += `<path fill="none" stroke="${C.trim}" stroke-width="${f(sw * 1.6)}" stroke-linecap="round" d="M${P(tor(1.6, .058))} Q${P(tor(1.62, .03))} ${P(add(top, U, .008 * h))}"/><path fill="none" stroke="${C.trim}" stroke-width="${f(sw * 1.6)}" d="M${P(tor(1.02, .04))} Q${P(tor(.94, 0))} ${P(tor(1.02, -.038))}"/>`;
    s += head(j, C, who, sw);
    s += shape(armN, C.skin, C.shade);
    return `<g class="fig swim"${o.op !== undefined && o.op < 1 ? ` opacity="${f(o.op)}"` : ""} filter="url(#swim-soft)">${s}</g>`;
  }
  const DEFS = `<filter id="swim-soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.4" flood-color="#0b1a3a" flood-opacity=".5"/></filter>`;

  window.Swim = { joints, hair, paint, DEFS, closed, open, LOOK, LOCKS, SHAPE, headAxes, onHead, STICK, hairCap, stickHead };   // LOOK/LOCKS/SHAPE: chars.js adds its own girl
})();
