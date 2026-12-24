/* =========================================================================
   chars.js — preisha's own characters on the page titles, in the same
   ink-and-paint cartoon style as the homepage swimmers (swimmers.js draws the
   girl's body, face and hair; this file adds her clothes, props and the robot).

   The girl: a pink bob with a yellow flower clip. The robot: a round white body,
   a boxy head with a pink bow and lashes, and a blue cape.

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
  const t = document.querySelector(".page-title");
  if (!t || !window.Swim || !window.Fig) return;
  const word = t.textContent.trim();
  const kind = { ilearn: "read", projects: "build", art: "paint" }[word.toLowerCase()];
  if (!kind) return;
  t.classList.add("has-chars", "chars-" + kind);
  t.setAttribute("aria-label", word);
  t.innerHTML = `<span aria-hidden="true">${word}</span>`;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "chars"); svg.setAttribute("aria-hidden", "true");
  t.appendChild(svg);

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
  const SW = 1.1;                                                                   // ink width, in units (a girl is ~110 units tall)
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
  function robot(time, lean = 0, look = 0) {
    const blink = (time % 4.1) > 3.95 ? .15 : 1, flap = Math.sin(time * 3) * 2;
    let s = "";
    s += fill("M-10,-2 L-10,7 L-3,7 L-3,-2 Z M3,-2 L3,7 L10,7 L10,-2 Z", WHITE, 1.2) + `<path fill="${PINK}" d="M-10,4 h7 v3 h-7Z M3,4 h7 v3 h-7Z"/>`;
    s += fill("M-15,-40 C-26,-37 -27,-16 -23,-8 C-19,0 19,0 23,-8 C27,-16 26,-37 15,-40 Z", WHITE, 1.3);
    s += `<path fill="${WHITED}" d="M14,-38 C24,-34 25,-16 22,-9 C18,-2 4,0 -4,0 C10,-6 18,-18 14,-38Z"/>`;
    s += fill(`M-17,-36 C-26,-31 -32,-22 ${-34 - flap},-16 C-22,-19 -10,-22 0,-23 C10,-22 22,-19 ${34 + flap},-16 C32,-22 26,-31 17,-36 Z`, BLUE, 1.2);
    s += `<path fill="${BLUED}" d="M${34 + flap},-16 C24,-19 12,-21 2,-22 C14,-26 24,-28 26,-30 C30,-25 32,-20 ${34 + flap},-16Z"/>`;
    s += `<path fill="none" stroke="${BLUED}" stroke-width="1" d="M-20,-21 l-1,3 M-8,-22 l0,3 M8,-22 l0,3 M20,-21 l1,3"/>`;
    s += fill("M-17,-40 C-8,-43 8,-43 17,-40 L17,-36 C8,-39 -8,-39 -17,-36 Z", PINK, 1);
    let h = "";
    h += fill("M-18,-70 C-18,-77 18,-77 18,-70 L19,-49 C19,-43 -19,-43 -19,-49 Z", WHITE, 1.3);
    h += `<path fill="${WHITED}" d="M17,-72 C19,-66 19,-56 19,-49 C19,-45 10,-43 4,-43 C12,-48 15,-60 17,-72Z"/>`;
    const ex = look * 2;
    for (const x of [-7, 7]) h += `<ellipse fill="#2a1a2a" cx="${x + ex}" cy="-59" rx="2.6" ry="${f(3.4 * blink)}"/>` + (blink > .5 ? `<circle fill="#fff" cx="${x + ex + .9}" cy="-60.4" r=".9"/>` : "");
    h += `<path fill="none" ${ink(.9)} d="M${-10 + ex},-62.5 l-2,-2.4 M${-8 + ex},-63 l-1,-2.8 M${10 + ex},-62.5 l2,-2.4 M${8 + ex},-63 l1,-2.8 M${-2 + ex},-52.5 q2,1.6 4,0"/>`;
    h += `<ellipse fill="${PINK}" opacity=".4" cx="-12" cy="-53" rx="2.6" ry="1.4"/><ellipse fill="${PINK}" opacity=".4" cx="12" cy="-53" rx="2.6" ry="1.4"/>`;
    h += fill("M-12,-74 l-7,-6 l1,10 Z M-12,-74 l7,-6 l-1,10 Z", PINK, 1) + `<circle fill="${PINK}" ${ink(.8)} cx="-12" cy="-74" r="2.2"/>`;
    s += `<g transform="rotate(${f(lean)} 0 -42)">${h}</g>`;
    return `<g filter="url(#swim-soft)">${s}</g>`;
  }
  const ring = time => { const p = .6 + .4 * Math.sin(time * 3); return `<ellipse cx="0" cy="14" rx="${f(23 + p * 2)}" ry="5.5" fill="none" stroke="${CYAN}" stroke-width="6" opacity="${f(.3 * p)}" filter="url(#ch-blur)"/><ellipse cx="0" cy="14" rx="22" ry="5" fill="none" stroke="${CYAN}" stroke-width="1.8"/>`; };

  /* ---------- scenes: units, a girl is h = 110 tall standing on y = 130 ---------- */
  const GH = 110;
  function read(time) {
    const flip = (time % 6.5) > 5.9 ? Math.sin(((time % 6.5) - 5.9) / .6 * Math.PI) : 0;
    const bk = { x: 14, y: 72 + Math.sin(time * .9) * 1 };
    const pose = { x: 0, y: 130, h: GH, dir: 1, lean: 2, nod: 16 + Math.sin(time * .9) * 3, l1: [6, 4], l2: [-5, 4],
                   a1: { to: { x: bk.x + 2, y: bk.y + 4 }, hand: 40 }, a2: { to: { x: bk.x + 12, y: bk.y - 1 }, hand: 40 }, face: { eyes: "open", look: [.6, -1], mouth: "smile" } };
    const book = fill(`M${bk.x - 2},${bk.y + 6} L${bk.x + 9},${bk.y} L${bk.x + 22},${bk.y + 4} L${bk.x + 21},${bk.y - 12} L${bk.x + 9},${bk.y - 15} L${bk.x - 3},${bk.y - 9} Z`, "#c2463a", .9) +
                 fill(`M${bk.x - 1},${bk.y + 4} L${bk.x + 9},${bk.y - 1} L${bk.x + 9},${bk.y - 14} L${bk.x - 1},${bk.y - 9} Z M${bk.x + 9},${bk.y - 1} L${bk.x + 20},${bk.y + 2} L${bk.x + 20},${bk.y - 11} L${bk.x + 9},${bk.y - 14} Z`, "#fbf4e4", .7) +
                 `<path fill="none" stroke="#b8a98a" stroke-width=".6" d="M${bk.x + 1},${bk.y - 6} l6,-3 M${bk.x + 1},${bk.y - 3} l6,-3 M${bk.x + 11},${bk.y - 9} l7,2 M${bk.x + 11},${bk.y - 6} l7,2"/>` +
                 (flip ? fill(`M${bk.x + 9},${bk.y - 14} Q${bk.x + 14 - 10 * flip},${bk.y - 22 - 4 * flip} ${bk.x + 20 - 20 * flip},${bk.y - 11 - 2 * flip} L${bk.x + 9},${bk.y - 1} Z`, "#fff", .6) : "");
    const hov = Math.sin(time * 2) * 3;
    const R = `<g transform="translate(64,${f(84 + hov)})">${ring(time)}${robot(time, -16 + Math.sin(time * .9) * 3, -1)}</g>`;
    return { box: [-34, -8, 136, 146], s: R + girl("read", pose, "jacket", time) + book };
  }

  const NB = 6, HOP = .5, GAP = .45, START = .7;
  function build(time) {
    const palm = { x: -26, y: 76 }, tx = -50;
    const done = START + NB * (HOP + GAP), pump = time > done ? Math.max(0, Math.sin((time - done) * 2.2)) : 0;
    const pose = { x: 0, y: 130, h: GH, dir: -1, lean: 3, nod: 4, l1: [8, 6], l2: [-6, 4],
                   a1: { to: palm, hand: -20 }, a2: { to: { x: 12 + pump * 2, y: 56 - pump * 14 }, hand: 10 }, face: { eyes: time > done ? "happy" : "open", look: [1, -.4], mouth: time > done ? "laugh" : "smile", brow: .4 } };
    const cube = (x, y, i, wob = 0) => `<g transform="rotate(${f(wob)} ${f(x)} ${f(y - 5)})">` + fill(`M${f(x - 5.5)},${f(y - 11)} h11 v11 h-11 Z`, CYAN, .9) + `<path fill="${CYAND}" d="M${f(x + 2)},${f(y - 11)} h3.5 v11 h-3.5Z"/>` +
      `<circle fill="${INK}" cx="${f(x - 2.2)}" cy="${f(y - 6)}" r="1"/><circle fill="${INK}" cx="${f(x + 1.4)}" cy="${f(y - 6)}" r="1"/><path fill="none" stroke="${INK}" stroke-width=".6" d="M${f(x - 1.2)},${f(y - 3.6)} q.8,.7 1.6,0"/></g>`;
    let bots = "";
    for (let i = 0; i < NB; i++) {
      const t0 = START + i * (HOP + GAP), u = prog(time, t0, t0 + HOP), dest = { x: tx, y: 130 - i * 11.4 };
      if (time < t0 - GAP) continue;
      if (time < t0) { bots += cube(palm.x, palm.y - 1, i); continue; }
      const p = mid(palm, dest, ease(u)), arc = Math.sin(u * Math.PI) * 24;
      const land = u >= 1 ? Math.sin((time - t0 - HOP) * 16) * Math.exp(-(time - t0 - HOP) * 7) * 1.6 : 0;
      bots += cube(p.x, p.y - arc - Math.max(0, land), i, u < 1 ? u * 360 * (i % 2 ? 1 : -1) : 0);
    }
    return { box: [-64, -10, 100, 146], s: girl("build", pose, "inventor", time) + `<g filter="url(#swim-soft)">${bots}</g>` };
  }

  function paint(time, ww) {
    const cyc = 6, c = time % cyc, draw = ease(prog(c, .3, 2.6)), fade = 1 - prog(c, 4.8, 5.9);
    const brush = { x: -30 + Math.sin(c * 1.4) * 4, y: 74 - Math.sin(c * 1.4) * 6 };
    const flask = { x: 12, y: 30 + Math.sin(time * 2) * 2 };
    const pose = { x: 0, y: 130, h: GH, dir: -1, lean: 2, l1: [6, 4], l2: [-8, 6],
                   a1: { to: brush, hand: -30 }, a2: { to: { x: flask.x, y: flask.y + 12 }, hand: 0 }, face: { eyes: "open", look: [.4, .6], mouth: "smile", brow: .3 } };
    const fl = `<ellipse cx="${flask.x}" cy="${flask.y}" rx="12" ry="12" fill="${TEAL}" opacity=".3" filter="url(#ch-blur)"/>` +
               fill(`M${flask.x - 2.5},${flask.y - 15} h5 v6 c7,2.5 9,12 3.5,16 h-12 c-5.5,-4 -3.5,-13.5 3.5,-16 Z`, "#e9fffa", .9) +
               `<path fill="${TEAL}" d="M${flask.x - 7},${flask.y + 1} h14 c0,3.5 -1.2,5.5 -2.4,5.5 h-9.2 c-1.2,0 -2.4,-2 -2.4,-5.5 Z"/>` +
               `<circle fill="#fff" cx="${flask.x - 3}" cy="${flask.y - 3}" r="1.2"/><circle fill="#fff" opacity=".7" cx="${flask.x + 2}" cy="${flask.y - 6}" r=".8"/>`;
    const tip = { x: brush.x - 10, y: brush.y - 8 };
    const br = `<path fill="none" stroke="#7a4a24" stroke-width="2.2" stroke-linecap="round" d="M${P(brush)} L${P(tip)}"/>` + fill(`M${f(tip.x + 1.5)},${f(tip.y + 2.5)} l-3.5,-3 l-1.2,-2.4 l2.6,1 l3,3 Z`, TEAL, .6);
    const x0 = tip.x - 2, y0 = tip.y - 2, W = ww + 26;
    const rib = (amp, ph, col, w) => { const d = `M${f(x0)},${f(y0)} C${f(x0 - W * .25)},${f(y0 - 40 - amp)} ${f(x0 - W * .45)},${f(62 + amp)} ${f(x0 - W * .62)},${f(20 + ph)} S${f(x0 - W * .9)},${f(-6 - amp)} ${f(x0 - W)},${f(40 + ph)}`;
      const dash = `pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f(1 - draw)}"`;
      return `<g opacity="${f(fade)}"><path d="${d}" ${dash} fill="none" stroke="${col}" stroke-width="${w * 3.4}" stroke-linecap="round" opacity=".3" filter="url(#ch-blur)"/><path d="${d}" ${dash} fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" ${dash} fill="none" stroke="#fff" stroke-width="${f(w * .3)}" stroke-linecap="round" opacity=".7"/></g>`; };
    return { box: [-44 - W, -10, 84 + W, 146], s: rib(10, 0, TEAL, 2.6) + rib(-6, 14, PINK, 2) + girl("paint", pose, "coat", time) + br + fl };
  }

  const params = new URLSearchParams(location.search);
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const hidden = () => document.documentElement.classList.contains("no-figs");
  const key = "chars-seen-" + kind, seen = sessionStorage.getItem(key);
  sessionStorage.setItem(key, "1");
  const DEFS = `<defs>${S.DEFS}<filter id="ch-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`;
  const SCENE = { read, build, paint }[kind];
  const SETTLED = { read: 2, build: START + NB * (HOP + GAP) + .6, paint: 3.2 }[kind];

  function draw(time) {
    if (hidden()) { svg.innerHTML = ""; return; }
    const E = parseFloat(getComputedStyle(t).fontSize), w = t.firstElementChild.offsetWidth;
    const s = E * 1.45 / GH;                                               // she stands about 1.45 x the font size
    const gx = { read: 34, build: 70, paint: 36 }[kind];
    const sc = SCENE(time, (w + gx * s) / s);
    const [x0, y0, bw, bh] = sc.box;
    svg.setAttribute("viewBox", `${x0} ${y0} ${bw} ${bh}`);
    svg.style.cssText = `left:${f(w + (gx + x0) * s)}px; bottom:${f(E * .16 - (y0 + bh - 130) * s)}px; width:${f(bw * s)}px; height:${f(bh * s)}px;`;
    svg.innerHTML = DEFS + sc.s;
  }
  window.charFrame = draw;
  if (params.has("char-t")) {                                              // warm the hair up so it hangs naturally, then freeze
    const T = +params.get("char-t"); for (let k = Math.max(0, T - 2); k < T; k += 1 / 30) draw(k); draw(T); return;
  }
  let t0 = performance.now() - (seen && kind === "build" ? SETTLED * 1000 : 0), raf;
  const tick = now => { draw((now - t0) / 1000); raf = requestAnimationFrame(tick); };
  const go = () => { cancelAnimationFrame(raf); if (calm()) { for (let k = SETTLED - 1.5; k < SETTLED; k += 1 / 30) draw(k); draw(SETTLED); } else raf = requestAnimationFrame(tick); };
  addEventListener("resize", () => calm() && go());
  document.addEventListener("a11y:change", go);
  go();
})();
