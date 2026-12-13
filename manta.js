/* Animated ManTaRay cover: a see-through manta whose fins flap with a wave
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

  const BW = 0.34, SPAN = 1.05, NU = 12, NV = 7;
  const le = u => 0.52 - 0.62 * Math.pow(u, 1.5);       // leading edge (front)
  const te = u => -0.46 + 0.36 * Math.pow(u, 0.75);     // trailing edge (back)
  const wingPt = (side, u, v, t) => {
    const y = le(u) + v * (te(u) - le(u));
    // flap grows toward the tip; the phase follows the chord so a wave runs front to back
    const flap = 0.34 * Math.pow(u, 1.6) * Math.sin(t * 2.2 - (0.52 - y) * 2.2 + 0.4) + 0.06 * u;
    return [side * (BW + u * SPAN), y, flap];
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const LIGHT = (() => { const l = [-0.4, 0.5, 0.75], n = Math.hypot(...l); return l.map(c => c / n); })();

  function frame(ctx, W, H, t) {
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * .5, H * .38, 0, W * .5, H * .5, W * .75);
    g.addColorStop(0, "#24407a"); g.addColorStop(1, "#162a55");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const S = Math.min(W / 3.2, H / 2.15), ox = W * .5, oy = H * .5;
    const P = p => { const v = view(p); return [ox + v[0] * S, oy + v[1] * S, v[2]]; };

    // wings as shaded quads, back to front
    const quads = [];
    for (const side of [-1, 1]) {
      const grid = [];
      for (let i = 0; i <= NU; i++) { grid[i] = []; for (let j = 0; j <= NV; j++) grid[i][j] = wingPt(side, i / NU, j / NV, t); }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
        let n = cross(sub(b, a), sub(d, a)); const len = Math.hypot(...n) || 1; n = n.map(x => x / len * side);
        const lit = Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        const pts = [a, b, c, d].map(P);
        quads.push({ pts, depth: pts.reduce((s, p) => s + p[2], 0) / 4, lit, tip: i / NU, le: j === 0 });
      }
    }
    // body: a wire ellipsoid with the battery pods and electronics inside
    const body = [];
    const E = (a, b) => [BW * 1.08 * Math.cos(a) * Math.sin(b), 0.62 * Math.cos(b), 0.17 * Math.sin(a) * Math.sin(b) + 0.02];
    for (let k = 1; k < 8; k++) { const b = k / 8 * Math.PI, ring = []; for (let s = 0; s <= 24; s++) ring.push(P(E(s / 24 * 2 * Math.PI, b))); body.push(ring); }
    for (let s = 0; s < 12; s++) { const a = s / 12 * 2 * Math.PI, mer = []; for (let k = 0; k <= 16; k++) mer.push(P(E(a, k / 16 * Math.PI))); body.push(mer); }
    const box = (cx, cyy, cz, w, l, h) => {
      const v = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]
        .map(([a, b, c]) => P([cx + a * w / 2, cyy + b * l / 2, cz + c * h / 2]));
      return [[4, 5, 6, 7], [0, 1, 5, 4], [3, 0, 4, 7], [1, 2, 6, 5], [2, 3, 7, 6]].map(f => f.map(i => v[i]));
    };
    const pods = [[box(-0.16, 0.05, 0.05, 0.12, 0.62, 0.06), "#efe3c4", "#cdbf9c"], [box(0.16, 0.0, 0.05, 0.12, 0.62, 0.06), "#efe3c4", "#cdbf9c"],
                  [box(0, -0.04, 0.02, 0.1, 0.32, 0.08), "#3a78c2", "#2a5a94"]];

    const poly = (pts, fill, stroke, lw = 1) => { ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };

    // tail
    const sway = Math.sin(t * 2.2 - 2.6) * 0.06;
    const tail = [[0, -0.55, 0.02], [sway * .4, -0.95, -0.02], [sway, -1.35, -0.06]].map(P);
    ctx.strokeStyle = "rgba(170, 205, 215, .8)"; ctx.lineWidth = Math.max(1, S * .008);
    ctx.beginPath(); ctx.moveTo(tail[0][0], tail[0][1]); ctx.quadraticCurveTo(tail[1][0], tail[1][1], tail[2][0], tail[2][1]); ctx.stroke();

    const bodyDepth = P([0, 0, 0])[2];
    const drawWing = q => { const L = 30 + q.lit * 26 + q.tip * 4;
      poly(q.pts, `hsl(184 42% ${L}%)`, `hsla(190, 40%, 22%, .55)`, Math.max(.6, S * .003));
      if (q.le) { ctx.strokeStyle = "#e9b56a"; ctx.lineWidth = Math.max(1, S * .007); ctx.beginPath(); ctx.moveTo(q.pts[0][0], q.pts[0][1]); ctx.lineTo(q.pts[1][0], q.pts[1][1]); ctx.stroke(); } };
    quads.sort((a, b) => b.depth - a.depth);
    quads.filter(q => q.depth >= bodyDepth).forEach(drawWing);
    for (const [faces, top, side] of pods) faces.forEach((f, k) => poly(f, k ? side : top, "rgba(60, 50, 30, .35)", .8));
    ctx.globalAlpha = .55; for (const line of body) { ctx.beginPath(); line.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = "#b9dbe6"; ctx.lineWidth = Math.max(.6, S * .0035); ctx.stroke(); }
    ctx.globalAlpha = 1;
    quads.filter(q => q.depth < bodyDepth).forEach(drawWing);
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
