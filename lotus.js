// The water lilies on the homepage lake: four pink lotuses and a scatter of smaller white and pink ones. Each is a 3D
// flower made of petal surfaces, painted once on a canvas with palette-knife dabs. They only float; nothing to press.
// Loaded after site.js.
(() => {
  const pond = document.querySelector(".pond"), links = document.querySelector(".hero-links");
  if (!document.body.classList.contains("home") || !pond || !links) return;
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
    const { cx, dpr, pal, o, spin } = f, { EDGE, CREAM } = pal;
    const e = lerp(20, 30, o) * RAD, ce = Math.cos(e), se = Math.sin(e), sc = lerp(64, 112, o);
    const cy = lerp(CY + 18, 206, o);
    const P = ([x, y, z]) => [CX + x * sc, cy + (y * se - z * ce) * sc, y * ce + z * se];
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, SIZE, SIZE); cx.lineJoin = cx.lineCap = "round";
    const items = [];
    let id = 0;
    RINGS.forEach((R, r) => {
      for (let i = 0; i < R.n; i++, id++) {
        const pid = id, S = petal(R, (i + R.turn) / R.n * TAU + spin, clamp(o * 1.15 - r * .07, 0, 1)), g = [];
        const W = [];
        for (let a = 0; a <= NU; a++) { g.push([]); W.push([]); for (let b = 0; b <= NV; b++) { const s = S(a / NU, b / NV * 2 - 1); W[a].push(s); g[a].push(P(s)); } }
        for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) {
          const q = [g[a][b], g[a + 1][b], g[a + 1][b + 1], g[a][b + 1]];
          const p0 = W[a][b], p1 = W[a + 1][b], p3 = W[a][b + 1], ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1;
          const light = Math.abs(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nl;
          items.push({ d: (q[0][2] + q[2][2]) / 2, q, pid, a, b, c: shade((a + .5) / NU, (b + .5) / NV * 2 - 1, light, r, pid, a, b, pal) });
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
    for (const it of items) {
      cx.beginPath();
      if (it.q) {
        const [A, B, C, D] = it.q, c = it.c, rgb = v => `rgb(${v.map(x => clamp(x, 0, 255) | 0)})`;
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
      } else if (it.st) {
        cx.moveTo(it.st[0][0], it.st[0][1]); cx.lineTo(it.st[1][0], it.st[1][1]);
        cx.strokeStyle = "#f6c43c"; cx.lineWidth = 2.6; cx.stroke();
      } else if (it.pod) {
        cx.ellipse(it.pod[0], it.pod[1], .15 * sc, .15 * sc * Math.max(.3, se), 0, 0, TAU); cx.fillStyle = "#f2c24a"; cx.fill(); cx.strokeStyle = "rgba(200,120,40,.6)"; cx.lineWidth = 1; cx.stroke();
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
  }

  /* ---------- the four big ones ---------- */
  const layer = document.createElement("div");
  layer.className = "lotuses"; layer.setAttribute("aria-hidden", "true");
  const F = [0, 1, 2, 3].map(i => {
    const el = document.createElement("div");
    el.className = "lotus-spot";
    el.innerHTML = `<span class="lotus-box"></span><div class="float"><img class="pad" src="assets/img/pad.webp?v=1" alt=""><canvas></canvas></div>`;
    layer.append(el);
    const cv = el.querySelector("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = cv.height = SIZE * dpr;
    draw({ cx: cv.getContext("2d"), dpr, pal: PINK, o: 0, spin: i * .4 }, 0);
    return el;
  });
  document.body.append(layer);

  // wide screens: two in the water on each side of the page. Narrow ones: a row under the buttons
  function place() {
    const w = document.documentElement.clientWidth, hz = pond.getBoundingClientRect().top + scrollY, side = (w - 632) / 2, wide = w >= 1100;
    const row = (document.querySelector(".work-head") || links).getBoundingClientRect().top + scrollY - 58;
    F.forEach((el, i) => {
      let x, y, s;
      if (wide) { x = [side * .24, side * .4, w - side * .42, w - side * .2][i]; y = hz + [165, 352, 215, 384][i]; s = clamp(side / 380, .72, 1.12) * .42; }
      else { x = w * [.08, .2, .8, .92][i]; y = row + [4, 18, -4, 14][i]; s = w < 640 ? .3 : .36; }
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      el.classList.add("in");
    });
  }
  place(); setTimeout(place, 750); setTimeout(() => { place(); if (window.placeNotes) window.placeNotes(); }, 1600); addEventListener("load", place); addEventListener("resize", place);
  if (window.placeNotes) window.placeNotes();
  /* ---------- more water lilies, white and pink ----------
     Painted once with the same brush as the lotuses (a shut flower, a little open, each turned its own way) and
     shrunk onto their own pads among the lily clusters, so the four big ones read as part of the pond. */
  const lil = document.createElement("div");
  lil.className = "lilies"; lil.setAttribute("aria-hidden", "true");
  const big = document.createElement("canvas"), dprL = Math.min(2, devicePixelRatio || 1);
  big.width = big.height = SIZE * dprL;
  // [x as a share of the side gutter (negative: from the right edge), y below the waterline, size, palette, opening]
  const WIDE = [[.12, 120, .34, WHITE, .1], [.2, 215, .3, PINK, .04], [.2, 300, .38, ROSE, .12], [.16, 560, .3, WHITE, 0], [.08, 470, .36, PINK, .15], [.26, 640, .32, WHITE, .08],
    [-.12, 150, .32, PINK, .06], [-.16, 250, .36, WHITE, .14], [-.18, 330, .3, ROSE, 0], [-.18, 580, .32, WHITE, .1], [-.3, 500, .38, PINK, .12], [-.2, 90, .28, WHITE, .05]];
  const NARROW = [[.02, 100, .22, PINK, .14], [.98, 108, .2, WHITE, 0]];
  const LS = WIDE.concat(NARROW).map(([fx, dy, sz, pal, o], i) => {
    const f = { cx: big.getContext("2d"), dpr: dprL, pal, o, spin: i * 1.7 };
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
})();
