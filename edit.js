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
      track(el, now !== el._ed.before, () => ({ file: PAGE, find: el._ed.find, replace: `>${now}<` }));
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
  fmtBar.innerHTML = `<button type="button" data-f="b" title="Bold (Cmd/Ctrl+B)" aria-label="Bold"><b>B</b></button><button type="button" data-f="i" title="Italic (Cmd/Ctrl+I)" aria-label="Italic"><i>I</i></button><button type="button" data-f="a" title="Link (Cmd/Ctrl+K)" aria-label="Link">🔗</button><button type="button" data-f="del" class="del" hidden>🗑</button>`;
  let fmtFor = null;
  const placeFmt = el => {
    fmtFor = el; if (!el) { fmtBar.hidden = true; return; }
    if (!fmtBar.isConnected) document.body.appendChild(fmtBar);
    const w = delWhat(el), gone = w && edits.get(w.nodes[0])?.del, del = $(".del", fmtBar);
    del.hidden = !w; if (w) { del.textContent = gone ? "↩ Keep" : "🗑 " + w.label; del.setAttribute("aria-label", gone ? "Keep it" : w.label); }
    fmtBar.querySelectorAll("[data-f=b],[data-f=i],[data-f=a]").forEach(b => b.hidden = el._ed?.pre === "![");
    if (el._ed?.pre === "![" && !w) { fmtBar.hidden = true; return; }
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
  fmtBar.addEventListener("click", e => { const b = e.target.closest("button[data-f]"); if (!b) return; if (b.dataset.f === "del") toggleDelete(fmtFor); else doFmt(fmtFor, b.dataset.f); });
  document.addEventListener("focusin", e => { if (editing) placeFmt(e.target.closest?.(".ed-able") || null); });
  document.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement?.closest?.(".ed-able")) placeFmt(null); }, 0));
  addEventListener("scroll", () => fmtFor && placeFmt(fmtFor), { passive: true });
  addEventListener("resize", () => fmtFor && placeFmt(fmtFor));

  const onPaste = e => {                    // paste as plain text so no stray formatting sneaks in
    const el = e.target.closest?.(".ed-able"); if (!el || !editing) return;
    e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain"));
  };
  const onClick = e => {                    // clicking a link you're editing shouldn't leave the page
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
    if (!el || el.dataset.edKind !== "data" || !files[el._ed.file]) return null;
    const text = files[el._ed.file].text, h = el.closest("main h2");
    if (h && span(text, el._ed, "section")) {
      const nodes = [h]; for (let n = h.nextElementSibling; n && n.tagName !== "H2" && !n.matches(".pager, nav"); n = n.nextElementSibling) nodes.push(n);
      return { want: "section", label: "Delete section", nodes };
    }
    if (!span(text, el._ed, "line")) return null;
    const row = el.closest("li, .facts > div, .gist > div, .big-stats > div");
    if (row) return { want: "line", label: row.tagName === "LI" ? "Delete bullet" : "Delete this", nodes: [row] };
    if (/^(P|BLOCKQUOTE|H3|FIGCAPTION)$/.test(el.tagName)) return { want: "line", label: "Delete paragraph", nodes: [el] };
    return null;
  };
  const toggleDelete = el => {
    const w = delWhat(el); if (!w) return;
    const key = w.nodes[0];
    if (edits.get(key)?.del) { edits.delete(key); w.nodes.forEach(n => n.classList.remove("ed-gone")); paintBar(); placeFmt(el); return; }
    for (const [k] of [...edits]) if (w.nodes.some(n => n !== k && n.contains(k))) { edits.delete(k); k.classList?.remove("ed-dirty"); }   // typing inside it no longer matters
    w.nodes.forEach(n => n.classList.add("ed-gone"));
    edits.set(key, { file: el._ed.file, del: w.want, d: { ...el._ed }, nodes: w.nodes });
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
    <p class="hint">To remove a bullet, paragraph, fact or whole section, click into it and press 🗑 in the little bar above it, then Save. On a project page, <b>Archive project</b> hides the whole project (nothing is deleted); archived ones are listed at the bottom of the projects page in edit mode, where you can bring them back.</p>
    <p class="hint">Anything without an outline (dates, photos, the animated name) still has to be changed on GitHub: <a href="https://github.com/${REPO}" target="_blank" rel="noopener">open the repo</a>.</p>
    <div class="row"><button type="button" class="forget">Remove my key from this browser</button><button type="button" class="go">Close</button></div>`,
    (box, close) => {
      $(".go", box).onclick = close;
      $(".forget", box).onclick = () => { if (window.confirm("Remove your GitHub key from this browser? You can set it up again later with your secret ?edit= link.")) { ls.set(TOKEN_KEY, null); close(); stop(true); pen?.remove(); } };
    });

  /* ───────── save ───────── */
  const save = async () => {
    if (!edits.size) return;
    document.activeElement?.closest?.(".ed-able")?.blur();
    const btn = $(".save", bar); btn.disabled = true; msg("Saving…");
    const byFile = {};
    for (const [el, ed] of edits) (byFile[ed.file] ||= []).push([el, ed]);
    for (const list of Object.values(byFile)) list.sort((a, b) => !!a[1].del - !!b[1].del);   // word changes first, deletions last
    const failed = [];
    try {
      for (const [name, list] of Object.entries(byFile)) {
        for (let attempt = 0; ; attempt++) {
          const f = await getFile(name);
          let text = f.text; const done = [];
          for (const [el, ed] of list) {
            let next = null;
            if (ed.del) { const sp = span(text, ed.d, ed.del); if (sp) { const t2 = cut(text, sp[0], sp[1]); if (valid(t2)) next = t2; } }
            else if (ed.d) { const at = locate(text, ed.d, ed.find); if (at != null) { ed.at = at; next = text.slice(0, at) + ed.replace + text.slice(at + ed.find.length); } }
            else next = replaceOnce(text, ed.find, ed.replace);
            if (next === null) { failed.push(el); continue; }
            text = next; done.push([el, ed]);
          }
          if (!done.length) break;
          const what = PAGE === name ? `${PAGE}` : `${name} (from ${PAGE})`;
          try { const r = await putFile(name, text, f.sha, `Edit ${what} from the site`); files[name] = { sha: r.content.sha, text }; }
          catch (e) { if (e.status === 409 && attempt === 0) { failed.length = 0; continue; } throw e; }
          for (const [el, ed] of done) {       // what's saved becomes the new starting point
            edits.delete(el); el.classList.remove("ed-dirty");
            if (ed.del) { ed.nodes.forEach(n => n.remove()); continue; }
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
      paintBar();
      if (failed.length) { failed.forEach(el => el.style.outlineColor = "#ff9b9b"); msg(`Saved the rest, but ${failed.length} change${failed.length > 1 ? "s" : ""} (red) couldn't be matched in the file. Edit ${failed.length > 1 ? "those" : "that one"} on GitHub.`); }
      else msg("Saved ✓ Live in about a minute. If you still see the old version then, press Ctrl+Shift+R.");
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
  const J = JSON.stringify;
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
