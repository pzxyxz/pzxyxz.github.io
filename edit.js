/* =========================================================================
   EDIT MODE — change the site's words right on the page, then save to GitHub.

   Only works on a device that has your GitHub key saved. Visitors never see
   any of this. To set it up on a new device, open any page with
   ?edit=<your secret word> at the end of the address. Only the word's
   fingerprint (SETUP_HASH) is stored here, so reading this file doesn't
   reveal it. A wrong or missing word shows nothing at all.

   How saving works: each "Save" makes a commit on the main branch of
   pzxyxz/pzxyxz.github.io (same as editing on github.com), and GitHub Pages
   puts it live about a minute later.
   ========================================================================= */
(async () => {
  const SETUP_HASH = "747aea658f086b165b52938482f800b963c8366b6b6514967f5180423a38e4da";   // sha-256 of the secret setup word
  const REPO = "pzxyxz/pzxyxz.github.io", BRANCH = "main";
  const TOKEN_KEY = "edit-token", ON_KEY = "edit-on";
  const DATA_FILES = ["data.js", "learn.js"];
  const PAGE = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
  const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new?" + new URLSearchParams({
    name: "Portfolio editor", description: "Lets the edit button on pzxyxz.github.io save changes",
    target_name: "pzxyxz", expires_in: "366", contents: "write" });

  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } },
               set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
               set: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
  const editParam = new URLSearchParams(location.search).get("edit");
  const asked = editParam !== null;
  if (!ls.get(TOKEN_KEY)) {                          // not set up on this device yet
    if (!asked) return;                              // a normal visitor: do nothing at all
    let hash = "";
    try { hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(editParam)))].map(b => b.toString(16).padStart(2, "0")).join(""); } catch {}
    if (hash !== SETUP_HASH) return;                 // wrong word: still nothing
  }
  if (asked) {                                       // take the word back out of the address bar
    const q = new URLSearchParams(location.search); q.delete("edit");
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
  }

  const $ = (s, r = document) => r.querySelector(s);
  const norm = s => String(s ?? "").replace(/\s+/g, " ").trim();
  const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const inline = t => esc(t).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');   // same as site.js
  // places where `find` appears in a file, ignoring anything inside /* comments */ or <!-- comments -->
  const spots = (text, find) => {
    if (!find) return [];
    const skip = []; for (const m of text.matchAll(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g)) skip.push([m.index, m.index + m[0].length]);
    const out = []; for (let i = text.indexOf(find); i !== -1; i = text.indexOf(find, i + find.length))
      if (!skip.some(([a, b]) => i >= a && i < b)) out.push(i);
    return out;
  };
  const replaceOnce = (text, find, repl) => { const at = spots(text, find); return at.length === 1 ? text.slice(0, at[0]) + repl + text.slice(at[0] + find.length) : null; };
  const PLAIN_OK = (() => { const d = document.createElement("div"); d.contentEditable = "plaintext-only"; return d.contentEditable === "plaintext-only"; })();

  /* ───────── styles ───────── */
  const css = document.createElement("style");
  css.textContent = `
    .ed-bar, .ed-box { font: 500 14px/1.4 var(--sans, system-ui, sans-serif); color: #fff; }
    .ed-fmt { position: fixed; z-index: 9999; display: flex; gap: 2px; padding: 3px; border-radius: 10px; background: #0c1a38;
      border: 1px solid rgba(255,255,255,.3); box-shadow: 0 6px 20px rgba(0,0,0,.45); }
    .ed-fmt[hidden], .ed-fmt button[hidden] { display: none; }
    .ed-fmt button.add { padding: 0 10px; font-weight: 500; color: #b6f0c8; }
    .ed-fmt .adds { display: contents; }
    .ed-photobar button { padding: 0 10px; font-weight: 500; }
    body.ed-on .ed-photo { outline: 1px dashed rgba(255,214,107,.55); outline-offset: 3px; cursor: pointer; }
    body.ed-on .ed-new { outline: 2px solid #7be0a5; outline-offset: 3px; border-radius: 2px; }
    body.ed-on .ed-new-f { cursor: text; min-width: 3em; display: inline-block; }
    body.ed-on p.ed-new-f, body.ed-on h2.ed-new-f, body.ed-on li.ed-new-f, body.ed-on dd.ed-new-f, body.ed-on dt.ed-new-f { display: revert; }
    body.ed-on .ed-new-f:empty::before { content: attr(data-ph); opacity: .45; pointer-events: none; }
    body.ed-on .ed-new-f:focus { outline: 2px solid #ffd66b; }
    .ed-fmt button.del { padding: 0 10px; font-weight: 500; color: #ffb4b4; }
    body.ed-on .ed-gone { opacity: .3; text-decoration: line-through; outline: 2px dashed #ff9b9b !important; }
    .ed-archived { margin-top: 2.5rem; padding: 1rem 1.2rem; border: 1px dashed rgba(255,214,107,.55); border-radius: 12px; }
    .ed-archived h2 span { font-size: .8em; opacity: .65; font-weight: 400; }
    .ed-archived ul { list-style: none; padding: 0; margin: .5rem 0 0; }
    .ed-archived li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .4rem 0; }
    .ed-archived button, .ed-bar button.archive { font: inherit; color: inherit; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25); border-radius: 9px; padding: 5px 12px; cursor: pointer; }
    .ed-fmt button { font: 600 14px/1 system-ui, sans-serif; color: #fff; background: none; border: 0; border-radius: 7px; min-width: 32px; height: 30px; cursor: pointer; }
    .ed-fmt button:hover, .ed-fmt button:focus-visible { background: rgba(255,214,107,.25); }
    .ed-pen { position: fixed; right: 14px; bottom: 14px; z-index: 9998; width: 40px; height: 40px; border-radius: 50%;
      border: 1px solid rgba(255,255,255,.35); background: #0c1a38; color: #fff; font-size: 18px; cursor: pointer; opacity: .55; }
    .ed-pen:hover, .ed-pen:focus-visible { opacity: 1; }
    .ed-bar { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 9999; display: flex; gap: 8px; align-items: center;
      flex-wrap: wrap; justify-content: center; max-width: calc(100vw - 20px); padding: 8px 10px 8px 14px; border-radius: 14px;
      background: #0c1a38; border: 1px solid rgba(255,255,255,.25); box-shadow: 0 8px 30px rgba(0,0,0,.45); }
    .ed-bar .ed-msg { min-width: 10em; }
    .ed-bar button, .ed-box button { font: inherit; color: inherit; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25);
      border-radius: 9px; padding: 6px 12px; cursor: pointer; }
    .ed-bar button.go, .ed-box button.go { background: #ffd66b; color: #11244a; border-color: #ffd66b; font-weight: 700; }
    .ed-bar button:disabled { opacity: .45; cursor: default; }
    body.ed-on .ed-able { outline: 1px dashed rgba(255,214,107,.55); outline-offset: 3px; border-radius: 2px; cursor: text; }
    body.ed-on .ed-able:hover { outline-color: #ffd66b; background: rgba(255,214,107,.06); }
    body.ed-on .ed-able:focus { outline: 2px solid #ffd66b; background: rgba(255,214,107,.1); }
    body.ed-on .ed-able.ed-dirty { outline: 2px solid #7be0a5; }
    body.ed-on { padding-bottom: 90px; }
    .ed-shade { position: fixed; inset: 0; z-index: 10000; background: rgba(5,10,25,.7); display: grid; place-items: center; padding: 16px; }
    .ed-box { width: min(520px, 100%); max-height: calc(100vh - 32px); overflow: auto; background: #0c1a38; border: 1px solid rgba(255,255,255,.25);
      border-radius: 16px; padding: 22px; }
    .ed-box h2 { margin: 0 0 10px; font-size: 20px; }
    .ed-box p, .ed-box li { color: rgba(255,255,255,.88); }
    .ed-box ol { padding-left: 1.2em; }
    .ed-box a { color: #ffd66b; }
    .ed-box label { display: block; margin: 12px 0 4px; font-size: 13px; color: #a9c4f5; }
    .ed-box input, .ed-box textarea, .ed-box select { width: 100%; font: inherit; color: #fff; background: rgba(255,255,255,.08);
      border: 1px solid rgba(255,255,255,.25); border-radius: 9px; padding: 8px 10px; }
    .ed-box textarea { min-height: 180px; resize: vertical; }
    .ed-box .row { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; flex-wrap: wrap; }
    .ed-box .err { color: #ff9b9b; min-height: 1.4em; }
    .ed-box .hint { font-size: 12.5px; color: rgba(255,255,255,.65); }
    .ed-check { position: absolute; z-index: 2; width: 20px; height: 20px; padding: 0; border-radius: 50%; cursor: pointer;
      border: 1.5px solid currentColor; background: rgba(12,26,56,.35); color: inherit; opacity: .75; display: grid; place-items: center;
      font: 700 11px/1 var(--sans, system-ui); transition: opacity .2s, background .2s, color .2s; }
    .ed-check::after { content: "✓"; opacity: 0; transition: opacity .2s; }
    .ed-check:hover, .ed-check:focus-visible { opacity: 1; background: #7be0a5; border-color: #7be0a5; color: #0d2a1b; }
    .ed-check:hover::after, .ed-check:focus-visible::after { opacity: 1; }
    .shelf .hb .ed-check { right: 14px; top: 50%; translate: 0 -50%; }
    .shelf .hb:has(.ed-check) { padding-right: 42px; }
    .shelf ol.titles li { position: relative; }
    .shelf ol.titles li:has(.ed-check) { padding-right: 30px; }
    .shelf ol.titles .ed-check { right: 2px; top: 50%; translate: 0 -50%; color: #fff; }
    .shelf .now { position: relative; }
    .shelf .now .ed-check { right: 0; top: 0; color: #fff; }
    .ed-box em { font-style: italic; color: #fff; }
  `;
  document.head.appendChild(css);

  /* ───────── GitHub ───────── */
  const token = () => ls.get(TOKEN_KEY);
  const gh = async (path, opts = {}) => {
    const r = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { cache: "no-store", ...opts, headers: {
      Authorization: `Bearer ${token()}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28",
      ...(opts.body ? { "Content-Type": "application/json" } : {}) } });
    if (!r.ok) { const e = new Error(`GitHub said ${r.status}`); e.status = r.status; throw e; }
    return r.json();
  };
  const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), c => c.charCodeAt(0)));
  const encode = text => { const bytes = new TextEncoder().encode(text); let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin); };
  const getFile = async name => { const j = await gh(`contents/${encodeURIComponent(name)}?ref=${BRANCH}&t=${Date.now()}`); return { sha: j.sha, text: decode(j.content) }; };
  const putFile = (name, text, sha, message) => gh(`contents/${encodeURIComponent(name)}`, { method: "PUT",
    body: JSON.stringify({ message, content: encode(text), sha, branch: BRANCH }) });
  const why = e => e.status === 401 ? "GitHub didn't accept your key. It may have expired: make a new one and paste it in again."
    : e.status === 403 || e.status === 404 ? "Your key can't reach this repo. When you make the key, pick pzxyxz.github.io under repository access and set Contents to read and write."
    : e.status === 409 ? "Someone (maybe you, in another tab) changed this file at the same moment. Refresh and try again."
    : !navigator.onLine ? "You look offline." : `Something went wrong (${e.message}).`;

  /* ───────── little dialogs ───────── */
  const dialog = (html, wire) => {
    const shade = document.createElement("div"); shade.className = "ed-shade";
    shade.innerHTML = `<div class="ed-box" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(shade);
    const close = () => shade.remove();
    shade.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    wire(shade.firstElementChild, close);
    (shade.querySelector("input,textarea,button.go") || shade.querySelector("button"))?.focus();
    return close;
  };

  const askForToken = then => dialog(`
    <h2>Turn on editing for this device</h2>
    <p>The site needs a GitHub key so it can save your changes for you. You only do this once per device (laptop, phone…).</p>
    <ol>
      <li><a href="${TOKEN_URL}" target="_blank" rel="noopener">Open GitHub's new-key page</a>. Most of it is filled in already.</li>
      <li>Under <b>Repository access</b>, choose <b>Only select repositories</b> and pick <b>pzxyxz.github.io</b>.</li>
      <li>Check that <b>Contents</b> says <b>Read and write</b>, then click <b>Generate token</b> and copy it.</li>
    </ol>
    <label for="ed-tok">Paste the key here</label>
    <input id="ed-tok" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…">
    <p class="hint">It stays in this browser only. Anyone who uses this browser could edit your site, so skip this on shared computers.</p>
    <p class="err" role="alert"></p>
    <div class="row"><button type="button" class="no">Cancel</button><button type="button" class="go">Save key</button></div>`,
    (box, close) => {
      const input = $("#ed-tok", box), err = $(".err", box), go = $(".go", box);
      $(".no", box).onclick = close;
      const save = async () => {
        const v = input.value.trim(); if (!v) { err.textContent = "Paste the key first."; return; }
        go.disabled = true; err.textContent = "Checking…"; const old = token(); ls.set(TOKEN_KEY, v);
        try { await getFile(PAGE); close(); then(); }
        catch (e) { ls.set(TOKEN_KEY, old); err.textContent = why(e); go.disabled = false; }
      };
      go.onclick = save; input.addEventListener("keydown", e => { if (e.key === "Enter") save(); });
    });

  /* ───────── finding what's editable on this page ─────────
     1. Words written straight into the page's .html file.
     2. Words that come from data.js / learn.js (projects, iLearn, etc.).
        Those are matched by their text, so nothing in site.js has to change. */
  const files = {};                         // name → { sha, text } as last seen on GitHub
  const edits = new Map();                  // element → pending change
  let editing = false;

  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const findHtml = (src, inner) => {        // where an element's inner HTML sits in the .html file
    if (!inner.trim()) return null;
    // look for >text< so a word that's also an id or link (like id="academically") doesn't count
    if (spots(src, `>${inner}<`).length === 1) return `>${inner}<`;
    const pattern = inner.trim().split(/\s+/).map(w => [...w].map(c => c.charCodeAt(0) > 127 ? `(?:${reEsc(c)}|&#?\\w+;)` : reEsc(c)).join("")).join("\\s+");
    const m = src.match(new RegExp(`>\\s*${pattern}\\s*<`, "g"));
    return m && m.length === 1 && spots(src, m[0]).length === 1 ? m[0] : null;
  };

  const SKIP = ".sig, nav, .crumb, .pager, button, .ed-bar, .ed-pen, svg, script, style, [aria-hidden='true']";
  const BLOCKS = "h1,h2,h3,h4,h5,p,li,dt,dd,figcaption,caption,td,th,blockquote,.kicker,.sub";

  const markHtml = (el, find) => { el.classList.add("ed-able"); el.dataset.edKind = "html"; el._ed = { find, before: clean(el) }; };
  const markData = (el, d) => { el.classList.add("ed-able"); el.dataset.edKind = "data"; el._ed = { ...d }; };

  const scanStatic = () => {
    const srcDoc = new DOMParser().parseFromString(files[PAGE].text, "text/html");
    const live = [...document.querySelectorAll(`main :is(${BLOCKS}), footer`)].filter(el => !el.closest(SKIP));
    for (const s of srcDoc.querySelectorAll(`main :is(${BLOCKS}), footer`)) {
      if (s.querySelector(BLOCKS) || s.closest(SKIP) || !norm(s.textContent)) continue;
      const el = live.find(l => !l._ed && l.tagName === s.tagName && norm(l.textContent) === norm(s.textContent) && !l.querySelector(".ed-able"));
      if (!el || el.closest(".ed-able")) continue;
      const find = findHtml(files[PAGE].text, s.innerHTML);
      if (find) markHtml(el, find);
    }
  };

  /* every piece of text in the data files, tagged with the project / entry it belongs to (its slug),
     so "My Role" in one project and "My Role" in another are told apart */
  const strings = () => {
    const out = [];
    const walk = (v, owner, file) => { if (typeof v === "string") out.push({ raw: v, owner, file }); else if (v && typeof v === "object")
      Object.entries(v).forEach(([k, x]) => { if (k === "meta" && x && typeof x === "object" && !Array.isArray(x)) Object.keys(x).forEach(key => out.push({ raw: key, owner, file, key: true })); walk(x, owner, file); }); };
    walk(window.SITE, null, "data.js");
    (window.PROJECTS || []).forEach(p => walk(p, p.slug || null, "data.js"));
    (window.LEARN || []).forEach(e => walk(e, e.slug || null, "learn.js"));
    walk(window.BOOKS, null, "learn.js");
    return out;
  };
  // the stretch of a file that holds one project / entry: from its slug to the next slug (or the next window.X = …)
  const block = (text, owner) => {
    if (!owner) return [0, text.length];
    const start = spots(text, `slug: ${JSON.stringify(owner)}`); if (start.length !== 1) return null;
    let end = text.length;
    for (const re of [/\bslug:\s*"/g, /\nwindow\./g]) { re.lastIndex = start[0] + 1; const m = re.exec(text); if (m && m.index < end) end = m.index; }
    return [start[0], end];
  };
  // where the nth copy of `find` sits inside that stretch (null if the file no longer looks like what we expect)
  // a label in a project's facts (`meta: { Role: … }`) is an object key, written bare or in quotes
  const keyFind = k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ":";
  const findOf = d => d.key ? keyFind(d.raw) : JSON.stringify(d.raw);
  const locate = (text, d, find = findOf(d)) => {
    const r = block(text, d.owner); if (!r) return null;
    const at = spots(text, find).filter(i => i >= r[0] && i < r[1]);
    return at.length === d.total ? at[d.nth] : null;
  };
  const split = raw => {                    // "## heading" → prefix "## " + text "heading", etc.
    const fig = raw.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (fig) return { pre: "![", text: fig[1], post: `](${fig[2]})` };
    const p = (raw.match(/^(## |- |> )/) || [""])[0];
    return { pre: p, text: raw.slice(p.length), post: "" };
  };
  const plain = t => norm(t.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1")
    .replace(/\*\*([^\s*](?:[^*]*?[^\s*])?)\*\*/g, "$1").replace(/(^|[^\w*])\*([^\s*](?:[^*]*?[^\s*])?)\*(?![\w*])/g, "$1$2"));

  const scanData = () => {
    const all = strings(), tally = {}, byText = new Map();
    for (const it of all) { const k = it.file + "|" + it.owner + "|" + (it.key ? "key:" : "") + it.raw; it.nth = tally[k] = (tally[k] ?? -1) + 1; }
    for (const it of all) {
      const { raw, owner, file } = it;
      if (!raw.trim() || /^(https?:|assets\/|[\w-]+\.(png|jpe?g|gif|webp|mp4|svg)$)/i.test(raw) || !files[file]) continue;
      it.total = tally[file + "|" + owner + "|" + (it.key ? "key:" : "") + raw] + 1;
      if (locate(files[file].text, it) == null) continue;
      const parts = it.key ? { pre: "", text: raw, post: "" } : split(raw), key = plain(parts.text);
      if (!key) continue;
      if (!byText.has(key)) byText.set(key, []);
      byText.get(key).push({ ...it, ...parts });
    }
    // which project / entry a spot on the page belongs to
    const pageOwner = new URLSearchParams(location.search).get(PAGE === "project.html" ? "p" : PAGE === "entry.html" ? "e" : "-");
    const ownerOf = el => {
      if (pageOwner) return pageOwner;
      const row = el.closest("tr, li"), a = row && row.querySelector('a[href*="?p="], a[href*="?e="]');
      return a ? new URL(a.href).searchParams.get(a.href.includes("?p=") ? "p" : "e") : undefined;
    };
    const used = new Map();                 // same text twice in one project → 1st on the page = 1st in the file, and so on
    const lower = new Map(); for (const [k, v] of byText) { const l = k.toLowerCase(); lower.set(l, lower.has(l) ? lower.get(l).concat(v) : v); }
    const has = t => byText.has(norm(t)) || lower.has(norm(t).toLowerCase()) || byText.has(norm(t).replace(/\.$/, ""));
    const pick = (t, el) => {
      const key = norm(t), list = byText.get(key) || lower.get(key.toLowerCase()); if (!list) return null;
      const who = ownerOf(el);
      let mine = who !== undefined ? list.filter(c => c.owner === who) : [];
      if (!mine.length) mine = list.filter(c => c.owner === null);
      if (!mine.length && list.length === 1) mine = list;
      if (!mine.length) return null;
      const k = key + "|" + who, n = used.get(k) || 0;
      if (n >= mine.length) return null;          // already used every copy of this text
      used.set(k, n + 1);
      return mine[n];
    };
    const lookup = (t, el) => pick(t, el) || (/\.$/.test(norm(t)) && byText.has(norm(t).slice(0, -1)) ? (d => d && { ...d, dot: "." })(pick(norm(t).slice(0, -1), el)) : null);
    // whole elements first (titles, paragraphs, captions…)
    for (const el of document.querySelectorAll("main *")) {
      if (el.closest(SKIP) || el.closest(".ed-able") || el.querySelector(".ed-able") || /^(IMG|VIDEO|TIME|BR)$/.test(el.tagName) || el.querySelector("img,video,button,svg,input,time")) continue;
      if (el.querySelector("[aria-hidden='true']")) continue;   // e.g. a title tile that only repeats the card title for looks
      if (!has(el.textContent)) continue;
      let t = el;                           // go down to the innermost element holding all of the text, e.g. <td><a>title</a></td> → <a>
      while (t.children.length === 1 && norm(t.firstElementChild.textContent) === norm(t.textContent) && !/^(IMG|VIDEO|STRONG|EM|B|I)$/.test(t.firstElementChild.tagName)) t = t.firstElementChild;
      const d = lookup(el.textContent, el); if (!d) continue;
      if (d.text.includes("](") && t !== el) t = el;   // keep links inside a paragraph editable as one piece
      markData(t, d);
    }
    // then loose bits of text: " · physics", the text after a bold label, and each part of "NEMA Circuit Breakers · Hardware · Role…"
    const walker = document.createTreeWalker($("main") || document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
      const p = n.parentElement; if (!p || p.closest(SKIP) || p.closest(".ed-able") || !n.textContent.trim()) continue;
      // split on " · ", then take the longest run of pieces that matches one value ("Idea originator · Mechanism design" can be one role)
      const pieces = n.textContent.split(/(\s*·\s*)/), out = []; let hit = false;
      for (let i = 0; i < pieces.length; i += 2) {
        let d = null, j = pieces.length - 1 - ((pieces.length - 1 - i) % 2 ? 1 : 0), m;
        for (; j >= i; j -= 2) {
          m = pieces.slice(i, j + 1).join("").match(/^(\s*)(.*?)(\s*)$/s);
          if (m[2] && has(m[2]) && (d = lookup(m[2], p)) && !d.text.includes("](")) break;
          d = null;
        }
        if (!d) { out.push(document.createTextNode(pieces[i]), document.createTextNode(pieces[i + 1] ?? "")); continue; }
        hit = true; const span = document.createElement("span"); span.textContent = m[2]; markData(span, d);
        out.push(document.createTextNode(m[1]), span, document.createTextNode(m[3] + (pieces[j + 1] ?? "")));
        i = j;
      }
      if (hit) n.replaceWith(...out);
    }
  };

  /* ───────── cleaning up what you typed (rich text in .html pages) ───────── */
  const ALLOWED = { A: ["href"], EM: [], I: [], B: [], STRONG: [], BR: [], CODE: [], SPAN: ["class"] };
  const serialize = node => [...node.childNodes].map(c => {
    if (c.nodeType === 3) return c.textContent.replace(/[&<>]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch])).replace(/\u00a0/g, " ");
    if (c.nodeType !== 1) return "";
    const tag = c.tagName;
    if (tag === "DIV" || tag === "P") return (c.previousSibling ? "<br>" : "") + serialize(c);   // Enter inside the box
    if (!ALLOWED[tag] || (tag === "SPAN" && !c.getAttribute("class"))) return serialize(c);
    if (tag === "BR") return "<br>";
    const attrs = ALLOWED[tag].filter(a => c.getAttribute(a)).map(a => ` ${a}="${esc(c.getAttribute(a))}"`).join("");
    const t = tag.toLowerCase();
    return `<${t}${attrs}>${serialize(c)}</${t}>`;
  }).join("");
  const clean = el => serialize(el).replace(/(<br>)+$/, "").replace(/\s+/g, " ").trim();

  /* ───────── the editing itself ───────── */
  const onFocus = e => {
    const el = e.target.closest?.(".ed-able"); if (!el || !editing || el._shown) return;
    if (el.dataset.edKind === "data") { el._shown = true; el.textContent = el._ed.cur ?? el._ed.text; }   // show the raw text, including [links](https://…)
  };
  const onBlur = e => {
    const el = e.target.closest?.(".ed-able"); if (!el || !editing) return;
    if (el.dataset.edKind === "data") {
      el._shown = false;
      const text = norm(el.textContent);   // not innerText: that would pick up CSS uppercase
      el._ed.cur = text;
      el.innerHTML = (el._ed.pre === "![" ? esc(text) : inline(text)) + (el._ed.dot || "");
      window.fmtText?.(el);                 // **bold** and *italic*, same as the live page
      track(el, text !== el._ed.text, () => ({ file: el._ed.file, find: findOf(el._ed), replace: el._ed.key ? keyFind(text) : JSON.stringify(el._ed.pre + text + el._ed.post), d: el._ed }));
    } else {
      const now = clean(el);
      track(el, now !== el._ed.before, () => ({ file: PAGE, find: el._ed.find, replace: `>${now}<`, all: el.tagName === "FOOTER" }));
    }
  };
  const track = (el, changed, make) => {
    if (edits.get(el)?.del) return;          // it's marked for deletion: typing in it doesn't matter
    if (changed) edits.set(el, make()); else edits.delete(el);
    el.classList.toggle("ed-dirty", changed); paintBar();
  };
  const onKey = e => {
    const el = e.target.closest?.(".ed-able"); if (!el || !editing) return;
    if (e.key === "Escape") { el.blur(); return; }
    if (e.key === "Enter" && !(e.shiftKey && el.dataset.edKind === "html")) { e.preventDefault(); el.blur(); return; }   // Shift+Enter = new line (page text only)
    const k = (e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase();
    if (k === "k" || k === "b" || k === "i") { e.preventDefault(); doFmt(el, k === "k" ? "a" : k); }
  };
  /* ── little B / I / link buttons that float above the box you're typing in ──
     Page text gets real bold/italic. Project and iLearn text gets **bold**, *italic*
     and [words](https://…), which the site turns into formatting.               */
  const fmtBar = document.createElement("div");
  fmtBar.className = "ed-fmt"; fmtBar.hidden = true; fmtBar.setAttribute("role", "toolbar"); fmtBar.setAttribute("aria-label", "Text formatting");
  fmtBar.innerHTML = `<button type="button" data-f="b" title="Bold (Cmd/Ctrl+B)" aria-label="Bold"><b>B</b></button><button type="button" data-f="i" title="Italic (Cmd/Ctrl+I)" aria-label="Italic"><i>I</i></button><button type="button" data-f="a" title="Link (Cmd/Ctrl+K)" aria-label="Link">🔗</button><span class="adds"></span><button type="button" data-f="del" class="del" hidden>🗑</button>`;
  let fmtFor = null;
  const placeFmt = el => {
    fmtFor = el; if (!el) { fmtBar.hidden = true; return; }
    if (!fmtBar.isConnected) document.body.appendChild(fmtBar);
    const w = delWhat(el), gone = w && edits.get(w.nodes[0])?.del, del = $(".del", fmtBar);
    const adds = addWhat(el), A = adds ? [].concat(adds) : []; fmtBar._adds = A;
    $(".adds", fmtBar).innerHTML = A.map((x, i) => `<button type="button" data-f="add" data-i="${i}" class="add">${x.label}</button>`).join("");
    del.hidden = !w; if (w) { del.textContent = gone ? "↩ Keep" : "🗑 " + w.label; del.setAttribute("aria-label", gone ? "Keep it" : w.label); }
    fmtBar.querySelectorAll("[data-f=b],[data-f=i],[data-f=a]").forEach(b => b.hidden = el._ed?.pre === "![");
    if (el._ed?.pre === "![" && !w && !A.length) { fmtBar.hidden = true; return; }
    fmtBar.hidden = false;
    const r = el.getBoundingClientRect();
    fmtBar.style.left = Math.max(8, Math.min(innerWidth - fmtBar.offsetWidth - 8, r.left)) + "px";
    fmtBar.style.top = Math.max(8, r.top - fmtBar.offsetHeight - 8) + "px";
  };
  const wrapSel = (el, mark) => {           // wrap / unwrap the selected words in **…** or *…*
    const sel = getSelection(); if (!sel.rangeCount || !el.contains(sel.anchorNode)) return;
    let t = sel.toString();
    if (!t) { document.execCommand("insertText", false, mark + "text" + mark); return; }
    const lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0]; t = t.trim();
    const on = t.startsWith(mark) && t.endsWith(mark) && t.length > mark.length * 2 && !(mark === "*" && t.startsWith("**") && !t.startsWith("***"));
    document.execCommand("insertText", false, lead + (on ? t.slice(mark.length, -mark.length) : mark + t + mark) + trail);
  };
  const wrapHtml = (el, tags) => {          // page text: wrap the selection in <strong>/<em>, or take it off if it's already there
    const sel = getSelection(); if (!sel.rangeCount) return;
    const r = sel.getRangeAt(0); if (!el.contains(r.commonAncestorContainer)) return;
    let on = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
    while (on && on !== el && !tags.includes(on.tagName)) on = on.parentElement;
    if (on && on !== el) { on.replaceWith(...on.childNodes); return; }
    if (r.collapsed) return;
    const w = document.createElement(tags[0].toLowerCase()); w.append(r.extractContents()); r.insertNode(w);
    sel.removeAllRanges(); const nr = document.createRange(); nr.selectNodeContents(w); sel.addRange(nr);
  };
  const doFmt = (el, f) => {
    if (!el) return;
    if (el.dataset.edKind === "html") {
      if (f === "a") { const url = window.prompt("Link to (paste a web address):", "https://"); if (url && url !== "https://") document.execCommand("createLink", false, url); }
      else wrapHtml(el, f === "b" ? ["STRONG", "B"] : ["EM", "I"]);
      return;
    }
    if (f === "a") {
      const words = getSelection().toString().trim() || "words";
      const url = window.prompt("Link to (paste a web address):", "https://");
      if (url && url !== "https://") document.execCommand("insertText", false, `[${words}](${url.trim()})`);
      return;
    }
    wrapSel(el, f === "b" ? "**" : "*");
  };
  fmtBar.addEventListener("mousedown", e => e.preventDefault());   // keep the cursor in the text box
  fmtBar.addEventListener("click", e => { const b = e.target.closest("button[data-f]"); if (!b) return; if (b.dataset.f === "del") toggleDelete(fmtFor); else if (b.dataset.f === "add") { const el = fmtFor; el.blur(); addFrom(el, fmtBar._adds[+b.dataset.i]); } else doFmt(fmtFor, b.dataset.f); });
  document.addEventListener("focusin", e => { if (editing) placeFmt(e.target.closest?.(".ed-able") || null); });
  document.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement?.closest?.(".ed-able")) placeFmt(null); }, 0));
  addEventListener("scroll", () => fmtFor && placeFmt(fmtFor), { passive: true });
  addEventListener("resize", () => fmtFor && placeFmt(fmtFor));

  const onPaste = e => {                    // paste as plain text so no stray formatting sneaks in
    const el = e.target.closest?.(".ed-able"); if (!el || !editing) return;
    e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain"));
  };
  const onClick = e => {                    // clicking a link you're editing shouldn't leave the page
    const fig = editing && e.target.closest?.("figure.ed-photo");
    if (fig && !e.target.closest(".ed-able")) { e.preventDefault(); e.stopPropagation(); showPhotoBar(fig); return; }
    if (editing && e.target.closest(".ed-able") && e.target.closest("a")) e.preventDefault();
  };

  const setEditable = on => document.querySelectorAll(".ed-able").forEach(el => {
    if (on) { el.contentEditable = el.dataset.edKind === "data" && PLAIN_OK ? "plaintext-only" : "true"; el.spellcheck = true; }
    else el.removeAttribute("contenteditable");
  });

  /* ───────── delete a bullet, paragraph, fact or whole section ─────────
     Works on text from data.js / learn.js. The change waits until you press Save,
     and every result is checked to still be valid JavaScript before it's sent.  */
  const pairsOf = text => {                 // every [ ] { } ( ) pair, skipping strings and comments
    const st = [], out = [];
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"' || c === "'" || c === "`") { for (i++; i < text.length && text[i] !== c; i++) if (text[i] === "\\") i++; continue; }
      if (c === "/" && text[i + 1] === "*") { i = text.indexOf("*/", i + 2); if (i < 0) break; i++; continue; }
      if (c === "/" && text[i + 1] === "/") { i = text.indexOf("\n", i); if (i < 0) break; continue; }
      if ("[{(".includes(c)) st.push(i); else if ("]})".includes(c) && st.length) out.push([st.pop(), i]);
    }
    return out;
  };
  const around = (pairs, pos) => pairs.filter(([o, c]) => o < pos && pos < c).reduce((a, b) => !a || b[0] > a[0] ? b : a, null);
  const strEnd = (text, i) => { if (text[i] !== '"') return -1; for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === "\\") i++; return i + 1; };
  const valid = text => { try { new Function("window", text)({}); return true; } catch { return false; } };
  // take [s, e) out of a list, with its comma, and the whole line if it sat on its own line
  const cut = (text, s, e) => {
    const ls = text.lastIndexOf("\n", s - 1) + 1, own = /^[ \t]*$/.test(text.slice(ls, s));
    let j = e; while (/\s/.test(text[j] || "")) j++;
    if (text[j] === ",") {
      e = j + 1; const nl = text.indexOf("\n", e);
      if (own && nl > -1 && /^[ \t]*(\/\/[^\n]*)?$/.test(text.slice(e, nl))) return text.slice(0, ls) + text.slice(nl + 1);
      while (text[e] === " ") e++;
      return text.slice(0, s) + text.slice(e);
    }
    let k = s - 1; while (k >= 0 && /\s/.test(text[k])) k--;
    if (text[k] === ",") s = k;              // it was the last one: drop the comma before it instead
    return text.slice(0, s) + text.slice(e);
  };
  // what to remove for this piece of text: "section" | "line"; returns [start, end) or null
  const span = (text, d, want) => {
    const at = locate(text, d); if (at == null) return null;
    const pairs = pairsOf(text), box = around(pairs, at); if (!box) return null;
    const open = text[box[0]], before = text.slice(box[0] + 1, at), inMeta = /\bmeta\s*:\s*$/.test(text.slice(0, box[0]));
    if (want === "section") return open === "{" && /(^|[\s,{])h\s*:\s*$/.test(before) ? [box[0], box[1] + 1] : null;
    if (d.key) {                            // a fact's label → the whole "Label: value"
      if (!inMeta) return null;
      let v = at + findOf(d).length; while (/\s/.test(text[v])) v++;
      const e = strEnd(text, v); return e > 0 ? [at, e] : null;
    }
    const lit = findOf(d);
    if (open === "[") {
      const parent = around(pairs, box[0]);
      const isPair = /^\s*"(?:[^"\\]|\\.)*"\s*,\s*"(?:[^"\\]|\\.)*"\s*$/.test(text.slice(box[0] + 1, box[1]));
      return isPair && parent && text[parent[0]] === "[" ? [box[0], box[1] + 1] : [at, at + lit.length];
    }
    if (open === "{") {
      const m = before.match(/(?:^|[\s,{])([A-Za-z_$][\w$]*|"[^"]*")\s*:\s*$/);
      if (m && (inMeta || ["p", "note"].includes(m[1]))) return [at - (before.length - before.lastIndexOf(m[1])), at + lit.length];
    }
    return null;
  };
  const delWhat = el => {                   // what the trash button would remove for this box, and which page bits go grey
    if (el?.dataset.edKind === "html" && files[PAGE] && el._ed?.find && /^(P|LI|H2|H3|H4|BLOCKQUOTE|FIGCAPTION|DT|DD)$/.test(el.tagName) && !el.closest("header, nav, footer") && htmlRange(files[PAGE].text, el._ed.find))
      return { want: "html", label: el.tagName === "LI" ? "Delete bullet" : el.tagName[0] === "H" ? "Delete heading" : "Delete paragraph", nodes: [el] };
    if (!el || el.dataset.edKind !== "data" || !files[el._ed.file]) return null;
    const text = files[el._ed.file].text, h = el.closest("main h2");
    if (h && span(text, el._ed, "section")) {
      const nodes = [h]; for (let n = h.nextElementSibling; n && n.tagName !== "H2" && !n.matches(".pager, nav"); n = n.nextElementSibling) nodes.push(n);
      return { want: "section", label: "Delete section", nodes };
    }
    if (!span(text, el._ed, "line")) return null;
    const row = el.closest("li, .facts > div, .gist > div, .big-stats > div");
    if (row) return { want: "line", label: row.tagName === "LI" ? "Delete bullet" : "Delete this", nodes: [row] };
    if (/^(P|BLOCKQUOTE|H2|H3|FIGCAPTION)$/.test(el.tagName)) return { want: "line", label: el.tagName[0] === "H" ? "Delete heading" : "Delete paragraph", nodes: [el] };
    return null;
  };
  const toggleDelete = el => {
    const w = delWhat(el); if (!w) return;
    const key = w.nodes[0];
    if (edits.get(key)?.del) { edits.delete(key); w.nodes.forEach(n => n.classList.remove("ed-gone")); paintBar(); placeFmt(el); return; }
    for (const [k] of [...edits]) if (w.nodes.some(n => n !== k && n.contains(k))) { edits.delete(k); k.classList?.remove("ed-dirty"); }   // typing inside it no longer matters
    w.nodes.forEach(n => n.classList.add("ed-gone"));
    edits.set(key, w.want === "html" ? { file: PAGE, del: "html", find: el._ed.find, nodes: w.nodes } : { file: el._ed.file, del: w.want, d: { ...el._ed }, nodes: w.nodes });
    paintBar(); placeFmt(el);
  };

  /* ───────── archive / unarchive a project (archived: true in data.js) ───────── */
  const setArchived = async (slug, on) => {
    const f = await getFile("data.js"), r = block(f.text, slug);
    if (!r) throw new Error("couldn't find that project in data.js");
    let text = f.text; const part = text.slice(r[0], r[1]);
    if (on) {
      if (/\barchived\s*:\s*true/.test(part)) return false;
      const ls = text.lastIndexOf("\n", r[0]) + 1, nl = text.indexOf("\n", r[0]), ind = text.slice(ls, r[0]);
      text = text.slice(0, nl) + `\n${ind}archived: true,  // hidden from the whole site for now; delete this line to bring it back` + text.slice(nl);
    } else {
      const m = part.match(/\n[ \t]*archived\s*:\s*true\s*,?[^\n]*/); if (!m) return false;
      text = text.slice(0, r[0] + m.index) + text.slice(r[0] + m.index + m[0].length);
    }
    if (!valid(text)) throw new Error("that change would have broken data.js, so nothing was saved");
    const res = await putFile("data.js", text, f.sha, `${on ? "Archive" : "Unarchive"} project ${slug} from the site`);
    files["data.js"] = { sha: res.content.sha, text };
    return true;
  };
  const archiveUI = () => {
    const all = window.PROJECTS || [];
    if (PAGE === "project.html") {
      const slug = new URLSearchParams(location.search).get("p"), p = all.find(x => x.slug === slug);
      if (!p || p.archived || !bar) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "archive"; b.textContent = "Archive project";
      b.title = "Hide this project everywhere on the site, but keep everything you wrote";
      b.onclick = async () => {
        if (!window.confirm(`Archive "${p.title}"? It disappears from your site but nothing is deleted. You can bring it back from the projects page in edit mode.`)) return;
        b.disabled = true; msg("Archiving…");
        try { await setArchived(slug, true); msg(`Archived ✓ "${p.title}" leaves the site in about a minute.`); b.textContent = "Archived"; }
        catch (e) { msg(e.status ? why(e) : e.message); b.disabled = false; }
      };
      $(".save", bar).before(b);
    }
    const list = $("#project-list");
    if (PAGE === "projects.html" && list) {
      const gone = all.filter(p => p.archived); if (!gone.length) return;
      const sec = document.createElement("section"); sec.className = "ed-archived";
      sec.innerHTML = `<h2>archived <span>(only you see this, in edit mode)</span></h2><ul>${gone.map(p => `<li><span>${esc(p.title)}</span> <button type="button" data-slug="${esc(p.slug)}">Unarchive</button></li>`).join("")}</ul>`;
      sec.addEventListener("click", async e => {
        const b = e.target.closest("button[data-slug]"); if (!b) return;
        b.disabled = true; msg("Bringing it back…");
        try { await setArchived(b.dataset.slug, false); b.textContent = "Back ✓"; msg("Unarchived ✓ It'll be back on the site in about a minute."); }
        catch (err) { msg(err.status ? why(err) : err.message); b.disabled = false; }
      });
      list.after(sec);
    }
  };

  /* ───────── is this page showing an old copy? ─────────
     Your browser keeps data.js for a few minutes, so right after a save the page
     can still show the old words. Compare what's loaded with what's on GitHub.  */
  const checkStale = async () => {
    for (const name of DATA_FILES) {
      const tag = [...document.scripts].find(sc => new URL(sc.src || location.href, location.href).pathname.endsWith("/" + name));
      if (!tag || !files[name]) continue;
      try {
        const loaded = await (await fetch(tag.src, { cache: "force-cache" })).text();
        if (loaded.trim() !== files[name].text.trim()) { msg("This page is an older copy. Press Ctrl+Shift+R (Cmd+Shift+R on a Mac) to see your latest saves."); return true; }
      } catch {}
    }
    return false;
  };

  /* ═════════════════ ADD THINGS · PHOTOS · SITE-WIDE TEXT · GOING LIVE ═════════════════
     Everything new waits until Save, like word changes. Order inside one file on Save:
     word changes → additions → deletions.                                             */
  const J = s => JSON.stringify(s);
  let addSeq = 0;
  const lineIndent = (text, i) => { const ls = text.lastIndexOf("\n", i - 1) + 1; const m = text.slice(ls, i).match(/^[ \t]*/)[0]; return { ls, ind: m, own: /^[ \t]*$/.test(text.slice(ls, i)) }; };
  // where a list element (string or [a, b] pair) that holds this text starts and ends
  const elemOf = (text, d) => {
    const at = locate(text, d); if (at == null) return null;
    const pairs = pairsOf(text), box = around(pairs, at); if (!box) return null;
    const lit = findOf(d);
    if (text[box[0]] === "[") {
      const parent = around(pairs, box[0]);
      const isPair = /^\s*"(?:[^"\\]|\\.)*"\s*,\s*"(?:[^"\\]|\\.)*"\s*$/.test(text.slice(box[0] + 1, box[1]));
      if (isPair && parent && text[parent[0]] === "[") return { s: box[0], e: box[1] + 1, pair: true, box, pairs };
      return { s: at, e: at + lit.length, pair: false, box, pairs };
    }
    return { s: at, e: at + lit.length, obj: true, box, pairs };
  };
  const insertAfterElem = (text, s, e, item) => {
    const { ind, own } = lineIndent(text, s);
    return text.slice(0, e) + (own ? `,\n${ind}${item}` : `, ${item}`) + text.slice(e);
  };
  const insertProp = (text, box, prop) => {     // add "key: value" at the end of an object { … }
    let k = box[1] - 1; while (/\s/.test(text[k])) k--;
    const multi = text.slice(box[0], box[1]).includes("\n");
    const { ind } = lineIndent(text, box[0]);
    const sep = text[k] === "{" ? "" : ",";
    return text.slice(0, k + 1) + (multi ? `${sep}\n${ind}  ${prop}` : `${sep} ${prop}`) + text.slice(k + 1);
  };
  // how an addition lands in the file text; returns the new text or null
  const applyAdd = (text, a, vals) => {
    const d = a.d;
    if (a.type === "item" || a.type === "row" || a.type === "photo") {
      const el = elemOf(text, d); if (!el || el.obj) return null;
      const item = a.type === "photo" ? `[${J(vals.src)}, ${J(vals.t || "")}]` : el.pair ? `[${J(vals.l)}, ${J(vals.t)}]` : J((a.pre || "") + vals.t);
      return insertAfterElem(text, el.s, el.e, item);
    }
    const at = locate(text, d); if (at == null) return null;
    const pairs = pairsOf(text), box = around(pairs, at); if (!box) return null;
    if (a.type === "section") {
      if (text[box[0]] !== "{") return null;
      const obj = vals.p ? `{ h: ${J(vals.h)}, p: ${J(vals.p)} }` : `{ h: ${J(vals.h)} }`;
      return insertAfterElem(text, box[0], box[1] + 1, obj);
    }
    if (a.type === "bullets") return text[box[0]] === "{" ? insertProp(text, box, `items: [${J(vals.t)}]`) : null;
    if (a.type === "figs") return text[box[0]] === "{" ? insertProp(text, box, `figs: [[${J(vals.src)}, ""]]`) : null;
    if (a.type === "fact") return text[box[0]] === "{" ? insertProp(text, box, `${J(vals.l)}: ${J(vals.t)}`) : null;
    return null;
  };

  /* ── page text (.html files): delete an element, or add one after it ── */
  const htmlRange = (text, find) => {       // the whole <tag …>…</tag> around a ">inner<" match
    const at = spots(text, find); if (at.length !== 1) return null;
    const p = at[0], os = text.lastIndexOf("<", p), cs = p + find.length - 1;
    if (os < 0 || text.slice(cs, cs + 2) !== "</") return null;
    return [os, text.indexOf(">", cs) + 1];
  };
  const cutHtml = (text, s, e) => {
    const { ls, own } = lineIndent(text, s), nl = text.indexOf("\n", e);
    if (own && nl > -1 && /^[ \t]*$/.test(text.slice(e, nl))) return text.slice(0, ls) + text.slice(nl + 1);
    return text.slice(0, s) + text.slice(e);
  };
  const escHtml = t => String(t).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /* ── what "+" offers for the box you're in ── */
  const addWhat = el => {
    if (!el || !editing) return null;
    if (el.dataset.edKind === "html") {
      const blk = el.closest("main li, main p, main h2, main h3, main blockquote") || el;
      if (!el._ed?.find || !files[PAGE] || !htmlRange(files[PAGE].text, el._ed.find) || el.closest("header, nav, footer")) return null;
      return { kind: "html", label: blk.tagName === "LI" ? "＋ Bullet" : "＋ Paragraph", anchorNode: blk };
    }
    if (el.dataset.edKind !== "data" || !files[el._ed.file]) return null;
    const text = files[el._ed.file].text, d = el._ed;
    const out = [];
    const h = el.closest("main h2");
    if (h && span(text, d, "section")) {
      const secNodes = [h]; for (let n = h.nextElementSibling; n && n.tagName !== "H2" && !n.matches(".pager, nav, .ask"); n = n.nextElementSibling) secNodes.push(n);
      out.push({ type: "section", label: "＋ Section", anchorNode: secNodes[secNodes.length - 1] });
      const at = locate(text, d), box = at != null && around(pairsOf(text), at), body = box ? text.slice(box[0], box[1]) : "";
      if (box && !/\bitems\s*:/.test(body)) out.push({ type: "bullets", label: "＋ Bullets", anchorNode: secNodes.find(n => n.tagName === "P" && !n.classList.contains("note")) || h });
      if (box && !/\bfigs\s*:/.test(body) && PAGE === "project.html") out.push({ type: "figs", label: "＋ Photo", anchorNode: secNodes[secNodes.length - 1] });
      return out;
    }
    if (d.key || el.closest(".facts")) {
      const at = locate(text, d), box = at != null && around(pairsOf(text), at);
      if (box && text[box[0]] === "{" && /\bmeta\s*:\s*$/.test(text.slice(0, box[0]))) out.push({ type: "fact", label: "＋ Fact", anchorNode: el.closest(".facts") });
      return out;
    }
    const e = elemOf(text, d); if (!e || e.obj) return out;
    const row = el.closest("li, .gist > div, .big-stats > div");
    if (row) out.push({ type: row.tagName === "LI" ? "item" : "row", label: row.tagName === "LI" ? "＋ Bullet" : "＋ Row", anchorNode: row, pair: e.pair });
    else if (/^(P|H2|H3|BLOCKQUOTE)$/.test(el.tagName)) out.push({ type: "item", label: "＋ Paragraph", anchorNode: el, pair: false });
    return out;
  };

  // a new, typeable placeholder on the page; returns its main node
  const ph = (tag, text, k) => { const n = document.createElement(tag); n.className = "ed-new-f"; n.contentEditable = PLAIN_OK ? "plaintext-only" : "true"; n.dataset.ph = text; if (k) n.dataset.k = k; return n; };   // empty, with a grey hint until you type
  const placeAfter = (anchor, key, nodes) => {   // after the anchor and any earlier additions made from it
    let last = anchor; for (const [, ed] of edits) if (ed.add && ed.akey === key) last = ed.nodes[ed.nodes.length - 1];
    last.after(...nodes);
  };
  const addFrom = (el, w) => {
    const seq = ++addSeq;
    if (w.kind === "html") {
      const tag = w.anchorNode.tagName === "LI" ? "li" : "p";
      const n = ph(tag, tag === "li" ? "New bullet" : "New paragraph", "t"); n.classList.add("ed-new");
      const akey = "html|" + el._ed.find;
      placeAfter(w.anchorNode, akey, [n]);
      edits.set(n, { file: PAGE, add: true, html: true, akey, seq, tag, find: el._ed.find, nodes: [n] });
      paintBar(); n.focus(); return;
    }
    const d = { ...el._ed }, akey = `${d.file}|${d.owner}|${d.raw}|${d.nth}|${w.type}`;
    let nodes = [], main;
    if (w.type === "section") {
      const h = ph("h2", "New section", "h"), p = ph("p", "Write something here.", "p");
      nodes = [h, p]; main = h;
    } else if (w.type === "bullets") {
      const ul = document.createElement("ul"), li = ph("li", "New bullet", "t"); ul.append(li); nodes = [ul]; main = li;
    } else if (w.type === "figs") {
      return pickPhoto(src => {
        const fig = document.createElement("div"); fig.className = "figs sec-figs ed-new"; fig.innerHTML = `<figure><img alt="" src="${src.preview}"></figure>`;
        placeAfter(w.anchorNode, akey, [fig]);
        edits.set(fig, { file: d.file, add: true, a: { type: "figs", d }, akey, seq, nodes: [fig], vals: () => ({ src: src.path }) });
        paintBar();
      });
    } else if (w.type === "fact") {
      const div = document.createElement("div"); div.append(ph("dt", "Label", "l"), ph("dd", "Value", "t")); nodes = [div]; main = div.firstChild;
      w.anchorNode.append(div);
    } else if (w.pair) {
      const li = document.createElement(w.type === "row" ? "div" : "li");
      li.append(ph(w.type === "row" ? "dt" : "strong", "Label", "l"), document.createTextNode(w.type === "row" ? "" : ". "), ph(w.type === "row" ? "dd" : "span", "New text", "t"));
      nodes = [li]; main = li.querySelector("[data-k=l]");
    } else {
      const tag = w.anchorNode.tagName === "LI" ? "li" : "p";
      const n = ph(tag, tag === "li" ? "New bullet" : "New paragraph", "t"); nodes = [n]; main = n;
    }
    nodes.forEach(n => n.classList.add("ed-new"));
    if (w.type !== "fact") placeAfter(w.anchorNode, akey, nodes);
    const pre = w.type === "item" && !w.pair && d.pre && d.pre !== "## " && d.pre !== "![" ? d.pre : "";   // a new line after a "- bullet" is a bullet too
    const read = () => { const v = {}; for (const n of nodes) { (n.dataset.k ? [n] : [...n.querySelectorAll("[data-k]")]).forEach(f => v[f.dataset.k] = norm(f.textContent)); } return v; };
    edits.set(nodes[0], { file: d.file, add: true, a: { type: w.type, d, pre }, akey, seq, nodes, vals: read });
    paintBar(); main?.focus();
  };

  /* ── photos: replace, delete, add after (project pages) ── */
  const photoTargets = () => {               // figures on this page whose picture comes from a string in data.js
    if (PAGE !== "project.html") return;
    const slug = new URLSearchParams(location.search).get("p");
    const all = strings().filter(s => s.owner === slug && s.file === "data.js" && /^assets\//.test(s.raw));
    const tally = {}; all.forEach(s => { s.nth = tally[s.raw] = (tally[s.raw] ?? -1) + 1; }); all.forEach(s => s.total = tally[s.raw] + 1);
    const used = {};
    document.querySelectorAll("main figure").forEach(fig => {
      const z = fig.querySelector("button.zoom"), m = fig.querySelector("img, video");
      const src = (z?.dataset.full || m?.getAttribute("src") || "").split("?")[0];
      if (!/^assets\//.test(src) || m?.tagName === "VIDEO") return;   // videos still go through GitHub
      const c = all.filter(s => s.raw === src), n = used[src] || 0; if (!c[n]) return;
      used[src] = n + 1;
      fig.classList.add("ed-photo"); fig._ph = { ...c[n], pre: "", post: "" };
    });
  };
  const photoBar = document.createElement("div"); photoBar.className = "ed-fmt ed-photobar"; photoBar.hidden = true;
  let photoFor = null;
  const showPhotoBar = fig => {
    photoFor = fig; if (!fig) { photoBar.hidden = true; return; }
    if (!photoBar.isConnected) document.body.appendChild(photoBar);
    const text = files["data.js"]?.text || "", d = fig._ph, e = elemOf(text, d);
    const inList = e && e.pair, gone = edits.get(fig)?.del;
    photoBar.innerHTML = `<button type="button" data-p="rep">Replace photo</button>` + (inList ? `<button type="button" data-p="add">＋ Photo after</button><button type="button" data-p="del" class="del">${gone ? "↩ Keep" : "🗑 Delete photo"}</button>` : "") + `<button type="button" data-p="x" aria-label="Close">✕</button>`;
    photoBar.hidden = false;
    const r = fig.getBoundingClientRect();
    photoBar.style.left = Math.max(8, Math.min(innerWidth - photoBar.offsetWidth - 8, r.left)) + "px";
    photoBar.style.top = Math.max(8, r.top + 8) + "px";
  };
  photoBar.addEventListener("click", e => {
    const b = e.target.closest("button[data-p]"), fig = photoFor; if (!b || !fig) return;
    const d = fig._ph;
    if (b.dataset.p === "x") return showPhotoBar(null);
    if (b.dataset.p === "rep") return pickPhoto(src => {
      fig.querySelectorAll("img").forEach(i => i.src = src.preview); fig.querySelector("button.zoom")?.setAttribute("data-full", src.preview);
      fig.classList.add("ed-dirty");
      edits.set(fig, { file: "data.js", d, find: J(d.raw), replace: J(src.path) }); paintBar(); showPhotoBar(fig);
    });
    if (b.dataset.p === "del") {
      if (edits.get(fig)?.del) { edits.delete(fig); fig.classList.remove("ed-gone"); }
      else { edits.set(fig, { file: "data.js", del: "line", d, nodes: [fig] }); fig.classList.add("ed-gone"); }
      paintBar(); return showPhotoBar(fig);
    }
    if (b.dataset.p === "add") {
      const seq = ++addSeq, akey = `data.js|${d.owner}|${d.raw}|${d.nth}|photo`;
      return pickPhoto(src => {
        const nf = document.createElement("figure"); nf.className = "ed-new"; nf.innerHTML = `<img alt="" src="${src.preview}">`;
        placeAfter(fig, akey, [nf]);
        edits.set(nf, { file: "data.js", add: true, a: { type: "photo", d }, akey, seq, nodes: [nf], vals: () => ({ src: src.path, t: "" }) });
        paintBar();
      });
    }
  });
  // choose a picture, shrink it if it's huge, upload it to assets/img/<project>/ right away
  const pickPhoto = done => {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      msg("Uploading photo…");
      try {
        const slug = new URLSearchParams(location.search).get("p") || "misc";
        let blob = f, ext = (f.name.match(/\.(\w+)$/) || [, "jpg"])[1].toLowerCase();
        if (!/gif|svg/.test(f.type)) {
          const bmp = await createImageBitmap(f), s = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
          const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
          c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
          const png = f.type === "image/png"; ext = png ? "png" : "jpg";
          blob = await new Promise(r => c.toBlob(r, png ? "image/png" : "image/jpeg", .86));
        }
        const name = (f.name.replace(/\.\w+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "photo").slice(0, 40);
        const path = `assets/img/${slug}/${name}-${Date.now().toString(36)}.${ext}`;
        const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
        await gh(`contents/${path.split("/").map(encodeURIComponent).join("/")}`, { method: "PUT", body: JSON.stringify({ message: `Upload ${path} from the site`, content: b64, branch: BRANCH }) });
        done({ path, preview: URL.createObjectURL(blob) });
        msg("Photo uploaded. Press Save to put it on the page.");
      } catch (e) { msg(e.status ? why(e) : "Couldn't use that photo: " + e.message); }
    };
    inp.click();
  };

  /* ── header / nav / footer: the same on every page, so change them on every page ── */
  const HTML_FILES = ["index.html", "projects.html", "project.html", "learn.html", "entry.html", "art.html", "accessibility.html", "404.html"];
  const renameNav = () => {
    const links = [...document.querySelectorAll("header nav .links > a")].map(a => [a.getAttribute("href"), a.textContent.trim()]);
    if (!links.length) return;
    dialog(`<h2>Menu links</h2><p class="hint">These are the same on every page, so a change here is saved to every page.</p>
      ${links.map(([h, t], i) => `<label for="nv-${i}">${esc(h)}</label><input id="nv-${i}" value="${esc(t)}">`).join("")}
      <p class="err" role="alert"></p><div class="row"><button type="button" class="no">Cancel</button><button type="button" class="go">Save everywhere</button></div>`,
      (box, close) => {
        $(".no", box).onclick = close;
        const go = $(".go", box), err = $(".err", box);
        go.onclick = async () => {
          const map = links.map(([h, t], i) => [h, t, $("#nv-" + i, box).value.trim()]).filter(([, t, n]) => n && n !== t);
          if (!map.length) { close(); return; }
          go.disabled = true; err.textContent = "Saving…";
          try {
            let n = 0;
            for (const name of HTML_FILES) {
              let f; try { f = await getFile(name); } catch { continue; }
              const s = f.text.indexOf("<nav"), e = f.text.indexOf("</nav>", s); if (s < 0 || e < 0) continue;
              let nav = f.text.slice(s, e);
              for (const [h, t, nw] of map) nav = nav.replace(new RegExp(`(<a[^>]*href="${reEsc(h)}"[^>]*>)\\s*${reEsc(escHtml(t))}\\s*(</a>)`), `$1${escHtml(nw)}$2`);
              const text = f.text.slice(0, s) + nav + f.text.slice(e);
              if (text !== f.text) { await putFile(name, text, f.sha, `Rename menu links from the site`); n++; if (name === PAGE) files[PAGE] = { ...files[PAGE], text }; }
            }
            map.forEach(([h, , nw]) => document.querySelectorAll(`header nav .links > a[href="${h}"]`).forEach(a => a.textContent = nw));
            err.textContent = `Saved ✓ on ${n} page${n === 1 ? "" : "s"}. Live in about a minute.`; go.textContent = "Done"; go.disabled = false; go.onclick = close;
          } catch (e) { err.textContent = e.status ? why(e) : e.message; go.disabled = false; }
        };
      });
  };

  /* ── after a save: wait until GitHub Pages serves it, refresh the browser's copy, then reload if things moved ── */
  const waitLive = async (saved, reload) => {
    const urls = Object.keys(saved).map(name => {
      if (name === PAGE) return location.pathname;
      const tag = [...document.scripts].find(sc => new URL(sc.src || location.href, location.href).pathname.endsWith("/" + name));
      return tag ? tag.src : null;
    }).filter(Boolean).map((u, i) => [u, Object.values(saved)[i]]);
    for (let tries = 0; tries < 40; tries++) {
      await new Promise(r => setTimeout(r, tries ? 6000 : 15000));
      let all = true;
      for (const [u, text] of urls) { try { const t = await (await fetch(u, { cache: "reload" })).text(); if (t.trim() !== text.trim()) all = false; } catch { all = false; } }
      if (all) {
        if (reload && !edits.size) { msg("Live ✓ Refreshing…"); ss.set(ON_KEY, "1"); location.reload(); }
        else msg("Live ✓ Your changes are on the site now.");
        return true;
      }
      msg(`Saved ✓ Putting it live… (${Math.round((tries * 6 + 15))}s)`);
    }
    msg("Saved ✓ It's taking GitHub longer than usual. Press Ctrl+Shift+R in a minute or two.");
    return false;
  };

  /* ── whole projects and entries ── */
  const slugify = t => t.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 50) || "project";
  const newProject = () => dialog(`
    <h2>New project</h2>
    <label for="np-title">Title</label><input id="np-title" placeholder="MantaRay">
    <label for="np-sub">One line about it (shows under the title)</label><input id="np-sub" placeholder="TechStart 2026 · 3rd Place">
    <label for="np-group">Where it goes</label><select id="np-group"><option value="eng">engineering</option><option value="design">product design</option></select>
    <label for="np-tag">Tag</label><input id="np-tag" placeholder="Robotics">
    <p class="hint">It starts with a short intro and one section. After it's live you can fill in everything, add sections, facts and photos right on its page.</p>
    <p class="err" role="alert"></p>
    <div class="row"><button type="button" class="no">Cancel</button><button type="button" class="go">Create</button></div>`,
    (box, close) => {
      $(".no", box).onclick = close;
      const v = id => $(id, box).value.trim(), err = $(".err", box), go = $(".go", box);
      go.onclick = async () => {
        const title = v("#np-title"); if (!title) { err.textContent = "Give it a title first."; return; }
        go.disabled = true; err.textContent = "Creating…";
        try {
          const f = await getFile("data.js"); let slug = slugify(title);
          for (let n = 2; f.text.includes(`slug: ${J(slug)}`); n++) slug = slug.replace(/-\d+$/, "") + "-" + n;
          const at = spots(f.text, "window.PROJECTS")[0]; if (at == null) throw new Error("couldn't find the project list");
          const pairs = pairsOf(f.text), open = f.text.indexOf("[", at), arr = pairs.find(([o]) => o === open); if (!arr) throw new Error("couldn't read the project list");
          let k = arr[1] - 1; while (/\s/.test(f.text[k])) k--;
          const obj = `  {\n    slug: ${J(slug)},\n    group: ${J(v("#np-group"))},\n    title: ${J(title)},\n    subtitle: ${J(v("#np-sub"))},\n    tag: ${J(v("#np-tag"))},\n    lede: "Write a short intro here.",\n    sections: [\n      { h: "What I did", items: ["Write a bullet here."] }\n    ]\n  }`;
          const text = f.text.slice(0, k + 1) + (f.text[k] === "[" ? "\n" : ",\n") + obj + f.text.slice(k + 1);
          if (!valid(text)) throw new Error("that would have broken data.js, so nothing was saved");
          await putFile("data.js", text, f.sha, `Add project: ${title}`); files["data.js"].text = text;
          err.textContent = "Created ✓ Waiting for it to go live (about a minute)…";
          ss.set(ON_KEY, "1");
          await waitLive({ "data.js": text }, false);
          location.href = `project.html?p=${encodeURIComponent(slug)}`;
        } catch (e) { err.textContent = e.status ? why(e) : e.message; go.disabled = false; }
      };
    });
  const removeWhole = async (file, slug, what, back) => {
    if (!window.confirm(`Delete this ${what} completely? This removes all of its text from your site. (Archiving instead keeps it.)`)) return;
    msg("Deleting…");
    try {
      const f = await getFile(file), at = spots(f.text, `slug: ${J(slug)}`); if (at.length !== 1) throw new Error("couldn't find it in " + file);
      const box = around(pairsOf(f.text), at[0]); if (!box || f.text[box[0]] !== "{") throw new Error("couldn't find where it starts and ends");
      const text = cut(f.text, box[0], box[1] + 1);
      if (!valid(text)) throw new Error("that would have broken " + file + ", so nothing was saved");
      await putFile(file, text, f.sha, `Delete ${what} ${slug} from the site`);
      msg("Deleted ✓ Waiting for it to go live…");
      await waitLive({ [file]: text }, false);
      location.href = back;
    } catch (e) { msg(e.status ? why(e) : e.message); }
  };

  /* ── an iLearn entry's date ── */
  const dateUI = () => {
    if (PAGE !== "entry.html") return;
    const slug = new URLSearchParams(location.search).get("e"), e = (window.LEARN || []).find(x => x.slug === slug), t = $("main .meta time");
    if (!e || !t) return;
    const all = strings().filter(s => s.owner === slug && s.raw === e.date), d = { ...all[0], nth: 0, total: all.length };
    t.classList.add("ed-able"); t.title = "Change the date"; t.style.cursor = "pointer";
    t.addEventListener("click", () => {
      const v = window.prompt("Date (YYYY-MM-DD):", edits.get(t)?.replace?.slice(1, -1) || e.date);
      if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return;
      if (v.trim() === e.date) { edits.delete(t); t.classList.remove("ed-dirty"); }
      else { edits.set(t, { file: "learn.js", d, find: J(e.date), replace: J(v.trim()) }); t.classList.add("ed-dirty"); t.textContent = v.trim(); }
      paintBar();
    });
  };

  const wholeUI = () => {
    if (!bar) return;
    const add = (label, fn, title) => { const b = document.createElement("button"); b.type = "button"; b.className = "archive"; b.textContent = label; if (title) b.title = title; b.onclick = fn; $(".save", bar).before(b); return b; };
    if (PAGE === "projects.html") add("+ New project", newProject);
    if (PAGE === "project.html") {
      const slug = new URLSearchParams(location.search).get("p");
      if ((window.PROJECTS || []).some(p => p.slug === slug)) add("Delete project", () => removeWhole("data.js", slug, "project", "projects.html"), "Remove this project and all its text for good");
    }
    if (PAGE === "entry.html") {
      const slug = new URLSearchParams(location.search).get("e");
      if ((window.LEARN || []).some(x => x.slug === slug)) add("Delete entry", () => removeWhole("learn.js", slug, "entry", "learn.html"), "Remove this iLearn entry for good");
    }
  };

  /* ───────── toolbar ───────── */
  let bar, pen;
  const msg = t => { if (bar) $(".ed-msg", bar).textContent = t; };
  const paintBar = () => {
    if (!bar) return;
    const n = edits.size;
    msg(n ? `${n} unsaved change${n > 1 ? "s" : ""}` : `Click any outlined text to change it`);
    $(".save", bar).disabled = !n; $(".undo", bar).disabled = !n;
  };
  const showBar = () => {
    bar = document.createElement("div"); bar.className = "ed-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Edit mode");
    bar.innerHTML = `<span class="ed-msg" aria-live="polite"></span>
      <button type="button" class="undo">Undo</button>
      ${PAGE === "learn.html" ? `<button type="button" class="new">+ New iLearn entry</button>` : ""}
      <button type="button" class="go save">Save</button>
      <button type="button" class="done">Done</button>
      <button type="button" class="more" aria-label="More options" title="More options">⋯</button>`;
    document.body.appendChild(bar);
    $(".save", bar).onclick = save;
    $(".undo", bar).onclick = () => { if (confirmLeave("Undo all your unsaved changes on this page?")) location.reload(); };
    $(".done", bar).onclick = () => { if (!edits.size || confirmLeave("You have unsaved changes. Leave edit mode and throw them away?")) stop(true); };
    $(".more", bar).onclick = moreMenu;
    $(".new", bar) && ($(".new", bar).onclick = newEntry);
    paintBar();
  };
  const confirmLeave = q => window.confirm(q);

  const moreMenu = () => dialog(`
    <h2>Edit mode</h2>
    <p>Outlined text can be changed. Click it, type, then press <b>Save</b>. Each save goes straight to your live site (about a minute to show up).</p>
    <p class="hint">Enter finishes a box. Select words and use the B / I / 🔗 buttons above the box (or Cmd/Ctrl + B, I, K) for bold, italics and links. On page text, Shift + Enter adds a new line. In project and iLearn text the formatting shows as **bold**, *italic* and [words](https://…) while you type, and turns into the real thing when you click away.</p>
    <p class="hint"><b>Adding:</b> click into a bullet, paragraph, fact or section heading and use the green ＋ buttons in the little bar (＋ Bullet, ＋ Paragraph, ＋ Fact, ＋ Section, ＋ Bullets, ＋ Photo). New bits appear with a green outline; type in them and press Save. In an iLearn entry, start a new paragraph with "## " to make it a heading, or "- " for a bullet. <b>+ New project</b> is on the projects page, <b>+ New iLearn entry</b> on the iLearn page.</p>
    <p class="hint"><b>Removing:</b> 🗑 in the same bar removes a bullet, paragraph, fact or whole section. On a project page, <b>Archive project</b> hides it (nothing is deleted; archived ones are listed at the bottom of the projects page with Unarchive) and <b>Delete project</b> removes it for good. iLearn entries have <b>Delete entry</b>.</p>
    <p class="hint"><b>Photos</b> (project pages): click a photo to replace it, delete it or add one after it. Click an iLearn entry's date to change it.</p>
    <p class="hint">Anything without an outline (the animated page titles, the art page's paintings) still has to be changed on GitHub: <a href="https://github.com/${REPO}" target="_blank" rel="noopener">open the repo</a>.</p>
    <div class="row"><button type="button" class="nav">Rename menu links</button><button type="button" class="forget">Remove my key from this browser</button><button type="button" class="go">Close</button></div>`,
    (box, close) => {
      $(".go", box).onclick = close;
      $(".nav", box).onclick = () => { close(); renameNav(); };
      $(".forget", box).onclick = () => { if (window.confirm("Remove your GitHub key from this browser? You can set it up again later with your secret ?edit= link.")) { ls.set(TOKEN_KEY, null); close(); stop(true); pen?.remove(); } };
    });

  /* ───────── save ───────── */
  const save = async () => {
    if (!edits.size) return;
    document.activeElement?.closest?.(".ed-able")?.blur();
    const btn = $(".save", bar); btn.disabled = true; msg("Saving…");
    const byFile = {};
    for (const [el, ed] of edits) (byFile[ed.file] ||= []).push([el, ed]);
    const rank = ed => ed.del ? 2 : ed.add ? 1 : 0;
    for (const list of Object.values(byFile)) list.sort((a, b) => rank(a[1]) - rank(b[1]) || (b[1].seq || 0) - (a[1].seq || 0));   // word changes, then additions (newest first, so they end up in order), then deletions
    const saved = {}; let moved = false; const everywhere = [];
    const failed = [];
    try {
      for (const [name, list] of Object.entries(byFile)) {
        for (let attempt = 0; ; attempt++) {
          const f = await getFile(name);
          let text = f.text; const done = [];
          for (const [el, ed] of list) {
            let next = null;
            if (ed.add && ed.html) {
              const r = htmlRange(text, ed.find), v = norm(ed.nodes[0].textContent);
              if (!v) { done.push([el, ed]); continue; }
              if (r) { const { ind, own } = lineIndent(text, r[0]); next = text.slice(0, r[1]) + (own ? `\n${ind}` : " ") + `<${ed.tag}>${escHtml(v)}</${ed.tag}>` + text.slice(r[1]); }
            }
            else if (ed.add) {
              const v = ed.vals(); if (!Object.values(v).some(Boolean)) { done.push([el, ed]); continue; }
              next = applyAdd(text, ed.a, v); if (next && name.endsWith(".js") && !valid(next)) next = null;
            }
            else if (ed.del === "html") { const r = htmlRange(text, ed.find); if (r) next = cutHtml(text, r[0], r[1]); }
            else if (ed.del) { const sp = span(text, ed.d, ed.del); if (sp) { const t2 = cut(text, sp[0], sp[1]); if (valid(t2)) next = t2; } }
            else if (ed.d) { const at = locate(text, ed.d, ed.find); if (at != null) { ed.at = at; next = text.slice(0, at) + ed.replace + text.slice(at + ed.find.length); } }
            else next = replaceOnce(text, ed.find, ed.replace);
            if (next === null) { failed.push(el); continue; }
            text = next; done.push([el, ed]);
          }
          if (!done.length) break;
          const what = PAGE === name ? `${PAGE}` : `${name} (from ${PAGE})`;
          try { const r = await putFile(name, text, f.sha, `Edit ${what} from the site`); files[name] = { sha: r.content.sha, text }; saved[name] = text; }
          catch (e) { if (e.status === 409 && attempt === 0) { failed.length = 0; continue; } throw e; }
          for (const [el, ed] of done) {       // what's saved becomes the new starting point
            edits.delete(el); el.classList.remove("ed-dirty");
            if (ed.del) { moved = true; ed.nodes.forEach(n => n.remove()); continue; }
            if (ed.add) { moved = true; ed.nodes.forEach(n => n.classList.remove("ed-new")); continue; }
            if (ed.all) everywhere.push(ed);
            if (!el.dataset?.edKind) { moved = true; continue; }   // a photo or a date
            if (el.dataset.edKind === "data") {
              el._ed.raw = el._ed.pre + el._ed.cur + el._ed.post; el._ed.text = el._ed.cur;
              const r = block(text, el._ed.owner), at = r ? spots(text, ed.replace).filter(i => i >= r[0] && i < r[1]) : [];
              el._ed.total = at.length; el._ed.nth = Math.max(0, at.findIndex(i => i >= ed.at - 2));
            }
            else { el._ed.find = ed.replace; el._ed.before = ed.replace.slice(1, -1); }
          }
          break;
        }
      }
      for (const ed of everywhere) for (const name of HTML_FILES) {   // the footer is the same on every page
        if (name === PAGE) continue;
        try { const f = await getFile(name), t = replaceOnce(f.text, ed.find, ed.replace); if (t) await putFile(name, t, f.sha, `Edit footer (from ${PAGE}) from the site`); } catch {}
      }
      paintBar();
      if (failed.length) { failed.forEach(el => el.style.outlineColor = "#ff9b9b"); msg(`Saved the rest, but ${failed.length} change${failed.length > 1 ? "s" : ""} (red) couldn't be matched in the file. Edit ${failed.length > 1 ? "those" : "that one"} on GitHub.`); }
      else { msg("Saved ✓ Putting it live (about a minute)…"); if (Object.keys(saved).length) waitLive(saved, moved); }
    } catch (e) { msg(why(e)); }
    btn.disabled = !edits.size;
  };

  /* ───────── new iLearn entry ───────── */
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const newEntry = () => dialog(`
    <h2>New iLearn entry</h2>
    <label for="ne-title">Title</label><input id="ne-title" placeholder="how public-key cryptography actually works">
    <label for="ne-subject">Subject (a word or two)</label><input id="ne-subject" placeholder="cryptography">
    <label for="ne-kind">Kind</label><select id="ne-kind"><option>rabbit hole</option><option>course</option><option>book</option><option>build</option><option>essay</option></select>
    <label for="ne-date">Date</label><input id="ne-date" type="date" value="${today()}">
    <label for="ne-summary">One line for the list</label><input id="ne-summary">
    <label for="ne-body">The entry</label>
    <textarea id="ne-body" placeholder="Leave a blank line between paragraphs.&#10;&#10;## a heading&#10;&#10;- a bullet&#10;- another bullet"></textarea>
    <p class="hint">Blank line = new paragraph. Start a line with "## " for a heading, "- " for a bullet, "> " for a quote. Links: [words](https://…).</p>
    <p class="err" role="alert"></p>
    <div class="row"><button type="button" class="no">Cancel</button><button type="button" class="go">Publish</button></div>`,
    (box, close) => {
      $(".no", box).onclick = close;
      const go = $(".go", box), err = $(".err", box), v = id => $(id, box).value.trim();
      go.onclick = async () => {
        const title = v("#ne-title"); if (!title) { err.textContent = "Give it a title first."; return; }
        const lines = v("#ne-body").split(/\n\s*\n|\n(?=\s*(?:- |## |> ))/).map(norm).filter(Boolean);
        let slug = title.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60) || "entry";
        go.disabled = true; err.textContent = "Publishing…";
        try {
          const f = await getFile("learn.js");
          for (let n = 2; f.text.includes(`slug: ${JSON.stringify(slug)}`); n++) slug = slug.replace(/-\d+$/, "") + "-" + n;
          const J = JSON.stringify, block = `
  {
    slug: ${J(slug)},
    date: ${J(v("#ne-date") || today())},
    title: ${J(title)},
    subject: ${J(v("#ne-subject"))},
    kind: ${J(v("#ne-kind"))},
    star: false,
    summary: ${J(v("#ne-summary"))},
    sources: [],
    body: [
${lines.map(l => "      " + J(l)).join(",\n")}
    ]
  },`;
          const anchor = "window.LEARN = [";
          const next = replaceOnce(f.text, anchor, anchor + block);
          if (next === null) throw new Error("couldn't find the list in learn.js");
          await putFile("learn.js", next, f.sha, `Add iLearn entry: ${title}`);
          err.textContent = "";
          $(".ed-box", document).innerHTML = `<h2>Published ✓</h2><p>It'll show up at <a href="entry.html?e=${esc(slug)}">entry.html?e=${esc(slug)}</a> in about a minute. Images and sources can be added on GitHub in learn.js for now.</p><div class="row"><button type="button" class="go">Close</button></div>`;
          $(".ed-box .go").onclick = close;
        } catch (e) { err.textContent = e.status ? why(e) : e.message; go.disabled = false; }
      };
    });

  /* ───────── reading list: tick a book when it's finished ─────────
     The tick moves it into "read" (newest first). Finishing the current book
     makes the first "next" book the current one. Saves straight to learn.js. */
  // (J = JSON.stringify, defined above)
  const bookLine = b => `{ ${Object.entries(b).filter(([, v]) => v != null && v !== "").map(([k, v]) => `${k}: ${J(v)}`).join(", ")} }`;
  const booksSource = B => `window.BOOKS = {
  reading: ${B.reading ? bookLine(B.reading) : "null"},
  next: [
${(B.next || []).map(b => "    " + bookLine(b)).join(",\n")}
  ],
  // books you've finished (newest first)
  read: [
${(B.read || []).map(b => "    " + bookLine(b)).join(",\n")}
  ],
  // the backlog: its own tab in the sidebar
  later: [
${(B.later || []).map(b => "    " + bookLine(b)).join(",\n")}
  ]
};
`;
  const readBooks = text => {               // run just the BOOKS part of learn.js to get the lists as the file has them now
    const at = text.indexOf("window.BOOKS = {"); if (at < 0) throw new Error("couldn't find the reading list in learn.js");
    const w = {}; new Function("window", text.slice(at))(w); return { at, B: w.BOOKS };
  };
  const addChecks = () => {
    if (!window.drawShelf) return;
    document.querySelectorAll(".shelf [data-book]").forEach(el => {
      const [list] = el.dataset.book.split(":"); if (list === "read" || el.querySelector(".ed-check")) return;
      const title = el.querySelector(".t, .bt")?.textContent.trim() || "";
      const b = document.createElement("button"); b.type = "button"; b.className = "ed-check";
      b.title = "Finished it? Move to read"; b.setAttribute("aria-label", `Mark ${title} as read`);
      b.onclick = e => { e.preventDefault(); e.stopPropagation(); finish(list, title); };
      el.appendChild(b);
    });
  };
  const finish = (list, title) => {
    const B0 = window.BOOKS || {}, promote = list === "reading" && (B0.next || [])[0];
    if ([...edits.keys()].some(el => el.closest(".shelf"))) { msg("Save your text changes in the reading list first."); return; }
    dialog(`<h2>Finished <em>${esc(title)}</em>?</h2>
      <p>It moves to <b>read</b>.${promote ? ` <em>${esc(promote.title)}</em> becomes your current book.` : ""}</p>
      <p class="err" role="alert"></p>
      <div class="row"><button type="button" class="no">Not yet</button><button type="button" class="go">Mark as read</button></div>`,
    (box, close) => {
      $(".no", box).onclick = close;
      const go = $(".go", box), err = $(".err", box);
      go.onclick = async () => {
        go.disabled = true; err.textContent = "Saving…";
        try {
          for (let attempt = 0; ; attempt++) {
            const f = await getFile("learn.js"), { at, B } = readBooks(f.text);
            let book;
            if (list === "reading") { if (!B.reading || B.reading.title !== title) throw new Error("the current book changed in learn.js. Refresh and try again.");
              book = B.reading; B.reading = (B.next || []).shift() || null; }
            else { const arr = B[list] || [], i = arr.findIndex(b => b.title === title);
              if (i < 0) throw new Error(`couldn't find ${title} in learn.js. Refresh and try again.`); book = arr.splice(i, 1)[0]; }
            (B.read ||= []).unshift(book);
            const text = f.text.slice(0, at) + booksSource(B);
            try { const r = await putFile("learn.js", text, f.sha, `Finished reading: ${title}`); files["learn.js"] = { sha: r.content.sha, text }; }
            catch (e) { if (e.status === 409 && attempt === 0) continue; throw e; }
            window.BOOKS = B; window.drawShelf("read"); addChecks();
            close(); msg(`Moved ${title} to read ✓ Live in about a minute.`);
            break;
          }
        } catch (e) { err.textContent = e.status ? why(e) : `Didn't save: ${e.message}`; go.disabled = false; }
      };
    });
  };

  /* ───────── on / off ───────── */
  const start = async () => {
    if (!token()) { askForToken(start); return; }
    pen?.remove(); pen = null;
    showBar(); msg("Loading…");
    try {
      const names = [PAGE, ...DATA_FILES];
      const got = await Promise.allSettled(names.map(getFile));
      got.forEach((r, i) => { if (r.status === "fulfilled") files[names[i]] = r.value; });
      if (got[0].status === "rejected") throw got[0].reason;
    } catch (e) { msg(why(e)); return; }
    document.querySelectorAll(".big-stats b[data-n]").forEach(b => { b.textContent = b.dataset.n; });   // undo the count-up so the numbers match
    scanStatic(); scanData();
    editing = true; document.body.classList.add("ed-on"); setEditable(true); ss.set(ON_KEY, "1");
    document.addEventListener("focusin", onFocus); document.addEventListener("focusout", onBlur);
    document.addEventListener("keydown", onKey); document.addEventListener("paste", onPaste);
    document.addEventListener("click", onClick, true);
    addChecks();
    archiveUI();
    wholeUI(); dateUI(); photoTargets();
    document.addEventListener("keydown", e => { if (e.target.closest?.(".ed-new-f") && e.key === "Enter") { e.preventDefault(); e.target.blur(); } });
    paintBar();
    checkStale();
  };
  const stop = reload => { ss.set(ON_KEY, null); edits.clear(); if (reload) location.replace(location.pathname + location.search.replace(/[?&]edit\b[^&]*/, "").replace(/^&/, "?")); };
  addEventListener("beforeunload", e => { if (edits.size) { e.preventDefault(); e.returnValue = ""; } });

  const showPen = () => {
    pen = document.createElement("button"); pen.type = "button"; pen.className = "ed-pen";
    pen.title = "Edit this page"; pen.setAttribute("aria-label", "Edit this page"); pen.textContent = "✎";
    pen.onclick = start; document.body.appendChild(pen);
  };
  const boot = () => (asked || ss.get(ON_KEY)) ? start() : showPen();
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : setTimeout(boot, 0);
})();
