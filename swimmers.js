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
  const shade = (hex, k = .72) => { const n = parseInt(hex.slice(1), 16); return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * k).toString(16).padStart(2, "0")).join(""); };
  function hairCap(j, k) {                       // the hair over the top and back of the head, parted and swept back
    const ax = headAxes(j), H = (x, y) => onHead(j, ax, x * k, y * k);
    return closed([[-.98, -.62], [-1.12, .02], [-.96, .7], [-.48, 1.1], [.16, 1.16], [.68, .94], [1.0, .5], [.92, .32], [.66, .58], [.3, .7], [-.02, .58], [-.26, .34], [-.44, -.04], [-.56, -.62]].map(q => H(...q)));
  }
  // where the small head sits: just above the neck, so she has a real neck and not a long pole
  /* Proportions measured from preisha's references (Ichi / Fuze / Thief), in head diameters Hd, with the whole figure 4 Hd tall:
     a round head of 1 Hd sitting almost straight on the body (neck .15 Hd wide), torso .6 Hd at the chest, .45 at the waist,
     noodle arms .15 Hd thick with big mitten hands (.65 Hd), legs .25 Hd at the hip flaring to .6 at the ankle into big boots
     (.9 Hd long), a black outline about .035 Hd. Hd = .25 of her height. */
  const HK = .83;                                  // head radius = .125 h  (j.hr is .15 h)
  function stickHead(j, hk = HK) { const r = j.hr * hk, u = unit(sub(j.head, j.neck)); return { ...j, head: add(j.neck, u, r * .92 + j.h * .012) }; }
  // ---- paper cut-out stickwomen (preisha's pick, Dec 24): no outlines, cream round head, A-line coat in her colour with a folded darker side,
  // light limbs so they read on the blue water, dot eyes, blush, one accessory each. Colours come from the pond painting.
  const PAPER = true, CREAM = "#fbf6ec", LIMB = "#eee5d4", PINK = "#f4a3b4", PINK_INK = "#24365c";
  const PGIRL = { wave: { col: "#e0634e", mood: "nervous", acc: "bow" }, pony: { col: "#e8b33a", mood: "bold", acc: "goggles" } };
  function paper(j, o) {
    const h = j.h, d = j.d, who = o.who || "wave", G = { ...(PGIRL[who] || {}), ...o }, COL = G.col || "#e0634e", ink = PINK_INK;
    const hk = 1.2, jj = stickHead(j, hk), r = j.hr * hk, c = jj.head, tm = o.time ?? performance.now() / 1000;
    const L = (pts, w, col) => `<path d="${open(pts)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const C = (p, rr, fill, op = "") => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(rr)}" fill="${fill}"${op}/>`;
    const E = (p, rx, ry, fill, a = 0) => `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" transform="rotate(${f(a)} ${f(p.x)} ${f(p.y)})"/>`;
    const lw = h * .05, aw = h * .052;
    const shoe = (f0, t0, k0, fill) => { const a = Math.atan2((t0 || f0).y - k0.y, 0) ; const fw = t0 ? unit(sub(t0, f0)) : { x: d, y: 0 }; return E(add(f0, fw, h * .02), h * .055, h * .032, fill, Math.atan2(fw.y, fw.x) * 180 / Math.PI); };
    let s = "";
    s += L([j.hip, j.k2, j.f2], lw, shade(LIMB)) + shoe(j.f2, j.t2, j.k2, shade(COL));
    s += L([j.hip, j.k1, j.f1], lw, LIMB) + shoe(j.f1, j.t1, j.k1, COL);
    const shF = mid(j.neck, j.hip, .12);
    s += L([shF, j.e2, j.w2], aw, shade(LIMB, .9)) + C(j.w2, aw * .62, shade(LIMB, .9));
    // the coat: neck to just below the hips, flaring, with a little sway
    const U = unit(sub(j.neck, j.hip)), N = { x: -U.y * d, y: U.x * d }, sw = Math.sin(tm * 2.4) * h * .008;
    const top = add(j.neck, U, -h * .01), bot = add(add(j.hip, U, -h * .1), N, sw);
    const pTL = add(top, N, -h * .055), pTR = add(top, N, h * .055), pBL = add(bot, N, -h * .17), pBR = add(bot, N, h * .17), pBM = add(bot, U, -h * .02);
    s += `<path fill="${COL}" d="M${P(pTL)} L${P(pBL)} Q${P(pBM)} ${P(pBR)} L${P(pTR)} Q${P(add(top, U, h * .015))} ${P(pTL)}Z"/>`;
    s += `<path fill="${shade(COL, .86)}" d="M${P(add(top, N, -h * .002))} L${P(pTL)} L${P(pBL)} Q${P(add(pBM, N, -h * .08))} ${P(add(add(bot, N, -h * .01), U, -h * .025))}Z"/>`;   // the folded back half
    // head
    s += C(c, r, CREAM) + `<path fill="#000" opacity=".06" d="M${f(c.x - d * r * .2)},${f(c.y - r * .98)} A${f(r)},${f(r)} 0 0 ${d > 0 ? 0 : 1} ${f(c.x - d * r * .2)},${f(c.y + r * .98)} A${f(r * 1.3)},${f(r * 1.3)} 0 0 ${d > 0 ? 1 : 0} ${f(c.x - d * r * .2)},${f(c.y - r * .98)}Z"/>`;
    // face, a little toward the way she faces
    const fc = j.face || {}, gaze = fc.look || [0, 0];
    const cx = c.x + d * r * .14 + gaze[0] * r * .08, ey = c.y + r * .12 + (gaze[1] || 0) * -r * .06, ex = r * .4, e = r * .12;
    // playful faces only, and they keep changing: each girl cycles through her own set of happy looks, and blinks
    const SETS = { nervous: ["giggle", "grin", "wink", "ooh"], bold: ["grin", "wink", "tongue", "grin"], calm: ["smile", "content", "ooh", "smile"],
                   determined: ["tongue", "grin", "wink", "smirk"], playful: ["wink", "giggle", "grin", "tongue"] };
    const mood0 = { worry: "nervous", grin: "bold" }[G.mood] || G.mood || "calm", set = SETS[mood0] || SETS.playful;
    const seed = { wave: 0, pony: 1.3, bob: 2.1 }[who] || 0, beat = Math.floor((tm + seed) / 1.7);
    let look = set[(beat % set.length + set.length) % set.length];
    if (fc.mouth === "laugh" || fc.eyes === "happy") look = "giggle"; else if (fc.mouth === "gasp" || fc.mouth === "o") look = "ooh";
    if (o.reading && o.flipping) look = "ooh";
    const blink = ((tm + seed * 1.7) % 3.3) < .12 || fc.eyes === "blink" || fc.eyes === "shut";
    if (o.profile) {                                                                                   // side view: one eye near the front, a little nose, the mouth at the front edge
      const q34 = 1;                                                                                      // three-quarter: two eyes, the far one peeking (preisha's pick)
      const fx = c.x + d * r * (q34 ? .22 : .5), fy = c.y + r * .2, k = e * 1.1;
      if (q34) { const gx = c.x + d * r * .72; s += (blink || look === "content") ? L([{ x: gx - k, y: fy }, { x: gx, y: fy + k * .8 }, { x: gx + k * .7, y: fy }], k * .8, ink) : (look === "giggle" || look === "wink") ? L([{ x: gx - k, y: fy + k * .3 }, { x: gx, y: fy - k * .6 }, { x: gx + k * .7, y: fy + k * .3 }], k * .8, ink) : E({ x: gx, y: fy }, k * .8, k * 1.15, ink) + E({ x: gx + d * k * .22, y: fy - k * .42 }, k * .26, k * .36, "#fff"); }
      if (blink || look === "content") s += L([{ x: fx - k * 1.3, y: fy }, { x: fx, y: fy + k }, { x: fx + k * 1.3, y: fy }], k * .9, ink);
      else if (look === "giggle" || look === "wink") s += L([{ x: fx - k * 1.3, y: fy + k * .4 }, { x: fx, y: fy - k * .7 }, { x: fx + k * 1.3, y: fy + k * .4 }], k * .9, ink);
      else s += C({ x: fx, y: fy }, k * 1.2, ink) + C({ x: fx + d * k * .4, y: fy - k * .4 }, k * .42, "#fff");
      if (look === "ooh" || look === "grin") { const by = G.glasses ? k * 1.3 : 0; s += L([{ x: fx - k * 1.2, y: fy - k * 2.4 - by }, { x: fx + d * k * .1, y: fy - k * 2.9 - by }, { x: fx + k * 1.2, y: fy - k * 2.5 - by }], k * .6, ink); }
      s += E({ x: c.x + d * r * (q34 ? .02 : .3), y: fy + k * 2.4 }, k * 1.6, k * (look === "giggle" ? 1.2 : .95), PINK) + (q34 ? E({ x: c.x + d * r * .84, y: fy + k * 2.2 }, k * .8, k * .8, PINK) : "");
      const mx = c.x + d * r * (q34 ? .5 : .7), my2 = c.y + r * .55;
      if (G.glasses) { const gr = k * 2.3, gx2 = c.x + d * r * .74, rim = `fill="none" stroke="${ink}" stroke-width="${f(k * .4)}"`;
        s += `<circle ${rim} cx="${f(fx)}" cy="${f(fy)}" r="${f(gr)}"/><ellipse ${rim} cx="${f(gx2)}" cy="${f(fy)}" rx="${f(gr * .5)}" ry="${f(gr)}"/><path ${rim} d="M${f(fx + d * gr)},${f(fy - k * .3)} L${f(gx2 - d * gr * .5)},${f(fy - k * .3)}"/>`; }
      if (look === "grin" || look === "giggle") s += `<path d="M${f(mx - d * k * 1.4)},${f(my2 - k * .3)} Q${f(mx)},${f(my2 + k * 2.2)} ${f(mx + d * k * 1.1)},${f(my2 - k * .7)}Z" fill="${ink}"/>`;
      else if (look === "ooh") s += E({ x: mx + d * k * .3, y: my2 + k * .3 }, k * .7, k * .95, ink);
      else if (look === "tongue") s += L([{ x: mx - d * k * 1.3, y: my2 - k * .2 }, { x: mx, y: my2 + k * .6 }, { x: mx + d * k * 1, y: my2 - k * .4 }], k * .7, ink) + E({ x: mx + d * k * .9, y: my2 + k * .5 }, k * .6, k * .45, "#e8607a");
      else s += L([{ x: mx - d * k * 1.3, y: my2 - k * .2 }, { x: mx, y: my2 + k * .7 }, { x: mx + d * k * 1.1, y: my2 - k * .4 }], k * .7, ink);
    } else {
    const DOT = x => C({ x, y: ey }, e * 1.15, ink) + C({ x: x + e * .4, y: ey - e * .4 }, e * .4, "#fff");
    const ARC = x => L([{ x: x - e * 1.4, y: ey + e * .4 }, { x, y: ey - e * .7 }, { x: x + e * 1.4, y: ey + e * .4 }], e * .9, ink);   // happy closed eye ^
    const DOWN = x => L([{ x: x - e * 1.4, y: ey }, { x, y: ey + e * 1.1 }, { x: x + e * 1.4, y: ey }], e * .9, ink);                 // content closed eye
    const lE = cx - ex, rE = cx + ex;
    if (blink) s += DOWN(lE) + DOWN(rE);
    else if (look === "giggle") s += ARC(lE) + ARC(rE);
    else if (look === "content") s += DOWN(lE) + DOWN(rE);
    else if (look === "wink" || look === "smirk") s += d > 0 ? DOT(lE) + ARC(rE) : ARC(lE) + DOT(rE);
    else s += DOT(lE) + DOT(rE);
    if (look === "ooh" || look === "grin") s += L([{ x: lE - e * 1.2, y: ey - e * 2.5 }, { x: lE, y: ey - e * 3 }, { x: lE + e * 1.2, y: ey - e * 2.6 }], e * .6, ink) + L([{ x: rE - e * 1.2, y: ey - e * 2.6 }, { x: rE, y: ey - e * 3 }, { x: rE + e * 1.2, y: ey - e * 2.5 }], e * .6, ink);   // raised happy brows
    s += E({ x: cx - ex * 1.45, y: ey + e * 2.4 }, e * 1.7, e * (look === "giggle" ? 1.25 : 1), PINK) + E({ x: cx + ex * 1.45, y: ey + e * 2.4 }, e * 1.7, e * (look === "giggle" ? 1.25 : 1), PINK);
    const my = ey + e * 3;
    if (look === "grin" || look === "giggle") s += `<path d="M${f(cx - e * 2.1)},${f(my - e * .6)} Q${f(cx)},${f(my + e * 3.2)} ${f(cx + e * 2.1)},${f(my - e * .6)}Z" fill="${ink}"/><path d="M${f(cx - e * .9)},${f(my + e * 1.2)} Q${f(cx)},${f(my + e * .5)} ${f(cx + e * .9)},${f(my + e * 1.2)} Q${f(cx)},${f(my + e * 2)} ${f(cx - e * .9)},${f(my + e * 1.2)}Z" fill="#e8607a"/>`;
    else if (look === "ooh") s += E({ x: cx, y: my + e * .5 }, e * .9, e * 1.2, ink);
    else if (look === "tongue") s += L([{ x: cx - e * 1.6, y: my - e * .3 }, { x: cx, y: my + e * .7 }, { x: cx + e * 1.6, y: my - e * .3 }], e * .7, ink) + `<path d="M${f(cx + d * e * .1)},${f(my + e * .5)} q${f(d * e * .3)},${f(e * 1.8)} ${f(d * e * 1.2)},${f(e * .2)}z" fill="#e8607a"/>`;
    else if (look === "smirk") s += L([{ x: cx - e * 1.4 * d, y: my + e * .2 }, { x: cx + e * .4 * d, y: my + e * .4 }, { x: cx + e * 1.6 * d, y: my - e * .6 }], e * .7, ink);
    else s += L([{ x: cx - e * 1.6, y: my - e * .3 }, { x: cx, y: my + e * 1 }, { x: cx + e * 1.6, y: my - e * .3 }], e * .7, ink);
    }
    if (G.acc === "scarf") {
      const nk = add(c, unit(sub(c, j.neck)), -r * .92), wv = Math.sin(tm * 3) * h * .012;
      s += `<path fill="#2c7340" d="M${P(add(nk, N, -h * .07))} Q${P(add(nk, U, -h * .05))} ${P(add(nk, N, h * .07))} L${P(add(add(nk, N, h * .07), U, -h * .045))} Q${P(add(nk, U, -h * .1))} ${P(add(add(nk, N, -h * .07), U, -h * .045))}Z"/>`
         + `<path fill="#2c7340" d="M${P(add(add(nk, N, -h * .02), U, -h * .06))} L${P(add(add(add(nk, N, -h * .05 + wv), U, -h * .2), N, 0))} L${P(add(add(nk, N, -h * .1 + wv), U, -h * .19))} L${P(add(add(nk, N, -h * .06), U, -h * .055))}Z"/>`;
    }
    // her accessory
    const X = (k) => c.x + k * r, Y = (k) => c.y + k * r;
    if (G.acc === "bow") { const w = Math.sin(tm * 6) * .06; s += `<path fill="${COL}" d="M${f(X(.35))},${f(Y(-.85))} l${f(-r * .55)},${f(-r * (.35 + w))} l${f(r * .05)},${f(r * .65)}z M${f(X(.35))},${f(Y(-.85))} l${f(r * .55)},${f(-r * (.3 - w))} l${f(-r * .1)},${f(r * .65)}z"/>` + C({ x: X(.35), y: Y(-.85) }, r * .14, shade(COL, .9)); }
    if (G.acc === "goggles") s += `<path d="M${f(X(-.95))},${f(Y(-.25))} Q${f(X(0))},${f(Y(-1.05))} ${f(X(.95))},${f(Y(-.25))}" fill="none" stroke="${COL}" stroke-width="${f(r * .16)}"/>` + C({ x: X(-.3 * d), y: Y(-.72) }, r * .25, "#9fe0ea") + C({ x: X(.3 * d), y: Y(-.72) }, r * .25, "#9fe0ea");
    if (G.beanie) {                                                                                   // a green knit beanie: a dome over the top, a ribbed cuff, a pom-pom
      const bc2 = "#3f8f4f", rib = shade(bc2, .82);
      s += `<path fill="${bc2}" d="M${f(X(-1.02))},${f(Y(-.28))} Q${f(X(-1.05))},${f(Y(-1.22))} ${f(X(0))},${f(Y(-1.2))} Q${f(X(1.05))},${f(Y(-1.22))} ${f(X(1.02))},${f(Y(-.28))} Z"/>`;
      s += `<path fill="${rib}" d="M${f(X(-1.06))},${f(Y(-.18))} Q${f(X(0))},${f(Y(-.5))} ${f(X(1.06))},${f(Y(-.18))} L${f(X(1.03))},${f(Y(-.46))} Q${f(X(0))},${f(Y(-.78))} ${f(X(-1.03))},${f(Y(-.46))} Z"/>`;
      for (let q = -3; q <= 3; q++) s += `<path fill="none" stroke="${shade(bc2, .65)}" stroke-width="${f(r * .05)}" d="M${f(X(q * .28))},${f(Y(-.3 - (1 - Math.abs(q) / 4) * .22))} l0,${f(-r * .26)}"/>`;
      s += C({ x: X(.08), y: Y(-1.28) }, r * .2, "#e9f2df") + C({ x: X(.13), y: Y(-1.33) }, r * .08, "#fff");
    }
    if (G.acc === "beret") s += `<path fill="${COL}" d="M${f(X(-1.05))},${f(Y(-.45))} Q${f(X(-.7))},${f(Y(-1.35))} ${f(X(.3))},${f(Y(-1.15))} Q${f(X(1.15))},${f(Y(-.9))} ${f(X(.9))},${f(Y(-.5))} Q${f(X(0))},${f(Y(-.75))} ${f(X(-1.05))},${f(Y(-.45))}z"/>` + C({ x: X(.05), y: Y(-1.22) }, r * .12, COL);
    if (o.extra) s += o.extra(jj, hk, (path, fill) => `<path fill="${fill}" d="${path}"/>`);
    s += L([shF, j.e1, j.w1], aw, CREAM) + C(j.w1, aw * .62, CREAM);
    return `<g class="fig swim stickw paper"${o.op !== undefined && o.op < 1 ? ` opacity="${f(o.op)}"` : ""}>${s}</g>`;
  }
  function stick(j, o) {
    if (PAPER) return paper(j, o);
    const h = j.h, who = o.who || "wave", C = LOOK[who], hk = HK, r = j.hr * hk, jj = stickHead(j, hk), c = jj.head, d = j.d, Hd = h * .25;
    const INKC = "#141018", ow = Math.max(.5, Hd * .035), FAR = "#d9dde6";
    const COL = o.col || { wave: "#e0413a", pony: "#f2b632" }[who] || "#e0413a", COLF = o.colFar || shade(COL);
    const sh = (path, fill = BONE) => `<path fill="${fill}" stroke="${INKC}" stroke-width="${f(ow)}" stroke-linejoin="round" stroke-linecap="round" d="${path}"/>`;
    // a smooth noodle along pts with half-widths ws (one per point), rounded at both ends
    const noodle = (pts, ws) => {
      const n = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], u = unit(sub(b, a)); return { x: -u.y, y: u.x }; });
      const L = pts.map((p, i) => add(p, n[i], ws[i])), R = pts.map((p, i) => add(p, n[i], -ws[i])).reverse();
      const e0 = unit(sub(pts[0], pts[1])), e1 = unit(sub(pts[pts.length - 1], pts[pts.length - 2]));
      return closed([...L, add(pts[pts.length - 1], e1, ws[ws.length - 1] * .7), ...R, add(pts[0], e0, ws[0] * .7)]);
    };
    const hand = (w, e, fill) => {                                 // a big open cartoon hand like Fuze's: palm, three fat fingers and a thumb, ~.6 Hd
      const u = unit(sub(w, e)), n = { x: -u.y * d, y: u.x * d }, L = (x, y) => add(add(w, u, x * Hd), n, y * Hd);
      const rot = (a, l) => ({ x: Math.cos(a) * l, y: Math.sin(a) * l });
      const parts = [noodle([L(.02, 0), L(.2, 0)], [Hd * .11, Hd * .15])];
      for (const [y, a, l] of [[.11, .32, .24], [.03, .08, .28], [-.06, -.18, .25], [-.13, -.42, .2]]) { const k = L(.22, y), t = rot(a, l); parts.push(noodle([k, add(add(k, u, t.x * Hd), n, t.y * Hd)], [Hd * .045, Hd * .042])); }
      const tb = L(.08, .1), tt = rot(1.05, .17); parts.push(noodle([tb, add(add(tb, u, tt.x * Hd), n, tt.y * Hd)], [Hd * .05, Hd * .042]));
      const all = parts.join("");
      return `<path fill="${INKC}" stroke="${INKC}" stroke-width="${f(ow * 2)}" stroke-linejoin="round" d="${all}"/><path fill="${fill}" d="${all}"/>`;   // outline first, then fill: no seams between fingers
    };
    const boot = (f0, t0, k0, fill) => {                           // a big rounded boot, .9 Hd long, .55 Hd tall
      const fw = unit(sub(t0, f0)), up = unit(sub(k0, f0)), sole = add(f0, up, -Hd * .06);
      return sh(closed([add(add(f0, up, Hd * .42), fw, -Hd * .202), add(add(f0, up, Hd * .42), fw, Hd * .144), add(add(sole, up, Hd * .2), fw, Hd * .396), add(sole, fw, Hd * .446), add(sole, fw, -Hd * .230), add(add(sole, up, Hd * .15), fw, -Hd * .259)]), fill);
    };
    const leg = (k, f0, t0, fill, cf) => sh(noodle([j.hip, k, add(f0, unit(sub(k, f0)), Hd * .3)], [Hd * .13, Hd * .17, Hd * .3]), fill) + boot(f0, t0 || add(f0, { x: d, y: 0 }), k, cf);
    const arm = (s0, e, w, fill, cf) => sh(noodle([s0, e, w], o.coat ? [Hd * .1, Hd * .1, Hd * .1] : [Hd * .075, Hd * .075, Hd * .075]), fill) + sh(noodle([mid(e, w, .3), w], [Hd * .11, Hd * .12]), cf) + hand(w, e, cf);
    // torso: a soft noodle body, .6 Hd at the chest, .45 at the waist, .55 at the hips
    const waist = j.waist || mid(j.hip, j.neck), U = unit(sub(j.neck, waist));
    const shoulder = add(j.neck, U, -Hd * .12), chest = mid(shoulder, waist, .35);
    const body = sh(noodle([add(j.neck, U, Hd * .02), shoulder, chest, waist, j.hip, add(j.hip, unit(sub(j.hip, waist)), Hd * .12)], [Hd * .1, Hd * .27, Hd * .3, Hd * .22, Hd * .27, Hd * .2]));
    const N = { x: -U.y * d, y: U.x * d };
    const sN = add(shoulder, N, -Hd * .14), sF = add(shoulder, N, Hd * .14);
    let s = "";
    s += arm(sF, j.e2, j.w2, FAR, COLF) + leg(j.k2, j.f2, j.t2, FAR, COLF);
    s += leg(j.k1, j.f1, j.t1, BONE, COL);
    if (o.coat) {                                                                                     // Ichi-style cape coat: two panels from a ruff collar, flaring to pointed tails
      const tm = o.time ?? performance.now() / 1000, sw = Math.sin(tm * 2.2) * Hd * .06, G = { x: 0, y: 1 }, X = { x: 1, y: 0 };
      const top = add(j.neck, U, -Hd * .05), hy = Math.max(j.hip.y + Hd * 1.0, top.y + Hd * 1.9), hx = j.hip.x;
      for (const side of [-1, 1]) {
        const sgn = side * d, inner = add({ x: hx, y: j.hip.y }, X, sgn * Hd * .06);
        const pts = [add(top, N, side * Hd * .1), add(add(top, N, side * Hd * .34), U, -Hd * .12), add(add(waist, N, side * Hd * .5), G, Hd * .1),
                     { x: hx + sgn * Hd * .92 + sw, y: hy + Hd * .08 },                                 // the pointed tail
                     { x: hx + sgn * Hd * .62 + sw * .7, y: hy - Hd * .14 }, { x: hx + sgn * Hd * .4 + sw * .5, y: hy - Hd * .02 },
                     { x: hx + sgn * Hd * .22 + sw * .4, y: hy - Hd * .08 }, inner, add(waist, N, side * Hd * .08), add(top, N, side * Hd * .04)];
        s += sh(closed(pts), side * d < 0 ? (o.coatCol ? shade(o.coatCol) : FAR) : (o.coatCol || BONE));
      }
      let ruff = "";                                                                                  // the frilly collar
      for (let i = -2; i <= 2; i++) { const q = add(add(top, N, i * Hd * .075), U, Hd * .02 - Math.abs(i) * Hd * .015); ruff += sh(`M${P(add(q, X, Hd * .055))} A${f(Hd * .055)},${f(Hd * .055)} 0 1 0 ${P(add(q, X, -Hd * .055))} A${f(Hd * .055)},${f(Hd * .055)} 0 1 0 ${P(add(q, X, Hd * .055))}Z`); }
      s += ruff;
    }
    if (!o.coat) s += body;
    s += sh(noodle([j.neck, add(c, unit(sub(j.neck, c)), r * .8)], [Hd * .075, Hd * .075]));
    s += sh(`M${P(add(c, { x: r, y: 0 }))} A${f(r)},${f(r)} 0 1 0 ${P(add(c, { x: -r, y: 0 }))} A${f(r)},${f(r)} 0 1 0 ${P(add(c, { x: r, y: 0 }))}Z`);
    {                                                                                                 // faces copied from her references, one look per mood
      const A = headAxes(jj), Q = (x, y) => onHead(jj, A, x * hk, y * hk), fc = j.face || {}, mood = o.mood || { wave: "worry", pony: "grin" }[who] || "";
      const L = (pts, w = 1) => `<path fill="none" stroke="${INKC}" stroke-width="${f(ow * w)}" stroke-linecap="round" stroke-linejoin="round" d="${open(pts.map(q => Q(...q)))}"/>`;
      const F = (pts, fill = INKC, w = .9) => `<path fill="${fill}" stroke="${INKC}" stroke-width="${f(ow * w)}" stroke-linejoin="round" d="${closed(pts.map(q => Q(...q)))}"/>`;
      const dot = (x, y, rr, fill) => { const p = Q(x, y); return `<circle fill="${fill}" cx="${f(p.x)}" cy="${f(p.y)}" r="${f(rr * r)}"/>`; };
      const [lx, ly] = fc.look || [0, 0];
      // eye style by mood (a pose can override for a moment: happy squint, wide gasp, blink)
      let eye = { calm: "lid", determined: "angry", playful: "round", grin: "round", worry: "worried" }[mood] || "round";
      if (fc.eyes === "happy") eye = "squint"; else if (fc.eyes === "wide") eye = "round"; else if (fc.eyes === "shut" || fc.eyes === "blink") eye = "shut";
      let mouth = { calm: "line", determined: "frown", playful: "smile", grin: "teeth", worry: "wobble" }[mood] || "smile";
      if (fc.mouth === "laugh") mouth = "teeth"; else if (fc.mouth === "gasp" || fc.mouth === "o") mouth = "o"; else if (fc.mouth === "worry") mouth = "wobble";
      for (const [ex, k, inner] of [[.08, 1, 1], [.58, .86, -1]]) {             // inner: which way is the middle of her face
        const ey = .08, px = ex + .05 + lx * .07, py = ey - .02 + ly * .06;
        if (eye === "round") s += F([[ex - .2 * k, ey], [ex, ey + .27], [ex + .2 * k, ey], [ex, ey - .25]], "#fff") + dot(px, py, .085 * k, INKC);
        else if (eye === "worried") s += F([[ex - .19 * k, ey], [ex, ey + .25], [ex + .19 * k, ey], [ex, ey - .23]], "#fff") + dot(px, py - .03, .07 * k, INKC) + L([[ex - .2 * k * inner, ey + .34], [ex + .18 * k * inner, ey + .44]], 1.1);
        else if (eye === "lid") s += F([[ex - .2 * k, ey + .06], [ex + .2 * k, ey + .06], [ex + .16 * k, ey - .1], [ex, ey - .17], [ex - .16 * k, ey - .1]], "#fff") + dot(px, ey - .02, .075 * k, INKC) + L([[ex - .24 * k, ey + .06], [ex + .24 * k, ey + .06]], 1.6);
        else if (eye === "angry") s += F([[ex - .2 * k, ey], [ex, ey + .24], [ex + .2 * k, ey], [ex, ey - .22]], "#fff") + dot(px, py - .02, .08 * k, INKC)
          + F([[ex - .26 * k * inner, ey + .16], [ex + .24 * k * inner, ey - .04], [ex + .22 * k * inner, ey + .07], [ex - .22 * k * inner, ey + .28]], INKC, .6);   // Fuze's heavy slanted lid
        else if (eye === "squint") s += L([[ex - .16 * k * inner, ey + .14], [ex + .14 * k * inner, ey + .02], [ex - .16 * k * inner, ey - .1]], 1.5);
        else s += L([[ex - .18 * k, ey], [ex + .18 * k, ey]], 1.4);
      }
      if (eye === "round" && mood === "playful") s += L([[-.12, .44], [.2, .5]], .9) + L([[.46, .48], [.72, .44]], .8);   // light, arched brows
      if (eye === "lid") s += L([[-.12, .38], [.24, .4]], .9) + L([[.44, .4], [.74, .38]], .8);
      const my = -.48;
      if (mouth === "teeth") s += F([[.06, my + .06], [.62, my + .06], [.52, my - .12], [.34, my - .2], [.16, my - .12]], INKC, .8) + F([[.2, my - .1], [.34, my - .17], [.48, my - .1], [.34, my - .07]], "#e8607a", 0);   // open grin
      else if (mouth === "o") s += F([[.26, my], [.34, my + .06], [.42, my], [.34, my - .1]], INKC);
      else if (mouth === "wobble") s += L([[.16, my - .02], [.24, my + .03], [.32, my - .02], [.4, my + .03], [.48, my - .02]], 1.1);
      else if (mouth === "frown") s += L([[.2, my - .04], [.34, my + .02], [.48, my - .04]], 1.2);
      else if (mouth === "line") s += L([[.22, my], [.42, my - .01]], 1.1);
      else s += L([[.16, my + .04], [.32, my - .06], [.5, my + .04]], 1.2);
    }
    if (who === "wave") {                                                                              // her red ribbon, tied at the back and trailing
      const A = headAxes(jj), Q = (x, y) => onHead(jj, A, x * hk, y * hk), tm = o.time ?? performance.now() / 1000, w = Math.sin(tm * 6) * .25;
      s += sh(closed([Q(-.35, .92), Q(-.85, 1.2 + w * .2), Q(-.8, .8), Q(-.35, .92), Q(.05, 1.25 - w * .2), Q(.12, .85)]), COL) + `<circle fill="${COL}" stroke="${INKC}" stroke-width="${f(ow)}" cx="${f(Q(-.35, .92).x)}" cy="${f(Q(-.35, .92).y)}" r="${f(r * .1)}"/>`;
    }
    if (who === "pony") {                                                                              // swim goggles pushed up on her head
      const A = headAxes(jj), Q = (x, y) => onHead(jj, A, x * hk, y * hk);
      s += `<path fill="none" stroke="${INKC}" stroke-width="${f(r * .14 + ow * 2)}" d="${open([Q(-.9, .3), Q(-.2, .95), Q(.55, .85)])}"/><path fill="none" stroke="${COL}" stroke-width="${f(r * .14)}" d="${open([Q(-.9, .3), Q(-.2, .95), Q(.55, .85)])}"/>` + [Q(.12, 1.0), Q(.58, .84)].map(g => `<circle fill="#7fe3f0" stroke="${INKC}" stroke-width="${f(ow)}" cx="${f(g.x)}" cy="${f(g.y)}" r="${f(r * .2)}"/>`).join("");
    }
    if (o.extra) s += o.extra(jj, hk, sh);
    s += arm(sN, j.e1, j.w1, BONE, COL);
    return `<g class="fig swim stickw"${o.op !== undefined && o.op < 1 ? ` opacity="${f(o.op)}"` : ""}>${s}</g>`;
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
  const DEFS = `<filter id="ink-wobble" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".15" numOctaves="1" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale=".7" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="swim-soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.4" flood-color="#0b1a3a" flood-opacity=".5"/></filter>`;

  window.Swim = { joints, hair, paint, DEFS, closed, open, LOOK, LOCKS, SHAPE, headAxes, onHead, STICK, hairCap, stickHead, PAPER };   // LOOK/LOCKS/SHAPE: chars.js adds its own girl
})();
