/* Animated MantaRay cover: a see-through manta swimming in open water, whose fins flap with a wave
   running front to back, like the crank-rocker mechanism drives them.
   Any <canvas class="manta-cover"> on the page gets it. Pure canvas, no assets.
   Holds still for reduce-motion, and pauses when it's off screen. */
(() => {
  const canvases = [...document.querySelectorAll("canvas.manta-cover")];
  if (!canvases.length) return;
  const calm = () => document.documentElement.classList.contains("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const YAW = -0.5, PITCH = 0.95;                       // looking down from the front left
  const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
  const view = ([x, y, z]) => { const x1 = x * cy - y * sy, y1 = x * sy + y * cy;
    return [x1, -(z * cp + y1 * sp), y1 * cp - z * sp]; };  // screen x, screen y, depth (bigger = farther)

  /* One continuous blended surface, like a real manta: the pectoral fins are the
     body, thinned out. Planform is a swept diamond; the "hood" is a low dome in the
     middle of the same mesh, and the flap fades in smoothly past the shoulders, so
     there is no seam where fin meets body. */
  const NU = 34, NV = 15, HALF = 1.25;
  const le = a => 0.56 - 0.62 * Math.pow(a, 1.45);      // leading edge, a = |x| / half span
  const te = a => -0.52 + 0.46 * Math.pow(a, 0.85);     // trailing edge
  const smooth = (e0, e1, x) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  const surf = (xn, v, t) => {                          // xn in [-1, 1] across the span, v in [0, 1] front to back
    const a = Math.abs(xn), y = le(a) + v * (te(a) - le(a));
    const dome = Math.max(0, 1 - (xn / 0.34) ** 2 - ((y + 0.02) / 0.5) ** 2);
    const flex = smooth(0.22, 1, a);                     // rigid spine, flexible fins
    const flap = 0.36 * flex * a * Math.sin(t * 2.2 - (le(a) - y) * 2.4 + 0.5);
    return { p: [xn * HALF, y, 0.15 * Math.pow(dome, 1.25) - 0.05 * a * a + flap], dome };
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const LIGHT = (() => { const l = [-0.35, 0.45, 0.82], n = Math.hypot(...l); return l.map(c => c / n); })();

  // drifting specks in the water, seeded so every load looks the same
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const SPECKS = Array.from({ length: 46 }, () => ({ x: rnd(), y: rnd(), r: .4 + rnd() * 1.3, v: .006 + rnd() * .012, ph: rnd() * 6.28, front: rnd() < .18 }));

  function water(ctx, W, H, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2b7f9e"); g.addColorStop(.45, "#145377"); g.addColorStop(1, "#0a2645");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // light from the surface, glowing at the top
    const glow = ctx.createRadialGradient(W * .42, -H * .25, 0, W * .42, -H * .25, H * 1.1);
    glow.addColorStop(0, "rgba(190, 240, 255, .35)"); glow.addColorStop(1, "rgba(190, 240, 255, 0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // soft god rays, slowly swaying
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let k = 0; k < 5; k++) {
      const x = W * (.12 + k * .2) + Math.sin(t * .23 + k * 1.7) * W * .04, w = W * (.05 + (k % 3) * .025), lean = W * .22;
      const a = .05 + .03 * Math.sin(t * .4 + k * 2.1);
      const rg = ctx.createLinearGradient(0, 0, 0, H * .95);
      rg.addColorStop(0, `rgba(200, 245, 255, ${a})`); rg.addColorStop(1, "rgba(200, 245, 255, 0)");
      ctx.fillStyle = rg; ctx.beginPath();
      ctx.moveTo(x - w * .3, 0); ctx.lineTo(x + w * .3, 0); ctx.lineTo(x + lean + w, H); ctx.lineTo(x + lean - w, H); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function specks(ctx, W, H, t, front) {
    for (const s of SPECKS) {
      if (s.front !== front) continue;
      const y = ((s.y - t * s.v) % 1 + 1) % 1, x = s.x + Math.sin(t * .5 + s.ph) * .012;
      const r = s.r * (front ? 1.8 : 1) * Math.max(1, W / 600);
      ctx.fillStyle = `rgba(220, 245, 255, ${front ? .22 : .35 * (1 - y * .5)})`;
      ctx.beginPath(); ctx.arc(x * W, y * H, r, 0, 6.283); ctx.fill();
    }
  }

  function frame(ctx, W, H, t) {
    water(ctx, W, H, t); specks(ctx, W, H, t, false);
    const S = Math.min(W / 3.1, H / 2.05), ox = W * .5 + Math.sin(t * .31) * W * .015, oy = H * .47 + Math.sin(t * .6) * H * .025;
    const P = p => { const v = view(p); return [ox + v[0] * S, oy + v[1] * S, v[2]]; };
    const poly = (pts, fill, stroke, lw = 1) => { ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };

    // tail, from the middle of the trailing edge
    const sway = Math.sin(t * 2.2 - 2.6) * 0.07;
    const tail = [[0, te(0) + 0.02, -0.02], [sway * .4, -0.95, -0.05], [sway, -1.4, -0.08]].map(P);
    ctx.strokeStyle = "#9fc3cc"; ctx.lineWidth = Math.max(1, S * .009); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tail[0][0], tail[0][1]); ctx.quadraticCurveTo(tail[1][0], tail[1][1], tail[2][0], tail[2][1]); ctx.stroke();

    // the electronics inside, seen through the skin
    const box = (cx, cyy, cz, w, l, h) => {
      const v = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]
        .map(([a, b, c]) => P([cx + a * w / 2, cyy + b * l / 2, cz + c * h / 2]));
      return [[1, 2, 6, 5], [0, 1, 5, 4], [3, 0, 4, 7], [2, 3, 7, 6], [4, 5, 6, 7]].map(f => f.map(i => v[i]));
    };
    for (const [faces, top, side] of [[box(-0.13, 0.02, 0.02, 0.1, 0.5, 0.05), "#efe3c4", "#cdbf9c"], [box(0.13, 0.02, 0.02, 0.1, 0.5, 0.05), "#efe3c4", "#cdbf9c"],
                                      [box(0, -0.06, 0.0, 0.08, 0.26, 0.07), "#3a78c2", "#2a5a94"]])
      faces.forEach((f, k) => poly(f, k === 4 ? top : side, "rgba(60, 50, 30, .3)", .7));

    // the skin
    const grid = [];
    for (let i = 0; i <= NU; i++) { grid[i] = []; for (let j = 0; j <= NV; j++) grid[i][j] = surf(-1 + 2 * i / NU, j / NV, t); }
    const quads = [];
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const A = grid[i][j], B = grid[i + 1][j], C = grid[i + 1][j + 1], D = grid[i][j + 1];
      let n = cross(sub(B.p, A.p), sub(D.p, A.p)); const len = Math.hypot(...n) || 1; n = n.map(x => x / len);
      if (n[2] < 0) n = n.map(x => -x);
      const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      const pts = [A, B, C, D].map(q => P(q.p));
      quads.push({ pts, depth: pts.reduce((s, p) => s + p[2], 0) / 4, lit, dome: (A.dome + C.dome) / 2 });
    }
    quads.sort((a, b) => b.depth - a.depth);
    const lw = Math.max(.5, S * .0028);
    for (const q of quads) {
      const L = 40 + q.lit * 32 + q.dome * 8, alpha = 0.88 - q.dome * 0.45;   // the hood is clearer, so you see inside
      poly(q.pts, `hsla(${184 + q.dome * 8}, 42%, ${L}%, ${alpha})`, `hsla(190, 45%, ${q.dome > .05 ? 85 : 30}%, ${q.dome > .05 ? .45 : .4})`, lw);
    }
    // leading edge trim
    ctx.strokeStyle = "#e9b56a"; ctx.lineWidth = Math.max(1, S * .008); ctx.beginPath();
    for (let i = 0; i <= NU; i++) { const p = P(grid[i][0].p); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
    ctx.stroke();
    specks(ctx, W, H, t, true);
  }

  for (const cv of canvases) {
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, visible = true, raf = 0, t0 = performance.now();
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    const tick = now => { raf = 0; frame(ctx, W, H, calm() ? 1.2 : (now - t0) / 1000); if (visible && !calm()) raf = requestAnimationFrame(tick); };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    size(); kick();
    new ResizeObserver(() => { size(); kick(); }).observe(cv);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(cv);
    document.addEventListener("a11y:change", kick);
  }
})();
