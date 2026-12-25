// Four lotuses on the homepage lake. Each is one 3D flower made of petal surfaces, drawn on a canvas. Closed, its
// patches are painted like the lilies around it. Press it and it opens, the paint gives way to the wireframe
// underneath, and it shows one piece of lotus math. Loaded after site.js.
// Tests: ?lotus=0..3 opens one straight away.
(() => {
  const pond = document.querySelector(".pond"), links = document.querySelector(".hero-links");
  if (!document.body.classList.contains("home") || !pond || !links) return;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const TAU = Math.PI * 2, RAD = Math.PI / 180, SIZE = 340, CX = 170, CY = 200;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------- the flower ----------
     One petal is S(u, v) = L(u) + a sin(πu) (v b + c v² n): L is the bent midrib, a sin(πu) the half-width, which
     pinches to a point at both ends, and c v² curls the edges in. Opening only changes the angle and bend of L. */
  const RINGS = [   // petals, length, half-width, turn, [angle from upright, bend] closed, then open (degrees)
    { n: 8, len: 1.0, a: .34, turn: 0, shut: [64, -46], wide: [92, -30], c: .3 },
    { n: 8, len: .92, a: .32, turn: .5, shut: [42, -44], wide: [68, -36], c: .36 },
    { n: 6, len: .7, a: .27, turn: .2, shut: [20, -30], wide: [40, -32], c: .42 },
  ];
  const NU = 12, NV = 8;
  const petal = (R, al, o) => {
    const ph = lerp(R.shut[0], R.wide[0], o) * RAD, k = lerp(R.shut[1], R.wide[1], o) * RAD / R.len, ca = Math.cos(al), sa = Math.sin(al);
    return (u, v) => {
      const s = u * R.len, q = ph + k * s, w = R.a * Math.sin(Math.PI * u) ** .7 * (1 - .25 * u);   // fuller, rounder petals that still come to a soft point
      const rho = .07 + (Math.cos(ph) - Math.cos(q)) / k - Math.cos(q) * R.c * v * v * w, z = (Math.sin(q) - Math.sin(ph)) / k + Math.sin(q) * R.c * v * v * w, b = v * w;
      return [rho * ca - b * sa, rho * sa + b * ca, z];
    };
  };
  // palette-knife lotus, after the paintings: pale petals that blush pink toward the edges and tips, a deeper rose at
  // the base, lavender where they turn from the light (the blue water and sky in them), and cream where it catches
  const PINK = { BASE: [214, 104, 160], BODY: [251, 222, 234], TIP: [255, 242, 246], EDGE: [231, 86, 146], SHADE: [150, 140, 214], CREAM: [255, 247, 230], rim: "rgba(214,80,140,.28)" };
  // and the white lilies: cream at the heart, white petals, cool lavender in the shade and only a breath of pink at the tips
  const WHITE = { BASE: [238, 222, 186], BODY: [250, 248, 242], TIP: [255, 255, 252], EDGE: [226, 196, 222], SHADE: [146, 160, 214], CREAM: [255, 252, 238], rim: "rgba(160,150,200,.3)" };
  const ROSE = { BASE: [196, 70, 132], BODY: [240, 170, 200], TIP: [252, 222, 234], EDGE: [214, 62, 128], SHADE: [140, 120, 200], CREAM: [255, 236, 236], rim: "rgba(190,50,120,.3)" };
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const LIGHT = (() => { const v = [.45, -.55, .7], n = Math.hypot(...v); return v.map(x => x / n); })();
  const shade = (u, v, light, ring, p, a, b, { BASE, BODY, TIP, EDGE, SHADE, CREAM }) => {
    // one colour per knife dab (2 x 2 patches), so the petal reads as a few thick strokes rather than a smooth gradient
    const j = hash(p, a >> 3, b) - .5, uu = u + j * .06;
    let c = uu < .45 ? mix(BASE, BODY, clamp(uu / .45, 0, 1) ** .8) : mix(BODY, TIP, (uu - .45) / .55);
    c = mix(c, EDGE, clamp(Math.abs(v) ** 2.4 * .7 + Math.max(0, uu - .78) * 2.2 - ring * .12, 0, .82));
    c = mix(c, SHADE, clamp((.5 - light) * .6, 0, .38));
    c = mix(c, CREAM, clamp((light - .72) * 1.6, 0, .4));
    return c.map(x => x + j * 12);
  };

  function draw(f, t) {
    const { cx, dpr } = f, pal = f.pal || PINK, { EDGE, CREAM } = pal, o = f.o, m = clamp((o - .2) / .7, 0, 1) ** 1.5, top = f.kind === 0 ? o : 0;
    const e = lerp(20, lerp(30, 87, top), o) * RAD, ce = Math.cos(e), se = Math.sin(e), sc = lerp(64, f.kind === 0 ? 84 : 112, o), spin = f.spin;
    const cy = lerp(CY + 18, f.kind === 0 ? 172 : 206, o);
    const P = ([x, y, z]) => [CX + x * sc, cy + (y * se - z * ce) * sc, y * ce + z * se];
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, SIZE, SIZE); cx.lineJoin = cx.lineCap = "round";
    const items = [];
    let id = 0;
    RINGS.forEach((R, r) => {
      for (let i = 0; i < R.n; i++, id++) {
        const pid = id, S = petal(R, (i + R.turn) / R.n * TAU + spin, clamp(o * 1.15 - r * .07, 0, 1)), g = [];
        const W = [];
        for (let a = 0; a <= NU; a++) { g.push([]); W.push([]); for (let b = 0; b <= NV; b++) { const s = S(a / NU, b / NV * 2 - 1); W[a].push(s); g[a].push(P(s)); } }
        const gold = f.kind === 1 && r === 0 && i === f.pick;
        for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) {
          const q = [g[a][b], g[a + 1][b], g[a + 1][b + 1], g[a][b + 1]];
          const p0 = W[a][b], p1 = W[a + 1][b], p3 = W[a][b + 1], ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1;
          const light = Math.abs(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nl;
          items.push({ d: (q[0][2] + q[2][2]) / 2, q, pid, a, b, gold, c: shade((a + .5) / NU, (b + .5) / NV * 2 - 1, light, r, pid, a, b, pal) });
        }
        // water rolling off: a bead runs down the midrib and drops off the tip
        if (f.kind === 3 && m > .5 && r < 2 && i % 2 === r) {
          const life = (t * .26 + hash(pid, 1, 9)) % 1, u = .25 + .75 * clamp(life / .72, 0, 1) ** 1.8, fall = Math.max(0, life - .72) / .28, p = P(S(u, 0));
          items.push({ d: p[2] + .16, drop: [p[0], p[1] - 4 + fall * fall * 46], o: (m - .5) * 2 * clamp(life * 8, 0, 1) * (1 - fall) });
        }
      }
    });
    // the seed pod and its stamens
    const pod = P([0, 0, .2]);
    items.push({ d: pod[2], pod });
    for (let i = 0; i < 30; i++) {
      const al = i / 30 * TAU + spin, l = .2 + .07 * hash(i, 2, 5), a = P([.13 * Math.cos(al), .13 * Math.sin(al), .1]), b = P([(.17 + .1 * o) * Math.cos(al), (.17 + .1 * o) * Math.sin(al), .1 + l]);
      items.push({ d: b[2], st: [a, b] });
    }
    items.sort((x, y) => x.d - y.d);
    const ink = `rgba(110,40,90,${(.26 * m).toFixed(2)})`   // once open, the mesh under the paint shows faintly;
    for (const it of items) {
      cx.beginPath();
      if (it.q) {
        const [A, B, C, D] = it.q, c = it.gold ? mix(it.c, [255, 214, 120], m * .75) : it.c, rgb = v => `rgb(${v.map(x => clamp(x, 0, 255) | 0)})`;
        cx.moveTo(A[0], A[1]); cx.lineTo(B[0], B[1]); cx.lineTo(C[0], C[1]); cx.lineTo(D[0], D[1]); cx.closePath();
        cx.fillStyle = cx.strokeStyle = rgb(c); cx.lineWidth = .9; cx.fill(); cx.stroke();   // same-colour edge hides the seams
        // a ridge of thick paint dragged along the petal on some dabs, lighter on top
        if (hash(it.pid, it.a >> 2, it.b) > .78) {
          const h = hash(it.b, it.pid, it.a), k = .25 + .5 * h;
          cx.beginPath(); cx.moveTo(lerp(A[0], D[0], k), lerp(A[1], D[1], k)); cx.lineTo(lerp(B[0], C[0], k), lerp(B[1], C[1], k));
          cx.globalAlpha = .55; cx.strokeStyle = rgb(mix(c, h > .5 ? CREAM : EDGE, .35)); cx.lineWidth = 2.6; cx.lineCap = "round"; cx.stroke(); cx.globalAlpha = 1;
        }
        // the outermost edge of each petal gets a rose line, as a knife leaves at the end of a stroke
        if (it.b === 0 || it.b === NV - 1) { cx.beginPath(); const [P1, P2] = it.b === 0 ? [A, B] : [D, C]; cx.moveTo(P1[0], P1[1]); cx.lineTo(P2[0], P2[1]); cx.strokeStyle = pal.rim; cx.lineWidth = 1.4; cx.stroke(); }
        if (m > .02) { cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(B[0], B[1]); cx.lineTo(C[0], C[1]); cx.lineTo(D[0], D[1]); cx.closePath(); cx.strokeStyle = ink; cx.lineWidth = .4; cx.stroke(); }
      } else if (it.st) {
        cx.moveTo(it.st[0][0], it.st[0][1]); cx.lineTo(it.st[1][0], it.st[1][1]);
        if (m > .02) { cx.strokeStyle = ink; cx.lineWidth = 3.6; cx.stroke(); }
        cx.strokeStyle = "#f6c43c"; cx.lineWidth = 2.6; cx.stroke();
      } else if (it.pod) {
        cx.ellipse(it.pod[0], it.pod[1], .15 * sc, .15 * sc * Math.max(.3, se), 0, 0, TAU); cx.fillStyle = "#f2c24a"; cx.fill(); cx.strokeStyle = "rgba(200,120,40,.6)"; cx.lineWidth = 1; cx.stroke();
        if (m > .02) { cx.strokeStyle = ink; cx.lineWidth = .8; cx.stroke(); }
      } else if (it.drop) {
        const [x, y] = it.drop; cx.globalAlpha = it.o;
        cx.arc(x, y, 5, 0, TAU); cx.fillStyle = "rgba(120,190,240,.85)"; cx.fill(); cx.strokeStyle = "rgba(20,60,120,.8)"; cx.lineWidth = .8; cx.stroke();
        cx.beginPath(); cx.arc(x - 1.6, y - 1.8, 1.5, 0, TAU); cx.fillStyle = "#fff"; cx.fill(); cx.globalAlpha = 1;
      }
    }
    // its reflection, broken into the same horizontal strokes as the water
    if (!f.refl) { f.refl = document.createElement("canvas"); f.refl.width = f.refl.height = SIZE * dpr; }
    const rc = f.refl.getContext("2d"); rc.setTransform(1, 0, 0, 1, 0, 0); rc.clearRect(0, 0, SIZE * dpr, SIZE * dpr); rc.drawImage(cx.canvas, 0, 0);
    const base = cy + 12, H = 46;
    cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalCompositeOperation = "destination-over";
    for (let y = 0; y < H; y += 3) {
      const sy = base - y - 3, wob = Math.sin(y * .55 + t * 1.4) * (1 + y * .05);
      cx.globalAlpha = .34 * (1 - y / H);
      cx.drawImage(f.refl, 0, sy * dpr, SIZE * dpr, 3 * dpr, wob, base + y + 4, SIZE, 3);
    }
    cx.restore();
    // the polar curve, traced once round for k = 1, 2, 3
    if (f.kind === 0 && m > 0) {
      const upto = f.still ? 1 : clamp((t - f.since - 1.6) / 3.8, 0, 1);
      [["#ff8fb8", 1], ["#8fd0ff", 2], ["#ffe08a", 3]].forEach(([col, k]) => {
        cx.beginPath();
        for (let i = 0, n = Math.round(720 * upto); i <= n; i++) {
          const th = i / 720 * TAU, r = k + (Math.abs(Math.cos(6 * th)) + 2 * (.25 - Math.abs(Math.cos(6 * th + Math.PI / 2)))) / (2 + 8 * Math.abs(Math.cos(12 * th + Math.PI / 2))), R = r * 38;
          cx[i ? "lineTo" : "moveTo"](CX + R * Math.cos(th), cy - R * Math.sin(th));
        }
        cx.globalAlpha = m * .9; cx.strokeStyle = "rgba(10,20,56,.5)"; cx.lineWidth = 4; cx.stroke(); cx.strokeStyle = col; cx.lineWidth = 1.6; cx.stroke(); cx.globalAlpha = 1;
      });
    }
  }

  /* ---------- the four of them ---------- */
  const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
  const MATH = [
    ["the lotus curve", `r = k + ${frac("|cos 6θ| + 2(¼ − |cos(6θ + π/2)|)", "2 + 8|cos(12θ + π/2)|")}`],
    ["one petal, as math", `S(u, v) = L(u) + a sin(πu) (v <b>b</b> + c v² <b>n</b>)`],
    ["how it opens", `φ(t) = φ<sub>0</sub> + ${frac("Δφ", "1 + e<sup>−k(t − t₀)</sup>")}`],
    ["why water rolls off", `cos θ* = f (1 + cos θ) − 1`],
  ];
  const layer = document.createElement("div");
  layer.className = "lotuses";
  const F = MATH.map(([cap, eq], kind) => {
    const el = document.createElement("div");
    el.className = "lotus-spot" + (kind ? "" : " curve");
    el.innerHTML = `<button class="lotus-btn" type="button" aria-expanded="false" aria-controls="lotus-${kind}" aria-label="Lotus: ${cap}"></button><div class="float"><img class="pad" src="assets/img/pad.webp?v=1" alt=""><canvas aria-hidden="true"></canvas></div>${kind ? "" : `<span class="hint" aria-hidden="true">press a lotus</span>`}
      <div class="lotus-math" id="lotus-${kind}"><span class="eq"><span>${eq}</span></span><span class="cap">${cap}</span></div>`;
    layer.append(el);
    const cv = el.querySelector("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = cv.height = SIZE * dpr;
    return { el, kind, cx: cv.getContext("2d"), dpr, btn: el.querySelector("button"), math: el.querySelector(".lotus-math"), o: 0, p: 0, spin: kind * .4, pick: 0, open: false, since: 0 };
  });
  document.body.append(layer);

  // wide screens: two in the water on each side of the page. Narrow ones: a row under the buttons
  function place() {
    const w = document.documentElement.clientWidth, hz = pond.getBoundingClientRect().top + scrollY, side = (w - 632) / 2, wide = w >= 1100;
    const row = (document.querySelector(".work-head") || links).getBoundingClientRect().top + scrollY - 58;
    F.forEach((f, i) => {
      let x, y, s = 1;
      // closed, a lotus is the size of the lilies around it; only an open one grows, slowly, to show its math
      if (wide) { x = [side * .3, side * .5, w - side * .55, w - side * .26][i]; y = hz + [165, 352, 215, 384][i]; s = clamp(side / 380, .72, 1.12) * .42; }
      else { x = w / 2 + (i - 1.5) * Math.min(w * .235, 170); y = row + [4, 16, -6, 10][i]; s = w < 640 ? .3 : .36; }
      if (f.open) { s = wide ? clamp(side / 380, .72, 1.12) : w < 640 ? .72 : .85; if (!wide) x = clamp(x, 120 * s, w - 120 * s); }
      f.el.style.setProperty("--inv", (1 / s).toFixed(3));   // the label stays the same size whatever the flower's scale
      f.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      f.el.classList.add("in");
      // keep the math on the screen: slide it in from whichever edge is close
      const mw = f.math.offsetWidth * s, gap = 12;
      f.math.style.setProperty("--dx", (clamp(x, mw / 2 + gap, w - mw / 2 - gap) - x) / s + "px");
    });
    layer.classList.toggle("any", F.some(f => f.open));
    layer.classList.toggle("row", !(document.documentElement.clientWidth >= 1100));
    document.body.classList.toggle("lotus-open", F.some(f => f.open));
  }
  const now = () => performance.now() / 1000;
  function toggle(f, on = !f.open) {
    if (on) F.forEach(g => g !== f && g.open && toggle(g, false));
    f.open = on; f.since = now(); f.still = calm();
    f.el.classList.toggle("open", on); f.btn.setAttribute("aria-expanded", on);
    if (on) layer.classList.add("used");
    if (f.still) { f.o = f.p = on ? 1 : 0; draw(f, 2.3); }
    place(); kick();
  }
  F.forEach(f => f.btn.addEventListener("click", e => { e.stopPropagation(); toggle(f); }));
  document.addEventListener("click", () => F.forEach(f => f.open && toggle(f, false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") F.forEach(f => { if (f.open) { toggle(f, false); f.btn.focus(); } }); });

  // opening follows the logistic curve shown on the third flower; nothing is drawn again once all four are shut
  const S = p => 1 / (1 + Math.exp(-9 * (p - .5))), logistic = p => (S(p) - S(0)) / (S(1) - S(0));
  let raf = 0, last = 0;
  function tick() {
    const t = now(), dt = Math.min(.08, t - last); raf = 0;
    if (dt < .03) { raf = requestAnimationFrame(tick); return; }   // 30 frames a second is plenty
    last = t;
    let busy = false;
    for (const f of F) {
      if (!f.open && f.p <= 0) continue;
      if (f.open && f.kind === 2 && t - f.since > 3) f.p = 1 - .62 * (.5 - .5 * Math.cos((t - f.since - 3) * .9));   // keeps closing and opening
      else f.p = clamp(f.p + (f.open ? dt / 2.8 : -dt / 2.2), 0, 1);
      f.o = logistic(f.p);
      if (f.open && f.kind) f.spin += dt * .08 * f.o;
      draw(f, t); busy = busy || (f.open ? f.kind > 0 || t - f.since < 6 : f.p > 0);   // the curve holds still once it is traced
    }
    if (busy) raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf && !calm()) { last = now(); raf = requestAnimationFrame(tick); } }

  F.forEach(f => draw(f, 0));
  place(); setTimeout(place, 750); setTimeout(() => { place(); if (window.placeNotes) window.placeNotes(); }, 1600); addEventListener("load", place); addEventListener("resize", place);
  if (window.placeNotes) window.placeNotes();
  /* ---------- more water lilies, white and pink ----------
     Painted once with the same brush as the lotuses (a shut flower, a little open, each turned its own way) and
     shrunk onto their own pads among the lily clusters, so the four lotuses read as part of the pond. */
  const lil = document.createElement("div");
  lil.className = "lilies"; lil.setAttribute("aria-hidden", "true");
  const big = document.createElement("canvas"), dprL = Math.min(2, devicePixelRatio || 1);
  big.width = big.height = SIZE * dprL;
  // [x as a share of the side gutter (negative: from the right edge), y below the waterline, size, palette, opening]
  const WIDE = [[.12, 120, .34, WHITE, .1], [.32, 215, .3, PINK, .04], [.2, 300, .38, ROSE, .12], [.42, 560, .3, WHITE, 0], [.08, 470, .36, PINK, .15], [.28, 610, .32, WHITE, .08],
    [-.12, 150, .32, PINK, .06], [-.24, 250, .36, WHITE, .14], [-.18, 330, .3, ROSE, 0], [-.38, 560, .32, WHITE, .1], [-.3, 500, .38, PINK, .12], [-.2, 90, .28, WHITE, .05]];
  const NARROW = [[.05, 0, .22, WHITE, .1], [.95, 6, .2, PINK, .04], [.04, 92, .24, PINK, .14], [.96, 98, .22, WHITE, 0]];
  const LS = WIDE.concat(NARROW).map(([fx, dy, sz, pal, o], i) => {
    const f = { cx: big.getContext("2d"), dpr: dprL, pal, o, kind: -1, spin: i * 1.7, pick: -1 };
    draw(f, i * .7);
    const el = document.createElement("div"), cv = document.createElement("canvas"), px = Math.round(SIZE * sz);
    el.className = "lily" + (i >= WIDE.length ? " narrow" : " wide"); el.style.setProperty("--b", (i % 5) * -1.3 + "s");
    cv.width = cv.height = Math.round(px * dprL); cv.style.width = cv.style.height = px + "px";
    cv.getContext("2d").drawImage(big, 0, 0, cv.width, cv.height);
    el.innerHTML = `<img class="pad" src="assets/img/pad.webp?v=1" alt="" style="width:${Math.round(156 * sz)}px;left:${Math.round(-78 * sz)}px;top:${Math.round(-4 * sz)}px">`;
    cv.style.left = Math.round(-CX * sz) + "px"; cv.style.top = Math.round(-CY * sz) + "px";
    el.append(cv); lil.append(el);
    return { el, fx, dy, narrow: i >= WIDE.length };
  });
  layer.before(lil);
  function placeLilies() {
    const w = document.documentElement.clientWidth, hz = pond.getBoundingClientRect().top + scrollY, side = (w - 632) / 2, wide = w >= 1100;
    const row = (document.querySelector(".work-head") || links).getBoundingClientRect().top + scrollY - 58;
    for (const L of LS) {
      L.el.hidden = L.narrow === wide;
      if (L.el.hidden) continue;
      const x = L.narrow ? L.fx * w : L.fx >= 0 ? side * L.fx : w + side * L.fx, y = L.narrow ? row + L.dy : hz + L.dy;
      L.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }
  placeLilies(); setTimeout(placeLilies, 750); setTimeout(placeLilies, 1600); addEventListener("load", placeLilies); addEventListener("resize", placeLilies);

  const q = /[?&]lotus=([0-3])/.exec(location.search);
  if (q) setTimeout(() => toggle(F[+q[1]], true), 1800);
})();
