// More physics on the homepage lake: a speedboat that crosses now and then, a live 1D wave, and Fibonacci
// numbers on the water lilies. Loaded after site.js, which builds the scene and the notes.
// Tests: ?boat sends the speedboat out at once.
(() => {
  const sc = document.querySelector(".scene"), nl = document.querySelector(".notes");
  if (!sc || !nl) return;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const phone = () => sc.offsetWidth <= 640;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- 1D wave equation ----------
     The line on the water is d'Alembert's exact solution, not a looped drawing. A pluck splits into two pulses,
     f(x - ct) and g(x + ct), which cross and flip over when they bounce off the fixed ends. */
  const strings = document.getElementsByClassName("string"), LEN = 230, C = 62;   // c in px/s
  let plucks = [{ x: 74, t: 0, a: 1 }];
  // odd, 2L-periodic extension of a gaussian bump, which is what holds both ends still
  const bump = (x, x0) => {
    const m = ((x + LEN) % (2 * LEN) + 2 * LEN) % (2 * LEN) - LEN, g = d => Math.exp(-((d / 11) ** 2));
    return g(m - x0) - g(m + x0) + g(m - x0 + 2 * LEN) - g(m + x0 - 2 * LEN);
  };
  function drawString(t) {
    let d = "";
    for (let x = 0; x <= LEN; x += 2) {
      let y = 0;
      for (const p of plucks) y += p.a * Math.min(1, (t - p.t) * 4) * Math.exp(-(t - p.t) / 14) * .5 * (bump(x - C * (t - p.t), p.x) + bump(x + C * (t - p.t), p.x));
      d += (x ? "L" : "M") + x + " " + (30 - 42 * y).toFixed(1);
    }
    for (const s of strings) s.setAttribute("d", d);
  }
  function wave(t) {
    plucks = plucks.filter(p => t - p.t < 20);
    if (!plucks.length || t - plucks[plucks.length - 1].t > 8) plucks.push({ x: 40 + Math.random() * 150, t, a: 1 });
    drawString(t);
  }

  /* ---------- Fibonacci on the lilies ----------
     Numbers climb the right-hand flowers from the far shore to the near one. Over the big flower, gold dots are
     placed the way a flower head packs its seeds: dot n at angle n x 137.5 degrees and radius c√n. */
  const seeds = (cx, cy, c, n, sq) => Array.from({ length: n }, (_, i) => {
    const a = (i + 1) * 137.508 * Math.PI / 180, r = c * Math.sqrt(i + 1);
    return `<circle class="seed" data-n="${i}" cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a) * sq).toFixed(1)}" r="${(1.1 + .5 * i / n).toFixed(2)}"/>`;
  }).join("");
  const FN = `F<tspan dy="4" font-size="12">n</tspan><tspan dy="-4"> = F</tspan><tspan dy="4" font-size="12">n−1</tspan><tspan dy="-4"> + F</tspan><tspan dy="4" font-size="12">n−2</tspan>`;
  const right = document.querySelector(".pond .cluster.r");
  if (right) {
    const at = [[376, 32], [302, 84], [303, 137], [229, 134], [280, 196], [190, 262], [265, 368]], F = [1, 1, 2, 3, 5, 8, 13];   // flower centres in cluster px
    const path = at.map(([x, y], i) => (i ? `Q${(at[i - 1][0] + x) / 2 + (i % 2 ? 14 : -14)} ${(at[i - 1][1] + y) / 2} ` : "M") + `${x} ${y}`).join("");
    right.insertAdjacentHTML("beforeend", `<svg class="fib" width="480" height="620" viewBox="0 0 480 620" aria-hidden="true">
      <path class="thread" d="${path}"/>${at.map(([x, y], i) => `<text class="num" x="${x}" y="${y - 13 - i * 1.6}">${F[i]}</text>`).join("")}
      <g class="fl"><text class="eq" x="62" y="66">${FN}</text><text class="cap" x="62" y="82">add the last two</text></g>
      <g class="disc">${seeds(414, 142, 7.6, 89, .62)}</g></svg>`);
  }
  // phones cut the flower clusters off, so one lily floats between the buttons and the selected work
  const pond = document.querySelector(".pond"), links = document.querySelector(".hero-links");
  let small = null;
  function phoneLily() {
    if (!phone() || !pond || !links) { if (small) small.style.display = "none"; return; }
    if (!small) {
      small = document.createElement("div"); small.className = "fib-phone";
      small.innerHTML = `<img src="assets/img/lily.webp?v=6" alt=""><svg class="fib" width="354" height="58" aria-hidden="true">${seeds(31, 29, 3.5, 55, .62)}
        <text class="eq" x="70" y="29">1, 1, 2, 3, 5, 8, 13 …</text><text class="cap" x="70" y="43">add the last two</text>
        <text class="eq" x="222" y="19">∂²y/∂t² = c² ∂²y/∂x²</text><g transform="translate(222 22) scale(.57)"><path class="string" d=""/></g></svg>`;
      pond.append(small);
    }
    small.style.display = "";
    small.style.top = links.getBoundingClientRect().bottom - pond.getBoundingClientRect().top - 2 + "px";
  }
  setTimeout(phoneLily, 1000); addEventListener("resize", phoneLily);
  const heads = () => document.querySelectorAll(".fib .seed");
  function seedGlow(t) {   // the dots light up in the order they grow
    heads().forEach(s => { const n = +s.dataset.n, k = (t * 14) % 130; s.style.opacity = (n < k ? .95 - .45 * clamp((k - n) / 40, 0, 1) : .5).toFixed(2); });
  }

  /* ---------- the speedboat ----------
     m dv/dt = T - k v²: thrust from the propeller against water drag, so it surges, then levels off at the speed
     where the two match. The bow lifts with the acceleration and settles as it planes. */
  const bl = sc.querySelector(".boats"), cv = document.createElement("canvas"), cx = cv.getContext("2d");
  cv.className = "wake";
  const el = document.createElement("div");
  el.className = "speedboat";
  el.innerHTML = `<svg viewBox="0 0 150 56" aria-hidden="true">
    <path d="M9 24 L20 23 L21 34 L17 48 L12 48 L12 35 L8 33 Z" fill="#1b2340"/><path d="M8 24 L21 23 L21 29 L8 30 Z" fill="#2c3963"/><path d="M8 27 L21 26" stroke="#f0c674" stroke-width="1.2"/>
    <g fill="#2b2230"><circle cx="70" cy="9" r="4.6"/><path d="M68 5 Q56 6 50 14 Q58 12 66 13 Z"/></g>
    <path d="M65 15 Q70 12 74 15 L76 28 L63 28 Z" fill="#e7c45a"/><path d="M73 18 L84 21" stroke="#c98d6a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M82 27 L90 14 L94 14 L104 27 Z" fill="#bfe0f2" opacity=".75"/><path d="M90 14 L82 27" stroke="#f6f1e4" stroke-width="1.6"/>
    <path d="M18 27 L104 26 Q132 26 147 21 Q138 42 112 47 L24 48 Q18 40 18 27 Z" fill="#f8f4ea"/>
    <path d="M18.4 33 L112 32.5 Q132 31 142.5 28 L140 32 Q128 37 112 37.5 L19.5 38 Z" fill="#d9543f"/>
    <path d="M21 43 L118 42 Q112 47 106 47 L24 48 Z" fill="#c9c2b2"/></svg>`;
  bl.append(cv, el); bl.append(bl.querySelector(".b1"));   // the big houseboat is nearer, so the speedboat runs behind it
  const ride = document.createElement("div");
  ride.className = "ride"; ride.innerHTML = `<span class="eq"></span><span class="cap"></span>`;
  const NS = "http://www.w3.org/2000/svg", forces = document.createElementNS(NS, "svg");
  forces.setAttribute("class", "forces"); forces.setAttribute("width", 1); forces.setAttribute("height", 1);
  forces.innerHTML = "<path/>";
  nl.append(forces, ride);
  const SAY = [
    [.05, "P = τω", "power from the motor"],
    [.30, "T = ṁ(v<sub>out</sub> − v<sub>in</sub>)", "propeller pushes water back"],
    [.56, "m dv/dt = T − ½ρC<sub>D</sub>Av²", "thrust minus water drag"],
    [.80, "T = D", "top speed"],
  ], SAY_PHONE = [[.02, "P = τω", "power from the motor"], [.5, "T = ṁ(v<sub>out</sub> − v<sub>in</sub>)", "pushes water back"]];
  let B = null, foam = [], drops = [], geo = null, next = Infinity, rock = [], blocks = [], spots = [];
  function measure() {
    const w = bl.offsetWidth, h = bl.offsetHeight, k = Math.max(w / 2400, h / 1350), oy = (h - 1350 * k) * .58;
    const dpr = Math.min(2, devicePixelRatio || 1), top = oy + 740 * k, ch = 110;
    cv.width = w * dpr; cv.height = ch * dpr; cv.style.cssText = `width:${w}px;height:${ch}px;top:${top}px`;
    const r = bl.getBoundingClientRect(), n = nl.getBoundingClientRect();
    geo = { w, dpr, top, ch, y: oy + 807 * k, bw: el.offsetWidth, dx: r.left - n.left, dy: r.top - n.top };
    // things the equations must not run over
    blocks = [...document.querySelectorAll(".home .photo.cutout, .home .kicker span")].map(q => { const p = q.getBoundingClientRect(); return { l: p.left - n.left - 12, r: p.right - n.left + 12, t: p.top - n.top, b: p.bottom - n.top }; });
    spots = [...nl.querySelectorAll(".note")].map(e => { const b = e.querySelector(".txt").getBoundingClientRect(); return { e, l: b.left - n.left, r: b.right - n.left, t: b.top - n.top, b: b.bottom - n.top }; }).filter(s => s.r > s.l);
  }
  function launch() {
    measure();
    const dir = Math.random() < .5 ? 1 : -1;
    B = { dir, x: dir > 0 ? -geo.bw : geo.w + geo.bw, v: geo.w * .06, a: 0, pitch: 0, dp: 0, say: -1, t: 0, met: new Set(), top: phone() ? geo.w / 10 : geo.w / 13 };
    foam = []; drops = [];
    el.style.visibility = "visible";
  }
  function dock(t) {
    B = null; el.style.visibility = "hidden"; ride.style.opacity = forces.style.opacity = 0;
    spots.forEach(s => s.e.classList.remove("yield"));
    next = t + 32 + Math.random() * 16;
  }
  function sail(t, dt) {
    const { w, y, bw, dx, dy } = geo, b = B, p = clamp((b.dir > 0 ? b.x : w - b.x) / w, 0, 1);
    b.t += dt;
    // forces per unit mass, scaled so that thrust = drag at the top speed
    const L = w * .11, full = b.top * b.top / L, T = full * (.4 + .6 * clamp((p - .06) / .08, 0, 1)), D = b.v * b.v / L;
    b.a = T - D; b.v += b.a * dt; b.x += b.dir * b.v * dt;
    const plane = clamp(b.v / b.top, 0, 1), chop = Math.sin(b.t * 11) * .6 + Math.sin(b.t * 17.3) * .4;
    // the hull pitches like a damped spring, pushed bow-up by the thrust
    const want = 1.5 + 13 * clamp(b.a / full, 0, 1) + chop * 1.1 * plane;
    b.dp += (60 * (want - b.pitch) - 9 * b.dp) * dt; b.pitch += b.dp * dt;
    const lift = plane * bw * .05 + chop * .5, by = y - lift;
    el.style.transform = `translate(${(b.x - bw / 2).toFixed(1)}px,${(by - bw * .345).toFixed(1)}px) scaleX(${b.dir}) rotate(${(-b.pitch).toFixed(2)}deg)`;
    el.style.transformOrigin = "50% 85%";
    // wake: churned water left at the stern, and a rooster tail thrown by the propeller (true projectiles)
    const s = bw / 78, sx = b.x - b.dir * bw * .44;
    foam.push({ x: sx, t, k: Math.random() });
    if (foam.length > 700) foam.shift();
    for (let i = 0; i < 3; i++) if (Math.random() < .35 + plane * .6)
      drops.push({ x: sx, y: y - 1, vx: -b.dir * (12 + Math.random() * 26) * s, vy: -(24 + Math.random() * 42) * s * (.4 + .6 * plane), r: (.6 + Math.random() * 1.1) * Math.max(.7, s) });
    // the wash reaches each moored boat, and the live string
    bl.querySelectorAll(".boat .hull").forEach((hull, i) => {
      if (b.met.has(i)) return;
      const c = hull.parentNode.getBoundingClientRect(), x = c.left + c.width / 2 - bl.getBoundingClientRect().left;
      if ((b.x - x) * b.dir > bw * .5) { b.met.add(i); rock.push({ hull, t: t + .35, a: b.dir }); }
    });
    if (!b.plucked && p > .3) { b.plucked = true; plucks.push({ x: b.dir > 0 ? 30 : 200, t, a: .8 }); }
    // equations ride just above the boat
    const list = phone() ? SAY_PHONE : SAY;
    let j = -1; list.forEach((q, i) => { if (p >= q[0]) j = i; });
    const gap = j >= 0 && (p - list[j][0]) < .012;
    if (j !== b.say && j >= 0) { b.say = j; ride.children[0].innerHTML = list[j][1]; ride.children[1].textContent = list[j][2]; b.rw = ride.offsetWidth; b.rh = ride.offsetHeight; b.lx = null; }
    const showing = j >= 0 && !gap && p < .975;
    ride.style.opacity = showing ? 1 : 0; forces.style.opacity = showing ? .95 : 0;
    if (b.rw) {
      let lx = clamp(b.x + dx - b.rw / 2, 10, sc.offsetWidth - b.rw - 10);
      const ly = y + dy - bw * .4 - b.rh - 5, mid = ((list[b.say] || list[0])[0] + (list[b.say + 1] || [1])[0]) / 2, mx = b.dir > 0 ? mid * w : w - mid * w;
      // at the photo or the major, the equation waits on whichever side the boat spends this stretch
      for (const q of blocks) if (ly < q.b && ly + b.rh > q.t && lx < q.r && lx + b.rw > q.l)
        lx = mx > (q.l + q.r) / 2 ? Math.min(q.r, sc.offsetWidth - b.rw - 6) : Math.max(6, q.l - b.rw);
      ride.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;
      for (const q of spots) q.e.classList.toggle("yield", showing && lx < q.r + 10 && lx + b.rw > q.l - 10 && ly < q.b + 4 && ly + b.rh > q.t - 4);
    }
    // thrust and drag arrows, drawn to the same scale, so they end up equal
    const A = (x0, y0, len) => { const q = Math.sign(len), x1 = x0 + len; return Math.abs(len) < 5 ? "" : `M${x0.toFixed(1)} ${y0.toFixed(1)}H${x1.toFixed(1)}m${-4 * q} -3l${4 * q} 3l${-4 * q} 3`; };
    const fy = by + dy - bw * .1, u = bw * .45 / full;
    forces.firstChild.setAttribute("d", A(b.x + dx + b.dir * bw * .53, fy, b.dir * T * u) + A(b.x + dx - b.dir * bw * .53, fy, -b.dir * D * u));
    if (p >= 1 && (b.dir > 0 ? b.x > w + bw : b.x < -bw)) dock(t);
  }
  function water(t, dt) {
    const { w, dpr, top, ch, y, bw } = geo, s = bw / 78, y0 = y - top;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, ch);
    foam = foam.filter(f => t - f.t < 7);
    // short horizontal dabs, like the painted water; the wake opens towards us as it ages
    for (const f of foam) {
      const g = t - f.t, fade = Math.max(0, 1 - g / 7);
      cx.fillStyle = `rgba(250,250,245,${(.8 * fade * fade).toFixed(3)})`;
      cx.fillRect(f.x - 4 * s, y0 + (f.k - .3) * 3 * s, (5 + 6 * f.k) * s, 1.3 * s);
      if (f.k > .35) { const o = Math.min(g * 3.4, 18) * s; cx.fillRect(f.x - 5 * s, y0 + o + 1, (7 + 7 * f.k) * s, 1.1 * s); if (f.k > .7) cx.fillRect(f.x, y0 - o * .22, 6 * s, .9 * s); }
    }
    cx.fillStyle = "rgba(255,255,255,.9)";
    drops = drops.filter(d => { d.vy += 110 * s * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > y + 1) return false; cx.beginPath(); cx.arc(d.x, d.y - top, d.r, 0, 7); cx.fill(); return true; });
  }
  function moored(t) {   // mẍ + cẋ + kx = 0 after the wash hits
    rock = rock.filter(r => {
      const u = t - r.t; if (u < 0) return true;
      if (u > 7) { r.hull.style.rotate = ""; return false; }
      r.hull.style.rotate = (r.a * 5 * Math.exp(-.55 * u) * Math.sin(3.4 * u)).toFixed(2) + "deg"; r.hull.style.transformOrigin = "50% 90%"; return true;
    });
  }

  let raf = 0, last = 0, t = 0, drawn = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
    const away = scrollY > sc.offsetHeight + 200;
    if (!B && t > next && !away && !document.hidden) launch();
    if (B) sail(t, dt);
    if (geo && (B || foam.length || drops.length)) water(t, dt);
    if (rock.length) moored(t);
    if (now - drawn > 32 && !away && !document.body.classList.contains("phys-off")) { drawn = now; wave(t); seedGlow(t); }
  }
  function start() {
    cancelAnimationFrame(raf);
    if (calm()) {   // still: the wave holds mid-flight and the boat stays home
      if (B) dock(t); if (geo) cx.clearRect(0, 0, cv.width, cv.height); foam = []; drops = [];
      plucks = [{ x: 100, t: 0, a: 1 }]; drawString(.6); heads().forEach(s => s.style.opacity = .8); return;
    }
    last = performance.now(); raf = requestAnimationFrame(tick);
  }
  let seen = false; try { seen = sessionStorage.getItem("dive-seen") === "1"; } catch {}
  next = /[?&]boat\b/.test(location.search) ? 1.2 : seen ? 5 : 18;   // after the girls have had their moment
  addEventListener("resize", () => { if (B) dock(t); foam = []; drops = []; geo = null; cx.clearRect(0, 0, cv.width, cv.height); });
  document.addEventListener("a11y:change", start);
  start();
})();
