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
  S.LOOK.bob = { skin: "#c98a58", shade: "#a1673d", ink: "#3b1f2c", hair: "#f0558f", hairLite: "#ff9cc0", hairInk: "#7a1d45", suit: "#f6efe6", suitShade: "#d8cfc3", trim: "#ffe9cf", lip: "#b8414e", cheek: "#ee7a72", iris: "#5a3420" };
  S.LOCKS.bob = [[-.2, .8, .16, .7], [-.6, .5, .2, .78], [-.8, .05, .2, .7], [-.62, -.35, .16, .56]];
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
    const col = kind === "inventor" ? MUST : coat ? WHITE : PINK, dark = kind === "inventor" ? MUSTD : coat ? WHITED : "#c23d72";
    const hemS = coat ? -1.15 : -.3, flare = coat ? .085 : .062;
    const front = [[hemS, flare], [-.1, .06], [.4, .055], [1, .05], [1.3, .058], [1.55, .074], [1.72, .062], [1.86, .04]].map(a => tor(...a));
    const back = [[1.9, -.03], [1.72, -.06], [1.4, -.052], [1, -.046], [.4, -.07], [-.1, -.08], [hemS, -flare - .01]].map(a => tor(...a));
    let s = fill(S.closed([...front, ...back]), col);
    s += `<path fill="${dark}" d="${S.closed([tor(1.6, -.058), tor(1.2, -.05), tor(.6, -.06), tor(hemS + .1, -flare), tor(hemS + .1, -flare * .3), tor(.5, -.015), tor(1.2, -.02)])}"/>`;  // shadow side
    const n0 = tor(1.92, .03), n1 = tor(1.92, -.03);
    s += coat ? fill(`M${P(tor(1.86, .04))} L${P(tor(1.45, .03))} L${P(tor(1.7, .0))} Z`, WHITE, .8) + fill(`M${P(tor(1.88, -.02))} L${P(tor(1.5, .0))} L${P(tor(1.72, -.03))} Z`, WHITED, .8)
              : fill(`M${P(add(n0, sub(n0, n1), .1))} L${P(tor(2.02, .036))} L${P(tor(2.02, -.034))} L${P(add(n1, sub(n1, n0), .1))} L${P(tor(1.8, 0))} Z`, col, .9);
    s += `<path fill="none" ${ink(.7)} d="M${P(tor(1.8, .012))} L${P(tor(hemS + .05, .02))}"/>`;
    s += `<path fill="none" ${ink(.7)} d="M${P(tor(.3, .05))} L${P(tor(.3, .022))} L${P(tor(.05, .022))} M${P(tor(coat ? -.5 : .05, .02))} L${P(tor(coat ? -.5 : .05, .055))}"/>`;
    if (kind === "inventor") s += `<path fill="none" stroke="#6a4310" stroke-width="${f(SW * 2.4)}" d="M${P(tor(.1, .065))} L${P(tor(.1, -.075))}"/>` + fill(S.closed([tor(.08, .03), tor(.08, .06), tor(-.35, .062), tor(-.35, .03)]), "#8a5a1c", .7);
    if (coat) [[1.2, .03, TEAL], [.7, .045, PINK], [.2, -.03, YEL], [-.4, .05, TEAL], [-.8, -.04, PINK], [1.5, -.03, YEL]].forEach(([a, m, c]) => { const p = tor(a, m); s += `<ellipse fill="${c}" cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(h * .012)}" ry="${f(h * .008)}"/>`; });
    return { s, col, dark };
  }
  // her flower clip (and goggles for the inventor), placed on her head
  function headProps(j, kind, time) {
    const ax = S.headAxes(j), H = (x, y) => S.onHead(j, ax, x, y), r = ax.r;
    const c = H(-.35, .95); let s = `<g transform="rotate(${f(time * 25)} ${P(c)})">`;
    for (let k = 0; k < 5; k++) { const a = k * 1.2566, p = { x: c.x + Math.cos(a) * r * .2, y: c.y + Math.sin(a) * r * .2 }; s += `<circle fill="${YEL}" ${ink(.7)} cx="${f(p.x)}" cy="${f(p.y)}" r="${f(r * .17)}"/>`; }
    s += `<circle fill="#ff9a3c" ${ink(.6)} cx="${f(c.x)}" cy="${f(c.y)}" r="${f(r * .12)}"/></g>`;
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
  function robot(time, lean = 0, look = 0, reach = 0) {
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
    s += `<g transform="rotate(${f(-flap * 2)} 16 -36)">${back}</g>`;
    const armL = `<g transform="rotate(${f(reach + flap * 2)} -16 -36)">${front}</g>`;
    s += fill("M-17,-40 C-8,-43 8,-43 17,-40 L17,-36 C8,-39 -8,-39 -17,-36 Z", PINK, 1);
    let h = "";
    h += fill("M-18,-70 C-18,-77 18,-77 18,-70 L19,-49 C19,-43 -19,-43 -19,-49 Z", WHITE, 1.3);
    h += `<path fill="${WHITED}" d="M17,-72 C19,-66 19,-56 19,-49 C19,-45 10,-43 4,-43 C12,-48 15,-60 17,-72Z"/>`;
    const ex = look * 2;
    for (const x of [-7, 7]) h += `<ellipse fill="#2a1a2a" cx="${x + ex}" cy="-59" rx="2.6" ry="${f(3.4 * blink)}"/>` + (blink > .5 ? `<circle fill="#fff" cx="${x + ex + .9}" cy="-60.4" r=".9"/>` : "");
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
    if (o.book) {                                     // an open book held between her hands
      const c = mid(j.w1, j.w2), a = (-14 + (o.bookTilt || 0)) * j.d, bw = h * .2, bh = h * .13;
      s += `<g transform="translate(${P(c)}) rotate(${f(a)})">` + fill(`M0,${f(bh * .12)} L${f(-bw / 2)},${f(-bh * .02)} L${f(-bw / 2)},${f(-bh)} L0,${f(-bh * .86)} L${f(bw / 2)},${f(-bh)} L${f(bw / 2)},${f(-bh * .02)} Z`, "#c2463a", .8) +
           fill(`M0,${f(bh * .02)} L${f(-bw * .46)},${f(-bh * .1)} L${f(-bw * .46)},${f(-bh * .94)} L0,${f(-bh * .82)} Z M0,${f(bh * .02)} L${f(bw * .46)},${f(-bh * .1)} L${f(bw * .46)},${f(-bh * .94)} L0,${f(-bh * .82)} Z`, "#fbf4e4", .6) +
           `<path fill="none" stroke="#b8a98a" stroke-width="${f(SW * .5)}" d="M${f(-bw * .38)},${f(-bh * .7)} l${f(bw * .3)},${f(bh * .06)} M${f(-bw * .38)},${f(-bh * .5)} l${f(bw * .3)},${f(bh * .06)} M${f(bw * .08)},${f(-bh * .64)} l${f(bw * .3)},${f(-bh * .06)} M${f(bw * .08)},${f(-bh * .44)} l${f(bw * .3)},${f(-bh * .06)}"/></g>`;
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

  /* ---------- Fig.render's stand-in on the page titles (figures.js calls this) ----------
     j: joints from figures.js (same choreography as before), o: its props, kind: read | build | paint */
  const OUTFIT = { read: "jacket", build: "inventor", paint: "coat" };
  function charPaint(j, o, kind, time) {
    SW = Math.max(.5, j.h * .012);
    j.face = o.fan ? { eyes: "happy", mouth: "laugh" } : kind === "read" ? { eyes: "open", look: [.5, -1], mouth: "smile" } : kind === "build" && o.hammer ? { eyes: "open", look: [.6, .4], brow: .6, mouth: "smile" } : { eyes: "open", mouth: "smile" };
    const locks = S.hair("title-" + kind, time, j, "bob", { wind: o.wind || 0 });
    const body = S.paint(j, { who: "bob", locks });
    const out = outfit(j, OUTFIT[kind]), tor = torsoFrame(j);
    const farSleeve = sleeve(tor(1.72, .026), j.e2, j.w2, j.h * .036, j.h * .026, out.dark, out.dark);
    const nearSleeve = sleeve(tor(1.74, -.02), j.e1, j.w1, j.h * .038, j.h * .028, out.col, out.dark);
    const shoe = (a, b) => fill(S.closed([add(a, unit(sub(a, b)), j.h * .02), add(mid(a, b, .5), { x: 0, y: -j.h * .02 }), add(b, unit(sub(b, a)), j.h * .025), add(b, { x: 0, y: j.h * .016 }), add(a, { x: 0, y: j.h * .018 })]), WHITE, .9);
    let bot = "";
    if (kind === "read") {                            // the robot hovers beside her and leans in to read along
      const k = j.h / 95, hov = Math.sin(time * 2) * 3;
      bot = `<g transform="translate(${f(j.hip.x + j.h * .62 * j.d)},${f(j.hip.y - j.h * .12 + hov * k)}) scale(${f(k)})">${ring(time)}${robot(time, -16 * j.d + Math.sin(time * .9) * 3, -j.d, 28 * Math.max(0, Math.sin(time * .7)) ** 2)}</g>`;
    }
    return `<defs>${S.DEFS}<filter id="ch-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(Math.max(1, j.h * .02))}"/></filter></defs>` +
           `<g class="char">${bot}${body}<g filter="url(#swim-soft)">${farSleeve}${out.s}${nearSleeve}${shoe(j.f1, j.t1)}${shoe(j.f2, j.t2)}${headProps(j, OUTFIT[kind], time)}${props(j, o)}</g></g>`;
  }
  window.CharPaint = charPaint;
})();
