/* About: every piece of text is cut into its lines, which type in, delete into the bar as they scroll up and type back
   on the way down. The "Less / More" slider swaps the words; at More a 💩 pops out of the dot. The background goes
   from orange to white as the box comes up, and to the site's own colour as the footer arrives. The mouse paints
   a pixel brush. The A B C D header types a word for each letter. */
(function () {
  "use strict";
  var App = window.App, SITE = App.data, reduce = App.reduce, $ = App.$, $$ = App.$$;
  var aboutEl = $("#about"), footEl = $(".foot"), filled = false;
  var AX = { line: 140, stagger: 10, max: 900 }, ZONE = 40;
  function pieces() { return $$(".tx", aboutEl).filter(function (e) { return !e.closest(".ab-bar"); }); }
  var unitList = [];
  function splitAll() { var any = false; pieces().forEach(function (e) { if (App.split(e)) any = true; }); measure(); return any; }
  function measure() {
    var st = aboutEl.scrollTop, at = aboutEl.getBoundingClientRect().top;
    unitList = [];
    pieces().forEach(function (e) { if (e.offsetParent && e._units) e._units.forEach(function (u) { unitList.push(u); u._y = u.getBoundingClientRect().top - at + st - (u.oy || 0); u._fixed = !!e.closest(".ab-box"); }); });
    unitList.sort(function (a, b) { return a._y - b._y; });
  }
  function onScreen() { var st = aboutEl.scrollTop, H = aboutEl.clientHeight; return unitList.filter(function (u) { var y = u._y - st; return y > -40 && y < H; }); }

  // ---------- the lists: what I do, and the works under each letter ----------
  function fill() {
    function row(box, a, type, name, P) {
      var r = document.createElement("div"); r.className = "ab-row tx";
      [a, type, name].forEach(function (t) { var s = document.createElement("span"); s.textContent = t; r.appendChild(s); });
      if (P) {
        r.dataset.p = P.slug; r.tabIndex = 0; r.setAttribute("role", "link"); r.setAttribute("aria-label", P.t + ", " + P.type);
        var open = function () { App.peek.hide(); App.openStory(P.slug, r.getBoundingClientRect()); };
        r.addEventListener("click", open);
        r.addEventListener("keydown", function (e) { if (e.key === "Enter") open(); });
        r.addEventListener("pointerenter", function (e) {
          if (e.pointerType !== "mouse") return; box.classList.add("dim"); r.classList.add("hot");
          var sm = App.smalls(P); App.peek.el.classList.remove("square"); App.peek.show(sm.length ? sm : P.exp ? [{ exp: P.exp }] : [{ name: P.t, kind: P.type }]);
        });
        r.addEventListener("pointerleave", function () { box.classList.remove("dim"); r.classList.remove("hot"); App.peek.hide(); });
      }
      box.appendChild(r);
    }
    $$(".ab-rows", aboutEl).forEach(function (box) {
      var K = box.dataset.kind;
      if (K === "S") {
        var G = "■●▲◆✶✳◐◖▼→#§¶※◎✕+⁂".split("");
        for (var gi = G.length - 1; gi > 0; gi--) { var gj = Math.floor(Math.random() * (gi + 1)), gt = G[gi]; G[gi] = G[gj]; G[gj] = gt; }
        SITE.services.forEach(function (n, i) { row(box, G[i], n, ""); });
        return;
      }
      App.stories.forEach(function (P) { if (P.l === K) row(box, /^[AEIOU]/i.test(P.type) ? "An" : "A", P.type, P.t, P); });
    });
    // the letters in the bar: hovering one types its word, clicking goes there
    var WORD = SITE.short, bar = $("#abAbcd"), m = document.createElement("canvas").getContext("2d");
    m.font = "14px 'General Sans', sans-serif";
    "ABCD".split("").forEach(function (L) {
      var sp = document.createElement("span"); sp.className = "tx"; sp.textContent = L; sp.style.width = (m.measureText(WORD[L]).width + 8) + "px"; bar.appendChild(sp);
      sp.setAttribute("role", "link"); sp.tabIndex = 0; sp.setAttribute("aria-label", SITE.letters[L]);
      var shown = L, want = L, t = 0;
      function step() { t = 0; if (shown === want) return; shown = want.indexOf(shown) === 0 ? want.slice(0, shown.length + 1) : shown.slice(0, -1); sp.firstChild.data = shown; t = setTimeout(step, 28); }
      function go(w) { want = w; if (!t) step(); }
      sp.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") go(WORD[L]); });
      sp.addEventListener("pointerleave", function () { go(L); });
      sp.addEventListener("click", function () { abScroll($("#ab-" + L.toLowerCase())); });
      sp.addEventListener("keydown", function (e) { if (e.key === "Enter") abScroll($("#ab-" + L.toLowerCase())); });
    });
    buildHd(m);
    $$(".ab-go", aboutEl).forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); abScroll($(a.getAttribute("href"))); }); });
    $$("a[data-case]", aboutEl).forEach(function (a) {
      a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); App.mods["case"].open(a.dataset.case); });
    });
    slider();
  }
  // ---------- the A B C D header: hover a letter and a word for it types in; the name drops to the first name ----------
  var HD_WORDS = {
    A: ["Art Directed", "Above The Fold", "Aesthetic", "Airy", "Atmospheric", "Alt Text Included", "Assembled By Hand", "Anti Template", "Actually Responsive", "Artful"],
    B: ["Business", "Bold", "Brisk", "Bright", "Breezy", "Bespoke", "Balanced", "Blazing", "Booked Solid", "Built Properly"],
    C: ["Commerce", "Clean", "Calm", "Crisp", "Considered", "Custom", "Checkout Ready", "Clickable", "Coded", "Curious"],
    D: ["Dining", "Delicious", "Direct", "Decent", "Deliberate", "Dependable", "Daily Specials", "Deep Fried", "Dessert First", "Dine In"]
  };
  var HD_WITH = { A: "A", B: "AB", C: "AC", D: "AD" };
  function buildHd(m) {
    var hd = $("#abHd"), hdL = {}, hdAct = null, base = SITE.short, full = SITE.site.name, first = SITE.site.first;
    function hdType(el, want, again) {
      el._want = want; if (again) el._shown = "";
      if (el._t) return;
      (function step() {
        el._t = 0; var sh = el._shown, w = el._want;
        if (sh === w) return;
        sh = w.indexOf(sh) === 0 ? w.slice(0, sh.length + 1) : sh.slice(0, -1);
        el._shown = sh; el.firstChild.data = sh || "​"; el._t = setTimeout(step, reduce ? 0 : 18);
      })();
    }
    function mk(text) { var sp = document.createElement("span"); sp.textContent = text; sp._shown = text; sp._want = text; hd.appendChild(sp); return sp; }
    "ABCD".split("").forEach(function (L) {
      var sp = hdL[L] = mk(L); sp.setAttribute("role", "link"); sp.setAttribute("aria-label", SITE.letters[L]);
      sp.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hdSet(L); });
      sp.addEventListener("click", function () { abScroll($("#ab-" + L.toLowerCase())); });
    });
    var sb = mk(full); sb.className = "ab-sb";
    sb.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hdSet("S"); });
    hd.addEventListener("pointerleave", function () { hdSet(null); });
    function hdSet(a) {
      if (a === hdAct && a !== null) return;
      var studio = a === "S"; hdAct = a;
      "ABCD".split("").forEach(function (L) {
        var sp = hdL[L];
        if (studio) hdType(sp, base[L], true);
        else if (!a) hdType(sp, L, sp._want !== L);
        else if (HD_WITH[a].indexOf(L) < 0) hdType(sp, "");
        else if (L === a) { var ws = HD_WORDS[L]; hdType(sp, ws[Math.random() * ws.length | 0], true); }
        else hdType(sp, L, true);
      });
      hdType(sb, a && !studio && a !== "A" ? first : full);
      requestAnimationFrame(hdUnder);
    }
    function hdUnder() {
      var kids = Array.prototype.slice.call(hd.children);
      kids.forEach(function (o) { o.classList.remove("under"); });
      if (!hdAct || hdAct === "S") return;
      var sp = hdL[hdAct]; m.font = hd.style.fontSize + " 'General Sans', sans-serif";
      var x0 = sp.getBoundingClientRect().left, end = x0 + m.measureText(sp._want).width + 12;
      kids.forEach(function (o) { var x = o.getBoundingClientRect().left; if (o !== sp && x > x0 && x < end) o.classList.add("under"); });
    }
    function hdFit() {
      var W = hd.clientWidth; if (!W) return;
      var narrow = innerWidth <= 760, F = narrow ? 44 : 64, g = .3;
      m.font = F + "px 'General Sans', sans-serif";
      var room = "ABCD".split("").map(function (L) { return m.measureText(narrow ? L : base[L]).width + g * F; });
      var sbw = m.measureText(full).width, words = room.reduce(function (a, b) { return a + b; }, 0);
      var minRoom = "ABCD".split("").reduce(function (a, L) { return a + m.measureText(L).width + g * F; }, 0);
      var f = F; if (minRoom + sbw > W) { f = F * W / (minRoom + sbw); room = room.map(function (r) { return r * f / F; }); words *= f / F; sbw *= f / F; }
      hd.style.fontSize = f + "px";
      var k = (W - sbw) / words;
      "ABCD".split("").forEach(function (L, i) { hdL[L].style.width = Math.max(room[i] * k, 0) + "px"; });
    }
    App.aboutHdFit = hdFit;
    hdFit(); addEventListener("resize", hdFit); if (document.fonts) document.fonts.ready.then(hdFit);
  }
  // ---------- the slider: free movement, a blur between steps, the dot glides to the nearest step on letting go ----------
  function slider() {
    var bs = $("#abBs"), blurEls = $$(".ab-top, .ab-sec .ab-body", aboutEl), glide = 0;
    function bsSet(v) {
      var lv = Math.round(v), d = Math.abs(v - lv);
      if (aboutEl.dataset.bs !== String(lv)) {
        aboutEl.dataset.bs = String(lv);
        pieces().forEach(function (e) { if (e.closest(".ab-top") || e.closest(".ab-body")) e._splitW = null; });
        splitAll();
        unitList.forEach(function (u) { if (!u._typing) { u.classList.remove("pre"); App.show(u, 1, false); } });
        if (App.footPush) App.footPush();
      }
      var bl = reduce ? 0 : Math.min(1, d * 2.2) * 8;
      blurEls.forEach(function (e) { e.style.filter = bl > .05 ? "blur(" + bl.toFixed(2) + "px)" : ""; e.style.opacity = bl > .05 ? String(1 - bl / 24) : ""; });
    }
    bs.addEventListener("input", function () { cancelAnimationFrame(glide); bsSet(+bs.value); poo(+bs.value); });
    var armed = true;
    function poo(v) {
      if (v < 2.85) { armed = true; return; }
      if (!armed || v < 2.97) return; armed = false;
      var r = bs.getBoundingClientRect(), x = r.left + r.width * (v / 3), y = r.top + r.height / 2;
      var e = document.createElement("span"); e.className = "ab-pop"; e.textContent = "💩"; e.setAttribute("aria-hidden", "true");
      e.style.left = x + "px"; e.style.top = y + "px"; document.body.appendChild(e);
      e.animate(reduce ? [{ opacity: 1 }, { opacity: 0 }] : [
        { transform: "translate(-50%, -50%) scale(.2) rotate(0deg)", opacity: 0 },
        { transform: "translate(-50%, -190%) scale(1.25) rotate(-14deg)", opacity: 1, offset: .22 },
        { transform: "translate(-50%, -150%) scale(.95) rotate(8deg)", opacity: 1, offset: .38 },
        { transform: "translate(-50%, -165%) scale(1.05) rotate(-4deg)", opacity: 1, offset: .52 },
        { transform: "translate(-50%, -160%) scale(1) rotate(0deg)", opacity: 1, offset: .8 },
        { transform: "translate(-50%, -240%) scale(.8) rotate(0deg)", opacity: 0 }
      ], { duration: 1600, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "forwards" }).onfinish = function () { e.remove(); };
    }
    bs.addEventListener("change", function () {
      var from = +bs.value, to = Math.round(from), t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / 260), e = 1 - Math.pow(1 - k, 3), v = from + (to - from) * e;
        bs.value = v; bsSet(v); if (k < 1) glide = requestAnimationFrame(step);
      })(t0);
    });
  }
  function abScroll(t) {
    if (!t) return;
    var at = aboutEl.getBoundingClientRect().top, bar = $(".ab-bar").getBoundingClientRect().bottom - at;
    var y = aboutEl.scrollTop + t.getBoundingClientRect().top - at - (bar + ZONE + 24);
    aboutEl.scrollTo({ top: Math.max(0, y), behavior: reduce ? "auto" : "smooth" });
  }
  // the address follows the reading (/about/#rates)
  var ANCHOR = { contact: "ab-contact", "working-with-me": "ab-work", rates: "ab-rates", questions: "ab-questions", abcd: "ab-abcd", art: "ab-a", business: "ab-b", commerce: "ab-c", dining: "ab-d" };
  var hashT = 0;
  function abHash() {
    if (App.view() !== "about" || App.storyOpen() || !/\/about\/?$/.test(location.pathname) || !history.replaceState) return;
    var cur = "";
    if (aboutEl.scrollTop > 40) Object.keys(ANCHOR).forEach(function (k) { var e = document.getElementById(ANCHOR[k]); if (e && e.offsetParent && e.getBoundingClientRect().top < innerHeight * .35) cur = k; });
    if (location.hash.slice(1) !== cur) history.replaceState(null, "", location.pathname + location.search + (cur ? "#" + cur : ""));
  }
  // ---------- colours: orange at the top, white as the box comes up, the site's own as the footer arrives ----------
  function hex(h) { h = (h || "").trim(); var m = h.match(/\d+(\.\d+)?/g); if (/^rgb/.test(h) && m) return m.slice(0, 3).map(Number); h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) || 0; }); }
  function mix(a, b, p) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * p); }); }
  function ramp(el, span) { if (!el) return 0; var t = el.getBoundingClientRect().top, p = Math.min(1, Math.max(0, (innerHeight - t) / span)); return p * p * (3 - 2 * p); }
  var ACC = [235, 94, 40], WHITE = [255, 255, 255], INK = [37, 36, 34], boxEl = $(".ab-box", aboutEl);
  function colours() {
    var st = document.body.style, on = document.body.dataset.view === "about";
    if (!on) { ["--bg", "--fg", "--muted", "--rule"].forEach(function (k) { st.removeProperty(k); }); document.body.classList.remove("ab-live"); return; }
    var rs = getComputedStyle(document.documentElement), base = hex(rs.getPropertyValue("--bg")), baseFg = hex(rs.getPropertyValue("--fg"));
    var p = ramp(boxEl, innerHeight * 1.4), f = footEl.parentNode === aboutEl ? ramp(footEl, Math.max(innerHeight * .5, Math.min(innerHeight * 1.4, footEl.offsetHeight - 8))) : 0;
    var ff = Math.min(1, Math.max(0, (f - .4) / .2)), bg = mix(mix(ACC, WHITE, p), base, f), fg = mix(INK, baseFg, ff * ff * (3 - 2 * ff));
    st.setProperty("--bg", "rgb(" + bg + ")"); st.setProperty("--fg", "rgb(" + fg + ")");
    st.setProperty("--muted", "rgba(" + fg + ", .55)"); st.setProperty("--rule", "rgba(" + fg + ", .2)");
  }
  App.aboutColours = colours;
  var colT = false, delT = false;
  aboutEl.addEventListener("scroll", function () {
    document.body.classList.add("ab-live");
    if (!colT) { colT = true; requestAnimationFrame(function () { colT = false; colours(); }); }
    if (!delT) { delT = true; requestAnimationFrame(scrollDelete); }
    clearTimeout(hashT); hashT = setTimeout(abHash, 250);
  }, { passive: true });

  // ---------- typing in, deleting out ----------
  var token = 0, io = null;
  function typeIn(u, delay) {
    if (u._typing) return; u._typing = true;
    var tok = token, dur = Math.max(AX.line, Math.min(380, u._total * 3)), t0 = 0;
    App.show(u, 0, false); u.classList.remove("pre");
    setTimeout(function () {
      (function step(now) {
        if (tok !== token) return;
        if (!t0) t0 = now;
        var p = Math.min(1, (now - t0) / dur);
        App.show(u, p, p < 1);
        if (p < 1 && App.view() === "about") requestAnimationFrame(step); else { App.show(u, 1, false); u._typing = false; }
      })(performance.now());
    }, delay);
  }
  function scrollDelete() {
    delT = false;
    if (App.view() !== "about" || reduce || aboutEl.classList.contains("out")) return;
    var st = aboutEl.scrollTop, at = aboutEl.getBoundingClientRect().top, edge = $(".ab-bar").getBoundingClientRect().bottom + 2 - at;
    unitList.forEach(function (u) {
      if (u._typing || u.classList.contains("pre") || u._fixed) return;
      var y = u._y - st + (u.oy || 0);
      if (y > edge + ZONE + 4 && !u._del) return;
      var p = Math.max(0, Math.min(1, (edge + ZONE - y) / ZONE));
      if (p === 0 && !u._del) return;
      App.show(u, 1 - p, p > 0 && p < 1); u._del = p > 0;
    });
  }
  function enter() {
    if (!filled) { filled = true; fill(); }
    token++;
    aboutEl.scrollTop = 0; aboutEl.classList.remove("out"); footEl.style.opacity = ""; footEl.style.transition = "";
    colours();
    pieces().forEach(function (e) { e._splitW = null; });
    var tok0 = token;
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { requestAnimationFrame(function () {
      if (tok0 !== token || App.view() !== "about") return;
      if (App.aboutHdFit) App.aboutHdFit();
      splitAll();
      unitList.forEach(function (u) { App.show(u, 1, false); u._typing = false; u.classList.remove("pre"); });
      if (reduce) return;
      aboutEl.classList.add("pre-media");
      onScreen().forEach(function (u, i) { u.classList.add("pre"); typeIn(u, Math.min(i, 40) * 22); });
      setTimeout(function () { aboutEl.classList.remove("pre-media"); }, 450);
      if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(stretchLoop); }
      App.headSweep && App.headSweep(App.$$(".ab-bar > *"), 120);
    }); });
    if (location.hash && /\/about\/?$/.test(location.pathname)) {
      var k = location.hash.slice(1), id = ANCHOR[k];
      if (id) setTimeout(function () { abScroll(document.getElementById(id)); }, 600);
    }
  }
  function leave() {
    if (io) io.disconnect();
    token++;
    var list = onScreen().filter(function (u) { return !u.classList.contains("pre") && u._frac > 0; });
    list.forEach(function (u) { u._typing = false; u._from = u._frac == null ? 1 : u._frac; });
    var n = list.length, stag = n > 1 ? Math.min(AX.stagger, Math.max(0, (AX.max - AX.line) / (n - 1))) : 0, t0 = performance.now();
    aboutEl.classList.add("out"); footEl.style.transition = "opacity .3s"; footEl.style.opacity = "0";
    (function step() {
      var t = performance.now() - t0, done = true;
      list.forEach(function (u, i) {
        var p = Math.max(0, Math.min(1, (t - i * stag) / AX.line)); if (p < 1) done = false;
        if (p <= 0) return;
        App.show(u, Math.min(u._from, 1 - p), p < 1 && u._from > 0);
      });
      if (!done && App.view() === "about") requestAnimationFrame(step);
    })();
    return AX.line + stag * Math.max(0, n - 1) + 80;
  }
  var rsz = 0;
  addEventListener("resize", function () { clearTimeout(rsz); rsz = setTimeout(function () { if (App.view() === "about") { pieces().forEach(function (e) { e._splitW = null; }); splitAll(); unitList.forEach(function (u) { if (!u._typing) App.show(u, 1, false); }); } }, 200); });

  // ---------- elastic spacing ----------
  var abSt = { last: 0, speed: 0, amount: 0, on: false }, raf = 0, lastT = 0, tch = matchMedia("(hover: none) and (pointer: coarse)");
  function stretchLoop(now) {
    raf = 0; if (App.view() !== "about") return;
    var dt = Math.max(8, Math.min(50, now - lastT)); lastT = now;
    stretch(dt);
    raf = requestAnimationFrame(stretchLoop);
  }
  function stretch(dt) {
    if (reduce) return;
    var touch = tch.matches, st = aboutEl.scrollTop, moved = Math.max(0, st - abSt.last); abSt.last = st;
    abSt.speed += (moved / dt - abSt.speed) * Math.min(1, dt / (touch ? 180 : 100));
    var want = Math.pow(Math.max(0, Math.min(1, (abSt.speed - .4) / 1.4)), 1.8);
    abSt.amount += (want - abSt.amount) * Math.min(1, dt / (want > abSt.amount ? (touch ? 200 : 120) : (touch ? 450 : 300)));
    if (abSt.amount < .002) abSt.amount = 0;
    if (!abSt.amount && !abSt.on) return;
    var ending = abSt.on && !abSt.amount; abSt.on = !!abSt.amount;
    var H = aboutEl.clientHeight, edge = 100, span = Math.max(1, H - edge);
    unitList.forEach(function (u) {
      if (u._fixed) return;
      var target = 0, y = u._y - st;
      if (touch && abSt.on && !u._lay && y > -H * .5 && y < H * 1.5) { u._lay = true; u.style.willChange = "transform"; }
      if (abSt.amount && y > edge - 80 && y < H + 120) { var t = Math.max(0, Math.min(1, (y - edge) / span)); target = abSt.amount * 960 * t * t; }
      var r = touch ? Math.round(target * 4) / 4 : Math.round(target * 2) / 2;
      if (r !== (u.oy || 0)) { u.oy = r; u.style.transform = !r ? "" : touch ? "translate3d(0," + r + "px,0)" : "translateY(" + r + "px)"; }
      if (ending && u._lay) { u._lay = false; u.style.willChange = ""; }
    });
  }

  // ---------- the pixel brush: whole cells, white in the middle, orange at the edges ----------
  (function () {
    var cv = $(".ab-trail", aboutEl); if (!cv) return;
    var cx = cv.getContext("2d"), dpr = 1, SZ = 14, LIFE = 1300, cells = new Map(), last = null, speed = 0, rf = 0;
    function size() { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
    size(); addEventListener("resize", size);
    function stamp(x, y, R, t) {
      var cxg = x / SZ, cyg = y / SZ, r = Math.ceil(R);
      for (var gy = Math.floor(cyg) - r; gy <= Math.floor(cyg) + r; gy++)
        for (var gx = Math.floor(cxg) - r; gx <= Math.floor(cxg) + r; gx++) {
          var d = Math.hypot(gx + .5 - cxg, gy + .5 - cyg); if (d > R) continue;
          var st = 1 - d / (R + .5), k = gx + "," + gy, c = cells.get(k);
          if (!c) cells.set(k, { x: gx * SZ, y: gy * SZ, s: st, t: t });
          else { c.s = Math.max(c.s * Math.max(0, 1 - (t - c.t) / LIFE), st); c.t = t; }
        }
    }
    function draw() {
      var t = performance.now();
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
      cells.forEach(function (c, k) {
        var life = LIFE * (.25 + .75 * c.s), age = t - c.t;
        if (age > life) { cells.delete(k); return; }
        cx.fillStyle = c.s * (1 - age / life) > .32 ? "#ffffff" : "#EB5E28";
        cx.fillRect(c.x + .5, c.y + .5, SZ - 1, SZ - 1);
      });
      rf = cells.size ? requestAnimationFrame(draw) : 0;
    }
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || App.view() !== "about" || reduce || aboutEl.classList.contains("out") || App.storyOpen()) { last = null; return; }
      var t = performance.now(), x = e.clientX, y = e.clientY;
      if (last) {
        var dx = x - last.x, dy = y - last.y, dist = Math.hypot(dx, dy);
        speed += (dist / Math.max(8, t - last.t) - speed) * .2;
        var R = Math.max(.7, 5 - speed * 2.2), steps = Math.max(1, Math.ceil(dist / (SZ * .5)));
        for (var i = 1; i <= steps; i++) stamp(last.x + dx * i / steps, last.y + dy * i / steps, R, t);
      } else stamp(x, y, 4, t);
      last = { x: x, y: y, t: t };
      if (!rf) rf = requestAnimationFrame(draw);
    }, { passive: true });
  })();

  App.mods.about = {
    enter: enter, leave: leave,
    after: function () { token++; colours(); App.peek.hide(); },
    pinnedBar: function () { return $(".ab-bar"); }
  };
})();
