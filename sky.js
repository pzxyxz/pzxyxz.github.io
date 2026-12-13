/* The homepage night sky: the real sky over New Brunswick, NJ, right now.
   Stars come from sky-data.js (Yale Bright Star Catalog, mag <= 5.8), placed by
   the visitor's clock, looking south. The Milky Way follows the galactic plane.
   Flipping the light switch dims the stars, like real light pollution. */
(() => {
  const stars = window.SKY_STARS, lines = window.SKY_LINES;
  if (!stars || !document.body.classList.contains("sky")) return;

  const LAT = 40.50, LON = -74.45;            // Rutgers–New Brunswick
  const R = Math.PI / 180;
  const calm = () => document.documentElement.classList.contains("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cv = document.createElement("canvas");
  cv.className = "sky-canvas"; cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const ctx = cv.getContext("2d");
  const mw = document.createElement("canvas"), mctx = mw.getContext("2d");
  const low = document.createElement("canvas"), lctx = low.getContext("2d");

  // galactic plane points (for the Milky Way), converted once to RA/Dec
  const T = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const milky = [];
  for (let i = 0; i < 4200; i++) {
    let l = rnd() * 360; if (rnd() < .45) l = gauss() * 50;           // brighter toward the galactic center
    const b = gauss() * (4 + 3 * rnd()) * R; l *= R;
    const g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
    const e = [0, 1, 2].map(j => T[0][j] * g[0] + T[1][j] * g[1] + T[2][j] * g[2]);
    const near = Math.exp(-((((l / R + 540) % 360) - 180) ** 2) / (2 * 70 ** 2));   // 1 near the center
    milky.push([Math.atan2(e[1], e[0]) / R, Math.asin(e[2]) / R, .5 + near]);
  }

  // per-star look: size, color, twinkle
  const tint = bv => bv < 0 ? [176, 196, 255] : bv < .4 ? [214, 226, 255] : bv < .8 ? [255, 250, 240] : bv < 1.2 ? [255, 232, 204] : [255, 210, 168];
  const look = stars.map(([, , m, bv]) => ({
    r: Math.max(.4, 2.2 - .36 * m), a: Math.min(1, Math.max(.28, 1.2 - .15 * m)), c: tint(bv),
    w: .6 + rnd() * 1.8, p: rnd() * 6.28, tw: m > 3 ? .45 : .25,
  }));

  let W, H, dpr, k, cx, cy, basis, horizonY, placed = [], placedLines = [], lastPlace = 0;

  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = mw.width = W * dpr; cv.height = mw.height = H * dpr;
    // field of view: ~120° across on wide screens, ~95° on phones
    const half = (W > H ? 60 : 47.5) * R;
    k = (W / 2) / (2 * Math.tan(half / 2));
    const halfV = 2 * Math.atan((H / 2) / k / 2) / R;
    const alt0 = Math.max(22, Math.min(70, halfV - 4)) * R;   // horizon sits just above the bottom edge
    const f = [0, -Math.cos(alt0), Math.sin(alt0)], r = [-1, 0, 0], u = [0, Math.sin(alt0), Math.cos(alt0)];
    basis = { f, r, u }; cx = W / 2; cy = H / 2;
    horizonY = cy + k * 2 * Math.sin(alt0) / (1 + Math.cos(alt0));
    place(true);
  }

  // RA/Dec → screen, for the current sidereal time
  let lst = 0;
  function project(ra, dec) {
    const H_ = (lst - ra) * R, d = dec * R, φ = LAT * R;
    const E = -Math.cos(d) * Math.sin(H_), N = Math.cos(φ) * Math.sin(d) - Math.sin(φ) * Math.cos(d) * Math.cos(H_), U = Math.sin(φ) * Math.sin(d) + Math.cos(φ) * Math.cos(d) * Math.cos(H_);
    if (U < -0.02) return null;  // below the horizon
    const { f, r, u } = basis, p = [E, N, U];
    const z = p[0] * f[0] + p[1] * f[1] + p[2] * f[2]; if (z < -0.2) return null;
    const x = p[0] * r[0] + p[1] * r[1] + p[2] * r[2], y = p[0] * u[0] + p[1] * u[1] + p[2] * u[2];
    const s = 2 / (1 + z), X = cx + k * x * s, Y = cy - k * y * s;
    if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) return null;
    return [X, Y, U];
  }

  function place(force) {
    const now = Date.now();
    if (!force && now - lastPlace < 30000) return;
    lastPlace = now;
    const jd = now / 86400000 + 2440587.5;
    lst = ((280.46061837 + 360.98564736629 * (jd - 2451545) + LON) % 360 + 360) % 360;
    placed = [];
    stars.forEach((s, i) => { const q = project(s[0], s[1]); if (q) placed.push([q[0], q[1], q[2], look[i]]); });
    placedLines = lines.map(seg => { const pts = []; for (let i = 0; i < seg.length; i += 2) pts.push(project(seg[i], seg[i + 1])); return pts; });
    // Milky Way: soft dust drawn small, then blurred once while scaling up (cheap)
    const lw = Math.ceil(W / 4), lh = Math.ceil(H / 4);
    low.width = lw; low.height = lh; lctx.clearRect(0, 0, lw, lh);
    milky.forEach(([ra, dec, w]) => { const q = project(ra, dec); if (!q) return; lctx.fillStyle = `rgba(205,200,235,${.05 * w})`; lctx.beginPath(); lctx.arc(q[0] / 4, q[1] / 4, (7 + 5 * w) / 4, 0, 6.29); lctx.fill(); });
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mw.width, mw.height);
    mctx.filter = `blur(${12 * dpr}px)`; mctx.drawImage(low, 0, 0, mw.width, mw.height); mctx.filter = "none";
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0); mctx.fillStyle = "rgba(235,230,255,.12)";
    milky.forEach(([ra, dec, w], i) => { if (i % 2) return; const q = project(ra, dec); if (!q) return; mctx.globalAlpha = Math.min(1, w); mctx.fillRect(q[0], q[1], .8, .8); });
    mctx.globalAlpha = 1;
  }

  let dim = document.body.classList.contains("lights-on") ? .35 : 1, meteor = null, nextMeteor = performance.now() + 6000;
  function frame(t) {
    place(false);
    dim += ((document.body.classList.contains("lights-on") ? .35 : 1) - dim) * .06;
    const still = calm();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalAlpha = dim; ctx.drawImage(mw, 0, 0); ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // faint constellation lines
    ctx.strokeStyle = `rgba(220,225,255,${.035 * dim})`; ctx.lineWidth = .6; ctx.beginPath();
    placedLines.forEach(pts => { for (let i = 1; i < pts.length; i++) if (pts[i - 1] && pts[i]) { ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); } });
    ctx.stroke();
    // stars
    const s = t / 1000;
    for (const [x, y, up, o] of placed) {
      const low = Math.min(1, .35 + up * 3);                        // dimmer near the horizon
      const tw = still ? 1 : 1 - o.tw * (.5 + .5 * Math.sin(s * o.w + o.p));
      const a = o.a * tw * low * dim, [r, g, b] = o.c;
      if (o.r > 1.4) { ctx.fillStyle = `rgba(${r},${g},${b},${a * .14})`; ctx.beginPath(); ctx.arc(x, y, o.r * 3.2, 0, 6.29); ctx.fill(); }
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`; ctx.beginPath(); ctx.arc(x, y, o.r, 0, 6.29); ctx.fill();
    }
    // horizon: a warm hint of town light, then ground
    const hy = horizonY, grd = ctx.createLinearGradient(0, hy - 160, 0, hy + 80);
    grd.addColorStop(0, "rgba(255,190,140,0)"); grd.addColorStop(.67, `rgba(255,190,140,${.05 * (2 - dim)})`); grd.addColorStop(1, "rgba(255,190,140,0)");
    ctx.fillStyle = grd; ctx.fillRect(0, hy - 160, W, 240);
    // the odd shooting star
    if (!still) {
      if (!meteor && t > nextMeteor) { const a = (200 + rnd() * 40) * R; meteor = { x: W * (.15 + .7 * rnd()), y: H * (.05 + .3 * rnd()), dx: Math.cos(a), dy: -Math.sin(a), t0: t, len: 120 + 120 * rnd() }; }
      if (meteor) {
        const p = (t - meteor.t0) / 900;
        if (p >= 1) { meteor = null; nextMeteor = t + 9000 + rnd() * 14000; }
        else {
          const hx = meteor.x + meteor.dx * meteor.len * 2 * p, hy2 = meteor.y + meteor.dy * meteor.len * 2 * p;
          const g = ctx.createLinearGradient(hx, hy2, hx - meteor.dx * meteor.len, hy2 - meteor.dy * meteor.len);
          g.addColorStop(0, `rgba(255,255,255,${.8 * Math.sin(Math.PI * p) * dim})`); g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx, hy2); ctx.lineTo(hx - meteor.dx * meteor.len, hy2 - meteor.dy * meteor.len); ctx.stroke();
        }
      }
    }
    requestAnimationFrame(frame);
  }

  addEventListener("resize", size);
  size(); requestAnimationFrame(frame);
})();
