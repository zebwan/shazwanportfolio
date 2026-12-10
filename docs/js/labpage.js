/* The Lab page (/lab/): one experiment full screen under the site's header, picked from the URL hash (#grid ...)
   or at random. Two glass pills: "Choose experiment" (the list) and the info card. Header links leave with a fade:
   everything but the header fades out, the background colour goes to the next page in sessionStorage (sp-bg). */
(function () {
  "use strict";
  var SITE = window.SITE, LK = window.LabKit;
  if (!SITE || !LK || !document.getElementById("lp")) return;
  function $(id) { return document.getElementById(id); }
  var d = document.documentElement, body = document.body, base = SITE.base || "/", SS = SITE.site || {};
  var lp = $("lp"), choose = $("lpChoose"), list = $("lpList"), info = $("lpInfo");
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches, HOVER = matchMedia("(hover: hover)");
  var EX = LK.list, N = EX.length, cur = null, run = null;

  function find(slug) { for (var i = 0; i < N; i++) if (EX[i].slug === slug) return EX[i]; return null; }
  function year(slug) {
    var st = (SITE.stories || []).filter(function (s) { return s.exp === slug || s.slug === slug; })[0];
    return (st && st.year) || "";
  }
  function num(x) { return String(N - EX.indexOf(x)).padStart(2, "0"); }   // as on the reference: the last in the list is 01
  function txt(node, s) { node.textContent = s; return node; }
  function mk(tag, cls, s) { var n = document.createElement(tag); if (cls) n.className = cls; if (s != null) n.textContent = s; return n; }

  // ---------- the two pills ----------
  var star = mk("span", "n", "⁂"); star.setAttribute("aria-hidden", "true"); choose.insertBefore(star, choose.firstChild);
  choose.setAttribute("aria-controls", "lpList");
  list.hidden = false; list.setAttribute("aria-label", "Experiments"); list.style.setProperty("--n", N);
  var items = EX.map(function (x, i) {
    var b = mk("button", "lp-pill lp-item"); b.type = "button"; b.dataset.slug = x.slug; b.tabIndex = -1;
    b.style.setProperty("--i", i);
    b.appendChild(mk("span", "n", String(N - i).padStart(2, "0"))); b.appendChild(mk("span", "nm", x.t));
    list.appendChild(b); return b;
  });

  info.setAttribute("role", "region"); info.setAttribute("aria-label", "About this experiment");
  var hd = mk("button", "lp-info-hd"); hd.type = "button"; hd.setAttribute("aria-expanded", "false"); hd.setAttribute("aria-controls", "lpFold");
  var arrow = mk("i"); arrow.setAttribute("aria-hidden", "true");
  var head = mk("span"), hN = mk("span"), hShort = mk("span"), hYear = mk("span"), labN = mk("span", "lp-n", "Lab ");
  labN.appendChild(hN); head.appendChild(labN); head.appendChild(mk("span", "lp-sep", " - ")); head.appendChild(hShort);
  head.appendChild(document.createTextNode(", ")); head.appendChild(hYear); head.appendChild(document.createTextNode(" - Info"));
  hd.appendChild(arrow); hd.appendChild(head);
  var fold = mk("div", "lp-fold"); fold.id = "lpFold";
  var foldIn = mk("div"), bodyEl = mk("div", "lp-body"), tx = mk("div", "lp-tx");
  var star2 = mk("i", null, "✶"); star2.setAttribute("aria-hidden", "true");
  var pName = mk("p", "lp-t"), pText = mk("p"), pHint = mk("p", "lp-hint");
  tx.appendChild(pName); tx.appendChild(pText); tx.appendChild(pHint);
  bodyEl.appendChild(star2); bodyEl.appendChild(tx); foldIn.appendChild(bodyEl); fold.appendChild(foldIn);
  var x = mk("button", "lp-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Close the info");
  info.textContent = ""; info.appendChild(hd); info.appendChild(fold); info.appendChild(x);

  function openList(on) {
    list.classList.toggle("open", on); choose.setAttribute("aria-expanded", String(on));
    items.forEach(function (b) { b.tabIndex = on && b.getAttribute("aria-current") !== "true" ? 0 : -1; });
  }
  function openInfo(on) { info.classList.toggle("open", on); hd.setAttribute("aria-expanded", String(on)); }
  var pickT = 0;
  // with a mouse the pointer opens the list and keeps it open; leaving closes it after a short grace
  choose.addEventListener("click", function () { openList(HOVER.matches || !list.classList.contains("open")); });
  choose.addEventListener("mouseenter", function () { if (HOVER.matches) { clearTimeout(pickT); openList(true); } });
  [choose, list].forEach(function (n) {
    n.addEventListener("mouseenter", function () { clearTimeout(pickT); });
    n.addEventListener("mouseleave", function () { if (HOVER.matches) { clearTimeout(pickT); pickT = setTimeout(function () { openList(false); }, 300); } });
  });
  list.addEventListener("focusin", function () { clearTimeout(pickT); openList(true); });
  list.addEventListener("click", function (e) {
    var b = e.target.closest(".lp-item"); if (!b || b.getAttribute("aria-current") === "true") return;
    show(find(b.dataset.slug), true); openList(false); b.blur();
  });
  hd.addEventListener("click", function () { openInfo(!info.classList.contains("open")); });
  x.addEventListener("click", function () { openInfo(false); });
  info.addEventListener("mouseenter", function () { if (HOVER.matches) openInfo(true); });
  info.addEventListener("mouseleave", function () { if (HOVER.matches) openInfo(false); });
  document.addEventListener("pointerdown", function (e) {
    if (!choose.contains(e.target) && !list.contains(e.target)) openList(false);
    if (!info.contains(e.target)) openInfo(false);
  });

  // ---------- the experiment ----------
  function show(xp, anim) {
    if (!xp || cur === xp) return;
    cur = xp;
    items.forEach(function (b) { var on = b.dataset.slug === xp.slug; b.setAttribute("aria-current", String(on)); });
    openList(list.classList.contains("open"));
    if (!run) run = LK.mount(xp.slug, lp, {
      canvas: $("lpCanvas"), pre: $("lpText"), ui: $("lpUI"), keys: true, observe: false,
      uiSel: ".lab-ui, .lp-pills, .lp-pill, .lp-list"
    });
    else run.set(xp.slug, anim);
    var y = year(xp.slug);
    txt(hN, num(xp)); txt(hShort, xp.t); txt(hYear, y);
    txt(pName, xp.t + (y ? ", " + y : "")); txt(pText, xp.info || ""); txt(pHint, LK.hint ? LK.hint(xp.slug) : "");
    document.title = xp.t + " · Lab · " + (SS.name || "");
    try { history.replaceState(null, "", "#" + xp.slug); } catch (e) {}
  }
  function fromHash() { return find(decodeURIComponent(location.hash.slice(1))); }
  show(fromHash() || EX[Math.floor(Math.random() * N)], false);
  addEventListener("hashchange", function () { var xp = fromHash(); if (xp) show(xp, true); });

  // arriving: the background starts at the last page's colour and eases to ours, the experiment fades up over it
  requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.remove("carry"); lp.classList.add("ready"); }); });

  // H leaves the experiment alone on screen (not while it takes typing); ↑ ↓ step through them; Esc closes
  addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === "Escape") { openList(false); openInfo(false); body.classList.remove("bare"); return; }
    var typed = run && run.info() && run.info().typed;
    if ((e.key === "h" || e.key === "H") && !typed) { body.classList.toggle("bare"); e.preventDefault(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      var i = EX.indexOf(cur); show(EX[(i + (e.key === "ArrowDown" ? 1 : N - 1)) % N], true); e.preventDefault();
    }
  });

  // ---------- leaving ----------
  function leave(url) {
    try { if (run) sessionStorage.setItem("sp-bg", run.colors().bg); } catch (e) {}   // the next page starts at this colour
    d.classList.add("leaving");
    setTimeout(function () { location.href = url; }, REDUCE ? 0 : 350);
  }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target.closest ? e.target : null; if (!t) return;
    var nb = t.closest(".site-head [data-view]");
    if (nb) { e.preventDefault(); var v = nb.dataset.view; leave(v === "about" ? base + "about/" : base + "#view/" + v); return; }
    var a = t.closest("a[href]"); if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    var u = new URL(a.href, location.href); if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname) { e.preventDefault(); return; }   // the Lab link: already here
    e.preventDefault(); leave(u.href);
  });
  addEventListener("pageshow", function () { d.classList.remove("leaving"); });   // back button: the page comes back visible
  var labLink = document.querySelector('.site-head a.nav-link[href$="/lab/"]'); if (labLink) labLink.setAttribute("aria-current", "page");

  // ---------- clock (Kuala Lumpur) and the days counter ----------
  var clock = $("clock");
  if (clock) {
    var fmt = null;
    try { fmt = new Intl.DateTimeFormat("en-GB", { timeZone: SS.tz || "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }); } catch (e) {}
    var tick = function () { if (fmt) clock.textContent = fmt.format(new Date()); setTimeout(tick, 1000 - Date.now() % 1000 + 5); };
    tick();
  }
  var counter = $("counter");
  if (counter && SS.counter_from) {
    var from = Date.parse(SS.counter_from + "T00:00:00+08:00");
    if (from === from) { counter.textContent = String(Math.max(0, Math.floor((Date.now() - from) / 864e5))).padStart(11, "0"); counter.classList.add("on"); }
  }

  // ---------- the cursor: the site's blurred square, with a word over the links ----------
  var cur$ = $("cursor");
  if (cur$ && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var cs = cur$.querySelector("span") || cur$, label = null, cw = 40;
    var setLabel = function (l) {
      if (l === label) return; label = l; cs.textContent = l;
      cw = l ? Math.ceil(cs.getBoundingClientRect().width) + 24 : 40; cur$.style.width = cw + "px";
    };
    var word = function (t) {
      if (!t || !t.closest) return "";
      if (t.closest(".lp-item")) return t.closest(".lp-item").getAttribute("aria-current") === "true" ? "" : "Open experiment";
      if (t.closest(".menu-k")) return "View projects";
      if (t.closest('.site-head [data-view="about"]')) return "About";
      if (t.closest(".site-head [data-view]")) return "Change view";
      if (t.closest(".h-t")) return "All work";
      return "";
    };
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      cur$.classList.add("on"); setLabel(word(e.target));
      var px = e.clientX, py = e.clientY, tx = px, ty = py - 40;   // above and right of the pointer
      if (ty < 4) ty = py + 20;
      if (tx + cw > innerWidth - 4) tx = px - cw - 4;
      if (tx < 4) tx = 4;
      if (ty + 40 > innerHeight - 4) ty = innerHeight - 44;
      cur$.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
    }, { passive: true });
    d.addEventListener("mouseleave", function () { cur$.classList.remove("on"); });
    addEventListener("blur", function () { cur$.classList.remove("on"); });
  }
})();
