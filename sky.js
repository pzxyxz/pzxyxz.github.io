/* The homepage night sky. Real stars (sky-data.js: Yale Bright Star Catalog,
   mag <= 5.8, with real colors and constellations) on a sky that slowly turns,
   over a painted Milky Way (deep blue sky, diagonal band, warm core, dust lanes,
   dense faint stars), plus shooting stars.
   Flipping the light switch dims the stars, like light pollution. */
(() => {
  const stars = window.SKY_STARS, lines = window.SKY_LINES;
  if (!stars || !document.body.classList.contains("sky")) return;

  const LAT = 28;                 // a generic mid-latitude view, not any one town
  const TURN = .06;               // degrees of sky rotation per second
  const R = Math.PI / 180;
  const calm = () => document.documentElement.classList.contains("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cv = document.createElement("canvas");
  cv.className = "sky-canvas"; cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const bg = document.createElement("canvas"), bctx = bg.getContext("2d");      // the painted Milky Way, drawn once per size
  const ctx = cv.getContext("2d");

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  
  const tint = bv => bv < 0 ? [176, 196, 255] : bv < .4 ? [214, 226, 255] : bv < .8 ? [255, 250, 240] : bv < 1.2 ? [255, 232, 204] : [255, 210, 168];
  const look = stars.map(([, , m, bv]) => ({
    r: Math.max(.4, 2.2 - .36 * m), a: Math.min(1, Math.max(.28, 1.2 - .15 * m)), c: tint(bv),
    w: .6 + rnd() * 1.8, p: rnd() * 6.28, tw: m > 3 ? .45 : .25,
  }));

  let W, H, dpr, k, cx, cy, basis, horizonY;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const half = (W > H ? 60 : 47.5) * R;
    k = (W / 2) / (2 * Math.tan(half / 2));
    const halfV = 2 * Math.atan((H / 2) / k / 2) / R;
    const alt0 = Math.max(22, Math.min(70, halfV - 4)) * R;
    basis = { f: [0, -Math.cos(alt0), Math.sin(alt0)], r: [-1, 0, 0], u: [0, Math.sin(alt0), Math.cos(alt0)] };
    cx = W / 2; cy = H / 2;
    horizonY = cy + k * 2 * Math.sin(alt0) / (1 + Math.cos(alt0));
    paint();
  }

  // ---- the painted Milky Way (static, seeded so it looks the same every visit) ----
  function paint() {
    let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const g = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
    bg.width = W * dpr; bg.height = H * dpr;
    const c = bctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = c.createLinearGradient(0, 0, W * .3, H);
    sky.addColorStop(0, "#03050d"); sky.addColorStop(.5, "#060918"); sky.addColorStop(1, "#040712");
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // band axis: upper left to lower right, like the photo
    const ax = -.05 * W, ay = .08 * H, bx = 1.05 * W, by = ay + Math.min(.7 * H, .45 * W);   // a shallow arc across the top, over the fire
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), px = -dy / L, py = dx / L;
    const bw = Math.min(W, H) * .14;                                  // band half-width
    const at = (t, n) => [ax + dx * t + px * n, ay + dy * t + py * n];
    const dens = Math.max(.25, Math.min(1.4, W * H / 864000));      // fewer clouds on small screens
    const core = t => Math.exp(-((t - .42) ** 2) / (2 * .12 ** 2));    // warm bright core
    // layers are painted small, then blurred once while scaling up
    const tmp = document.createElement("canvas"), q = 4; tmp.width = Math.ceil(W / q); tmp.height = Math.ceil(H / q);
    const t2 = tmp.getContext("2d");
    const layer = (blur, op, fn) => { t2.clearRect(0, 0, tmp.width, tmp.height); t2.save(); t2.scale(1 / q, 1 / q); fn(t2); t2.restore();
      c.save(); c.globalCompositeOperation = op; c.filter = `blur(${blur}px)`; c.drawImage(tmp, 0, 0, W, H); c.restore(); };
    // 1. broad blue haze
    layer(18, "lighter", t => { for (let i = 0; i < 1400 * dens; i++) { const u = r(), [x, y] = at(u, g() * bw * 1.1); t.fillStyle = `rgba(55,70,150,${.005 + .006 * core(u)})`; t.beginPath(); t.arc(x, y, 30 + 50 * r(), 0, 6.29); t.fill(); } });
    // 2. brighter cloudy body + warm pink/peach core
    layer(9, "lighter", t => { for (let i = 0; i < 2200 * dens; i++) { const u = r(), k = core(u), [x, y] = at(u, g() * bw * .55);
      const warm = r() < k * .8; t.fillStyle = warm ? (r() < .5 ? `rgba(225,150,185,${.018 + .022 * k})` : `rgba(240,190,160,${.014 + .02 * k})`) : `rgba(130,140,210,${.005 + .006 * k})`;
      t.beginPath(); t.arc(x, y, 8 + 26 * r(), 0, 6.29); t.fill(); } });
    // 3. dark dust lanes, clumpy, slightly off the band's center line
    layer(12, "source-over", t => { for (let lane = 0; lane < 5; lane++) { let n = (lane - 2) * bw * .14, u = .02 + r() * .15;
      while (u < .98) { n += g() * bw * .04; n *= .97; u += .003 + .006 * r(); const [x, y] = at(u, n + g() * bw * .05); t.fillStyle = `rgba(5,8,22,${.07 + .08 * r()})`; t.beginPath(); t.arc(x, y, 6 + 16 * r() * (.4 + core(u)), 0, 6.29); t.fill(); } } });
    // 4. dense faint star field, thicker in the band
    c.filter = "none";
    for (let i = 0; i < Math.round(W * H / 420); i++) {
      let x, y, u; if (r() < .55) { u = r(); [x, y] = at(u, g() * bw * .8); } else { x = r() * W; y = r() * H; u = 0; }
      const m = r(), s = m < .9 ? .35 + .4 * r() : .7 + .7 * r(), a = (m < .9 ? .25 + .35 * r() : .6 + .4 * r());
      const tint = r(); c.fillStyle = tint < .2 ? `rgba(255,225,205,${a})` : tint < .5 ? `rgba(200,215,255,${a})` : `rgba(245,247,255,${a})`;
      c.beginPath(); c.arc(x, y, s, 0, 6.29); c.fill();
      if (m > .985) { c.fillStyle = `rgba(200,215,255,${a * .12})`; c.beginPath(); c.arc(x, y, s * 4, 0, 6.29); c.fill(); }
    }
    // soft vignette
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.hypot(W, H) * .6);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(1,2,6,.6)"); c.fillStyle = v; c.fillRect(0, 0, W, H);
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
    meteors.push({ x: W * (.1 + .8 * rnd()), y: H * (.03 + .3 * rnd()), dx: Math.cos(a), dy: -Math.sin(a), t0: t, dur: 700 + rnd() * 600, len: 90 + rnd() * 130, b: .6 + .4 * rnd() });
  }

  let dim = document.body.classList.contains("lights-on") ? .35 : 1, last = performance.now();
  function frame(t) {
    const still = calm();
    if (!still) lst = (lst + TURN * Math.min(100, t - last) / 1000) % 360;
    last = t;
    dim += ((document.body.classList.contains("lights-on") ? .35 : 1) - dim) * .06;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalAlpha = .45 + .55 * dim; ctx.drawImage(bg, 0, 0); ctx.globalAlpha = 1;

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
