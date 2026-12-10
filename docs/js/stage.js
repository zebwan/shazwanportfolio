/* Shazwan Norisham: the stage. The Grid (an endless curved wall of story cards) and the 3D view (the mark, built
   from story pictures on one 2D canvas). Owns #stage and everything in it, plus body.bare during transitions.
   API in _build/CONTRACT.md: Stage.init / preload / enter / leave / pause / resume / resize. No WebGL anywhere. */
(function () {
  "use strict";

  // ---------- tuning (timings, curves and factors after the reference study) ----------
  var BW = 640, BH = 400, INFO_H = 90;                 // a grid card is a desktop screen, laid out at 640 x 400 and scaled; its info block below
  var PW = 360, PH = 640;                              // experiment posters for the 3D tiles stay 9:16
  var REST = { sp: 1.62, sc: 1.28 };                  // the resting wall: spacing and card scale over the plain wall
  var ZOOM_FULL = 1.6;                                 // px/ms of pan speed for the full zoom-out
  var PAN_EASE = 0.16, THROW_DECAY = 0.93;             // per 60 Hz frame
  var SNAP_WAIT = 80, SNAP_W = 8;                      // ms of quiet before the snap; spring stiffness (rad/s)
  var BOWL_EDGE = 0.62, BOWL_TURN = 0.85, BOWL_PERSP = 900;
  var TILT_DEG = 9;
  var GRID_VIDS = 0, VID_MAX_ZOOM = 0.35;             // 0: grid cards hold the hero screenshot still (no scroll films)
  var BARE_ON = 0.7, BARE_OFF = 0.4;                  // zoom-out amount at which moving cards go bare black, and come back
  var GIN = { close: [0, 380], shrink: [180, 440], row: [440, 560], rows: [500, 600, 40], content: 920, end: 1240 };
  var GOUT = { rows: [0, 320, 25], row: [100, 320], grow: [320, 380], open: [460, 360], end: 840, near: [2, 3] };
  var SPH = { fly: [0, 1100, 250], zoom: [0, 700], from: 0, rest: 0.5, restPhone: 2.5, exitSpeed: 4, end: 1350 };
  var SPIN = 0.0022, LIFT = 3.4, LIFT_MS = 110, SPH_VIDS = 6, PERSP3 = 6, TILE = 0.105;

  // cubic-bezier(x1, y1, x2, y2) as a function of t: Newton steps on x(u), bisection when they stall
  function curve(x1, y1, x2, y2) {
    function cx(u) { return ((1 + 3 * x1 - 3 * x2) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u; }
    function cy(u) { return ((1 + 3 * y1 - 3 * y2) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1 * u; }
    function dx(u) { return (3 + 9 * x1 - 9 * x2) * u * u + (6 * x2 - 12 * x1) * u + 3 * x1; }
    return function (t) {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      var u = t;
      for (var i = 0; i < 6; i++) {
        var e = cx(u) - t, d = dx(u);
        if (Math.abs(e) < 1e-5) return cy(u);
        if (Math.abs(d) < 1e-6) break;
        u -= e / d;
      }
      var lo = 0, hi = 1; u = t;
      for (var j = 0; j < 22; j++) { if (cx(u) < t) lo = u; else hi = u; u = (lo + hi) / 2; }
      return cy(u);
    };
  }
  var E_WIN = curve(0.37, 0, 0.63, 1), E_BLACK = E_WIN;
  var E_IN = curve(0, 1.02, 0.21, 0.98), E_OUT = curve(1, -0.02, 0.67, 0);
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function part(p, start, len) { return clamp((p - start) / len, 0, 1); }
  function fix(n, d) { return n.toFixed(d); }
  // style writes only when the value changes, so a still wall costs no restyling
  function put(el, k, v) { var c = el._st || (el._st = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } }
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function seeded(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- shared state ----------
  var App = null, stories = [], reduce = false, PHONE = false;
  var stageEl, worldEl, marksEl, infosEl, introEl, holeEl, sphEl, sctx;
  var view = null;                  // what the stage shows: "grid", "sphere" or null
  var paused = false, pausedAt = 0;
  var HH = 56;                      // header height + 8, the line the views measure from
  var raf = 0, lastT = 0, inited = false;
  var mouse = { x: -1e4, y: -1e4, on: false, t: 0 };
  var cursorOn = null;
  var INK = "#252422", INK_RGB = "37,36,34";

  function now() { return performance.now(); }
  function headerLine() { var h = 48; try { h = +App.headerH() || 48; } catch (e) {} return h + 8; }
  function setCursor(lb) { lb = lb || null; if (lb === cursorOn) return; cursorOn = lb; try { App.cursor(lb); } catch (e) {} }
  // a card or tile opens the website itself in a new tab; an experiment opens in the Lab
  function openLabel(S) { return S && S.exp ? "Open in Lab" : "Open website"; }
  function openSite(S) {
    if (!S || !S.url) return;
    if (S.exp) { location.href = S.url; return; }
    window.open(S.url, "_blank", "noopener");
  }
  function readInk() {
    var v = getComputedStyle(document.documentElement).getPropertyValue("--c-ink").trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) { INK = v; INK_RGB = [1, 3, 5].map(function (i) { return parseInt(v.substr(i, 2), 16); }).join(","); }
  }
  function rect(x, y, w, h) { try { return new DOMRect(x, y, w, h); } catch (e) { return { x: x, y: y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }; } }

  // ---------- the loop: runs only while the shown view has something to move ----------
  function wake() {
    if (raf || !view || document.hidden) return;
    lastT = now() - 16;
    raf = requestAnimationFrame(frame);
  }
  function frame(t) {
    raf = 0;
    if (!view || document.hidden) return;
    var dt = clamp(t - lastT, 1, 50); lastT = t;
    var more = view === "grid" ? gridFrame(t, dt) : sphereFrame(t, dt);
    if (paused && t - pausedAt > 1400) more = false;   // behind a story everything glides to a stop, then holds still
    if (more) raf = requestAnimationFrame(frame);
  }
  function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  // =====================================================================================================
  // GRID
  // =====================================================================================================
  var G = null, cards = [], ORDER = [];
  var PAN = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }, ZM = 0, ZV = 0, ZL = { x: 0, y: 0 };
  var snap = "done", SN = null, lastInput = 0;
  var INTRO = null, OUTRO = null;
  var BOWL = { a: 0, cx: 0, cy: 0, r: 1 };
  var drag = null, moved = false, hoverCard = null, bareFast = false, vidAt = 0, loadAt = 0;
  var BADFILM = {};

  // The wall: every card the same size in even rows, wider and taller than the screen, wrapping both ways
  // out of sight. Short of stories, they repeat, never next to themselves where it can be helped.
  function gridBase() {
    var vw = innerWidth, vh = innerHeight, g = vw < 600 ? 14 : 26;
    var colW = vw > 1400 ? 320 : vw > 900 ? 290 : vw > 600 ? 250 : 210, h = colW * BH / BW;
    var cols = Math.ceil(vw / (colW + g)) + 2, row = h + INFO_H + g;
    var rows = Math.max(Math.ceil((2 * vh + 2 * row) / row - 1e-6), Math.ceil(stories.length / cols));
    HH = headerLine();
    G = { cols: cols, rows: rows, colW: colW, g: g, h: h, row: row, TW: cols * (colW + g), TH: rows * row, top: HH + 40, s0: colW / BW, SP: REST.sp, SC: REST.sc,
      hi: colW * REST.sc * (devicePixelRatio || 1) > 760 };
    fillWall(cols * rows);
    cards.forEach(function (c, k) {
      c.col = k % cols; c.gy = Math.floor(k / cols) * row + h / 2;
      c.info.style.width = colW + "px";
    });
  }
  function fillWall(n) {
    while (cards.length < n) cards.push(makeCard());
    while (cards.length > n) dropCard(cards.pop());
    var cols = G.cols, queue = [], out = [];
    for (var k = 0; k < n; k++) {
      var col = k % cols, r = Math.floor(k / cols), avoid = [];
      if (col > 0) avoid.push(out[k - 1]);
      if (r > 0) avoid.push(out[k - cols]);
      if (col === cols - 1) avoid.push(out[k - cols + 1]);
      if (r === G.rows - 1) avoid.push(out[col]);
      if (r > 0 && col > 0) avoid.push(out[k - cols - 1]);
      if (r > 0 && col < cols - 1) avoid.push(out[k - cols + 1]);
      if (!queue.length) queue = ORDER.slice();
      var pick = 0;
      for (var q = 0; q < queue.length; q++) if (avoid.indexOf(queue[q]) < 0) { pick = q; break; }
      out.push(queue.splice(pick, 1)[0]);
    }
    cards.forEach(function (c, k) { setStory(c, out[k]); });
  }
  function makeCard() {
    var el = document.createElement("div"); el.className = "card"; el.tabIndex = -1; el.setAttribute("role", "button");
    var mark = document.createElement("i"); mark.className = "pl";
    var info = document.createElement("div"); info.className = "info";
    info.innerHTML = '<div class="row"><span class="nm"></span><span class="yr"></span></div><div class="tags"></div>';
    marksEl.appendChild(mark); worldEl.appendChild(el); infosEl.appendChild(info);
    var c = { el: el, mark: mark, info: info, si: -1, story: null, media: null, video: null, tries: 0,
      tgt: { x: 0, y: 0, s: 0, o: 0 }, rest: { x: 0, y: 0, s: 0 }, v: { x: 0, y: 0, s: 0, rot: "" }, hv: 0, rx: 0, ry: 0, z: 1, wx: 0, wy: 0 };
    function open(e) {
      if (moved || INTRO || OUTRO || paused || view !== "grid") return;
      if (e) e.stopPropagation();
      openSite(c.story);
    }
    el.addEventListener("click", open);
    info.addEventListener("click", open);
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    return c;
  }
  function dropCard(c) { stopVideo(c); c.el.remove(); c.mark.remove(); c.info.remove(); }
  function setStory(c, si) {
    if (c.si === si) return;
    c.si = si; var S = c.story = stories[si];
    stopVideo(c);
    if (c.media) { c.media.remove(); c.media = null; }
    c.tries = 0; c.asked = false;
    c.info.querySelector(".nm").textContent = S.t || "";
    var yr = c.info.querySelector(".yr"); yr.textContent = S.year || ""; yr.style.display = S.year ? "" : "none";
    var tg = c.info.querySelector(".tags"); tg.textContent = "";
    (S.tags || []).forEach(function (w) { var sp = document.createElement("span"); sp.textContent = w; tg.appendChild(sp); });
    c.el.setAttribute("aria-label", (S.t || "Story") + (S.exp ? ", open in the Lab" : ", open the website in a new tab"));
  }

  // pictures load for cards on screen or within one screen of it; a missing file leaves the card bare black
  function wantMedia(c) {
    if (c.asked) return; c.asked = true;
    var S = c.story;
    if (S.exp) {
      var P = poster(S.exp, BW, BH); if (!P) return;
      var cv = document.createElement("canvas"); cv.width = BW; cv.height = BH; cv.className = "in";
      c.el.insertBefore(cv, c.el.firstChild); c.media = cv; P.copies.push(cv); copyPoster(P, cv);
      return;
    }
    var src = (G && G.hi ? S.dcover : S.dcoverS) || S.dcoverS || S.coverS;
    if (!src) return;
    var im = document.createElement("img"); im.alt = ""; im.decoding = "async"; im.draggable = false;
    im.onload = function () { if (c.media === im) im.classList.add("in"); };
    im.onerror = function () {
      if (c.media !== im || ++c.tries > 4) return;
      setTimeout(function () { if (c.media === im) im.src = src + (src.indexOf("?") < 0 ? "?" : "&") + "r=" + c.tries; }, 600 * c.tries);
    };
    c.el.insertBefore(im, c.el.firstChild); c.media = im; im.src = src;
  }
  function loadNear() {
    var vw = innerWidth, vh = innerHeight;
    cards.forEach(function (c) {
      if (c.asked) return;
      var at = c.rest, w = BW * at.s, h = BH * at.s;
      if (at.x + w / 2 > -vw && at.x - w / 2 < 2 * vw && at.y + h / 2 > -vh && at.y - h / 2 < 2 * vh) wantMedia(c);
    });
  }

  // experiment posters: one still per experiment, drawn by LabKit, copied into every card that shows it
  var POSTERS = {};
  function poster(exp, w, h) {
    w = w || PW; h = h || PH;
    var key = exp + "@" + w + "x" + h;
    if (POSTERS[key]) return POSTERS[key];
    if (!window.LabKit || typeof LabKit.poster !== "function") return null;
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    var x = cv.getContext("2d"); x.fillStyle = INK; x.fillRect(0, 0, w, h);
    var P = POSTERS[key] = { cv: cv, copies: [], tiles: null, t: now() };
    try { LabKit.poster(exp, cv); } catch (e) {}
    // a poster may finish drawing a little later (fonts, a few simulation steps): copy it again then
    [250, 1000, 2600].forEach(function (ms) { setTimeout(function () { P.copies.forEach(function (d) { copyPoster(P, d); }); P.tiles = null; }, ms); });
    return P;
  }
  function copyPoster(P, d) { var x = d.getContext("2d"); x.drawImage(P.cv, 0, 0, d.width, d.height); }

  // ---------- videos: up to four films nearest the middle play, muted and looping; none on phones ----------
  function playVideo(c) {
    var S = c.story; if (!S.dfilm || BADFILM[S.dfilm]) return;
    if (!c.video) {
      var v = document.createElement("video");
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      if (S.dfilmPoster || S.dcoverS) v.poster = S.dfilmPoster || S.dcoverS;
      v.addEventListener("playing", function () { if (c.video === v) v.classList.add("in"); });
      v.addEventListener("error", function () { if (c.video === v) { BADFILM[S.dfilm] = true; stopVideo(c); } });
      v.src = S.dfilm; c.el.appendChild(v); c.video = v;
    }
    var p = c.video.play(); if (p && p.catch) p.catch(function () {});
  }
  // a stopped film is taken out whole, so its decoder and buffers are freed
  function stopVideo(c) {
    if (!c.video) return;
    var v = c.video; c.video = null;
    try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {}
    v.remove();
  }
  function stopAllGridVideos() { cards.forEach(stopVideo); }
  function gridVideos(t, force) {
    if (!force && t < vidAt) return; vidAt = t + 250;
    if (t >= loadAt) { loadAt = t + 250; loadNear(); }
    var on = [];
    if (view === "grid" && !paused && !document.hidden && !PHONE && !INTRO && !OUTRO && ZM < VID_MAX_ZOOM) {
      var vw = innerWidth, vh = innerHeight, m = 24;
      cards.forEach(function (c) {
        if (!c.story.dfilm || BADFILM[c.story.dfilm] || c.tgt.o < 0.5) return;
        var w = BW * c.v.s, h = BH * c.v.s;
        if (c.v.x + w / 2 < m || c.v.x - w / 2 > vw - m || c.v.y + h / 2 < m + HH || c.v.y - h / 2 > vh - m) return;
        on.push({ c: c, d: Math.hypot(c.v.x - vw / 2, c.v.y - vh / 2) });
      });
      on.sort(function (a, b) { return a.d - b.d; });
      on = on.slice(0, GRID_VIDS).map(function (o) { return o.c; });
    }
    cards.forEach(function (c) { if (on.indexOf(c) >= 0) { if (!c.video || c.video.paused) playVideo(c); } else if (c.video) stopVideo(c); });
  }

  // ---------- the wall's movement: zoom with speed, the snap ----------
  // the faster it pans, the further it zooms out about the middle; ZM 0 at rest, 1 fully out
  function zoomWithSpeed(dt) {
    if (reduce) { ZM = ZV = 0; ZL.x = PAN.x; ZL.y = PAN.y; return; }
    var v = snap === "snapping" ? 0 : Math.hypot(PAN.x - ZL.x, PAN.y - ZL.y) / Math.max(8, dt);
    ZL.x = PAN.x; ZL.y = PAN.y;
    ZV += (v - ZV) * Math.min(1, dt / 140);
    var want = Math.min(1, ZV / ZOOM_FULL); want = 1 - (1 - want) * (1 - want);
    ZM += (want - ZM) * Math.min(1, dt / 90);
    if (ZM < 0.0005) ZM = 0;
    if (ZV < 0.0005) ZV = 0;
  }
  function panInput() { lastInput = now(); snap = "idle"; SN = null; }
  // after a short quiet the card nearest the middle springs to the centre (critically damped, no overshoot)
  function snapStep(t, dt) {
    if (!G || drag || paused) return;
    if (snap === "snapping" && SN) {
      var s = Math.min(dt, 34) / 1000, w = SNAP_W;
      SN.vx += (w * w * (SN.X - PAN.tx) - 2 * w * SN.vx) * s; PAN.tx += SN.vx * s;
      SN.vy += (w * w * (SN.Y - PAN.ty) - 2 * w * SN.vy) * s; PAN.ty += SN.vy * s;
      if (Math.abs(SN.X - PAN.tx) + Math.abs(SN.Y - PAN.ty) < 0.2 && Math.abs(SN.vx) + Math.abs(SN.vy) < 2) {
        PAN.tx = SN.X; PAN.ty = SN.Y;
        if (Math.abs(PAN.tx - PAN.x) + Math.abs(PAN.ty - PAN.y) < 0.5) { snap = "done"; SN = null; }
      }
      return;
    }
    if (snap !== "idle" || t - lastInput < SNAP_WAIT || Math.abs(PAN.vx) + Math.abs(PAN.vy) > 0.3) return;
    var aim = snapAim(PAN.tx - G.px, PAN.ty - G.py);   // aimed from where the glide will end, not where it is now
    if (!aim) { snap = "done"; return; }
    if (Math.abs(aim.dx) + Math.abs(aim.dy) < 0.5) { snap = "done"; return; }
    if (reduce) { PAN.tx += aim.dx; PAN.ty += aim.dy; PAN.x = PAN.tx; PAN.y = PAN.ty; snap = "done"; return; }
    SN = { X: PAN.tx + aim.dx, Y: PAN.ty + aim.dy, vx: 0, vy: 0 }; snap = "snapping";
  }
  // the card that would rest nearest the middle (card and info centred together under the header),
  // and how far to pan to put it exactly there; gx, gy: pan still to come
  function snapAim(gx, gy) {
    var vw = innerWidth, vh = innerHeight, fx = vw / 2, fy = G.top;
    var midY = (HH + vh) / 2 - INFO_H * REST.sc / 2, best = null, bd = 1e12;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], rx = fx + (c.wx - gx - fx) * REST.sp, ry = fy + (c.wy - gy - fy) * REST.sp;
      var d = (rx - fx) * (rx - fx) + (ry - midY) * (ry - midY);
      if (d < bd) { bd = d; best = c; }
    }
    if (!best) return null;
    return { card: best, dx: best.wx - gx - fx, dy: best.wy - gy - (fy + (midY - fy) / REST.sp) };
  }

  // ---------- the bowl: the wall seen as the inside of a bowl ----------
  // each card's centre is pushed out from the middle (d -> R tan(d / R)), grows a little and turns its outer side
  // towards you; BOWL.a eases the curve in with the view
  function bowlStep(dt) {
    var want = view === "grid" ? 1 : 0;
    BOWL.a += (want - BOWL.a) * (reduce ? 1 : Math.min(1, dt / 260));
    if (Math.abs(BOWL.a - want) < 0.001) BOWL.a = want;
    BOWL.cx = innerWidth / 2; BOWL.cy = (HH + innerHeight) / 2;
    BOWL.r = Math.hypot(innerWidth / 2, (innerHeight - HH) / 2) / BOWL_EDGE;
  }
  function bend(x, y) {
    var A = BOWL.a;
    if (!A) return { x: x, y: y, k: 1, rot: "" };
    var dx = x - BOWL.cx, dy = y - BOWL.cy, d = Math.hypot(dx, dy);
    if (d < 0.5) return { x: x, y: y, k: 1, rot: "" };
    var th = Math.min(d / BOWL.r, 1.2), d2 = d + (BOWL.r * Math.tan(th) - d) * A, a = -th * BOWL_TURN * A;
    return {
      x: BOWL.cx + dx / d * d2, y: BOWL.cy + dy / d * d2,
      k: 1 + (1 / Math.cos(th) - 1) * 0.35 * A,
      rot: " perspective(" + BOWL_PERSP + "px) rotate3d(" + fix(-dy / d, 4) + "," + fix(dx / d, 4) + ",0," + fix(a, 4) + "rad)"
    };
  }

  // ---------- layout: the resting wall, spread about the top centre; the zoom-out shrinks it about the middle ----------
  function gridLayout() {
    if (!G) gridBase();
    var vw = innerWidth, vh = innerHeight, m = 16, ax = vw + G.colW - G.TW, ay = vh + G.h - G.TH;
    var fx = vw / 2, fy = G.top, cy = (G.top + vh) / 2;
    var k = 1 + (1 / REST.sp - 1) * ZM;
    G.SP = REST.sp * k; G.SC = REST.sc * (1 + (1 / REST.sc - 1) * ZM); G.px = PAN.x; G.py = PAN.y;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var x0 = m + c.col * (G.colW + G.g) + G.colW / 2 - PAN.x, y0 = G.top + c.gy - PAN.y;
      var x = ((x0 - ax) % G.TW + G.TW) % G.TW + ax, y = ((y0 - ay) % G.TH + G.TH) % G.TH + ay;
      c.wx = x; c.wy = y;
      var T = c.tgt;
      T.x = fx + (x - fx) * G.SP; T.y = cy + (fy + (y - fy) * REST.sp - cy) * k; T.s = G.s0 * G.SC; T.o = 1; c.z = 1;
      c.rest.x = T.x; c.rest.y = T.y; c.rest.s = T.s;
    }
  }

  // ---------- entrance and exit ----------
  // In: blank -> black closes in from the sides to a card-shaped window -> the black narrows to one card while the
  // window shrinks away -> that card's row slides in from the edges -> the rows around it from above, below and the
  // corners -> the pictures fade in. Out: the same backwards, ending blank.
  function timeline(t) {
    var A = INTRO || OUTRO; if (!A) return;
    var p = t - A.t0, H = A.hero.tgt;
    var colP = (G.colW + G.g) * G.SP, rowP = G.row * G.SP;
    var cw = BW * H.s, ch = BH * H.s + INFO_H, vw = innerWidth, vh = innerHeight;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], T = c.tgt;
      var same = Math.abs(T.y - H.y) < 1, dc = Math.round(Math.abs(T.x - H.x) / colP), dr = Math.round(Math.abs(T.y - H.y) / rowP);
      var far = dr > GOUT.near[0] || dc > GOUT.near[1];
      // just past the screen edge, straight out from the middle card
      var dx = T.x - H.x, dy = T.y - H.y, f = Infinity;
      if (dx > 0) f = Math.min(f, (vw - T.x + cw) / dx); else if (dx < 0) f = Math.min(f, (T.x + cw) / -dx);
      if (dy > 0) f = Math.min(f, (vh - T.y + ch) / dy); else if (dy < 0) f = Math.min(f, (T.y + ch) / -dy);
      if (!isFinite(f)) f = 0;
      var ox = T.x + dx * f, oy = T.y + dy * f, x = T.x, y = T.y, o = 1, z = 1, e;
      if (INTRO) {
        if (c === A.hero) { o = p >= GIN.shrink[0] + GIN.shrink[1] ? 1 : 0; z = 3; }
        else if (far) o = p >= GIN.rows[0] + GIN.rows[1] ? 1 : 0;
        else {
          e = same ? E_IN(part(p, GIN.row[0], GIN.row[1])) : E_IN(part(p, GIN.rows[0] + (dr - 1) * GIN.rows[2], GIN.rows[1]));
          x = ox + (T.x - ox) * e; y = oy + (T.y - oy) * e; o = e > 0 ? 1 : 0; z = same ? 2 : 1;
        }
      } else {
        if (c === A.hero) { o = p >= GOUT.grow[0] ? 0 : 1; z = 3; }
        else if (far) o = 0;
        else {
          e = same ? E_OUT(part(p, GOUT.row[0], GOUT.row[1])) : E_OUT(part(p, GOUT.rows[0] + (GOUT.near[0] - dr) * GOUT.rows[2], GOUT.rows[1]));
          x = T.x + (ox - T.x) * e; y = T.y + (oy - T.y) * e; o = e >= 1 ? 0 : 1; z = same ? 2 : 1;
        }
      }
      T.x = x; T.y = y; T.o = o; c.z = z;
    }
    // the panel, drawn over the middle card
    var B = bend(H.x, H.y), w = BW * H.s * B.k, h = BH * H.s * B.k;
    if (INTRO) {
      var cl = part(p, GIN.close[0], GIN.close[1]), sh = part(p, GIN.shrink[0], GIN.shrink[1]);
      if (p < GIN.close[0] || sh >= 1) hidePanel(); else panel(B.x, B.y, w, h, sh, Math.min(2, cl + sh * 1.15));
      if (p >= GIN.content) document.body.classList.remove("bare");
      if (p >= GIN.end) { INTRO = null; hidePanel(); }
    } else {
      var gr = part(p, GOUT.grow[0], GOUT.grow[1]), op = part(p, GOUT.open[0], GOUT.open[1]);
      if (p < GOUT.grow[0] || op >= 1) hidePanel(); else panel(B.x, B.y, w, h, 1 - gr, Math.min(2, (1 - op) + (1 - gr) * 1.15));
    }
  }
  function mix(A, B, kx, ky) { return { x: A.x + (B.x - A.x) * kx, y: A.y + (B.y - A.y) * ky, w: A.w + (B.w - A.w) * kx, h: A.h + (B.h - A.h) * ky }; }
  // the black panel: c = 0 covers the screen, 1 is the middle card. The window: w = 0 is the whole screen (nothing
  // black shows), 1 a card-shaped window, 2 gone.
  function panel(cx, cy, w, h, c, win) {
    var V = { x: 0, y: 0, w: innerWidth, h: innerHeight }, C = { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    var eb = E_BLACK(c), O = mix(V, C, eb, eb);
    var ww = w * 0.7, Wn = { x: cx - ww / 2, y: cy - ww * 8 / 9, w: ww, h: ww * 16 / 9 }, Z = { x: cx, y: cy, w: 0, h: 0 };
    var ew = E_WIN(win <= 1 ? win : win - 1), Ho = win <= 1 ? mix(V, Wn, ew, ew) : mix(Wn, Z, ew, ew);
    put(introEl, "visibility", "visible");
    put(introEl, "width", fix(O.w, 1) + "px"); put(introEl, "height", fix(O.h, 1) + "px");
    put(introEl, "transform", "translate(" + fix(O.x, 1) + "px," + fix(O.y, 1) + "px)");
    put(introEl, "borderRadius", fix(12 * c, 2) + "px");
    put(holeEl, "left", fix(Ho.x - O.x, 1) + "px"); put(holeEl, "top", fix(Ho.y - O.y, 1) + "px");
    put(holeEl, "width", fix(Ho.w, 1) + "px"); put(holeEl, "height", fix(Ho.h, 1) + "px");
    put(holeEl, "borderRadius", fix(8 * Math.min(1, win), 2) + "px");
  }
  function hidePanel() { put(introEl, "visibility", "hidden"); }

  // ---------- hover: worked out from each card's flat rectangle, so a tilting card never flickers ----------
  function within(c, mx, my) {
    var V = c.v, w = BW * V.s, h = BH * V.s, below = INFO_H * V.s / G.s0;
    return c.tgt.o > 0.5 && mx >= V.x - w / 2 && mx <= V.x + w / 2 && my >= V.y - h / 2 && my <= V.y + h / 2 + below;
  }
  function pickHover() {
    if (!mouse.on || paused || INTRO || OUTRO || mouse.y < HH) return null;
    if (hoverCard && within(hoverCard, mouse.x, mouse.y)) return hoverCard;
    for (var i = cards.length - 1; i >= 0; i--) if (within(cards[i], mouse.x, mouse.y)) return cards[i];
    return null;
  }

  // ---------- drawing the wall ----------
  function drawGrid(dt) {
    var vw = innerWidth, vh = innerHeight, busy = false;
    var pitch = G.row * G.SP, half = (G.colW + G.g) * G.SP / 2;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], T = c.tgt, B = bend(T.x, T.y), vs = T.s * B.k, V = c.v;
      V.x = B.x; V.y = B.y; V.s = vs;
      var cw2 = BW * vs * 0.65 + 40, ch2 = BH * vs * 0.65 + 40;
      var off = T.o < 0.01 || B.x + cw2 < 0 || B.x - cw2 > vw || B.y + ch2 < 0 || B.y - ch2 > vh;
      // hover tilt: the side under the pointer presses away, only once the wall is still (c.hv)
      var tw = 0, th = 0;
      if (c === hoverCard && !reduce && !off) {
        tw = clamp((mouse.x - B.x) / (BW * vs / 2), -1, 1) * c.hv;
        th = clamp((mouse.y - B.y) / (BH * vs / 2), -1, 1) * c.hv;
      }
      var te = Math.min(1, dt / (c === hoverCard ? 90 : 160));
      c.rx += (th - c.rx) * te; c.ry += (tw - c.ry) * te;
      if (Math.abs(c.rx - th) < 0.001) c.rx = th; else busy = true;
      if (Math.abs(c.ry - tw) < 0.001) c.ry = tw; else busy = true;
      var tilt = c.rx || c.ry ? (B.rot ? "" : " perspective(" + BOWL_PERSP + "px)") + " rotateX(" + fix(-c.rx * TILT_DEG, 2) + "deg) rotateY(" + fix(c.ry * TILT_DEG, 2) + "deg)" : "";
      V.rot = B.rot + tilt;
      // the plus mark: in the middle of the gap above the card, on the left gap line
      var zs = T.s / G.s0, info = INFO_H * zs, mp = bend(T.x - half, T.y + (info - pitch) / 2);
      var mOff = T.o < 0.01 || mp.x < -10 || mp.x > vw + 10 || mp.y < -10 || mp.y > vh + 10;
      put(c.mark, "display", mOff ? "none" : "");
      if (!mOff) put(c.mark, "transform", "translate(" + fix(mp.x, 1) + "px," + fix(mp.y, 1) + "px)");
      // the info block: hung from the card's centre with the card's own turn, scaled with it
      var w = BW * vs, top = B.y + BH * vs / 2, bot = top + INFO_H * vs / G.s0;
      var iOff = T.o < 0.01 || B.x + w / 2 < -40 || B.x - w / 2 > vw + 40 || bot < -40 || top > vh + 40;
      put(c.info, "display", iOff ? "none" : "");
      if (!iOff) put(c.info, "transform", "translate(" + fix(B.x, 2) + "px," + fix(B.y, 2) + "px)" + V.rot +
        " translate(" + fix(-w / 2, 2) + "px," + fix(BH * vs / 2, 2) + "px) scale(" + fix(vs / G.s0, 4) + ")");
      put(c.el, "display", off ? "none" : "");
      if (off) continue;
      put(c.el, "transform", "translate3d(" + fix(B.x, 2) + "px," + fix(B.y, 2) + "px,0)" + V.rot +
        " translate(" + fix(-BW * vs / 2, 2) + "px," + fix(-BH * vs / 2, 2) + "px) scale(" + fix(vs, 4) + ")");
      put(c.el, "zIndex", String(c.z));
    }
    return busy;
  }

  function gridFrame(t, dt) {
    if (!G) return false;
    if (INTRO && !INTRO.go) { INTRO.go = true; INTRO.t0 = t; }   // the entrance starts on its first drawn frame
    var k60 = dt / 16.7;
    if (!drag && !reduce) { PAN.tx += PAN.vx * k60; PAN.ty += PAN.vy * k60; var dk = Math.pow(THROW_DECAY, k60); PAN.vx *= dk; PAN.vy *= dk; }
    if (Math.abs(PAN.vx) + Math.abs(PAN.vy) < 0.01) PAN.vx = PAN.vy = 0;
    var pk = reduce ? 1 : 1 - Math.pow(1 - PAN_EASE, k60);
    PAN.x += (PAN.tx - PAN.x) * pk; PAN.y += (PAN.ty - PAN.y) * pk;
    if (Math.abs(PAN.tx - PAN.x) + Math.abs(PAN.ty - PAN.y) < 0.01) { PAN.x = PAN.tx; PAN.y = PAN.ty; }
    if (INTRO || OUTRO) { ZM = ZV = 0; ZL.x = PAN.x; ZL.y = PAN.y; hoverCard = null; if (t >= loadAt) { loadAt = t + 250; loadNear(); } }
    else { snapStep(t, dt); zoomWithSpeed(dt); }
    bowlStep(dt);
    // hover: the card under the mouse opens up once the wall is still
    var still = !(drag && moved) && Math.abs(PAN.tx - PAN.x) + Math.abs(PAN.ty - PAN.y) < 3 && Math.abs(PAN.vx) + Math.abs(PAN.vy) < 0.5;
    hoverCard = pickHover();
    setCursor(hoverCard && !paused ? openLabel(hoverCard.story) : null);
    var anim = false;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], want = c === hoverCard && still ? 1 : 0;
      if (want || c.hv) {
        c.hv += (want - c.hv) * (reduce ? 1 : Math.min(1, dt / (want ? 140 : 200)));
        if (Math.abs(c.hv - want) < 0.002) c.hv = want; else anim = true;
      }
    }
    gridLayout();
    timeline(t);
    if (!INTRO && !OUTRO) gridVideos(t, false);
    // moving fast: the cards show bare black until the wall slows down
    var fast = bareFast ? ZM > BARE_OFF : ZM > BARE_ON;
    if (fast !== bareFast) { bareFast = fast; stageEl.classList.toggle("fast", fast); }
    if (drawGrid(dt)) anim = true;
    var outDone = OUTRO && t - OUTRO.t0 > GOUT.end + 200;   // ended: the app switches views now; nothing more to draw
    var busy = !outDone && !!(INTRO || OUTRO || drag || anim || snap !== "done" || PAN.vx || PAN.vy || PAN.x !== PAN.tx || PAN.y !== PAN.ty ||
      ZM || ZV || (BOWL.a !== 1) || t - mouse.t < 300);
    if (!busy) gridVideos(t, true);   // settled: the last look at pictures and films before the loop rests
    return busy;
  }

  // ---------- grid in and out ----------
  function startGrid() {
    HH = headerLine();
    G = null; gridBase();
    PAN.x = PAN.y = PAN.tx = PAN.ty = PAN.vx = PAN.vy = 0; ZM = ZV = 0; ZL.x = ZL.y = 0; snap = "done"; SN = null;
    INTRO = OUTRO = null; hoverCard = null; drag = null;
    BOWL.a = reduce ? 1 : 0; bowlStep(0);
    gridLayout();
    var aim = snapAim(0, 0);   // open centred on a card, and play the entrance around it
    if (aim) { PAN.x = PAN.tx = aim.dx; PAN.y = PAN.ty = aim.dy; ZL.x = PAN.x; ZL.y = PAN.y; }
    gridLayout();
    cards.forEach(function (c) { c.hv = 0; c.rx = c.ry = 0; });
    if (!reduce && aim) {
      document.body.classList.add("bare");
      INTRO = { go: false, t0: now(), hero: aim.card };
      timeline(INTRO.t0);   // its first state (blank) right away, so the resting wall never flashes up first
    } else document.body.classList.remove("bare");
    loadNear();
    drawGrid(16);
  }
  function leaveGrid() {
    if (!G || !cards.length) return 0;
    var best = null, bd = 1e12, cx = innerWidth / 2, cy = innerHeight / 2;
    cards.forEach(function (c) { if (c.tgt.o < 0.5) return; var d = Math.hypot(c.v.x - cx, c.v.y - cy); if (d < bd) { bd = d; best = c; } });
    if (!best) return 0;
    INTRO = null; snap = "done"; SN = null; PAN.vx = PAN.vy = 0; PAN.tx = PAN.x; PAN.ty = PAN.y; drag = null;
    document.body.classList.add("bare");
    OUTRO = { go: true, t0: now(), hero: best };
    hoverCard = null; setCursor(false); stopAllGridVideos();
    wake();
    return GOUT.end;
  }
  function parkGrid() {
    INTRO = OUTRO = null; hidePanel(); stopAllGridVideos(); hoverCard = null; drag = null;
    bareFast = false; stageEl.classList.remove("fast");
  }

  // ---------- grid input ----------
  function onDown(e) {
    if (view !== "grid" || paused || e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: now(), id: e.pointerId }; moved = false;
    wake();
  }
  function onMove(e) {
    if (view === "grid") {
      if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; mouse.t = now(); }
      else mouse.on = false;
    }
    if (drag && view === "grid" && e.pointerId === drag.id) {
      var t = now(), dx = e.clientX - drag.lx, dy = e.clientY - drag.ly, dtm = Math.max(4, t - drag.t);
      drag.lx = e.clientX; drag.ly = e.clientY; drag.t = t;
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) moved = true;
      if (!INTRO && !OUTRO && !paused) {
        PAN.tx -= dx; PAN.ty -= dy;
        PAN.vx = -dx / dtm * 16.7; PAN.vy = -dy / dtm * 16.7;   // as px per 60 Hz frame, for the throw
        panInput();
      }
    }
    if (view === "grid") wake();
  }
  function onUp(e) {
    if (!drag || (e.pointerId !== drag.id && e.type !== "blur")) return;
    if (now() - drag.t > 60) PAN.vx = PAN.vy = 0;   // held still before letting go: no throw
    drag = null; wake();
  }
  function onWheel(e) {
    if (view === "grid") {
      e.preventDefault();
      if (INTRO || OUTRO || paused) return;
      var u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      PAN.tx += (e.deltaX + (e.shiftKey ? e.deltaY : 0)) * u; PAN.ty += (e.shiftKey ? 0 : e.deltaY) * u;
      PAN.vx = PAN.vy = 0; panInput(); wake();
    }
  }
  function onKey(e) {
    if (view !== "grid" || paused || INTRO || OUTRO || !/^Arrow/.test(e.key)) return;
    var tg = e.target; if (tg && tg.closest && tg.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === "ArrowDown") PAN.ty += 160; if (e.key === "ArrowUp") PAN.ty -= 160;
    if (e.key === "ArrowRight") PAN.tx += 160; if (e.key === "ArrowLeft") PAN.tx -= 160;
    panInput(); wake();
  }

  // =====================================================================================================
  // 3D: the mark, two half-spheres side by side (a dome on the left, a bowl on the right) made of story pictures
  // =====================================================================================================
  var TILES = [], ORDERS = [], IMG = {}, SV = {}, svBox = null, svAt = 0, svSize = {}, sDpr = 1, sW = 0, sH = 0;
  var SI = null, SO = null;
  var L3 = { yaw: 0, pitch: 0, vy: 0, vp: 0, zoom: 0.5, zt: 0.5, drag: null, moved: false, hover: -1, grow: {}, pts: {}, pinch: 0, pinchZ: 0, hoverRect: null, phone: false };
  // As in the header mark (viewBox 0 0 148 80): two half-discs of radius 37 centred 68 apart on one line. In radii from
  // the middle (y down): centres at x = -0.919 and +0.919; n is the normal of the flat face, pointing away from the dome.
  // The flat faces lie edge-on to the viewer, so from the front the two half-spheres read exactly as the mark.
  var HALVES = [
    { c: [-0.919, 0], n: [0, 1, 0] },    // dome, flat face down (left)
    { c: [0.919, 0], n: [0, -1, 0] }     // bowl, flat face up (right)
  ];
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function buildTiles() {
    if (TILES.length) return;
    var rnd = seeded(20231), pool = shuffle(stories.map(function (s, i) { return i; }), rnd), n = 0, GA = Math.PI * (3 - Math.sqrt(5));
    HALVES.forEach(function (H, h) {
      var nn = norm(H.n), u = norm(cross(nn, Math.abs(nn[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(nn, u);
      // tiles are drawn centred on their point: pull every point in a little, and back from the flat cut, so the
      // tile edges land on the outline and nothing spills across the cut
      var IN = 0.9, CUT = 0.09;
      function add(p) {
        var s = stories[pool[n++ % pool.length]];
        TILES.push({ p: [H.c[0] + (p[0] - H.c[0]) * IN - nn[0] * CUT, H.c[1] + (p[1] - H.c[1]) * IN - nn[1] * CUT, p[2] * IN - nn[2] * CUT],
          s: s, film: s.film || "", sx: 0, sy: 0, sz: 0, sw: 0, seed: 0 });
      }
      // the curved surface, evenly spread (a golden-angle spiral, the flat side left out)
      for (var i = 0, N = 700; i < N; i++) {
        var y = 1 - i / (N - 1) * 2, r = Math.sqrt(1 - y * y), a = GA * i, d = [Math.cos(a) * r, y, Math.sin(a) * r];
        if (d[0] * nn[0] + d[1] * nn[1] + d[2] * nn[2] < -0.02) add([H.c[0] + d[0], H.c[1] + d[1], d[2]]);
      }
      // inside, so it reads solid from any angle
      var pr = seeded(h * 977 + 31);
      for (var q = 0; q < 170;) {
        var dd = [pr() * 2 - 1, pr() * 2 - 1, pr() * 2 - 1], ll = Math.hypot(dd[0], dd[1], dd[2]);
        if (ll > 1 || ll < 0.05 || dd[0] * nn[0] + dd[1] * nn[1] + dd[2] * nn[2] > -0.03) continue;
        var rr = 0.9 * Math.cbrt(pr());
        add([H.c[0] + dd[0] / ll * rr, H.c[1] + dd[1] / ll * rr, dd[2] / ll * rr]); q++;
      }
      // the flat face, a disc
      for (var j = 0, M = 90; j < M; j++) {
        var r2 = Math.sqrt((j + 0.5) / M) * 0.95, a2 = j * GA, ca = Math.cos(a2) * r2, sa = Math.sin(a2) * r2;
        add([H.c[0] + u[0] * ca + v[0] * sa, H.c[1] + u[1] * ca + v[1] * sa, u[2] * ca + v[2] * sa]);
      }
    });
    TILES.forEach(function (T, i) { var x = Math.sin(i * 12.9898 + 1.7) * 43758.5453; T.seed = x - Math.floor(x); T.idx = i; });
    ORDERS = TILES.slice();
  }

  // pictures: each cover (the small copy) once, cut to a 96 px thumbnail at runtime; the cover itself for big tiles
  function thumbOf(src, w) {
    var h = Math.round(w * 16 / 9), c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d"), sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    var s = Math.max(w / sw, h / sh);
    x.imageSmoothingQuality = "high"; x.drawImage(src, (w - sw * s) / 2, (h - sh * s) / 2, sw * s, sh * s);
    return c;
  }
  function loadSphereImages() {
    stories.forEach(function (S) {
      if (IMG[S.slug]) return;
      if (S.exp) {
        var P = poster(S.exp);
        if (P) IMG[S.slug] = { full: P.cv, thumb: thumbOf(P.cv, 96), mid: null, t: now(), poster: P };
        return;
      }
      if (!S.coverS) return;
      var E = IMG[S.slug] = { full: null, thumb: null, mid: null, t: 0 };
      (function load(tries) {
        var im = new Image(); im.decoding = "async";
        im.onload = function () { E.full = im; E.thumb = thumbOf(im, 96); E.t = now(); };
        im.onerror = function () { if (tries < 4) setTimeout(function () { load(tries + 1); }, 600 * (tries + 1)); };
        im.src = tries ? S.coverS + (S.coverS.indexOf("?") < 0 ? "?" : "&") + "r=" + tries : S.coverS;
      })(0);
    });
  }
  // the size by how big the tile is on screen: thumbnail, a sharper middle size, or the full cover
  function pictureFor(E, px) {
    if (E.poster && !E.poster.tiles) { E.poster.tiles = true; E.thumb = thumbOf(E.full, 96); E.mid = null; }
    if (px <= 100) return E.thumb;
    if (px <= 230) { if (!E.mid) E.mid = thumbOf(E.full, 240); return E.mid; }
    return E.full;
  }
  function drawTile(T, x, y, w, h, t) {
    var v = T.film && SV[T.film];
    if (v && v.readyState >= 2 && v.videoWidth && w * sDpr >= 36 && (!v.paused || paused)) {
      var vs = Math.max(w / v.videoWidth, h / v.videoHeight), vw = w / vs, vh = h / vs;
      sctx.drawImage(v, (v.videoWidth - vw) / 2, (v.videoHeight - vh) / 2, vw, vh, x, y, w, h); return;
    }
    var E = IMG[T.s.slug], im = E && E.full ? pictureFor(E, w * sDpr) : null;
    // black until its picture is there, then the picture fades in over it
    var fa = im ? Math.min(1, (t - E.t) / 400) : 0, ga = sctx.globalAlpha;
    if (fa < 1) { sctx.fillStyle = INK; sctx.fillRect(x, y, w, h); if (!im) return; sctx.globalAlpha = ga * fa; }
    if (im === E.full) {
      var fw = im.naturalWidth || im.width, fh = im.naturalHeight || im.height, s = Math.max(w / fw, h / fh), cw = w / s, ch = h / s;
      sctx.drawImage(im, (fw - cw) / 2, (fh - ch) / 2, cw, ch, x, y, w, h);
    } else sctx.drawImage(im, x, y, w, h);
    sctx.globalAlpha = ga;
  }

  // films: one hidden muted looping element per film, shared by every tile that shows it; only the six with the
  // biggest front-facing tiles play, drawn into tiles from 36 device px
  function sphereVideo(src) {
    var v = SV[src];
    if (!v) {
      if (!svBox) { svBox = document.createElement("div"); svBox.className = "sph-vids"; svBox.setAttribute("aria-hidden", "true"); stageEl.appendChild(svBox); }
      v = SV[src] = document.createElement("video");
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
      v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
      v.addEventListener("error", function () { BADFILM[src] = true; if (SV[src] === v) { delete SV[src]; v.remove(); } });
      v.src = src; svBox.appendChild(v);
    }
    return v;
  }
  function sphereVideos(t, force) {
    if (!force && t < svAt) return; svAt = t + 300;
    var list = view === "sphere" && !paused && !document.hidden && !PHONE && !SO ?
      Object.keys(svSize).filter(function (k) { return !BADFILM[k]; }).sort(function (a, b) { return svSize[b] - svSize[a]; }).slice(0, SPH_VIDS) : [];
    Object.keys(SV).forEach(function (k) { if (list.indexOf(k) < 0 && !SV[k].paused) SV[k].pause(); });
    list.forEach(function (k) { var v = sphereVideo(k); if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } });
  }
  function dropSphereVideos() {
    Object.keys(SV).forEach(function (k) { var v = SV[k]; try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} v.remove(); });
    SV = {};
  }

  function sphRest() { return innerWidth <= 760 ? SPH.restPhone : SPH.rest; }
  function sizeSph() {
    sDpr = Math.min(window.devicePixelRatio || 1, 2);
    sW = innerWidth; sH = innerHeight;
    var w = Math.round(sW * sDpr), h = Math.round(sH * sDpr);
    if (sphEl.width !== w) sphEl.width = w;
    if (sphEl.height !== h) sphEl.height = h;
    sctx.setTransform(sDpr, 0, 0, sDpr, 0, 0);
  }

  function sphereFrame(t, dt) {
    if (SI && !SI.go) { SI.go = true; SI.t0 = t; }
    var W = sW, Hh = sH - HH, cx = W / 2, cy = HH + Hh / 2 - 10, k60 = dt / 16.7;
    // the exit runs the entrance's clock backwards, from wherever the zoom is now
    var SA = SI || SO, sp = SI ? t - SI.t0 : SO ? Math.max(0, SPH.end - (t - SO.t0) * SPH.exitSpeed) : 0;
    if (SA) {
      var zTo = SO ? SO.z0 : sphRest();
      L3.zoom = L3.zt = SPH.from + (zTo - SPH.from) * E_IN(part(sp, SPH.zoom[0], SPH.zoom[1]));
      setHover3(-1);
    } else L3.zoom += (L3.zt - L3.zoom) * (reduce ? 1 : Math.min(1, 0.15 * k60));
    var R = Math.min(W / 5.2, Hh / 3.6) * L3.zoom;
    // endless: a throw keeps going and eases into the slow spin; behind a story it glides to a stop
    var spin = paused || reduce ? 0 : SPIN, before = L3.yaw + L3.pitch;
    if (!L3.drag) {
      L3.vy += (spin - L3.vy) * Math.min(1, (paused ? 0.05 : 0.012) * k60);
      L3.vp *= Math.pow(0.985, k60);
      if (Math.abs(L3.vy) < 1e-6 && !spin) L3.vy = 0;
      if (Math.abs(L3.vp) < 1e-6) L3.vp = 0;
      L3.yaw += L3.vy * k60; L3.pitch += L3.vp * k60;
    }
    var cyw = Math.cos(L3.yaw), syw = Math.sin(L3.yaw), cp = Math.cos(L3.pitch), spn = Math.sin(L3.pitch);
    for (var i = 0; i < TILES.length; i++) {
      var T = TILES[i], x = T.p[0], y = T.p[1], z = T.p[2];
      var x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw, y2 = y * cp - z1 * spn, z2 = y * spn + z1 * cp;
      var k = PERSP3 / (PERSP3 - z2), w = R * TILE * k, px = cx + x1 * R * k, py = cy + y2 * R * k;
      if (SA) {   // flying in (or out): from straight out past the screen edge, along the line from the middle
        var fk = E_IN(part(sp, SPH.fly[0] + T.seed * SPH.fly[2], SPH.fly[1]));
        if (fk < 1) {
          var ddx = px - cx, ddy = py - cy, hh = w * 16 / 9, ff = Infinity;
          if (ddx > 0) ff = Math.min(ff, (W - px + w) / ddx); else if (ddx < 0) ff = Math.min(ff, (px + w) / -ddx);
          if (ddy > 0) ff = Math.min(ff, (sH - py + hh) / ddy); else if (ddy < 0) ff = Math.min(ff, (py + hh) / -ddy);
          ff = isFinite(ff) ? Math.max(0, ff) * (1 - fk) : 0;
          px += ddx * ff; py += ddy * ff;
        }
      }
      T.sx = px; T.sy = py; T.sz = z2; T.sw = w;
    }
    if (SI && sp >= SPH.end) SI = null;
    ORDERS.sort(function (a, b) { return a.sz - b.sz; });
    sctx.clearRect(0, 0, W, sH);
    sphereVideos(t, false); svSize = {};
    // hover grows a tile smoothly and lets go smoothly: each tile's own scale eases towards LIFT or 1
    var grow = L3.grow, ease = reduce ? 1 : Math.min(1, dt / LIFT_MS), lifted = [], anim = false;
    var hov = L3.hover >= 0 ? TILES[L3.hover] : null;
    if (hov && !grow[L3.hover]) grow[L3.hover] = 1;
    sctx.imageSmoothingQuality = "high";
    for (var j = 0; j < ORDERS.length; j++) {
      var D = ORDERS[j], gi = D.idx;
      if (grow[gi]) {
        var g = grow[gi] += ((D === hov ? LIFT : 1) - grow[gi]) * ease;
        if (Math.abs(g - (D === hov ? LIFT : 1)) > 0.01) anim = true;
        if (D !== hov && g < 1.02) delete grow[gi];
        else { lifted.push(D); continue; }
      }
      var hgt = D.sw * 16 / 9;
      if (D.sx + D.sw < 0 || D.sx - D.sw > W || D.sy + hgt < 0 || D.sy - hgt > sH) continue;
      if (D.film && D.sz > 0 && D.sw * sDpr >= 36) svSize[D.film] = Math.max(svSize[D.film] || 0, D.sw);
      drawTile(D, D.sx - D.sw / 2, D.sy - hgt / 2, D.sw, hgt, t);
    }
    // lifted tiles on top, the hovered one last, with a soft shadow that grows with them
    lifted.sort(function (a, b) { return (a === hov) - (b === hov) || grow[a.idx] - grow[b.idx]; });
    lifted.forEach(function (D) {
      var g = grow[D.idx], w2 = D.sw * g, h2 = D.sw * 16 / 9 * g, kk = (g - 1) / (LIFT - 1);
      sctx.shadowColor = "rgba(" + INK_RGB + "," + fix(0.35 * kk, 3) + ")"; sctx.shadowBlur = 18 * kk;
      if (D.film) svSize[D.film] = Math.max(svSize[D.film] || 0, w2);
      drawTile(D, D.sx - w2 / 2, D.sy - h2 / 2, w2, h2, t);
      if (D === hov) L3.hoverRect = rect(D.sx - w2 / 2, D.sy - h2 / 2, w2, h2);
    });
    sctx.shadowBlur = 0; sctx.shadowColor = "transparent";
    var fading = false;
    for (var key in IMG) if (IMG[key].t && t - IMG[key].t < 420) { fading = true; break; }
    var moving = L3.yaw + L3.pitch !== before || Math.abs(L3.zt - L3.zoom) > 0.0005;
    if (SO && t - SO.t0 > SPH.end / SPH.exitSpeed + 200) return false;   // the exit has played: the app switches now
    // with motion reduced there is no spin: the canvas rests until something changes
    return !!(SA || spin || moving || anim || L3.drag || L3.pinch || fading || Object.keys(SV).some(function (k) { return !SV[k].paused; }) || paused);
  }
  function pickTile(x, y) {
    for (var j = ORDERS.length - 1; j >= 0; j--) {   // front first
      var D = ORDERS[j], g = L3.grow[D.idx] || 1;
      if (Math.abs(x - D.sx) <= D.sw * g / 2 && Math.abs(y - D.sy) <= D.sw * 16 / 9 * g / 2) return D.idx;
    }
    return -1;
  }
  function setHover3(i) {
    if (L3.hover !== i) { L3.hover = i; if (i < 0) L3.hoverRect = null; }
    setCursor(i >= 0 && !paused && view === "sphere" && TILES[i] ? openLabel(TILES[i].s) : null);
  }
  function startSphere(prev) {
    HH = headerLine(); sizeSph(); buildTiles(); loadSphereImages();
    L3.drag = null; L3.pts = {}; L3.pinch = 0; L3.grow = {}; setHover3(-1);
    L3.phone = innerWidth <= 760;
    if (!reduce && prev !== "sphere") { SO = null; SI = { go: false, t0: 0 }; L3.zoom = L3.zt = SPH.from; }
    else { SI = SO = null; L3.zoom = L3.zt = sphRest(); }
    svAt = 0;
  }
  function leaveSphere() {
    SI = null; SO = { t0: now(), z0: L3.zoom }; setHover3(-1); L3.drag = null;
    Object.keys(SV).forEach(function (k) { SV[k].pause(); });
    wake();
    return Math.round(SPH.end / SPH.exitSpeed);
  }
  function parkSphere() {
    SI = SO = null; setHover3(-1); L3.drag = null; L3.pts = {}; L3.pinch = 0;
    dropSphereVideos();
    if (sctx) sctx.clearRect(0, 0, sW, sH);
    sphEl.width = sphEl.height = 1;   // let the backing store go while the view is away
  }

  // ---------- 3D input ----------
  function pinchDist() { var v = Object.keys(L3.pts).map(function (k) { return L3.pts[k]; }); return v.length < 2 ? 0 : Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y); }
  function sDown(e) {
    if (view !== "sphere" || paused) return;
    L3.pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { sphEl.setPointerCapture(e.pointerId); } catch (err) {}
    if (Object.keys(L3.pts).length === 2) { L3.pinch = pinchDist(); L3.pinchZ = L3.zt; L3.drag = null; L3.moved = true; wake(); return; }
    L3.drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: now() }; L3.moved = false;
    wake();
  }
  function sMove(e) {
    if (view !== "sphere" || paused) return;
    if (L3.pts[e.pointerId]) L3.pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (L3.pinch) { var d = pinchDist(); if (d) L3.zt = clamp(L3.pinchZ * d / L3.pinch, 0.3, 7); wake(); return; }
    if (L3.drag) {
      var dx = e.clientX - L3.drag.lx, dy = e.clientY - L3.drag.ly; L3.drag.lx = e.clientX; L3.drag.ly = e.clientY; L3.drag.t = now();
      if (Math.abs(e.clientX - L3.drag.x) + Math.abs(e.clientY - L3.drag.y) > 5) L3.moved = true;
      if (L3.moved) { L3.vy = dx * 0.006; L3.vp = dy * 0.006; L3.yaw += L3.vy; L3.pitch += L3.vp; setHover3(-1); wake(); return; }
    }
    if (e.pointerType === "mouse" && !SI && !SO) { setHover3(pickTile(e.clientX, e.clientY)); wake(); }
  }
  function sUp(e) {
    delete L3.pts[e.pointerId];
    if (L3.pinch) { if (Object.keys(L3.pts).length < 2) L3.pinch = 0; L3.drag = null; return; }
    var dragged = L3.moved, held = L3.drag && now() - L3.drag.t > 80; L3.drag = null;
    if (held && dragged) { L3.vy = 0; L3.vp = 0; }   // held still before letting go: no throw
    wake();
    if (dragged || e.type === "pointercancel" || view !== "sphere" || paused || SI || SO) return;
    var i = e.pointerType === "mouse" && L3.hover >= 0 ? L3.hover : pickTile(e.clientX, e.clientY);
    if (i < 0) return;
    var r = L3.hover === i && L3.hoverRect ? L3.hoverRect : rect(e.clientX - 20, e.clientY - 35, 40, 70);
    setHover3(-1);
    openSite(TILES[i].s);
  }
  function sWheel(e) {
    if (view !== "sphere") return;
    e.preventDefault();
    if (paused || SI || SO) return;
    var u = e.deltaMode === 1 ? 16 : 1, dz = e.ctrlKey ? e.deltaY * u * 0.01 : e.deltaY * u * 0.0015;
    L3.zt = clamp(L3.zt * Math.exp(-dz), 0.3, 7);
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) L3.vy += e.deltaX * u * 0.00035;
    wake();
  }

  // =====================================================================================================
  // switching
  // =====================================================================================================
  function show(v) {
    stageEl.classList.toggle("is-grid", v === "grid");
    stageEl.classList.toggle("is-sphere", v === "sphere");
  }
  function deactivate() {
    if (view === "grid") parkGrid();
    if (view === "sphere") parkSphere();
    view = null; halt(); show(null); setCursor(false);
    document.body.classList.remove("bare");
    mouse.on = false;
  }

  var Stage = window.Stage = {
    init: function (app) {
      if (inited) return; inited = true;
      App = app || window.App || {};
      var data = App.data || window.SITE || {};
      stories = (data.stories || []).slice();
      reduce = !!App.reduce;
      PHONE = !!(App.touch || matchMedia("(pointer: coarse)").matches) && Math.min(screen.width, screen.height) < 820;
      stageEl = document.getElementById("stage");
      if (!stageEl) return;
      worldEl = stageEl.querySelector(".world"); marksEl = stageEl.querySelector(".marks"); infosEl = stageEl.querySelector(".infos");
      introEl = stageEl.querySelector(".intro"); sphEl = stageEl.querySelector(".sph") || document.getElementById("sph");
      if (!introEl.firstElementChild) introEl.appendChild(document.createElement("i"));
      holeEl = introEl.firstElementChild;
      sctx = sphEl.getContext("2d");
      sphEl.width = sphEl.height = 1;
      readInk();
      ORDER = shuffle(stories.map(function (s, i) { return i; }), Math.random);
      // grid input
      stageEl.addEventListener("pointerdown", function (e) { if (e.target !== sphEl) onDown(e); });
      addEventListener("pointermove", onMove, { passive: true });
      addEventListener("pointerup", onUp); addEventListener("pointercancel", onUp);
      addEventListener("blur", function () { if (drag) { drag = null; wake(); } mouse.on = false; });
      document.addEventListener("pointerleave", function () { mouse.on = false; if (view === "grid") wake(); });
      stageEl.addEventListener("wheel", function (e) { if (e.target !== sphEl) onWheel(e); }, { passive: false });
      addEventListener("keydown", onKey);
      // 3D input
      sphEl.addEventListener("pointerdown", sDown);
      sphEl.addEventListener("pointermove", sMove);
      sphEl.addEventListener("pointerup", sUp); sphEl.addEventListener("pointercancel", sUp);
      sphEl.addEventListener("pointerleave", function () { if (view === "sphere") { setHover3(-1); wake(); } });
      sphEl.addEventListener("wheel", sWheel, { passive: false });
      // a hidden page: films stop; the loop picks up again when it shows
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) { halt(); stopAllGridVideos(); Object.keys(SV).forEach(function (k) { SV[k].pause(); }); }
        else wake();
      });
      // body[data-view] moved away from the stage without an enter(): stop everything
      new MutationObserver(function () {
        var v = document.body.dataset.view;
        if (view && v !== "grid" && v !== "sphere") deactivate();
      }).observe(document.body, { attributes: true, attributeFilter: ["data-view"] });
      var rz = 0;
      addEventListener("resize", function () { if (!rz) rz = requestAnimationFrame(function () { rz = 0; Stage.resize(); }); });
    },
    preload: function (v) {
      if (!inited) return;
      if (v === "sphere") { buildTiles(); loadSphereImages(); }
      if (v === "grid") {
        if (!G) gridBase();
        var keep = { x: PAN.x, y: PAN.y };
        PAN.x = PAN.y = 0; ZM = 0; gridLayout();
        var aim = snapAim(0, 0);
        if (aim) { PAN.x = aim.dx; PAN.y = aim.dy; gridLayout(); }
        loadNear();
        PAN.x = keep.x; PAN.y = keep.y;
      }
    },
    enter: function (v, prev) {
      if (!inited) return;
      if (v !== "grid" && v !== "sphere") { deactivate(); return; }
      if (view && view !== v) { if (view === "grid") parkGrid(); else parkSphere(); }
      document.body.classList.remove("bare");
      paused = false; readInk();
      view = v; show(v);
      if (v === "grid") startGrid(); else startSphere(prev);
      halt(); wake();
    },
    leave: function (v) {
      if (!inited || reduce) return 0;
      paused = false;
      if (v === "grid" && view === "grid") return leaveGrid();
      if (v === "sphere" && view === "sphere") return leaveSphere();
      return 0;
    },
    pause: function () {
      if (paused) return;
      paused = true; pausedAt = now();
      hoverCard = null; drag = null; L3.drag = null; setHover3(-1); setCursor(false);
      stopAllGridVideos(); Object.keys(SV).forEach(function (k) { SV[k].pause(); });
      wake();   // let things glide to a stop; the loop ends on its own
    },
    resume: function () {
      if (!paused) return;
      paused = false; svAt = vidAt = 0;
      wake();
    },
    resize: function () {
      if (!inited) return;
      HH = headerLine();
      if (view === "grid") {
        var keep = INTRO || OUTRO ? null : true;
        G = null; gridBase(); bowlStep(0); gridLayout();
        if (keep) { lastInput = now() - SNAP_WAIT; snap = "idle"; SN = null; }
        drawGrid(16);
      } else G = null;
      if (view === "sphere") {
        sizeSph();
        var ph = innerWidth <= 760;
        if (ph !== L3.phone) { L3.phone = ph; if (!SI && !SO) L3.zt = sphRest(); }
      }
      wake();
    }
  };
})();
