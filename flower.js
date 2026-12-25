// Homepage: the logo (a flower of life tube torus) is the sun. Press it and the flower of life is drawn again,
// by hand, on a sheet of paper: first the torus, then the Flower of Life ruler (R. Grant, 11.2.20), whose
// circles mark off whole units along a base line and give whole-number right triangles.
(() => {
  const me = document.querySelector(".home nav .me");
  if (!me) return;
  me.setAttribute("aria-label", "Draw the flower of life");
  me.setAttribute("role", "button");
  // the handwriting (Caveat, SIL Open Font License) is only fetched once someone asks for the drawing
  const font = () => { if (document.fonts && document.fonts.load) document.fonts.load('500 21px Caveat').catch(() => {}); };
  me.addEventListener("pointerenter", font, { once: true });
  me.addEventListener("focus", font, { once: true });

  const TAU = Math.PI * 2, f = n => n.toFixed(1);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5);
  // a pencil circle: not quite round, and the line runs a little past where it began
  const circle = (cx, cy, r) => {
    const a0 = rnd() * TAU, n = 72, wob = r * .006, k = rnd() * 3;
    let d = "";
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * TAU * 1.03, rr = r + wob * Math.sin(a * 2 + k) + wob * .6 * Math.sin(a * 5 - k); d += (i ? "L" : "M") + f(cx + rr * Math.cos(a)) + " " + f(cy + rr * Math.sin(a)); }
    return d;
  };
  const arc = (cx, cy, r, a, b) => { let d = ""; for (let i = 0; i <= 12; i++) { const t = a + (b - a) * i / 12; d += (i ? "L" : "M") + f(cx + r * Math.cos(t)) + " " + f(cy + r * Math.sin(t)); } return d; };
  // a ruled line, bowed a hair
  const line = (x1, y1, x2, y2) => { const mx = (x1 + x2) / 2 + rnd() * 1.6, my = (y1 + y2) / 2 + rnd() * 1.6; return `M${f(x1)} ${f(y1)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}`; };

  function sheet() {
    seed = 11;
    const out = [];
    const ink = (d, at, dur, cls = "") => out.push(`<path class="ink ${cls}" pathLength="1" d="${d}" style="--d:${at.toFixed(2)}s;--t:${dur.toFixed(2)}s"/>`);
    const say = (x, y, s, at, dur, cls = "", rot = 0) => out.push(`<text class="say ${cls}" x="${x}" y="${y}"${rot ? ` transform="rotate(${rot.toFixed(1)} ${x} ${y})"` : ""} style="--d:${at.toFixed(2)}s;--t:${dur.toFixed(2)}s">${s}</text>`);

    // 1. the tube torus: 12 circles of radius r, centred on a circle of radius r, so each passes through the middle
    const TX = 160, TY = 146, R = 50;
    ink(circle(TX, TY, R), .3, .9, "faint");
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU - Math.PI / 2; ink(circle(TX + R * Math.cos(a), TY + R * Math.sin(a), R), 1.1 + k * .3, .6); }
    say(292, 96, "twelve circles, radius r,", 4.9, .8);
    say(292, 124, "centres on a circle of radius r:", 5.6, .9);
    say(292, 160, "(x − r cos θ<tspan class='lo' dy='4'>k</tspan><tspan dy='-4'>)² + (y − r sin θ</tspan><tspan class='lo' dy='4'>k</tspan><tspan dy='-4'>)² = r²</tspan>", 6.5, 1.2, "eq");
    say(292, 192, "θ<tspan class='lo' dy='4'>k</tspan><tspan dy='-4'> = 2πk / 12</tspan>", 7.7, .7, "eq");

    // 2. the flower of life: each circle's centre sits on six others. A column of centres runs straight up
    const U = 56, X0 = 104, Y0 = 600, FX = X0, FY = Y0 - 2 * U;
    const cs = [[0, 0]];
    for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * Math.PI / 3; cs.push([Math.cos(a), Math.sin(a)]); }
    for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * Math.PI / 3, b = a + Math.PI / 3; cs.push([2 * Math.cos(a), 2 * Math.sin(a)], [Math.cos(a) + Math.cos(b), Math.sin(a) + Math.sin(b)]); }
    out.push(`<g clip-path="url(#fol-clip)">`);
    cs.forEach(([x, y], i) => ink(circle(FX + x * U, FY - y * U, U), 8.6 + i * .17, .5, "faint"));
    out.push(`</g>`);
    // the 4 inch diameter, and the base line through its foot
    const T = 12.1;
    ink(line(X0, Y0 - 4 * U, X0, Y0), T, .6, "bold");
    say(X0 - 30, FY + 8, "4", T + .6, .3, "big");
    ink(line(X0, Y0, X0 + 5 * U + 26, Y0), T + .8, .7, "bold");
    // each circle along the base swings through the next whole unit
    for (let n = 1; n <= 5; n++) {
      const t = T + 1.4 + n * .32, x = X0 + n * U;
      ink(arc(x - U, Y0, U, -.32, .12), t, .3, "faint");
      ink(line(x, Y0 - 7, x, Y0 + 7), t + .2, .15);
      say(x - U / 2 - 4, Y0 - 10, String(n), t + .25, .25);
    }
    const RT = T + 3.4;
    ink(`M${X0} ${Y0 + 3}H${X0 + 5 * U + 26}V${Y0 + 42}H${X0}Z`, RT, .9);
    for (let i = 1; i < 30; i++) ink(line(X0 + i * U / 6, Y0 + 3, X0 + i * U / 6, Y0 + (i % 6 ? 8 : 12)), RT + .6 + i * .01, .1, "thin");
    say(X0 + 14, Y0 + 32, "the Flower of Life ruler ~", RT + .9, 1.2, "hand");
    // 3. from the top of the diameter down to each unit: c = √(4² + n²)
    const H = RT + 2.4, top = [X0, Y0 - 4 * U];
    ["√17", "2√5", "5", "4√2", "√41"].forEach((s, i) => {
      const n = i + 1, x = X0 + n * U, t = H + i * .55, ang = Math.atan2(4 * U, n * U) * 180 / Math.PI;
      ink(line(top[0], top[1], x, Y0), t, .5, n === 3 ? "gold" : "");
      // written along the line, partway down, just to its right
      const q = .5 + i * .035, len = Math.hypot(n * U, 4 * U), lx = top[0] + n * U * q + 4 * U / len * 7, ly = top[1] + 4 * U * q - n * U / len * 7;
      say(lx, ly, s, t + .45, .35, n === 3 ? "lab goldt" : "lab", ang);
    });
    // 4. the whole-number triangle it hands you, and the factoring that comes with it
    const E = H + 3.2, ex = 400;
    [["B = 4,  A = 3,  C = 5", 0], ["C + A = 8", 1], ["C − A = 2", 2], ["(C + A)(C − A) = B²", 3], ["8 · 2 = 16 = 4²", 4]].forEach(([s, i]) =>
      say(ex, 338 + i * 30, s, E + i * .6, .55, i === 3 ? "eq goldt" : "eq"));
    say(ex, 504, "nature's ruler", E + 3.3, .8, "hand small");
    return `<svg viewBox="0 0 600 660" role="img" aria-labelledby="fol-t"><title id="fol-t">The flower of life tube torus, then the Flower of Life ruler: a 4 unit diameter, whole units marked along the base by the circles, lines of length √17, 2√5, 5, 4√2 and √41, and the 3, 4, 5 triangle with (C + A)(C − A) = B².</title>
      <defs><clipPath id="fol-clip"><rect x="14" y="300" width="400" height="${Y0 - 300}"/></clipPath></defs>${out.join("")}</svg>`;
  }

  let box = null, last = null;
  function open() {
    font(); last = document.activeElement;
    box = document.createElement("div");
    box.className = "fol";
    box.innerHTML = `<div class="fol-paper" role="dialog" aria-modal="true" aria-label="The flower of life, drawn as a ruler"><button class="fol-x" type="button" aria-label="Close">×</button>${sheet()}</div>`;
    document.body.append(box);
    requestAnimationFrame(() => box.classList.add("on"));
    box.addEventListener("click", e => { if (e.target === box || e.target.closest(".fol-x")) close(); });
    box.querySelector(".fol-x").focus({ preventScroll: true });
  }
  function close() {
    if (!box) return;
    const b = box; box = null; b.classList.remove("on");
    setTimeout(() => b.remove(), 700);
    if (last && last.focus) last.focus({ preventScroll: true });
  }
  me.addEventListener("click", e => { e.preventDefault(); box ? close() : open(); });
  me.addEventListener("keydown", e => { if (e.key === " ") { e.preventDefault(); me.click(); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && box) close(); });
})();
