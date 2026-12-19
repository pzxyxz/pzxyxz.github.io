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

  const P = window.PROJECTS || [];
  const L = window.LEARN || [];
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
    const GILT = "#e6c98a";
    const INK = "#26261f";
    // the pond palette (sage, cream, brick, marigold, teal, rust): dark covers get gilt titles, pale ones get dark ink
    const INKS = [["#2f3a2b", GILT], ["#efe6cc", INK], ["#9c3324", "#f6efdc"], ["#5e6a55", "#f6efdc"], ["#d99a3a", INK], ["#2f5f66", "#f6efdc"],
      ["#e9dcbc", "#7d2a1e"], ["#6e4a2a", GILT], ["#8a9478", INK], ["#b8562f", "#f6efdc"], ["#3d4a3e", GILT], ["#c9b98f", INK],
      ["#4a5d63", "#f6efdc"], ["#7d2a1e", GILT]];
    const seed = t => [...String(t)].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381);
    const book = (b, k, off, list) => { const h = seed(b.title), [bg, fg] = INKS[(k + off) % INKS.length];
      return `<li class="hb" data-book="${list}:${k}" style="--bg:${bg};--fg:${fg};--t:${36 + h % 10}px;--len:${90 + (h >> 4) % 10}%;--x:${((h >> 8) % 15) - 7}px" title="${esc(b.title)}${b.author ? " · " + esc(b.author) : ""}">
        <span class="t">${named(b)}</span>${b.author ? `<span class="a">${esc(b.author)}</span>` : ""}</li>`; };
    const tabs = [["next", "next", BK.next, 0], ["read", "read", BK.read, 4], ["later", "backlog", BK.later, 9]].filter(t => (t[2] || []).length)
      .concat([["recs", "recs", [], 0]]);   // recs: books other people recommend, filled in by drawRecs()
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
      document.title = `${e.title} — iWannaLearn — Preisha Mishra`;
      const src = (e.sources || []).length ? `<h2>${esc(window.SITE?.labels?.sources || "sources")}</h2><ul class="sources">${e.sources.map(([t, u]) => `<li><a href="${esc(u)}">${esc(t)}</a></li>`).join("")}</ul>` : "";
      entry.innerHTML = `<p class="crumb"><a href="learn.html">← iWannaLearn</a></p>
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
      <span class="card-t">${esc(p.title)}</span><span class="card-s">${esc(p.subtitle)}</span></a></li>`; };

  const featured = $("#featured");
  if (featured) featured.innerHTML = (window.FEATURED || []).map(s => P.find(p => p.slug === s)).filter(Boolean).map(p => card(p, true)).join("");

  /* ───────── projects list ───────── */
  const projList = $("#project-list");
  if (projList) {
    $("#project-count").textContent = `(${P.length})`;
    const LB = window.SITE?.labels || {};
    projList.innerHTML = [["eng", LB.eng || "engineering"], ["design", LB.design || "product design"]].map(([g, name]) => { const rows = P.filter(p => p.group === g);
      return `<section><h2 class="group">${name} <span>(${rows.length})</span></h2><ul class="cards${g === "eng" ? " framed" : ""}">${rows.map(p => card(p)).join("")}</ul></section>`; }).join("");
    // sticky section headers get their solid background only while they're stuck (top: -1px makes them dip out of view by 1px)
    const stick = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("stuck", e.intersectionRatio < 1 && e.boundingClientRect.top < 1)), { threshold: 1 });
    projList.querySelectorAll(".group").forEach(h => stick.observe(h));
    // old links like projects.html#plasma go to the new page
    if (location.hash && P.some(p => p.slug === location.hash.slice(1))) location.replace(`project.html?p=${location.hash.slice(1)}`);
  }

  /* ───────── single project ───────── */
  const proj = $("#project");
  if (proj) {
    const i = P.findIndex(p => p.slug === param("p")), p = P[i];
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
        (s.items ? `<ul>${s.items.map(item).join("")}</ul>` : "") + (s.note ? `<p class="note">${esc(s.note)}</p>` : "") + secFigs(s)).join("");
      const heroPic = !p.video && pic(p) && !/\.mp4$/i.test(pic(p)) ? `<figure class="hero-img${p.object ? ` object${p.bleed ? " bleed" : ""}${p.screen ? " screen" : ""}` : ""}"${p.focus ? ` style="--focus:${esc(p.focus)}"` : ""}>${zoomBtn(img(pic(p), 2048), img(pic(p), 1600), `${p.title}`)}</figure>` : "";
      const hero = p.coverVideo ? `<figure class="hero-img">${loopVid(p.coverVideo)}</figure>` : p.cover === "manta" ? `<figure class="hero-img hero-canvas object"><canvas class="manta-cover" role="img" aria-label="Animated MantaRay model, fins flapping"></canvas></figure>` : p.video ? `<figure class="hero-video${p.vertical ? " vertical" : ""}"><video src="${img(p.video)}" poster="${img(p.video.replace(/\.mp4$/i, "-poster.jpg"))}" controls playsinline preload="metadata" aria-label="${esc(p.title)} video"></video></figure>` : heroPic;
      const gal = (p.gallery || []).filter(([f]) => (!heroPic || hero !== heroPic || f !== pic(p)) && f !== p.coverVideo);
      const statBand = p.stats ? `<div class="big-stats">${p.stats.map(([n, l]) => `<div><b data-n="${esc(n)}">${esc(n)}</b><span>${esc(l)}</span></div>`).join("")}</div>` : "";
      const figs = gal.length ? `<h2>${esc(p.mosaic || window.SITE?.labels?.figures || "figures")}</h2><div class="figs${p.mosaic ? " mosaic" : ""}">${gal.map(([f, c], k) => { const alt = c || `${p.title}, figure ${k + 1}`;
        if (/\.mp4$/i.test(f)) return `<figure><video src="${img(f)}" poster="${img(f.replace(/\.mp4$/i, "-poster.jpg"))}" controls muted loop playsinline preload="metadata" aria-label="${esc(alt)}"></video></figure>`;
        return `<figure>${zoomBtn(img(f, 2048), img(f, 1024), alt)}</figure>`; }).join("")}</div>` : "";
      const link = p.link ? ` <a href="${esc(p.link[1])}"><span>${esc(p.link[0])}</span> ↗</a>` : "";
      proj.innerHTML = `<p class="crumb"><a href="projects.html">← projects</a></p>
        <h1>${esc(p.title)}</h1><p class="meta">${meta}</p>${hero}${statBand}${factGrid}
        <p class="lede">${esc(p.lede)}${link}</p>${p.comingSoon ? `<p class="note">write-up coming soon.</p>` : ""}${secs}${figs}
        ${pager(P, i, x => `project.html?p=${x.slug}`, "projects")}`;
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
  if (art) { const alts = window.SITE?.artAlt || [];
    art.innerHTML = (window.SITE?.art || []).map((f, i) => zoomBtn(img(f, 2048), img(f, 1024), alts[i] || `Artwork by Preisha, piece ${i + 1}`, "art-item")).join(""); }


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

