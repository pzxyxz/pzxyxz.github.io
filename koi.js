/* ---------- the koi pond (homepage only; site.js calls koiPond(canvas)) ----------
   Bodies   Each koi is painted once, knife stroke by knife stroke, onto a small offscreen canvas and then
            bent along its spine in thin slices, so the paint moves with the fish and drawing stays cheap.
   Swimming The spine follows the path the head took, with a travelling wave on top that grows toward the
            tail. They swim in bursts and glides, and slow down to turn.
   Flocking Boids: keep apart, line up, stay together. On top of that: walls, the text column, food, cursor.
   Cursor   Move slowly over the water and the nearest koi come to look. Rush at them and they bolt.
   Water    Click or drag for rings. A click also scatters food, and nothing matters more than food.
   The leap Click above the waterline and the golden koi jumps out of the painting, over the page, to catch it.
   Reduce motion shows one still frame. `?koi-t=N` freezes the pond N seconds in. */
function koiPond(cv) {
  const ctx = cv.getContext("2d");
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const hidden = () => document.documentElement.classList.contains("contrast");
  let W = 0, H = 0, dpr = 1, colL = 0, colR = 0, hz = 0, clock = 0, last = 0, raf = 0;
  let fish = [], rings = [], food = [], labels = [], leap = null;

  /* ---------- painting a koi ---------- */
  // texture layout: nose at x = X0, tail stalk ends at X0 + BODY, tail fin runs on to TEX_W; the spine is y = MID
  const X0 = 14, BODY = 300, TEX_W = 424, TEX_H = 190, MID = 95, REACH = (TEX_W - X0) / BODY;
  const KINDS = {
    kohaku: { back: [242, 234, 220], side: [206, 200, 204], patch: [212, 62, 38], fin: [248, 240, 230] },
    showa:  { back: [240, 232, 220], side: [196, 192, 200], patch: [206, 56, 34], ink: [30, 32, 52], fin: [236, 230, 226] },
    orange: { back: [238, 122, 44], side: [198, 78, 30], patch: [250, 168, 84], fin: [250, 176, 110] },
    tancho: { back: [244, 238, 228], side: [204, 202, 210], patch: [214, 50, 40], crown: true, fin: [250, 244, 238] },
    gold:   { back: [250, 194, 74], side: [214, 138, 38], patch: [255, 238, 196], fin: [255, 222, 140] },
  };
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  // half-width of the body seen from above, and back / belly depth seen from the side (in body lengths)
  const above = s => s < .3 ? .128 * Math.pow(Math.max(0, 1 - ((.3 - s) / .3) ** 2.3), .55) : lerp(.128, .026, Math.pow((s - .3) / .7, 1.25));
  const back = s => s < .36 ? .135 * Math.pow(Math.max(0, 1 - ((.36 - s) / .36) ** 2), .62) : lerp(.135, .036, Math.pow((s - .36) / .64, 1.15));
  const belly = s => s < .4 ? .125 * Math.pow(Math.max(0, 1 - ((.4 - s) / .4) ** 2.2), .7) : lerp(.125, .036, Math.pow((s - .4) / .6, 1.1));

  // a translucent fan of rays between two edges, from a root; used for every fin
  function fan(c, r, x, y, a0, a1, len, col, notch = 0) {
    const n = 15;
    const L = i => { const u = i / n; return len * (1 - notch * Math.sin(u * Math.PI)) * (.8 + .2 * Math.sin(u * Math.PI)); };
    c.beginPath(); c.moveTo(x, y);
    for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), l = L(i) * (i % 2 ? .965 : 1); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
    c.closePath();
    const g = c.createRadialGradient(x, y, len * .1, x, y, len);
    g.addColorStop(0, rgba(col, .95)); g.addColorStop(.6, rgba(col, .66)); g.addColorStop(1, rgba(col, .34));
    c.fillStyle = g; c.fill();
    for (let i = 0; i <= n; i++) {
      const a = lerp(a0, a1, i / n), l = L(i) * (.82 + r() * .15);
      c.strokeStyle = i % 3 ? rgba([255, 252, 244], .42) : rgba(col.map(v => v * .6), .34); c.lineWidth = 1.1 + r();
      c.beginPath(); c.moveTo(x + Math.cos(a) * len * .12, y + Math.sin(a) * len * .12); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  }
  function paintKoi(kind, seed, profile, gape) {
    const k = KINDS[kind], r = seeded(seed), R = (a, b) => a + r() * (b - a), t = sheet(TEX_W, TEX_H), c = t.getContext("2d", { willReadFrequently: true });
    const top = profile ? back : above, bot = profile ? belly : above, X = s => X0 + s * BODY;
    c.lineCap = "round"; c.lineJoin = "round";
    const body = () => {
      c.beginPath(); c.moveTo(X(0), MID);
      for (let s = 0; s <= 1.0001; s += .02) c.lineTo(X(s), MID - top(s) * BODY);
      c.quadraticCurveTo(X(1.05), MID - 5, X(1.12), MID); c.quadraticCurveTo(X(1.05), MID + 5, X(1), MID + bot(1) * BODY);
      for (let s = 1; s >= -.0001; s -= .02) c.lineTo(X(s), MID + bot(s) * BODY);
      c.closePath();
    };
    // tail: two trailing lobes with a fork between them
    const tx = X(.965), tl = TEX_W - tx - 3;
    fan(c, r, tx, MID, -.56, .02, tl, k.fin, .16); fan(c, r, tx, MID, -.02, .56, tl * (profile ? .96 : 1), k.fin, .16);
    if (profile) {
      // back fin, pelvic and anal fins, swept toward the tail
      c.save(); c.beginPath();
      c.moveTo(X(.3), MID - back(.3) * BODY + 5);
      c.bezierCurveTo(X(.34), MID - 74, X(.42), MID - 76, X(.52), MID - 58);
      c.quadraticCurveTo(X(.66), MID - 46, X(.73), MID - 31); c.lineTo(X(.7), MID - back(.7) * BODY + 5); c.closePath();
      c.fillStyle = rgba(k.fin, .74); c.fill(); c.clip();
      for (let i = 0; i < 17; i++) { const s = .3 + i * .026; c.strokeStyle = i % 3 ? "rgba(255,252,244,.45)" : rgba(k.side, .5); c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(s), MID - 28); c.lineTo(X(s + .06), MID - 80); c.stroke(); }
      c.restore();
      fan(c, r, X(.52), MID + belly(.52) * BODY - 5, .35, 1.15, 40, k.fin); fan(c, r, X(.78), MID + belly(.78) * BODY - 4, .3, 1.1, 32, k.fin);
    }
    // under-painting: light along the back (or down to a pale belly), darker toward the edge so it reads as round
    c.save(); body(); c.clip();
    const g = c.createLinearGradient(0, MID - .135 * BODY, 0, MID + .135 * BODY), white = [255, 250, 240];
    if (profile) { g.addColorStop(0, rgba(k.side)); g.addColorStop(.22, rgba(k.back)); g.addColorStop(.62, rgba(k.back)); g.addColorStop(.86, rgba(white)); g.addColorStop(1, rgba(k.side)); }
    else { g.addColorStop(0, rgba(k.side)); g.addColorStop(.26, rgba(k.back)); g.addColorStop(.5, rgba(white.map((v, i) => (v + k.back[i]) / 2))); g.addColorStop(.74, rgba(k.back)); g.addColorStop(1, rgba(k.side)); }
    c.fillStyle = g; c.fillRect(0, 0, TEX_W, TEX_H);
    // the pattern: ragged islands along the back
    const island = (s, y, len, wid, col) => { c.fillStyle = rgba(col); for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(X(s) + R(-1, 1) * len * .6, y + R(-1, 1) * wid * .55, len * R(.3, .52), wid * R(.35, .6), R(-.5, .5), 0, TAU); c.fill(); } };
    const lift = profile ? -14 : 0;
    if (k.crown) { c.fillStyle = rgba(k.patch); c.beginPath(); c.ellipse(X(.13), MID + (profile ? -20 : 0), 19, profile ? 11 : 17, 0, 0, TAU); c.fill(); }
    else {
      let s = R(.1, .16);
      while (s < .92) { const len = R(20, 38); island(s, MID + lift + R(-9, 9), len, Math.max(8, top(s) * BODY * R(.6, .95)), k.patch); s += len / BODY * 1.5 + R(.07, .13); }
      if (k.ink) for (let i = 0; i < 5; i++) island(R(.2, .88), MID + lift + R(-20, 20), R(7, 16), R(4, 9), k.ink);
    }
    // scales: a net of small overlapping arcs from the gills back
    c.lineWidth = 1;
    for (let i = 0, s = .27; s < .95; s += .026, i++) for (let y = -42; y <= 42; y += 9) {
      const yy = MID + y + (i % 2) * 4.5; c.strokeStyle = `rgba(70,34,40,${.2 * (1 - s * .45)})`;
      c.beginPath(); c.arc(X(s), yy, 5.4, -1.15, 1.15); c.stroke();
      c.strokeStyle = "rgba(255,255,250,.18)"; c.beginPath(); c.arc(X(s) - 1.6, yy, 4.6, -.8, .8); c.stroke();
    }
    // now the knife: short strokes that pick up whatever colour is underneath, so it belongs to the same painting
    const px = c.getImageData(0, 0, TEX_W, TEX_H).data;
    for (let i = 0; i < 430; i++) {
      const s = R(.03, .99), x = X(s), y = MID + R(-1, 1) * .13 * BODY, o = ((y | 0) * TEX_W + (x | 0)) * 4; if (px[o + 3] < 250) continue;
      const j = R(.86, 1.13), l = R(4, 10), a = R(-.28, .28);
      c.strokeStyle = `rgba(${px[o] * j | 0},${px[o + 1] * j | 0},${px[o + 2] * j | 0},.62)`; c.lineWidth = R(2, 4.4); c.lineCap = "butt";
      c.beginPath(); c.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.lineCap = "round";
    if (profile) {
      c.strokeStyle = "rgba(90,40,40,.4)"; c.lineWidth = 2; c.beginPath(); c.arc(X(.13), MID, 28, -.95, 1.05); c.stroke();             // gill cover
      c.fillStyle = "#fbf3dc"; c.beginPath(); c.arc(X(.088), MID - 9, 6.4, 0, TAU); c.fill();
      c.fillStyle = "#141626"; c.beginPath(); c.arc(X(.086), MID - 9, 4.3, 0, TAU); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(X(.081), MID - 11, 1.5, 0, TAU); c.fill();
      if (gape) { c.fillStyle = "#6d2230"; c.beginPath(); c.ellipse(X(.012), MID + 3, 10, 9, 0, 0, TAU); c.fill(); }
    } else {
      // dorsal fin folded along the back, gill covers, and the light catching the spine
      c.fillStyle = rgba(k.side, .55); c.beginPath(); c.moveTo(X(.33), MID); c.quadraticCurveTo(X(.45), MID - 8, X(.68), MID + 1); c.quadraticCurveTo(X(.45), MID + 6, X(.33), MID); c.fill();
      c.strokeStyle = "rgba(255,253,246,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(X(.34), MID - 1); c.quadraticCurveTo(X(.47), MID - 5, X(.66), MID); c.stroke();
      c.strokeStyle = "rgba(90,40,44,.3)"; c.lineWidth = 2;
      for (const q of [-1, 1]) { c.beginPath(); c.moveTo(X(.16), MID + q * 34); c.quadraticCurveTo(X(.225), MID + q * 22, X(.2), MID + q * 9); c.stroke(); }
    }
    c.restore();
    if (!profile) for (const q of [-1, 1]) {                                       // eyes sit out on the edges of the head
      c.fillStyle = "#15182a"; c.beginPath(); c.ellipse(X(.1), MID + q * 25.5, 5, 3.6, q * -.35, 0, TAU); c.fill();
      c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.arc(X(.094), MID + q * 26, 1.3, 0, TAU); c.fill();
    }
    c.strokeStyle = rgba(k.side.map(v => v * .85)); c.lineWidth = 2;                // barbels
    for (const q of profile ? [1] : [-1, 1]) { c.beginPath(); c.moveTo(X(.03), MID + q * 13); c.quadraticCurveTo(X(-.012), MID + q * 20, X(-.02), MID + q * (profile ? 30 : 25)); c.stroke(); }
    return t;
  }
  function paintFin(kind) { const t = sheet(110, 90), c = t.getContext("2d"); c.lineCap = "round"; fan(c, seeded(5), 6, 45, -.44, .44, 100, KINDS[kind].fin); return t; }
  // the shadow is one plain shape, tail and all, filled in a single pass
  function shade(c, pts, L, top, bot, flip = 1) {
    const n = pts.length - 1, A = [], B = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n * REACH, p = pts[i], u = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)], d = Math.hypot(u[0] - o[0], u[1] - o[1]) || 1, nx = -(u[1] - o[1]) / d * flip, ny = (u[0] - o[0]) / d * flip;
      const w = f => (s <= 1 ? f(s) : lerp(.03, .17, (s - 1) / (REACH - 1))) * L;
      A.push([p[0] - nx * w(top), p[1] - ny * w(top)]); B.push([p[0] + nx * w(bot), p[1] + ny * w(bot)]);
    }
    const P = A.concat(B.reverse()); c.beginPath();
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? c.quadraticCurveTo(p[0], p[1], m[0], m[1]) : c.moveTo(m[0], m[1]); });
    c.closePath(); c.fillStyle = "#04122e"; c.fill();
  }
  const looks = {};
  const look = (kind, seed) => looks[kind + seed] || (looks[kind + seed] = (() => { const tex = paintKoi(kind, seed); return { tex, fin: paintFin(kind) }; })());

  // bend a texture along points running nose to tail, one thin slice per segment
  function bend(c, tex, pts, L, flip = 1) {
    const n = pts.length - 1, q = tex.width / TEX_W, k = L / BODY / q, sw = (TEX_W - X0) * q / n;
    for (let i = n - 1; i >= 0; i--) {
      const p = pts[i], b = pts[i + 1], a = Math.atan2(b[1] - p[1], b[0] - p[0]), sx = i ? X0 * q + i * sw : 0, w = i ? sw : sw + X0 * q;
      // each slice runs on under the next one, further where the bend is sharper, so the outside of a curve never gaps
      const z = pts[i + 2], lap = (2.5 + (z ? Math.min(.6, Math.abs(angDiff(a, Math.atan2(z[1] - b[1], z[0] - b[0])))) * 62 : 0)) * q, sl = Math.min(w + lap, tex.width - sx);
      c.save(); c.translate(p[0], p[1]); c.rotate(a); c.scale(k, k * flip);
      c.drawImage(tex, sx, 0, sl, tex.height, i ? 0 : -X0 * q, -MID * q, sl, tex.height);
      c.restore();
    }
  }

  /* ---------- the water ---------- */
  const scene = document.querySelector(".scene");
  const readHorizon = () => { hz = scene && scene.offsetHeight ? scene.getBoundingClientRect().top + scene.offsetHeight * .58 : -1e4; };
  const shore = () => hz + 26;                                                       // where open water starts
  const depth = y => clamp((y - hz) / 340, 0, 1);                                    // 0 at the far shore, 1 close to you
  const size = y => lerp(.5, 1, depth(y)), squash = y => lerp(.34, .74, depth(y));   // so things shrink and rings flatten with distance
  function ring(x, y, s = 1, sp = 34, life = 3) { if (y > shore() - 14 && rings.length < 46) rings.push({ x, y, s, sp, life, t: 0, off: rnd(0, 40) }); }
  const front = (r, n) => 3 + Math.max(0, r.t - n * .27) * r.sp * size(r.y);          // radius of the n-th crest
  function drawRings(c, dt) {
    for (const r of rings) {
      r.t += dt; const u = r.t / r.life, q = squash(r.y); if (u >= 1) continue;
      c.lineCap = "round";
      for (let n = 0; n < 4; n++) {
        if (r.t <= n * .27) continue;
        const rad = front(r, n), a = Math.min(1, r.s * (1 - u) ** 1.6 * (1 - n * .2) / Math.sqrt(1 + rad / 60));
        if (a < .015) continue;
        // broken strokes rather than a drafted circle: light on the crest, dark in the trough behind it
        c.setLineDash([rad * .9 + 6, rad * .16 + 2, rad * .45 + 4, rad * .1 + 2]); c.lineDashOffset = r.off + n * 17;
        c.lineWidth = lerp(2.6, 1, u) * size(r.y); c.strokeStyle = `rgba(214,236,255,${a * .8})`;
        c.beginPath(); c.ellipse(r.x, r.y, rad, rad * q, 0, 0, TAU); c.stroke();
        c.setLineDash([]); c.strokeStyle = `rgba(6,28,78,${a * .42})`;
        const d = Math.max(1, rad - 3.2); c.beginPath(); c.ellipse(r.x, r.y + 1, d, d * q, 0, 0, TAU); c.stroke();
      }
    }
    rings = rings.filter(r => r.t < r.life);
  }

  /* ---------- food ---------- */
  function scatter(x, y) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), d = rnd(4, 40) * size(y);
      food.push({ x, y, h: rnd(16, 40), vh: rnd(20, 70), vx: Math.cos(a) * d * 2, vy: Math.sin(a) * d * 2 * squash(y), t: 0, r: rnd(2.1, 3.1), wet: false, ph: rnd(0, TAU), hue: rnd(-14, 14) });
    }
    if (food.length > 36) food.splice(0, food.length - 36);
  }
  function stepFood(dt) {
    for (const p of food) {
      p.t += dt;
      if (!p.wet) {                                                                // still in the air
        p.vh -= 420 * dt; p.h += p.vh * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.h <= 0) { p.h = 0; p.wet = true; p.y = Math.max(p.y, shore() + 6); p.vx *= .16; p.vy *= .16; ring(p.x, p.y, .5, 22, 1.7); }
        continue;
      }
      p.vx *= 1 - .9 * dt; p.vy *= 1 - .9 * dt;
      for (const r of rings) {                                                     // a passing crest nudges it outward
        const dx = p.x - r.x, dy = (p.y - r.y) / squash(r.y), d = Math.hypot(dx, dy);
        if (d > 6 && Math.abs(d - front(r, 0)) < 9) { const f = 26 * r.s * (1 - r.t / r.life) * dt; p.vx += dx / d * f; p.vy += dy / d * f * .6; }
      }
      p.x += (p.vx + Math.sin(clock * .5 + p.ph) * 1.6) * dt; p.y += (p.vy + Math.cos(clock * .4 + p.ph)) * dt;
    }
    food = food.filter(p => !p.eaten && p.t < 26 && (!p.wet || p.y > shore() - 4));
  }
  function crumb(c, x, y, r, hue, a = 1) {
    c.globalAlpha = a; c.fillStyle = `hsl(${26 + hue},58%,34%)`; c.beginPath(); c.ellipse(x, y, r, r * .8, .4, 0, TAU); c.fill();
    c.fillStyle = `hsl(${36 + hue},80%,68%)`; c.beginPath(); c.ellipse(x - r * .25, y - r * .28, r * .58, r * .36, .4, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  function drawFood(c) {
    for (const p of food) {
      const k = size(p.y), bob = p.wet ? Math.sin(clock * 2.4 + p.ph) * 1.1 : 0, a = clamp((26 - p.t) / 3, 0, 1);
      c.fillStyle = `rgba(4,18,46,${.32 * a})`; c.beginPath(); c.ellipse(p.x + 2, p.y + 4, p.r * 1.2 * k, p.r * .6 * k, 0, 0, TAU); c.fill();
      crumb(c, p.x, p.y - p.h + bob, p.r * k, p.hue, a);
    }
  }

  /* ---------- the koi ---------- */
  const SHOAL = ["gold", "kohaku", "orange", "tancho", "showa", "kohaku", "orange", "kohaku", "tancho"];
  const narrow = () => colL === colR;
  function measure() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const r = (document.querySelector("main") || document.body).getBoundingClientRect();
    colL = r.left - 28; colR = r.right + 28; if (colL < 110) colL = colR = W * .5;    // phones: no margins to keep to
    readHorizon();
  }
  function hatch(i) {
    const side = narrow() ? null : i % 2 ? "r" : "l", kind = SHOAL[i % SHOAL.length], big = kind === "gold";
    const x = !side ? rnd(20, W - 20) : side === "l" ? rnd(20, Math.max(40, colL - 20)) : rnd(Math.min(W - 40, colR + 20), W - 20);
    return { i, side, kind, gold: big, look: look(kind, 11 + i * 7), x, y: rnd(clamp(shore() + 60, 60, H - 120), H - 60), a: rnd(0, TAU), turn: 0, v: rnd(16, 30),
      L0: (W < 700 ? 40 : 72) * (big ? 1.16 : rnd(.74, 1.1)), L: 80, ph: rnd(0, TAU), amp: .05, mode: "glide", left: rnd(0, 2), push: 40, d: rnd(.2, .8), dGoal: rnd(.1, .8),
      fin: rnd(0, TAU), wander: rnd(0, TAU), fear: 0, shy: rnd(.7, 1.25), cross: rnd(14, 60), trail: [], gone: 0 };
  }
  function stock() { measure(); fish = Array.from({ length: narrow() ? 5 : W > 1500 ? 9 : 7 }, (_, i) => hatch(i)); }

  const ptr = { x: -999, y: 0, t: -1e9, v: 0, on: false };
  function startle(x, y, R, force = 1) {
    for (const f of fish) {
      const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy);
      if (d > R || f.gone) continue;
      f.fear = Math.max(f.fear, rnd(.7, 1.2) * force); f.flee = Math.atan2(dy, dx) + rnd(-.45, .45);
      f.mode = "burst"; f.left = rnd(.5, .9); f.push = f.L * lerp(4.2, 2.6, d / R) * force; f.turn += clamp(angDiff(f.a, f.flee) * 2.2, -5, 5); f.dGoal = rnd(.6, .95);
    }
  }
  function step(f, dt) {
    f.L = f.L0 * size(f.y);
    if (f.gone) return;
    const L = f.L;
    f.fear = Math.max(0, f.fear - dt);
    // 1. where it would drift on its own
    f.wander += rnd(-1, 1) * 2.4 * dt + Math.sin(clock * .23 + f.i * 1.7) * .16 * dt;
    let px = Math.cos(f.wander), py = Math.sin(f.wander) * .8;
    // 2. boids: separation, alignment, cohesion
    let ax = 0, ay = 0, mx = 0, my = 0, n = 0;
    for (const g of fish) {
      if (g === f || g.gone) continue;
      const dx = f.x - g.x, dy = f.y - g.y, d = Math.hypot(dx, dy) || 1, near = (L + g.L) * .52;
      if (d < near) { const s = ((near - d) / near) * 3; px += dx / d * s; py += dy / d * s; }
      if (d < L * 3.6) { ax += Math.cos(g.a) * g.v; ay += Math.sin(g.a) * g.v; mx += g.x; my += g.y; n++; }
    }
    if (n) {
      const al = Math.hypot(ax, ay) || 1, cx = mx / n - f.x, cy = my / n - f.y, cd = Math.hypot(cx, cy) || 1;
      px += ax / al * .75; py += ay / al * .75;
      if (cd > L * 1.2) { px += cx / cd * .5; py += cy / cd * .5; }
    }
    // 3. what it cares about most right now: fear, then food, then the cursor
    let goal = null, snack = null; f.chase = false;
    if (f.fear > 0) { px = px * .3 + Math.cos(f.flee) * 3; py = py * .3 + Math.sin(f.flee) * 3; }
    else {
      let best = narrow() ? 460 : 620;
      for (const p of food) if (p.wet && !p.eaten) {
        let d = Math.hypot(p.x - f.x, p.y - f.y); for (const g of fish) if (g !== f && g.snack === p) d += 90;     // they spread out over the crumbs
        if (d < best) { best = d; snack = p; }
      }
      if (snack) goal = snack;
      else if (ptr.on && clock - ptr.t < 4 && ptr.rank && ptr.rank.indexOf(f) > -1) { goal = ptr; f.chase = true; }
    }
    f.snack = snack;
    let hurry = 0;
    if (goal) {
      const hx = f.x, hy = f.y, dx = goal.x - hx, dy = goal.y - hy, d = Math.hypot(dx, dy) || 1;
      if (snack) {
        px = px * .22 + dx / d * 4; py = py * .22 + dy / d * 4; hurry = clamp(d / (L * 1.4), .35, 1.5); f.dGoal = .02;
        if (d < 9 + L * .07) { snack.eaten = true; f.gulp = .35; f.d = Math.min(f.d, .1); ring(hx + Math.cos(f.a) * 4, hy + Math.sin(f.a) * 4, .8, 26, 2.1); }
      } else {                                                                        // curious: come close, then circle it slowly
        const orbit = L * .95, w = d < orbit * 1.8 ? 1.5 : .25, in_ = d > orbit ? clamp((d - orbit) / 60, .3, 2.6) : -1.2, dir = f.i % 2 ? 1 : -1;
        px = px * .4 + dx / d * in_ - dy / d * w * dir; py = py * .4 + dy / d * in_ + dx / d * w * dir; hurry = clamp((d - orbit) / (L * 2), 0, 1); f.dGoal = .08;
      }
    } else if (f.side && !f.fear) {
      // left alone, they keep to the margins so the words stay clear, and now and then one crosses over
      if ((f.cross -= dt) < 0) { f.cross = rnd(35, 90); f.side = f.side === "l" ? "r" : "l"; }
      const keep = Math.min(L, colL * .4);
      if (f.side === "l" && f.x > colL - keep) px -= Math.min(4, (f.x - colL + keep) / 30);
      if (f.side === "r" && f.x < colR + keep) px += Math.min(4, (colR + keep - f.x) / 30);
    }
    // 4. banks
    const m = L * .8 + 16, topY = shore() + L * .35;
    if (f.x < m) px += (m - f.x) / m * 4; if (f.x > W - m) px -= (f.x - W + m) / m * 4;
    if (f.y > H - m) py -= (f.y - H + m) / m * 4;
    const roof = Math.max(topY, m * .5); if (f.y < roof + m && !(snack && snack.y < roof + m)) py += Math.min(6, (roof + m - f.y) / m * 4);
    // turning is limited by the body, tighter when it's working for something
    const want = Math.atan2(py, px), need = angDiff(f.a, want), eager = f.fear > 0 ? 2 : snack ? 1.5 : 1;
    if (!f.fear) f.wander += angDiff(f.wander, want) * Math.min(1, dt * .8);
    const maxTurn = (.55 + f.v / L * 1.5) * eager;
    f.turn += (clamp(need * 2.1 * eager, -maxTurn, maxTurn) - f.turn) * Math.min(1, dt * 3.6 * eager);
    f.a += f.turn * dt;
    // burst and glide; a sharp turn costs speed
    f.left -= dt;
    if (f.left <= 0) {
      if (f.mode === "glide" || hurry > .3) { f.mode = "burst"; f.left = rnd(.7, 1.5); f.push = L * rnd(.55, .95); } else { f.mode = "glide"; f.left = rnd(1.1, 3); }
    }
    if (hurry) { if (f.mode === "glide") f.left = Math.min(f.left, .12); f.push = L * lerp(.5, 1.9, Math.min(1, hurry)) * (Math.abs(need) > 1.1 ? .5 : 1); }
    if (f.mode === "burst") f.v += (f.push - f.v) * Math.min(1, dt * (f.fear > 0 ? 7 : 2)); else f.v -= f.v * .4 * dt;
    if (snack && Math.abs(need) > .9) f.v -= f.v * 1.4 * dt;
    f.v = Math.max(L * .14, f.v);
    const beat = clamp(f.v / L, .15, 4);
    f.amp += ((f.mode === "burst" ? clamp(.075 + beat * .03, 0, .15) : .038) - f.amp) * Math.min(1, dt * 4);
    f.ph += TAU * (f.mode === "burst" ? .8 + beat * 1.05 : .55 + beat * .5) * dt;
    f.fin += TAU * (f.mode === "burst" ? .5 : .85) * dt;
    f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt * lerp(.8, 1, depth(f.y));
    if (f.y < topY) f.y += (topY - f.y) * Math.min(1, dt * 6);                        // never up onto the shore
    // rise and sink; an idle one sometimes comes up to sip the surface
    f.gulp = Math.max(0, (f.gulp || 0) - dt);
    if (!goal && Math.random() < dt * .09) f.dGoal = Math.random() < .35 ? 0 : rnd(.2, .85);
    f.d += (f.dGoal - f.d) * Math.min(1, dt * (goal || f.fear ? 1.8 : .3));
    if (!goal && f.d < .06 && Math.random() < dt * .8) { ring(f.x, f.y, .6, 24, 2.6); f.dGoal = rnd(.3, .85); }
    if (f.chase && f.d < .16 && Math.random() < dt * .5) ring(f.x, f.y, .45, 22, 2);
    // the path of the head, which the body will follow
    const t0 = f.trail[0];
    if (!t0 || Math.hypot(t0[0] - f.x, t0[1] - f.y) > 2) {
      f.trail.unshift([f.x, f.y]);
      let len = 0; for (let i = 1; i < f.trail.length; i++) { len += Math.hypot(f.trail[i][0] - f.trail[i - 1][0], f.trail[i][1] - f.trail[i - 1][1]); if (len > L * 1.6) { f.trail.length = i + 1; break; } }
    }
  }
  const SEG = 22;
  // a koi's skull doesn't bend: ease the curve out of the front, so the turn happens behind the gills
  function skull(pts, upTo = .7) {
    const h = Math.round((pts.length - 1) * upTo);
    for (let k = 0; k < 16; k++) for (let i = 1; i < h; i++) { pts[i][0] = (pts[i - 1][0] + pts[i][0] + pts[i + 1][0]) / 3; pts[i][1] = (pts[i - 1][1] + pts[i][1] + pts[i + 1][1]) / 3; }
    return pts;
  }
  function spine(f) {
    const pts = [], tr = f.trail, A = f.amp * f.L; let j = 0, acc = 0, x = f.x, y = f.y, ux = -Math.cos(f.a), uy = -Math.sin(f.a);
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG * REACH, want = s * f.L;
      while (j < tr.length) { const dx = tr[j][0] - x, dy = tr[j][1] - y, g = Math.hypot(dx, dy); if (acc + g >= want) break; acc += g; x = tr[j][0]; y = tr[j][1]; if (g > .5) { ux = dx / g; uy = dy / g; } j++; }
      if (j < tr.length) { const dx = tr[j][0] - x, dy = tr[j][1] - y, g = Math.hypot(dx, dy); if (g > .5) { ux = dx / g; uy = dy / g; } }
      const bx = x + ux * (want - acc), by = y + uy * (want - acc), wave = A * (.1 + s * s * .95) * Math.sin(f.ph - s * 5) - A * .1 * Math.sin(f.ph);
      pts.push([bx - uy * wave, by + ux * wave]);
    }
    // the trail is a chain of straight steps, so ease the corners out of it
    for (let k = 0; k < 2; k++) for (let i = 1; i < SEG; i++) { pts[i][0] = (pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4; pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4; }
    return skull(pts);
  }
  // each fish is assembled solid on a scratch canvas, then laid into the water at one even transparency
  const pan = document.createElement("canvas"), pc = pan.getContext("2d");
  function drawFish(c, f, faint) {
    const show = faint * (1 - f.gone); if (show < .02) return;
    const pts = spine(f), L = f.L, drop = (7 + (1 - f.d) * 15) * size(f.y);
    c.save(); c.globalAlpha = .34 * show * (1 - f.d * .5); c.translate(drop * .7, drop); shade(c, pts, L, above, above); c.restore();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = L * .42, bx = Math.min(...xs) - pad, by = Math.min(...ys) - pad, bw = Math.ceil((Math.max(...xs) + pad - bx) * dpr), bh = Math.ceil((Math.max(...ys) + pad - by) * dpr), sea = c;
    if (pan.width < bw || pan.height < bh) { pan.width = Math.max(pan.width, bw); pan.height = Math.max(pan.height, bh); }
    c = pc; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bw, bh); c.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr);
    const fin = (s, side, open, len) => {
      const i = Math.round(s / REACH * SEG), p = pts[i], q = pts[i + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]), w = above(s) * L * .8;
      c.save(); c.translate(p[0] - Math.sin(a) * w * side, p[1] + Math.cos(a) * w * side); c.rotate(a + side * open); c.scale(len * L / 104, len * L / 104 * side); c.drawImage(f.look.fin, -6, -45); c.restore();
    };
    // pectorals: tucked when it sprints, sculling when it glides, spread wide when it brakes to turn
    const scull = f.mode === "burst" ? .5 : .95 + .3 * Math.sin(f.fin), brake = clamp(Math.abs(f.turn) * .28, 0, .4);
    fin(.24, 1, scull + brake * (f.turn > 0 ? 1 : .2), .27); fin(.24, -1, scull + brake * (f.turn < 0 ? 1 : .2), .27);
    fin(.62, 1, .5, .13); fin(.62, -1, .5, .13);
    bend(c, f.look.tex, pts, L);
    sea.globalAlpha = show * (1 - f.d * .45);                                        // deeper fish let more water through
    sea.drawImage(pan, 0, 0, bw, bh, bx, by, bw / dpr, bh / dpr); sea.globalAlpha = 1;
  }

  /* ---------- the leap ---------- */
  // drawn on its own canvas in front of everything, so the golden koi really does leave the painting
  let over = null, ox = null, side = null;
  function openFront() {
    if (!over) { over = document.createElement("canvas"); over.className = "koi-leap"; over.setAttribute("aria-hidden", "true"); document.body.append(over); ox = over.getContext("2d"); }
    if (over.width !== W * dpr || over.height !== H * dpr) { over.width = W * dpr; over.height = H * dpr; }
    if (!side) { const shut = paintKoi("gold", 11, true), open = paintKoi("gold", 11, true, true); side = { shut, open, fin: paintFin("gold") }; }
    over.style.display = "block";
  }
  function toss(x, y) {
    if (leap) { food.push({ x, y: shore() + rnd(30, 110), h: shore() + 60 - y, vh: 60, vx: rnd(-20, 20), vy: 0, t: 0, r: 3.6, wet: false, ph: 0, hue: 0 }); return; }
    const g = fish.find(f => f.gold); if (!g) return;
    openFront();
    const water = Math.min(H - 50, shore() + (narrow() ? 60 : 84)), dir = x > W / 2 ? -1 : 1;     // jump toward the middle of the page
    // solve the throw backwards: the crumb is caught just past the top of the arc
    const rise = Math.max(70, water - y), up = clamp(.5 + rise / 1150, .58, 1), G = 2 * rise / (up * up), reach = clamp(rise * .45, 95, 210);
    const x0 = clamp(x - dir * reach, 30, W - 30), vx = (x - x0) / up;
    leap = { x, y, dir, water, up, G, vx, x0, t: -.95, L: Math.min(clamp(W * .066, 62, 100), Math.max(50, rise * .34)), drops: [], glass: [], page: scrollY, fish: g, ate: false, out: false, inn: false };
  }
  // where the nose is, t seconds after it breaks the surface
  const arc = (l, t) => [l.x0 + l.vx * t, l.water - (l.G * l.up * t - l.G * t * t / 2)];
  function splash(l, x, power) {
    for (let i = 0; i < 26 * power; i++) { const a = -Math.PI / 2 + rnd(-.75, .75), v = rnd(130, 430) * power; l.drops.push({ x: x + rnd(-14, 14), y: l.water, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(1.4, 4.6), t: 0 }); }
    for (let i = 0; i < 3; i++) rings.push({ x: x + rnd(-6, 6), y: l.water, s: 1.7 - i * .3, sp: 92 - i * 22, life: 4.2, t: -i * .12, off: rnd(0, 40) });
  }
  function stepLeap(dt) {
    const l = leap, g = l.fish, was = l.t; l.t += dt; const total = l.up * 2;
    const dy = l.page - scrollY; if (dy) { l.page = scrollY; l.y += dy; l.water += dy; for (const p of l.drops) p.y += dy; }   // the leap belongs to its spot on the page, so it scrolls with it
    // it sinks out of sight, then comes up fast under the crumb
    if (l.t < 0) g.gone = Math.min(1, g.gone + dt * 4);
    if (was < 0 && l.t >= 0) { g.gone = 1; l.out = true; splash(l, l.x0, 1); startle(l.x0, l.water, 170, .7); }
    if (!l.ate && l.t >= l.up) { l.ate = true; for (let i = 0; i < 7; i++) { const a = rnd(0, TAU); l.drops.push({ x: l.x, y: l.y, vx: Math.cos(a) * 90 + l.vx, vy: Math.sin(a) * 90 - 60, r: rnd(1.2, 2.4), t: 0, crumb: true }); }
      for (let i = 0; i < 6; i++) l.glass.push({ x: l.x + rnd(-150, 150), y: l.y + rnd(-60, 120), r: rnd(3, 7), t: -rnd(0, .25), v: rnd(6, 34) }); }
    if (l.out && l.t > 0 && l.t < total && Math.random() < dt * 60) { const p = arc(l, Math.max(0, l.t - rnd(.1, .3))); if (p[1] < l.water) l.drops.push({ x: p[0] + rnd(-9, 9), y: p[1] + rnd(0, 14), vx: l.vx * .5 + rnd(-20, 20), vy: rnd(-30, 60), r: rnd(1, 3), t: 0 }); }
    if (!l.inn && l.t >= total) {
      l.inn = true; const x1 = arc(l, total)[0]; splash(l, x1, 1.25); startle(x1, l.water, 210, .8);
      Object.assign(g, { x: clamp(x1 + l.dir * 40, 30, W - 30), y: l.water + 26, a: l.dir > 0 ? .5 : Math.PI - .5, v: g.L * 1.6, mode: "glide", left: 1.4, d: .9, dGoal: .3, trail: [], fear: 0, turn: 0 });
    }
    if (l.t > total + .32) g.gone = Math.max(0, g.gone - dt * 1.7);
    for (const p of l.drops) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > l.water + 8 && p.vy > 0) { p.dead = true; if (Math.random() < .25) ring(p.x, l.water + rnd(0, 26), .35, 18, 1.2); } }
    l.drops = l.drops.filter(p => !p.dead);
    for (const p of l.glass) { p.t += dt; if (p.t > .4) p.y += p.v * dt; } l.glass = l.glass.filter(p => p.t < 2.2);
    if (l.t > total + 1 && !l.drops.length && !l.glass.length && g.gone === 0) { leap = null; ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, over.width, over.height); over.style.display = "none"; }
  }
  function drawLeap() {
    const l = leap, c = ox, total = l.up * 2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    // the crumb: tossed up, hangs, and falls back to exactly where the mouth will be
    if (!l.ate) { const T = .95 + l.up, u = (l.t + .95) / T; crumb(c, l.x, l.y - 4 * 58 * u * (1 - u), lerp(4, 6.5, u), 0, Math.min(1, u * 8)); }
    // a dark shape rising under the surface just before it breaks
    if (l.t < 0 && l.t > -.5) { const u = 1 + l.t / .5; c.fillStyle = `rgba(4,20,56,${.42 * u})`; c.beginPath(); c.ellipse(l.x0 - l.dir * 26 * (1 - u), l.water + 12, l.L * lerp(.2, .42, u), l.L * .12 * u + 2, 0, 0, TAU); c.fill(); }
    if (l.out && l.t < total + .5) {
      const high = clamp((l.water - arc(l, clamp(l.t - .06, 0, total))[1]) / (l.water - l.y), 0, 1), L = l.L * lerp(1, 1.75, high * high * (3 - 2 * high));   // it grows as it comes toward you
      // walk back along the arc from the nose to lay the body down, with one hard wriggle running through it
      const n = 34, pts = []; let t = l.t, q = arc(l, t), acc = 0;
      for (let i = 0; i <= n; i++) {
        const want = i / n * REACH * L;
        while (acc < want) { const t2 = t - .004, b = arc(l, t2); acc += Math.hypot(b[0] - q[0], b[1] - q[1]); q = b; t = t2; if (t < -3) break; }
        const b = arc(l, t - .01), a = Math.atan2(b[1] - q[1], b[0] - q[0]), s = i / n * REACH, w = L * .075 * (.15 + s * s) * Math.sin(l.t * 17 - s * 4.4);
        pts.push([q[0] - Math.sin(a) * w, q[1] + Math.cos(a) * w]);
      }
      skull(pts, 1);
      // the shadow falls on the page behind it, further away the higher it gets
      c.save(); c.beginPath(); c.rect(0, 0, W, l.water + 3); c.clip();
      c.save(); c.globalAlpha = lerp(.4, .2, high); c.translate(26 * high + 4, 64 * high + 6); shade(c, pts, L, back, belly, -l.dir); c.restore();
      const f = (s, off, len, near) => { const i = Math.round(s / REACH * n), p = pts[i], b = pts[i + 1], a = Math.atan2(b[1] - p[1], b[0] - p[0]); c.save(); c.translate(p[0], p[1]); c.rotate(a); c.scale(1, -l.dir); c.translate(0, L * .055); c.rotate(off + Math.sin(l.t * 19) * .22); c.scale(len * L / 104, len * L / 104); c.globalAlpha = near ? 1 : .6; c.drawImage(side.fin, -6, -45); c.restore(); };
      f(.25, .95, .26, false);
      bend(c, l.t > l.up - .22 && l.t < l.up + .03 ? side.open : side.shut, pts, L, -l.dir);
      f(.27, .7, .28, true);
      c.restore();
    }
    for (const p of l.drops) {
      if (p.crumb) { crumb(c, p.x, p.y, p.r, 0); continue; }
      const v = Math.hypot(p.vx, p.vy), a = Math.atan2(p.vy, p.vx), e = clamp(v / 260, 1, 2);
      c.fillStyle = "rgba(196,226,250,.85)"; c.beginPath(); c.ellipse(p.x, p.y, p.r * e, p.r / Math.sqrt(e), a, 0, TAU); c.fill();
      c.fillStyle = "rgba(255,255,255,.95)"; c.beginPath(); c.arc(p.x - p.r * .3, p.y - p.r * .35, p.r * .34, 0, TAU); c.fill();
    }
    // and a few drops land on your side of the glass
    for (const p of l.glass) {
      if (p.t < 0) continue; const k = Math.min(1, p.t / .09), a = Math.min(1, (2.2 - p.t) / .8), r = p.r * k;
      const g = c.createRadialGradient(p.x - r * .3, p.y + r * .4, 0, p.x, p.y, r * 1.15);
      g.addColorStop(0, `rgba(236,248,255,${.62 * a})`); g.addColorStop(.7, `rgba(150,196,240,${.3 * a})`); g.addColorStop(1, `rgba(10,40,96,${.45 * a})`);
      c.fillStyle = g; c.beginPath(); c.ellipse(p.x, p.y, r, r * 1.12, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,255,255,${.9 * a})`; c.beginPath(); c.arc(p.x - r * .35, p.y - r * .42, r * .2, 0, TAU); c.fill();
    }
  }

  /* ---------- little equations next to what just happened ---------- */
  const RIPPLE_NOTES = [["ω² = gk + γk³/ρ", "gravity plus surface tension"], ["A ∝ 1/√r", "same energy, wider ring"], ["c_g = c/2", "deep water waves"]];
  let noteN = 0, noteAt = -99;
  function note(x, y, lines, life = 3.6) { if (narrow()) return; labels.push({ x, y, lines, t: 0, life }); if (labels.length > 2) labels.shift(); noteAt = clock; }
  function drawLabels(c, dt) {
    c.save(); c.textBaseline = "top";
    for (const l of labels) {
      l.t += dt; const a = Math.min(1, l.t / .35) * Math.min(1, (l.life - l.t) / .9); if (a <= 0) continue;
      l.lines.forEach((txt, i) => {
        c.font = `italic 500 ${i ? 16 : 20}px "Cormorant Garamond", serif`;
        const w = c.measureText(txt).width, n = Math.floor(txt.length * clamp((l.t - i * .25) / .6, 0, 1));
        if (n > 0) { c.fillStyle = `rgba(246,241,228,${a * (i ? .75 : .95)})`; c.fillText(txt.slice(0, n), Math.max(12, Math.min(W - w - 12, l.x)), l.y + i * 19); }
      });
    }
    c.restore(); labels = labels.filter(l => l.t < l.life);
  }

  /* ---------- the loop ---------- */
  function advance(dt) {
    clock += dt;
    if (ptr.on) { const near = fish.filter(f => !f.gone).map(f => [Math.hypot(f.x - ptr.x, f.y - ptr.y), f]).filter(e => e[0] < (narrow() ? 300 : 520)).sort((a, b) => a[0] - b[0]); ptr.rank = near.slice(0, 4).map(e => e[1]); }
    stepFood(dt); for (const f of fish) step(f, dt); if (leap) stepLeap(dt);
  }
  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    fish.slice().sort((a, b) => b.d - a.d).forEach(f => drawFish(ctx, f, narrow() ? (f.snack || f.chase ? .78 : .5) : 1));   // on phones they pass behind the words, so they're fainter
    drawRings(ctx, dt); drawFood(ctx); drawLabels(ctx, dt); if (leap) drawLeap();
  }
  function tick(now) {
    const dt = clamp((now - last) / 1000 || 0, 0, .05); last = now; readHorizon();
    if (!hidden()) { advance(dt); draw(dt); }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    cancelAnimationFrame(raf);
    if (still()) { food = []; rings = []; labels = []; if (leap) { leap.fish.gone = 0; leap = null; over.style.display = "none"; } draw(0); return; }
    last = performance.now(); raf = requestAnimationFrame(tick);
  }
  stock();
  for (let i = 0; i < 180; i++) advance(1 / 30);                                      // already mid-swim when the page appears
  start();

  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { const w = W; measure(); if (Math.abs(W - w) > 80 && !leap) stock(); if (still()) draw(0); }, 150); });
  document.addEventListener("a11y:change", start);

  /* ---------- hands ---------- */
  const THINGS = "a, button, input, textarea, select, label, summary, dialog, video, img, .card, .shelf, .a11y-panel, header, p, li, h1, h2, h3, td, th, figure, [contenteditable]";
  const free = e => !still() && !hidden() && !(e.target.closest && e.target.closest(THINGS));
  let trailAt = null;
  addEventListener("pointermove", e => {
    if (still() || hidden()) return;
    const now = performance.now(), dtm = Math.max(8, now - (ptr.ms || 0)), d = Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y);
    ptr.v = dtm > 200 ? 0 : lerp(ptr.v, d / dtm * 1000, .4); ptr.ms = now;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = clock; ptr.on = e.clientY > shore() && ptr.v < 1500;
    if (e.clientY <= shore()) { trailAt = null; return; }
    if (ptr.v > 1500 && clock - (ptr.boo || -9) > .5) { ptr.boo = clock; startle(ptr.x, ptr.y, 230); if (clock - noteAt > 14 && fish.some(f => f.fear > 0)) note(ptr.x + 30, ptr.y + 18, ["J = Δp = mΔv", "so they bolt"]); }
    // a wake: small rings as the cursor trails across, stronger while dragging
    const drag = e.buttons & 1;
    if (!trailAt) trailAt = [ptr.x, ptr.y];
    if (Math.hypot(ptr.x - trailAt[0], ptr.y - trailAt[1]) > (drag ? 34 : 90)) { trailAt = [ptr.x, ptr.y]; ring(ptr.x, ptr.y, drag ? 1 : .34, drag ? 44 : 26, drag ? 2.8 : 1.7); }
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { ptr.on = false; trailAt = null; });
  document.addEventListener("click", e => {
    if (!free(e) || String(getSelection())) return;
    const x = e.clientX, y = e.clientY;
    if (y < shore()) { toss(x, y); return; }
    ring(x, y, 1.5, 60, 4); ring(x, y, .8, 34, 3.2); scatter(x, y);
    if (clock - noteAt > 9) note(x + 40, y - 10, RIPPLE_NOTES[noteN++ % RIPPLE_NOTES.length]);
  });

  const t = new URLSearchParams(location.search).get("koi-t");
  if (t) { cancelAnimationFrame(raf); for (let i = 0; i < +t * 30; i++) advance(1 / 30); draw(0); }
  return { advance, draw, stop: () => cancelAnimationFrame(raf), toss, scatter };
}
