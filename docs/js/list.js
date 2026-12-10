/* The List: the ABCD index of every work. Two orders, picked with the "List: Order / Random" switch (kept in this
   browser): Order lists everything once (live sites, concepts, experiments; clients and industries); Random is the
   poster: works, clients and poster lines shuffled and repeated. Words sit on column stops and shift in from stop A. */
(function () {
  "use strict";
  var App = window.App, SITE = App.data, B = SITE.base, reduce = App.reduce;
  var matrix = App.$("#matrix"), halves = App.$("#halves");
  var STOPS = { A: 0, B: 7.56, C: 27.62, D: 57.12, S: 72.82, TYPE: 7.56, CLIENT: 45, YEAR: 88 };
  var WORDS = SITE.short, NAME = SITE.site.first;
  var LIST2 = true;
  (function () {
    var q = (location.search.match(/[?&]list=(\w+)/) || [])[1];
    try { if (q === "order" || q === "random") localStorage.setItem("sp-list", q); LIST2 = localStorage.getItem("sp-list") !== "random"; }
    catch (e) { LIST2 = q !== "random"; }
  })();
  // poster lines for the Random list: A + a word on its letter's column + Website, or a phrase + the name
  var FILL = [
    [["A", "A"], ["B", "Bold"], ["S", "Website"]], [["A", "Always Shipping"], ["S", NAME]], [["A", "A"], ["C", "Clean"], ["S", "Website"]],
    [["A", "A"], ["D", "Decent"], ["S", "Website"]], [["A", "Actually Responsive"], ["S", NAME]], [["A", "A"], ["B", "Brisk"], ["S", "Website"]],
    [["A", "A"], ["C", "Calm"], ["S", "Website"]], [["A", "Anti Template"], ["S", NAME]], [["A", "A"], ["D", "Direct"], ["S", "Website"]],
    [["A", "A"], ["B", "Bright"], ["S", "Website"]], [["A", "Above The Fold"], ["S", NAME]], [["A", "A"], ["C", "Crisp"], ["S", "Website"]],
    [["A", "A"], ["D", "Dependable"], ["S", "Website"]], [["A", "Alt Text Included"], ["S", NAME]], [["A", "A"], ["B", "Breezy"], ["S", "Website"]],
    [["A", "A"], ["C", "Considered"], ["S", "Website"]], [["A", "A"], ["D", "Deliberate"], ["S", "Website"]], [["A", "Accessible By Default"], ["S", NAME]],
    [["A", "A"], ["C", "Custom"], ["S", "Website"]], [["A", "A"], ["B", "Blazing"], ["S", "Website"]], [["A", "Agentic"], ["C", "Coding"], ["S", "Website"]]
  ];
  var KINDS = [["live", "Live websites"], ["concept", "Concepts"], ["experiment", "Experiments"]];
  var CLIENTS = SITE.clients.map(function (c) { return c.name; }).sort(function (a, b) { return a.localeCompare(b); });
  var INDUSTRIES = SITE.industries.slice();
  // a "partner" is a client or an industry: hovering it lights its works
  function partnerOf(name) { return CLIENTS.indexOf(name) >= 0 ? "Client" : "Industry"; }
  function partnerHas(P, name) { return P.client === name || P.ind === name; }
  function partnerTags(name) { var t = ""; App.stories.forEach(function (P) { if (partnerHas(P, name) && t.indexOf(P.l) < 0) t += P.l; }); return t; }
  function caseHref(P) { return P.case ? B + "case/" + P.slug + "/" : P.url; }

  var lines = [], cols = [], built = 0, instant = false, shifted = false, nBatches = 1;
  var hoverL = "", pinned = "", hoverPartner = "", pinnedPartner = "";
  function word(line, col, text, cls) {
    var w = document.createElement("span"); w.className = "w" + (cls ? " " + cls : ""); w.textContent = text;
    w.dataset.col = col; w.style.setProperty("--x", (reduce || instant ? STOPS[col] : 0) + "%"); if (!reduce && !instant) w.style.opacity = "0";
    line.appendChild(w); return w;
  }
  function nameLine(P) { return P.t.toLowerCase() === P.client.toLowerCase() || P.group === "experiment" ? P.t : P.t + " – " + P.client; }
  function peekOf(P) { var s = App.smalls(P); return s.length ? s.map(function (x) { return { src: x }; }) : P.exp ? [{ exp: P.exp }] : []; }
  function goLink(line, href, label) {
    var a = document.createElement("a"); a.className = "go"; a.textContent = "↗"; a.href = href;
    if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    a.setAttribute("aria-label", label);
    a.addEventListener("click", function (e) { e.stopPropagation(); if (href.indexOf(B + "case/") === 0 && !(e.metaKey || e.ctrlKey)) { e.preventDefault(); App.mods["case"].open(href.slice((B + "case/").length).replace(/\/$/, "")); } });
    a.addEventListener("keydown", function (e) { e.stopPropagation(); });
    line.appendChild(a); return a;
  }
  function makeRow(R) {
    var line = document.createElement("div"); line.className = "line";
    if (R.P) {
      var P = R.P; line.classList.add("proj"); line.tabIndex = 0; line.setAttribute("role", "link");
      line.setAttribute("aria-label", nameLine(P) + ", " + P.type + ", " + P.year);
      word(line, "A", /^[AEIOU]/i.test(P.type) ? "An" : "A");
      word(line, "TYPE", P.type);
      word(line, "CLIENT", nameLine(P), "t");
      word(line, "YEAR", P.year || "—");
      goLink(line, caseHref(P), P.t + ": " + App.linkWord(caseHref(P)).toLowerCase());
      line.addEventListener("click", function () { App.openStory(P.slug, line.getBoundingClientRect()); });
      line.addEventListener("keydown", function (e) { if (e.key === "Enter") App.openStory(P.slug, line.getBoundingClientRect()); });
      line.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover(P, line, true); });
      line.addEventListener("pointerleave", function () { hover(P, line, false); });
      line.addEventListener("focus", function () { hover(P, line, true, line); });
      line.addEventListener("blur", function () { hover(P, line, false); });
      lines.push({ el: line, P: P, tags: P.l });
    } else if (R.partner) {
      var name = R.partner, kind = partnerOf(name);
      word(line, "A", kind === "Industry" ? "An" : "A"); word(line, "C", kind); line._name = word(line, "S", name, "nm");
      line.classList.add("collab"); line.tabIndex = 0; line.setAttribute("role", "button");
      line.setAttribute("aria-label", "Show work for " + name);
      var on = function () { if (line.classList.contains("off")) return; hoverPartner = name; applyFilter(); App.peek.show([{ name: name, kind: kind }], line); App.peek.el.classList.add("square"); holdSweeps(true); if (!pinned && !pinnedPartner) markLetters(partnerTags(name)); };
      var off = function () { hoverPartner = ""; applyFilter(); App.peek.hide(); markLetters(null); holdSweeps(false); };
      var pin = function () { pinnedPartner = pinnedPartner === name ? "" : name; pinned = ""; applyFilter(); };
      var px = document.createElement("button"); px.type = "button"; px.className = "clear"; px.hidden = true; px.textContent = "×";
      px.setAttribute("aria-label", "Back to everything");
      px.addEventListener("click", function (e) { e.stopPropagation(); pinnedPartner = ""; hoverPartner = ""; applyFilter(); });
      line.appendChild(px); line._x = px;
      var cl = SITE.clients.filter(function (c) { return c.name === name; })[0];
      if (cl) { var st = App.bySlug[cl.slug]; line._go = goLink(line, st.url, name + " website (opens in a new tab)"); }
      line.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") on(); });
      line.addEventListener("pointerleave", off);
      line.addEventListener("focus", on); line.addEventListener("blur", off);
      line.addEventListener("click", pin);
      line.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pin(); } });
      lines.push({ el: line, tags: partnerTags(name), partner: name });
    } else {
      R.fill.forEach(function (cell) { word(line, cell[0], cell[1]); });
      lines.push({ el: line, tags: "" });
    }
    return line;
  }
  var pool = FILL.slice(), poolAt = 0;
  function batch() {
    var out = [];
    App.stories.forEach(function (P) { out.push({ P: P }); });
    CLIENTS.concat(INDUSTRIES).forEach(function (n) { out.push({ partner: n }); });
    for (var i = 0; i < Math.round(App.stories.length * .9); i++) out.push({ fill: pool[poolAt++ % pool.length] });
    for (var j = out.length - 1; j > 0; j--) { var r = Math.random() * (j + 1) | 0, t = out[j]; out[j] = out[r]; out[r] = t; }
    return out;
  }
  var FIRST = batch();
  function addRows(list) { var n = cols.length, per = Math.ceil(list.length / n); list.forEach(function (R, k) { cols[Math.min(n - 1, Math.floor(k / per))].appendChild(makeRow(R)); }); }
  function colCount() { return innerWidth <= 760 ? 1 : innerWidth <= 1100 ? 2 : 3; }
  function gapLine(col) { var g = document.createElement("div"); g.className = "line"; g.setAttribute("aria-hidden", "true"); col.appendChild(g); lines.push({ el: g, tags: "" }); }
  function subLine(col, text, tags) { var h = document.createElement("div"); h.className = "line ol-sub"; word(h, "A", text); col.appendChild(h); lines.push({ el: h, tags: tags }); }

  function buildMatrix() {
    var n = colCount(); if (n === built) return false; built = n;
    STOPS.CLIENT = n === 1 ? 47 : 44; STOPS.YEAR = n === 1 ? 84 : 86;
    halves.innerHTML = ""; lines = []; cols = []; touched.clear();
    for (var c = 0; c < n; c++) { var col = document.createElement("div"); col.className = "half"; halves.appendChild(col); cols.push(col); }
    var hd = document.createElement("div"); hd.className = "line hd stick";
    "ABCD".split("").forEach(function (L) {
      var b = word(hd, L, L); b.dataset.l = L; b.setAttribute("role", "button"); b.tabIndex = 0; b.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-label", "Show " + SITE.letters[L]);
      b.addEventListener("pointerenter", function () { hoverL = L; applyFilter(); if (!pinned && !pinnedPartner) sweepLit(); });
      b.addEventListener("pointerleave", function () { hoverL = ""; applyFilter(); });
      b.addEventListener("focus", function () { hoverL = L; applyFilter(); });
      b.addEventListener("blur", function () { hoverL = ""; applyFilter(); });
      b.addEventListener("click", function () { pinned = pinned === L ? "" : L; pinnedPartner = ""; applyFilter(); });
      b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pinned = pinned === L ? "" : L; applyFilter(); } });
    });
    word(hd, "S", NAME, "sb");
    var sx = document.createElement("button"); sx.type = "button"; sx.className = "clear"; sx.hidden = true; sx.textContent = "×"; sx.setAttribute("aria-label", "Clear filter");
    sx.addEventListener("click", clearFilter); hd.appendChild(sx);
    var x = document.createElement("button"); x.type = "button"; x.className = "clear-all"; x.hidden = true; x.textContent = "Clear filter ×";
    x.addEventListener("click", clearFilter); hd.appendChild(x);
    cols[0].appendChild(hd); lines.push({ el: hd, hd: true });
    if (LIST2) buildOrdered(n);
    else {
      [[["A", "A"], ["B", "Web"], ["S", "Designer"]], [["A", "Established"], ["S", SITE.site.est]]].slice(0, n - 1).forEach(function (cells, i) {
        var ln = document.createElement("div"); ln.className = "line"; cells.forEach(function (cell) { word(ln, cell[0], cell[1]); });
        cols[i + 1].appendChild(ln); lines.push({ el: ln, tags: "" });
      });
      addRows(FIRST); nBatches = 1;
    }
    introW = 0; placeIntro();
    return true;
  }
  // three columns: filter, text | works | clients;  two: filter, text, clients | works;  one: everything in turn
  function buildOrdered(n) {
    var pc = cols[n === 1 ? 0 : 1], cc = cols[n === 3 ? 2 : 0];
    KINDS.forEach(function (K, i) {
      var ps = App.stories.filter(function (P) { return P.group === K[0]; });
      if (!ps.length) return;
      if (i) gapLine(pc);
      subLine(pc, K[1], ps.map(function (P) { return P.l; }).join(""));
      ps.forEach(function (P) { pc.appendChild(makeRow({ P: P })); });
    });
    if (n === 1) gapLine(cc);
    subLine(cc, "Clients", CLIENTS.map(partnerTags).join(""));
    CLIENTS.forEach(function (name) { cc.appendChild(makeRow({ partner: name })); });
    gapLine(cc);
    subLine(cc, "Industries", INDUSTRIES.map(partnerTags).join(""));
    INDUSTRIES.forEach(function (name) { cc.appendChild(makeRow({ partner: name })); });
    nBatches = Infinity;
  }
  // the intro text: part of the list, under the filter line; each paragraph's first line sits on a row
  var INTRO_TX = SITE.listIntro.concat(["", "A list of what I do: " + SITE.services.join(" – "), ""]);
  var introW = 0;
  function placeIntro() {
    var col = cols[0], first = col && col.firstChild, W = col ? col.clientWidth : 0;
    if (!first || W <= 0 || W === introW) return;
    introW = W;
    lines = lines.filter(function (L) { if (L.intro) { L.el.remove(); return false; } return true; });
    var row = first.offsetHeight, after = first, at = 1;
    INTRO_TX.forEach(function (t, i) {
      var ln = document.createElement("div"); ln.className = "line studio-tx";
      var was = instant; instant = instant || shifted;
      if (t) word(ln, "A", t); else ln.setAttribute("aria-hidden", "true");
      instant = was;
      after.after(ln); after = ln;
      if (t) ln.style.height = Math.max(1, Math.ceil((ln.firstChild.offsetHeight - 2) / row)) * row + "px";
      lines.splice(at + i, 0, { el: ln, tags: "", intro: true });
    });
  }
  function fill() { var per = Math.ceil(FIRST.length / Math.max(1, cols.length)), REPEAT = per < 25 ? 4 : 3; while (nBatches < REPEAT) { addRows(batch()); nBatches++; } }

  // lines delete themselves as they scroll up into the pinned line, and type back in on the way down
  var ZONE = 56, touched = new Set(), edgeCache = 0;
  function edgeY() {
    if (!edgeCache) { var stick = parseFloat(getComputedStyle(matrix).getPropertyValue("--stick")) || 60; edgeCache = matrix.getBoundingClientRect().top + stick + lines[0].el.offsetHeight + 2; }
    return edgeCache;
  }
  function measure() { lines.forEach(function (L) { L.top = L.el.offsetTop; }); }
  function deleteTo(L, p) {
    if (L.p === p) return; L.p = p;
    if (!L.ws) { L.ws = Array.prototype.filter.call(L.el.children, function (w) { return w.classList.contains("w"); }); L.ws.forEach(function (w) { w._full = (w._in || w).textContent; }); }
    var total = 0; L.ws.forEach(function (w) { total += w._full.length; });
    var keep = Math.round(total * (1 - p)), last = null;
    L.ws.forEach(function (w) {
      var n = Math.min(w._full.length, keep); keep -= n;
      (w._in || w).textContent = w._full.slice(0, n); w.classList.toggle("gone", n === 0); w.classList.remove("caret");
      if (n > 0) last = w;
    });
    if (last && p > 0 && p < 1) last.classList.add("caret");
    L.el.classList.toggle("deleted", p === 1); L.el.classList.toggle("del", p > 0);
  }
  function updateDelete() {
    if (!lines.length || reduce) return;
    var edge = edgeY(), st = matrix.scrollTop, mt = matrix.getBoundingClientRect().top;
    lines.forEach(function (L) {
      if (L.hd || L.top == null || L.exitDel) return;
      var top = mt + L.top - st;
      if (top > edge + ZONE + 4 && !touched.has(L)) return;
      var p = Math.min(1, Math.max(0, (edge + ZONE - top) / ZONE));
      deleteTo(L, p);
      if (p === 0) touched.delete(L); else touched.add(L);
    });
  }
  function inView(L) { var top = (L.top || 0) - matrix.scrollTop; return top > edgeY() + ZONE && top < innerHeight - 20; }
  var ticking = false, scrollIdle = 0;
  matrix.addEventListener("scroll", function () {
    matrix.classList.add("scrolling"); clearTimeout(scrollIdle);
    scrollIdle = setTimeout(function () { matrix.classList.remove("scrolling"); }, 150);
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; updateDelete(); mxScroll(); checkStuck(); });
  }, { passive: true });

  // every word keeps to its column; too long, it is cut and runs as a ticker on hover
  function fitNames(list) {
    (list || lines).forEach(function (L) {
      if (L.hd || L.intro) return;
      var W = L.el.clientWidth, ws = Array.prototype.filter.call(L.el.children, function (w) { return w.classList.contains("w"); });
      ws.forEach(function (w, i) {
        var next = ws[i + 1], end = next ? STOPS[next.dataset.col] : 100, room = (end - STOPS[w.dataset.col]) / 100 * W - (next ? 8 : 0);
        if (!next && (L.P || L.partner)) room -= ((L.el._go || L.el.querySelector(".go")) ? 22 : 0) + (L.partner ? 16 : 0);
        unwrap(w);
        if (w.scrollWidth <= room || room < 20) return;
        var text = w.textContent, clip = document.createElement("span"), tk = document.createElement("span");
        clip.className = "clip"; tk.className = "tk"; tk.textContent = text; tk.dataset.t = text;
        w.textContent = ""; clip.appendChild(tk); w.appendChild(clip); w._in = tk;
        w.classList.add("long"); w.style.setProperty("--max", room + "px");
        var gap = parseFloat(getComputedStyle(w).fontSize) * 2.5, d = tk.offsetWidth + gap;
        w.style.setProperty("--d", d + "px"); w.style.setProperty("--gap", gap + "px"); w.style.setProperty("--t", Math.max(3, d / 32) + "s");
      });
      L.ws = null;
    });
  }
  function unwrap(w) { if (!w._in) return; var text = w._in.textContent; w._in = null; w.textContent = text; w.classList.remove("long"); ["--max", "--d", "--t", "--gap"].forEach(function (k) { w.style.removeProperty(k); }); }

  // column shift: every word travels from stop A to its own stop, row after row, behind a sweep bar
  function shiftIn() {
    fitNames();
    var lead = .16;
    lines.forEach(function (L) {
      var first = L.el.parentNode.firstChild, rowH = first.offsetHeight || 26;
      var row = Math.max(0, Math.round((L.el.offsetTop - Math.max(matrix.scrollTop + edgeY() - matrix.getBoundingClientRect().top, first.offsetTop)) / rowH)), d = Math.min(row, 30) * .035;
      if (!reduce && L.el.offsetTop - matrix.scrollTop < innerHeight + 40) {
        var bar = document.createElement("span"); bar.className = "sweep solid"; L.el.appendChild(bar);
        bar.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", offset: .45 }, { clipPath: "inset(0 0 0 100%)" }],
          { duration: 900, delay: d * 1000, easing: "cubic-bezier(.77, 0, .18, 1)", fill: "both" }).onfinish = function () { bar.remove(); };
      }
      Array.prototype.forEach.call(L.el.children, function (w) {
        if (!w.classList.contains("w")) return;
        w.style.transitionDelay = reduce ? "0s" : (d + lead) + "s";
        w.style.setProperty("--x", STOPS[w.dataset.col] + "%"); w.style.opacity = "";
      });
    });
    shifted = true; stuck = false; lines[0].el.classList.remove("stuck"); applyFilter(); measure(); updateDelete();
  }
  function shiftOut() {
    shifted = false; if (reduce) return;
    lines.forEach(function (L) { Array.prototype.forEach.call(L.el.children, function (w) { if (!w.classList.contains("w")) return; w.style.transitionDelay = "0s"; w.style.setProperty("--x", "0%"); w.style.opacity = "0"; }); });
  }
  // exit: every line on screen deletes right to left, top to bottom
  var AX = { line: 140, stagger: 10, max: 900 };
  function deleteOut() {
    var list = lines.filter(function (L) { var r = L.el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; })
      .map(function (L) { var r = L.el.getBoundingClientRect(); return { L: L, y: Math.round(r.top), x: r.left, p0: L.p || 0 }; })
      .sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    var n = list.length, stag = n > 1 ? Math.min(AX.stagger, Math.max(0, (AX.max - AX.line) / (n - 1))) : 0, t0 = performance.now();
    list.forEach(function (o) { o.L.exitDel = true; });
    var tl = mxLeave();
    matrix.classList.add("leaving");
    App.$$(".sweep", matrix).forEach(function (b) { b.remove(); });
    (function step() {
      var t = performance.now() - t0, done = true;
      list.forEach(function (o, i) {
        var p = Math.max(0, Math.min(1, (t - i * stag) / AX.line)); if (p < 1) done = false;
        deleteTo(o.L, Math.max(o.p0, p)); if (p >= 1) o.L.el.classList.add("out");
      });
      if (!done) requestAnimationFrame(step);
    })();
    return Math.max(tl, AX.line + stag * Math.max(0, n - 1));
  }
  function restoreLines() { matrix.classList.remove("leaving"); lines.forEach(function (L) { L.exitDel = false; L.el.classList.remove("out"); if (L.p) deleteTo(L, 0); }); touched.clear(); }

  // the title: cut into lines; types in on arrival, deletes into the pinned line on the way up
  var mxPieces = App.$$(".mx-tx", matrix), mxTok = 0;
  function mxUnits() { var a = []; mxPieces.forEach(function (e) { if (e._units) a = a.concat(e._units); }); return a; }
  function mxEnter(keepA) {
    var tok = ++mxTok; mxPieces.forEach(function (e) { e._splitW = null; App.split(e); });
    var keep = keepA ? App.$(".mx-a", matrix) : null;
    var us = mxUnits().filter(function (u) { if (keep && keep.contains(u)) { u._del = false; u._typing = false; App.show(u, 1, false); return false; } return true; });
    us.forEach(function (u) { u._del = false; u._typing = !reduce; App.show(u, reduce ? 1 : 0, false); });
    if (reduce) return;
    us.forEach(function (u, i) {
      var dur = Math.max(AX.line, Math.min(380, u._total * 3)), t0 = 0;
      setTimeout(function () {
        (function step(now) {
          if (tok !== mxTok) return;
          if (!t0) t0 = now;
          var p = Math.min(1, (now - t0) / dur);
          App.show(u, p, p < 1);
          if (p < 1) requestAnimationFrame(step); else { u._typing = false; mxScroll(); }
        })(performance.now());
      }, 100 + i * 80);
    });
  }
  function mxScroll() {
    if (reduce || App.view() !== "abcd" || matrix.classList.contains("leaving")) return;
    var edge = edgeY();
    mxUnits().forEach(function (u) {
      if (u._typing) return;
      var r = u.getBoundingClientRect(), from = edge + 20, to = edge - r.height * .6;
      if (r.top > from + 4 && !u._del) return;
      var p = Math.max(0, Math.min(1, (from - r.top) / (from - to)));
      App.show(u, 1 - p, p > 0 && p < 1); u._del = p > 0;
    });
  }
  function mxLeave() {
    mxTok++;
    var list = mxUnits().filter(function (u) { var r = u.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && (u._frac == null || u._frac > 0); });
    var t0 = performance.now();
    list.forEach(function (u) { u._typing = false; u._from = u._frac == null ? 1 : u._frac; });
    (function step() {
      var t = performance.now() - t0, done = true;
      list.forEach(function (u, i) { var p = Math.max(0, Math.min(1, (t - i * 60) / (AX.line * 1.6))); if (p < 1) done = false; if (p > 0) App.show(u, Math.min(u._from, 1 - p), p < 1); });
      if (!done) requestAnimationFrame(step);
    })();
    return list.length ? AX.line * 1.6 + 60 * (list.length - 1) : 0;
  }

  // the sweep: a bar wipes across a random work line with one of its pictures
  var sweepTimer = 0, running = new Set(), rowHover = false, T = { every: .8, dur: 1.8, hold: 60 };
  function sweepLine(L) {
    var bar = document.createElement("span"), pics = L.P ? App.smalls(L.P) : partnerPics(L.partner);
    bar.className = "sweep";
    if (pics.length) { bar.style.backgroundImage = "url('" + pics[Math.random() * pics.length | 0] + "')"; bar.style.backgroundPosition = "center " + (15 + Math.random() * 70).toFixed(0) + "%"; }
    L.el.appendChild(bar);
    var h = T.hold / 100, inn = (1 - h) / 2;
    var anim = bar.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", offset: inn }, { clipPath: "inset(0 0 0 0%)", offset: inn + h }, { clipPath: "inset(0 0 0 100%)" }],
      { duration: T.dur * 1000, easing: "cubic-bezier(.77, 0, .18, 1)" });
    running.add(anim); anim.onfinish = function () { running.delete(anim); bar.remove(); };
  }
  function partnerPics(name) { var out = []; App.stories.forEach(function (P) { if (partnerHas(P, name)) out = out.concat(App.smalls(P)); }); return out; }
  function holdSweeps(on) { rowHover = on; if (on) running.forEach(function (a) { a.finish(); }); }
  function filterOn() { return !!(hoverL || pinned || hoverPartner || pinnedPartner); }
  function sweepLoop() {
    clearTimeout(sweepTimer);
    if (App.view() !== "abcd" || reduce || document.hidden || App.storyOpen()) return;
    if (!filterOn() && !rowHover) {
      var cand = lines.filter(function (L) { return L.P && App.smalls(L.P).length && inView(L) && !L.el.classList.contains("hot"); });
      if (cand.length) sweepLine(cand[Math.random() * cand.length | 0]);
    }
    sweepTimer = setTimeout(sweepLoop, T.every * 1000 * (.7 + Math.random() * .6));
  }
  function sweepLit() { if (reduce) return; lines.forEach(function (L) { if (!L.hd && (L.P || L.partner) && isLit(L) && inView(L)) sweepLine(L); }); }
  document.addEventListener("visibilitychange", sweepLoop);

  // hover: everything else fades, the peek shows the work, the filter line spells out its letter
  function hover(P, line, on, focusEl) {
    var kept = !!(pinned || pinnedPartner);
    matrix.classList.toggle("dim", on && !kept);
    lines.forEach(function (L) { L.el.classList.toggle("hot", on && L.el === line); L.el.classList.toggle("hl", on && kept && L.el === line); });
    App.peek.el.classList.remove("square");
    if (on) App.peek.show(peekOf(P), focusEl); else App.peek.hide();
    markLetters(on && !kept ? P.l : null);
    holdSweeps(on);
  }
  function markLetters(tags) {
    if (!lines.length) return;
    var hd = lines[0].el;
    hd.classList.toggle("focus", !!tags);
    App.$$("[data-l]", hd).forEach(function (b) { var on = !!tags && tags.indexOf(b.dataset.l) >= 0; b.classList.toggle("lit", on); if (tags) b.textContent = on ? WORDS[b.dataset.l] : b.dataset.l; });
    if (!tags) applyFilter();
  }
  function clearFilter() { pinned = ""; pinnedPartner = ""; hoverL = ""; hoverPartner = ""; applyFilter(); }
  addEventListener("keydown", function (e) { if (e.key === "Escape" && App.view() === "abcd" && !App.storyOpen() && (pinned || pinnedPartner)) clearFilter(); });
  function isLit(L) {
    var partner = hoverPartner || pinnedPartner, f = hoverL || pinned;
    if (partner) return (L.P && partnerHas(L.P, partner)) || L.partner === partner;
    if (f) return L.tags.indexOf(f) >= 0;
    return true;
  }
  function applyFilter() {
    if (!lines.length) return;
    var f = hoverL || pinned;
    App.$$("[data-l]", lines[0].el).forEach(function (b) { b.textContent = b.dataset.l === f ? WORDS[b.dataset.l] : b.dataset.l; b.setAttribute("aria-pressed", String(pinned === b.dataset.l)); });
    lines.forEach(function (L) {
      if (L.hd) return;
      var off = !isLit(L);
      L.el.classList.toggle("off", off);
      if (L.P || L.partner) L.el.tabIndex = off ? -1 : 0;
      if (L.partner) {
        var px = L.el._x, nm = L.el._name, show = pinnedPartner === L.partner;
        px.hidden = !show;
        if (show) px.style.left = "calc(" + STOPS[nm.dataset.col] + "% + " + (nm.offsetWidth + spaceW(nm)) + "px)";
      }
    });
    var kept = pinned || pinnedPartner, x = lines[0].el.querySelector(".clear-all");
    x.hidden = !kept;
    if (pinned) lines[0].el.querySelector('[data-l="' + pinned + '"]').textContent = WORDS[pinned];
    placeClear(); placeX();
  }
  var spaceCache = 0;
  function spaceW(el) {
    if (spaceCache) return spaceCache;
    var c = document.createElement("canvas").getContext("2d"), cs = getComputedStyle(el);
    c.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    return (spaceCache = c.measureText(" ").width || 4);
  }
  function placeX(moving) {
    var hd = lines[0].el, sx = hd.querySelector(".clear"), kept = pinned;
    sx.hidden = !kept;
    var Tg = stuck && colCount() === 3 ? pinTargets() : null, wl = hd.clientWidth;
    var at = function (L) { return Tg ? Tg[L] : STOPS[L] / 100 * wl; };
    var xl = 0, xr = -1;
    if (kept) {
      var b = hd.querySelector('[data-l="' + kept + '"]');
      sx.style.setProperty("--x", b.style.getPropertyValue("--x") || STOPS[kept] + "%");
      sx.style.left = "var(--x)"; sx.style.marginLeft = (b.offsetWidth + spaceW(b)) + "px";
      sx.style.transition = moving ? b.style.transition : "none";
      xl = at(kept) + b.offsetWidth + spaceW(b); xr = xl + sx.offsetWidth + 4;
    }
    App.$$("[data-l]", hd).forEach(function (o) { var ol = at(o.dataset.l); o.style.visibility = kept && o.dataset.l !== kept && ol > xl - 20 && ol < xr ? "hidden" : ""; });
  }
  function placeClear() {
    var x = lines.length && lines[0].el.querySelector(".clear-all"); if (!x) return;
    var sb = lines[0].el.querySelector('.w[data-col="S"]');
    if (sb) sb.style.visibility = !x.hidden ? "hidden" : "";
    if (x.hidden) return;
    var logo = App.$(".site-head .mark").getBoundingClientRect();
    x.style.left = (logo.right - lines[0].el.getBoundingClientRect().left - x.offsetWidth) + "px"; x.style.right = "auto";
  }
  // once the filter line pins, its words slide onto the header's grid
  var stuck = false;
  function pinTargets() {
    var base = lines[0].el.getBoundingClientRect().left;
    function at(sel) { var e = document.querySelector(sel), r = e && e.getBoundingClientRect(); return r && r.width ? r.left - base : null; }
    return { A: 0, B: at("#clock"), C: at("#counter"), D: at(".menu.at-7"), S: at(".site-head .at-11") };
  }
  function placePinned() {
    if (!shifted || !lines.length) return;
    var Tg = stuck && colCount() === 3 ? pinTargets() : null;
    var ease = stuck ? "left .9s cubic-bezier(1, 0, 0, 1)" : "left .35s cubic-bezier(.2, .7, .2, 1)";
    App.$$(".w", lines[0].el).forEach(function (w) {
      var px = Tg ? Tg[w.dataset.col] : null;
      w.style.transitionDelay = "0s"; w.style.transition = ease + ", opacity .7s ease";
      w.style.setProperty("--x", px != null ? px + "px" : STOPS[w.dataset.col] + "%");
    });
    placeX(true);
  }
  function checkStuck() {
    if (!lines.length) return;
    var stick = parseFloat(getComputedStyle(matrix).getPropertyValue("--stick")) || 60;
    var now = lines[0].el.getBoundingClientRect().top <= matrix.getBoundingClientRect().top + stick + .5;
    if (now === stuck) return;
    stuck = now; lines[0].el.classList.toggle("stuck", stuck); placePinned();
  }

  // the switch between the two lists, sticky bottom right
  var swBtn = document.createElement("button"); swBtn.type = "button"; swBtn.className = "list-sw";
  function swText() { swBtn.textContent = "List: " + (LIST2 ? "Order" : "Random") + " ⇄"; swBtn.setAttribute("aria-label", "List order: " + (LIST2 ? "by kind" : "random") + ". Switch to " + (LIST2 ? "random" : "by kind")); }
  swText(); halves.after(swBtn);
  var swBusy = false;
  swBtn.addEventListener("click", function () {
    if (swBusy) return; swBusy = true;
    LIST2 = !LIST2; swText();
    try { localStorage.setItem("sp-list", LIST2 ? "order" : "random"); } catch (e) {}
    App.peek.hide(); hoverPartner = ""; matrix.classList.remove("dim");
    var stick = parseFloat(getComputedStyle(matrix).getPropertyValue("--stick")) || 60;
    var top = matrix.scrollTop + halves.getBoundingClientRect().top + parseFloat(getComputedStyle(halves).paddingTop) - matrix.getBoundingClientRect().top - stick;
    var from = matrix.scrollTop, to = Math.min(from, Math.max(0, Math.round(top))), dur = reduce || from === to ? 0 : Math.min(900, 380 + Math.abs(from - to) * .12), t0 = performance.now();
    halves.style.minHeight = halves.offsetHeight + "px";
    matrix.classList.add("swapping"); shiftOut();
    (function step(now) { var p = dur ? Math.min(1, (now - t0) / dur) : 1, e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; matrix.scrollTop = from + (to - from) * e; if (p < 1) requestAnimationFrame(step); })(t0);
    setTimeout(function () {
      matrix.classList.remove("swapping");
      built = 0; buildMatrix(); fill(); matrix.scrollTop = to;
      requestAnimationFrame(function () { halves.style.minHeight = ""; edgeCache = 0; shiftIn(); checkStuck(); swBusy = false; });
    }, Math.max(reduce ? 0 : 420, dur + 40));
  });

  // elastic spacing: scrolling down fast, lines arriving at the bottom come in spread apart and tighten as they rise
  var lastTop = 0, speed = 0, amount = 0, SPREAD = 960, stretched = false, lastT = 0, raf = 0;
  function stretch(now) {
    raf = 0;
    if (App.view() !== "abcd" || reduce || !lines.length) return;
    var dt = Math.max(8, Math.min(50, now - (lastT || now - 16))); lastT = now;
    var st = matrix.scrollTop, moved = Math.max(0, st - lastTop); lastTop = st;
    speed += (moved / dt - speed) * Math.min(1, dt / 100);
    var want = Math.pow(Math.max(0, Math.min(1, (speed - .4) / 1.4)), 1.8);
    amount += (want - amount) * Math.min(1, dt / (want > amount ? 120 : 300));
    if (amount < .002) amount = 0;
    if (amount || stretched) {
      var H = matrix.clientHeight, edge = edgeY(), span = Math.max(1, H - edge), lo = st + edge - 80, hi = st + H + 120;
      stretched = !!amount;
      for (var i = 0; i < lines.length; i++) {
        var L = lines[i]; if (L.hd || L.top == null) continue;
        var target = 0;
        if (amount && L.top > lo && L.top < hi) { var t = Math.max(0, Math.min(1, (L.top - st - edge) / span)); target = amount * SPREAD * t * t; }
        var r = Math.round(target * 2) / 2; if (r === L.oy) continue;
        L.oy = r; L.el.style.transform = r ? "translateY(" + r + "px)" : "";
      }
    }
    raf = requestAnimationFrame(stretch);
  }

  addEventListener("resize", function () {
    edgeCache = 0; spaceCache = 0;
    if (buildMatrix() && App.view() === "abcd") { fill(); requestAnimationFrame(shiftIn); }
    else { placeIntro(); fill(); fitNames(); measure(); updateDelete(); placePinned(); placeClear(); }
    clearTimeout(mxResize); mxResize = setTimeout(function () { if (App.view() !== "abcd") return; mxTok++; mxPieces.forEach(function (e) { e._splitW = null; App.split(e); }); mxScroll(); }, 120);
  });
  var mxResize = 0;
  if (document.fonts) document.fonts.ready.then(function () { introW = 0; placeIntro(); fitNames(); measure(); });

  buildMatrix();
  App.mods.list = {
    enter: function (prev, opt) {
      restoreLines(); edgeCache = 0;
      if (!(opt && opt.keepTitleA)) matrix.scrollTop = 0;
      fill();
      requestAnimationFrame(function () { shiftIn(); mxEnter(opt && opt.keepTitleA); checkStuck(); });
      clearTimeout(sweepTimer); sweepTimer = setTimeout(sweepLoop, 1800);
      if (!raf) raf = requestAnimationFrame(stretch);
    },
    after: function () { clearTimeout(sweepTimer); shiftOut(); hover({ l: "" }, null, false); App.peek.hide(); },
    leave: function () { clearTimeout(sweepTimer); App.peek.hide(); matrix.classList.remove("dim"); return deleteOut() + 80; },
    pinnedBar: function () { return lines.length ? lines[0].el : null; },
    stickChanged: function () { edgeCache = 0; },
    resumeSweeps: sweepLoop,
    order: function () { return lines.filter(function (L) { return L.P && L.el.isConnected && !L.el.classList.contains("off"); }).map(function (L) { return L.P.slug; }); }
  };
})();
