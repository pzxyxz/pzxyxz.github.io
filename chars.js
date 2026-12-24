/* =========================================================================
   chars.js — preisha's own characters on the page titles, drawn as sketchy
   outlines in the style of her sketches (light lines on the dark page,
   with pink, blue and yellow accent strokes).

   iLearn   : the robot (a bow, lashes, a blue cape) stands at the end of the
              word. Her head sits on a hinge and every few seconds it swings
              all the way round and settles with a bounce.
   projects : Nova (pink bob, yellow flower) pops up behind the end of the
              word, smiles, and her hair sways.

   Reduce motion or "Little figures: off" shows them still (or hidden).
   ?char-t=3 freezes one moment for checking.
   ========================================================================= */
(() => {
  const t = document.querySelector(".page-title");
  if (!t) return;
  const word = t.textContent.trim();
  const kind = { ilearn: "robot", projects: "nova" }[word.toLowerCase()];
  if (!kind) return;
  t.classList.add("has-chars", "chars-" + kind);
  t.setAttribute("aria-label", word);
  t.innerHTML = `<span aria-hidden="true">${word}</span>`;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "chars"); svg.setAttribute("aria-hidden", "true");
  t.appendChild(svg);

  const LINE = "#f4efe6", PINK = "#ff4f8b", BLUE = "#8cc4f5", NAVY = "#2f6aa8", YEL = "#ffe66b";
  // each stroke is drawn twice, the second a hair off, so it reads like a quick pen sketch
  const sk = (d, c = LINE, w = 1.6, extra = "") =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>` +
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w * .55}" stroke-linecap="round" stroke-linejoin="round" opacity=".7" transform="translate(.7,-.5) rotate(.6)"/>`;
  const defs = `<defs><filter id="sketchy" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter></defs>`;

  /* ---------- the robot, in a 100 x 130 box, feet at y = 128 ---------- */
  function robot(time) {
    // head hinge: every 7s the head swings a full turn round the hinge pin, overshoots and settles
    const c = time % 7, u = Math.max(0, Math.min(1, (c - 4.6) / 1.3));
    const ease = u < 1 ? 1 - Math.pow(1 - u, 3) : 1;
    const settle = c > 5.9 ? Math.sin((c - 5.9) * 9) * Math.exp(-(c - 5.9) * 4) * 14 : 0;
    const spin = (u > 0 && c < 5.9 ? ease * 360 : 0) + settle + Math.sin(time * 1.4) * 3;
    const bob = Math.sin(time * 2.2) * 1.2;
    const blink = (time % 3.7) > 3.55 ? .15 : 1;
    const flap = Math.sin(time * 3) * 2.5;
    const PX = 30, PY = 56;                                    // hinge pin, at the left of the neck
    const head =
      sk("M18,14 C18,6 82,6 82,14 L84,48 C84,56 16,56 16,48 Z") +                                  // boxy rounded head
      sk(`M38,30 m-4,0 a4,${5 * blink} 0 1 0 8,0 a4,${5 * blink} 0 1 0 -8,0`) +                    // eyes (lashed ovals)
      sk(`M66,30 m-4,0 a4,${5 * blink} 0 1 0 8,0 a4,${5 * blink} 0 1 0 -8,0`) +
      sk("M32,23 l-3,-4 M36,22 l-1,-5 M40,22 l1,-5 M60,22 l-1,-5 M64,22 l1,-5 M68,23 l3,-4", PINK, 1.2) +  // lashes
      sk("M46,40 q4,3 8,0", LINE, 1.3) +                                                           // little smile
      sk("M22,10 l-6,-9 l12,4 Z M22,10 l10,-6 l-2,11 Z", PINK, 1.6) + `<circle cx="22" cy="9" r="2.2" fill="${PINK}"/>`; // bow
    const body =
      sk("M24,58 C10,62 8,92 12,104 C16,116 84,116 88,104 C92,92 90,62 76,58") +                 // round body
      sk("M22,62 C40,58 60,58 78,62", PINK, 2.2) +                                                // pink band
      sk(`M22,64 C10,70 0,84 ${-2 + flap},92 C14,90 30,84 50,82 C70,84 86,90 ${102 - flap},92 C100,84 90,70 78,64`, BLUE, 2.4) +   // blue cape
      sk(`M14,84 C30,78 70,78 86,84`, NAVY, 1.6) +
      sk("M24,96 C40,90 60,92 78,98", LINE, 1.2) +                                                // a fold
      sk("M30,112 L30,127 L44,127 L44,113 M58,113 L58,127 L72,127 L72,112") +                    // stubby legs
      // the hinge: two plates and a pin
      sk(`M${PX - 6},${PY - 4} l6,0 l0,8 l-6,0 Z`, LINE, 1.3) + `<circle cx="${PX}" cy="${PY}" r="2.4" fill="none" stroke="${PINK}" stroke-width="1.4"/>`;
    return `<g transform="translate(0,${bob})">${body}<g transform="rotate(${spin.toFixed(2)} ${PX} ${PY})">${head}</g></g>`;
  }

  /* ---------- Nova, a bust in a 100 x 120 box, the jacket's hem at y = 120 ---------- */
  function nova(time, rise) {
    const sway = Math.sin(time * 1.6) * 3, sway2 = Math.sin(time * 1.6 + .8) * 3.5;
    const spin = time * 40;                                    // the flower turns slowly
    const smile = (time % 5) > 4.6 ? 1.6 : 1;                  // a bigger grin now and then
    const hair =
      sk(`M24,${46} C18,20 40,6 54,8 C72,8 86,22 ${82 + sway * .3},48 L${84 + sway},58 M24,46 L${20 + sway2},60`, PINK, 1.8) +   // bob outline
      sk(`M30,22 C40,16 54,18 62,28 M60,14 C66,22 70,30 70,40 M44,12 C40,22 36,32 34,44`, PINK, 1.4) +                       // fringe strands
      sk(`M${22 + sway2},52 l2,12 M${26 + sway2},50 l0,14 M${80 + sway},52 l2,12 M${76 + sway},50 l0,13`, PINK, 1.2);
    const face =
      sk("M32,32 C32,56 40,66 52,68 C64,66 72,56 72,32") +                                            // face, soft jaw
      sk(`M38,40 q6,-${4 * smile} 12,0 M56,40 q6,-${4 * smile} 12,0`) +                                // happy closed eyes
      sk(`M46,54 q6,${3 * smile} 12,0`) + sk("M47,55 q5,4 10,0", PINK, 1);                            // lips
    const flower = `<g transform="rotate(${spin.toFixed(1)} 30 16)">` +
      [0, 72, 144, 216, 288].map(a => sk(`M30,16 m0,-6 a3,4 0 1 0 .01,0`, YEL, 1.5, `transform="rotate(${a} 30 16)"`)).join("") +
      `<circle cx="30" cy="16" r="1.6" fill="${YEL}"/></g>`;
    const jacket =
      sk("M44,68 L44,82 M60,68 L60,82") +                                                              // neck
      sk("M40,78 L40,90 L52,98 L64,90 L64,78", PINK, 1.8) +                                            // high collar
      sk("M40,84 C20,86 8,92 4,120 M64,84 C84,86 96,92 100,120", PINK, 1.8) +                         // shoulders
      sk("M52,98 L52,120 M26,96 L24,120 M78,96 L80,120", PINK, 1.3);
    return `<g transform="translate(0,${(1 - rise) * 120})">${hair}${face}${flower}${jacket}</g>`;
  }

  const params = new URLSearchParams(location.search);
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
  const hidden = () => document.documentElement.classList.contains("no-figs");
  const key = "chars-seen-" + kind;
  const seen = sessionStorage.getItem(key);
  sessionStorage.setItem(key, "1");

  function draw(time) {
    if (hidden()) { svg.innerHTML = ""; return; }
    const E = parseFloat(getComputedStyle(t).fontSize);
    const span = t.firstElementChild, w = span.offsetWidth;
    if (kind === "robot") {
      const h = E * 1.25, s = h / 130;
      svg.setAttribute("viewBox", "-6 -14 112 146");
      svg.style.cssText = `left:${w + E * .12}px; bottom:${E * .1}px; width:${112 * s}px; height:${146 * s}px;`;
      svg.innerHTML = defs + `<g filter="url(#sketchy)">${robot(time)}</g>`;
    } else {
      const h = E * 1.1, s = h / 120;
      const rise = seen ? 1 : Math.min(1, Math.max(0, (time - .3) / .7)), r = 1 - Math.pow(1 - rise, 3) + Math.sin(Math.min(rise, 1) * Math.PI) * .06;
      svg.setAttribute("viewBox", "0 0 104 120");
      svg.style.cssText = `left:${w + E * .06}px; bottom:${E * .14}px; width:${104 * s}px; height:${120 * s}px;`;
      svg.innerHTML = defs + `<clipPath id="nova-clip"><rect x="-10" y="-20" width="130" height="140"/></clipPath><g filter="url(#sketchy)" clip-path="url(#nova-clip)">${nova(time, r)}</g>`;
    }
  }

  if (params.has("char-t")) { draw(+params.get("char-t")); return; }
  let t0 = performance.now(), raf;
  const tick = now => { draw((now - t0) / 1000); raf = requestAnimationFrame(tick); };
  const go = () => { cancelAnimationFrame(raf); if (calm()) draw(kind === "robot" ? 0 : 2); else raf = requestAnimationFrame(tick); };
  addEventListener("resize", () => calm() && go());
  document.addEventListener("a11y:change", go);
  go();
})();