/* ---------- the pond (cover pages): lily pads that sway, lotus that bob, koi that swim, rings on the water ---------- */
(() => {
  if (!document.body.classList.contains("cover")) return;
  const koi = (kind, path, dur, delay) => `<img class="koi" src="assets/img/koi-${kind}.svg" alt="" style="offset-path:path('${path}');animation-duration:${dur}s,1.3s;animation-delay:${delay}s,0s">`;
  const rip = (x, y, d) => `<i class="rip" style="left:${x}px;top:${y}px;animation-delay:${d}s"></i>`;
  const pond = document.createElement("div");
  pond.className = "pond"; pond.setAttribute("aria-hidden", "true");
  pond.innerHTML = `<div class="cluster l">
      ${rip(250, 300, 0)}${rip(120, 520, 3.1)}
      ${koi("ogon", "M300 560 C 200 600, 80 560, 120 460 S 330 380, 300 250 S 120 120, 220 60 S 420 200, 360 400 S 380 520, 300 560", 46, -12)}
      <img class="art" src="assets/img/pond-l.svg" alt="">
      <img class="bud" src="assets/img/lotus-bud.svg" alt="" style="left:195px;top:118px;width:40px">
      <img class="lotus" src="assets/img/lotus.svg" alt="" style="left:58px;top:262px;width:112px;animation-delay:-2s">
    </div>
    <div class="cluster r">
      ${rip(200, 250, 1.2)}${rip(330, 560, 4.4)}
      ${koi("kohaku", "M220 440 C 120 380, 120 230, 200 170 S 400 140, 360 300 S 300 560, 220 440", 38, 0)}
      ${koi("ogon", "M120 300 C 60 200, 160 80, 260 110 S 280 330, 180 360 S 160 360, 120 300", 30, -9)}
      <img class="art" src="assets/img/pond-r.svg" alt="">
      <img class="bud" src="assets/img/lotus-bud.svg" alt="" style="left:140px;top:62px;width:42px;animation-delay:-1s">
      <img class="lotus" src="assets/img/lotus.svg" alt="" style="left:228px;top:128px;width:150px">
    </div>`;
  document.body.prepend(pond);
  document.body.insertAdjacentHTML("afterbegin", `<div class="caustics" aria-hidden="true"></div><div class="caustics two" aria-hidden="true"></div>`);
})();
