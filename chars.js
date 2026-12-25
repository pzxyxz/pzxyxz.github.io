/* =========================================================================
   chars.js — preisha's own characters on the page titles, in the same
   ink-and-paint cartoon style as the homepage swimmers (swimmers.js draws the
   girl's body, face and hair; this file adds her clothes, props and the robot).

   The girl: a pink bob with a yellow flower clip. The robot: a round white body,
   a boxy head with a pink bow and lashes, and big soft blue arms.

   iLearn   : she stands after the word reading a book; the robot hovers beside
              her on a glowing ring and leans in to read along.
   projects : she's an inventor (goggles, mustard jacket). Tiny cyan cube-bots
              hop off her hand and stack into a tower at the end of the word.
   art      : she's a chemist-artist (paint-splattered lab coat). She lifts a
              glowing flask and her brush paints teal and pink ribbons over the title.

   Reduce motion shows the settled moment; "Little figures: off" hides them.
   ?char-t=3 freezes one moment for checking.
   ========================================================================= */
(() => {
  if (!window.Swim || !window.Fig) return;
  const S = window.Swim;
  // her look: warm brown skin, a pink bob (short locks, front hair in the "wave" cut)
  S.LOOK.bob = { skin: "#a8683f", shade: "#8a5030", ink: "#3b1f2c", hair: "#141010", hairLite: "#4d3f3d", hairInk: "#141010", suit: "#f6efe6", suitShade: "#d8cfc3", trim: "#ffe9cf", lip: "#b8414e", cheek: "#ee7a72", iris: "#5a3420" };
  S.LOCKS.bob = [[-.3, .7, .12, .5], [-.62, .4, .14, .58], [-.8, 0, .14, .52], [-.66, -.36, .12, .4]];
  S.SHAPE.bob = [.8, 1, 1.05, 1, .9, .74, .5, .2];

  const INK = "#3b1f2c", PINK = "#f0558f", BLUE = "#6fb4ee", BLUED = "#3f7fc4", YEL = "#ffd84a", MUST = "#efb43a", MUSTD = "#c98a1c", CYAN = "#5fe6ff", CYAND = "#1fa6c6", TEAL = "#3ff0c8", WHITE = "#f7f3ec", WHITED = "#d9d1c4";
  const f = v => Math.round(v * 100) / 100, P = p => f(p.x) + "," + f(p.y);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = u => u * u * (3 - 2 * u), prog = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
  const unit = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
  const mid = (a, b, u = .5) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
  let SW = 1.1;                                                                     // ink width; set per figure from her height
  const ink = (w = 1) => `stroke="${INK}" stroke-width="${f(SW * w)}" stroke-linejoin="round" stroke-linecap="round"`;
  const fill = (d, c, w = 1) => `<path fill="${c}" ${ink(w)} d="${d}"/>`;

  /* ---------- clothes over her body, built from the same joints ---------- */
  function torsoFrame(j) {
    const d = j.d, h = j.h, U = unit(sub(j.neck, j.waist)), D = unit(sub(j.waist, j.hip));
    const lu = Math.hypot(j.neck.x - j.waist.x, j.neck.y - j.waist.y), ld = Math.hypot(j.waist.x - j.hip.x, j.waist.y - j.hip.y);
    return (s, m) => { const c = s < 1 ? add(j.hip, D, ld * s) : add(j.waist, U, lu * (s - 1)), k = clamp((s - .6) / .8, 0, 1), tt = unit(mid(D, U, k)), n = { x: -tt.y * d, y: tt.x * d }; return add(c, n, m * h); };
  }
  // a sleeve: shoulder -> elbow -> wrist, slightly puffy, ending in a cuff
  function sleeve(a, b, c, w0, w1, col, dark) {
    const pts = [a, mid(a, b, .5), b, mid(b, c, .55), c], L = [], R = [];
    pts.forEach((p, i) => { const tt = unit(sub(pts[Math.min(4, i + 1)], pts[Math.max(0, i - 1)])), n = { x: -tt.y, y: tt.x }, w = w0 + (w1 - w0) * i / 4; L.push(add(p, n, w)); R.push(add(p, n, -w)); });
    const Rr = [...R].reverse();
    const d = `${S.open(L)} L${P(Rr[0])}${S.open(Rr).replace(/^M[^C]*/, "")} Q${P(add(a, sub(a, b), .25))} ${P(L[0])}Z`;
    return fill(d, col) + `<path fill="none" stroke="${dark}" stroke-width="${f(SW * 1.6)}" stroke-linecap="round" d="M${P(mid(L[4], R[4], -.05))} L${P(mid(L[4], R[4], 1.05))}"/>` +
           `<path fill="none" ${ink(.6)} d="M${P(mid(L[3], R[3], .1))} Q${P(add(mid(L[3], R[3]), unit(sub(c, b)), 1))} ${P(mid(L[3], R[3], .9))}"/>`;
  }
  // jacket ("jacket" pink, "inventor" mustard) or long lab coat ("coat")
  function outfit(j, kind) {
    const tor = torsoFrame(j), h = j.h, coat = kind === "coat";
    const col = kind === "inventor" ? "#d9a23a" : coat ? "#efe4cf" : "#a3204e", dark = kind === "inventor" ? "#b07a1f" : coat ? "#d4c3a4" : "#771437";
    const hemS = coat ? -1.15 : -.3, flare = coat ? .085 : .062;
    const front = [[hemS, flare], [-.1, .06], [.4, .055], [1, .05], [1.3, .058], [1.55, .074], [1.72, .062], [1.86, .04]].map(a => tor(...a));
    const back = [[1.9, -.03], [1.72, -.06], [1.4, -.052], [1, -.046], [.4, -.07], [-.1, -.08], [hemS, -flare - .01]].map(a => tor(...a));
    let s = fill(S.closed([...front, ...back]), col);
    s += `<path fill="${dark}" d="${S.closed([tor(1.6, -.058), tor(1.2, -.05), tor(.6, -.06), tor(hemS + .1, -flare), tor(hemS + .1, -flare * .3), tor(.5, -.015), tor(1.2, -.02)])}"/>`;  // shadow side
    const n0 = tor(1.92, .03), n1 = tor(1.92, -.03);
    s += coat ? fill(`M${P(tor(1.86, .04))} L${P(tor(1.45, .03))} L${P(tor(1.7, .0))} Z`, WHITE, .8) + fill(`M${P(tor(1.88, -.02))} L${P(tor(1.5, .0))} L${P(tor(1.72, -.03))} Z`, WHITED, .8)
              : fill(`M${P(add(n0, sub(n0, n1), .1))} L${P(tor(2.02, .036))} L${P(tor(2.02, -.034))} L${P(add(n1, sub(n1, n0), .1))} L${P(tor(1.8, 0))} Z`, col, .9);
    s += `<path fill="none" stroke="${dark}" stroke-width="${f(SW * .7)}" d="M${P(tor(1.8, .012))} L${P(tor(hemS + .05, .02))}"/>`;
    s += `<path fill="none" stroke="${dark}" stroke-width="${f(SW * .7)}" d="M${P(tor(.3, .05))} L${P(tor(.3, .022))} L${P(tor(.05, .022))} M${P(tor(coat ? -.5 : .05, .02))} L${P(tor(coat ? -.5 : .05, .055))}"/>`;
    if (kind === "inventor") s += `<path fill="none" stroke="#6a4310" stroke-width="${f(SW * 2.4)}" d="M${P(tor(.1, .065))} L${P(tor(.1, -.075))}"/>` + fill(S.closed([tor(.08, .03), tor(.08, .06), tor(-.35, .062), tor(-.35, .03)]), "#8a5a1c", .7);
    if (coat) [[1.2, .03, TEAL], [.7, .045, PINK], [.2, -.03, YEL], [-.4, .05, TEAL], [-.8, -.04, PINK], [1.5, -.03, YEL]].forEach(([a, m, c]) => { const p = tor(a, m); s += `<ellipse fill="${c}" cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(h * .012)}" ry="${f(h * .008)}"/>`; });
    return { s, col, dark };
  }
  // her flower clip (and goggles for the inventor), placed on her head
  function headProps(j, kind, time, k = 1) {
    const ax = S.headAxes(j), H = (x, y) => S.onHead(j, ax, x * k, y * k), r = ax.r * k;
    let s = "";

    if (kind === "inventor") {
      const g1 = H(.62, .82), g2 = H(.05, .9);
      s = `<path fill="none" stroke="#6a4310" stroke-width="${f(r * .16)}" d="M${P(H(-.95, .55))} Q${P(H(-.4, 1.05))} ${P(g2)}"/>` + s;
      for (const g of [g2, g1]) s += `<circle fill="${MUST}" ${ink(.9)} cx="${f(g.x)}" cy="${f(g.y)}" r="${f(r * .3)}"/><circle fill="${CYAN}" fill-opacity=".85" ${ink(.6)} cx="${f(g.x)}" cy="${f(g.y)}" r="${f(r * .2)}"/><circle fill="#fff" cx="${f(g.x - r * .07)}" cy="${f(g.y - r * .07)}" r="${f(r * .06)}"/>`;
    }
    return s;
  }
  // the whole girl: body (swimmers.js), then clothes, a sleeve over each arm, sneakers and props
  function girl(key, pose, kind, time) {
    const j = S.joints(pose), locks = S.hair(key, time, j, "bob");
    const body = S.paint(j, { who: "bob", locks });
    const o = outfit(j, kind), tor = torsoFrame(j);
    const sN = tor(1.74, -.02), sF = tor(1.72, .026);
    const farSleeve = sleeve(sF, j.e2, j.w2, j.h * .036, j.h * .026, o.dark, o.dark);
    const nearSleeve = sleeve(sN, j.e1, j.w1, j.h * .038, j.h * .028, o.col, o.dark);
    const shoe = (a, b) => fill(S.closed([add(a, unit(sub(a, b)), j.h * .02), add(mid(a, b, .5), { x: 0, y: -j.h * .02 }), add(b, unit(sub(b, a)), j.h * .025), add(b, { x: 0, y: j.h * .016 }), add(a, { x: 0, y: j.h * .018 })]), WHITE, .9) +
                         `<path fill="none" stroke="${PINK}" stroke-width="${f(SW * 1.2)}" d="M${P(add(a, { x: 0, y: j.h * .01 }))} L${P(add(b, { x: 0, y: j.h * .01 }))}"/>`;
    return `<g>${body}<g filter="url(#swim-soft)">${farSleeve}${o.s}${nearSleeve}${shoe(j.f1, j.t1)}${shoe(j.f2, j.t2)}${headProps(j, kind, time)}</g></g>`;
  }

  /* ---------- the robot (her design), about 80 units tall, bottom at y = 0 ---------- */
  function robot(time, lean = 0, look = 0, reach = 0, reads = false) {
    const blink = (time % 4.1) > 3.95 ? .15 : 1, flap = Math.sin(time * 3) * 2;
    let s = "";
    s += fill("M-10,-2 L-10,7 L-3,7 L-3,-2 Z M3,-2 L3,7 L10,7 L10,-2 Z", WHITE, 1.2) + `<path fill="${PINK}" d="M-10,4 h7 v3 h-7Z M3,4 h7 v3 h-7Z"/>`;
    s += fill("M-15,-40 C-26,-37 -27,-16 -23,-8 C-19,0 19,0 23,-8 C27,-16 26,-37 15,-40 Z", WHITE, 1.3);
    s += `<path fill="${WHITED}" d="M14,-38 C24,-34 25,-16 22,-9 C18,-2 4,0 -4,0 C10,-6 18,-18 14,-38Z"/>`;
    // her arms: big soft blue arms from the shoulders (preisha's drawing). The left one reaches out by `reach` (degrees)
    const armShape = side => { const x = side * 15;
      return fill(`M${x},-38 C${x + side * 12},-38 ${x + side * 20},-30 ${x + side * 19},-20 C${x + side * 18},-13 ${x + side * 12},-10 ${x + side * 7},-13 C${x + side * 3},-16 ${x + side * 2},-24 ${x - side * 1},-30 Z`, BLUE, 1.2) +
             `<path fill="${BLUED}" d="M${x + side * 19},-20 C${x + side * 18},-13 ${x + side * 12},-10 ${x + side * 7},-13 C${x + side * 12},-15 ${x + side * 16},-18 ${x + side * 17},-26 Z"/>` +
             `<path fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round" d="M${x + side * 4},-35 C${x + side * 9},-35 ${x + side * 13},-32 ${x + side * 15},-28"/>`; };
    const back = armShape(1), front = armShape(-1);
    let armL;
    if (reads) {                                       // she holds her own little book in both arms and turns its pages
      const bob = Math.sin(time * 1.3) * .8, ph = (time % 5) / 5, turn = ph > .82 ? (ph - .82) / .18 : -1;
      s += `<g transform="rotate(${f(34 + bob)} 16 -36)">${back}</g>`;
      // it faces us, so we see the outside of its book: two blue covers in a shallow V, page tops peeking over
      let b = `<path fill="#fbf4e4" d="M-15,-12 Q-8,-15.5 0,-12.5 Q8,-15.5 15,-12 L15,-10 L-15,-10 Z"/>` +
              fill("M0,-10.5 L-16,-12.5 L-16,4 L0,6.5 Z", "#3f7fc4", .9) + fill("M0,-10.5 L16,-12.5 L16,4 L0,6.5 Z", "#5b97d6", .9) +
              `<path fill="none" stroke="#2c5f99" stroke-width="1.4" d="M0,-10.5 L0,6.5"/><circle fill="#f0558f" cx="8" cy="-3" r="2.2"/>`;
      if (turn >= 0) { const k = Math.sin(turn * Math.PI); b = `<path fill="#fffaf0" d="M0,-12.5 Q${f(6 * Math.cos(turn * Math.PI))},${f(-12.5 - 12 * k)} ${f(14 * Math.cos(turn * Math.PI))},${f(-13 - 6 * k)} L0,-11 Z"/>` + b; }
      s += `<g transform="translate(0,${f(-20 + bob)}) scale(1.15)">${b}</g>`;
      armL = `<g transform="rotate(${f(-34 - bob)} -16 -36)">${front}</g>`;
    } else {
      s += `<g transform="rotate(${f(-flap * 2)} 16 -36)">${back}</g>`;
      armL = `<g transform="rotate(${f(reach + flap * 2)} -16 -36)">${front}</g>`;
    }
    s += fill("M-17,-40 C-8,-43 8,-43 17,-40 L17,-36 C8,-39 -8,-39 -17,-36 Z", PINK, 1);
    let h = "";
    h += fill("M-18,-70 C-18,-77 18,-77 18,-70 L19,-49 C19,-43 -19,-43 -19,-49 Z", WHITE, 1.3);
    h += `<path fill="${WHITED}" d="M17,-72 C19,-66 19,-56 19,-49 C19,-45 10,-43 4,-43 C12,-48 15,-60 17,-72Z"/>`;
    const ex = look * 2, ey2 = reads ? 3.5 : 0;
    for (const x of [-7, 7]) h += `<ellipse fill="#2a1a2a" cx="${x + ex}" cy="${-59 + ey2}" rx="2.6" ry="${f((reads ? 2.3 : 3.4) * blink)}"/>` + (blink > .5 ? `<circle fill="#fff" cx="${x + ex + .9}" cy="${-60.4 + ey2}" r=".9"/>` : "");
    h += `<path fill="none" ${ink(.9)} d="M${-10 + ex},-62.5 l-2,-2.4 M${-8 + ex},-63 l-1,-2.8 M${10 + ex},-62.5 l2,-2.4 M${8 + ex},-63 l1,-2.8 M${-2 + ex},-52.5 q2,1.6 4,0"/>`;
    h += `<ellipse fill="${PINK}" opacity=".4" cx="-12" cy="-53" rx="2.6" ry="1.4"/><ellipse fill="${PINK}" opacity=".4" cx="12" cy="-53" rx="2.6" ry="1.4"/>`;
    h += fill("M-12,-74 l-7,-6 l1,10 Z M-12,-74 l7,-6 l-1,10 Z", PINK, 1) + `<circle fill="${PINK}" ${ink(.8)} cx="-12" cy="-74" r="2.2"/>`;
    s += `<g transform="rotate(${f(lean)} 0 -42)">${h}</g>` + armL;
    return `<g filter="url(#swim-soft)">${s}</g>`;
  }
  const ring = time => { const p = .6 + .4 * Math.sin(time * 3); return `<ellipse cx="0" cy="14" rx="${f(23 + p * 2)}" ry="5.5" fill="none" stroke="${CYAN}" stroke-width="6" opacity="${f(.3 * p)}" filter="url(#ch-blur)"/><ellipse cx="0" cy="14" rx="22" ry="5" fill="none" stroke="${CYAN}" stroke-width="1.8"/>`; };

    /* ---------- props, in the same ink and colour ---------- */
  function props(j, o) {
    const h = j.h; let s = "";
    if (o.book && S.PAPER && o.bookC) {               // side view: the book faces her, so we see its cover and page edges; a turning page stands up toward her
      const c = o.bookC, u = o.bookU, bh = o.bookH, bw = o.bookW, d = j.d, fl = o.flip || 0;
      const nrm = { x: -u.y, y: u.x }, n = nrm.y < 0 ? nrm : { x: -nrm.x, y: -nrm.y };          // the book's face side, up toward her
      const at = (k, m) => ({ x: c.x + u.x * bh * k + n.x * m, y: c.y + u.y * bh * k + n.y * m });
      const quad = (ps, fill) => `<path fill="${fill}" d="M${ps.map(P).join(" L")}Z"/>`, t = h * .028;
      s += quad([at(-.53, -t * .5), at(.53, -t * .5), at(.53, -t * 1.1), at(-.53, -t * 1.1)], "#2c7340");                 // the cover on the far side
      s += quad([at(-.5, -t * .5), at(.5, -t * .5), at(.5, t * .5), at(-.5, t * .5)], "#fffaf0");                          // the page block, edge on
      if (0) s += [-.3, -.1, .1, .3].map(k => `<path fill="none" stroke="#d6c9ad" stroke-width="${f(h * .004)}" d="M${P(at(k, -t * .45))} L${P(at(k + .02, t * .45))}"/>`).join("");
      s += quad([at(-.53, t * .5), at(.53, t * .5), at(.53, t * .9), at(-.53, t * .9)], "#3f8a52");                       // the near cover's edge
      if (fl > 0 && fl < 1) {                                                                                               // the page in the middle of its turn
        const w = bw * Math.sin(Math.PI * fl), sk = (fl - .5) * bh * .12;
        const a0 = at(-.46, t * .5), a1 = at(.46, t * .5), b1 = { x: a1.x + n.x * w + u.x * sk, y: a1.y + n.y * w + u.y * sk }, b0 = { x: a0.x + n.x * w * .92 + u.x * sk, y: a0.y + n.y * w * .92 + u.y * sk };
        s += quad([a0, a1, b1, b0], fl < .5 ? "#fffaf0" : "#f1e7d3");
        if (w > bw * .45) s += [.25, .45, .65].map(k => { const p0 = { x: a0.x + (a1.x - a0.x) * k + n.x * w * .18, y: a0.y + (a1.y - a0.y) * k + n.y * w * .18 }; return `<path fill="none" stroke="#b9c3d6" stroke-width="${f(h * .008)}" stroke-linecap="round" d="M${P(p0)} L${f(p0.x + n.x * w * .6)},${f(p0.y + n.y * w * .6)}"/>`; }).join("");
      }
    } else if (o.book) {                                     // an open book held up in front of her, seen from the side: the pages face her, we see its edge and covers
      const c = mid(j.w1, j.w2), d = j.d, bw = h * .1, bh = h * .14;
      const rot = (-28 + (o.bookTilt || 0)) * d;      // tipped back toward her face
      const X = v => f(v * d);
      s += `<g transform="translate(${P(c)}) rotate(${f(rot)})">` +
           // back board (nearer her face), page block fanning between the boards, front board (the cover we see)
           `<path fill="#7c1c30" d="M${X(bw * .5)},0 L${X(-bw * .28)},${f(-bh)} L${X(-bw * .16)},${f(-bh * 1.03)} L${X(bw * .6)},${f(-bh * .04)} Z"/>` +
           `<path fill="#fbf4e4" d="M${X(bw * .5)},${f(-bh * .03)} L${X(-bw * .2)},${f(-bh * .97)} Q${X(bw * .2)},${f(-bh * 1.08)} ${X(bw * .62)},${f(-bh * .92)} Z"/>` +
           `<path fill="none" stroke="#d9cdb4" stroke-width="${f(h * .004)}" d="M${X(bw * .5)},${f(-bh * .05)} L${X(bw * .05)},${f(-bh * 1.0)} M${X(bw * .5)},${f(-bh * .05)} L${X(bw * .3)},${f(-bh * 1.0)}"/>` +
           `<path fill="#a3204e" d="M${X(bw * .5)},0 L${X(bw * .64)},${f(-bh * .92)} L${X(bw * .76)},${f(-bh * .9)} L${X(bw * .62)},${f(bh * .02)} Z"/></g>`;
    }
    if (o.hammer) {                                   // a little hammer in her near hand
      const a = Math.atan2(j.w1.y - j.e1.y, j.w1.x - j.e1.x) + (o.hammer.tilt || 0), L = h * .17, e = { x: j.w1.x + Math.cos(a) * L, y: j.w1.y + Math.sin(a) * L }, n = { x: -Math.sin(a), y: Math.cos(a) };
      s += `<path fill="none" stroke="${INK}" stroke-width="${f(h * .03)}" stroke-linecap="round" d="M${P(j.w1)} L${P(e)}"/><path fill="none" stroke="#a8743a" stroke-width="${f(h * .018)}" stroke-linecap="round" d="M${P(j.w1)} L${P(e)}"/>` +
           fill(S.closed([add(e, n, h * .055), add(add(e, n, h * .055), { x: Math.cos(a), y: Math.sin(a) }, h * .03), add(add(e, n, -h * .04), { x: Math.cos(a), y: Math.sin(a) }, h * .03), add(e, n, -h * .04)]), "#9aa6b8", .8);
    }
    if (o.fan) {                                      // a little cyan fan, blades spinning
      const c = j.n1 || j.w1, R = h * .07; let bl = "";
      for (let k = 0; k < 3; k++) { const a = (o.fan.t || 0) * 40 + k * 2.094; bl += `<ellipse fill="${CYAN}" ${ink(.5)} cx="${f(c.x + Math.cos(a) * R * .5)}" cy="${f(c.y + Math.sin(a) * R * .5)}" rx="${f(R * .5)}" ry="${f(R * .2)}" transform="rotate(${f(a * 57.3)} ${f(c.x + Math.cos(a) * R * .5)} ${f(c.y + Math.sin(a) * R * .5)})"/>`; }
      s += `<circle fill="none" ${ink(.6)} cx="${f(c.x)}" cy="${f(c.y)}" r="${f(R)}"/>` + bl + `<circle fill="${PINK}" cx="${f(c.x)}" cy="${f(c.y)}" r="${f(R * .15)}"/>`;
    }
    if (o.brush) {                                    // a long brush, bristles at o.brush, a blob of glowing paint
      s += `<path fill="none" stroke="${INK}" stroke-width="${f(h * .022)}" stroke-linecap="round" d="M${P(j.w1)} L${P(o.brush)}"/><path fill="none" stroke="#a8743a" stroke-width="${f(h * .012)}" stroke-linecap="round" d="M${P(j.w1)} L${P(o.brush)}"/>` +
           `<circle fill="${TEAL}" opacity=".4" filter="url(#ch-blur)" cx="${f(o.brush.x)}" cy="${f(o.brush.y)}" r="${f(h * .07)}"/><circle fill="${TEAL}" ${ink(.6)} cx="${f(o.brush.x)}" cy="${f(o.brush.y)}" r="${f(h * .035)}"/>`;
    }
    if (o.palette) {                                  // a palette in her far hand
      const c = j.w2, R = h * .07;
      s += fill(`M${f(c.x - R)},${f(c.y)} C${f(c.x - R)},${f(c.y - R * .9)} ${f(c.x + R)},${f(c.y - R * .9)} ${f(c.x + R)},${f(c.y)} C${f(c.x + R)},${f(c.y + R * .6)} ${f(c.x)},${f(c.y + R * .4)} ${f(c.x - R)},${f(c.y)} Z`, "#e8c48a", .7) +
           [[-.5, -.2, TEAL], [0, -.45, PINK], [.5, -.2, YEL], [.2, .1, "#6fb4ee"]].map(([x, y, col]) => `<circle fill="${col}" cx="${f(c.x + x * R)}" cy="${f(c.y + y * R)}" r="${f(R * .16)}"/>`).join("");
    }
    return s;
  }

  /* ---------- her face and hair, drawn over the swimmer head ----------
     A soft oval face turned three quarters, almond eyes with lashes, thin arched brows, a small nose,
     full pink lips, and a glossy side-swept bob that frames her face. In head radii: x = the way she
     faces, y = up. mood: "read" (eyes down), "happy" (eyes closed, open smile), or plain. */
  let FID = 0;
  function prettyHead(j, mood) {
    const ax = S.headAxes(j), H = (x, y) => S.onHead(j, ax, x, y), r = ax.r, C = S.LOOK.bob;
    const sw = Math.max(.45, j.h * .008), ang = Math.atan2(ax.F.y, ax.F.x) * 180 / Math.PI;
    const shape = pts => S.closed(pts.map(q => H(...q))), curve = pts => S.open(pts.map(q => H(...q)));
    const line = (pts, w, col = INK) => `<path fill="none" stroke="${col}" stroke-width="${f(sw * w)}" stroke-linecap="round" stroke-linejoin="round" d="${curve(pts)}"/>`;
    const blob = (pts, col, w = 1) => `<path fill="${col}" stroke="${INK}" stroke-width="${f(sw * w)}" stroke-linejoin="round" d="${shape(pts)}"/>`;
    const HAIR = "#ef5a95", HAIRD = "#c23a74", HAIRL = "#ffb0cf", BROW = "#3a2018", LIP = "#d9506a", LIPD = "#a8344f";
    let s = "";
    const HAIRS = "#ff8ab8", BROWC = "#2a1610", LINER = "#1d0f0c", LIPT = "#b4505c", LIPB = "#cf6a72";
    // the bob behind her face: sleek, hugging the skull, chin length, ends tucked under
    s += blob([[-1.08, .2], [-.96, .86], [-.5, 1.22], [.2, 1.26], [.74, 1.04], [.98, .62], [.9, .2], [.6, -.4], [.3, -.9], [-.2, -1.0], [-.74, -.86], [-1.04, -.46]], HAIR, 1.5);
    s += `<path fill="${HAIRD}" d="${shape([[-1.04, -.46], [-.74, -.86], [-.2, -1.0], [.1, -.9], [-.4, -.7], [-.9, -.2]])}"/>`;
    // a gold hoop under her near ear
    { const e = H(-.4, -.5); s += `<circle fill="none" stroke="${INK}" stroke-width="${f(sw * 2.4)}" cx="${f(e.x)}" cy="${f(e.y)}" r="${f(r * .1)}"/><circle fill="none" stroke="#f2c04a" stroke-width="${f(sw * 1.2)}" cx="${f(e.x)}" cy="${f(e.y)}" r="${f(r * .1)}"/>`; }
    // her face: three quarters, high cheekbones, slim jaw tapering to a small soft chin
    const face = [[-.3, .74], [.2, .9], [.66, .78], [.9, .44], [.96, .08], [.96, -.16], [1.04, -.34], [.95, -.42], [.92, -.52], [.8, -.78], [.62, -.95], [.44, -.98], [.22, -.88], [-.1, -.6], [-.3, -.22], [-.36, .26]];
    s += blob(face, C.skin, 1.2);
    s += `<path fill="${C.shade}" opacity=".3" d="${shape([[-.36, .26], [-.3, -.22], [-.1, -.6], [.18, -.9], [.36, -1.04], [.2, -.8], [.0, -.5], [-.16, -.12], [-.2, .3]])}"/>`;   // shade down the near jaw
    s += `<path fill="${C.shade}" opacity=".18" d="${shape([[.12, -.16], [.3, -.3], [.46, -.36], [.3, -.4], [.14, -.32]])}"/>`;   // under the near cheekbone
    for (const [cx, cy, k] of [[.3, -.26, 1]]) { const c = H(cx, cy); s += `<ellipse fill="#ff6f7a" opacity=".22" cx="${f(c.x)}" cy="${f(c.y)}" rx="${f(r * .17 * k)}" ry="${f(r * .08)}" transform="rotate(${f(ang)} ${P(c)})"/>`; }
    // eyes: long almond shapes with heavy lids, winged liner, a lid crease, lashes on the outer corner
    const happy = mood === "happy", down = mood === "read";
    for (const [ex, w, hh, near] of [[.34, .2, .12, true], [.81, .1, .11, false]]) {
      const ey = .06, out = near ? -1 : 1;
      const L = (dx, dy) => [ex + dx * w, ey + dy + dx * out * .035];          // outer corner sits a little higher
      const lid = down ? .6 : 1.05;                                              // how open
      if (happy) { s += line([L(-1, 0), L(-.4, hh * .8), L(.4, hh * .8), L(1, .02)], 1.8, LINER) + line([L(out * .95, hh * .2), L(out * 1.45, hh * .9)], 1.4, LINER); continue; }
      const upper = [L(-1, 0), L(-.5, hh * lid), L(.25, hh * lid * 1.08), L(1, hh * .1)];
      const almond = [...upper, L(.45, -hh * .62), L(-.4, -hh * .6)];
      const id = "fe" + (++FID % 1e6);
      s += `<clipPath id="${id}"><path d="${shape(almond)}"/></clipPath><path fill="#fbf3ea" d="${shape(almond)}"/>`;
      const ic = H(ex + w * (near ? .12 : .02), ey - hh * (down ? .25 : .05)), ir = hh * .95;
      s += `<g clip-path="url(#${id})"><ellipse fill="#5a2e14" cx="${f(ic.x)}" cy="${f(ic.y)}" rx="${f(r * ir * .95)}" ry="${f(r * ir * 1.05)}" transform="rotate(${f(ang)} ${P(ic)})"/>` +
           `<ellipse fill="#140806" cx="${f(ic.x)}" cy="${f(ic.y)}" rx="${f(r * ir * .45)}" ry="${f(r * ir * .5)}" transform="rotate(${f(ang)} ${P(ic)})"/>` +
           `<circle fill="#fff" cx="${f(H(ex + w * .3, ey + hh * .15).x)}" cy="${f(H(ex + w * .3, ey + hh * .15).y)}" r="${f(r * hh * .26)}"/></g>`;
      // liner: heavy upper line that sweeps out into a wing
      const wingT = L(out * 1.22, hh * .45);
      s += `<path fill="${LINER}" d="${shape([L(out * .9, hh * .12), wingT, L(out * .55, hh * lid * .95)])}"/>`;
      s += line(out < 0 ? [L(1, hh * .1), L(.25, hh * lid * 1.08), L(-.5, hh * lid), L(-1, 0), wingT] : [L(-1, 0), L(-.5, hh * lid), L(.25, hh * lid * 1.08), L(1, hh * .1), wingT], near ? 1.25 : 1.05, LINER);
      s += line([L(-.95, hh * .9), L(-.2, hh * 1.75), L(.6, hh * 1.6), L(.98, hh * .7)], .3, C.shade);   // crease
      s += line([L(-.6, -hh * .62), L(.2, -hh * .66), L(out * .95, -hh * .1)], .6, C.shade);                                      // lower lid
      // brow: full and dark, thick at the inner end, peaking two thirds out and tapering
      const bi = L(-out * .95, hh * 2.3), bp = L(out * .4, hh * 2.75), bt = L(out * 1.15, hh * 2.15);
      s += `<path fill="${BROWC}" d="${S.closed([H(...bi), H(...L(-out * .9, hh * 2.55)), H(...bp), H(...bt), H(...L(out * .4, hh * 2.5))])}"/>`;
    }
    // nose: soft bridge shadow on the near side, a rounded tip and a nostril
    s += line([[.86, -.38], [.92, -.41]], .7, C.shade);
    // lips: full, a defined cupid's bow, the top lip darker, a gloss on the bottom
    if (happy) s += blob([[.5, -.6], [.68, -.58], [.88, -.56], [.82, -.72], [.66, -.78], [.54, -.7]], "#6a1c2a", .9) + `<path fill="#fff" d="${shape([[.54, -.61], [.68, -.6], [.84, -.58], [.82, -.63], [.68, -.65], [.56, -.64]])}"/>`;
    else {
      s += blob([[.56, -.62], [.65, -.585], [.71, -.6], [.76, -.58], [.86, -.61], [.75, -.635], [.65, -.64]], LIPT, .35);
      s += blob([[.57, -.63], [.71, -.645], [.85, -.615], [.8, -.69], [.71, -.715], [.62, -.69]], LIPB, .35);
      const hl = H(.72, -.675); s += `<ellipse fill="#fff" opacity=".6" cx="${f(hl.x)}" cy="${f(hl.y)}" rx="${f(r * .055)}" ry="${f(r * .02)}" transform="rotate(${f(ang)} ${P(hl)})"/>`;
    }
    // bangs: a deep side part, one smooth sweep across the forehead to the far temple; a lock down the near cheek
    s += blob([[-.6, 1.1], [.1, 1.26], [.66, 1.06], [.98, .62], [1.02, .34], [.84, .48], [.56, .52], [.28, .46], [.04, .54], [-.2, .5], [-.4, .3], [-.56, -.05], [-.7, .3], [-.76, .8]], HAIR, 1.4);
    
    s += line([[-.3, 1.1], [.2, 1.14], [.6, .96]], 2.2, HAIRS) + line([[-.6, .6], [-.62, .2]], 1.4, HAIRS);   // shine
    s += line([[.1, .98], [.42, .78], [.74, .62]], .6, HAIRD) + line([[-.2, .92], [0, .74], [.16, .58]], .6, HAIRD);
    return s;
  }

  // loose trousers (salwar) over each leg, gathered at the ankle
  function trousers(j, col, dark) {
    const h = j.h; let s = "";
    for (const [k, f0, c] of [[j.k2, j.f2, dark], [j.k1, j.f1, col]]) {
      const pts = [j.hip, k, f0], side = [];
      const w = [h * .06, h * .05, h * .032];
      const nrm = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(2, i + 1)], u = unit(sub(b, a)); return { x: -u.y, y: u.x }; };
      const L = pts.map((p, i) => add(p, nrm(i), w[i])), R = pts.map((p, i) => add(p, nrm(i), -w[i]));
      s += `<path fill="${c}" d="${S.closed([...L, add(f0, unit(sub(f0, k)), h * .012), ...R.reverse()])}"/>`;
    }
    return s;
  }
  // her far hand, redrawn over the trousers
  function farHand(j) { const u = unit(sub(j.w2, j.e2)), c = add(j.w2, u, j.h * .02), a = Math.atan2(u.y, u.x) * 180 / Math.PI;
    return `<ellipse fill="${S.LOOK.bob.shade}" cx="${f(c.x)}" cy="${f(c.y)}" rx="${f(j.h * .03)}" ry="${f(j.h * .016)}" transform="rotate(${f(a)} ${P(c)})"/>`; }
  /* ---------- her head, flat and faceless like the prints preisha picked ----------
     Black hair parted and swept back into a low bun with jasmine, a hint of a nose on the profile,
     a gold earring. No eyes or mouth. In head radii: x = the way she faces, y = up. */
  function flatHead(j) {
    const ax = S.headAxes(j), H = (x, y) => S.onHead(j, ax, x, y), r = ax.r, C = S.LOOK.bob;
    const shape = pts => S.closed(pts.map(q => H(...q))), dot = (x, y, k, col) => { const c = H(x, y); return `<circle fill="${col}" cx="${f(c.x)}" cy="${f(c.y)}" r="${f(r * k)}"/>`; };
    const HAIR = C.hair, SHINE = "#3a2c2a";
    let s = "";
    // the low bun at the back of her head, with a ring of jasmine
    s += `<path fill="${HAIR}" d="${shape([[-.7, -.05], [-1.02, .18], [-1.32, .02], [-1.36, -.36], [-1.12, -.62], [-.76, -.56], [-.6, -.3]])}"/>`;
    for (let k = 0; k < 7; k++) { const a = -1.9 + k * .48, x = -1.06 + Math.cos(a) * .36, y = -.24 + Math.sin(a) * .36; s += dot(x, y, .09, "#f8f1e3") + dot(x, y, .035, "#f1c86a"); }
    // her face and neck in profile three quarters: soft brow, small nose, lips and chin only as a silhouette
    const face = [[-.5, .5], [.1, .86], [.6, .78], [.86, .5], [.94, .18], [.92, .02], [1.04, -.22], [.96, -.3], [.98, -.4], [.92, -.47], [.95, -.56], [.88, -.62], [.84, -.8], [.66, -.94], [.4, -.98], [.1, -.9], [-.24, -.62], [-.5, -.2]];
    s += `<path fill="${C.skin}" d="${shape(face)}"/>`;
    s += `<path fill="${C.shade}" opacity=".35" d="${shape([[-.5, -.2], [-.24, -.62], [.1, -.9], [.4, -.98], [.2, -.8], [-.02, -.56], [-.2, -.2]])}"/>`;   // shade under the jaw
    // ear and a gold jhumka
    s += `<path fill="${C.shade}" d="${shape([[-.2, .02], [-.08, .1], [-.02, -.12], [-.12, -.3], [-.24, -.22]])}"/>`;
    s += dot(-.14, -.42, .1, "#e2ad3e") + dot(-.14, -.55, .07, "#e2ad3e") + dot(-.14, -.42, .04, "#a3204e");
    // hair: centre part, swept back smooth over the top and behind the ear
    s += `<path fill="${HAIR}" d="${shape([[-.92, .02], [-.98, .58], [-.66, 1.02], [-.04, 1.16], [.56, 1.0], [.86, .66], [.92, .46], [.66, .58], [.3, .56], [.06, .42], [-.08, .2], [-.28, .12], [-.44, -.1], [-.62, -.18]])}"/>`;
    s += `<path fill="none" stroke="${SHINE}" stroke-width="${f(r * .08)}" stroke-linecap="round" d="${S.open([H(-.6, .84), H(-.1, 1.04), H(.46, .9)])}"/>`;
    s += `<path fill="none" stroke="${SHINE}" stroke-width="${f(r * .05)}" stroke-linecap="round" d="${S.open([H(-.7, .5), H(-.4, .74), H(.1, .82)])}"/>`;
    return s;
  }

  /* ---------- Fig.render's stand-in on the page titles (figures.js calls this) ----------
     j: joints from figures.js (same choreography as before), o: its props, kind: read | build | paint */
  const OUTFIT = { read: "jacket", build: "inventor", paint: "coat" };
  const PANTS = { read: ["#e0a33b", "#bd8427"], build: ["#3f6b45", "#2f5234"], paint: ["#8e1d3f", "#6a1430"] };
  function charPaint(j, o, kind, time) {
    SW = Math.max(.5, j.h * .012);
    { const k = .74; j = { ...j, hr: j.hr * k, head: { x: j.neck.x + (j.head.x - j.neck.x) * .8, y: j.neck.y + (j.head.y - j.neck.y) * .8 } }; }   // a smaller head, closer to real proportions
    j.face = o.fan ? { eyes: "happy", mouth: "laugh" } : kind === "read" ? { eyes: "open", look: [.5, -1], mouth: "smile" } : kind === "build" && o.hammer ? { eyes: "open", look: [.6, .4], brow: .6, mouth: "smile" } : { eyes: "open", mouth: "smile" };
    const locks = null;
    const body = S.paint(j, { who: "bob", locks });
    const out = outfit(j, OUTFIT[kind]), tor = torsoFrame(j);
    const farSleeve = sleeve(tor(1.72, .026), j.e2, j.w2, j.h * .036, j.h * .026, out.dark, out.dark);
    const nearSleeve = sleeve(tor(1.74, -.02), j.e1, j.w1, j.h * .038, j.h * .028, out.col, out.dark);
    const shoe = (a, b) => fill(S.closed([add(a, unit(sub(a, b)), j.h * .02), add(mid(a, b, .5), { x: 0, y: -j.h * .02 }), add(b, unit(sub(b, a)), j.h * .025), add(b, { x: 0, y: j.h * .016 }), add(a, { x: 0, y: j.h * .018 })]), "#5a2a1a", .9);
    const mood = o.fan ? "happy" : kind === "read" ? "read" : "";
    let bot = "";
    if (kind === "read") {                            // the robot hovers beside her and leans in to read along
      const k = j.h / 95, hov = Math.sin(time * 2) * 3;
      bot = `<g transform="translate(${f(j.hip.x + j.h * .62 * j.d)},${f(j.hip.y - j.h * .12 + hov * k)}) scale(${f(k)})">${ring(time)}${robot(time, -5 * j.d + Math.sin(time * .9) * 2, -.4 * j.d, 0, true)}</g>`;
    }
    return `<defs>${S.DEFS}<style>.char.flat path:not([fill="none"]),.char.flat circle:not([fill="none"]),.char.flat ellipse:not([fill="none"]){stroke:none}.flat-girl path[fill="none"]{stroke-opacity:0}</style><filter id="ch-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(Math.max(1, j.h * .02))}"/></filter></defs>` +
           `<g class="char flat">${bot}<g class="flat-girl">${body}${trousers(j, PANTS[kind][0], PANTS[kind][1])}${shoe(j.f1, j.t1)}${shoe(j.f2, j.t2)}${farHand(j)}${farSleeve}${out.s}${nearSleeve}${flatHead(j)}${headProps(j, OUTFIT[kind], time)}</g>${props(j, o)}</g>`;
  }
  // stick version: just her hair, a low bun with jasmine, over the round stick head
  function bunHair(j, k = .8) {
    const ax = S.headAxes(j), H = (x, y) => S.onHead(j, ax, x * k, y * k), r = ax.r * k, C = S.LOOK.bob;
    const shape = pts => S.closed(pts.map(q => H(...q))), dot = (x, y, q, col) => { const c = H(x, y); return `<circle fill="${col}" cx="${f(c.x)}" cy="${f(c.y)}" r="${f(r * q)}"/>`; };
    let s = `<path fill="${C.hair}" stroke="#141018" stroke-width="${f(Math.max(.5, j.h * .009))}" d="${shape([[-.7, -.05], [-1.02, .18], [-1.36, .02], [-1.4, -.36], [-1.14, -.64], [-.76, -.58], [-.6, -.3]])}"/>`;
    for (let n = 0; n < 7; n++) { const a = -1.9 + n * .48, x = -1.08 + Math.cos(a) * .38, y = -.25 + Math.sin(a) * .38; s += dot(x, y, .1, "#f8f1e3"); }
    s += `<path fill="${C.hair}" stroke="#141018" stroke-width="${f(Math.max(.5, j.h * .009))}" d="${S.hairCap(j, k)}"/>`;
    return s + `<path fill="none" stroke="${C.hairLite}" stroke-width="${f(r * .14)}" stroke-linecap="round" d="${S.open([H(-.7, .62), H(-.2, .96), H(.36, .9)])}"/>`;
  }
  const charPaint0 = charPaint;
  function stickPaint(j, o, kind, time) {
    if (!S.STICK) return charPaint0(j, o, kind, time);
    SW = Math.max(.5, j.h * .012);
    // each page's stickwoman has her own signature piece: a green scarf (iLearn), amber goggles (projects), a pink beret (art)
    const extra = (jj, hk, sh) => {
      const A = S.headAxes(jj), Q = (x, y) => S.onHead(jj, A, x * hk, y * hk), r = jj.hr * hk, h = j.h;
      if (kind === "read") {
        const u = unit(sub(jj.head, j.neck)), n = { x: -u.y * j.d, y: u.x * j.d }, nk = mid(j.neck, jj.head, .25), w = Math.sin(time * 3);
        const tail = [add(nk, n, -h * .012), add(add(nk, n, -h * .06), u, -h * .03 + w * h * .01), add(add(nk, n, -h * .1), u, -h * .1 + w * h * .02), add(add(nk, n, -h * .075), u, -h * .1 + w * h * .02), add(add(nk, n, -h * .035), u, -h * .03)];
        return sh(S.closed(tail), "#2f9e55") + sh(S.closed([add(add(nk, n, h * .02), u, h * .01), add(add(nk, n, -h * .02), u, h * .012), add(add(nk, n, -h * .022), u, -h * .012), add(add(nk, n, h * .022), u, -h * .012)]), "#3cb768");
      }
      if (kind === "paint") return sh(S.closed([Q(-.95, .55), Q(-.6, 1.12), Q(.2, 1.3), Q(.9, 1.0), Q(.75, .72), Q(0, .82)]), "#ef5a95") + `<circle fill="#ef5a95" cx="${f(Q(.05, 1.32).x)}" cy="${f(Q(.05, 1.32).y)}" r="${f(r * .1)}"/>`;
      return "";
    };
    const LOOKS = S.PAPER ? { read: { col: "#9cc98a", mood: "calm", acc: "scarf", beanie: true, glasses: true }, build: { col: "#e39a3b", mood: "determined", acc: "goggles" }, paint: { col: "#ec86a6", mood: "playful", acc: "beret" } }
                        : { read: { col: "#3cb768", mood: "calm" }, build: { col: "#e8962a", mood: "determined" }, paint: { col: "#ef5a95", mood: "playful" } };
    const body = S.paint(j, { who: "bob", cap: false, extra: S.PAPER ? null : extra, time, coat: true, reading: kind === "read", profile: !!o.profile, flipping: (o.flip || 0) > .15 && (o.flip || 0) < .85, ...LOOKS[kind] });
    let bot = "";
    if (kind === "read" && !S.PAPER) {
      const k = j.h / 95, hov = Math.sin(time * 2) * 3;
      bot = `<g transform="translate(${f(j.hip.x + j.h * .62 * j.d)},${f(j.hip.y - j.h * .12 + hov * k)}) scale(${f(k)})">${ring(time)}${robot(time, -5 * j.d + Math.sin(time * .9) * 2, -.4 * j.d, 0, true)}</g>`;
    }
    return `<defs>${S.DEFS}<filter id="ch-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(Math.max(1, j.h * .02))}"/></filter></defs>` +
           `<g class="char">${bot}${body}${kind === "build" && !S.PAPER ? headProps(S.stickHead(j), OUTFIT[kind], time, .83) : ""}${props(j, o)}</g>`;
  }
  window.CharPaint = stickPaint;
})();
