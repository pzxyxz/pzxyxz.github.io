/* =========================================================================
   chars.js — preisha's own characters on the page titles, drawn as sketchy
   outlines in the style of her sketches (light lines on the page, with pink,
   cyan, mustard and yellow accent strokes).

   The girl: pink bob, a yellow flower clip, happy closed eyes. The robot:
   a round body, a boxy head with a bow and lashes, and a blue cape.

   iLearn   : the girl sits after the word reading a book; the robot hovers
              beside her on a glowing ring and reads along over her shoulder.
   projects : the girl as an inventor (goggles, mustard jacket). Tiny cyan
              cube-bots hop off her hand and stack up into a tower at the end
              of the word.
   art      : the girl as a chemist-artist (paint-splattered lab coat). She
              lifts a glowing flask and her brush paints teal and pink ribbons
              through the air over the title.

   Reduce motion shows the finished moment; "Little figures: off" hides them.
   ?char-t=3 freezes one moment for checking.
   ========================================================================= */
(() => {
  const t = document.querySelector(".page-title");
  if (!t) return;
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

  const LINE = "#f4efe6", PINK = "#ff4f8b", BLUE = "#8cc4f5", NAVY = "#2f6aa8", YEL = "#ffe66b", MUST = "#f0b43c", CYAN = "#5ff0ff", TEAL = "#3ff0c8";
  const f = v => Math.round(v * 100) / 100;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = u => u * u * (3 - 2 * u);
  const prog = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  // a quick pen line: drawn twice, the second a hair off, so it reads hand-sketched
  const sk = (d, c = LINE, w = 1.5, extra = "") =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>` +
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w * .5)}" stroke-linecap="round" stroke-linejoin="round" opacity=".65" transform="translate(.6,-.45)"/>`;
  const glow = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w * 3.2}" stroke-linecap="round" opacity=".28" filter="url(#ch-blur)"/>` + sk(d, c, w);
  // a limb as an outline: a tube through the points, wide w0 at the start and w1 at the end
  function tube(pts, w0, w1, c = LINE, lw = 1.4) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    const P = p => `${f(p[0])},${f(p[1])}`;
    const d = `M${P(L[0])} ` + L.slice(1).map(p => `L${P(p)}`).join(" ") + ` A${f(w1 / 2)},${f(w1 / 2)} 0 0 1 ${P(R[n - 1])} ` + R.slice(0, -1).reverse().map(p => `L${P(p)}`).join(" ") + ` A${f(w0 / 2)},${f(w0 / 2)} 0 0 1 ${P(L[0])}`;
    return sk(d, c, lw);
  }
  const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

  /* ---------- the girl, standing about 130 units tall, feet at y = 130, centred on x = 0 ----------
     g: { outfit: "jacket" | "inventor" | "coat", sit, armL: [elbow, hand], armR: [elbow, hand],
          legL/legR: [knee, foot], tilt (head, degrees), sway (hair), smile } */
  function girl(g, time) {
    const sway = Math.sin(time * 1.7) * 2.2 + (g.sway || 0), smile = g.smile || 1;
    const hy = g.sit ? 30 : 0;                                   // sitting lowers everything above the hips
    const H = (x, y) => [x, y + hy];
    let s = "";
    // legs first (behind the coat)
    const hipL = H(-6, 86), hipR = H(6, 86);
    const legL = g.legL || [[-7, 108], [-8, 128]], legR = g.legR || [[7, 108], [8, 128]];
    const coat = g.outfit === "coat";
    s += tube([hipL, legL[0], legL[1]], 9, 6.5) + tube([hipR, legR[0], legR[1]], 9, 6.5);
    s += sk(`M${f(legL[1][0] - 7)},${f(legL[1][1] + 2)} q2,-5 9,-4 q3,1 2,5 Z`) + sk(`M${f(legR[1][0] - 2)},${f(legR[1][1] + 2)} q2,-5 9,-4 q3,1 2,5 Z`);
    s += sk(`M${f(legL[1][0] - 3)},${f(legL[1][1] - 1)} l3,1 M${f(legR[1][0] + 2)},${f(legR[1][1] - 1)} l3,1`, PINK, .8);
    // torso: a jacket with a high collar (her sketch), the inventor's mustard jacket, or a long lab coat
    const tc = g.outfit === "inventor" ? MUST : coat ? LINE : PINK;
    const [sx0, sy0] = H(-14, 52), [sx1] = H(14, 52);
    const hemY = coat ? 112 : 88;
    s += sk(`M${sx0},${sy0} C${sx0 - 4},${sy0 + 12} ${sx0 - 3},${sy0 + 26} ${sx0 - (coat ? 7 : 1)},${hemY + hy} L${sx1 + (coat ? 7 : 1)},${hemY + hy} C${sx1 + 3},${sy0 + 26} ${sx1 + 4},${sy0 + 12} ${sx1},${sy0} Z`, tc, 1.6);
    s += sk(`M-5,${46 + hy} L-5,${54 + hy} L0,${60 + hy} L5,${54 + hy} L5,${46 + hy}`, tc, 1.4);               // collar
    s += sk(`M0,${60 + hy} L0,${hemY + hy}`, tc, 1.1);
    s += sk(`M-13,${55 + hy} C-10,${58 + hy} -9,${62 + hy} -9,${66 + hy} M13,${55 + hy} C10,${58 + hy} 9,${62 + hy} 9,${66 + hy}`, tc, .8);            // shoulder seams
    s += sk(`M-12,${74 + hy} h6 v${coat ? 8 : 6} h-6 Z M6,${74 + hy} h6 v${coat ? 8 : 6} h-6 Z`, tc, .8);                                            // pockets
    s += sk(`M0,${62 + hy} l-1.5,3 h3 Z`, tc, .8);
    if (coat) s += sk(`M-5,${54 + hy} L-9,${70 + hy} M5,${54 + hy} L9,${70 + hy}`, LINE, .9);                                                       // lapels
    if (g.outfit === "inventor") s += sk(`M-12,${80 + hy} L12,${80 + hy}`, MUST, 2.2) + `<circle cx="7" cy="${80 + hy}" r="1.6" fill="${CYAN}"/>` +
      sk(`M-14,${81 + hy} h5 v7 h-5 Z M-12,${81 + hy} l0,-4 l2,0`, MUST, .9) + sk(`M11,${81 + hy} l2,9 M13,${81 + hy} l-2,9`, CYAN, .9);   // pouch, screwdriver
    if (coat) [[-9, 74, TEAL], [-4, 98, PINK], [9, 90, YEL], [6, 104, TEAL], [-10, 106, PINK]].forEach(([x, y, c]) => s += `<circle cx="${x}" cy="${y + hy}" r="1.5" fill="${c}"/>`);
    // neck and head (tilted about the chin)
    const tilt = g.tilt || 0;
    s += sk(`M-3,${43 + hy} L-3,${48 + hy} M3,${43 + hy} L3,${48 + hy}`);
    let hd = "";
    hd += sk(`M-21,26 C-25,0 -9,-9 1,-9 C15,-9 27,2 ${23 + sway * .3},28 L${25 + sway},38 M-21,26 L${-23 + sway},38`, PINK, 1.7);                 // bob
    hd += sk(`M-15,6 C-7,0 5,2 11,10 M8,-4 C13,3 16,10 17,18 M-4,-7 C-8,2 -11,10 -13,18`, PINK, 1.2);                              // strands
    hd += sk(`M-16,15 C-12,8 -8,6 -6,12 M-8,13 C-5,6 0,5 1,12 M0,12 C2,5 8,5 9,13 M8,12 C10,7 14,8 16,15`, PINK, 1.1);             // bangs over the forehead
    hd += sk(`M-19,10 C-21,18 -21,26 -19,34 M19,8 C22,16 23,24 21,33 M-17,-2 C-20,6 -22,14 -22,22 M14,-5 C19,2 22,10 23,18`, PINK, .9);   // volume
    hd += sk(`M-4,-9 C2,-11 8,-10 12,-7 M-10,-6 C-6,-9 -2,-10 2,-10`, PINK, .8);
    hd += sk(`M${-22 + sway},32 l1,8 M${-19 + sway},31 l0,8 M${23 + sway},32 l1,8 M${20 + sway},31 l0,8`, PINK, 1);
    hd += sk("M-15,13 C-15,33 -8,42 0,43 C8,42 15,33 15,13");                                                                       // face
    hd += sk(`M-10,23 q4,-${3 * smile} 8,0 M2,23 q4,-${3 * smile} 8,0`);                                                            // happy closed eyes
    hd += sk(`M-4,33 q4,${2 * smile} 8,0`) + sk("M-3,33.6 q3,2.6 6,0", PINK, .8);
    hd += sk("M-10.5,22.5 l-2,-1.5 M-10,21.6 l-1.4,-2.2 M10.5,22.5 l2,-1.5 M10,21.6 l1.4,-2.2", LINE, .7);            // lash flicks
    hd += sk("M-10,17.5 q4,-2 7,-.6 M3,16.9 q4,-1.4 7,.6", LINE, .8) + sk("M.5,27 q1,1.4 -.6,2", LINE, .7);           // brows, nose
    hd += `<ellipse cx="-10" cy="29" rx="2.6" ry="1.4" fill="${PINK}" opacity=".35"/><ellipse cx="10" cy="29" rx="2.6" ry="1.4" fill="${PINK}" opacity=".35"/>`;
    hd += `<g transform="rotate(${f(time * 30)} -14 -2)">` + [0, 72, 144, 216, 288].map(a => sk("M-14,-2 m0,-4.5 a2.3,3 0 1 0 .01,0", YEL, 1.2, `transform="rotate(${a} -14 -2)"`)).join("") + `<circle cx="-14" cy="-2" r="1.2" fill="${YEL}"/></g>`;
    if (g.outfit === "inventor") hd += sk("M-12,8 m-6,0 a6,5.5 0 1 0 12,0 a6,5.5 0 1 0 -12,0 M6,8 m-6,0 a6,5.5 0 1 0 12,0 a6,5.5 0 1 0 -12,0 M0,8 l0,0 M-18,8 L-23,10 M18,8 L23,10", MUST, 1.4) +
                                         `<circle cx="-12" cy="8" r="3" fill="${CYAN}" opacity=".35"/><circle cx="6" cy="8" r="3" fill="${CYAN}" opacity=".35"/>` +
                                         sk("M-15,5 l2,-1.5 M3,5 l2,-1.5", "#fff", .8);
    s += `<g transform="translate(0,${hy}) rotate(${f(tilt)} 0 43)">${hd}</g>`;
    // arms on top, in the outfit's colour, with little round hands
    const sh = [H(-13, 54), H(13, 54)];
    const arm = (side, a) => tube([sh[side], a[0], a[1]], 7.5, 5.5, tc === LINE ? LINE : tc, 1.3) + sk(`M${f(a[1][0])},${f(a[1][1])} m-3,0 a3,3 0 1 0 6,0 a3,3 0 1 0 -6,0`);
    s += arm(0, g.armL || [H(-18, 70), H(-17, 86)]) + arm(1, g.armR || [H(18, 70), H(17, 86)]);
    return s;
  }

  /* ---------- the robot, about 75 units tall, centred on x = 0, bottom at y = 0 ---------- */
  function robot(time, lean = 0) {
    const blink = (time % 4.1) > 3.95 ? .15 : 1, flap = Math.sin(time * 3) * 2;
    let s = "";
    s += sk("M-15,-40 C-24,-37 -26,-18 -23,-9 C-20,-1 20,-1 23,-9 C26,-18 24,-37 15,-40");                              // round body
    s += sk("M-16,-38 C-6,-41 6,-41 16,-38", PINK, 2);                                                                   // pink band
    s += sk(`M-16,-36 C-24,-32 -30,-24 ${-31 - flap},-19 C-20,-21 -10,-24 0,-25 C10,-24 20,-21 ${31 + flap},-19 C30,-24 24,-32 16,-36`, BLUE, 2);   // cape
    s += sk("M-22,-24 C-10,-28 10,-28 22,-24", NAVY, 1.3);
    s += sk(`M-26,-22 l-2,3 M-14,-25 l-1,4 M0,-26 l0,4 M14,-25 l1,4 M26,-22 l2,3`, NAVY, .9);                      // cape folds
    s += sk("M-21,-12 C-8,-16 8,-16 21,-12 M-18,-5 C-6,-8 6,-8 18,-5", LINE, .8);                                   // body seams
    s += sk("M-10,5 h7 M3,5 h7", PINK, .9);
    s += sk("M-10,-1 L-10,6 L-3,6 L-3,0 M3,0 L3,6 L10,6 L10,-1");                                                       // stubby legs
    // head, leaning toward the book
    let h = "";
    h += sk("M-17,-70 C-17,-75 17,-75 17,-70 L18,-49 C18,-44 -18,-44 -18,-49 Z");
    h += sk(`M-7,-60 m-2.5,0 a2.5,${3 * blink} 0 1 0 5,0 a2.5,${3 * blink} 0 1 0 -5,0 M7,-60 m-2.5,0 a2.5,${3 * blink} 0 1 0 5,0 a2.5,${3 * blink} 0 1 0 -5,0`);
    h += sk("M-11,-64 l-2,-3 M-8,-65 l-.5,-3 M-5,-65 l1,-3 M5,-65 l-1,-3 M8,-65 l.5,-3 M11,-64 l2,-3", PINK, 1);
    h += sk("M-2,-53 q2,1.6 4,0", LINE, 1);
    h += sk("M-13,-73 l-5,-6 l9,3 Z M-13,-73 l7,-5 l-1,8 Z", PINK, 1.4) + `<circle cx="-13" cy="-73.5" r="1.6" fill="${PINK}"/>`;
    s += `<g transform="rotate(${f(lean)} 0 -42)">${h}</g>`;
    return s;
  }
  const ring = (time) => { const p = .6 + .4 * Math.sin(time * 3); return `<ellipse cx="0" cy="14" rx="${f(22 + p * 2)}" ry="5" fill="none" stroke="${CYAN}" stroke-width="5" opacity="${f(.22 * p)}" filter="url(#ch-blur)"/>` + sk("M-22,14 a22,5 0 1 0 44,0 a22,5 0 1 0 -44,0", CYAN, 1.6); };

  /* ---------- scenes. Each returns { box: [x0, y0, w, h] in units, s: svg } with units = girl heights / 130 ---------- */
  function read(time) {
    // she sits on the baseline with her knees up and a book on them; he hovers at her shoulder
    const flip = (time % 6) > 5.4 ? Math.sin(((time % 6) - 5.4) / .6 * Math.PI) : 0;     // a page turns
    const nod = Math.sin(time * .9) * 2;
    const G = girl({ outfit: "jacket", sit: true, tilt: 10 + nod, legL: [[16, 106], [24, 128]], legR: [[20, 104], [28, 128]],
                     armL: [[-6, 100], [8, 92]], armR: [[24, 98], [26, 88]] }, time);
    const bx = 17, by = 92;
    const book = sk(`M${bx - 16},${by - 4} L${bx},${by} L${bx + 16},${by - 4} L${bx + 15},${by - 18} L${bx},${by - 14} L${bx - 15},${by - 18} Z M${bx},${by} L${bx},${by - 14}`, LINE, 1.4) +
                 sk(`M${bx - 12},${by - 13} l9,2 M${bx - 12},${by - 9} l9,2 M${bx + 3},${by - 11} l9,-2 M${bx + 3},${by - 7} l9,-2`, BLUE, .9) +
                 (flip ? sk(`M${bx},${by - 14} Q${bx + 8 - 16 * flip},${by - 24 - 6 * flip} ${bx + 15 - 30 * flip},${by - 18}`, LINE, 1.2) : "") +
                 sk(`M${bx - 16},${by - 4} L${bx - 15},${by - 18} M${bx + 16},${by - 4} L${bx + 15},${by - 18}`, PINK, 1.6);
    const hov = Math.sin(time * 2) * 3;
    const R = `<g transform="translate(62,${f(72 + hov)})">${ring(time)}${robot(time, -14 + Math.sin(time * .9) * 3)}</g>`;
    return { box: [-28, -20, 120, 152], s: G + book + R };
  }

  // projects: she stands to the right of the word with her left hand out; bots hop off her palm in arcs and stack into a tower
  const NB = 6, HOP = .55, GAP = .5, START = .6;
  function build(time, ww) {
    const palm = [-24, 82], tx = -42;                                 // tower stands between the word and her
    const arm = { armL: [[-20, 68], palm], armR: [[18, 66], [14, 80]] };
    let bots = "";
    const cube = (x, y, k, look = 0) => sk(`M${f(x - 5)},${f(y - 10)} h10 v10 h-10 Z`, CYAN, 1.3) + `<circle cx="${f(x - 2 + look)}" cy="${f(y - 5)}" r=".9" fill="${CYAN}"/><circle cx="${f(x + 2 + look)}" cy="${f(y - 5)}" r=".9" fill="${CYAN}"/>`;
    for (let i = 0; i < NB; i++) {
      const t0 = START + i * (HOP + GAP), u = prog(time, t0, t0 + HOP);
      const dest = [tx, 130 - i * 10.5];
      if (time < t0) { if (i === Math.floor((time - START) / (HOP + GAP)) + 1 || (time < START && i === 0)) bots += cube(palm[0], palm[1] - 2, i); continue; }
      const p = lerp2(palm, dest, ease(u)), arc = Math.sin(u * Math.PI) * 22;
      const land = u >= 1 ? Math.max(0, Math.sin((time - t0 - HOP) * 18) * Math.exp(-(time - t0 - HOP) * 8)) * 2 : 0;
      bots += cube(p[0], p[1] - arc + land, i, u >= 1 && i === NB - 1 ? Math.sin(time * 2) * 1 : 0);
    }
    const done = START + NB * (HOP + GAP);
    // after the tower is up, the top bot does a little hop now and then and she does a tiny fist pump
    const pump = time > done ? Math.max(0, Math.sin((time - done) * 2.4)) : 0;
    const G = girl({ outfit: "inventor", tilt: -6 + Math.sin(time * 1.2) * 2, ...arm, armR: [[20, 62 - pump * 6], [16 + pump * 2, 52 - pump * 14]] }, time);
    return { box: [-60, -14, 100, 148], s: bots + G };
  }

  // art: she stands right of the word, flask up in her right hand, brush in her left sweeping ribbons back over the title
  function paint(time, ww) {
    const cyc = 6, c = time % cyc, draw = ease(prog(c, .3, 2.6)), fade = 1 - prog(c, 4.8, 5.9);
    const brush = [-28 + Math.sin(c * 1.4) * 4, 66 - Math.sin(c * 1.4) * 6];
    const G = girl({ outfit: "coat", tilt: 4, armL: [[-22, 70], brush], armR: [[22, 50], [26, 30 + Math.sin(time * 2) * 2]] }, time);
    const fx = 26, fy = 22 + Math.sin(time * 2) * 2;
    const flask = `<ellipse cx="${fx}" cy="${fy}" rx="9" ry="9" fill="${TEAL}" opacity=".22" filter="url(#ch-blur)"/>` +
                  sk(`M${fx - 2},${fy - 14} h4 v5 c6,2 8,11 3,15 h-10 c-5,-4 -3,-13 3,-15 Z`, TEAL, 1.4) + `<path d="M${fx - 6},${fy + 1} h12 c0,3 -1,5 -2,5 h-8 c-1,0 -2,-2 -2,-5 Z" fill="${TEAL}" opacity=".55"/>` +
                  sk(`M${fx - 3},${fy - 2} l0,0 M${fx + 2},${fy - 4} l0,0`, "#fff", 1.6);
    const bristle = sk(`M${f(brush[0])},${f(brush[1])} l-7,-6`, LINE, 1.6) + `<circle cx="${f(brush[0] - 8)}" cy="${f(brush[1] - 7)}" r="1.8" fill="${TEAL}"/>`;
    // two ribbons from the brush tip, looping back over the whole word
    const x0 = brush[0] - 8, y0 = brush[1] - 7, W = ww + 30;
    const rib = (amp, ph, col, w) => { const d = `M${f(x0)},${f(y0)} C${f(x0 - W * .25)},${f(y0 - 40 - amp)} ${f(x0 - W * .45)},${f(60 + amp)} ${f(x0 - W * .62)},${f(20 + ph)} S${f(x0 - W * .9)},${f(-10 - amp)} ${f(x0 - W)},${f(40 + ph)}`;
      return `<g opacity="${f(fade)}"><path d="${d}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f(1 - draw)}" fill="none" stroke="${col}" stroke-width="${w * 3.4}" stroke-linecap="round" opacity=".25" filter="url(#ch-blur)"/>` +
             `<path d="${d}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f(1 - draw)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/></g>`; };
    const ribbons = rib(10, 0, TEAL, 2.2) + rib(-6, 14, PINK, 1.6);
    return { box: [-40 - W, -20, 80 + W, 152], s: ribbons + G + bristle + flask };
  }

  const params = new URLSearchParams(location.search);
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const hidden = () => document.documentElement.classList.contains("no-figs");
  const key = "chars-seen-" + kind, seen = sessionStorage.getItem(key);
  sessionStorage.setItem(key, "1");
  const DEFS = `<defs><filter id="ch-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>`;
  const SCENE = { read, build, paint }[kind];
  const SETTLED = { read: 2, build: START + NB * (HOP + GAP) + .5, paint: 3.2 }[kind];

  function draw(time) {
    if (hidden()) { svg.innerHTML = ""; return; }
    const E = parseFloat(getComputedStyle(t).fontSize), span = t.firstElementChild, w = span.offsetWidth;
    const s = E * 1.3 / 130;                                         // a standing girl is about 1.3 x the font size
    const gx = kind === "read" ? 30 : kind === "build" ? 66 : 34;    // where her centre sits past the word, in units
    const sc = SCENE(time, (w + gx * s) / s);
    const [x0, y0, bw, bh] = sc.box;
    svg.setAttribute("viewBox", `${x0} ${y0} ${bw} ${bh}`);
    // y = 130 sits on the text baseline
    svg.style.cssText = `left:${f(w + (gx + x0) * s)}px; bottom:${f(E * .16 - (y0 + bh - 130) * s)}px; width:${f(bw * s)}px; height:${f(bh * s)}px;`;
    svg.innerHTML = DEFS + sc.s;
  }

  if (params.has("char-t")) { draw(+params.get("char-t")); return; }
  let t0 = performance.now() - (seen && kind === "build" ? SETTLED * 1000 : 0), raf;
  const tick = now => { draw((now - t0) / 1000); raf = requestAnimationFrame(tick); };
  const go = () => { cancelAnimationFrame(raf); if (calm()) draw(SETTLED); else raf = requestAnimationFrame(tick); };
  addEventListener("resize", () => calm() && go());
  document.addEventListener("a11y:change", go);
  go();
})();
