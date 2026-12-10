/* Shazwan Norisham: the core. Views, page transitions, the header (clock, counter, sweeps), the first screen, the cursor,
   typing, the hover peek, the footer. list.js, story.js, about.js and case.js register themselves in App.mods; app.js starts it all. */
(function () {
  "use strict";
  var SITE = window.SITE, B = SITE.base, root = document.documentElement, body = document.body;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var touch = matchMedia("(hover: none), (pointer: coarse)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var siteHead = $(".site-head"), matrix = $("#matrix"), aboutEl = $("#about"), caseEl = $("#case"), footEl = $(".foot");

  var App = window.App = {
    data: SITE, reduce: reduce, touch: touch, mods: {}, $: $, $$: $$,
    view: function () { return view; },
    headerH: function () { return siteHead ? siteHead.offsetHeight : 48; },
    storyOpen: function () { return !!(App.mods.story && App.mods.story.isOpen()); },
    openStory: function (slug, rect) { if (App.mods.story) App.mods.story.open(slug, rect); },
    cursor: function (label) { forced = label || ""; setCursor(forced); }
  };
  App.stories = SITE.stories;
  App.bySlug = {}; SITE.stories.forEach(function (s, i) { s.i = i; App.bySlug[s.slug] = s; });
  App.esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  App.phone = function () { return innerWidth <= 760; };
  // the small pictures of a story, for peeks, trails and sweeps
  App.smalls = function (s) { return s.slides.filter(function (x) { return x.k === "img"; }).map(function (x) { return x.sm; }); };

  // ---------- typing: words type in with a block caret and delete right to left ----------
  App.type = function (el, text, o) {
    o = o || {};
    var per = o.per || 28, min = o.min == null ? 260 : o.min, delay = o.delay || 0;
    return new Promise(function (res) {
      if (reduce || o.instant) { el.textContent = text; return res(); }
      el.textContent = "";
      setTimeout(function () {
        var t0 = performance.now(), dur = o.dur || Math.max(min, text.length * per);
        (function step(now) {
          if (el._typeTok !== tok) return res();
          var p = Math.min(1, (now - t0) / dur), n = Math.round(text.length * p);
          el.innerHTML = App.esc(text.slice(0, n)) + (p < 1 ? '<span class="ab-caret"></span>' : "");
          if (p < 1) requestAnimationFrame(step); else { el.textContent = text; res(); }
        })(t0);
      }, delay);
      var tok = el._typeTok = {};
    });
  };
  App.del = function (el, dur, o) {
    o = o || {};
    return new Promise(function (res) {
      var text = el.textContent;
      if (reduce || !dur) { el.textContent = o.keep ? text : ""; return res(); }
      var tok = el._typeTok = {}, t0 = performance.now();
      setTimeout(function () {
        t0 = performance.now();
        (function step(now) {
          if (el._typeTok !== tok) return res();
          var p = Math.min(1, (now - t0) / dur), n = Math.round(text.length * (1 - p));
          el.innerHTML = App.esc(text.slice(0, n)) + (p < 1 ? '<span class="ab-caret"></span>' : "");
          if (p < 1) requestAnimationFrame(step); else { el.textContent = ""; res(); }
        })(t0);
      }, o.delay || 0);
    });
  };
  // cut a block of text into its rendered lines (each a .ln span), so lines can type, delete and move on their own
  App.cutLines = function (el) {
    if (el._cut) { el.innerHTML = el._cut; }
    else el._cut = el.innerHTML;
    var nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) nodes.push(w.currentNode);
    if (!nodes.length || el.querySelector("a, i")) return [];   // links and icons stay whole
    var text = el.textContent, words = text.split(/(\s+)/), lines = [], cur = "", lastTop = null;
    el.textContent = "";
    var probe = document.createElement("span"); el.appendChild(probe);
    words.forEach(function (wd) {
      var s = document.createElement("span"); s.textContent = wd; probe.appendChild(s);
      var top = s.offsetTop;
      if (lastTop != null && top > lastTop + 2 && /\S/.test(wd)) { lines.push(cur.replace(/\s+$/, "")); cur = ""; }
      if (/\S/.test(wd)) lastTop = top;
      cur += wd;
    });
    lines.push(cur.replace(/\s+$/, ""));
    el.textContent = "";
    return lines.filter(function (l) { return l.length; }).map(function (l) {
      var s = document.createElement("span"); s.className = "ln"; s.textContent = l; el.appendChild(s); return s;
    });
  };
  App.uncut = function (el) { if (el._cut != null) { el.innerHTML = el._cut; } };
  // Text that types and deletes by the line (About, the List title, case text): App.split cuts an element into its
  // rendered lines (links and icons stay whole inside them); App.show(u, p, caret) shows the first p (0-1) of a line.
  var caretEl = document.createElement("span"); caretEl.className = "ab-caret";
  App.nodes = function (u) {
    if (!u._nodes) {
      u._nodes = []; var w = document.createTreeWalker(u, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (w.currentNode.data.length) u._nodes.push({ n: w.currentNode, full: w.currentNode.data });
      u._total = u._nodes.reduce(function (a, o) { return a + o.full.length; }, 0);
    }
    return u._nodes;
  };
  App.show = function (u, p, caret) {
    u._frac = p;
    var nodes = App.nodes(u), keep = Math.round(u._total * p), last = null;
    nodes.forEach(function (o) { var k = Math.min(o.full.length, Math.max(0, keep)); keep -= k; o.n.data = o.full.slice(0, k); if (k > 0 || !last) last = o.n; });
    var c = u._caret;
    if (caret && last) { if (!c) c = u._caret = caretEl.cloneNode(); last.parentNode.insertBefore(c, last.nextSibling); }
    else if (c) { c.remove(); u._caret = null; }
  };
  App.split = function (e, whole) {
    if (!e.offsetParent && getComputedStyle(e).position !== "fixed") return false;
    if (e._splitW === root.clientWidth && e._units) return false;
    if (e._orig == null) e._orig = e.innerHTML; else e.innerHTML = e._orig;
    e._splitW = root.clientWidth; e.style.height = "";
    if (whole || e.matches(".ab-row, li, .ab-box-row, .ab-pr")) e._units = [e];
    else {
      var toks = [];
      Array.prototype.forEach.call(e.childNodes, function (n) {
        if (n.nodeType === 3) n.data.split(/(\s+)/).forEach(function (w) { if (w) toks.push({ s: App.esc(w), sp: /^\s+$/.test(w) }); });
        else if (n.nodeName === "BR") toks.push({ br: true });
        else if (n.nodeType === 1) toks.push({ s: n.outerHTML });
      });
      e.innerHTML = toks.map(function (k, i) { return k.br ? "<br>" : '<span data-k="' + i + '"' + (k.sp ? "" : ' style="white-space:nowrap"') + ">" + k.s + "</span>"; }).join("");
      var lines = [], cur = null, top = null;
      toks.forEach(function (k, i) {
        if (k.br) { if (cur === null && lines.length) lines.push(["&nbsp;"]); cur = null; return; }
        var sp = e.querySelector('[data-k="' + i + '"]');
        if (!k.sp && (!cur || Math.abs(sp.offsetTop - top) > 2)) { cur = []; lines.push(cur); top = sp.offsetTop; }
        if (cur) cur.push(k.s);
      });
      e.innerHTML = lines.map(function (l) { return '<span class="ln">' + l.join("").replace(/\s+$/, "") + "</span>"; }).join("");
      e._units = Array.prototype.slice.call(e.querySelectorAll(":scope > .ln"));
    }
    e._units.forEach(function (u) { u._nodes = null; u._frac = 1; u._del = false; u.oy = 0; u.style.transform = ""; u.style.height = u.getBoundingClientRect().height + "px"; App.nodes(u); });
    return true;
  };

  // ---------- views and transitions: every view starts blank and ends blank ----------
  var view = null, TR = { busy: false };
  var STAGE_VIEWS = { grid: 1, sphere: 1 };
  function setURL(path) {
    if (!history.replaceState) return;
    var want = B + path;
    if (location.pathname !== want) history.replaceState(null, "", want + location.search.replace(/[?&]nohello\b/, ""));
  }
  App.setURL = setURL;
  function go(v, opt) {
    var prev = view; view = v; setHead(false);
    if (v === "about") setURL("about/");
    else if (/^(abcd|grid|sphere|hello)$/.test(v) && !App.storyOpen()) setURL("");
    $$(".menu button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === v)); });
    body.dataset.view = v; body.classList.remove("ab-live");
    matrix.classList.toggle("on", v === "abcd");
    aboutEl.classList.toggle("on", v === "about");
    caseEl.classList.toggle("on", v === "case"); caseEl.classList.remove("out");
    if (v === "about" || v === "abcd" || v === "case") { (v === "about" ? aboutEl : v === "case" ? caseEl : matrix).appendChild(footEl); footEl.style.opacity = ""; fitLogo(); }
    var M = App.mods;
    if (prev && prev !== v && M[modName(prev)] && M[modName(prev)].after) M[modName(prev)].after(v);
    if (M[modName(v)] && M[modName(v)].enter) M[modName(v)].enter(prev, opt);
    if (window.Stage) { if (STAGE_VIEWS[v]) Stage.enter(v, prev); else if (STAGE_VIEWS[prev]) Stage.enter(v, prev); }
    requestAnimationFrame(footPush);
  }
  function modName(v) { return v === "abcd" ? "list" : v; }
  function leave(v) {
    if (reduce) return 0;
    if (STAGE_VIEWS[v]) return window.Stage ? Stage.leave(v) || 0 : 0;
    var m = App.mods[modName(v)];
    return m && m.leave ? m.leave() || 0 : 0;
  }
  function navigate(v, opt) {
    if (TR.busy) return;
    if (v === view && v !== "case") return;
    TR.busy = true;
    $$(".menu button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === v)); });
    if (window.Stage && STAGE_VIEWS[v]) Stage.preload(v);
    var ms = leave(view);
    setTimeout(function () { go(v, opt); TR.busy = false; }, ms);
  }
  App.go = go; App.navigate = navigate;
  App.leaving = function () { return TR.busy; };

  // ---------- header: Kuala Lumpur time, the day count, the menu ----------
  var clockEl = $("#clock"), counterEl = $("#counter");
  var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: SITE.site.tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  function tick() { clockEl.textContent = fmt.format(new Date()).replace(/^24/, "00"); }
  tick(); setInterval(tick, 1000);
  (function () {
    var d0 = new Date(SITE.site.counter_from + "T00:00:00+08:00"), n = Math.floor((Date.now() - d0) / 864e5);
    counterEl.textContent = String(n).padStart(11, "0"); counterEl.classList.add("on");
  })();
  function headItems(sel) { return $$(sel, siteHead); }
  App.headItems = headItems;
  // one bar per header row, the same wipe and slide as a list line
  function headSweep(items, delay) {
    if (reduce) return;
    var hr = siteHead.getBoundingClientRect(), rows = {};
    items.forEach(function (e) { var r = e.getBoundingClientRect(); if (!r.width) return; var k = Math.round(r.top - hr.top); (rows[k] = rows[k] || []).push({ e: e, r: r }); });
    Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k, i) {
      var d = delay + i * 35, row = rows[k], bar = document.createElement("span");
      var x0 = Math.min.apply(null, row.map(function (o) { return o.r.left; })), x1 = Math.max.apply(null, row.map(function (o) { return o.r.right; }));
      bar.className = "hd-sweep"; bar.style.top = (k - 6) + "px"; bar.style.left = (x0 - hr.left - 4) + "px"; bar.style.width = (x1 - x0 + 8) + "px";
      siteHead.appendChild(bar);
      bar.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", offset: .45 }, { clipPath: "inset(0 0 0 100%)" }],
        { duration: 900, delay: d, easing: "cubic-bezier(.77, 0, .18, 1)", fill: "both" }).onfinish = function () { bar.remove(); };
      row.forEach(function (o) {
        o.e.animate([{ transform: "translateX(" + (x0 - o.r.left) + "px)" }, { transform: "none" }], { duration: 900, delay: d + 160, easing: "cubic-bezier(1, 0, 0, 1)", fill: "backwards" });
        o.e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: d + 160, easing: "ease", fill: "backwards" });
      });
    });
  }
  function headDrop(delay) {
    if (reduce) return;
    headItems(".hd-x").forEach(function (e, i) {
      e.animate([{ opacity: 0, transform: "translateY(-28px)" }, { opacity: 1, transform: "none" }], { duration: 800, delay: delay + i * 80, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" });
    });
  }
  App.headSweep = headSweep;
  // phones: the header slides away while a page scrolls down and comes back on the way up
  var headHidden = false;
  function setHead(h) {
    if (h === headHidden) return; headHidden = h;
    body.classList.toggle("head-hidden", h);
    if (h) { matrix._stick = matrix.style.getPropertyValue("--stick"); matrix.style.setProperty("--stick", "12px"); }
    else if (matrix._stick != null) { matrix.style.setProperty("--stick", matrix._stick); matrix._stick = null; }
    requestAnimationFrame(footPush);
    if (App.mods.list && App.mods.list.stickChanged) App.mods.list.stickChanged();
  }
  App.headHidden = function () { return headHidden; };
  function headScroll(sc) {
    var y = sc.scrollTop, d = y - (sc._ly || 0); sc._ly = y;
    if (innerWidth > 760 || y < 100) setHead(false);
    else if (d > 6) setHead(true);
    else if (d < -6) setHead(false);
  }
  [matrix, aboutEl, caseEl].forEach(function (sc) { sc.addEventListener("scroll", function () { headScroll(sc); }, { passive: true }); });

  // menu
  $$(".menu button").forEach(function (b) { b.addEventListener("click", function () { if (HELLO.on) helloOut(b.dataset.view); else { if (App.storyOpen()) App.mods.story.close(true); navigate(b.dataset.view); } }); });
  $(".menu-k").addEventListener("click", function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); if (App.storyOpen()) App.mods.story.close(); if (view !== "abcd") navigate("abcd");
  });
  $(".at-1 .h-t").addEventListener("click", function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (App.storyOpen()) App.mods.story.close();
    if (HELLO.on) helloOut("abcd");
    else if (view === "abcd") matrix.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    else navigate("abcd");
  });
  // to the Lab: the view's own exit, then everything but the header fades; the background colour goes along
  $$('a[href="' + B + 'lab/"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      var href = a.getAttribute("href"), ms = TR.busy ? 0 : leave(view); TR.busy = true;
      try { sessionStorage.setItem("sp-bg", getComputedStyle(body).backgroundColor); } catch (er) {}
      setTimeout(function () { root.classList.add("leaving"); setTimeout(function () { location.href = href; }, 350); }, ms);
    });
  });

  // ---------- the hover peek: a 9:16 card that follows the pointer ----------
  var peek = $("#peek"), peekImg = peek.querySelector("img"), peekVid = peek.querySelector("video");
  var peekName = document.createElement("div"); peekName.className = "peek-name"; peekName.hidden = true; peek.appendChild(peekName);
  var peekCv = document.createElement("canvas"); peekCv.hidden = true; peek.appendChild(peekCv);
  var mouse = { x: innerWidth / 2, y: innerHeight / 2 }, peekPos = { x: mouse.x, y: mouse.y }, peekTimer = 0, peekP = null, peekRaf = 0;
  function peekShowItem(it) {
    peekName.hidden = true; peekCv.hidden = true; peekImg.hidden = false;
    if (it && it.exp && window.LabKit) { peekImg.hidden = true; peekCv.hidden = false; peekCv.width = 360; peekCv.height = 640; try { LabKit.poster(it.exp, peekCv); } catch (e) {} }
    else if (it && it.name) { peekImg.hidden = true; peekName.hidden = false; peekName.innerHTML = "<small>" + App.esc(it.kind || "") + "</small><span>" + App.esc(it.name) + "</span>"; }
    else if (it) peekImg.src = it.src || it;
  }
  App.peek = {
    el: peek,
    show: function (list, focusEl) {
      clearInterval(peekTimer);
      if (!list || !list.length) return App.peek.hide();
      peekP = list; var i = 0; peekShowItem(list[0]); peek.classList.add("on");
      if (focusEl && document.activeElement === focusEl) { var r = focusEl.getBoundingClientRect(); mouse.x = r.right + 40; mouse.y = r.top; }
      if (!reduce && list.length > 1) peekTimer = setInterval(function () { i = (i + 1) % list.length; peekShowItem(list[i]); }, 650);
      if (!peekRaf) peekRaf = requestAnimationFrame(peekLoop);
    },
    hide: function () { clearInterval(peekTimer); peek.classList.remove("on"); peekP = null; },
    active: function () { return !!peekP; }
  };
  function peekLoop() {
    peekRaf = 0;
    var pw = peek.offsetWidth || 150, ph = peek.offsetHeight || 267;
    var tx = mouse.x + (trail.touch ? -pw / 2 : 18), ty = mouse.y + (trail.touch ? -ph - 36 : 22);
    if (tx + pw > innerWidth - 8) tx = mouse.x - pw - 18;
    if (ty + ph > innerHeight - 8) ty = innerHeight - 8 - ph;
    peekPos.x += (tx - peekPos.x) * (reduce ? 1 : .18); peekPos.y += (ty - peekPos.y) * (reduce ? 1 : .18);
    peek.style.transform = "translate3d(" + peekPos.x.toFixed(1) + "px," + peekPos.y.toFixed(1) + "px,0)";
    if (peekP || peek.classList.contains("on")) peekRaf = requestAnimationFrame(peekLoop);
  }
  addEventListener("pointermove", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  // ---------- first screen ----------
  var HELLO = App.HELLO = { on: root.classList.contains("hello"), busy: false, hy: 0 };
  var helloEl = $("#hello"), helloA = helloEl.querySelector(".h-a"), helloB = helloEl.querySelector(".h-b");
  function helloPlace() {
    if (!HELLO.on || HELLO.busy) return;
    var menuEl = $(".menu.at-7", siteHead), phone = innerWidth <= 760, top, target;
    var hh = parseFloat(getComputedStyle(helloEl).fontSize) * 1.15 * 2;
    if (phone) { top = Math.round((innerHeight - hh) / 2 - 24); target = top + hh + 32; }
    else { top = Math.round(innerHeight / 2); target = top; }
    helloEl.style.top = top + "px";
    HELLO.hy = target - (siteHead.offsetTop + menuEl.offsetTop);
    siteHead.style.setProperty("--hy", HELLO.hy + "px");
  }
  addEventListener("resize", helloPlace);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(helloPlace);
  function helloIn() {
    if (reduce) return;
    [helloA.firstChild, helloB].forEach(function (e, i) {
      var full = e.textContent; e.textContent = "";
      setTimeout(function () {
        var t0 = performance.now(), dur = Math.max(260, full.length * 28);
        (function step(now) {
          var p = Math.min(1, (now - t0) / dur), n = Math.round(full.length * p);
          e.innerHTML = App.esc(full.slice(0, n)) + (p < 1 ? '<span class="ab-caret"></span>' : "");
          if (p < 1 && HELLO.on && !HELLO.busy) requestAnimationFrame(step); else e.textContent = full;
        })(t0);
      }, 250 + i * 420);
    });
    headSweep(headItems(".menu > *, .at-12"), 1100);
  }
  function helloOut(to) {
    if (!HELLO.on || HELLO.busy) return; HELLO.busy = true;
    App.peek.hide(); clearTrail();
    var dur = reduce ? 0 : 1100, ease = "cubic-bezier(.7, 0, .15, 1)";
    helloA.firstChild.textContent = SITE.site.name; helloB.textContent = SITE.site.tagline;
    $$(".menu button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === to)); });
    var span = helloA.firstChild, a = span.getBoundingClientRect(), pa = helloA.getBoundingClientRect();
    var t = $(".at-1 .h-t", siteHead), b = t.getBoundingClientRect();
    var s = parseFloat(getComputedStyle(t).fontSize) / parseFloat(getComputedStyle(helloA).fontSize);
    var dx = b.left - pa.left, dy = (b.top - HELLO.hy) - pa.top - (a.top - pa.top) * s;
    root.classList.add("hello-a1");
    var flyA = helloA.animate([{ transform: "none" }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }], { duration: dur, easing: ease, fill: "forwards" });
    root.classList.add("hello-go"); root.classList.remove("hello");
    headDrop(dur * .7);
    var done = function () { root.classList.remove("hello-a1"); helloA.style.visibility = "hidden"; };
    flyA.onfinish = done; if (!dur) done();
    if (to === "abcd") {
      var mxA = $(".mx-a", matrix); matrix.scrollTop = 0;
      mxA.style.visibility = "hidden"; matrix.classList.add("on");
      var c = mxA.getBoundingClientRect(), d = helloB.getBoundingClientRect();
      var flyB = helloB.animate([{ transform: "none" }, { transform: "translate(" + (c.left - d.left) + "px," + (c.top - d.top) + "px)" }], { duration: dur, easing: ease, fill: "forwards" });
      var land = function () { mxA.style.visibility = ""; helloB.style.visibility = "hidden"; };
      flyB.onfinish = land;
      setTimeout(function () { go("abcd", { keepTitleA: true }); if (!dur) land(); }, dur * .3);
    } else {
      App.del(helloB, reduce ? 0 : 420).then(function () { helloB.style.visibility = "hidden"; });
      setTimeout(function () { navigate(to); }, dur * .45);
    }
    setTimeout(function () { HELLO.on = false; HELLO.busy = false; root.classList.remove("hello-go"); helloEl.style.display = "none"; }, dur + 1000);
  }
  App.helloOut = helloOut;
  // the first screen's picture trail: the card follows the mouse and changes picture with the distance travelled
  var trail = { list: null, i: 0, run: 0, lx: 0, ly: 0, touch: false }, trailEls = [], tt = null, trailDrew = 0;
  function mixPeek(n) {
    var all = []; SITE.stories.forEach(function (s) { all = all.concat(App.smalls(s)); });
    for (var i = all.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = all[i]; all[i] = all[j]; all[j] = x; }
    return all.slice(0, n);
  }
  function trailMove(x, y, tch) {
    trail.touch = tch;
    if (!trail.list) { trail.list = mixPeek(40); trail.list.forEach(function (u) { new Image().src = u; }); trail.i = 0; trail.lx = x; trail.ly = y; }
    if (!trail.list.length) return;
    if (!peekP) {
      var pw = peek.offsetWidth || 150, ph = peek.offsetHeight || 267;
      peekPos.x = x + (tch ? -pw / 2 : 18); peekPos.y = y + (tch ? -ph - 36 : 22);
      trail.lx = x; trail.ly = y;
      App.peek.show([trail.list[trail.i]]);
    }
    trail.run += Math.hypot(x - trail.lx, y - trail.ly); trail.lx = x; trail.ly = y;
    if (trail.run > (tch ? 40 : 90)) { trail.run = 0; dropTrail(); trail.i = (trail.i + 1) % trail.list.length; peekImg.src = trail.list[trail.i]; }
  }
  function dropTrail() {
    if (reduce || !peekP) return;
    var c = document.createElement("div"); c.className = "peek trail on"; c.setAttribute("aria-hidden", "true");
    c.style.transform = peek.style.transform; c.innerHTML = '<img alt="" src="' + peekImg.getAttribute("src") + '">';
    peek.parentNode.insertBefore(c, peek);
    trailEls.push(c); while (trailEls.length > 6) trailEls.shift().remove();
    c.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 0 0)", offset: .35 }, { clipPath: "inset(50% 0 50% 0)" }],
      { duration: 1300, easing: "cubic-bezier(.77, 0, .18, 1)", fill: "forwards" }).onfinish = function () { c.remove(); var i = trailEls.indexOf(c); if (i >= 0) trailEls.splice(i, 1); };
  }
  function clearTrail() { trailEls.forEach(function (c) { c.remove(); }); trailEls = []; }
  addEventListener("pointermove", function (e) {
    if (!HELLO.on || HELLO.busy || e.pointerType !== "mouse") return;
    if (e.target.closest && e.target.closest(".site-head")) { if (peekP) { App.peek.hide(); clearTrail(); } return; }
    trailMove(e.clientX, e.clientY, false);
  });
  root.addEventListener("pointerleave", function () { if (HELLO.on) { App.peek.hide(); clearTrail(); } });
  addEventListener("touchstart", function (e) {
    if (!HELLO.on || HELLO.busy || e.touches.length !== 1 || (e.target.closest && e.target.closest(".site-head"))) { tt = null; return; }
    var p = e.touches[0]; tt = { x: p.clientX, y: p.clientY, t: performance.now(), on: false, y0: p.clientY };
  }, { passive: true });
  addEventListener("touchmove", function (e) {
    if (!tt || !HELLO.on || HELLO.busy) return;
    var p = e.touches[0], dx = p.clientX - tt.x, dy = p.clientY - tt.y, age = performance.now() - tt.t;
    if (!tt.on) {
      if (dy < -30 && age < 250) { tt = null; helloOut("abcd"); return; }
      if (Math.hypot(dx, dy) < 6) return;
      if (age < 120 && dy < 0 && Math.abs(dy) > Math.abs(dx)) return;
      tt.on = true; mouse.x = tt.x; mouse.y = tt.y; trailMove(tt.x, tt.y, true);
    }
    e.preventDefault();
    mouse.x = p.clientX; mouse.y = p.clientY; trailMove(p.clientX, p.clientY, true);
  }, { passive: false });
  function trailUp() { if (tt && tt.on) { App.peek.hide(); trailDrew = performance.now(); } else if (tt && HELLO.on && performance.now() - tt.t < 300) { /* a tap: the click handler takes it */ } tt = null; }
  addEventListener("touchend", trailUp); addEventListener("touchcancel", trailUp);
  addEventListener("wheel", function (e) { if (HELLO.on && e.deltaY > 4) helloOut("abcd"); }, { passive: true });
  addEventListener("keydown", function (e) { if (HELLO.on && /^(ArrowDown|PageDown| |Enter)$/.test(e.key) && !(e.target.closest && e.target.closest("button, a, input"))) { e.preventDefault(); helloOut("abcd"); } });
  addEventListener("click", function (e) { if (performance.now() - trailDrew < 600) return; if (HELLO.on && !(e.target.closest && e.target.closest(".site-head, button, a"))) helloOut("abcd"); });

  // ---------- cursor: a blurred square that carries a word for what a click will do ----------
  var cur = $("#cursor"), curLabel = null, curW = 40, forced = "", copiedUntil = 0;
  function measure(label) {
    var m = document.createElement("span"); m.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font:" + getComputedStyle(cur).font; m.textContent = label;
    body.appendChild(m); var w = Math.ceil(m.getBoundingClientRect().width) + 24; m.remove(); return w;
  }
  function setCursor(label) {
    if (label === curLabel) return; curLabel = label;
    if (label === "←" || label === "→") { cur.innerHTML = '<span class="arrow"></span>'; cur.firstChild.textContent = label; curW = 40; }
    else if (label) { cur.textContent = label; curW = measure(label); }
    else { cur.textContent = ""; curW = 40; }
    cur.style.width = curW + "px";
  }
  App.setCursor = setCursor;
  function linkWord(h) {
    h = h || "";
    if (h.indexOf(B + "case/") === 0) return "View case study";
    if (h.indexOf(B + "lab") === 0) return "Open in Lab";
    if (/instagram\.com/.test(h)) return "Open Instagram";
    if (/linkedin\.com/.test(h)) return "Open LinkedIn";
    if (/github\.com/.test(h)) return "Open GitHub";
    if (/behance\.net/.test(h)) return "Open Behance";
    if (/maps/.test(h)) return "Open map";
    if (h.indexOf(B + "privacy") === 0) return "Read the policy";
    return "Open site";
  }
  App.linkWord = linkWord;
  function placeCursor(tx, ty, x, y) {
    if (ty < 4) ty = y + 20;
    if (tx + curW > innerWidth - 4) tx = App.storyOpen() ? innerWidth - 4 - curW : x - curW - 4;
    if (tx < 4) tx = 4;
    if (ty + 40 > innerHeight - 4) ty = innerHeight - 44;
    cur.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
  }
  App.cursorHooks = [];   // (target, x, y) => label or undefined, asked before the general rules
  addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    cur.classList.add("on");
    var x = e.clientX, y = e.clientY, t = e.target.closest ? e.target : null, label = "";
    if (App.storyOpen()) {
      var r = App.mods.story.frameRect(), lb = App.mods.story;
      var inDrawer = !!(t && t.closest(".lb-drawer") && lb.infoOpen());
      cur.classList.toggle("on", !inDrawer);
      var inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      label = t && t.closest(".lb-close") ? "Close" : t && t.closest(".lb-fs") ? (lb.isFull() ? "Exit full screen" : "Full screen")
        : t && t.closest(".lb-nb") ? lb.neighbourName(t.closest(".lb-nb-next") ? 1 : -1) : t && t.closest(".lb-snd") ? (lb.muted() ? "Sound on" : "Sound off")
        : t && t.closest(".lb-link") ? linkWord(t.closest(".lb-link").getAttribute("href")) : t && t.closest(".lb-i") ? "Info"
        : t && t.closest(".lb-hole i, .lab-live") && !lb.infoOpen() ? "Play" : inside && lb.infoOpen() ? "Close info" : inside ? (x < r.left + r.width / 2 ? "←" : "→") : "Close";
      setCursor(label); placeCursor(x - curW / 2, y - 20, x, y); return;
    }
    if (forced) label = forced;
    else if (t) {
      for (var i = 0; i < App.cursorHooks.length; i++) { var h = App.cursorHooks[i](t, x, y); if (h != null) { label = h; break; } }
      if (!label) {
        if (t.closest('a[href^="mailto:"]')) label = performance.now() < copiedUntil ? "Address copied" : "Copy address";
        else if (t.closest(".go")) label = linkWord(t.closest(".go").getAttribute("href"));
        else if (t.closest(".lab-all")) label = "Open in Lab";
        else if (t.closest(".lab-shuffle")) label = "New experiment";
        else if (t.closest(".list-sw")) label = "Change list view";
        else if (t.closest(".clear, .clear-all")) label = "Clear filter";
        else if (t.closest(".menu-k")) label = "View projects";
        else if (t.closest('.menu .nav-link[data-view="about"]')) label = "About me";
        else if (t.closest('.menu .nav-link[href$="lab/"]')) label = "The Lab";
        else if (t.closest(".menu .nav-link")) label = "Change view";
        else if (t.closest(".h-t")) label = "All work";
        else if (t.closest(".ab-bs")) label = "Content";
        else if (t.closest(".ab-map")) label = "Open map";
        else if (t.closest(".ab-row[data-p]")) label = "Open story";
        else if (t.closest(".line.hd [data-l], .line.collab")) label = "Filter view";
        else if (t.closest(".line.proj")) label = "Open story";
        else if (t.closest(".ab-go")) label = "Go to " + (t.closest(".ab-go").classList.contains("ab-go-studio") ? "the top" : "contact");
        else if (t.closest("a[href]")) label = linkWord(t.closest("a[href]").getAttribute("href"));
      }
    }
    setCursor(label);
    if (label === "←" || label === "→" || label === "↑" || label === "↓") placeCursor(x - curW / 2, y - 20, x, y);
    else placeCursor(x, y - 40, x, y);
  }, { passive: true });
  document.addEventListener("pointerleave", function () { cur.classList.remove("on"); });
  addEventListener("blur", function () { cur.classList.remove("on"); });
  // every email link copies its address instead of opening a mail program
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (!a) return;
    e.preventDefault();
    var mail = a.getAttribute("href").slice(7).split("?")[0], x = e.clientX, y = e.clientY;
    var isMouse = e.pointerType === "mouse" || (!e.pointerType && matchMedia("(hover: hover)").matches);
    function shown(ok) {
      if (!ok) { location.href = "mailto:" + mail; return; }
      if (isMouse) { copiedUntil = performance.now() + 1600; curLabel = null; setCursor("Address copied"); return; }
      var tip = document.createElement("span"); tip.className = "ab-copied"; tip.textContent = "Address copied";
      tip.style.left = x + "px"; tip.style.top = y + "px"; body.appendChild(tip);
      setTimeout(function () { tip.style.opacity = "0"; }, 1100); setTimeout(function () { tip.remove(); }, 1500);
    }
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = mail; ta.style.cssText = "position:fixed;opacity:0"; body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (er) {} ta.remove(); shown(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(function () { shown(true); }, fallback); else fallback();
  });

  // ---------- footer: the wordmark, sized to 104% of the width; on phones it slides sideways with the scroll ----------
  var footLogo = $(".foot-logo"), footWord = footLogo.firstElementChild, footHead = $(".foot-head");
  function fitLogo() {
    if (!footWord) return;
    footWord.style.fontSize = "100px";
    var w = footWord.getBoundingClientRect().width || 1, want = footLogo.getBoundingClientRect().width;
    footWord.style.fontSize = (100 * want / w).toFixed(2) + "px";
    slideLogo();
  }
  function slideLogo() {
    if (innerWidth > 760) { footLogo.style.transform = ""; return; }
    var vh = innerHeight, travel = Math.max(0, footLogo.offsetWidth + 32 - innerWidth);
    var d = footHead.getBoundingClientRect().bottom - vh, p = Math.max(0, Math.min(1, 1 - d / (vh * .6)));
    footLogo.style.transform = "translateX(" + (-travel * p).toFixed(1) + "px)";
  }
  addEventListener("resize", fitLogo);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLogo);
  // the footer pushes the menus off the top as it arrives
  var push = 0;
  function footPush() {
    var bar = App.mods[modName(view)] && App.mods[modName(view)].pinnedBar ? App.mods[modName(view)].pinnedBar() : null, p = 0;
    var sc = view === "about" ? aboutEl : view === "case" ? caseEl : view === "abcd" ? matrix : null;
    if (bar && sc && footEl.parentNode === sc) {
      var bottom = Math.max((parseFloat(getComputedStyle(bar).top) || 60) + bar.offsetHeight, headHidden ? 0 : siteHead.offsetHeight) + 8;
      p = Math.min(0, Math.round(footEl.getBoundingClientRect().top - bottom));
    }
    if (p === push) return;
    push = p; root.style.setProperty("--foot-push", p + "px");
  }
  App.footPush = footPush;
  [matrix, aboutEl, caseEl].forEach(function (sc) {
    var tick = false;
    sc.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; footPush(); slideLogo(); }); } }, { passive: true });
  });
  addEventListener("resize", footPush);

  // ---------- start ----------
  App.start = function () {
    var path = location.pathname.indexOf(B) === 0 ? location.pathname.slice(B.length) : location.pathname.replace(/^\//, "");
    var m = path.match(/^(case|story)\/([\w-]+)/) || location.hash.match(/^#(case|story)\/([\w-]+)/) || [];
    var startCase = m[1] === "case" && SITE.cases[m[2]] ? m[2] : null;
    var startStory = m[1] === "story" && App.bySlug[m[2]] ? m[2] : null;
    var startView = (location.hash.match(/^#view\/(abcd|grid|sphere|about)$/) || [])[1] || (/^about\/?/.test(path) ? "about" : null);
    if (location.hash && /^#(view|case|story)\//.test(location.hash) && history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    if (startCase) { App.mods["case"].prepare(startCase, "abcd"); go("case"); }
    else if (startStory) { go("abcd"); setTimeout(function () { App.openStory(startStory, null); }, reduce ? 0 : 500); }
    else if (startView) go(startView);
    else if (HELLO.on) { go("hello"); helloPlace(); helloIn(); }
    else go("abcd");
    if (!HELLO.on && !root.classList.contains("from-lab")) { headSweep(headItems(".at-1 .h-t, .menu > *, .at-12"), 200); headDrop(500); }
    if (root.classList.contains("carry")) { setTimeout(function () { root.classList.remove("carry"); root.style.removeProperty("--carry"); }, 60); }
    fitLogo();
    // a #view/x, #case/x or #story/x typed or linked on this page after load
    addEventListener("hashchange", function () {
      var h = location.hash.match(/^#(view|case|story)\/([\w-]+)$/);
      if (!h) return;
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
      if (h[1] === "view" && /^(abcd|grid|sphere|about)$/.test(h[2])) navigate(h[2]);
      else if (h[1] === "case" && SITE.cases[h[2]]) App.mods["case"].open(h[2]);
      else if (h[1] === "story" && App.bySlug[h[2]]) App.openStory(h[2], null);
    });
  };
  if (!HELLO.on) body.dataset.view = "abcd";
})();
