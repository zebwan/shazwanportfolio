/* Lab: seven small code experiments, drawn with Canvas 2D (no WebGL, no libraries).
   They run in the footer's Lab box (LabKit.box), full screen on /lab (labpage.js, through LabKit.mount),
   inside a story's "lab" slide (LabKit.mount) and as still frames on cards (LabKit.poster).
   Colours come from the CSS variables --bg / --fg (--c-accent is read too); the wordmark is SITE.site.wordmark
   set in var(--font). Everything pauses while off screen or while the tab is hidden. */
(function () {
  "use strict";
  var SITE = window.SITE || {}, SS = SITE.site || {};
  var WORD = SS.wordmark || "SHAZWANSITES", FIRST = SS.first || "Shazwan", EST = SS.est || "2024";
  function mq(q) { try { return matchMedia(q).matches; } catch (e) { return false; } }
  var COARSE = mq("(pointer: coarse)");
  var PHONE = COARSE && Math.min(screen.width, screen.height) < 820;
  var REDUCE = mq("(prefers-reduced-motion: reduce)");
  var DPR_MAX = 2, PX_BUDGET = 6e6;   // device pixels per canvas: sharp on a phone, never a 15-megapixel canvas on a big screen
  var HOLD = 260, SLOP = 10;          // phones: hold this long, moving less than this, to grab the box
  var DEF = { bg: "#FFFCF2", fg: "#252422", ac: "#EB5E28", font: '"General Sans", "Helvetica Neue", Helvetica, Arial, sans-serif' };
  function noop() {}
  function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }

  // ---------- colours and type ----------
  var probe = document.createElement("canvas").getContext("2d");
  function colour(v, d) { v = (v || "").trim(); if (!v) return d; probe.fillStyle = d; probe.fillStyle = v; return probe.fillStyle; }
  function readTheme(node) {
    var cs = getComputedStyle(node || document.documentElement);
    return {
      bg: colour(cs.getPropertyValue("--bg"), DEF.bg), fg: colour(cs.getPropertyValue("--fg"), DEF.fg),
      ac: colour(cs.getPropertyValue("--c-accent"), DEF.ac), font: (cs.getPropertyValue("--font") || "").trim() || DEF.font
    };
  }
  var measure = document.createElement("canvas").getContext("2d");
  // canvas text does not make the browser fetch a web font: ask for both weights, then redraw whatever measured text
  var fontsReady = !document.fonts, fontWait = [];
  function onFonts(fn) { if (fontsReady) return false; fontWait.push(fn); return true; }
  if (document.fonts) {
    var fam = readTheme(document.documentElement).font;
    Promise.all([document.fonts.load("400 64px " + fam, WORD), document.fonts.load("500 64px " + fam, WORD)])
      .catch(noop).then(function () { return document.fonts.ready; }).catch(noop)
      .then(function () { fontsReady = true; var w = fontWait.splice(0); w.forEach(function (f) { try { f(); } catch (e) {} }); });
  }

  function roundRect(c, x, y, w, h, r) {
    if (c.roundRect) { c.roundRect(x, y, w, h, r); return; }
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  // narrow boxes: a single long word goes on two lines (as the reference stacks words there), so it can be big
  function stack(t, w) {
    if (w >= 700 || /[\s]/.test(t) || t.length < 6) return t;
    var m = t.match(/^(.{3,}?)(sites)$/i); if (m) return m[1] + "\n" + m[2];   // SHAZWAN / SITES
    var k = Math.ceil(t.length / 2); return t.slice(0, k) + "\n" + t.slice(k);
  }
  // the typed experiments: a key adds to the text, Backspace takes away
  function typeKey(e, C, multiline) {
    if (e.key === "Backspace") C.text = C.text.slice(0, -1);
    else if (e.key === "Enter" && multiline) C.text += "\n";
    else if (e.key.length === 1) C.text += e.key;
    else return false;
    return true;
  }

  // ---------- the experiments ----------
  // Each is a factory given its runner R (size R.w x R.h, pointer R.px/R.py/R.inside/R.down/R.mouse, colours R.col,
  // font R.font). C = its settings; controls = [key, label, min, max, step] | [key, label, "toggle"|"text"|"button"].
  var EXP = {};

  // Grid: overlapping squares, rounder the nearer the pointer; click (or the toggle) inverts it
  EXP.grid = function (R) {
    return {
      name: "Grid", hint: "Move around. Click to flip.", phint: "Hold, then drag. Tap to flip.", thint: "Drag around. Tap to flip.",
      C: { size: 80, reach: 250, flip: false },
      controls: [["size", "Square size", 40, 160, 5], ["reach", "Reach", 40, 800, 10], ["flip", "Inverted", "toggle"]],
      start: noop,
      inv: function () { return this.C.flip; },
      click: function () { this.C.flip = !this.C.flip; R.sync(); },
      pose: function () { R.px = R.w * 0.62; R.py = R.h * 0.4; R.inside = true; this.C.size = Math.max(40, Math.min(80, Math.round(R.w / 7 / 5) * 5)); },
      draw: function (c, w, h) {
        var C = this.C, S = C.size, P = -S / 4, st = S + P, RR = C.reach, fl = C.flip;
        var bg = fl ? R.col.fg : R.col.bg, fg = fl ? R.col.bg : R.col.fg;
        c.fillStyle = bg; c.fillRect(0, 0, w, h);
        var cols = Math.max(1, Math.floor((w - P) / st)), rows = Math.max(1, Math.floor((h - P) / st));
        var mx = (w - (cols * st - P)) / 2, my = (h - (rows * st - P)) / 2;
        c.strokeStyle = fg; c.lineWidth = 1;
        for (var i = 0; i < rows; i++) for (var j = 0; j < cols; j++) {
          var x = mx + j * st, y = my + i * st;
          var d = Math.max(Math.abs(R.px - x - S / 2), Math.abs(R.py - y - S / 2));
          var r = fl ? (d < RR ? d / RR * S / 2 : S / 2) : (1 - Math.min(d, RR) / RR) * S * 0.5625;
          c.beginPath(); roundRect(c, x + 0.5, y + 0.5, S, S, Math.min(S / 2, r)); c.fill(); c.stroke();
        }
      }
    };
  };

  // Line Type: the text drawn as horizontal lines that thicken inside the letters, slowly rolling down
  EXP["line-type"] = function (R) {
    return {
      name: "Line Type", hint: "Type to write. Backspace deletes.", typed: true,
      C: { text: WORD, lines: 13, size: 100, speed: 1 },
      controls: [["text", "Text", "text"], ["lines", "Line spacing", 10, 60, 1], ["size", "Text size", 40, 160, 5], ["speed", "Speed", 0, 4, 0.1]],
      start: function () { this.off = this.off || 0; this.buf = this.buf || document.createElement("canvas"); this.dirty = true; },
      change: function () { this.dirty = true; },
      remake: function () { this.dirty = true; },
      key: function (e) { if (!typeKey(e, this.C, true)) return false; this.dirty = true; R.sync(); return true; },
      pose: function () { this.off = R.h * 0.3; this.C.lines = 9; },
      draw: function (c, w, h, dt) {
        var C = this.C, b = this.buf, bw = Math.max(1, Math.ceil(w)), bh = Math.max(1, Math.ceil(h));
        if (b.width !== bw || b.height !== bh) { b.width = bw; b.height = bh; this.dirty = true; }
        if (this.dirty) {
          var x = b.getContext("2d", { willReadFrequently: true }), lines = stack(C.text, w).split("\n");
          var size = Math.min(h / Math.max(2, lines.length) * 0.92, w * 0.28) * C.size / 100;
          x.font = "400 " + size + "px " + R.font;   // at 100% never wider than the box
          var widest = Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; }));
          if (C.size <= 100 && widest > w - 32) size *= (w - 32) / widest;
          x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#fff"; x.fillRect(0, 0, bw, bh);
          x.fillStyle = "#000"; x.font = "400 " + size + "px " + R.font; x.textBaseline = "top";
          lines.forEach(function (l, i) { x.fillText(l, 16, 8 + i * size * 1.02); });
          this.px = x.getImageData(0, 0, bw, bh).data; this.dirty = false;
        }
        var SP = C.lines, d = this.px, thick = Math.max(0, SP - 3);
        this.off = (this.off + dt * 0.06 * C.speed) % bh;
        c.fillStyle = R.col.bg; c.fillRect(0, 0, w, h); c.fillStyle = R.col.fg;
        for (var y = 0; y < h; y += SP) {
          var row = Math.floor(((y - this.off) % bh + bh) % bh) * bw * 4, runX = 0, runT = -1;
          for (var X = 0; X <= bw; X++) {   // runs of one thickness become one rectangle
            var t = X < bw ? Math.round(1 + (1 - d[row + X * 4] / 255) * thick) : -2;
            if (t !== runT) { if (runT > 0) c.fillRect(runX, y - runT / 2, X - runX, runT); runX = X; runT = t; }
          }
        }
      }
    };
  };

  // ASCII: the text as a field of characters (the name and the year as filler), rolling sideways
  EXP.ascii = function (R) {
    var FILL = ("ShazwanSites→Est" + EST).split(""), BLACK = "◖";
    return {
      name: "ASCII", hint: "Type a message.", typed: true, dom: true,
      C: { text: WORD, cell: 10, speed: 8 },
      controls: [["text", "Text", "text"], ["cell", "Character size", 6, 20, 1], ["speed", "Speed", 0, 20, 1]],
      start: function () { this.t = 0; this.make(); },
      change: function () { this.make(); },
      remake: function () { this.make(); },
      key: function (e) { if (!typeKey(e, this.C, false)) return false; this.make(); R.sync(); return true; },
      make: function () {
        if (!R.w || !R.h) return;
        var cw = this.C.cell; measure.font = cw + "px " + R.font;
        var avg = measure.measureText(FILL.join("") + BLACK + BLACK + BLACK).width / (FILL.length + 3) || cw * 0.6;
        var cols = Math.max(1, Math.floor(R.w / avg)), rows = Math.max(1, Math.floor(R.h / cw));
        var cv = this.tiny || (this.tiny = document.createElement("canvas")); cv.width = cols; cv.height = rows;
        var x = cv.getContext("2d", { willReadFrequently: true });
        x.fillStyle = "#000"; x.fillRect(0, 0, cols, rows); x.fillStyle = "#fff";
        var L = stack(this.C.text, R.w).split("\n"), fs = Math.round(rows * 0.6 / L.length); x.font = "500 " + fs + "px " + R.font;
        var tw = Math.max.apply(null, L.map(function (l) { return x.measureText(l).width; }));
        if (tw > cols * 0.94) { fs = Math.floor(fs * cols * 0.94 / tw); x.font = "500 " + fs + "px " + R.font; }
        x.textAlign = "center"; x.textBaseline = "middle";
        L.forEach(function (l, i) { x.fillText(l, cols / 2, rows / 2 + (i - (L.length - 1) / 2) * fs * 0.92); });
        var d = x.getImageData(0, 0, cols, rows).data, k = 0; this.rows = [];
        for (var r = 0; r < rows; r++) {
          var s = ""; for (var q = 0; q < cols; q++) s += d[(r * cols + q) * 4] > 128 ? BLACK : FILL[k++ % FILL.length];
          this.rows.push(s);
        }
        this.cw = cw; this.show();
      },
      show: function () {
        if (!R.pre) return;
        R.pre.style.fontSize = R.pre.style.lineHeight = this.cw + "px"; R.pre.textContent = this.rows.join("\n");
      },
      draw: function (c, w, h, dt) {
        if (!this.C.speed || !this.rows) return;
        this.t += dt; if (this.t < 1000 / this.C.speed) return; this.t = 0;
        this.rows = this.rows.map(function (r) { return r.slice(1) + r[0]; }); this.show();
      },
      paint: function (c, w, h) {   // posters: the same field, drawn on the canvas
        c.fillStyle = R.col.bg; c.fillRect(0, 0, w, h);
        if (!this.rows) return;
        c.fillStyle = R.col.fg; c.font = this.cw + "px " + R.font; c.textAlign = "center"; c.textBaseline = "middle";
        var top = (h - this.rows.length * this.cw) / 2;
        for (var i = 0; i < this.rows.length; i++) c.fillText(this.rows[i], w / 2, top + (i + 0.5) * this.cw);
      }
    };
  };

  // Murmuration: letters that gather into the word and scatter from the pointer
  EXP.murmuration = function (R) {
    return {
      name: "Murmuration", hint: "Chase the letters.", phint: "Hold, then drag to chase the letters.", thint: "Drag to chase the letters.",
      C: { text: WORD, count: PHONE ? 700 : 1600, reach: 160 },
      controls: [["text", "Text", "text"], ["count", "Letters", 200, PHONE ? 1200 : 3000, 100], ["reach", "Scare distance", 40, 400, 10]],
      start: function () { this.p = this.p || []; this.make(); },
      change: function (k) { if (k !== "reach") this.make(); },
      remake: function () { this.make(); },
      make: function () {
        var w = R.w, h = R.h; if (!w || !h) return;
        var b = this.buf || (this.buf = document.createElement("canvas")); b.width = Math.ceil(w); b.height = Math.ceil(h);
        var txt = this.C.text || " ", L = w < 700 ? stack(txt, w).split(/[ \n]/) : [txt];
        var x = b.getContext("2d", { willReadFrequently: true }), size = Math.min(h * 0.42 / L.length * 1.6, 400);
        x.font = "500 " + size + "px " + R.font;
        var widest = Math.max.apply(null, L.map(function (l) { return x.measureText(l).width; }));
        if (widest > w * 0.9) size *= w * 0.9 / widest;
        x.clearRect(0, 0, b.width, b.height);
        x.fillStyle = "#000"; x.font = "500 " + size + "px " + R.font; x.textAlign = "center"; x.textBaseline = "middle";
        L.forEach(function (l, i) { x.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * size * 1.05); });
        var d = x.getImageData(0, 0, b.width, b.height).data, pts = [];
        for (var yy = 0; yy < b.height; yy += 3) for (var xx = 0; xx < b.width; xx += 3) if (d[(yy * b.width + xx) * 4 + 3] > 128) pts.push(xx, yy);
        // thinned evenly to the Letters setting, and never denser than a letter per ~20px² of the word (a small box
        // otherwise piles them into a smudge; on a big screen the setting is always the limit)
        var n = pts.length / 2, MAX = Math.min(this.C.count, Math.max(160, n * 9 / 20)), keep = Math.min(1, MAX / n), acc = 0, T = [];
        for (var i = 0; i < n; i++) { acc += keep; if (acc >= 1) { acc -= 1; T.push(pts[2 * i], pts[2 * i + 1]); } }   // thinned evenly
        var letters = (this.C.text.replace(/\s+/g, "") || WORD).toUpperCase(), old = this.p, P = [];
        for (var j = 0; j < T.length / 2; j++) {
          var o = old[j];
          P.push({ x: o ? o.x : Math.random() * w, y: o ? o.y : Math.random() * h, vx: o ? o.vx : 0, vy: o ? o.vy : 0, tx: T[2 * j], ty: T[2 * j + 1], ch: letters[j % letters.length] });
        }
        this.p = P;
      },
      pose: function () { this.p.forEach(function (p) { p.x = p.tx + (Math.random() - 0.5) * 6; p.y = p.ty + (Math.random() - 0.5) * 6; }); },
      draw: function (c, w, h, dt) {
        var k = Math.min(2, dt / 16.7), t = performance.now() / 1000, RR = this.C.reach, px = R.px, py = R.py, damp = Math.pow(0.9, k);
        c.fillStyle = R.col.bg; c.fillRect(0, 0, w, h); c.fillStyle = R.col.fg;
        c.font = (w < 700 ? 9 : 11) + "px " + R.font; c.textAlign = "center"; c.textBaseline = "middle";
        for (var i = 0, P = this.p, n = P.length; i < n; i++) {
          var p = P[i];
          var ax = (p.tx - p.x) * 0.012 + Math.sin(t * 1.3 + i) * 0.06, ay = (p.ty - p.y) * 0.012 + Math.cos(t * 1.1 + i * 0.7) * 0.06;
          var dx = p.x - px, dy = p.y - py, dd = dx * dx + dy * dy;
          if (dd < RR * RR && dd > 1) { var dl = Math.sqrt(dd), f = (1 - dl / RR) * 2.2 / dl; ax += dx * f; ay += dy * f; }
          p.vx = (p.vx + ax * k) * damp; p.vy = (p.vy + ay * k) * damp;
          p.x += p.vx * k; p.y += p.vy * k;
          c.fillText(p.ch, p.x, p.y);
        }
      }
    };
  };

  // Particles: a grid of plus shapes on springs; pressing dents it and the dent runs out as a ripple that fades
  EXP.particles = function (R) {
    return {
      name: "Particles", hint: "Press and drag to send ripples through the grid.", phint: "Hold, then drag to send ripples through the grid.", thint: "Drag to send ripples through the grid.",
      C: { spacing: 20, size: 1, calm: 3 },
      controls: [["spacing", "Spacing", 12, 48, 1], ["size", "Size", 0.4, 2.5, 0.1], ["calm", "Calm", 0, 10, 0.5]],
      start: function () { this.grid(); },
      change: function (k) { if (k === "spacing") this.grid(); this.still = 0; },
      remake: function () { this.still = 0; },
      grid: function () {
        var W = this.C.spacing; this.cols = Math.max(1, Math.floor(R.w / W)); this.rows = Math.max(1, Math.floor(R.h / W));
        var n = this.cols * this.rows; this.z = new Float32Array(n); this.vz = new Float32Array(n); this.zp = new Float32Array(n);
        this.e = 0; this.still = 0; this.gen = -1;
      },
      step: function (w, h, press) {
        var C = this.C, W = C.spacing, cols = this.cols, rows = this.rows, z = this.z, vz = this.vz, zp = this.zp;
        var dx = (w - (cols - 1) * W) / 2, dy = (h - (rows - 1) * W) / 2;
        if (press) {   // less goes in as the grid fills with energy: a long drag tops out
          var j = Math.round((R.px - dx) / W - 0.25), i = Math.round((R.py - dy) / W - 0.25), room = 1 - this.e / (0.6 * cols * rows);
          if (j >= 0 && j < cols && i >= 0 && i < rows && room > 0) z[i * cols + j] -= 1.8 * Math.min(1, room * 2);
        }
        zp.set(z);
        var damp = 0.001 + C.calm * C.calm * 0.0004, moved = 0, e = 0;
        for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {   // each spring reads last frame's depths: stable
          var k = r * cols + q, zk = zp[k], a = 0;
          if (q > 0) a += zp[k - 1] - zk; if (q < cols - 1) a += zp[k + 1] - zk;
          if (r > 0) a += zp[k - cols] - zk; if (r < rows - 1) a += zp[k + cols] - zk;
          var v = vz[k] + a * 0.01; v -= zk * 0.005; v -= v * damp;
          var nz = zk + v;
          if (nz > 8) { nz = 8; if (v > 0) v = 0; } else if (nz < -8) { nz = -8; if (v < 0) v = 0; }
          vz[k] = v; z[k] = nz; e += nz * nz + v * v;
          var dz = Math.abs(nz - zk); if (dz > moved) moved = dz;
        }
        this.e = e; return moved;
      },
      paint: function (c, w, h) {
        var C = this.C, W = C.spacing, cols = this.cols, rows = this.rows, z = this.z;
        var dx = (w - (cols - 1) * W) / 2, dy = (h - (rows - 1) * W) / 2;
        c.fillStyle = R.col.bg; c.fillRect(0, 0, w, h); c.fillStyle = R.col.fg;
        var div = 15.5, ext = 40.48, gain = C.size * 4 - 1;
        var cap = Math.max(1.4 * W, 1.15 * C.size * 4 * ext / div) * div / ext, kn = 0.7 * cap;
        for (var r = 0; r < rows; r++) {
          var y0 = dy + r * W;
          for (var q = 0; q < cols; q++) {
            var rr = 1 + gain * (z[r * cols + q] + 1), ab = Math.abs(rr);   // the size eases into its cap, never past it
            if (ab > kn) { var cc = kn + (cap - kn) * Math.tanh((ab - kn) / (cap - kn)); rr = rr < 0 ? -cc : cc; }
            var sc = rr / div, x0 = dx + q * W;   // the plus: two bars, scaled about the corner (flipped when negative)
            c.fillRect(x0, y0 + 14.96 * sc, 40.48 * sc, 8.96 * sc); c.fillRect(x0 + 15.6 * sc, y0, 9.6 * sc, 38.88 * sc);
          }
        }
      },
      pose: function () {
        R.px = R.w * 0.5; R.py = R.h * 0.45;
        for (var i = 0; i < 70; i++) this.step(R.w, R.h, i < 6);
      },
      draw: function (c, w, h) {
        var W = this.C.spacing;
        if (this.cols !== Math.max(1, Math.floor(w / W)) || this.rows !== Math.max(1, Math.floor(h / W))) this.grid();
        if (this.gen !== R.gen) { this.gen = R.gen; this.still = 0; }   // a resize or new colours: the canvas needs painting
        var press = R.down && R.inside;
        if (press) this.still = 0;
        if (this.still > 30) return;   // at rest the last frame stays on the canvas
        var moved = this.step(w, h, press);
        this.paint(c, w, h);
        if (!R.down && moved < 0.01) this.still++; else this.still = 0;
      }
    };
  };

  // Click Particles: half circles (the mark's shape) pushed along by an invisible leader that follows the pointer
  EXP["click-particles"] = function (R) {
    var MAX = 5000;
    return {
      name: "Click Particles", hint: "Move around. Click to scatter.", phint: "Hold, then drag. Tap to scatter.", thint: "Drag around. Tap to scatter.",
      C: { count: 0, size: 1 },
      controls: [["count", "Shapes", 300, PHONE ? 2000 : 5000, 50], ["size", "Size", 0.4, 2, 0.1]],
      start: function () {
        if (!this.px) { this.px = new Float32Array(MAX); this.py = new Float32Array(MAX); this.vx = new Float32Array(MAX); this.vy = new Float32Array(MAX); this.ang = new Float32Array(MAX); }
        if (!this.C.count) this.C.count = Math.round(Math.max(300, Math.min(PHONE ? 2000 : 5000, 2000 * R.w * R.h / (1440 * 900))) / 50) * 50;
        this.lx = this.tx = R.w / 2; this.ly = this.ty = R.h / 2; this.lvx = this.lvy = 0;
        this.scatter();
      },
      remake: function () { this.scatter(); },
      pose: function () { this.C.count = Math.max(40, Math.round(2000 * R.w * R.h / (1440 * 900))); },
      scatter: function () {
        for (var i = 0; i < MAX; i++) { this.px[i] = Math.random() * R.w; this.py[i] = Math.random() * R.h; this.vx[i] = this.vy[i] = 0; this.ang[i] = Math.random() * Math.PI * 2; }
      },
      click: function () { this.scatter(); },
      step: function (w, h) {
        this.lvx = this.lvx * 0.5 + (this.tx - this.lx) * 0.1; this.lvy = this.lvy * 0.5 + (this.ty - this.ly) * 0.1;
        this.lx += this.lvx; this.ly += this.lvy;
        var lx = this.lx, ly = this.ly, lvx = this.lvx, lvy = this.lvy, px = this.px, py = this.py, vx = this.vx, vy = this.vy;
        for (var i = 0, N = Math.min(this.C.count, MAX); i < N; i++) {
          var dx = lx - px[i], dy = ly - py[i], k = Math.min(1, 100 / (dx * dx + dy * dy));
          var ux = vx[i] * 0.95 + (lvx - vx[i]) * k, uy = vy[i] * 0.95 + (lvy - vy[i]) * k;
          if (!(ux === ux)) ux = 0; if (!(uy === uy)) uy = 0;
          px[i] += ux; py[i] += uy;
          if ((px[i] < 0 && ux < 0) || (px[i] > w && ux > 0)) ux = -ux;
          if ((py[i] < 0 && uy < 0) || (py[i] > h && uy > 0)) uy = -uy;
          vx[i] = ux; vy[i] = uy;
        }
      },
      paint: function (c, w, h) {
        var px = this.px, py = this.py, ang = this.ang, r = 95.455 * 0.2 * this.C.size, PI = Math.PI;
        c.fillStyle = R.col.bg; c.fillRect(0, 0, w, h); c.fillStyle = R.col.fg;
        c.beginPath();   // one path for all of them: a single fill
        for (var i = 0, N = Math.min(this.C.count, MAX); i < N; i++) {
          var a = ang[i], x = px[i], y = py[i];
          c.moveTo(x, y); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r, a + PI, a + PI * 2, true); c.closePath();
        }
        c.fill();
      },
      draw: function (c, w, h) {
        if (R.inside) { this.tx = R.px; this.ty = R.py; }   // off the box the leader stays where it was
        this.step(w, h); this.paint(c, w, h);
      }
    };
  };

  // Draw: the wordmark stamped wherever the pointer goes (a drag on touch); the stamps stay
  EXP.draw = function (R) {
    return {
      name: "Draw", hint: "Move to draw with the name.", phint: "Hold, then drag to draw with the name.", thint: "Drag to draw with the name.",
      C: { size: 1 },
      controls: [["size", "Size", 0.3, 3, 0.1], ["clear", "Clear", "button"]],
      start: function () { this.st = []; this.done = -1; this.lx = this.ly = null; },
      act: function (k) { if (k === "clear") { this.st = []; this.done = -1; } },
      remake: function () { this.base = 0; this.done = -1; },
      fs: function () {   // the font size that makes the word about 112px wide at size 1
        if (!this.base) { measure.font = "500 100px " + R.font; this.base = 100 * 112 / (measure.measureText(WORD).width || 400); }
        return this.base;
      },
      pose: function () {
        var w = R.w, h = R.h, n = Math.round(w * 1.1);
        for (var i = 0; i <= n; i += 3) { var t = i / n; var sz = Math.min(1, w / 520); this.st.push(w * 0.5 + (w * 0.5 - 70 * sz) * (2 * t - 1), h * (0.5 + 0.22 * Math.sin(t * Math.PI * 3) * (1 - 0.4 * t)), sz); }
      },
      draw: function (c, w, h) {
        var drawing = R.inside && (R.down || R.mouse), st = this.st;
        if (drawing && (R.px !== this.lx || R.py !== this.ly)) { st.push(R.px, R.py, this.C.size); this.lx = R.px; this.ly = R.py; }
        if (this.gen !== R.gen || this.done < 0) { this.gen = R.gen; c.fillStyle = R.col.bg; c.fillRect(0, 0, w, h); this.done = 0; }   // resize, new colours, Clear: all again
        if (this.done === st.length) return;
        var fs = this.fs(), last = -1;
        c.fillStyle = R.col.fg; c.textAlign = "center"; c.textBaseline = "middle";
        for (var i = this.done; i < st.length; i += 3) {
          if (st[i + 2] !== last) { last = st[i + 2]; c.font = "500 " + (fs * last).toFixed(2) + "px " + R.font; }
          c.fillText(WORD, st[i], st[i + 1]);
        }
        this.done = st.length;
      }
    };
  };

  var SLUGS = ["grid", "line-type", "ascii", "murmuration", "particles", "click-particles", "draw"];
  var LIST = (SITE.experiments || []).filter(function (x) { return EXP[x.slug]; });
  if (!LIST.length) LIST = SLUGS.map(function (s) { return { slug: s, t: EXP[s]({}).name, info: "" }; });

  // ---------- one running experiment: a runner ----------
  var RUNNERS = [];
  function runner(o) {
    var root = o.root, cv = o.canvas, ctx = cv.getContext("2d");
    var R = {
      root: root, cv: cv, pre: o.pre || null, ui: o.ui || null,
      w: 0, h: 0, dpr: 1, px: -1e4, py: -1e4, inside: false, down: false, mouse: false, hold: false,
      on: !o.observe, alive: true, raf: 0, last: 0, gen: 0, inv: null, min: !!o.min, X: null, slug: null, cache: {}, heldAt: 0
    };
    R.col = readTheme(root); R.font = R.col.font;
    var uiSel = o.uiSel || ".lab-ui";
    var wait = 0, fadeT = 0, swapN = 0;

    function size() {
      var w = root.clientWidth, h = root.clientHeight;   // layout size: a scaled frame (a story opening) keeps its own pixels
      if (w < 2 || h < 2) return false;
      var d = Math.min(window.devicePixelRatio || 1, DPR_MAX);
      if (w * h * d * d > PX_BUDGET) d = Math.max(1, Math.sqrt(PX_BUDGET / (w * h)));
      var cw = Math.round(w * d), ch = Math.round(h * d), changed = w !== R.w || h !== R.h;
      R.w = w; R.h = h; R.dpr = d;
      if (cw !== cv.width || ch !== cv.height) { cv.width = cw; cv.height = ch; R.gen++; changed = true; }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      return changed;
    }
    function running() { return R.alive && R.on && !document.hidden && R.X; }
    function frame(now) {
      R.raf = 0;
      if (!running()) return;
      if ((o.gate && !o.gate()) || (!R.w && !size())) { wait = setTimeout(kick, 400); return; }   // not on show yet: look again soon
      var dt = Math.min(50, now - (R.last || now)); R.last = now;
      if (!R.inside) { R.px = -1e4; R.py = -1e4; }
      R.X.draw(ctx, R.w, R.h, dt);
      applyInv();
      R.raf = requestAnimationFrame(frame);
    }
    function kick() { clearTimeout(wait); if (!R.raf && running()) { R.last = 0; R.raf = requestAnimationFrame(frame); } }
    function applyInv() {
      var v = !!(R.X && R.X.inv && R.X.inv());
      if (v === R.inv) return;
      R.inv = v; root.classList.toggle("inv", v); if (o.onInv) o.onInv(v);
    }
    R.kick = kick;
    R.resize = function () { if (size() && R.X && R.X.remake) R.X.remake(); kick(); };
    R.recolour = function () {
      var c = readTheme(root);
      if (c.bg === R.col.bg && c.fg === R.col.fg && c.ac === R.col.ac && c.font === R.col.font) return;
      var f = c.font !== R.font; R.col = c; R.font = c.font; R.gen++;
      if (f && R.X && R.X.remake) R.X.remake();
      kick();
    };
    R.fonts = function () { if (R.X && R.X.remake) R.X.remake(); R.gen++; kick(); };
    R.colors = function () { return { bg: R.inv ? R.col.fg : R.col.bg, fg: R.inv ? R.col.bg : R.col.fg, ac: R.col.ac }; };

    // the panel: a heading that folds it (folded at first on phones), then a row per control
    function build(anim) {
      var ui = R.ui, X = R.X; if (!ui) return;
      var h0 = anim ? ui.offsetHeight : 0;
      ui.textContent = "";
      var hd = el("button", "lab-ui-hd"), b = el("b"), sp = el("span"), ic = el("i");
      hd.type = "button"; hd.setAttribute("aria-expanded", String(!R.min)); ic.setAttribute("aria-hidden", "true");
      b.textContent = X.name;
      sp.textContent = X.typed && COARSE ? "Edit the text below." : (o.hold && X.phint) || (COARSE && X.thint) || X.hint;
      hd.appendChild(b); hd.appendChild(sp); hd.appendChild(ic);
      hd.addEventListener("click", function () {
        R.min = !R.min; ui.classList.toggle("min", R.min); hd.setAttribute("aria-expanded", String(!R.min));
        if (o.onFold) o.onFold(R.min);
      });
      ui.classList.toggle("min", R.min);
      var body = el("div", "lab-ui-body"), inner = el("div", "lab-ui-in");
      body.appendChild(inner);
      X.controls.forEach(function (ct) {
        var key = ct[0], kind = ct[2];
        if (kind === "button") {   // an action (Draw's Clear)
          var bt = el("button", "lab-ui-btn"); bt.type = "button"; bt.textContent = ct[1];
          bt.addEventListener("click", function () { if (X.act) X.act(key); });
          inner.appendChild(bt); return;
        }
        var row = el("label", "lab-ui-row"), name = el("span"), inp; row.dataset.k = key;
        name.textContent = ct[1]; row.appendChild(name);
        if (kind === "text") {
          inp = el("textarea"); inp.rows = 2; inp.spellcheck = false; inp.value = X.C[key];
          inp.setAttribute("autocapitalize", "characters"); inp.setAttribute("autocomplete", "off");
          inp.addEventListener("input", function () { X.C[key] = inp.value; if (X.change) X.change(key); });
          row.classList.add("is-text"); row.appendChild(inp);
        } else if (kind === "toggle") {
          inp = el("input"); inp.type = "checkbox"; inp.checked = !!X.C[key];
          inp.addEventListener("change", function () { X.C[key] = inp.checked; if (X.change) X.change(key); kick(); });
          row.classList.add("is-toggle"); row.appendChild(inp);
        } else {
          inp = el("input"); inp.type = "range"; inp.min = ct[2]; inp.max = ct[3]; inp.step = ct[4]; inp.value = X.C[key];
          var out = el("output"); out.textContent = X.C[key];
          inp.addEventListener("input", function () { X.C[key] = +inp.value; out.textContent = inp.value; if (X.change) X.change(key); kick(); });
          row.appendChild(inp); row.appendChild(out);
        }
        inner.appendChild(row);
      });
      ui.appendChild(hd); ui.appendChild(body);
      if (anim && h0 && ui.animate && !REDUCE) {   // the panel eases to its new height; the new rows fade in
        var h1 = ui.offsetHeight;
        if (h1 !== h0) ui.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
        hd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease" });
        body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 60, easing: "ease", fill: "backwards" });
      }
    }
    // after typing straight into the experiment (or a click that flips it), show it in the panel too
    R.sync = function () {
      if (!R.ui || !R.X) return;
      var X = R.X;
      R.ui.querySelectorAll(".lab-ui-row").forEach(function (row) {
        var k = row.dataset.k, inp = row.querySelector("textarea, input"); if (!inp || document.activeElement === inp) return;
        if (inp.type === "checkbox") inp.checked = !!X.C[k]; else inp.value = X.C[k];
        var out = row.querySelector("output"); if (out) out.textContent = X.C[k];
      });
    };

    function surface() { return R.X && R.X.dom && R.pre ? R.pre : cv; }
    function swap(slug) {
      R.slug = slug; R.X = R.cache[slug] || (R.cache[slug] = EXP[slug](R));
      size();
      var dom = !!R.X.dom;
      if (dom && !R.pre && o.makePre) R.pre = o.makePre();
      if (R.pre) { R.pre.textContent = ""; R.pre.hidden = !dom; }
      cv.hidden = dom && !!R.pre;
      R.X.start();
      applyInv();
    }
    // switch experiment; anim: the old one fades to the background, the new one fades up from it
    R.set = function (slug, anim) {
      if (!EXP[slug]) return;
      var n = ++swapN;
      clearTimeout(fadeT);
      if (!anim || REDUCE || !R.X || !cv.animate) { swap(slug); build(false); kick(); if (o.onSet) o.onSet(slug); return; }
      var out = surface(), OUT = 170;
      out.animate([{ opacity: 1 }, { opacity: 0 }], { duration: OUT, easing: "ease-in", fill: "forwards" });
      fadeT = setTimeout(function () {
        if (n !== swapN) return;
        out.getAnimations().forEach(function (a) { a.cancel(); });
        swap(slug); build(true); kick();
        surface().animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
        if (o.onSet) o.onSet(slug);
      }, OUT);
    };
    R.info = function () { var X = R.X; return X ? { name: X.name, hint: (COARSE && X.thint) || X.hint, typed: !!X.typed } : null; };

    // ---------- input ----------
    function at(x, y) {
      var r = root.getBoundingClientRect(), sx = r.width ? R.w / r.width : 1, sy = r.height ? R.h / r.height : 1;
      R.px = (x - r.left) * sx; R.py = (y - r.top) * sy;
    }
    var L = [];   // listeners on window/document, removed by stop()
    function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); if (t === window || t === document) L.push([t, ev, fn, opt]); }
    function point(e) {
      if (o.hold && e.pointerType === "touch") return;
      at(e.clientX, e.clientY); R.inside = !(e.target.closest && e.target.closest(uiSel)); R.mouse = e.pointerType === "mouse";
    }
    on(root, "pointermove", point);
    on(root, "pointerdown", function (e) { if (o.hold && e.pointerType === "touch") return; point(e); R.down = R.inside; kick(); });
    on(window, "pointerup", function () { if (!R.hold) R.down = false; });
    on(window, "pointercancel", function () { if (!R.hold) R.down = false; });
    on(root, "pointerleave", function (e) { if (o.hold && e.pointerType === "touch") return; R.inside = false; });
    on(root, "click", function (e) {
      if ((e.target.closest && e.target.closest(uiSel)) || Date.now() - R.heldAt < 500) return;
      if (R.X && R.X.click) { R.X.click(); kick(); }
    });
    // Phones (the footer box): a touch is the page's scroll until the finger holds still for HOLD ms; from then until
    // it lifts the finger plays the experiment and the page stays put. A ring grows under the finger while it holds.
    if (o.hold) {
      var T = null, ring = o.ring;
      var let_ = function () {
        if (T) clearTimeout(T.timer); clearTimeout(R.outT); T = null;
        if (R.hold) R.heldAt = Date.now();
        R.hold = R.down = R.inside = false; root.classList.remove("holding", "held");
      };
      var lift = function () {   // a tap keeps its spot long enough for the click that follows
        var tap = T && !R.hold; let_();
        if (tap) { R.inside = true; kick(); R.outT = setTimeout(function () { R.inside = false; }, 300); }
      };
      on(root, "touchstart", function (e) {
        let_();
        if (e.touches.length !== 1 || (e.target.closest && e.target.closest(uiSel))) return;
        var t = e.touches[0]; at(t.clientX, t.clientY); R.inside = true; R.mouse = false;   // a tap still pokes where it lands
        T = { x: t.clientX, y: t.clientY, timer: setTimeout(function () {
          R.hold = R.down = true; root.classList.remove("holding"); root.classList.add("held");
          var ua = navigator.userActivation;   // a buzz, only once the page may (no console warning before a tap)
          if (navigator.vibrate && (!ua || ua.hasBeenActive)) try { navigator.vibrate(8); } catch (er) {}
          kick();
        }, HOLD) };
        if (ring) ring.style.translate = R.px + "px " + R.py + "px";
        root.classList.add("holding"); kick();
      }, { passive: true });
      on(root, "touchmove", function (e) {
        if (!T) return;
        var t = e.touches[0];
        if (R.hold) { if (e.cancelable) e.preventDefault(); at(t.clientX, t.clientY); return; }   // the box has the finger: no scroll
        if (Math.abs(t.clientX - T.x) > SLOP || Math.abs(t.clientY - T.y) > SLOP) let_();   // it moved first: a scroll
      }, { passive: false });
      on(root, "touchend", lift); on(root, "touchcancel", let_);
    }
    if (o.keys) {
      on(window, "keydown", function (e) {
        if (!running() || !R.X.key || e.metaKey || e.ctrlKey || e.altKey || (o.gate && !o.gate())) return;
        var t = e.target; if (t && t.closest && t.closest("input, textarea, select, button, [contenteditable]")) return;
        if (R.X.key(e)) { e.preventDefault(); kick(); }
      });
    }
    if (R.ui) R.ui.addEventListener("keydown", function (e) { e.stopPropagation(); });   // typing in the panel stays in the panel
    on(document, "visibilitychange", kick);

    var io = null, ro = null;
    if (o.observe && window.IntersectionObserver) {
      io = new IntersectionObserver(function (en) { R.on = en[en.length - 1].isIntersecting; if (R.on) kick(); });
      io.observe(root);
    } else R.on = true;
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { R.resize(); }); ro.observe(root); }
    else on(window, "resize", function () { R.resize(); });

    R.stop = function () {
      R.alive = false; cancelAnimationFrame(R.raf); R.raf = 0; clearTimeout(wait); clearTimeout(fadeT);
      if (io) io.disconnect(); if (ro) ro.disconnect();
      L.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); }); L = [];
      var i = RUNNERS.indexOf(R); if (i >= 0) RUNNERS.splice(i, 1);
    };
    RUNNERS.push(R);
    onFonts(function () { if (R.alive) R.fonts(); });
    return R;
  }

  // the theme changed (system setting or :root[data-theme]): read the colours again
  function themeChanged() {
    RUNNERS.forEach(function (R) { R.recolour(); });
    posterCache.clear();
    POSTERS.forEach(function (v, cnv) { if (cnv.isConnected) draw(v[0], cnv, v[1]); else POSTERS.delete(cnv); });
  }
  try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", themeChanged); } catch (e) {}
  if (window.MutationObserver) new MutationObserver(themeChanged).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // ---------- posters: one still frame ----------
  var posterCache = new Map(), POSTERS = new Map();
  function draw(slug, canvas, opts) {
    var s = opts.scale || (canvas.clientWidth ? canvas.width / canvas.clientWidth : Math.max(1, Math.min(canvas.width, canvas.height) / 400));
    var w = canvas.width / s, h = canvas.height / s;
    var col = opts.colors || readTheme(canvas.isConnected ? canvas : document.documentElement);
    var key = [slug, canvas.width, canvas.height, s.toFixed(3), col.bg, col.fg, col.font].join("|"), src = posterCache.get(key);
    if (!src) {
      src = document.createElement("canvas"); src.width = canvas.width; src.height = canvas.height;
      var c = src.getContext("2d");
      var R = { w: w, h: h, dpr: s, px: -1e4, py: -1e4, inside: false, down: false, mouse: false, hold: false, col: col, font: col.font, cv: src, pre: null, gen: 0, sync: noop, poster: true };
      var X = EXP[slug](R);
      c.setTransform(s, 0, 0, s, 0, 0);
      X.start(); if (X.pose) X.pose();
      if (X.paint && X.dom) X.paint(c, w, h);
      else X.draw(c, w, h, 16);
      if (posterCache.size > 48) posterCache.delete(posterCache.keys().next().value);
      posterCache.set(key, src);
    }
    var t = canvas.getContext("2d");
    t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, canvas.width, canvas.height); t.drawImage(src, 0, 0);
  }
  function poster(slug, canvas, opts) {
    if (!canvas || !EXP[slug]) return canvas;
    opts = opts || {};
    if (!canvas.width || !canvas.height) {   // no size given: use its box
      var d = Math.min(window.devicePixelRatio || 1, DPR_MAX);
      canvas.width = Math.max(1, Math.round((canvas.clientWidth || 360) * d)); canvas.height = Math.max(1, Math.round((canvas.clientHeight || 640) * d));
    }
    draw(slug, canvas, opts);
    POSTERS.set(canvas, [slug, opts]);
    if (!fontsReady && slug !== "grid" && slug !== "particles" && slug !== "click-particles")
      onFonts(function () { posterCache.clear(); draw(slug, canvas, opts); });   // drawn again in the real font
    return canvas;
  }

  // ---------- a live experiment inside any element ----------
  // opts: {ui: bool (a control panel), keys: bool (typing reaches it), hold: bool (phone hold-to-grab),
  //        canvas, pre, ui (elements to use instead of new ones), observe (default true), min, onSet, onInv}
  function mount(slug, host, opts) {
    opts = opts || {};
    if (!host || !EXP[slug]) return { stop: noop, resize: noop, set: noop };
    var made = [], root = host, cv = opts.canvas, pre = opts.pre || null, ui = opts.ui && opts.ui.nodeType ? opts.ui : null;
    if (!cv) {   // a box of its own, filling the host
      root = el("div", "lab-mount"); cv = el("canvas"); root.appendChild(cv);
      if (opts.ui === true) { ui = el("div", "lab-ui"); root.appendChild(ui); }
      host.appendChild(root); made.push(root);
    }
    var R = runner({
      root: root, canvas: cv, pre: pre, ui: ui, observe: opts.observe !== false, keys: !!opts.keys, hold: !!opts.hold && COARSE,
      min: opts.min !== undefined ? opts.min : (PHONE || innerWidth <= 760), uiSel: opts.uiSel || ".lab-ui", onSet: opts.onSet, onInv: opts.onInv,
      makePre: function () { var p = el("pre", "lab-ascii"); p.setAttribute("aria-hidden", "true"); root.insertBefore(p, cv.nextSibling); made.push(p); return p; }
    });
    if (opts.interactive === false) root.style.pointerEvents = "none";
    R.set(slug, false);
    return {
      el: root,
      stop: function () { R.stop(); made.forEach(function (n) { n.remove(); }); },
      resize: function () { R.resize(); },
      set: function (s, anim) { R.set(s, anim !== false); },
      slug: function () { return R.slug; },
      info: function () { return R.info(); },
      colors: function () { return R.colors(); }
    };
  }

  // ---------- the footer's Lab box ----------
  function box(lab) {
    if (!lab) return null;
    if (lab._lab) return lab._lab;
    var cv = lab.querySelector("canvas"), pre = lab.querySelector(".lab-ascii"), ui = lab.querySelector(".lab-ui");
    var ring = lab.querySelector(".lab-ring"), shuffle = lab.querySelector(".lab-shuffle");
    if (!cv) { cv = el("canvas"); lab.insertBefore(cv, lab.firstChild); }
    var R = runner({
      root: lab, canvas: cv, pre: pre, ui: ui, ring: ring, observe: true, keys: true, hold: COARSE,
      min: PHONE || innerWidth <= 760, uiSel: ".lab-ui, .lab-shuffle, .lab-all",
      gate: function () {   // the footer sits under the List, About and the case pages; not while a story is open over it
        var A = window.App; if (!A || typeof A.view !== "function") return true;
        var v = A.view(); if (v !== "abcd" && v !== "about" && v !== "case") return false;
        return !(typeof A.storyOpen === "function" && A.storyOpen());
      }
    });
    var order = [];
    function next() {   // through all of them in a random order before any comes back
      if (!order.length) {
        order = LIST.map(function (x) { return x.slug; }).filter(function (s) { return s !== R.slug; });
        for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      }
      return order.shift();
    }
    R.set(next(), false);
    if (shuffle) shuffle.addEventListener("click", function () { R.set(next(), true); });
    lab._lab = { stop: R.stop, resize: R.resize, set: function (s) { R.set(s, true); }, slug: function () { return R.slug; }, shuffle: function () { R.set(next(), true); } };
    return lab._lab;
  }

  // the one-line hint an experiment shows in its panel (the Lab page's info card uses it too)
  function hint(slug) { if (!EXP[slug]) return ""; var X = EXP[slug]({}); return (COARSE && X.thint) || X.hint; }

  window.LabKit = { list: LIST, box: box, mount: mount, poster: poster, hint: hint };

  // no app.js on this page (a test page): start the box ourselves
  function auto() { var b = document.getElementById("lab"); if (b && !window.App) box(b); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else setTimeout(auto, 0);
})();
