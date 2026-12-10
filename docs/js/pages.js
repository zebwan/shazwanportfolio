/* The small pages (privacy): the header's clock and day count, the menu back into the site, English / Bahasa Melayu. */
(function () {
  "use strict";
  var SITE = window.SITE, B = SITE.base;
  var clock = document.getElementById("clock"), counter = document.getElementById("counter");
  if (clock) {
    var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: SITE.site.tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    var tick = function () { clock.textContent = fmt.format(new Date()).replace(/^24/, "00"); };
    tick(); setInterval(tick, 1000);
  }
  if (counter) {
    var d0 = new Date(SITE.site.counter_from + "T00:00:00+08:00");
    counter.textContent = String(Math.floor((Date.now() - d0) / 864e5)).padStart(11, "0"); counter.classList.add("on");
  }
  Array.prototype.forEach.call(document.querySelectorAll(".menu button[data-view]"), function (b) {
    b.addEventListener("click", function () { var v = b.dataset.view; location.href = B + (v === "abcd" ? "?nohello" : v === "about" ? "about/" : "#view/" + v); });
  });
  var docs = document.querySelectorAll(".pv-doc"), btns = document.querySelectorAll(".pv-lang button");
  function setLang(l) {
    Array.prototype.forEach.call(docs, function (d) {
      var on = d.getAttribute("lang") === l;
      if (on && d.hidden) { d.hidden = false; if (d.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) d.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); }
      else if (!on) d.hidden = true;
    });
    Array.prototype.forEach.call(btns, function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === l)); });
    document.documentElement.lang = l;
    try { localStorage.setItem("sp-lang", l); } catch (e) {}
  }
  Array.prototype.forEach.call(btns, function (b) { b.addEventListener("click", function () { setLang(b.dataset.lang); }); });
  var saved = ""; try { saved = localStorage.getItem("sp-lang") || ""; } catch (e) {}
  if (saved === "ms") setLang("ms");
})();
