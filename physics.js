/* physics plates: one live, accurate simulation per project, drawn in code.
   Each plate: a numbered field label, a title, one line of context, the governing equation,
   a canvas that runs the physics, and live readouts of what the canvas is doing. */
(() => {
  const slot = () => document.querySelector(".plate-slot");
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const TAU = Math.PI * 2;
  const ink = "rgba(246, 241, 228, .92)", faint = "rgba(246, 241, 228, .28)", gold = "#e9c46a", hot = "#f08a5d";
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  const PLATES = {
    "manta-ray": {
      field: "fluid dynamics",
      title: "Fins flap as a traveling <em>wave</em>",
      sub: "each strip of fin moves a little after the one in front of it, pushing water backward",
      eq: "y(x, t) = A(x) sin(kx − ωt) &nbsp;&nbsp;·&nbsp;&nbsp; St = fA / U",
      out: [["f", "Hz", "flapping frequency"], ["St", "", "efficient swimmers sit at 0.2 &lt; St &lt; 0.4"]],
      bar: ["Strouhal number", .1, .5, [.2, .4]],
      draw(cx, W, H, t, o) {
        // U = 0.5 m/s, tip excursion A = 0.25 m (peak to peak), f drifts so St sweeps the band
        const f = .6 + .2 * Math.sin(t * .25), U = .5, A = .25, St = f * A / U;
        o.v = [f.toFixed(2), St.toFixed(2)]; o.b = St;
        const x0 = W * .1, x1 = W * .9, mid = H * .52, amp = H * .3, lam = (x1 - x0) * 1.25;
        if (!this.ph) this.ph = 0; this.ph += TAU * f * o.dt;
        const y = (x, ph) => { const s = (x - x0) / (x1 - x0); return mid - amp * (.12 + .88 * s * s) * Math.sin(TAU * (x - x0) / lam - ph); };
        for (let g = 6; g >= 0; g--) {                         // fading ghosts of the last few instants
          cx.strokeStyle = g ? `rgba(246, 241, 228, ${.06 + .03 * (6 - g)})` : ink; cx.lineWidth = g ? 1 : 2.2;
          cx.beginPath(); for (let x = x0; x <= x1; x += 4) cx.lineTo(x, y(x, this.ph - g * .35)); cx.stroke();
        }
        cx.setLineDash([3, 5]); cx.strokeStyle = faint; cx.lineWidth = 1;
        cx.beginPath(); cx.moveTo(x0, mid); cx.lineTo(x1, mid); cx.stroke(); cx.setLineDash([]);
        // water pushed back: little arrows behind the trailing edge, sized by speed
        const ty = y(x1, this.ph), vy = (y(x1, this.ph) - y(x1, this.ph - .05)) / .05;
        cx.fillStyle = gold; cx.beginPath(); cx.arc(x1, ty, 4, 0, TAU); cx.fill();
        cx.strokeStyle = "rgba(233, 196, 106, .55)"; cx.lineWidth = 1.4;
        for (let k = 0; k < 4; k++) { const ax = x1 + 14 + k * 12, l = 8 + Math.abs(vy) * .02; cx.beginPath(); cx.moveTo(ax, mid - 18 + k * 12); cx.lineTo(ax + l, mid - 18 + k * 12); cx.stroke(); }
        label(cx, "head", x0, mid + 22); label(cx, "trailing edge", x1 - 70, H - 12);
      },
    },
    "li-ion-soh": {
      field: "heat transfer",
      title: "Heat runs along the <em>layers</em>",
      sub: "a cell is a stack of thin sheets, so a hot spot spreads far faster in-plane than through the stack",
      eq: "ρc ∂T/∂t = k<sub>∥</sub> ∂²T/∂x² + k<sub>⊥</sub> ∂²T/∂y²",
      out: [["t", "s", "since the laser pulse"], ["k∥/k⊥", "", "typical cell: isotherms stretch √25 = 5×"]],
      bar: ["surface temperature", 0, 1, null, true],
      draw(cx, W, H, t, o) {
        const per = 7, s = (t % per) + .25, r = 25;        // anisotropy ratio
        o.v = [(s * 2).toFixed(1), r.toFixed(0)]; o.b = null;
        const gw = 150, gh = 60;
        if (!this.img) { this.can = document.createElement("canvas"); this.can.width = gw; this.can.height = gh; this.img = this.can.getContext("2d").createImageData(gw, gh); }
        const d = this.img.data, ax = .9 * r, ay = .9;            // diffusivities, arbitrary units
        for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
          const x = (i - gw / 2) / 3, yy = (j - gh / 2) / 3;
          // point source in an anisotropic medium: T ∝ exp(−x²/4α∥t − y²/4α⊥t) / t
          const T = Math.min(1, 1.6 * Math.exp(-x * x / (4 * ax * s) - yy * yy / (4 * ay * s)) / Math.sqrt(s));
          const c = heat(T), p = (j * gw + i) * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
        }
        this.can.getContext("2d").putImageData(this.img, 0, 0);
        const bx = W * .08, by = H * .14, bw = W * .84, bh = H * .72;
        cx.imageSmoothingEnabled = true; cx.drawImage(this.can, bx, by, bw, bh);
        cx.strokeStyle = "rgba(10, 16, 36, .35)"; cx.lineWidth = 1;
        for (let k = 1; k < 12; k++) { const yy = by + bh * k / 12; cx.beginPath(); cx.moveTo(bx, yy); cx.lineTo(bx + bw, yy); cx.stroke(); }
        cx.strokeStyle = faint; cx.strokeRect(bx, by, bw, bh);
        label(cx, "x  (in-plane)", bx + bw - 86, by + bh + 16); label(cx, "y  (through stack)", bx, by - 6);
      },
    },
    "fyre": {
      field: "kinematics",
      title: "Two motors aim one <em>nozzle</em>",
      sub: "a five-bar linkage: two driven cranks meet at the nozzle, solved by loop closure",
      eq: "|P − (A + l<sub>1</sub>e<sup>iθ₁</sup>)| = l<sub>2</sub> &nbsp;,&nbsp; |P − (B + l<sub>4</sub>e<sup>iθ₄</sup>)| = l<sub>3</sub>",
      out: [["θ₁", "°", "left motor"], ["θ₄", "°", "right motor"]],
      bar: null,
      draw(cx, W, H, t, o) {
        const burners = [[.36, .62], [.64, .62], [.38, .88], [.62, .88]].map(([x, y]) => [W * x, H * y]);
        const seg = 3.2, n = Math.floor(t / seg), k = ease(Math.min(1, (t % seg) / 1.4));
        const a = burners[(n * 3 + 1) % 4], b = burners[(n * 3 + 4) % 4];
        const P = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
        burners.forEach((q, i) => {
          const on = q === b;
          cx.strokeStyle = on ? hot : faint; cx.lineWidth = on ? 2 : 1;
          cx.beginPath(); cx.arc(q[0], q[1], H * .09, 0, TAU); cx.stroke();
          if (on) { const g = cx.createRadialGradient(q[0], q[1], 0, q[0], q[1], H * .1); g.addColorStop(0, `rgba(240, 138, 93, ${.15 + .35 * k})`); g.addColorStop(1, "rgba(240, 138, 93, 0)"); cx.fillStyle = g; cx.fill(); }
        });
        const A = [W * .4, H * .12], B = [W * .6, H * .12], l1 = H * .36, l2 = H * .64;
        const el = (O, l, side) => {               // elbow from the intersection of two circles, "elbows out" branch
          const dx = P[0] - O[0], dy = P[1] - O[1], d = Math.hypot(dx, dy), aa = (l * l - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l * l - aa * aa));
          const mx = O[0] + aa * dx / d, my = O[1] + aa * dy / d, s1 = [mx + h * dy / d, my - h * dx / d], s2 = [mx - h * dy / d, my + h * dx / d];
          // keep the same assembly branch as last frame (a real linkage can't jump branches); start "elbows out"
          const key = side < 0 ? "pa" : "pb", prev = this[key];
          const pick = prev ? (Math.hypot(s1[0] - prev[0], s1[1] - prev[1]) < Math.hypot(s2[0] - prev[0], s2[1] - prev[1]) ? s1 : s2) : ((s1[0] - s2[0]) * side > 0 ? s1 : s2);
          this[key] = pick; return pick;
        };
        if (W !== this.w) { this.w = W; this.pa = this.pb = null; }
        const E1 = el(A, l1, -1), E2 = el(B, l1, 1);
        const th = (O, E) => (Math.atan2(-(E[1] - O[1]), E[0] - O[0]) * 180 / Math.PI + 360) % 360;
        o.v = [th(A, E1).toFixed(0), th(B, E2).toFixed(0)]; o.b = null;
        cx.strokeStyle = ink; cx.lineWidth = 2.4; cx.lineCap = "round";
        cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(E1[0], E1[1]); cx.lineTo(P[0], P[1]); cx.lineTo(E2[0], E2[1]); cx.lineTo(B[0], B[1]); cx.stroke();
        cx.setLineDash([3, 5]); cx.strokeStyle = faint; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(B[0], B[1]); cx.stroke(); cx.setLineDash([]);
        [A, B].forEach(q => { cx.fillStyle = "#0d1733"; cx.strokeStyle = ink; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(q[0], q[1], 6, 0, TAU); cx.fill(); cx.stroke(); });
        [E1, E2].forEach(q => { cx.fillStyle = ink; cx.beginPath(); cx.arc(q[0], q[1], 3, 0, TAU); cx.fill(); });
        cx.fillStyle = gold; cx.beginPath(); cx.arc(P[0], P[1], 5, 0, TAU); cx.fill();
        label(cx, "A", A[0] - 16, A[1] + 4); label(cx, "B", B[0] + 10, B[1] + 4); label(cx, "P  nozzle", P[0] + 9, P[1] - 8);
      },
    },
    "mems": {
      field: "vibrations",
      title: "A resonator loses a little every <em>cycle</em>",
      sub: "pluck a micro-beam and it rings down; the quality factor Q counts how slowly",
      eq: "x(t) = x<sub>0</sub> e<sup>−ω₀t / 2Q</sup> cos ω<sub>d</sub>t &nbsp;&nbsp;·&nbsp;&nbsp; Q = 2π E<sub>stored</sub> / E<sub>lost per cycle</sub>",
      out: [["Q", "", "higher Q, longer ring"], ["x/x₀", "", "amplitude left"]],
      bar: ["energy left  (x/x₀)²", 0, 1],
      draw(cx, W, H, t, o) {
        const per = 6, n = Math.floor(t / per), s = t % per, Q = [12, 30, 6][n % 3];
        const w0 = TAU * 1.6, env = Math.exp(-w0 * s / (2 * Q)), wd = w0 * Math.sqrt(1 - 1 / (4 * Q * Q));
        o.v = [Q.toFixed(0), env.toFixed(2)]; o.b = env * env;
        const x0 = W * .26, x1 = W * .94, mid = H * .5, amp = H * .34, sx = (x1 - x0) / per;
        cx.setLineDash([3, 5]); cx.strokeStyle = faint; cx.lineWidth = 1;
        cx.beginPath(); for (let u = 0; u <= per; u += .05) cx.lineTo(x0 + u * sx, mid - amp * Math.exp(-w0 * u / (2 * Q))); cx.stroke();
        cx.beginPath(); for (let u = 0; u <= per; u += .05) cx.lineTo(x0 + u * sx, mid + amp * Math.exp(-w0 * u / (2 * Q))); cx.stroke();
        cx.beginPath(); cx.moveTo(x0, mid); cx.lineTo(x1, mid); cx.stroke(); cx.setLineDash([]);
        cx.strokeStyle = ink; cx.lineWidth = 1.8;
        cx.beginPath(); for (let u = 0; u <= s; u += .01) cx.lineTo(x0 + u * sx, mid - amp * Math.exp(-w0 * u / (2 * Q)) * Math.cos(wd * u)); cx.stroke();
        const x = env * Math.cos(wd * s);
        cx.fillStyle = gold; cx.beginPath(); cx.arc(x0 + s * sx, mid - amp * x, 4, 0, TAU); cx.fill();
        // the cantilever itself, clamped on the left, tip deflection = x
        const bx = W * .05, bl = W * .15, tip = amp * .6 * x;
        cx.fillStyle = faint; cx.fillRect(bx - 8, mid - 26, 8, 52);
        cx.strokeStyle = ink; cx.lineWidth = 3; cx.beginPath();
        for (let u = 0; u <= 1.001; u += .05) { const shape = u * u * (3 - u) / 2; cx.lineTo(bx + u * bl, mid - tip * shape); } cx.stroke();
        label(cx, "t →", x1 - 24, mid + 16);
      },
    },
    "plasma": {
      field: "plasma physics",
      title: "A plasma hides its <em>charges</em>",
      sub: "free electrons crowd around any charge and cancel its field within a Debye length",
      eq: "φ(r) = q e<sup>−r/λ<sub>D</sub></sup> / 4πε<sub>0</sub>r &nbsp;&nbsp;·&nbsp;&nbsp; λ<sub>D</sub> = √(ε<sub>0</sub>k<sub>B</sub>T<sub>e</sub> / n<sub>e</sub>e²)",
      out: [["n<sub>e</sub>", "m⁻³", "electron density, T<sub>e</sub> = 2 eV"], ["λ<sub>D</sub>", "mm", "screening length"]],
      bar: null,
      draw(cx, W, H, t, o) {
        const lg = 16 + Math.sin(t * .3), ne = Math.pow(10, lg), Te = 2;
        const lamD = 7434 * Math.sqrt(Te / ne) * 1000;          // mm
        const m = ne / Math.pow(10, Math.floor(lg));
        o.v = [`${m.toFixed(1)}×10${sup(Math.floor(lg))}`, lamD.toFixed(3)]; o.b = null;
        const C = [W * .27, H * .5], R = H * .42, lp = R * .28 * Math.sqrt(1e16 / ne);   // λ_D on screen
        if (!this.e) this.e = Array.from({ length: 150 }, () => ({ a: Math.random() * TAU, r: Math.random(), j: Math.random() * TAU }));
        // electron density near the charge follows Boltzmann: n ∝ exp(eφ/kT); draw radii from that
        this.e.forEach(p => {
          const rr = R * (.06 + .94 * Math.pow(p.r, .55 + .9 * Math.exp(-p.r * R / (lp * 1.5)))) ;
          const jx = Math.cos(t * 3 + p.j) * 2, jy = Math.sin(t * 2.6 + p.j) * 2;
          cx.fillStyle = "rgba(160, 200, 255, .75)"; cx.beginPath(); cx.arc(C[0] + Math.cos(p.a) * rr + jx, C[1] + Math.sin(p.a) * rr + jy, 1.6, 0, TAU); cx.fill();
        });
        cx.setLineDash([3, 5]); cx.strokeStyle = gold; cx.lineWidth = 1; cx.beginPath(); cx.arc(C[0], C[1], lp, 0, TAU); cx.stroke(); cx.setLineDash([]);
        cx.fillStyle = hot; cx.beginPath(); cx.arc(C[0], C[1], 6, 0, TAU); cx.fill();
        cx.fillStyle = "#0d1733"; cx.font = "bold 10px sans-serif"; cx.fillText("+", C[0] - 3, C[1] + 4);
        label(cx, "λ_D", C[0] + lp * .72, C[1] - lp * .72 - 4);
        // φ(r): bare Coulomb (dashed) vs screened (solid)
        const gx = W * .55, gy = H * .12, gw = W * .4, gh = H * .74, rmax = 5 * lp;
        cx.strokeStyle = faint; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(gx, gy); cx.lineTo(gx, gy + gh); cx.lineTo(gx + gw, gy + gh); cx.stroke();
        const plot = (fn, dash) => { cx.setLineDash(dash); cx.beginPath(); for (let u = .04; u <= 1; u += .01) { const r = u * rmax, v = Math.min(1, fn(r) * lp * .12); cx.lineTo(gx + u * gw, gy + gh - v * gh); } cx.stroke(); cx.setLineDash([]); };
        cx.strokeStyle = faint; cx.lineWidth = 1.4; plot(r => 1 / r, [4, 4]);
        cx.strokeStyle = ink; cx.lineWidth = 1.8; plot(r => Math.exp(-r / lp) / r, []);
        label(cx, "φ", gx - 12, gy + 8); label(cx, "r", gx + gw - 6, gy + gh + 14); label(cx, "1/r", gx + gw * .52, gy + gh * .62); label(cx, "screened", gx + gw * .16, gy + gh * .9);
      },
    },
    "recycling-sorter": {
      field: "acoustics",
      title: "Distance from an <em>echo</em>",
      sub: "the bin pings ultrasound at the platform and times the echo; something there means a shorter trip",
      eq: "d = c Δt / 2 &nbsp;&nbsp;·&nbsp;&nbsp; c ≈ 343 m/s",
      out: [["Δt", "ms", "round trip"], ["d", "cm", "to the nearest surface"]],
      bar: null,
      draw(cx, W, H, t, o) {
        const per = 5, n = Math.floor(t / per), item = n % 2 === 1;
        const dcm = item ? 9 : 24, dt = 2 * (dcm / 100) / 343 * 1000;
        o.v = [dt.toFixed(2), dcm.toFixed(0)]; o.b = null;
        const sx = W * .5, sy = H * .1, floor = H * .9, surf = item ? H * .52 : floor, k = (t % 1.4) / 1.4, path = (surf - sy) * 2;
        cx.fillStyle = faint; cx.fillRect(sx - 26, sy - 10, 52, 12);
        cx.strokeStyle = ink; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(W * .2, floor); cx.lineTo(W * .8, floor); cx.stroke();
        if (item) { cx.fillStyle = "rgba(246, 241, 228, .16)"; cx.strokeStyle = ink; cx.beginPath(); cx.roundRect(sx - 42, surf, 84, floor - surf, 6); cx.fill(); cx.stroke(); }
        const y = k < .5 ? sy + path * k : surf - path * (k - .5);
        for (let r = 0; r < 3; r++) {
          const yy = y - (k < .5 ? r * 10 : -r * 10), w = 30 + (yy - sy) * .35;
          cx.strokeStyle = `rgba(233, 196, 106, ${.8 - r * .25})`; cx.lineWidth = 1.6;
          cx.beginPath(); cx.ellipse(sx, yy, w, 5, 0, k < .5 ? 0 : Math.PI, k < .5 ? Math.PI : TAU); cx.stroke();
        }
        cx.setLineDash([3, 5]); cx.strokeStyle = faint; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(sx + 70, sy); cx.lineTo(sx + 70, surf); cx.stroke(); cx.setLineDash([]);
        label(cx, "d", sx + 76, (sy + surf) / 2); label(cx, "sensor", sx - 20, sy - 14 + 30);
      },
    },
    "knee-brace": {
      field: "mechanics",
      title: "A spring gives back what you <em>bend</em>",
      sub: "bending the knee loads a spring; straightening, it returns that energy as assist torque",
      eq: "τ = k<sub>t</sub>θ &nbsp;&nbsp;·&nbsp;&nbsp; U = ½ k<sub>t</sub>θ²",
      out: [["θ", "°", "knee flexion"], ["U/U<sub>max</sub>", "", "energy stored in the spring"]],
      bar: ["stored energy", 0, 1],
      draw(cx, W, H, t, o) {
        const thMax = 90, th = thMax * (.5 - .5 * Math.cos(t * 1.3)), r = th / thMax;
        o.v = [th.toFixed(0), (r * r).toFixed(2)]; o.b = r * r;
        const K = [W * .42, H * .48], L = H * .36, a = th * Math.PI / 180;
        const Hp = [K[0] - L * .35, K[1] - L * .94], F = [K[0] + L * Math.sin(a) * .95, K[1] + L * Math.cos(a)];
        cx.strokeStyle = ink; cx.lineWidth = 5; cx.lineCap = "round";
        cx.beginPath(); cx.moveTo(Hp[0], Hp[1]); cx.lineTo(K[0], K[1]); cx.lineTo(F[0], F[1]); cx.stroke();
        // coil spring around the joint: more turns drawn tighter as it winds up
        cx.strokeStyle = gold; cx.lineWidth = 1.6; cx.beginPath();
        for (let u = 0; u <= 1; u += .005) { const ang = u * TAU * (2 + 2 * r), rad = 10 + u * 12; cx.lineTo(K[0] + rad * Math.cos(ang), K[1] + rad * Math.sin(ang)); } cx.stroke();
        cx.setLineDash([3, 5]); cx.strokeStyle = faint; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(K[0], K[1]); cx.lineTo(K[0], K[1] + L); cx.stroke(); cx.setLineDash([]);
        cx.beginPath(); cx.arc(K[0], K[1], 34, Math.PI / 2 - a, Math.PI / 2, false); cx.stroke();
        label(cx, "θ", K[0] + 16, K[1] + 46);
        // τ–θ line, with the shaded triangle being U
        const gx = W * .66, gy = H * .16, gw = W * .28, gh = H * .66;
        cx.strokeStyle = faint; cx.beginPath(); cx.moveTo(gx, gy); cx.lineTo(gx, gy + gh); cx.lineTo(gx + gw, gy + gh); cx.stroke();
        cx.strokeStyle = ink; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(gx, gy + gh); cx.lineTo(gx + gw, gy); cx.stroke();
        cx.fillStyle = "rgba(233, 196, 106, .3)"; cx.beginPath(); cx.moveTo(gx, gy + gh); cx.lineTo(gx + gw * r, gy + gh); cx.lineTo(gx + gw * r, gy + gh - gh * r); cx.fill();
        cx.fillStyle = gold; cx.beginPath(); cx.arc(gx + gw * r, gy + gh - gh * r, 3.5, 0, TAU); cx.fill();
        label(cx, "τ", gx - 12, gy + 8); label(cx, "θ", gx + gw - 4, gy + gh + 14); label(cx, "U", gx + gw * r * .62, gy + gh - 6);
      },
    },
  };
  const ORDER = Object.keys(PLATES);
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  function label(cx, s, x, y) { cx.fillStyle = "rgba(246, 241, 228, .55)"; cx.font = "italic 13px 'Cormorant Garamond', serif"; cx.fillText(s, x, y); }
  function sup(n) { return String(n).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c] || c).join(""); }
  function heat(T) {           // deep navy → teal → gold → white, the site's palette as a heat map
    const st = [[13, 23, 51], [28, 94, 130], [233, 196, 106], [255, 246, 224]], k = Math.min(.999, T) * 3, i = Math.floor(k), f = k - i;
    return st[i].map((v, c) => v + (st[i + 1][c] - v) * f);
  }

  function mount(el, slug) {
    const P = PLATES[slug]; if (!P) return;
    const n = ROMAN[ORDER.indexOf(slug)];
    el.innerHTML = `<figure class="plate" aria-label="${P.title.replace(/<[^>]+>/g, "")}: a live simulation">
      <i class="crop tl"></i><i class="crop tr"></i><i class="crop bl"></i><i class="crop br"></i>
      <div class="plate-top"><span>${n}.</span><span>${P.field}</span></div>
      <h3 class="plate-title">${P.title}</h3><p class="plate-sub">${P.sub}</p>
      <p class="plate-eq">${P.eq}</p>
      <canvas class="plate-cv" aria-hidden="true"></canvas>
      <div class="plate-out">${P.out.map(([k, u, d]) => `<div><b><span class="k">${k}</span> <span class="v">–</span> <small>${u}</small></b><span class="d">${d}</span></div>`).join("")}</div>
      ${P.bar ? `<div class="plate-bar"><span>${P.bar[0]}</span><i${P.bar[4] ? ' class="heat"' : ""}>${P.bar[3] ? `<em style="left:${(P.bar[3][0] - P.bar[1]) / (P.bar[2] - P.bar[1]) * 100}%;width:${(P.bar[3][1] - P.bar[3][0]) / (P.bar[2] - P.bar[1]) * 100}%"></em>` : ""}<u></u></i></div>` : ""}
      <figcaption>animated in code · real equations</figcaption></figure>`;
    const cv = el.querySelector("canvas"), cx = cv.getContext("2d"), vs = [...el.querySelectorAll(".plate-out .v")], mark = el.querySelector(".plate-bar u");
    let W = 0, H = 0, t = 0, last = 0, raf = 0, seen = false;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = Math.round(W * .42); cv.width = W * d; cv.height = H * d; cv.style.height = H + "px"; cx.setTransform(d, 0, 0, d, 0, 0); };
    const o = { v: [], b: null, dt: 0 };
    const frame = now => {
      raf = 0; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (!calm()) t += dt; o.dt = calm() ? 0 : dt;
      cx.clearRect(0, 0, W, H); P.draw.call(P, cx, W, H, t + 2, o);
      o.v.forEach((v, i) => { if (vs[i] && vs[i].textContent !== v) vs[i].textContent = v; });
      if (mark && o.b != null) mark.style.left = `${Math.max(0, Math.min(1, (o.b - P.bar[1]) / (P.bar[2] - P.bar[1]))) * 100}%`;
      if (seen && !calm()) raf = requestAnimationFrame(frame);
    };
    size(); addEventListener("resize", () => { size(); if (!raf) raf = requestAnimationFrame(frame); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = 0; raf = requestAnimationFrame(frame); } }).observe(cv);
    raf = requestAnimationFrame(frame);
  }
  window.mountPlate = mount;
  window.PLATES = PLATES;
  const go = () => { const s = slot(); if (s) mount(s, s.dataset.p); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
