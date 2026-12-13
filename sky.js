/* The homepage night sky. Real stars (sky-data.js: Yale Bright Star Catalog,
   mag <= 5.8, with real colors and constellations) on a sky that slowly turns,
   plus the Milky Way along the galactic plane and shooting stars.
   Flipping the light switch dims the stars, like light pollution. */
(() => {
  const stars = window.SKY_STARS, lines = window.SKY_LINES;
  if (!stars || !document.body.classList.contains("sky")) return;

  const LAT = 28;                 // a generic mid-latitude view, not any one town
  const TURN = .35;               // degrees of sky rotation per second
  const R = Math.PI / 180;
  const calm = () => document.documentElement.classList.contains("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cv = document.createElement("canvas");
  cv.className = "sky-canvas"; cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const ctx = cv.getContext("2d");
  const low = document.createElement("canvas"), lctx = low.getContext("2d");
  const soft = document.createElement("canvas"), sctx = soft.getContext("2d");

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());

  // Milky Way: points along the galactic plane, converted once to RA/Dec
  const T = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
  const milky = [];
  for (let i = 0; i < 3000; i++) {
    let l = rnd() * 360; if (rnd() < .45) l = gauss() * 50;
    const b = gauss() * (4 + 3 * rnd()) * R; l *= R;
    const g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
    const e = [0, 1, 2].map(j => T[0][j] * g[0] + T[1][j] * g[1] + T[2][j] * g[2]);
    const near = Math.exp(-((((l / R + 540) % 360) - 180) ** 2) / (2 * 70 ** 2));
    milky.push([Math.atan2(e[1], e[0]) / R, Math.asin(e[2]) / R, .5 + near]);
  }

  const tint = bv => bv < 0 ? [176, 196, 255] : bv < .4 ? [214, 226, 255] : bv < .8 ? [255, 250, 240] : bv < 1.2 ? [255, 232, 204] : [255, 210, 168];
  const look = stars.map(([, , m, bv]) => ({
    r: Math.max(.4, 2.2 - .36 * m), a: Math.min(1, Math.max(.28, 1.2 - .15 * m)), c: tint(bv),
    w: .6 + rnd() * 1.8, p: rnd() * 6.28, tw: m > 3 ? .45 : .25,
  }));

  let W, H, dpr, k, cx, cy, basis, horizonY;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    low.width = soft.width = Math.ceil(W / 4); low.height = soft.height = Math.ceil(H / 4);
    const half = (W > H ? 60 : 47.5) * R;
    k = (W / 2) / (2 * Math.tan(half / 2));
    const halfV = 2 * Math.atan((H / 2) / k / 2) / R;
    const alt0 = Math.max(22, Math.min(70, halfV - 4)) * R;
    basis = { f: [0, -Math.cos(alt0), Math.sin(alt0)], r: [-1, 0, 0], u: [0, Math.sin(alt0), Math.cos(alt0)] };
    cx = W / 2; cy = H / 2;
    horizonY = cy + k * 2 * Math.sin(alt0) / (1 + Math.cos(alt0));
  }

  let lst = rnd() * 360;
  const sφ = Math.sin(LAT * R), cφ = Math.cos(LAT * R);
  function project(ra, dec) {
    const h = (lst - ra) * R, d = dec * R, sd = Math.sin(d), cd = Math.cos(d), ch = Math.cos(h);
    const U = sφ * sd + cφ * cd * ch; if (U < -0.02) return null;            // below the horizon
    const E = -cd * Math.sin(h), N = cφ * sd - sφ * cd * ch, { f, r, u } = basis;
    const z = N * f[1] + U * f[2]; if (z < -0.2) return null;
    const x = E * r[0], y = N * u[1] + U * u[2], s = 2 / (1 + z);
    const X = cx + k * x * s, Y = cy - k * y * s;
    if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) return null;
    return [X, Y, U];
  }

  const meteors = []; let nextMeteor = performance.now() + 1500;
  function spawn(t) {
    const a = (rnd() < .5 ? 200 + rnd() * 35 : 305 + rnd() * 35) * R;     // down-left or down-right
    meteors.push({ x: W * (.1 + .8 * rnd()), y: H * (.03 + .4 * rnd()), dx: Math.cos(a), dy: -Math.sin(a), t0: t, dur: 700 + rnd() * 600, len: 120 + rnd() * 170, b: .6 + .4 * rnd() });
  }

  let dim = document.body.classList.contains("lights-on") ? .35 : 1, last = performance.now();
  function frame(t) {
    const still = calm();
    if (!still) lst = (lst + TURN * Math.min(100, t - last) / 1000) % 360;
    last = t;
    dim += ((document.body.classList.contains("lights-on") ? .35 : 1) - dim) * .06;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);

    // Milky Way: dots at quarter size, blurred small, then scaled up
    lctx.clearRect(0, 0, low.width, low.height);
    for (const [ra, dec, w] of milky) { const q = project(ra, dec); if (!q) continue; lctx.fillStyle = `rgba(205,200,235,${.05 * w})`; lctx.beginPath(); lctx.arc(q[0] / 4, q[1] / 4, (7 + 5 * w) / 4, 0, 6.29); lctx.fill(); }
    sctx.clearRect(0, 0, soft.width, soft.height); sctx.filter = "blur(3px)"; sctx.drawImage(low, 0, 0); sctx.filter = "none";
    ctx.globalAlpha = dim; ctx.drawImage(soft, 0, 0, cv.width, cv.height); ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // faint constellation lines
    ctx.strokeStyle = `rgba(220,225,255,${.035 * dim})`; ctx.lineWidth = .6; ctx.beginPath();
    for (const seg of lines) { let prev = project(seg[0], seg[1]); for (let i = 2; i < seg.length; i += 2) { const q = project(seg[i], seg[i + 1]); if (prev && q) { ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); } prev = q; } }
    ctx.stroke();

    // stars
    const s = t / 1000;
    for (let i = 0; i < stars.length; i++) {
      const q = project(stars[i][0], stars[i][1]); if (!q) continue;
      const o = look[i], lowAlt = Math.min(1, .35 + q[2] * 3);
      const tw = still ? 1 : 1 - o.tw * (.5 + .5 * Math.sin(s * o.w + o.p));
      const a = o.a * tw * lowAlt * dim, [r, g, b] = o.c;
      if (o.r > 1.4) { ctx.fillStyle = `rgba(${r},${g},${b},${a * .14})`; ctx.beginPath(); ctx.arc(q[0], q[1], o.r * 3.2, 0, 6.29); ctx.fill(); }
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`; ctx.beginPath(); ctx.arc(q[0], q[1], o.r, 0, 6.29); ctx.fill();
    }

    // soft glow at the horizon
    const hy = horizonY, grd = ctx.createLinearGradient(0, hy - 160, 0, hy + 80);
    grd.addColorStop(0, "rgba(255,190,140,0)"); grd.addColorStop(.67, `rgba(255,190,140,${.05 * (2 - dim)})`); grd.addColorStop(1, "rgba(255,190,140,0)");
    ctx.fillStyle = grd; ctx.fillRect(0, hy - 160, W, 240);

    // shooting stars
    if (!still) {
      if (t > nextMeteor) { spawn(t); if (rnd() < .2) spawn(t + 150); nextMeteor = t + 2500 + rnd() * 4500; }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i], p = (t - m.t0) / m.dur;
        if (p < 0) continue; if (p >= 1) { meteors.splice(i, 1); continue; }
        const fade = Math.sin(Math.PI * p) * m.b * dim;
        const hx = m.x + m.dx * m.len * 2 * p, hy2 = m.y + m.dy * m.len * 2 * p;
        const tx = hx - m.dx * m.len * (.4 + .6 * p), ty = hy2 - m.dy * m.len * (.4 + .6 * p);
        const g = ctx.createLinearGradient(hx, hy2, tx, ty);
        g.addColorStop(0, `rgba(255,255,255,${fade})`); g.addColorStop(.25, `rgba(200,215,255,${fade * .5})`); g.addColorStop(1, "rgba(200,215,255,0)");
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(hx, hy2); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${fade * .25})`; ctx.beginPath(); ctx.arc(hx, hy2, 3.5, 0, 6.29); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${fade})`; ctx.beginPath(); ctx.arc(hx, hy2, 1.2, 0, 6.29); ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }

  addEventListener("resize", size);
  size(); requestAnimationFrame(frame);
})();
