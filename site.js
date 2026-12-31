(() => { const v = new URLSearchParams(location.search).get("pfp"); if (v) document.documentElement.classList.add("pfp-" + v); })();
// the light follows the real sun on every page: the visitor's own clock and date, worked out for Yosemite Valley's
// latitude (no location prompt). ?tod=19.5 (hour) and ?doy=172 (day of year) preview any moment.
// window.TOD() sets --t-top / --t-bot / --t-glow / --t-water on <body> and returns the sun's hour angle and height.
(() => {
  const q = new URLSearchParams(location.search), LAT = 37.74 * Math.PI / 180, R = Math.PI / 180;
  const sun = () => {
    const now = new Date(), hr = q.has("tod") ? +q.get("tod") : now.getHours() + now.getMinutes() / 60;
    const doy = q.has("doy") ? +q.get("doy") : Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
    const dec = 23.44 * R * Math.sin(2 * Math.PI * (284 + doy) / 365), H = 15 * R * (hr - 12);
    const el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H)) / R;
    return { el, H };
  };
  // each look is keyed by the sun's height in degrees: [elevation, wash top, wash bottom, glow, page water]
  const K = [
    [-90, [72, 96, 168], [96, 116, 176], [210, 222, 255, .4], [120, 140, 200]],      // night: moonlit blue, kept light
    [-10, [86, 104, 178], [176, 128, 158], [255, 150, 150, .12], [150, 160, 210]], // blue hour, a pink rim
    [-2, [214, 150, 170], [255, 150, 104], [255, 140, 80, .5], [220, 190, 200]],    // just after sunset
    [4, [255, 196, 168], [255, 172, 112], [255, 170, 90, .55], [250, 220, 205]],   // sunset / sunrise
    [12, [255, 232, 206], [255, 214, 168], [255, 214, 150, .35], [255, 240, 226]], // golden hour
    [26, [255, 255, 255], [255, 252, 244], [255, 244, 220, .18], [255, 255, 255]]  // plain daylight
  ];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = c => `rgb(${c.slice(0, 3).map(Math.round).join(",")}${c.length > 3 ? "," + c[3].toFixed(2) : ""})`.replace("rgb(", c.length > 3 ? "rgba(" : "rgb(");
  window.TOD = () => {
    const { el, H } = sun(), e = Math.max(-90, Math.min(90, el)), root = document.body.style;
    let i = K.length - 2; while (i > 0 && e < K[i][0]) i--;
    const t = Math.max(0, Math.min(1, (e - K[i][0]) / (K[i + 1][0] - K[i][0])));
    const look = K[i].slice(1).map((c, j) => mix(c, K[i + 1][j + 1], t));
    root.setProperty("--t-top", rgb(look[0])); root.setProperty("--t-bot", rgb(look[1]));
    root.setProperty("--t-glow", rgb(look[2])); root.setProperty("--t-water", rgb(look[3]));
    document.body.dataset.sky = e < -6 ? "night" : e < 4 ? "dusk" : e < 14 ? "golden" : "day";
    return { H, e, R };
  };
})();
/* Shared behaviour for every page. Content lives in data.js (projects, art) and learn.js (iWannaLearn). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const B = window.IMG_BASE || "";
  const img = (f, w = 1024) => !f ? "" : /^(https?:|assets\/)/.test(f) ? f : B.startsWith("http") ? `${B}${f}?scale-down-to=${w}` : B + f;
  const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } },
                  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const reduceMotion = () => document.documentElement.classList.contains("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const zoomBtn = (full, thumb, alt, cls = "") =>
    `<button class="zoom ${cls}" data-full="${full}" aria-label="Enlarge image: ${esc(alt)}"><img loading="lazy" src="${thumb}" alt="${esc(alt)}"></button>`;

  /* ═════════════════════════ ACCESSIBILITY ═════════════════════════
     Text size · high contrast · reduce motion · read aloud.
     Settings are remembered on this device and apply on every page.
     The panel's contents are built here, so every page gets the same,
     fully labelled controls without editing the HTML files.            */
  const root = document.documentElement;
  const sysCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SIZES = [1, 1.15, 1.3, 1.5];
  const prefs = {
    size: Math.min(SIZES.length - 1, Math.max(0, +(store.get("a11y-size") || 0))),
    contrast: store.get("a11y-contrast") === "1",
    calm: store.get("a11y-calm") === null ? sysCalm : store.get("a11y-calm") === "1",
    figs: store.get("a11y-figs") !== "0"                // the little stick figures on the titles
  };
  const announce = (() => {                            // polite status messages for screen readers
    const live = document.createElement("div");
    live.className = "vh"; live.setAttribute("role", "status"); live.setAttribute("aria-live", "polite");
    document.body.appendChild(live);
    return msg => { live.textContent = ""; setTimeout(() => live.textContent = msg, 60); };
  })();
  const apply = () => {
    root.style.setProperty("--scale", 1);
    root.style.setProperty("--zoom", SIZES[prefs.size]);
    root.classList.toggle("contrast", prefs.contrast);
    root.classList.toggle("calm", prefs.calm);
    root.classList.toggle("no-figs", !prefs.figs);
    document.dispatchEvent(new CustomEvent("a11y:change", { detail: { ...prefs } }));
    window.dispatchEvent(new Event("resize"));        // lets the cave people re-find the letters
  };
  apply();

  const panel = $("#a11y-panel"), toggle = $("#a11y-toggle");
  if (panel && toggle) {
    panel.innerHTML = `
      <div class="row"><span id="a11y-size-label">Text size <output id="a11y-size-out" aria-live="polite"></output></span>
        <span><button type="button" id="a11y-smaller" aria-label="Make text smaller">A−</button><button type="button" id="a11y-bigger" aria-label="Make text larger">A+</button></span></div>
      <div class="row"><span id="a11y-contrast-label">High contrast</span><button type="button" id="a11y-contrast" aria-labelledby="a11y-contrast-label" aria-pressed="false"></button></div>
      <div class="row"><span id="a11y-calm-label">Reduce motion</span><button type="button" id="a11y-calm" aria-labelledby="a11y-calm-label" aria-pressed="false"></button></div>
      <div class="row"><span id="a11y-figs-label">Little figures</span><button type="button" id="a11y-figs" aria-labelledby="a11y-figs-label" aria-pressed="true"></button></div>
      <div class="row read">
        <button type="button" id="a11y-listen" class="wide">Read this page aloud</button>
        <button type="button" id="a11y-stop" hidden>Stop</button>
      </div>
      <p class="hint" id="a11y-read-status" aria-live="polite"></p>`;
    const sizeOut = $("#a11y-size-out");
    const paint = () => {
      sizeOut.textContent = Math.round(SIZES[prefs.size] * 100) + "%";
      $("#a11y-smaller").disabled = prefs.size === 0;
      $("#a11y-bigger").disabled = prefs.size === SIZES.length - 1;
      for (const [id, on] of [["#a11y-contrast", prefs.contrast], ["#a11y-calm", prefs.calm], ["#a11y-figs", prefs.figs]]) {
        const b = $(id); b.setAttribute("aria-pressed", on); b.textContent = on ? "On" : "Off";
      }
    };
    paint();
    const setOpen = open => {
      panel.hidden = !open; toggle.setAttribute("aria-expanded", open);
      if (open) panel.querySelector("button:not([disabled])").focus();
    };
    toggle.addEventListener("click", () => setOpen(panel.hidden));
    panel.addEventListener("keydown", e => { if (e.key === "Escape") { setOpen(false); toggle.focus(); } });
    document.addEventListener("click", e => { if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) setOpen(false); });

    const save = () => { store.set("a11y-size", prefs.size); store.set("a11y-contrast", prefs.contrast ? "1" : "0"); store.set("a11y-calm", prefs.calm ? "1" : "0"); store.set("a11y-figs", prefs.figs ? "1" : "0"); };
    $("#a11y-bigger").onclick = () => { prefs.size = Math.min(SIZES.length - 1, prefs.size + 1); save(); apply(); paint(); announce(`Text size ${sizeOut.textContent}`); };
    $("#a11y-smaller").onclick = () => { prefs.size = Math.max(0, prefs.size - 1); save(); apply(); paint(); announce(`Text size ${sizeOut.textContent}`); };
    $("#a11y-contrast").onclick = () => { prefs.contrast = !prefs.contrast; save(); apply(); paint(); announce(`High contrast ${prefs.contrast ? "on" : "off"}`); };
    $("#a11y-calm").onclick = () => { prefs.calm = !prefs.calm; save(); apply(); paint(); announce(`Reduce motion ${prefs.calm ? "on" : "off"}`); };
    $("#a11y-figs").onclick = () => { prefs.figs = !prefs.figs; save(); apply(); paint(); announce(`Little figures ${prefs.figs ? "shown" : "hidden"}`); };

    /* ── read aloud ──────────────────────────────────────────────────
       Reads the page one block at a time (heading, paragraph, list item,
       table row), highlighting what it's reading. Long text is split into
       sentences so Chrome doesn't cut off mid-page. Pause / resume / stop
       work in every browser that has speech (Chrome, Edge, Safari, Firefox
       on Mac/Windows, iOS, Android).                                      */
    const listen = $("#a11y-listen"), stopBtn = $("#a11y-stop"), status = $("#a11y-read-status");
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
      listen.disabled = true; listen.textContent = "Read aloud unavailable";
      status.textContent = "This browser can't read pages aloud. Try Chrome, Edge or Safari, or your device's screen reader.";
    } else {
      let voice = null;
      const pickVoice = () => {
        const vs = synth.getVoices();
        voice = vs.find(v => /^en(-|_)US/i.test(v.lang) && v.localService) || vs.find(v => /^en/i.test(v.lang)) || vs[0] || null;
      };
      pickVoice(); if ("onvoiceschanged" in synth) synth.onvoiceschanged = pickVoice;

      const SEL = "h1,h2,h3,h4,p,li,dt,dd,figcaption,caption,tr";
      const textOf = el => {
        const c = el.cloneNode(true);
        c.querySelectorAll('[aria-hidden="true"],script,style,button.zoom').forEach(n => n.remove());
        if (el.tagName === "TR") return [...c.children].map(td => td.textContent.trim()).filter(Boolean).join(", ");
        return c.textContent.replace(/\s+/g, " ").trim();
      };
      const visible = el => !el.closest('[hidden],[aria-hidden="true"],.crumb,.pager') && (el.offsetParent !== null || el.closest(".vh"));
      const collect = () => [...$("main").querySelectorAll(SEL)]
        .filter(el => !el.querySelector(SEL) && visible(el))       // the innermost readable blocks, in page order
        .map(el => ({ el, text: textOf(el) })).filter(b => b.text);
      const chunks = text => (text.match(/[^.!?;:]+[.!?;:]*\s*/g) || [text])
        .reduce((out, s) => { const last = out[out.length - 1]; if (last && (last + s).length < 180) out[out.length - 1] = last + s; else out.push(s); return out; }, [])
        .map(s => s.trim()).filter(Boolean);

      let blocks = [], bi = 0, ci = 0, mode = "idle", runId = 0;   // mode: idle | reading | paused
      const mark = el => {
        document.querySelectorAll(".reading").forEach(n => n.classList.remove("reading"));
        if (el) { el.classList.add("reading"); el.scrollIntoView({ block: "center", behavior: prefs.calm ? "auto" : "smooth" }); }
      };
      const ui = () => {
        listen.textContent = mode === "reading" ? "Pause" : mode === "paused" ? "Resume reading" : "Read this page aloud";
        listen.setAttribute("aria-pressed", mode === "reading");
        stopBtn.hidden = mode === "idle";
      };
      const speakNext = id => {
        if (id !== runId || mode !== "reading") return;
        if (bi >= blocks.length) { stop(true); return; }
        const b = blocks[bi], parts = chunks(b.text);
        if (ci === 0) mark(b.el);
        if (ci >= parts.length) { bi++; ci = 0; speakNext(id); return; }
        const u = new SpeechSynthesisUtterance(parts[ci]);
        if (voice) u.voice = voice; u.lang = (voice && voice.lang) || "en-US"; u.rate = 1;
        let moved = false;
        const next = () => { if (moved) return; moved = true; clearTimeout(guard); ci++; speakNext(id); };
        u.onend = next;
        u.onerror = e => {
          if (id !== runId) return;
          if (e.error === "interrupted" || e.error === "canceled") return;
          if (e.error === "not-allowed" || e.error === "synthesis-unavailable" || e.error === "synthesis-failed" || e.error === "audio-hardware" || e.error === "voice-unavailable") {
            stop(false); status.textContent = "Your browser couldn't start reading. Check that your sound is on, or try Chrome, Edge or Safari."; return;
          }
          next();
        };
        // safety net: some browsers occasionally never fire "end"
        const guard = setTimeout(() => { if (!synth.speaking && !synth.pending) next(); }, Math.max(4000, parts[ci].length * 140));
        try { synth.speak(u); } catch (err) { clearTimeout(guard); stop(false); status.textContent = "Your browser couldn't start reading. Check that your sound is on, or try Chrome, Edge or Safari."; return; }
        status.textContent = `Reading ${bi + 1} of ${blocks.length}`;
      };
      const start = () => {
        synth.cancel(); runId++;
        blocks = collect(); bi = 0; ci = 0; mode = "reading"; ui();
        if (!blocks.length) { stop(false); status.textContent = "There's nothing to read on this page yet."; return; }
        // Chrome needs a moment after cancel()
        const id = runId; setTimeout(() => speakNext(id), 120);
      };
      const pause = () => { mode = "paused"; runId++; synth.cancel(); ui(); status.textContent = "Paused"; };   // cancel+remember is reliable on every browser
      const resume = () => { mode = "reading"; runId++; ui(); const id = runId; setTimeout(() => speakNext(id), 120); };
      function stop(finished) {
        runId++; mode = "idle"; synth.cancel(); mark(null); ui();
        status.textContent = finished ? "Finished reading" : "";
      }
      listen.onclick = () => mode === "idle" ? start() : mode === "reading" ? pause() : resume();
      stopBtn.onclick = () => { stop(false); listen.focus(); };
      document.addEventListener("keydown", e => { if (e.key === "Escape" && mode !== "idle" && !document.querySelector(".viewer:not([hidden])")) stop(false); });
      addEventListener("pagehide", () => synth.cancel());
      ui();
    }
  }

  /* ───────── "who's visiting?" — tailors the start-here list ───────── */
  const PATHS = {
    recruiter: { note: "Shipped hardware, a paper, three awards.", items: [
      ["project.html?p=abb-elsp", "A mechanism I designed that shipped at ABB", "20,000 UL-98 cycles"],
      ["project.html?p=abb-nema", "Taking a part from concept to production release", "UL-67, injection molded"],
      ["https://www.sciencedirect.com/science/article/pii/S2405580825003838?via%3Dihub", "My first paper", "Biochemistry and Biophysics Reports"],
      ["#formerly", "Experience and awards", ""] ] },
    engineer: { note: "The analysis behind the decisions.", items: [
      ["project.html?p=knee-brace", "Sizing a hinge pin to SF 9.9 under 2030 N", "clevis joint, double shear"],
      ["project.html?p=plasma", "Why fluorine wrecked our plasma uniformity", "EDX, 30+ SDBD devices"],
      ["project.html?p=recycling-sorter", "Encoder-free gate positioning from a calibrated constant", "Arduino C++"],
      ["project.html?p=li-ion-soh", "Reading battery health from heat flow", "thesis, in progress"] ] },
    curious: { note: "The fun ones.", items: [
      ["project.html?p=voxvest", "VoxVest, a wearable we built in 24 hours for deafblind people", ""],
      ["project.html?p=manta-ray", "MantaRay, a robot manta ray that collects marina plastic", ""],
      ["art.html", "Things I make for fun", ""],
      ["learn.html", "iWannaLearn: one new thing every week", ""] ] }
  };
  const picker = $("#paths");
  if (picker) {
    const list = $("#start-list"), note = $("#start-note");
    const choose = (k, save) => {
      picker.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.path === k));
      const p = PATHS[k]; note.textContent = p.note;
      list.innerHTML = p.items.map(([href, t, m]) => `<li><a href="${href}">${esc(t)}</a>${m ? ` <span class="dim">· ${esc(m)}</span>` : ""}</li>`).join("");
      if (save) store.set("path", k);
    };
    picker.addEventListener("click", e => { const b = e.target.closest("button[data-path]"); if (b) choose(b.dataset.path, true); });
    const saved = store.get("path"); if (saved && PATHS[saved]) choose(saved, false);
  }

  const P = (window.PROJECTS || []).filter(p => !p.archived);   // archived: true in data.js hides a project everywhere
  const L = window.LEARN || [];
  // highlights first, then engineering in preisha's order (anything not listed keeps its data.js order), then design.
  // the projects page and the previous/next links on each project both use this order
  const HL = (window.HIGHLIGHTS || ["abb-elsp", "abb-nema", "voxvest"]).filter(s => P.some(p => p.slug === s));
  const ORDER = ["li-ion-soh", "plasma", "manta-ray", "fyre", "mems"];
  const rank = p => { const i = ORDER.indexOf(p.slug); return i < 0 ? ORDER.length + P.indexOf(p) : i; };
  const inGroup = g => P.filter(p => p.group === g && !HL.includes(p.slug)).sort((a, b) => rank(a) - rank(b));
  const inOrder = [...HL.map(s => P.find(p => p.slug === s)), ...inGroup("eng"), ...inGroup("design")];
  const param = k => new URLSearchParams(location.search).get(k);
  const md = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });   // "Dec 10"
  const long = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const inline = t => esc(t).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
  const renderBody = body => { let out = "", ul = false;
    (body || []).forEach(b => {
      if (b.startsWith("- ")) { if (!ul) { out += "<ul>"; ul = true; } out += `<li>${inline(b.slice(2))}</li>`; return; }
      if (ul) { out += "</ul>"; ul = false; }
      const fig = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (fig) { out += `<figure class="body-fig"><img loading="lazy" src="${esc(fig[2])}" alt="${esc(fig[1])}">${fig[1] ? `<figcaption>${esc(fig[1])}</figcaption>` : ""}</figure>`; return; }
      if (b.startsWith("> ")) { out += `<blockquote>${inline(b.slice(2))}</blockquote>`; return; }
      out += b.startsWith("## ") ? `<h2>${inline(b.slice(3))}</h2>` : `<p>${inline(b)}</p>`;
    });
    return out + (ul ? "</ul>" : ""); };
  const pager = (list, i, href, label) => {
    const prev = list[i - 1], next = list[i + 1];
    return `<nav class="pager" aria-label="More ${label}">${prev ? `<a href="${href(prev)}"><span>← previous</span>${esc(prev.title)}</a>` : ""}${next ? `<a class="next" href="${href(next)}"><span>next →</span>${esc(next.title)}</a>` : ""}</nav>`; };
  const notFound = (el, back, label) => { el.innerHTML = `<h1>Not found</h1><p>That page doesn't exist. <a href="${back}">See all ${label}</a>.</p>`; };

  /* ───────── iWannaLearn on the home page (latest 3) ───────── */
  const latest = $("#latest-learn");
  if (latest) latest.innerHTML = L.slice(0, 3).map(e => `<li><span class="d"><time datetime="${e.date}">${md(e.date)}</time></span><span><a href="entry.html?e=${e.slug}">${esc(e.title)}</a> <span class="dim">· ${esc(e.subject)}</span></span></li>`).join("") || "<li><span>Week one starts soon.</span></li>";

  /* ───────── iWannaLearn list ───────── */
  const learnList = $("#learn-list");
  if (learnList) {
    $("#learn-count").textContent = `(${L.length})`;
    const years = [...new Set(L.map(e => e.date.slice(0, 4)))];
    learnList.innerHTML = years.map(y => { const rows = L.filter(e => e.date.startsWith(y));
      return `<table class="index"><caption>${y}<span>(${rows.length})</span></caption>
        <thead><tr><th scope="col">${esc(window.SITE?.labels?.date || "date")}</th><th scope="col">${esc(window.SITE?.labels?.title || "title")}</th><th scope="col">${esc(window.SITE?.labels?.subject || "subject")}</th></tr></thead><tbody>` +
        rows.map(e => `<tr><td class="date"><time datetime="${e.date}">${md(e.date)}</time></td>
          <td>${e.star ? '<span class="star" aria-label="favorite">★</span>' : ""}<a href="entry.html?e=${e.slug}">${esc(e.title)}</a></td>
          <td class="subj">${esc(e.subject)}</td></tr>`).join("") + "</tbody></table>"; }).join("");
  }

  /* ───────── reading list next to iLearn ───────── */
  const shelf = $("#shelf");
  /* ── recs: visitors recommend a book. They type however they like; Open Library's search
        turns that into a real title + author before anything is sent. ── */
  const RECS_URL = window.SITE?.recsUrl || "";   // where recs are saved and read from (set in data.js)
  // the browser remembers a half-written rec ("rec-draft") and the edit keys of recs this visitor sent ("my-recs")
  const jstore = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  let recsCache = null;
  const recsPane = () => `<div class="recs">
      <div class="rec-view"><select class="rec-switch" aria-label="Recs view">
        <option value="list">recommended books</option><option value="form">recommend a book</option></select></div>
      <div class="rec-pane-list"><ol class="titles rec-list" aria-live="polite"><li class="dim">${RECS_URL ? "loading…" : "no recs yet. be the first."}</li></ol>
        <button type="button" class="rec-go">recommend a book →</button></div>
      <form class="rec-form" autocomplete="off" hidden>
        <div class="rec-search"><input id="rec-q" type="search" placeholder="title or author, any spelling" aria-label="Search for a book" aria-describedby="rec-hint" aria-autocomplete="list" aria-controls="rec-opts" aria-expanded="false" role="combobox">
          <ul class="rec-opts" id="rec-opts" role="listbox" hidden></ul></div>
        <p class="rec-pick" hidden></p>
        <input class="rec-name" name="from" placeholder="your name (optional)" maxlength="60" aria-label="Your name (optional)">
        <input class="rec-why" name="why" placeholder="why should I read it? (optional)" maxlength="280" aria-label="Why should I read it? (optional)">
        <div class="rec-actions"><button type="submit" class="rec-send" disabled>send rec</button><button type="button" class="rec-cancel" hidden>cancel</button></div>
        <p class="rec-hint dim" id="rec-hint" role="status"></p>
      </form></div>`;
  const recRow = r => `<li${r.id ? ` data-rec="${esc(r.id)}"` : ""}><span class="t">${esc(r.title)}</span>${r.author ? `<span class="a">${esc(r.author)}</span>` : ""}${r.from || r.why ? `<span class="from">${r.from ? "from " + esc(r.from) : ""}${r.from && r.why ? ": " : ""}${r.why ? "“" + esc(r.why) + "”" : ""}</span>` : ""}${r.id && jstore.get("my-recs", {})[r.id] ? `<button type="button" class="rec-edit" data-id="${esc(r.id)}">edit</button>` : ""}</li>`;
  const showRecs = () => { const ol = $(".rec-list"); if (!ol || !recsCache) return;
    ol.innerHTML = recsCache.length ? recsCache.map(recRow).join("") : `<li class="dim">no recs yet. be the first.</li>`; };
  const loadRecs = async () => { if (!RECS_URL || recsCache) return showRecs();
    try { const r = await fetch(RECS_URL, { cache: "no-store" }); recsCache = (await r.json()).recs || []; }
    catch { recsCache = []; const ol = $(".rec-list"); if (ol) { ol.innerHTML = `<li class="dim">couldn't load recs right now.</li>`; return; } }
    showRecs(); };
  // the Apps Script answers a text/plain POST with JSON, so no preflight and we still learn if it saved
  const postRec = async body => { const r = await fetch(RECS_URL, { method: "POST", body: JSON.stringify(body) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || "not saved"); return j; };
  const wireRecs = () => {
    const form = $(".rec-form"); if (!form) return;
    loadRecs();
    const sw = $(".rec-switch"), listP = $(".rec-pane-list"), go = $(".rec-go");
    const q = $("#rec-q"), opts = $("#rec-opts"), pickP = $(".rec-pick", form), send = $(".rec-send", form), hint = $(".rec-hint", form);
    const nameI = $(".rec-name", form), whyI = $(".rec-why", form), cancel = $(".rec-cancel", form);
    let picked = null, editing = null, timer, seq = 0, found = [];
    const view = v => { sw.value = v; listP.hidden = v !== "list"; form.hidden = v !== "form"; if (v === "form" && !picked) q.focus({ preventScroll: true }); };
    // save progress: anything typed or picked is kept in this browser until the rec is sent
    const saveDraft = () => { if (editing) return;
      const d = { picked, q: q.value, from: nameI.value, why: whyI.value };
      jstore.set("rec-draft", picked || d.q.trim() || d.from.trim() || d.why.trim() ? d : null);
      go.textContent = jstore.get("rec-draft") ? "finish your rec →" : "recommend a book →"; };
    const ready = () => { send.disabled = !picked || !RECS_URL; if (!RECS_URL) hint.textContent = "recs open soon"; };
    const close = () => { opts.hidden = true; q.setAttribute("aria-expanded", "false"); };
    const choose = (b, quiet) => { picked = { title: b.title, author: b.author || "" }; close(); q.value = "";
      pickP.hidden = false; pickP.innerHTML = `<span class="t">${esc(picked.title)}</span>${picked.author ? `<span class="a">${esc(picked.author)}</span>` : ""}<button type="button" class="rec-x" aria-label="Pick a different book">×</button>`;
      $(".rec-x", pickP).onclick = () => { picked = null; pickP.hidden = true; ready(); saveDraft(); q.focus(); };
      ready(); if (!quiet) { saveDraft(); hint.textContent = ""; } };
    const reset = () => { editing = null; picked = null; pickP.hidden = true; q.value = ""; nameI.value = ""; whyI.value = "";
      send.textContent = "send rec"; cancel.hidden = true; ready(); };
    const startEdit = id => { const r = (recsCache || []).find(x => x.id === id); if (!r) return;
      editing = id; choose(r, true); nameI.value = r.from || ""; whyI.value = r.why || "";
      send.textContent = "save changes"; cancel.hidden = false; hint.textContent = ""; view("form"); };
    cancel.onclick = () => { reset(); restore(); view("list"); };
    sw.onchange = () => { if (editing && sw.value === "list") { reset(); restore(); } view(sw.value); };
    go.onclick = () => view("form");
    listP.addEventListener("click", e => { const b = e.target.closest(".rec-edit"); if (b) startEdit(b.dataset.id); });
    // a typed title can always be sent as is, in case search doesn't know the book
    const asTyped = text => `<li role="option" id="rec-o${found.length}" data-i="${found.length}" class="typed"><span class="t">use “${esc(text)}”</span><span class="a">as I typed it</span></li>`;
    const search = async text => {
      const me = ++seq; hint.textContent = "searching…";
      let docs = [];
      try { const u = "https://openlibrary.org/search.json?" + new URLSearchParams({ q: text, fields: "title,author_name,first_publish_year,edition_count", limit: "12" });
        docs = (await (await fetch(u)).json()).docs || []; } catch {}
      if (me !== seq) return;
      const seen = new Set();   // most-printed edition first, one row per title + author
      found = docs.filter(d => d.title && d.author_name).sort((a, b) => (b.edition_count || 0) - (a.edition_count || 0))
        .map(d => ({ title: d.title, author: d.author_name.slice(0, 2).join(" and "), year: d.first_publish_year }))
        .filter(b => { const k = (b.title + "|" + b.author).toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, 6);
      opts.innerHTML = found.map((b, i) => `<li role="option" id="rec-o${i}" data-i="${i}"><span class="t">${esc(b.title)}</span><span class="a">${esc(b.author)}${b.year ? " · " + b.year : ""}</span></li>`).join("") + asTyped(text);
      found.push({ title: text, author: "" });
      opts.hidden = false; q.setAttribute("aria-expanded", "true");
      hint.textContent = found.length > 1 ? "" : "no matches, but you can still send it as typed.";
    };
    q.addEventListener("input", () => { clearTimeout(timer); saveDraft(); const t = q.value.trim();
      if (t.length < 2) { close(); hint.textContent = ""; return; } timer = setTimeout(() => search(t), 280); });
    [nameI, whyI].forEach(i => i.addEventListener("input", saveDraft));
    opts.addEventListener("mousedown", e => { const li = e.target.closest("li"); if (li) { e.preventDefault(); choose(found[+li.dataset.i]); } });
    q.addEventListener("keydown", e => { const items = [...opts.children];
      if (e.key === "Enter" && (opts.hidden || !items.length)) { e.preventDefault(); return; }
      if (opts.hidden || !items.length) return;
      let i = items.findIndex(li => li.getAttribute("aria-selected") === "true");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); i = (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach((li, k) => li.setAttribute("aria-selected", k === i)); q.setAttribute("aria-activedescendant", items[i].id); }
      else if (e.key === "Enter") { e.preventDefault(); choose(found[i >= 0 ? i : 0]); }
      else if (e.key === "Escape") close(); });
    q.addEventListener("blur", () => setTimeout(close, 150));
    const restore = () => { const d = jstore.get("rec-draft"); if (!d) return saveDraft();
      if (d.picked) choose(d.picked, true); q.value = d.q || ""; nameI.value = d.from || ""; whyI.value = d.why || ""; saveDraft(); };
    restore();
    form.addEventListener("submit", async e => { e.preventDefault(); if (!picked || !RECS_URL) return;
      send.disabled = true; hint.textContent = editing ? "saving…" : "sending…";
      const rec = { title: picked.title, author: picked.author, from: nameI.value.trim(), why: whyI.value.trim() };
      try {
        if (editing) { const mine = jstore.get("my-recs", {});
          await postRec({ action: "edit", id: editing, key: mine[editing], ...rec });
          Object.assign((recsCache || []).find(x => x.id === editing) || {}, rec);
        } else {
          const j = await postRec({ action: "add", ...rec });
          jstore.set("my-recs", { ...jstore.get("my-recs", {}), [j.id]: j.key });
          (recsCache ||= []).unshift({ id: j.id, ...rec }); jstore.set("rec-draft", null);
        }
        reset(); saveDraft(); showRecs(); view("list"); hint.textContent = "";
      } catch { hint.textContent = "that didn't save. your rec is still here, try again?"; send.disabled = false; } });
  };

  // drawn by a function so edit mode can redraw it after moving a book (window.drawShelf("read"))
  const drawShelf = (open = "next") => { const BK = window.BOOKS || {};
    const hue = t => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 210);
    const named = b => b.link ? `<a href="${esc(b.link)}">${esc(b.title)}</a>` : esc(b.title);
    const now = BK.reading;
    // every book lies flat in a pile; thickness, length and colour come from the title so they stay the same between visits
    // colours from an impressionist library in autumn light: burnt orange, amber, wine, violet, window blue, rose
    const LACE = "#fbeed3";
    const INK = "#2a1510";
    const INKS = [["#c9572a", LACE], ["#f0c76a", INK], ["#6e2436", LACE], ["#9cc5e4", INK], ["#5b3f8c", LACE], ["#e7a0b2", INK],
      ["#2d6f74", LACE], ["#e8913a", INK], ["#4a2318", "#f0c76a"], ["#b7a3dc", INK], ["#8a9a52", LACE], ["#f4e2bd", "#6e2436"],
      ["#9b3a2a", LACE], ["#3b4f8f", "#f0c76a"]];
    const seed = t => [...String(t)].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381);
    const book = (b, k, off, list) => { const h = seed(b.title), [bg, fg] = INKS[(k + off) % INKS.length];
      return `<li class="hb" data-book="${list}:${k}" style="--bg:${bg};--fg:${fg};--t:${36 + h % 10}px;--len:${90 + (h >> 4) % 10}%;--x:${((h >> 8) % 15) - 7}px" title="${esc(b.title)}${b.author ? " · " + esc(b.author) : ""}">
        <span class="t">${named(b)}</span>${b.author ? `<span class="a">${esc(b.author)}</span>` : ""}</li>`; };
    const tabs = [["next", "next", BK.next, 0], ["read", "read", BK.read, 4], ["later", "backlog", BK.later, 9]].filter(t => (t[2] || []).length)
      .concat([["recs", "recommend", [], 0]]);   // recs: books other people recommend, filled in by drawRecs()
    const first = Math.max(0, tabs.findIndex(t => t[0] === open));
    shelf.innerHTML = (now ? `<section class="now" data-book="reading"><h2 class="shelf-label"><span class="pulse" aria-hidden="true"></span><span>${esc(window.SITE?.labels?.reading || "currently reading")}</span></h2>
        <div class="open-book" aria-hidden="true"><span></span><span></span></div>
        <p class="bt">${named(now)}</p>${now.author ? `<p class="ba">${esc(now.author)}</p>` : ""}</section>` : "") +
      (tabs.length ? `<div class="seg" role="tablist" aria-label="Reading lists">${tabs.map(([id, name, list], k) =>
          `<button role="tab" id="tab-${id}" aria-controls="pane-${id}" aria-selected="${k === first}" tabindex="${k === first ? 0 : -1}">${name}</button>`).join("")}</div>` +
        tabs.map(([id, , list, off], k) => `<div class="pane pane-${id}" role="tabpanel" id="pane-${id}" aria-labelledby="tab-${id}" tabindex="0"${k !== first ? " hidden" : ""}>${id === "recs" ? recsPane() : id === "later"
          ? `<ol class="titles">${list.map((b, i) => `<li data-book="later:${i}"><span class="t">${named(b)}</span>${b.author ? `<span class="a">${esc(b.author)}</span>` : ""}</li>`).join("")}</ol>`   // the backlog is long: a plain list, not a pile
          : `<ol class="stack">${list.map((b, i) => book(b, i, off, id)).join("")}</ol>`}</div>`).join("") : "");
    const tabBtns = [...shelf.querySelectorAll('[role="tab"]')];
    const pick = btn => tabBtns.forEach(x => { const on = x === btn; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
      $("#" + x.getAttribute("aria-controls")).hidden = !on; });
    tabBtns.forEach((btn, k) => { btn.addEventListener("click", () => pick(btn));
      btn.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
        const to = tabBtns[(k + d + tabBtns.length) % tabBtns.length]; pick(to); to.focus(); e.preventDefault(); }); });
    shelf.hidden = !shelf.innerHTML;
    wireRecs();
  };
  if (shelf) { drawShelf(); window.drawShelf = drawShelf; }

  /* ───────── single iWannaLearn entry ───────── */
  const entry = $("#entry");
  if (entry) {
    const i = L.findIndex(e => e.slug === param("e")), e = L[i];
    if (!e) notFound(entry, "learn.html", "entries");
    else {
      document.title = `${e.title} — iLearn — Preisha Mishra`;
      const src = (e.sources || []).length ? `<h2>${esc(window.SITE?.labels?.sources || "sources")}</h2><ul class="sources">${e.sources.map(([t, u]) => `<li><a href="${esc(u)}">${esc(t)}</a></li>`).join("")}</ul>` : "";
      entry.innerHTML = `<p class="crumb"><a href="learn.html">← iLearn</a></p>
        <h1>${esc(e.title)}</h1>
        <p class="meta"><time datetime="${e.date}">${long(e.date)}</time> · ${esc(e.subject)}${e.kind ? " · " + esc(e.kind) : ""}</p>
        ${renderBody(e.body)}${src}${pager(L, i, x => `entry.html?e=${x.slug}`, "entries")}`;
    }
  }

  /* ───────── project cards (home "selected work" + projects page) ─────────
     Projects whose photos shouldn't be pushed to the front (the NDA thesis)
     get a plain title tile instead of their thumbnail. */
  const NO_PHOTO = [];
  const pic = p => NO_PHOTO.includes(p.slug) ? "" : p.thumb;
  // a short silent clip that loops like a gif; holds on its poster for reduce-motion
  const loopVid = f => { const poster = img(f.replace(/\.mp4$/i, "-poster.jpg"));
    return `<video class="loop" src="${img(f)}" poster="${poster}" ${reduceMotion() ? "" : "autoplay "}muted loop playsinline preload="metadata" aria-hidden="true"></video>`; };
  const card = (p, big) => { const t = pic(p);
    return `<li class="card"><a href="project.html?p=${p.slug}">
      <span class="card-img${p.object || p.cover ? ` object${p.bleed ? " bleed" : ""}${p.screen ? " screen" : ""}` : t || p.coverVideo ? "" : " blank"}">${p.coverVideo ? loopVid(p.coverVideo) : p.cover === "manta" ? `<canvas class="manta-cover" role="img" aria-label="Animated MantaRay model, fins flapping"></canvas>` : t ? `<img loading="lazy" src="${img(t, big ? 1024 : 640)}" alt=""${p.focus ? ` style="object-position:${esc(p.focus)}"` : ""}>` : p.metric ? `<span class="stat" aria-hidden="true"><b>${esc(p.metric[0])}</b>${esc(p.metric[1])}</span>` : `<span aria-hidden="true">${esc(p.title)}</span>`}</span>
      <span class="card-t">${esc(p.title)}</span><span class="card-s">${esc(p.card || p.subtitle)}</span></a></li>`; };

  const featured = $("#featured");
  if (featured) featured.innerHTML = (window.FEATURED || []).map(s => P.find(p => p.slug === s)).filter(Boolean).map(p => card(p, true)).join("");

  /* ───────── projects list ───────── */
  const projList = $("#project-list");
  if (projList) {
    $("#project-count").textContent = `(${P.length})`;
    const LB = window.SITE?.labels || {};
    projList.innerHTML = `<section class="highlights"><h2 class="group">${LB.highlights || "highlights"}</h2><ul class="cards framed feat">${inOrder.slice(0, HL.length).map(p => card(p, true)).join("")}</ul></section>` +
      [["eng", LB.eng || "engineering"], ["design", LB.design || "product design"]].map(([g, name]) => { const rows = inGroup(g);
      return `<section><h2 class="group">${name} <span>(${rows.length})</span></h2><ul class="cards framed">${rows.map(p => card(p)).join("")}</ul></section>`; }).join("");
    // sticky section headers get their solid background only while they're stuck (top: -1px makes them dip out of view by 1px)
    const stick = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("stuck", e.intersectionRatio < 1 && e.boundingClientRect.top < 1)), { threshold: 1 });
    projList.querySelectorAll(".group").forEach(h => stick.observe(h));
    // old links like projects.html#plasma go to the new page
    if (location.hash && P.some(p => p.slug === location.hash.slice(1))) location.replace(`project.html?p=${location.hash.slice(1)}`);
  }

  /* ───────── single project ───────── */
  const proj = $("#project");
  if (proj) {
    const p = P.find(p => p.slug === param("p"));
    if (!p) notFound(proj, "projects.html", "projects");
    else {
      document.title = `${p.title} — Preisha Mishra`;
      const item = it => Array.isArray(it) ? `<li><strong>${esc(it[0])}.</strong> ${esc(it[1])}</li>` : `<li>${esc(it)}</li>`;
      // context line, then the key facts as a small grid (labels from the meta keys), no repeats
      const seen = new Set([String(p.subtitle || "").toLowerCase()]);
      const facts = Object.entries(p.meta || {}).filter(([, v]) => { const k = String(v).toLowerCase(); if (!v || [...seen].some(x => x.includes(k))) return false; seen.add(k); return true; });
      const meta = esc(p.subtitle || "");
      const factGrid = facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : "";
      /* optional per-section photos: figs: [[file, caption], ...] shown right under that section */
      const secFigs = s => (s.figs || []).length ? `<div class="figs sec-figs">${s.figs.map(([f, c], k) => { const alt = c || `${s.h}, photo ${k + 1}`;
        if (/\.mp4$/i.test(f)) return `<figure><video src="${img(f)}" poster="${img(f.replace(/\.mp4$/i, "-poster.jpg"))}" controls muted loop playsinline preload="metadata" aria-label="${esc(alt)}"></video></figure>`;
        return `<figure>${zoomBtn(img(f, 2048), img(f, 1024), alt)}</figure>`; }).join("")}</div>` : "";   // captions are alt text only
      const secs = (p.sections || []).map(s => `<h2>${esc(s.h)}</h2>` + (s.p ? `<p>${esc(s.p)}</p>` : "") +
        (s.items ? `<ul>${s.items.map(item).join("")}</ul>` : "") + (s.note ? `<p class="note">${esc(s.note).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')}</p>` : "") + secFigs(s)).join("");
      const heroPic = !p.video && pic(p) && !/\.mp4$/i.test(pic(p)) ? `<figure class="hero-img${p.object ? ` object${p.bleed ? " bleed" : ""}${p.screen ? " screen" : ""}` : ""}"${p.focus ? ` style="--focus:${esc(p.focus)}"` : ""}>${zoomBtn(img(pic(p), 2048), img(pic(p), 1600), `${p.title}`)}</figure>` : "";
      const hero = p.coverVideo ? `<figure class="hero-img">${loopVid(p.coverVideo)}</figure>` : p.cover === "manta" ? `<figure class="hero-img hero-canvas object"><canvas class="manta-cover" role="img" aria-label="Animated MantaRay model, fins flapping"></canvas></figure>` : p.video ? `<figure class="hero-video${p.vertical ? " vertical" : ""}"><video src="${img(p.video)}" poster="${img(p.video.replace(/\.mp4$/i, "-poster.jpg"))}" controls playsinline preload="metadata" aria-label="${esc(p.title)} video"></video></figure>` : heroPic;
      const gal = (p.gallery || []).filter(([f]) => (!heroPic || hero !== heroPic || f !== pic(p)) && f !== p.coverVideo);
      const statBand = p.stats ? `<div class="big-stats">${p.stats.map(([n, l]) => `<div><b data-n="${esc(n)}">${esc(n)}</b><span>${esc(l)}</span></div>`).join("")}</div>` : "";
      const figs = gal.length ? `<h2>${esc(p.mosaic || window.SITE?.labels?.figures || "figures")}</h2><div class="figs${p.mosaic ? " mosaic" : ""}">${gal.map(([f, c], k) => { const alt = c || `${p.title}, figure ${k + 1}`;
        if (/\.mp4$/i.test(f)) return `<figure><video src="${img(f)}" poster="${img(f.replace(/\.mp4$/i, "-poster.jpg"))}" controls muted loop playsinline preload="metadata" aria-label="${esc(alt)}"></video></figure>`;
        return `<figure>${zoomBtn(img(f, 2048), img(f, 1024), alt)}</figure>`; }).join("")}</div>` : "";
      // three short lines at the top for anyone skimming
      const gist = p.gist ? `<dl class="gist">${p.gist.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : "";
      const link = p.link ? ` <a href="${esc(p.link[1])}"><span>${esc(p.link[0])}</span> ↗</a>` : "";
      proj.innerHTML = `<p class="crumb"><a href="projects.html">← projects</a></p>
        <h1>${esc(p.title)}</h1><p class="meta">${meta}</p>${gist}${hero}${statBand}${factGrid}
        <p class="lede">${esc(p.lede)}${link}</p>${p.comingSoon ? `<p class="note">write-up coming soon.</p>` : ""}${secs}${figs}
        <p class="ask">${esc(window.SITE?.labels?.ask || "Want to talk about this project?")} <a href="mailto:preisha1mishra@gmail.com">${esc(window.SITE?.labels?.askLink || "Get in touch")}</a>.</p>
        ${pager(inOrder, inOrder.indexOf(p), x => `project.html?p=${x.slug}`, "projects")}`;
      // big numbers count up the first time they scroll into view
      const nums = [...proj.querySelectorAll(".big-stats b[data-n]")];
      const editing = /[?&#]edit\b/.test(location.search + location.hash) || (() => { try { return sessionStorage.getItem("edit-on"); } catch { return null; } })();
      if (nums.length && !reduceMotion() && !editing) {
        const run = b => { const m = b.dataset.n.match(/^(\D*)([\d,]+)(.*)$/); if (!m) return; const end = +m[2].replace(/,/g, ""), t0 = performance.now();
          const step = now => { const k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
            b.textContent = m[1] + Math.round(end * e).toLocaleString("en-US") + (k === 1 ? m[3] : ""); if (k < 1) requestAnimationFrame(step); };
          requestAnimationFrame(step); };
        nums.forEach(b => b.textContent = b.dataset.n.replace(/[\d,]+/, "0").replace(/\+$/, ""));
        const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { threshold: .6 });
        nums.forEach(b => io.observe(b));
      }
    }
  }

  /* ───────── art page ───────── */
  const art = $("#art");
  if (art) { const alts = window.SITE?.artAlt || [], caps = window.SITE?.artCap || [];
    const figs = (window.SITE?.art || []).map((f, i) => `<figure class="art-fig">${zoomBtn(img(f, 2048), img(f, 1024), alts[i] || `Artwork by Preisha, piece ${i + 1}`, "art-item")}${caps[i] ? `<figcaption>${esc(caps[i])}</figcaption>` : ""}</figure>`);
    // columns fill top to bottom, so paintings and logos each get their own block to keep the paintings on top
    const cut = figs.length - (window.SITE?.artLogos || 0);
    art.innerHTML = [figs.slice(0, cut), figs.slice(cut)].filter(g => g.length).map(g => `<div class="gallery">${g.join("")}</div>`).join(""); }


  /* ───────── card cover → project hero morph (cross-document view transitions; style in style.css) ─────────
     only the card you opened carries the name, so going forward it grows into the hero and coming back it shrinks into place */
  const coverOf = url => { const m = /[?&]p=([^&#]+)/.exec(url || ""); return m && document.querySelector(`.card a[href="project.html?p=${m[1]}"] .card-img`); };
  const nameCover = (el, vt) => { if (!el || reduceMotion()) return; el.style.viewTransitionName = "cover"; vt?.finished.finally(() => el.style.viewTransitionName = ""); };
  addEventListener("pageswap", e => { if (e.viewTransition) nameCover(coverOf(e.activation?.entry?.url), e.viewTransition); });
  addEventListener("pagereveal", e => { if (e.viewTransition) nameCover(coverOf(window.navigation?.activation?.from?.url), e.viewTransition); });

  /* ───────── image viewer (accessible dialog) ─────────
     grows out of the thumbnail you tapped (300ms ease-out), shrinks back faster (150ms ease-in),
     locks page scroll while open, no caption (alt text stays on the img) */
  const v = document.createElement("div");
  v.className = "viewer"; v.hidden = true; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", "Enlarged image");
  v.innerHTML = `<button class="viewer-close">Close ✕</button><img alt="">`;
  document.body.appendChild(v);
  const vim = v.querySelector("img");
  let opener = null, closing = false;
  const fromThumb = thumb => {   // transform + crop that put the big image exactly over the thumbnail
    const a = thumb.getBoundingClientRect(), z = vim.getBoundingClientRect();
    if (!a.width || !z.width) return { transform: "scale(.9)", clipPath: "inset(0 round 12px)", opacity: 0 };
    const k = Math.max(a.width / z.width, a.height / z.height);
    const x = Math.max(0, (z.width * k - a.width) / 2 / k), y = Math.max(0, (z.height * k - a.height) / 2 / k);
    return { transform: `translate(${a.left + a.width / 2 - (z.left + z.width / 2)}px, ${a.top + a.height / 2 - (z.top + z.height / 2)}px) scale(${k})`,
             clipPath: `inset(${y}px ${x}px round ${8 / k}px)` };
  };
  const big = { transform: "none", clipPath: "inset(0px 0px round 12px)" };
  const open = t => {
    opener = t; closing = false;
    const th = t.querySelector("img");
    vim.alt = th.alt; vim.src = th.currentSrc || th.src;            // show the loaded thumbnail right away…
    const big = new Image(); big.onload = () => { if (opener === t && !v.hidden) vim.src = t.dataset.full; }; big.src = t.dataset.full;   // …then swap in the full size
    const root = document.documentElement, gap = innerWidth - root.clientWidth;   // keep the page from shifting when the scrollbar goes away
    if (gap > 0) root.style.paddingRight = gap + "px";
    root.classList.add("viewer-open");
    v.hidden = false; v.querySelector(".viewer-close").focus({ preventScroll: true });
    if (reduceMotion()) return;
    v.animate([{ backgroundColor: "rgba(8,16,36,0)" }, { backgroundColor: "rgba(8,16,36,.96)" }], { duration: 200, easing: "ease-out" });
    v.querySelector(".viewer-close").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 100, fill: "backwards" });
    vim.animate([fromThumb(th), big], { duration: 300, easing: "cubic-bezier(.16, 1, .3, 1)" });
  };
  const close = () => {
    if (v.hidden || closing) return;
    const done = () => { v.hidden = true; closing = false; document.documentElement.classList.remove("viewer-open"); document.documentElement.style.paddingRight = ""; opener?.focus({ preventScroll: true }); };
    if (reduceMotion()) return done();
    closing = true;
    const th = opener?.querySelector("img");
    v.animate([{ backgroundColor: "rgba(8,16,36,.96)" }, { backgroundColor: "rgba(8,16,36,0)" }], { duration: 150, easing: "ease-in", fill: "forwards" });
    v.querySelector(".viewer-close").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: "forwards" });
    const an = vim.animate([big, th ? fromThumb(th) : { transform: "scale(.9)", clipPath: "inset(0 round 12px)", opacity: 0 }], { duration: 150, easing: "cubic-bezier(.7, 0, .84, 0)", fill: "forwards" });
    an.onfinish = () => { done(); v.getAnimations({ subtree: true }).forEach(x => x.cancel()); };
  };
  document.addEventListener("click", e => {
    const t = e.target.closest("button.zoom");
    if (t) { open(t); return; }
    if (!v.hidden && (e.target === v || e.target.closest(".viewer-close"))) close();
  });
  document.addEventListener("keydown", e => {
    if (v.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "Tab") { e.preventDefault(); v.querySelector(".viewer-close").focus(); }
  });

  /* ───────── **bold** and *italic* in text from data.js / learn.js ─────────
     Write **words** for bold and *words* for italic anywhere in a project or
     iLearn entry (or use the B / I buttons in edit mode).                    */
  const FMT = /\*\*([^\s*](?:[^*]*?[^\s*])?)\*\*|(^|[^\w*])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![\w*])/g;
  window.fmtText = root => {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n =>
      n.textContent.includes("*") && !n.parentElement.closest("script,style,code,textarea") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) {
      const t = n.textContent, f = document.createDocumentFragment(); let last = 0, hit = false;
      t.replace(FMT, (m, b, pre, it, at) => {
        hit = true; const start = at + (pre ? pre.length : 0);
        f.append(t.slice(last, start));
        const el = document.createElement(b ? "strong" : "em"); el.textContent = b || it; f.append(el);
        last = at + m.length; return m;
      });
      if (hit) { f.append(t.slice(last)); n.replaceWith(f); }
    }
  };
  window.fmtText(document.querySelector("main"));

})();

/* ---------- the pond (cover pages): lily pads that sway, lotus that bob ---------- */
(() => {
  if (!document.body.classList.contains("cover")) return;
  const pond = document.createElement("div");
  pond.className = "pond"; pond.setAttribute("aria-hidden", "true");
  pond.innerHTML = `<div class="cluster l">
      <img class="art" src="assets/img/pond-l.webp?v=7" alt="">
      <img class="art front" src="assets/img/pond-l-front.webp?v=1" alt="">
      <img class="lotus" src="assets/img/lily.webp?v=6" alt="" style="left:9px;top:214px;width:112px;animation-delay:-2s">
    </div>
    <div class="cluster r">
      <img class="art" src="assets/img/pond-r.webp?v=6" alt="">
      <img class="lotus" src="assets/img/lily.webp?v=6" alt="" style="left:335px;top:80px;width:150px">
    </div>`;
  document.body.prepend(pond);
  // boats drawn in code so people can ride them: waterline is the bottom of each viewBox
  const person = (x, y, shirt, sit, extra = "") => `<g class="who" transform="translate(${x} ${y})">
      <circle cx="0" cy="${sit ? -13 : -19}" r="2.6" fill="#2b2230"/>
      <path d="M-2.6 ${sit ? -10.5 : -16.5} Q0 ${sit ? -12 : -18} 2.6 ${sit ? -10.5 : -16.5} L3 ${sit ? -2 : -6} L-3 ${sit ? -2 : -6} Z" fill="${shirt}"/>
      ${sit ? "" : `<path d="M-1.6 -6 L-1.8 0 M1.6 -6 L1.8 0" stroke="#2b2230" stroke-width="1.6"/>`}${extra}</g>`;
  const BOATS = {
    house: (roof, wall, two, refl) => `<svg class="${refl ? "refl" : "hull"}" viewBox="0 0 260 104" aria-hidden="true">
      <ellipse cx="131" cy="101" rx="122" ry="4" fill="#0b1633" opacity=".35"/><path d="M6 80 Q18 100 44 100 L218 100 Q244 100 256 78 L248 82 Q238 92 218 92 L44 92 Q22 92 12 83 Z" fill="#4a2f22"/>
      <path d="M12 83 Q22 92 44 92 L218 92 Q238 92 248 82" fill="none" stroke="#8a5a3a" stroke-width="1.4"/>
      <rect x="54" y="50" width="146" height="40" fill="${wall}"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${64 + i * 22}" y="60" width="9" height="11" rx="1.5" fill="#f7e7b0" opacity=".9"/>`).join("")}
      <path d="M44 52 L62 34 L192 34 L210 52 Z" fill="${roof}"/><path d="M44 52 L210 52" stroke="#5a2a22" stroke-width="1.2"/>
      <path d="M200 90 L236 90" stroke="#8a5a3a" stroke-width="2"/>
      ${person(220, 90, "#d9775b", false, `<path class="wave" d="M2.6 -15 L7 -22" stroke="#2b2230" stroke-width="1.5" stroke-linecap="round"/>`)}
      ${two ? person(36, 90, "#e7c45a", true) : person(30, 90, "#7fb1c9", false)}</svg>`,
    shikara: refl => `<svg class="${refl ? "refl" : "hull"}" viewBox="0 0 200 76" aria-hidden="true">
      <ellipse cx="100" cy="73" rx="92" ry="3" fill="#0b1633" opacity=".35"/><path d="M2 46 Q16 72 50 72 L150 72 Q184 72 198 44 Q186 64 150 64 L50 64 Q18 64 2 46 Z" fill="#5a3424"/>
      <path d="M66 64 L66 34 M124 64 L124 34" stroke="#3a2418" stroke-width="2"/>
      <path d="M60 34 Q95 24 130 34 Z" fill="#c2433a"/><path d="M60 34 L130 34" stroke="#f0c75a" stroke-width="2" stroke-dasharray="2 3"/>
      ${person(84, 64, "#e9b6c6", true)}${person(104, 64, "#7fb1c9", true)}
      <g class="rower">${person(166, 64, "#e7c45a", false)}<path class="oar" d="M168 46 L182 80" stroke="#3a2418" stroke-width="2" stroke-linecap="round"/></g></svg>`,
  };
  // the homepage opens on a painted mountain lake; the pond below is its near water
  if (document.body.classList.contains("home")) {
    const sc = document.createElement("div");
    sc.className = "scene"; sc.setAttribute("aria-hidden", "true");
    const L = (n, d) => `<div class="layer ${n}" data-depth="${d}"></div>`;
    sc.innerHTML = L("sky", .06) + L("clouds", .12) + L("far", .2) + L("near", .38) + L("lake", .3) +
      `<div class="boats" data-depth=".3">
         <div class="boat b1">${BOATS.house("#b8483a", "#e8d3a6", true)}${BOATS.house("#b8483a", "#e8d3a6", true, 1)}</div>
         <div class="boat b2">${BOATS.house("#3f6e5a", "#efe0bd", false)}${BOATS.house("#3f6e5a", "#efe0bd", false, 1)}</div>
         <div class="boat b3">${BOATS.shikara()}${BOATS.shikara(1)}</div>
       </div>` + L("shore", .5);
    document.body.prepend(sc);
    // physics notes, hand-written over the painting the way equations crowd the cover of Susskind's
    // Classical Mechanics: felt-tip, tilted, boxed results, little graphs, dashed arrows between ideas.
    // at: point in the painting (2400 x 1350); off: label offset in px; rot: tilt in degrees
    const NOTES = [
      // Dec 30: the Golden Gate at dusk. Each line is pinned to the part of the scene it explains; c = a few-word caption
      { at: [1430, 655], off: [-40, -118], ink: "ink", rot: 0, c: "why the cable hangs", lines: ["y = wx<sup>2</sup>/2H", "T = √(H<sup>2</sup> + (wx)<sup>2</sup>)"] },
      { sun: 1, at: [2150, 205], off: [-196, -62], ink: "chalk", rot: 0, side: "right", c: "sunlight as photons", lines: ["P/A = σT<sup>4</sup>", "c = 1/√(μ<sub>0</sub>ε<sub>0</sub>) ,  E = hν"], box: 0 },
      { at: [1500, 330], off: [-300, -40], ink: "ink", rot: 0, fig: "lapse", c: "air cools with height", lines: ["dT/dz ≈ −6.5 K/km"] },
      { at: [1680, 560], off: [40, -20], ink: "chalk", rot: 0, side: "right", c: "why the tower stands", lines: ["ΣF = 0 ,  ΣM = 0", "P<sub>cr</sub> = π<sup>2</sup>EI/(KL)<sup>2</sup>"] },
      { at: [1900, 930], off: [-276, 62], ink: "chalk", rot: 0, c: "how water flows", lines: ["∂u/∂t + (u·∇)u = −∇p/ρ + ν∇<sup>2</sup>u"], box: 0 },
      { at: [1080, 700], off: [-210, -96], ink: "chalk", rot: 0, c: "every hanger in tension", lines: ["σ = F/A ,  δ = FL/AE"] },
      { at: [905, 600], off: [-250, -40], ink: "chalk", rot: 0, c: "wind past the towers", lines: ["St = fD/U ≈ 0.2"] },
      { at: [1650, 292], off: [36, -40], ink: "ink", rot: 0, c: "the warning lights", lines: ["V = IR ,  τ = RC"] },
      { at: [260, 640], off: [20, -60], ink: "ink", rot: 0, c: "the hill as mesh", lines: ["[K]{u} = {F}"] },
      { at: [980, 120], off: [-330, 40], ink: "ink", rot: 0, c: "the clouds' energy balance", lines: ["ΔU = Q − W", "η ≤ 1 − T<sub>C</sub>/T<sub>H</sub>"] },
      { at: [2250, 690], off: [-120, 30], ink: "chalk", rot: 0, c: "steel grows in the sun", lines: ["δ = αLΔT"] },
      { at: [300, 860], off: [-24, 8], ink: "chalk", rot: 0, c: "bay water evaporating", lines: ["H<sub>2</sub>O(l) → H<sub>2</sub>O(g)"] },
      { at: [497, 940], off: [-24, 8], ink: "chalk", rot: 0, c: "pressure trades with speed", lines: ["p + ½ρv<sup>2</sup> + ρgz = const"] },
      { wide: 1, at: [1830, 1020], off: [-96, 14], ink: "chalk", rot: 0, c: "how the koi turn", lines: ["ΣF = ma<sub>G</sub> ,  ΣM<sub>G</sub> = I<sub>G</sub>α"] },
      { at: [2000, 700], off: [40, -96], ink: "ink", rot: 0, c: "the bridge sways", lines: ["mẍ + cẋ + kx = F(t)", "det(K − ω<sup>2</sup>M) = 0"] },
      { at: [480, 1010], off: [14, 4], ink: "chalk", rot: 0, side: "below", c: "waves crossing the bay", lines: ["∂<sup>2</sup>y/∂t<sup>2</sup> = c<sup>2</sup> ∂<sup>2</sup>y/∂x<sup>2</sup>", "y = f(x − ct) + g(x + ct)"] },
      { at: [520, 640], off: [20, -16], ink: "ink", rot: 0, c: "sunlight on the slope", lines: ["proj<sub>n̂</sub> s = (s·n̂) n̂", "|⟨s, n̂⟩| ≤ ‖s‖ ‖n̂‖"] },
      { at: [1320, 742], off: [-60, 24], ink: "chalk", rot: 0, c: "the deck bends", lines: ["σ = My/I ,  EI w′′′′ = q"] },
      { at: [1060, 880], off: [0, 0], ink: "chalk", rot: 0, c: "every ripple fades out", lines: ["∀ε > 0 ∃N : n > N ⇒ |a<sub>n</sub>| < ε"] },
    ];
    // dashed arrows between ideas: [from, to, bend]
    const LINKS = [];

    // hand-drawn strokes: every line wobbles a little, the same way each time
    let seed = 7;
    const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5);
    const P = n => n.toFixed(1);
    const wob = (pts, j = .7) => pts.map(([x, y], i) => (i ? "L" : "M") + P(x + rr() * j) + "," + P(y + rr() * j)).join("");
    const line = (x1, y1, x2, y2, n = 6) => wob(Array.from({ length: n + 1 }, (_, i) => [x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]));
    const curve = (f, a, b, n = 24) => wob(Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n)), .5);
    const head = (x, y, ang, s = 6) => `M${P(x - s * Math.cos(ang - .45))},${P(y - s * Math.sin(ang - .45))}L${P(x)},${P(y)}L${P(x - s * Math.cos(ang + .45))},${P(y - s * Math.sin(ang + .45))}`;
    const arrow = (x1, y1, x2, y2) => line(x1, y1, x2, y2) + head(x2, y2, Math.atan2(y2 - y1, x2 - x1));
    const axes = (w, h) => arrow(4, h - 4, 4, 2) + arrow(4, h - 4, w - 2, h - 4);
    const T = (x, y, s, cls = "") => `<text x="${x}" y="${y}" class="${cls}">${s}</text>`;
    const FIGS = {
      clausius: [86, 66, () => axes(86, 66) + curve(x => [x, 60 - 3.2 * Math.exp(x / 26)], 10, 78) + T(72, 64, "T") + T(10, 12, "p<tspan dy='3' font-size='9'>sat</tspan>")],
      hill: [92, 62, () => curve(x => [x, 58 - 44 * Math.exp(-(((x - 46) / 22) ** 2))], 2, 90) + `<circle cx="46" cy="9" r="4"/>` + line(64, 12, 64, 56, 5) + head(64, 12, -Math.PI / 2, 5) + head(64, 56, Math.PI / 2, 5) + T(69, 38, "h")],
      lapse: [80, 70, () => axes(80, 70) + line(66, 60, 16, 10, 8) + T(66, 68, "T") + T(8, 10, "z") + `<path class="dash" d="${line(16, 10, 16, 66, 4)}"/>`],
      fbd: [70, 84, () => `<path d="${wob([[16, 40], [54, 40], [48, 52], [22, 52], [16, 40]], .6)}"/>` + arrow(35, 38, 35, 6) + arrow(35, 54, 35, 80) + T(40, 14, "F<tspan dy='3' font-size='9'>b</tspan>") + T(40, 78, "mg")],
      parabola: [104, 70, () => axes(104, 70) + curve(t => [8 + t * 90, 64 - 220 * t * (1 - t) * .25 - (1 - t) * 6], 0, 1) +
        ["A", "B", "C", "D", "E"].map((s, i) => { const t = i / 4, x = 8 + t * 90, y = 64 - 55 * t * (1 - t) - (1 - t) * 6; return `<circle cx="${P(x)}" cy="${P(y)}" r="1.8"/>` + T(x - 3, y - 6, s, "sm"); }).join("") + T(96, 68, "t", "sm") + T(9, 9, "x", "sm")],
      stream: [190, 40, () => [8, 20, 32].map((y, i) => curve(x => [x, y + 5 * Math.sin(x / 22 + i * .7)], 4, 170)).join("") + [8, 20, 32].map((y, i) => head(176, y + 5 * Math.sin(176 / 22 + i * .7), .15, 6)).join("")],
      snell: [86, 86, () => line(2, 43, 84, 43, 8) + `<path class="dash" d="${line(43, 4, 43, 82, 6)}"/>` + arrow(12, 6, 42, 42) + arrow(44, 44, 60, 82) +
        curve(a => [43 + 14 * Math.cos(a), 43 + 14 * Math.sin(a)], -Math.PI / 2 - .69, -Math.PI / 2, 6) + curve(a => [43 + 16 * Math.cos(a), 43 + 16 * Math.sin(a)], Math.PI / 2 - .4, Math.PI / 2, 6) + T(26, 26, "θ<tspan dy='3' font-size='8'>1</tspan>", "sm") + T(48, 70, "θ<tspan dy='3' font-size='8'>2</tspan>", "sm")],
    };
    const figSvg = name => {
      const [w, h, fn] = FIGS[name];
      let body = fn();
      // bare path data becomes one stroked path; elements pass through
      let out = "";
      while (body) {
        let n;
        if (body.startsWith("<text")) n = body.indexOf("</text>") + 7;
        else if (body[0] === "<") n = body.indexOf("/>") + 2;
        else { n = body.indexOf("<"); if (n < 0) n = body.length; out += `<path d="${body.slice(0, n)}"/>`; body = body.slice(n); continue; }
        out += body.slice(0, n); body = body.slice(n);
      }
      body = out;
      return `<svg class="fig ${name}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
    };
    const nl = document.createElement("div");
    nl.className = "notes"; nl.dataset.depth = ".38";
    nl.innerHTML = `<svg class="nlinks"></svg>` + NOTES.map((n, i) => `<div class="note ${n.ink}${i > 4 ? " deep" : ""}" data-i="${i}">
        <svg class="lead" width="1" height="1"><path/></svg><i class="dot"></i>
        <div class="txt side-${n.side || "right"}" style="--rot:${n.rot}deg"><div class="lines">${n.lines.map((l, k) => `<span${n.box === k ? ' class="boxed"' : ""}>${l}</span>`).join("")}${n.c ? `<em class="course"><b>${["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX"][i]}.</b> ${n.c}</em>` : ""}</div>${n.fig ? figSvg(n.fig) : ""}</div></div>`).join("");
    // late-afternoon light from the sun (top right): a warm bloom, soft rays, a glitter path on the lake, and a vignette
    sc.insertAdjacentHTML("beforeend", `<div class="light" aria-hidden="true"><i class="bloom"></i><i class="rays"></i><i class="glint"></i><i class="vig"></i></div>`);
    // the light follows the real sun: the visitor's own clock and date, worked out for Yosemite Valley's latitude
    // (no location prompt). ?tod=19.5 (hour) and ?doy=172 (day of year) preview any moment.
    {
      sc.querySelector(".clouds").insertAdjacentHTML("beforebegin", `<div class="layer sunbody" data-depth=".06"><i class="disc"></i><i class="moon"></i></div>`);
      sc.insertAdjacentHTML("beforeend", `<i class="tod wash" aria-hidden="true"></i><i class="tod glow" aria-hidden="true"></i>`);
      const light = sc.querySelector(".light"), sb = sc.querySelector(".sunbody"), disc = sb.querySelector(".disc");
      const paint = () => {
        const { H, e, R } = window.TOD();
        // the sun crosses the gap between El Capitan and the far ridge: morning on the right, evening on the left
        const w = sb.offsetWidth, h = sb.offsetHeight, k = Math.max(w / 2400, h / 1350), ox = (w - 2400 * k) / 2, oy = (h - 1350 * k) * .58;
        const px = 1250 - (H / R) * 9, py = Math.max(70, 780 - e * 10);
        disc.style.left = (ox + px * k).toFixed(1) + "px"; disc.style.top = (oy + py * k).toFixed(1) + "px";
        const moon = sb.querySelector(".moon"); moon.style.left = (ox + 1720 * k).toFixed(1) + "px"; moon.style.top = (oy + 250 * k).toFixed(1) + "px";
        disc.style.setProperty("--warm", Math.max(0, Math.min(1, (14 - e) / 14)).toFixed(2));
        sb.classList.toggle("up", e > -2); sb.classList.toggle("night", e < -6);
        const r = (e < -6 ? moon : disc).getBoundingClientRect(), o = light.getBoundingClientRect();
        sc.style.setProperty("--sun-x", (r.left + r.width / 2 - o.left).toFixed(1) + "px");
        sc.style.setProperty("--sun-y", (r.top + r.height / 2 - o.top).toFixed(1) + "px");
        sc.style.setProperty("--glint-x", ((r.left + r.width / 2 - o.left) / o.width * 100).toFixed(1) + "%");
        light.classList.toggle("sun-down", e < 0);
      };
      paint(); addEventListener("resize", paint); addEventListener("load", paint); setInterval(paint, 60000);
    }
    sc.append(nl);
    // set each boat on the water: map the painting's horizon (y 783 of 1350, background "cover" at 58%)
    // into the boats layer, then sit the hull's waterline a little below it (nearer boats lower)
    {
      const CLOUD_Y = matchMedia("(max-width: 640px)").matches ? 560 : 470, bl = sc.querySelector(".boats"), WL = { b1: [818, .94], b2: [800, .94], b3: [791, .93] };
      const seat = () => {
        const w = bl.offsetWidth, h = bl.offsetHeight; if (!w) return;
        const k = Math.max(w / 2400, h / 1350), oy = (h - 1350 * k) * .58;
        bl.querySelectorAll(".boat").forEach(b => {
          const [y, f] = WL[[...b.classList].find(c => WL[c])] || [800, .94], im = b.querySelector(".hull");
          b.style.top = `${(oy + y * k - im.getBoundingClientRect().height * f).toFixed(1)}px`;
        });
        // the text block stays anchored to the shoreline (painting y 783); the photo itself floats up among the clouds (painting y ~470)
        const ph = document.querySelector(".home .photo.cutout.pond-pfp");
        if (ph) {
          const hz = sc.getBoundingClientRect().top + scrollY + bl.offsetTop + oy + 783 * k;
          ph.style.translate = "none";
          // the lily pads start at the shoreline, never up in the sky
          const pond = document.querySelector(".home .pond");
          if (pond) pond.style.top = `${(hz + 6).toFixed(1)}px`;
          const r = ph.getBoundingClientRect(), mid = r.top + scrollY + r.height / 2;
          const mt = parseFloat(getComputedStyle(ph).marginTop) || 0;
          if (Math.abs(hz - mid) > .5) ph.style.marginTop = `${(mt + hz - mid).toFixed(1)}px`;
          ph.style.translate = `0 ${(-(783 - CLOUD_Y) * k).toFixed(1)}px`;
          // pull the kicker, name and links up so they sit just under the photo instead of down at the shoreline
          const kick = document.querySelector(".home .kicker");
          if (kick) {
            ph.style.marginBottom = "";
            const mb = parseFloat(getComputedStyle(ph).marginBottom) || 0;
            const gap = kick.getBoundingClientRect().top - ph.getBoundingClientRect().bottom;
            const want = matchMedia("(max-width: 640px)").matches ? 22 : 30;
            ph.style.marginBottom = `${(mb + want - gap).toFixed(1)}px`;
          }
        }
      };
      
      addEventListener("resize", seat); requestAnimationFrame(seat); setTimeout(seat, 600);
    }
    // calm intro: the notes stay hidden while the pen writes and the girls dive, then appear one at a time
    {
      const q = location.search, skip = /[?&](dive-t|koi-t|fig-t)=/.test(q) || matchMedia("(prefers-reduced-motion: reduce)").matches;
      [...nl.querySelectorAll(".note")].forEach((n, i) => n.style.setProperty("--d", `${(i * 0.09).toFixed(2)}s`));
      // the physics switch starts on. Off hides every equation on the page (the notes here, plus everything
      // style.css lists under .phys-off), and the choice is remembered.
      const show = () => nl.classList.add("on");
      let seen = false; try { seen = sessionStorage.getItem("dive-seen") === "1"; } catch {}
      if (skip) show(); else setTimeout(show, seen ? 900 : 8800);   // after the girls have dived
      const btn = document.querySelector(".phys-toggle");
      const set = on => { document.body.classList.toggle("phys-off", !on); if (btn) btn.setAttribute("aria-checked", on); };
      let off = false; try { off = localStorage.getItem("physics") === "off"; } catch {}
      set(!off);
      if (btn) btn.addEventListener("click", () => {
        const on = document.body.classList.contains("phys-off");
        set(on); try { localStorage.setItem("physics", on ? "on" : "off"); } catch {}
        if (on) { show(); placeNotes(); }
      });
    }
    // a swallow crossing the sky: flap to climb, glide to sink, and the lift equation written beside it
    (() => {
      const cv = document.createElement("canvas"), cx = cv.getContext("2d");
      cv.className = "birds"; cv.dataset.depth = ".1"; cv.setAttribute("aria-hidden", "true");
      sc.insertBefore(cv, sc.querySelector(".layer.far"));
      let W = 0, H = 0, dpr = 1, raf = 0, last = 0;
      const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = sc.offsetWidth; H = sc.offsetHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; };
      const rnd = (a, b) => a + Math.random() * (b - a);
      const birds = [];
      const spawn = (delay, lead) => {
        const dir = Math.random() < .7 ? 1 : -1, s = rnd(.8, 1.15);
        return { x: dir > 0 ? -60 : W + 60, y: H * rnd(.14, .34), v: rnd(70, 95) * s, dir, s, ph: rnd(0, 6.3), mode: "flap", left: rnd(.8, 1.4), wait: delay, lead, note: 0 };
      };
      const calmB = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
      function step(b, dt) {
        if (b.wait > 0) { b.wait -= dt; return; }
        b.left -= dt;
        const hi = H * .1, lo = H * .4;
        if (b.left <= 0 || (b.mode === "glide" && b.y > lo) || (b.mode === "flap" && b.y < hi)) {
          b.mode = b.mode === "flap" ? "glide" : "flap"; b.left = b.mode === "flap" ? rnd(.7, 1.3) : rnd(1.6, 2.8);
        }
        // flapping: ~5 beats a second, thrust and lift > weight, so she climbs; gliding: wings held out,
        // sinking along the glide slope tan(γ) = D/L, about 1:7 for a small bird
        const climb = b.mode === "flap" ? -b.v / 5 : b.v / 7;
        b.vy = (b.vy || 0) + (climb - (b.vy || 0)) * Math.min(1, dt * 2.5);
        b.ph += (b.mode === "flap" ? 2 * Math.PI * 5 : 0) * dt;
        b.x += b.dir * b.v * dt; b.y += b.vy * dt;
        b.note += ((b.lead && b.mode === "glide" ? 1 : 0) - b.note) * Math.min(1, dt * 2);
        if (b.x < -80 || b.x > W + 80) Object.assign(b, spawn(rnd(6, 14), b.lead));
      }
      function drawBird(b) {
        if (b.wait > 0) return;
        const s = 13 * b.s;
        // wing angle: beating sinusoidally while flapping, held a little above level while gliding
        const flap = b.mode === "flap" ? Math.sin(b.ph) : .15 + .05 * Math.sin(b.ph * .2);
        const e = s * .55 * flap, t = s * 1.05 * flap + s * .1;          // elbow and tip lift
        const pitch = Math.atan2(b.vy, b.v) * b.dir;
        cx.save(); cx.translate(b.x, b.y); cx.rotate(pitch); cx.scale(b.dir, 1);
        cx.fillStyle = "rgba(20, 28, 70, .85)";
        cx.beginPath();
        // body and forked tail
        cx.ellipse(0, 0, s * .45, s * .13, 0, 0, Math.PI * 2);
        cx.moveTo(-s * .35, 0); cx.lineTo(-s * .95, -s * .12); cx.lineTo(-s * .62, 0); cx.lineTo(-s * .95, s * .14); cx.closePath();
        cx.fill();
        // two swept wings (near and far), a curved leading edge and a thinner trailing edge
        for (const side of [1, -.7]) {
          cx.beginPath();
          cx.moveTo(s * .12, 0);
          cx.quadraticCurveTo(s * .05, -e * side - s * .05, -s * .35, -t * side * 1.0 - s * .02);
          cx.quadraticCurveTo(-s * .2, -e * side * .5, -s * .12, s * .02);
          cx.closePath();
          cx.globalAlpha = side > 0 ? 1 : .7; cx.fill();
        }
        cx.restore();
        if (b.note > .02 && !document.body.classList.contains("phys-off")) {
          cx.save(); cx.globalAlpha = b.note * .55; cx.fillStyle = "#141826";
          cx.font = 'italic 500 16px "Cormorant Garamond", serif';
          cx.fillText("L = ½ρv²S·C_L", b.x + 14, b.y + 26);
          cx.font = 'italic 500 14px "Cormorant Garamond", serif';
          cx.fillText("gliding: tan γ = D/L", b.x + 14, b.y + 42);
          // controls: pitch settling after a gust, the standard second-order loop
          if (W > 640) cx.fillText("pitch: G(s) = ωₙ² / (s² + 2ζωₙs + ωₙ²)", b.x + 14, b.y + 58);
          cx.restore();
        }
      }
      function tick(now) {
        const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
        cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
        for (const b of birds) { step(b, dt); drawBird(b); }
        raf = requestAnimationFrame(tick);
      }
      function startB() {
        cancelAnimationFrame(raf); cx.clearRect(0, 0, cv.width, cv.height);
        if (calmB()) return;
        last = performance.now(); raf = requestAnimationFrame(tick);
      }
      size();
      birds.push(spawn(.6, true), spawn(1, false));
      birds[1].y = birds[0].y + 30; birds[1].x = birds[0].x - 50 * birds[0].dir; birds[1].dir = birds[0].dir;
      addEventListener("resize", size);
      document.addEventListener("a11y:change", startB);
      startB();
    })();
    const linkSvg = nl.querySelector(".nlinks");
    const noteEls = [...nl.querySelectorAll(".note")];
    // the logo is the sun, so the sunlight note hangs off its lower-left edge
    const sunEdge = () => {
      const r = document.querySelector("nav .me").getBoundingClientRect(), o = sc.getBoundingClientRect(), R = r.width / 2;
      return [r.left - o.left + R * (1 - .8), r.top - o.top + R * (1 + .75)];
    };
    function placeNotes() {
      const w = sc.offsetWidth * 1.06, hgt = sc.offsetHeight * 1.03;           // the layers overhang by 3%
      const k = Math.max(w / 2400, hgt / 1350), ox = (w - 2400 * k) / 2 - sc.offsetWidth * .03, oy = (hgt - 1350 * k) * .58 - sc.offsetHeight * .03;
      if (sc.offsetWidth <= 640) return placeCompact(k, ox, oy);
      const taken = [], blocks = [...document.querySelectorAll("header a, header button, .home h1 .sig, .home .sub, .home .kicker span, .home .hero-what, .home .hero-links > *, .home .photo.cutout, .lotus-box, .work-head > *, #featured")].map(q => {
        const g = document.createRange(); g.selectNodeContents(q);
        return (q.matches(".sub") ? g : q).getBoundingClientRect();   // the tagline's words, not its full-width box
      });
      // the wave note picks its spot first, then the rest fill in around it
      const wave = NOTES.findIndex(n => n.c === "waves crossing the bay");
      [wave, ...NOTES.keys()].forEach((i, turn) => {
        if (turn && i === wave) return;
        const el = noteEls[i];
        el.classList.remove("mini");
        const { at: [x, y], off: [dx0, dy] } = NOTES[i];
        let ax = ox + x * k, ay = oy + y * k;
        if (NOTES[i].sun) [ax, ay] = sunEdge();
        el.style.left = ax + "px"; el.style.top = ay + "px";
        el.dataset.ax = ax; el.dataset.ay = ay;
        el.style.display = "";
        const txt = el.querySelector(".txt"), tw = txt.offsetWidth, th = txt.offsetHeight, sr = sc.getBoundingClientRect();
        // a label never runs under the nav, off the edge, or behind the name, tagline, major, buttons or another label.
        // If its usual spot is taken it slides left a little, and is left out when that doesn't help
        const free = dx => {
          const lx = ax + dx, ly = ay + dy, L = sr.left + lx, T = sr.top + ly, R = L + tw, B = T + th;
          if (ly < 62 || lx < 4 || lx + tw > sc.offsetWidth - 4) return null;
          if (blocks.some(r => L < r.right + 12 && R > r.left - 12 && T < r.bottom + 6 && B > r.top - 6)) return null;
          if (taken.some(b => L < b.R + 8 && R > b.L - 8 && T < b.B + 4 && B > b.T - 4)) return null;
          return { L, T, R, B };
        };
        const dx = ax < 10 || ax > sc.offsetWidth - 10 ? undefined : [0, -40, -80, -120].map(s => dx0 + s).find(free);
        if (dx === undefined) { el.style.display = "none"; return; }
        taken.push(free(dx));
        txt.style.left = dx + "px"; txt.style.top = dy + "px";
        // a hand-drawn dashed leader from the dot to the label, bowed a little
        const tx = dx + (dx < 0 ? txt.offsetWidth * .5 : 0), ty = dy + (dy < 0 ? txt.offsetHeight : 0);
        const svg = el.querySelector(".lead"), mx = tx * .5 + ty * .18, my = ty * .5 - tx * .12;
        svg.querySelector("path").setAttribute("d", `M0,0 Q${mx.toFixed(1)},${my.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`);
      });
      // the big looping dashed arrows between notes
      linkSvg.innerHTML = LINKS.map(([a, b, bend]) => {
        const A = noteEls[a], B = noteEls[b];
        if (A.style.display === "none" || B.style.display === "none") return "";
        const ta = A.querySelector(".txt").getBoundingClientRect(), tb = B.querySelector(".txt").getBoundingClientRect(), r = sc.getBoundingClientRect();
        const x1 = ta.left + ta.width / 2 - r.left, y1 = ta.bottom - r.top + 6;
        const x2 = tb.left + tb.width / 2 - r.left, y2 = tb.top - r.top - 8;
        const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
        const ang = Math.atan2(y2 - my, x2 - mx), hs = 9;
        const hd = `M${(x2 - hs * Math.cos(ang - .45)).toFixed(1)},${(y2 - hs * Math.sin(ang - .45)).toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}L${(x2 - hs * Math.cos(ang + .45)).toFixed(1)},${(y2 - hs * Math.sin(ang + .45)).toFixed(1)}`;
        return `<g class="${NOTES[b].ink}"><path class="dash" d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}"/><path d="${hd}"/></g>`;
      }).join("");
    }
    /* phones: the painting is only ~390×360, so each label is laid out on the spot. It tries eight places around
       its dot, keeps inside the painting, below the nav, off the other labels and off the photo, major and name. A note with no free spot waits for the next layout. */
    function placeCompact(k, ox, oy) {
      const W = sc.offsetWidth, H = sc.offsetHeight, sr = sc.getBoundingClientRect(), placed = [];
      const blocks = [...document.querySelectorAll(".home h1 .sig, .home .kicker span, .home .photo.cutout, .home .sub, .home .hero-what, .home .hero-links")].filter(q => getComputedStyle(q).visibility === "visible" && +getComputedStyle(q.closest("h1, p, img") || q).opacity > .05).map(q => {
        const r = q.getBoundingClientRect(); return { l: r.left - sr.left - 6, t: r.top - sr.top - 4, r: r.right - sr.left + 6, b: r.bottom - sr.top + 4 }; });
      const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
      // nearer the middle of the screen first, so the best-placed notes are the ones in view
      const order = noteEls.map((el, i) => i).sort((a, b) => Math.abs(ox + NOTES[a].at[0] * k - W / 2) - Math.abs(ox + NOTES[b].at[0] * k - W / 2));
      for (const i of order) {
        const el = noteEls[i], txt = el.querySelector(".txt");
        const [ax, ay] = NOTES[i].sun ? sunEdge() : [ox + NOTES[i].at[0] * k, oy + NOTES[i].at[1] * k];
        el.style.left = ax + "px"; el.style.top = ay + "px"; el.dataset.ax = ax; el.dataset.ay = ay;
        el.style.display = ""; el.classList.add("mini");   // a note is just its equation here
        const tw = txt.offsetWidth, th = txt.offsetHeight;
        let spot = null;
        if (!NOTES[i].wide && ax > 6 && ax < W - 6 && ay > 58 && ay < H - 6 && !blocks.some(b => hit({ l: ax - 3, t: ay - 3, r: ax + 3, b: ay + 3 }, b))) {
          const g = 16;
          for (const [dx, dy] of [[g, -th - 6], [-tw - g, -th - 6], [g, 8], [-tw - g, 8], [-tw / 2, -th - g - 4], [-tw / 2, g], [g + 18, -th / 2], [-tw - g - 18, -th / 2]]) {
            const box = { l: ax + dx, t: ay + dy, r: ax + dx + tw, b: ay + dy + th };
            if (box.l < 4 || box.r > W - 4 || box.t < 58 || box.b > H - 4) continue;
            if (blocks.some(b => hit(box, b)) || placed.some(b => hit(box, { l: b.l - 6, t: b.t - 4, r: b.r + 6, b: b.b + 4 }))) continue;
            spot = [dx, dy, box]; break;
          }
        }
        if (!spot) { el.style.display = "none"; continue; }
        const [dx, dy, box] = spot; placed.push(box);
        txt.style.left = dx + "px"; txt.style.top = dy + "px";
        const tx = dx + (dx < 0 ? tw * .5 : 0), ty = dy + (dy < 0 ? th : 0);
        el.querySelector(".lead path").setAttribute("d", `M0,0 L${tx.toFixed(1)},${ty.toFixed(1)}`);
      }
      linkSvg.innerHTML = "";
    }
    window.placeNotes = placeNotes;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(placeNotes);
    setTimeout(placeNotes, 900);   // again once the photo and name have been seated
    addEventListener("resize", placeNotes);
    addEventListener("pointermove", e => {
      const r = sc.getBoundingClientRect();
      for (const el of noteEls) {
        const d = Math.hypot(e.clientX - r.left - el.dataset.ax, e.clientY - r.top - el.dataset.ay);
        el.classList.toggle("near", d < 230);
      }
    }, { passive: true });
    const layers = [...sc.querySelectorAll("[data-depth]")];
    const calmS = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("calm");
    let mx = 0, my = 0, cx = 0, cy = 0, rafS = 0;
    addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; kick(); } }, { passive: true });
    addEventListener("scroll", kick, { passive: true });
    function kick() { if (!rafS && !calmS()) rafS = requestAnimationFrame(move); }
    function move() {
      rafS = 0;
      // a slow drift on top of the mouse, like a boat you're standing on, so the scene never sits dead still
      const T = performance.now() / 1000, dx = Math.sin(T * .21) * .05 + Math.sin(T * .53) * .012, dy = Math.cos(T * .17) * .03;
      cx += (mx + dx - cx) * .06; cy += (my + dy - cy) * .06;
      const sy = scrollY, w = innerWidth;
      for (const el of layers) {
        const d = +el.dataset.depth;
        el.style.translate = `${(-cx * w * .03 * d * 2.4).toFixed(1)}px ${(sy * (.5 - d) * .35 - cy * 14 * d).toFixed(1)}px`;
      }
      if (sy < sc.offsetHeight) kick();                                 // keep drifting while the scene is on screen
    }
    document.addEventListener("a11y:change", () => { if (calmS()) layers.forEach(el => el.style.translate = ""); else kick(); });
    kick();
  }
  // only the homepage is alive (koi, rings, light); every other page is just still painted water and lilies
  if (!document.body.classList.contains("home")) { document.body.insertAdjacentHTML("afterbegin", `<div class="water-bg valley" aria-hidden="true"></div>`); window.TOD(); setInterval(window.TOD, 60000); return; }
  const cv = document.createElement("canvas");
  cv.className = "koi-pond"; cv.setAttribute("aria-hidden", "true");
  pond.before(cv);   // over the painted lake, under the lily pads
  document.body.insertAdjacentHTML("afterbegin", `<div class="water-bg" aria-hidden="true"></div><div class="caustics" aria-hidden="true"></div><div class="caustics two" aria-hidden="true"></div>`);
  window.koi = koiPond(cv);   // koi.js
})();
