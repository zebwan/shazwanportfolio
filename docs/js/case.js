/* Case pages: the work's name types in and the first picture opens downwards; the picture starts at the page margins and
   grows to full bleed by the time it reaches the top, and the page snaps to either end of that (desktop). Then the
   headline with the facts, the blocks on a 12-column flow, and More work in the List's look. */
(function () {
  "use strict";
  var App = window.App, SITE = App.data, B = SITE.base, reduce = App.reduce, $ = App.$, $$ = App.$$;
  var caseEl = $("#case"), csBody = $(".cs-body", caseEl), footEl = $(".foot");
  var CASES = SITE.cases, ORDER = SITE.caseOrder;
  var CS = { slug: null, from: "abcd", io: null, vids: [], hero: null, units: [] };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ratio(r) { return !r || r === "orig" ? "16 / 10" : r.replace(":", " / "); }
  function figure(src, isVid, poster, r, hero) {
    var f = el("figure", "cs-m"); if (!hero) f.style.setProperty("--ar", ratio(r));
    if (isVid) {
      var still = el("img"); still.alt = ""; still.loading = hero ? "eager" : "lazy"; still.decoding = "async"; still.src = poster;
      still.addEventListener("load", function () { still.classList.add("in"); }); f.appendChild(still);
      var v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "none"; v.poster = poster; v.dataset.src = src;
      v.addEventListener("loadeddata", function () { v.classList.add("in"); });
      f.appendChild(v); CS.vids.push(v);
    } else {
      var im = el("img"); im.alt = ""; im.loading = hero ? "eager" : "lazy"; im.decoding = "async";
      im.addEventListener("load", function () { im.classList.add("in"); }); im.src = src; f.appendChild(im);
    }
    return f;
  }
  function blockEl(b, Cs) {
    var e;
    if (b.c === "text") {
      e = el("div", "cs-c cs-t text-" + b.v + " role-" + b.role);
      var bd = el("div", "c-body r-" + b.role); bd.appendChild(el("p", "ab-txt", b.text)); e.appendChild(bd);
    } else if (b.c === "media") {
      if (b.ok === false) return null;
      var s = b.size === "bleed" ? "bleed" : "s" + b.size;
      e = el("div", "cs-c cs-media " + s); e.appendChild(figure(b.src, b.video, b.poster, b.r));
    } else if (b.c === "box") {
      e = el("div", "cs-c s6 cs-box tone-" + b.tone);
      e.appendChild(el("p", "box-lead", b.text));
      var fa = {}; Cs.facts.forEach(function (f) { fa[f[0]] = f[1]; });
      e.appendChild(el("p", "box-muted", (fa.Client || Cs.t) + "\n" + (fa.Industry || "") + "\n■ " + (fa.Year || "")));
    } else if (b.c === "slides") {
      var sz = b.size === "bleed" ? "bleed" : "s" + b.size;
      e = el("div", "cs-c cs-media cs-slides " + sz);
      var fr = el("figure", "cs-m"); fr.style.setProperty("--ar", ratio(b.r)); e.appendChild(fr);
      var slides = b.src.map(function (src) { var m = el("img"); m.alt = ""; m.loading = "lazy"; m.decoding = "async"; m.src = src; fr.appendChild(m); return m; });
      var k = 0;
      function show(n) { if (!slides.length) return; k = (n + slides.length) % slides.length; slides.forEach(function (m, j) { m.classList.toggle("in", j === k); }); }
      show(0);
      var meta = el("div", "ss-meta");
      meta.appendChild(el("span", "ss-client", Cs.t)); meta.appendChild(el("span", "ss-tag", "Desktop"));
      var yr = ""; Cs.facts.forEach(function (f) { if (f[0] === "Year") yr = f[1]; }); meta.appendChild(el("span", "ss-year", yr));
      var nav = el("span", "ss-nav"), pv = el("button", "ss-prev", "←"), nx = el("button", "ss-next", "→");
      pv.type = nx.type = "button"; pv.setAttribute("aria-label", "Previous picture"); nx.setAttribute("aria-label", "Next picture");
      pv.onclick = function () { show(k - 1); }; nx.onclick = function () { show(k + 1); };
      if (slides.length > 1) { nav.appendChild(pv); nav.appendChild(nx); }
      meta.appendChild(nav); e.appendChild(meta);
      if (slides.length > 1) {
        e.classList.add("ss-click");
        fr.addEventListener("click", function (ev) { if (ev.target.closest("button, a")) return; var r = fr.getBoundingClientRect(); show(ev.clientX < r.left + r.width / 2 ? k - 1 : k + 1); });
      }
    }
    return e;
  }
  function build(slug) {
    var C = CASES[slug], P = App.bySlug[slug];
    CS.vids = []; csBody.innerHTML = ""; caseEl.classList.remove("leaving");
    var k = ORDER.indexOf(slug), nxt = ORDER[(k + 1) % ORDER.length];
    $(".cs-count", caseEl).textContent = String(k + 1).padStart(2, "0") + "/" + String(ORDER.length).padStart(2, "0");
    var nb = $(".cs-next", caseEl); nb.textContent = "Next case →"; nb.onclick = function () { open(nxt); };
    var top = el("div", "cs-top"), h1 = el("h1", "cs-title", C.t); top.appendChild(h1); csBody.appendChild(top);
    var hero = el("div", "cs-hero");
    CS.hero = figure(C.hero, C.heroVideo, C.heroPoster, null, true); CS.hero.classList.add("alt-d"); hero.appendChild(CS.hero);
    var hp = figure(C.heroPhone, /\.mp4$/.test(C.heroPhone), C.heroPhonePoster, null, true); hp.classList.add("alt-p"); hero.appendChild(hp);
    csBody.appendChild(hero);
    var intro = el("div", "cs-intro"); intro.appendChild(el("h2", "cs-head", C.head));
    var meta = el("div", "cs-meta"); intro.appendChild(meta);
    function col(label, lines, cls) { var c = el("div", cls || ""); c.appendChild(el("p", "ab-k", label)); lines.forEach(function (t) { c.appendChild(el("p", "", t)); }); meta.appendChild(c); return c; }
    C.facts.forEach(function (f, i) {
      var c = col(f[0], [f[1]]);
      if (f[0] === "Year") { var wb = el("button", "cs-watch", "Watch the story ↗"); wb.type = "button"; wb.onclick = function () { App.openStory(slug, wb.getBoundingClientRect()); }; c.appendChild(wb); }
    });
    var vc = col("Website", [], "wide"), va = el("a", "cs-visit", C.url.replace(/^https?:\/\//, "").replace(/\/$/, "") + " ↗"); va.href = C.url; va.target = "_blank"; va.rel = "noopener"; vc.appendChild(va);
    csBody.appendChild(intro);
    var flow = el("div", "cs-flow");
    C.blocks.forEach(function (b) { var e = blockEl(b, C); if (e) flow.appendChild(e); });
    csBody.appendChild(flow);
    // More work: a question, the other cases, every other story
    var more = el("section", "cs-more");
    function mcol(cls, title) { var c = el("div", "cs-mcol " + cls), h = el("div", "line hd"); h.appendChild(el("span", "w", title)); c.appendChild(h); more.appendChild(c); return c; }
    function w(line, x, text, cls) { var e = el("span", "w" + (cls ? " " + cls : ""), text); e.style.setProperty("--x", x + "%"); line.appendChild(e); return e; }
    function row(c, Q, kind, fn) {
      var r = el("button", "line proj cs-row"); r.type = "button"; r.dataset.k = kind;
      r.setAttribute("aria-label", Q.t + ", " + Q.type + ", " + Q.year + (kind === "case" ? ", case study" : ", story"));
      w(r, 0, /^[AEIOU]/i.test(Q.type) ? "An" : "A"); w(r, 7.56, Q.type, "ty"); w(r, 45, Q.t, "t"); w(r, 88, Q.year || "—", "y");
      if (kind === "case") { r.classList.add("has-go"); r.appendChild(el("span", "go", "↗")); }
      r.addEventListener("click", function () { fn(r); }); c.appendChild(r);
    }
    var qc = mcol("cs-q", "Questions");
    qc.appendChild(el("p", "line cs-qtx", "Curious how this website was planned and built, or what I could make for you? Send me a few lines."));
    var a = el("a", "line proj cs-qrow has-go"); a.href = "mailto:" + SITE.email; w(a, 0, "Email"); w(a, 45, SITE.email, "t"); a.appendChild(el("span", "go", "↗")); qc.appendChild(a);
    var ig = el("a", "line proj cs-qrow has-go"); ig.href = (SITE.socials.filter(function (x) { return x[0] === "Instagram"; })[0] || [0, "#"])[1]; ig.target = "_blank"; ig.rel = "noopener"; w(ig, 0, "Instagram"); w(ig, 45, "@shazwan.sites", "t"); ig.appendChild(el("span", "go", "↗")); qc.appendChild(ig);
    var cc = mcol("cs-cases", "Case studies");
    ORDER.slice(k + 1).concat(ORDER.slice(0, k)).forEach(function (sl) { row(cc, App.bySlug[sl], "case", function () { open(sl); }); });
    var sc = mcol("cs-stories", "All stories");
    [["live", "Live websites"], ["concept", "Concepts"], ["experiment", "Experiments"]].forEach(function (K) {
      var list = App.stories.filter(function (Q) { return !Q.case && Q.group === K[0]; });
      if (!list.length) return;
      var h = el("div", "line hd cs-sub"); h.appendChild(el("span", "w", K[1])); sc.appendChild(h);
      list.forEach(function (Q) { row(sc, Q, "story", function (r) { App.openStory(Q.slug, r.getBoundingClientRect()); }); });
    });
    csBody.appendChild(more);
    // films load and play only while on screen
    if (CS.io) CS.io.disconnect();
    CS.io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !reduce && !App.storyOpen()) { if (!v.src) v.src = v.dataset.src; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else if (!v.paused) v.pause();
      });
    }, { root: caseEl, threshold: .4 });
    CS.vids.forEach(function (v) { CS.io.observe(v); });
    requestAnimationFrame(units);
    hero_();
  }

  // ---------- the hero: margins to full bleed; the header strip steps aside over it; back to the site colours at the footer ----------
  var SNAP = { anim: 0, lockUntil: 0, lastY: 0, dir: 0, idle: 0, lastT: 0, lastD: 0 };
  function heroWrap() { return CS.hero ? CS.hero.parentNode : null; }
  function heroTop() { var w = heroWrap(); return w ? w.offsetTop : 0; }
  function hero_() {
    if (!CS.hero) return;
    var vw = caseEl.clientWidth || innerWidth, s0 = 1 - 2 * 16 / vw;
    var y = caseEl.scrollTop, ht = heroTop(), p = reduce ? 1 : Math.min(1, Math.max(0, y / Math.max(1, ht)));
    p = p * p * (3 - 2 * p);
    heroWrap().style.setProperty("--s", (s0 + (1 - s0) * p).toFixed(4));
    var band = $(".cs-band", caseEl); if (band) band.classList.toggle("clear", y > ht - 60 && y < ht + heroWrap().offsetHeight - 50);
  }
  function snapTo(to) {
    var from = caseEl.scrollTop, t0 = performance.now(), ms = Math.min(900, 380 + Math.abs(to - from) * .6), id = ++SNAP.anim;
    SNAP.lockUntil = Infinity;
    (function step(t) {
      if (id !== SNAP.anim) return;
      var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      caseEl.scrollTop = from + (to - from) * e; SNAP.lastY = caseEl.scrollTop;
      if (k < 1) requestAnimationFrame(step); else { SNAP.anim = 0; SNAP.lockUntil = performance.now() + 1500; aimRefresh(); }
    })(t0);
  }
  var fine = matchMedia("(hover: hover) and (pointer: fine)");
  function snapOn() { return CS.hero && !reduce && App.view() === "case" && !App.storyOpen() && caseEl.clientWidth > 760; }
  caseEl.addEventListener("wheel", function (e) {
    if (!snapOn()) return;
    var now = performance.now(), y = caseEl.scrollTop, ht = heroTop();
    var d = Math.abs(e.deltaY), gap = now - SNAP.lastT; SNAP.lastT = now;
    if (SNAP.anim) { e.preventDefault(); SNAP.lastD = d; return; }
    if (now < SNAP.lockUntil) {
      var fresh = gap > 90 || d > SNAP.lastD * 1.3 + 2; SNAP.lastD = d;
      if (!fresh) { e.preventDefault(); return; }
      SNAP.lockUntil = 0;
    }
    if (Math.abs(e.deltaY) < 2) return;
    if (e.deltaY > 0 && y < ht - 2) { e.preventDefault(); snapTo(ht); }
    else if (e.deltaY < 0 && y > 2 && y <= ht + 2) { e.preventDefault(); snapTo(0); }
  }, { passive: false });
  function nextTop() { var w = heroWrap(), band = $(".cs-band", caseEl), bh = band ? band.offsetHeight : 44; return Math.min(caseEl.scrollHeight - caseEl.clientHeight, w.offsetTop + w.offsetHeight - bh); }
  function heroAim(x, y) {
    if (!snapOn()) return null;
    var r = CS.hero.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    var st = caseEl.scrollTop, ht = heroTop();
    if (st < ht - 2) return { lb: "↓", to: ht };
    var top = Math.max(r.top, 0), bot = Math.min(r.bottom, innerHeight);
    return y < (top + bot) / 2 ? { lb: "↑", to: st > ht + 2 ? ht : 0 } : { lb: "↓", to: nextTop() };
  }
  caseEl.addEventListener("click", function (e) {
    if (!fine.matches || !e.target.closest || !e.target.closest(".cs-hero") || e.target.closest("button, a")) return;
    var a = heroAim(e.clientX, e.clientY); if (a) snapTo(a.to);
  });
  var HP = { x: -1, y: -1, t: 0 };
  caseEl.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { HP.x = e.clientX; HP.y = e.clientY; } }, { passive: true });
  function aimRefresh() {
    if (HP.x < 0 || App.view() !== "case") return;
    var t = document.elementFromPoint(HP.x, HP.y);
    if (t) t.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: HP.x, clientY: HP.y, pointerType: "mouse" }));
  }
  App.cursorHooks.push(function (t, x, y) {
    if (App.view() !== "case" || !t.closest("#case")) { caseEl.classList.remove("hero-aim"); return null; }
    var a = t.closest(".cs-hero") ? heroAim(x, y) : null;
    caseEl.classList.toggle("hero-aim", !!a);
    if (a) return a.lb;
    if (t.closest(".cs-back")) return "All work";
    if (t.closest(".cs-next")) return "Next case";
    if (t.closest(".cs-watch")) return "Watch the story";
    if (t.closest(".ss-click .cs-m")) { var r = t.closest(".cs-m").getBoundingClientRect(); return x < r.left + r.width / 2 ? "←" : "→"; }
    var row = t.closest(".cs-row"); if (row) return row.dataset.k === "case" ? "View case study" : "Open story";
    return null;
  });
  caseEl.addEventListener("scroll", function () {
    if (!snapOn() || SNAP.anim || fine.matches) return;
    var y = caseEl.scrollTop; if (y !== SNAP.lastY) SNAP.dir = y > SNAP.lastY ? 1 : -1; SNAP.lastY = y;
    clearTimeout(SNAP.idle);
    SNAP.idle = setTimeout(function () {
      var y2 = caseEl.scrollTop, ht = heroTop();
      if (SNAP.anim || y2 <= 1 || y2 >= ht - 1 || !snapOn()) return;
      snapTo(SNAP.dir > 0 ? ht : 0);
    }, 140);
  }, { passive: true });
  caseEl.addEventListener("touchstart", function () { SNAP.anim = 0; SNAP.lockUntil = 0; clearTimeout(SNAP.idle); }, { passive: true });
  var tick = false;
  caseEl.addEventListener("scroll", function () {
    if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; hero_(); }); }
    clearTimeout(HP.t); HP.t = setTimeout(function () { if (!SNAP.anim) aimRefresh(); }, 120);
  }, { passive: true });
  addEventListener("resize", hero_);

  // ---------- elastic spacing: lines, fact columns and More rows ----------
  function splitP(p) {
    if (!p.offsetParent || p._splitW === p.clientWidth) return;
    var full = p._full != null ? p._full : (p._full = p.textContent);
    p.innerHTML = full.split(/\s+/).map(function (w) { return '<span style="white-space:nowrap">' + App.esc(w) + "</span>"; }).join(" ");
    var lines = [], top = null;
    [].forEach.call(p.children, function (sp) { if (sp.offsetTop !== top) { lines.push([]); top = sp.offsetTop; } lines[lines.length - 1].push(sp.textContent); });
    p.innerHTML = lines.map(function (l) { return '<span class="cs-ln">' + App.esc(l.join(" ")) + "</span>"; }).join("");
    p._splitW = p.clientWidth;
  }
  function units() {
    if (App.view() !== "case" && !caseEl.classList.contains("on")) { CS.units = []; return; }
    $$(".cs-head, .cs-t .ab-txt", csBody).forEach(splitP);
    var st = caseEl.scrollTop, at = caseEl.getBoundingClientRect().top, U = [];
    $$(".cs-ln, .cs-meta > div, .cs-more .line", csBody).forEach(function (u) { u.style.transform = ""; u.oy = 0; u._y = u.getBoundingClientRect().top - at + st; U.push(u); });
    CS.units = U;
  }
  var csSt = { last: 0, speed: 0, amount: 0, on: false }, rs = 0, raf = 0, lastT = 0;
  addEventListener("resize", function () { clearTimeout(rs); rs = setTimeout(function () { if (App.view() === "case") units(); }, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (App.view() === "case") { $$(".ab-txt, .cs-head", csBody).forEach(function (p) { p._splitW = null; }); units(); } });
  function loop(now) {
    raf = 0; if (App.view() !== "case") return;
    var dt = Math.max(8, Math.min(50, now - lastT)); lastT = now;
    stretch(dt); raf = requestAnimationFrame(loop);
  }
  function stretch(dt) {
    if (reduce || !CS.units.length) return;
    var st = caseEl.scrollTop, moved = Math.max(0, st - csSt.last); csSt.last = st;
    csSt.speed += (moved / dt - csSt.speed) * Math.min(1, dt / 100);
    var want = Math.pow(Math.max(0, Math.min(1, (csSt.speed - .4) / 1.4)), 1.8);
    csSt.amount += (want - csSt.amount) * Math.min(1, dt / (want > csSt.amount ? 120 : 300));
    if (csSt.amount < .002) csSt.amount = 0;
    if (!csSt.amount && !csSt.on) return;
    csSt.on = !!csSt.amount;
    var H = caseEl.clientHeight, edge = 100, span = Math.max(1, H - edge);
    CS.units.forEach(function (u) {
      var target = 0, y = u._y - st;
      if (csSt.amount && y > edge - 80 && y < H + 120) { var t = Math.max(0, Math.min(1, (y - edge) / span)); target = csSt.amount * 960 * t * t; }
      var r = Math.round(target * 2) / 2; if (r === (u.oy || 0)) return;
      u.oy = r; u.style.transform = r ? "translateY(" + r + "px)" : "";
    });
  }
  function stopVids() { CS.vids.forEach(function (v) { v.pause(); v.muted = true; }); }

  // ---------- in and out ----------
  function typeEl(e, from, to, ms, done) {
    var full = e._full != null ? e._full : (e._full = e.textContent), t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / ms), n = Math.round(full.length * (from + (to - from) * p));
      e.innerHTML = App.esc(full.slice(0, n)) + (p < 1 ? '<span class="ab-caret"></span>' : "");
      if (p < 1) requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  function enter() {
    caseEl.classList.remove("out");
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
    requestAnimationFrame(units);
    if (reduce) return;
    var h1 = $(".cs-title", csBody), figs = $$(".cs-hero .cs-m", csBody);
    caseEl.classList.add("entering"); figs.forEach(function (f) { f.classList.add("shut"); });
    var name = h1.textContent, ms = Math.min(520, 60 + name.length * 45);
    h1._full = name; h1.textContent = "";
    setTimeout(function () {
      typeEl(h1, 0, 1, ms, function () {
        figs.forEach(function (f) { f.classList.remove("shut"); });
        setTimeout(function () { caseEl.classList.remove("entering"); }, 380);
      });
    }, 260);
  }
  function leave() {
    stopVids();
    if (reduce) { caseEl.classList.add("out"); return 300; }
    var vh = innerHeight, ms = 360;
    caseEl.classList.add("leaving");
    $$(".cs-title, .cs-head, .cs-t .ab-txt", csBody).forEach(function (e) { var r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; typeEl(e, 1, 0, ms); });
    return ms + 120;
  }
  function open(slug) {
    if (!CASES[slug]) return;
    if (App.storyOpen()) App.mods.story.close(true);
    App.setCursor("");
    CS.slug = slug;
    App.setURL("case/" + slug + "/");
    if (App.view() === "case") {
      stopVids(); var ms = leave();
      setTimeout(function () { caseEl.classList.add("out"); }, ms - 100);
      setTimeout(function () { build(slug); caseEl.scrollTop = 0; caseEl.appendChild(footEl); caseEl.classList.remove("out"); requestAnimationFrame(App.footPush); enter(); }, ms + 200);
      return;
    }
    if (App.HELLO && App.HELLO.on) { CS.from = "abcd"; build(slug); caseEl.scrollTop = 0; App.helloOut("case"); return; }
    CS.from = App.view() || "abcd"; build(slug); caseEl.scrollTop = 0; App.navigate("case");
  }
  $(".cs-back", caseEl).addEventListener("click", function () {
    App.setURL("");
    App.navigate(CS.from && CS.from !== "case" && CS.from !== "hello" ? CS.from : "abcd");
  });
  // links to a case anywhere on the page open it here
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="' + B + 'case/"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    e.preventDefault(); open(a.getAttribute("href").slice((B + "case/").length).replace(/\/$/, ""));
  });

  App.mods["case"] = {
    prepare: function (slug, from) { CS.slug = slug; CS.from = from || "abcd"; build(slug); caseEl.scrollTop = 0; },
    open: open, enter: enter, leave: leave,
    after: function () { stopVids(); caseEl.classList.remove("hero-aim"); },
    pinnedBar: function () { return $(".cs-bar", caseEl); }
  };
})();
