/* The story viewer: a work as a 9:16 story over the page it opened from. Slides step with a tap on either half, a drag or
   a swipe; the stories above and below show as smaller cards; the info drawer slides up from the bottom; each story has
   its own address, /story/<slug>/. Autoplay as on Instagram: 10 s a slide, a video to its end, then the next story. */
(function () {
  "use strict";
  var App = window.App, SITE = App.data, B = SITE.base, reduce = App.reduce, $ = App.$;
  var lb = $("#lb"), lbBack = $("#lbBack"), lbStage = $("#lbStage"), lbFrame = $("#lbFrame"), lbStrip = $("#lbStrip"), lbBars = $("#lbBars");
  var lbFsB = $("#lbFs"), lbX = $("#lbX"), lbUi = $("#lbUi"), lbSnd = $("#lbSnd"), lbLink = $("#lbLink"), lbI = $("#lbI");
  var lbDrawer = $("#lbDrawer"), lbDr = $("#lbDr"), grab = $("#lbGrab"), lbNbPrev = $("#lbPrev"), lbNbNext = $("#lbNext");
  var S = App.stories, live = $("#srLive");
  var lbM = document.createElement("div"); lbM.className = "lb-m"; lbStrip.appendChild(lbM);
  var LB = { open: false, pi: 0, si: 0, sl: [], order: null, prog: 0, media: null, lab: null, muted: true, info: false, drawn: -1, playing: false, ready: true, hold: false, drag: false };
  var LBN = { s: .88, gap: 44, d: 0 };
  var lastPointer = 0; addEventListener("pointerdown", function () { lastPointer = performance.now(); }, true);
  var lastKey = -1e9; addEventListener("keydown", function () { lastKey = performance.now(); }, true);

  [lbNbPrev, lbNbNext].forEach(function (n, i) { n.addEventListener("click", function () { lbProject(i ? 1 : -1); }); });
  [lbUi, lbDrawer].forEach(function (n) { ["pointerdown", "pointerup"].forEach(function (t) { n.addEventListener(t, function (e) { e.stopPropagation(); }); }); });

  function caseURL(P) { return P.case ? B + "case/" + P.slug + "/" : ""; }
  function mainLink(P) {
    if (P.case) return ["Read the case ↗", caseURL(P)];
    if (P.group === "experiment") return ["Try it in the Lab ↗", P.url];
    return P.url ? ["Visit the site ↗", P.url] : null;
  }
  function allLinks(P) {
    var out = [];
    if (P.url && P.group !== "experiment") out.push([P.group === "live" ? "Visit the site ↗" : "See the concept ↗", P.url]);
    if (P.case) out.push(["Read the case ↗", caseURL(P)]);
    if (P.group === "experiment") out.push(["Try it in the Lab ↗", P.url]);
    return out;
  }
  function isOut(h) { return /^https?:/.test(h); }
  function follow(a, href) {
    if (isOut(href)) { a.target = "_blank"; a.rel = "noopener"; return; }
    a.removeAttribute("target"); a.removeAttribute("rel");
  }
  // a case link opens the case in place: the story closes, the List plays its exit, the case comes in
  function caseClick(e) {
    var a = e.currentTarget, h = a.getAttribute("href") || "";
    if (h.indexOf(B + "case/") !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); var slug = h.slice((B + "case/").length).replace(/\/$/, "");
    closeStory(true); App.mods["case"].open(slug);
  }
  lbLink.addEventListener("click", caseClick);

  // sound: the films are silent screen recordings, so the button only shows for a video that has a track
  function lbSound() {
    var Sl = LB.sl[LB.si], has = Sl && Sl.k === "video" && !!Sl.snd;
    lbSnd.hidden = false; lbSnd.style.visibility = has ? "" : "hidden";
    lbSnd.setAttribute("aria-pressed", String(!LB.muted)); lbSnd.setAttribute("aria-label", LB.muted ? "Sound on" : "Sound off");
    var v = LB.media; if (!v) return;
    v.muted = LB.muted || !has;
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () { if (!v.muted) { v.muted = true; LB.muted = true; lbSound(); } });
  }
  lbSnd.addEventListener("click", function () { LB.muted = !LB.muted; lbSound(); });

  // the drawer: client, name and type, tags, the text, links and details
  function lbFillDrawer(P) {
    if (LB.drawn === P.i) return; LB.drawn = P.i;
    lbDr.innerHTML = ""; lbDrawer.scrollTop = 0;
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; (parent || lbDr).appendChild(e); return e; }
    var c = add("p"); add("span", "k", "Client", c); c.appendChild(document.createElement("br")); c.appendChild(document.createTextNode(P.client));
    add("h3", "", P.t + ", " + P.type);
    var tgs = add("div", "tags"); P.tags.forEach(function (w) { add("span", "", w, tgs); });
    var tx = add("div", "tx"); P.info.forEach(function (t) { add("p", "", t, tx); });
    var links = allLinks(P);
    if (links.length) { var lk = add("div", "links"); links.forEach(function (L) { var a = add("a", "lb-pill", L[0], lk); a.href = L[1]; follow(a, L[1]); a.addEventListener("click", caseClick); }); }
    var rows = [["Status", P.group === "live" ? "Live website" : P.group === "concept" ? "Concept" : "Code experiment"], ["Year", P.year]];
    if (P.ind) rows.splice(1, 0, ["Industry", P.ind]);
    rows.push(["Index", P.l + ", " + SITE.letters[P.l]]);
    var box = add("div", "cr"); add("p", "k", "Details:", box); var list = add("div", "", null, box);
    rows.forEach(function (r) { var p = add("p", "", null, list); add("span", "k", r[0] + ":", p); p.appendChild(document.createElement("br")); p.appendChild(document.createTextNode(r[1])); });
  }
  function lbOpenInfo(on) {
    LB.info = on; lbDrawer.style.transform = ""; lbDrawer.style.transition = ""; lbFrame.classList.toggle("open", on);
    lbI.setAttribute("aria-expanded", String(on)); lbDrawer.setAttribute("aria-hidden", String(!on));
    if (on) { lbFillDrawer(S[LB.pi]); lbDrawer.setAttribute("tabindex", "-1"); lbDrawer.focus({ preventScroll: true }); }
    else if (document.activeElement && lbDrawer.contains(document.activeElement)) lbI.focus({ preventScroll: true });
  }
  lbI.addEventListener("click", function () { lbOpenInfo(true); });
  var gy = null;
  grab.addEventListener("pointerdown", function (e) { gy = { y: e.clientY, d: 0 }; grab.setPointerCapture(e.pointerId); lbDrawer.style.transition = "none"; });
  grab.addEventListener("pointermove", function (e) { if (!gy) return; gy.d = Math.max(0, e.clientY - gy.y); lbDrawer.style.transform = "translateY(" + gy.d + "px)"; });
  function grabEnd() { if (!gy) return; var d = gy.d; gy = null; lbDrawer.style.transition = ""; if (d > 70) lbOpenInfo(false); else lbDrawer.style.transform = ""; }
  grab.addEventListener("pointerup", grabEnd); grab.addEventListener("pointercancel", grabEnd);

  function lbSize() {
    var narrow = innerWidth < 760;
    var h = narrow ? Math.min(innerHeight * .72, (innerWidth - 64) * 16 / 9) : Math.min(innerHeight * .7, 820);
    if (lb.classList.contains("full")) h = Math.min(innerHeight, innerWidth * 16 / 9);
    var w = h * 9 / 16;
    lb.style.setProperty("--fw", w + "px"); lb.style.setProperty("--fh", h + "px"); lb.style.setProperty("--ts", (w / 1080).toFixed(5));
    var ih = lbI.offsetHeight || 34;
    lb.style.setProperty("--ft-b", ((8 + ih / 2) * 1080 / w - 14.5).toFixed(1) + "px");
    lb.style.setProperty("--ft-up", ((8 + ih + 8) * 1080 / w).toFixed(1) + "px");
    lb.style.setProperty("--nbs", LBN.s); lb.style.setProperty("--nbg", LBN.gap + "px");
    LBN.d = h / 2 + LBN.gap + h * LBN.s / 2;
    if (LB.lab && LB.lab.resize) LB.lab.resize();
  }
  // the neighbours: the story's first picture, its experiment's still, or a bare card
  function fillNb(n, P) {
    n.innerHTML = ""; n.setAttribute("aria-label", P.t);
    if (P.coverS) { var im = document.createElement("img"); im.alt = ""; im.src = P.coverS; n.appendChild(im); }
    else if (P.exp && window.LabKit) { var cv = document.createElement("canvas"); cv.width = 270; cv.height = 480; n.appendChild(cv); try { LabKit.poster(P.exp, cv); } catch (e) {} }
    else { var sl = textSlide(P); n.appendChild(sl); sl.style.transform = "scale(calc(var(--ts) * var(--nbs)))"; }
  }
  function lbShift(dir) {
    if (reduce || !LB.open) return;
    var ease = "cubic-bezier(.2, .8, .2, 1)", dur = 520;
    lbStage.animate([{ transform: "translateY(" + dir * LBN.d + "px)" }, { transform: "none" }], { duration: dur, easing: ease });
    lbFrame.animate([{ transform: "scale(" + LBN.s + ")", opacity: .5 }, { transform: "none", opacity: 1 }], { duration: dur, easing: ease });
    (dir > 0 ? lbNbPrev : lbNbNext).animate([{ transform: "scale(" + 1 / LBN.s + ")", opacity: 1 }, { transform: "none", opacity: .5 }], { duration: dur, easing: ease });
    (dir > 0 ? lbNbNext : lbNbPrev).animate([{ opacity: 0 }, { opacity: .5 }], { duration: dur, delay: 120, easing: "ease", fill: "backwards" });
  }
  var MARK = '<svg viewBox="0 0 148 80" aria-hidden="true"><path d="M3 40a37 37 0 0 1 74 0Z"/><path d="M71 40a37 37 0 0 0 74 0Z"/></svg>';
  function textSlide(P) {
    var sl = document.createElement("div"); sl.className = "slide";
    sl.innerHTML = '<div class="in"><div class="hd"><span class="wm">' + App.esc(SITE.site.wordmark) + '</span></div><div class="body"></div><div class="ft"><span></span><span></span>' + MARK + "</div></div>";
    var body = sl.querySelector(".body");
    P.text.forEach(function (t) { var p = document.createElement("p"); p.textContent = t; body.appendChild(p); });
    var ft = sl.querySelectorAll(".ft span"); ft[0].textContent = P.type; ft[1].textContent = "■ " + (P.group === "live" ? "Live, " : P.group === "concept" ? "Concept, " : "") + P.year;
    return sl;
  }
  // a live experiment: only the square in the middle reaches it; four covers round it keep the taps for the story
  function labSlide(Sl, host) {
    var box = document.createElement("div"); box.className = "lab-live"; host.appendChild(box);
    if (window.LabKit) { try { LB.lab = LabKit.mount(Sl.exp, box, { story: true }); } catch (e) { LB.lab = null; } }
    var h = document.createElement("div"), w = 56; h.className = "lb-hole"; h.innerHTML = "<i></i><i></i><i></i><i></i>";
    var c = h.children, side = (100 - w) / 2;
    c[0].style.cssText = "left:0;right:0;top:0;bottom:calc(50% + " + (w / 2) + "cqw)";
    c[1].style.cssText = "left:0;right:0;bottom:0;top:calc(50% + " + (w / 2) + "cqw)";
    c[2].style.cssText = "left:0;width:" + side + "%;top:0;bottom:0";
    c[3].style.cssText = "right:0;width:" + side + "%;top:0;bottom:0";
    host.appendChild(h);
    box.addEventListener("pointerenter", function () { LB.hold = true; });
    box.addEventListener("pointerleave", function () { LB.hold = false; });
    box.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    box.addEventListener("pointerup", function (e) { e.stopPropagation(); });
  }
  var VCACHE = [];
  function lbVid(src) {
    for (var i = 0; i < VCACHE.length; i++) if (VCACHE[i].dataset.vsrc === src) return VCACHE[i];
    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.loop = true; v.preload = "auto"; v.dataset.vsrc = src; v.src = src;
    VCACHE.push(v); if (VCACHE.length > 4) { var old = VCACHE.shift(); if (old !== LB.media) { old.removeAttribute("src"); old.load(); } }
    return v;
  }
  var PRE = {};
  function lbPreload() {
    var N = S[lbPi(1)], want = [];
    for (var k = 1; k <= 2; k++) if (LB.si + k < LB.sl.length) want.push(LB.sl[LB.si + k]);
    want.push(N.slides[0]); if (N.slides[1]) want.push(N.slides[1]);
    want.forEach(function (Sl) {
      if (Sl.k === "img" && !PRE[Sl.src]) { var im = new Image(); im.decoding = "async"; im.src = Sl.src; PRE[Sl.src] = im; }
      else if (Sl.k === "video") lbVid(Sl.src);
    });
  }
  function stopLab() { if (LB.lab && LB.lab.stop) { try { LB.lab.stop(); } catch (e) {} } LB.lab = null; }
  function lbRender() {
    var P = S[LB.pi], Sl = LB.sl[LB.si];
    storyURL();
    if (LB.media) { LB.media.pause(); LB.media.muted = true; }
    stopLab(); lbM.innerHTML = "";
    LB.media = null; LB.prog = 0; LB.vt = null; LB.hold = false;
    var el = null;
    LB.ready = true; clearTimeout(LB.waitT); lbFrame.classList.remove("wait");
    if (Sl.k === "text") { el = textSlide(P); lbM.appendChild(el); }
    else if (Sl.k === "lab") labSlide(Sl, lbM);
    else {
      el = Sl.k === "video" ? lbVid(Sl.src) : document.createElement("img");
      if (Sl.k === "video") { el.poster = Sl.poster; try { el.currentTime = 0; } catch (e) {} LB.media = el; }
      else { el.alt = ""; el.decoding = "async"; el.src = Sl.src; }
      var ph = document.createElement("img"); ph.alt = ""; ph.src = Sl.k === "video" ? Sl.poster : Sl.sm || Sl.src; lbM.appendChild(ph);
      el.classList.add("lb-full");
      var done = function () { if (Sl.k === "video" && LB.media !== el) return; el.classList.add("in"); LB.ready = true; clearTimeout(LB.waitT); lbFrame.classList.remove("wait"); };
      var isIn = Sl.k === "video" ? el.readyState >= 3 : el.complete && el.naturalWidth;
      if (isIn) el.classList.add("in");
      else {
        LB.ready = Sl.k === "video";
        el.addEventListener(Sl.k === "video" ? "canplay" : "load", done, { once: true });
        el.addEventListener("error", function () { LB.ready = true; lbFrame.classList.remove("wait"); }, { once: true });
        LB.waitT = setTimeout(function () { lbFrame.classList.add("wait"); }, 250);
      }
      lbM.appendChild(el);
      if (Sl.k === "video") { var pr = el.play(); if (pr && pr.catch) pr.catch(function () {}); }
    }
    lbPreload(); lbSound();
    var L = mainLink(P);
    lbLink.hidden = !L; if (L) { lbLink.textContent = L[0]; lbLink.href = L[1]; follow(lbLink, L[1]); }
    lbFrame.classList.toggle("lift", !!L && Sl.k === "text");
    lbI.hidden = false;
    fillNb(lbNbPrev, S[lbPi(-1)]); fillNb(lbNbNext, S[lbPi(1)]);
    lbNbPrev.setAttribute("aria-label", "Previous: " + S[lbPi(-1)].t); lbNbNext.setAttribute("aria-label", "Next: " + S[lbPi(1)].t);
    if (LB.info) lbFillDrawer(P);
    lbBars.innerHTML = ""; LB.sl.forEach(function (_, k) { var i = document.createElement("i"); i.style.setProperty("--p", k < LB.si ? 1 : 0); if (k === LB.si) i.className = "now"; lbBars.appendChild(i); });
    lb.setAttribute("aria-label", P.t + ", " + P.type + ". Slide " + (LB.si + 1) + " of " + LB.sl.length);
    if (live) live.textContent = P.t + ", slide " + (LB.si + 1) + " of " + LB.sl.length;
  }
  var SLIDE_EASE = "cubic-bezier(.2, .8, .2, 1)", SLIDE_MS = 420;
  function lbLayer(cls) { var d = document.createElement("div"); d.className = "lb-m " + cls; d.setAttribute("aria-hidden", "true"); lbStrip.insertBefore(d, lbM.nextSibling); return d; }
  function lbClearLayers() { Array.prototype.forEach.call(lbFrame.querySelectorAll(".lb-ghost, .lb-peek"), function (n) { n.remove(); }); lbM.style.transition = ""; lbM.style.transform = ""; }
  function lbStep(dir, from) {
    var len = LB.sl.length, W = lbFrame.clientWidth, anim = !reduce && LB.open && len > 1 && W > 0, ghost = null;
    lbClearLayers();
    if (anim) { stopLab(); ghost = lbLayer("lb-ghost"); while (lbM.firstChild) ghost.appendChild(lbM.firstChild); }
    LB.si = (LB.si + dir + len) % len; lbRender();
    if (!anim) return;
    var x0 = from || 0, ms = SLIDE_MS * Math.max(.45, 1 - Math.abs(x0) / W);
    lbM.style.transition = "none";
    lbM.animate([{ transform: "translateX(" + (dir * W + x0) + "px)" }, { transform: "none" }], { duration: ms, easing: SLIDE_EASE });
    ghost.animate([{ transform: "translateX(" + x0 + "px)" }, { transform: "translateX(" + (-dir * W) + "px)" }], { duration: ms, easing: SLIDE_EASE, fill: "forwards" })
      .onfinish = function () { if (ghost.parentNode) { ghost.remove(); lbM.style.transition = ""; } };
  }
  function lbProject(dir, toEnd) {
    lbClearLayers();
    var n = lbPi(dir);
    LB.pi = n; LB.sl = S[n].slides; LB.si = toEnd ? LB.sl.length - 1 : 0; lbOpenInfo(false); lbRender(); lbShift(dir);
  }
  function storyURL() { if (LB.open) App.setURL("story/" + S[LB.pi].slug + "/"); }
  // opened on a picture (from the Grid or the 3D view): that picture first, then the text, then the rest
  function lbOrder(P, si) {
    var Sl = P.slides[si], rest = P.slides.filter(function (s) { return s.k !== "text"; }), j = rest.indexOf(Sl);
    if (!Sl || Sl.k === "text" || j <= 0 || rest.length === P.slides.length) return P.slides;
    var out = rest.slice(j).concat(rest.slice(0, j)); out.splice(1, 0, { k: "text" });
    return out;
  }
  // up and down go through the stories in the order of the view they came from
  function lbViewOrder(pi) {
    var v = App.view(), seq = [];
    if (v === "abcd" && App.mods.list && App.mods.list.order) seq = App.mods.list.order();
    else if ((v === "grid" || v === "sphere") && window.Stage && Stage.order) { try { seq = Stage.order() || []; } catch (e) { seq = []; } }
    else if (v === "about") seq = App.$$(".ab-row[data-p]").map(function (r) { return r.dataset.p; });
    seq = seq.map(function (s) { return typeof s === "number" ? s : App.bySlug[s] ? App.bySlug[s].i : -1; }).filter(function (i) { return i >= 0; });
    var k = seq.indexOf(pi); if (k < 0) return null;
    seq = seq.slice(k).concat(seq.slice(0, k));
    var out = []; seq.forEach(function (i) { if (out.indexOf(i) < 0) out.push(i); });
    return out.length > 1 ? out : null;
  }
  function lbPi(d) {
    var o = LB.order, k = o ? o.indexOf(LB.pi) : -1;
    if (k < 0) return (LB.pi + d + S.length) % S.length;
    return o[(k + d + o.length) % o.length];
  }
  var opener = null, viaKey = false;
  function openStory(slug, rect, si) {
    var P = App.bySlug[slug]; if (!P) return;
    LB.order = lbViewOrder(P.i);
    if (!LB.open) { LB.back = /\/story\//.test(location.pathname) ? B + location.search : location.pathname + location.search; opener = document.activeElement; }
    LB.pi = P.i; LB.sl = lbOrder(P, si || 0); LB.si = 0; LB.open = true; LB.playing = true; viaKey = performance.now() - lastPointer > 400;
    LB.info = false; lbFrame.classList.remove("open"); lbI.setAttribute("aria-expanded", "false"); lbDrawer.setAttribute("aria-hidden", "true");
    var peek = App.peek.el, origin = peek.classList.contains("on") ? peek.getBoundingClientRect() : rect || null;
    App.peek.hide();
    if (window.Stage && Stage.pause && (App.view() === "grid" || App.view() === "sphere")) Stage.pause();
    document.body.classList.add("lb-on");
    lbSize(); lbRender(); App.setCursor("");
    lb.classList.add("on"); lb.removeAttribute("aria-hidden");
    if (!reduce && origin && origin.width) {
      var f = lbFrame.getBoundingClientRect(), o = origin, sc = Math.max(o.width / f.width, .08);
      lbFrame.animate([{ transform: "translate(" + (o.left + o.width / 2 - (f.left + f.width / 2)) + "px," + (o.top + o.height / 2 - (f.top + f.height / 2)) + "px) scale(" + sc + ")", opacity: .4 }, { transform: "none", opacity: 1 }],
        { duration: 520, easing: "cubic-bezier(.2, .8, .2, 1)" });
      [lbNbPrev, lbNbNext].forEach(function (n, i) { n.animate([{ opacity: 0, transform: "translateY(" + (i ? -24 : 24) + "px)" }, { opacity: .5, transform: "none" }], { duration: 500, delay: 280, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }); });
    } else if (!reduce) lbFrame.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2, .8, .2, 1)" });
    if (performance.now() - lastKey < 600) lbX.focus({ preventScroll: true });
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tickLoop); }
  }
  function closeStory(instant) {
    if (!LB.open) return;
    lbFull(false);
    LB.open = false; LB.playing = false;
    if (history.replaceState) history.replaceState(null, "", LB.back || B);
    var done = function () {
      lb.classList.remove("on"); lb.setAttribute("aria-hidden", "true"); document.body.classList.remove("lb-on");
      if (LB.media) { LB.media.pause(); LB.media.muted = true; }
      stopLab(); lbClearLayers(); lbM.innerHTML = ""; LB.media = null; lbOpenInfo(false);
      if (window.Stage && Stage.resume && (App.view() === "grid" || App.view() === "sphere")) Stage.resume();
      if (App.mods.list && App.mods.list.resumeSweeps && App.view() === "abcd") App.mods.list.resumeSweeps();
      if (viaKey && opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true });
    };
    if (reduce || instant === true) return done();
    lbFrame.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }], { duration: 220, easing: "ease-in" });
    lbBack.style.opacity = "0";
    setTimeout(function () { lbBack.style.opacity = ""; done(); }, 220);
  }
  lbBack.addEventListener("click", function () { if (!lb.classList.contains("full")) closeStory(); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target === lbStage) { if (!lb.classList.contains("full")) closeStory(); } });
  lbX.addEventListener("click", function () { closeStory(); });
  // full screen (phones): the story on its own, and the browser's full screen where it allows it
  var de = document.documentElement, fsReq = de.requestFullscreen || de.webkitRequestFullscreen, fsExit = document.exitFullscreen || document.webkitExitFullscreen;
  function fsOn() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function lbFull(on) {
    if (lb.classList.contains("full") === on) return;
    lb.classList.toggle("full", on); lbFsB.setAttribute("aria-label", on ? "Exit full screen" : "Full screen"); lbFsB.setAttribute("aria-pressed", String(on));
    try { if (on && fsReq && !fsOn()) { var p = fsReq.call(de); if (p && p.catch) p.catch(function () {}); } else if (!on && fsExit && fsOn()) { var q = fsExit.call(document); if (q && q.catch) q.catch(function () {}); } } catch (e) {}
    lbSize();
  }
  lbFsB.addEventListener("click", function () { lbFull(!lb.classList.contains("full")); });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(function (n) { document.addEventListener(n, function () { if (!fsOn()) lbFull(false); else lbSize(); }); });

  // tap a half to step; drag or swipe sideways and the slide follows, with the next coming in from the side
  var lbDown = null;
  function lbPeekEl(dir) {
    var P = S[LB.pi], len = LB.sl.length, Sl = LB.sl[(LB.si + dir + len) % len], d = lbLayer("lb-peek");
    if (Sl.k === "text") d.appendChild(textSlide(P));
    else if (Sl.k === "img" || Sl.k === "video") { var im = document.createElement("img"); im.alt = ""; im.src = Sl.k === "video" ? Sl.poster : Sl.sm || Sl.src; d.appendChild(im); }
    else if (Sl.k === "lab" && window.LabKit) { var cv = document.createElement("canvas"); cv.width = 360; cv.height = 640; d.appendChild(cv); try { LabKit.poster(Sl.exp, cv); } catch (e) {} }
    return d;
  }
  lbFrame.addEventListener("pointerdown", function (e) { if (e.target.closest(".lb-ic, .lab-live")) return; lbDown = { x: e.clientX, y: e.clientY, id: e.pointerId, drag: false, peek: null, side: 0, dx: 0, v: 0, lx: e.clientX, lt: performance.now() }; });
  lbFrame.addEventListener("pointermove", function (e) {
    var d = lbDown; if (!d || d.id !== e.pointerId || LB.info || reduce) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now();
    if (!d.drag) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      d.drag = true; LB.drag = true; lbClearLayers(); lbM.style.transition = "none";
      try { lbFrame.setPointerCapture(e.pointerId); } catch (er) {}
    }
    var many = LB.sl.length > 1, W = lbFrame.clientWidth, side = dx < 0 ? 1 : -1;
    if (!many) dx *= .2;
    if (many && side !== d.side) { if (d.peek) d.peek.remove(); d.peek = lbPeekEl(side); d.side = side; }
    lbM.style.transform = "translateX(" + dx + "px)";
    if (d.peek) d.peek.style.transform = "translateX(" + (dx + side * W) + "px)";
    if (now > d.lt) { d.v = d.v * .5 + .5 * (e.clientX - d.lx) / (now - d.lt); d.lx = e.clientX; d.lt = now; }
    d.dx = dx;
  });
  function lbUp(e, cancel) {
    var d = lbDown; lbDown = null; if (!d) return;
    if (d.drag) {
      LB.drag = false;
      var W = lbFrame.clientWidth, dx = d.dx, many = LB.sl.length > 1;
      var fling = Math.abs(d.v) > .45 && (d.v < 0) === (dx < 0) && performance.now() - d.lt < 120;
      if (d.peek) d.peek.remove();
      if (!cancel && many && (Math.abs(dx) > W * .25 || fling)) { lbM.style.transform = ""; lbStep(dx < 0 ? 1 : -1, dx); }
      else { lbM.style.transform = ""; lbM.animate([{ transform: "translateX(" + dx + "px)" }, { transform: "none" }], { duration: 320, easing: SLIDE_EASE }).onfinish = function () { lbM.style.transition = ""; }; }
      return;
    }
    if (cancel) return;
    var tx = e.clientX - d.x, ty = e.clientY - d.y;
    if (LB.info) { if (Math.abs(tx) < 8 && Math.abs(ty) < 8) lbOpenInfo(false); return; }
    if (Math.abs(tx) < 8 && Math.abs(ty) < 8) { var r = lbFrame.getBoundingClientRect(); lbStep(e.clientX < r.left + r.width / 2 ? -1 : 1); }
    else if (Math.abs(tx) > Math.abs(ty) && Math.abs(tx) > 40) lbStep(tx < 0 ? 1 : -1);
  }
  lbFrame.addEventListener("pointerup", function (e) { lbUp(e, false); });
  lbFrame.addEventListener("pointercancel", function (e) { lbUp(e, true); });
  lbFrame.addEventListener("dragstart", function (e) { e.preventDefault(); });
  // phones: swipe up for the next story, down for the one before
  var lbSw = null;
  lb.addEventListener("touchstart", function (e) { lbSw = e.touches.length === 1 && !e.target.closest(".lb-drawer, .lb-ui, .lb-ic, .lab-live") ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    var d = lbSw; lbSw = null; if (!d || !LB.open || LB.info || lb.classList.contains("full")) return;
    var t = e.changedTouches[0], dx = t.clientX - d.x, dy = t.clientY - d.y;
    if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.5 && performance.now() - d.t < 700) lbProject(dy < 0 ? 1 : -1);
  }, { passive: true });
  lb.addEventListener("touchmove", function (e) { if (LB.open && !e.target.closest(".lb-drawer, .lab-live")) e.preventDefault(); }, { passive: false });
  lb.addEventListener("wheel", function (e) { if (LB.info && lbDrawer.contains(e.target)) return; e.preventDefault(); }, { passive: false });
  addEventListener("keydown", function (e) {
    if (!LB.open) return;
    var k = e.key;
    if (LB.info && (k === "ArrowDown" || k === "ArrowUp")) return;
    if (k === "Escape") { if (LB.info) lbOpenInfo(false); else closeStory(); }
    else if (k === "ArrowRight") lbStep(1);
    else if (k === "ArrowLeft") lbStep(-1);
    else if (k === "ArrowDown") lbProject(1);
    else if (k === "ArrowUp") lbProject(-1);
    else if (k === "Tab") {
      var f = Array.prototype.filter.call(lb.querySelectorAll("button, a[href]"), function (x) { return !x.hidden && x.offsetParent !== null && getComputedStyle(x).visibility !== "hidden"; });
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) f[f.length - 1].focus(); else if (!e.shiftKey && i === f.length - 1) f[0].focus(); else return;
    } else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  addEventListener("resize", function () { if (LB.open) lbSize(); });

  // autoplay: a picture or text 10 s; a short video loops whole until 10 s (20 s at most); then the next story
  var raf = 0, lastT = 0;
  function tickLoop(now) {
    raf = 0; if (!LB.open) return;
    var dt = Math.min(50, now - lastT); lastT = now;
    if (LB.playing && !LB.info && !LB.drag && !LB.hold && !document.hidden) {
      var v = LB.media, adv = dt, dur = LB.ready ? 10000 : 0;
      if (v) {
        if (!v.duration || !isFinite(v.duration)) dur = 0;
        else {
          var d = v.duration * 1000, ct = v.currentTime * 1000;
          dur = d >= 10000 ? d : Math.min(Math.ceil(10000 / d) * d, 20000);
          adv = LB.vt == null ? 0 : ct - LB.vt; if (adv < -d / 2) adv += d; if (adv < 0) adv = 0;
          LB.vt = ct;
        }
      }
      if (dur) {
        LB.prog += adv / dur;
        if (LB.prog >= 1) { if (LB.si < LB.sl.length - 1) lbStep(1); else lbProject(1); }
        else if (lbBars.children[LB.si]) lbBars.children[LB.si].style.setProperty("--p", LB.prog);
      }
    }
    raf = requestAnimationFrame(tickLoop);
  }

  lb.setAttribute("aria-hidden", "true");
  App.mods.story = {
    open: openStory, close: closeStory,
    isOpen: function () { return LB.open; },
    frameRect: function () { return lbFrame.getBoundingClientRect(); },
    infoOpen: function () { return LB.info; },
    isFull: function () { return lb.classList.contains("full"); },
    neighbourName: function (dir) { return S[lbPi(dir)].t; },
    muted: function () { return LB.muted; }
  };
  App.openStory = function (slug, rect, si) { openStory(slug, rect, si); };
})();
