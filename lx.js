// The Link pages: product views, link types and the chain that links as it scrolls in.
(function () {
  var $all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  $all("[data-viewer]").forEach(function (v) {
    var views = $all("[data-view]", v), thumbs = $all("[data-view-btn]", v), cur = 0;
    function show(i) {
      cur = (i + views.length) % views.length;
      views.forEach(function (el, k) { el.classList.toggle("on", k === cur); });
      thumbs.forEach(function (el, k) { el.classList.toggle("on", k === cur); el.setAttribute("aria-selected", k === cur ? "true" : "false"); });
    }
    thumbs.forEach(function (b, k) { b.addEventListener("click", function () { show(k); }); });
    $all("[data-view-step]", v).forEach(function (b) { b.addEventListener("click", function () { show(cur + parseInt(b.getAttribute("data-view-step"), 10)); }); });
    v.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { show(cur + 1); } else if (e.key === "ArrowLeft") { show(cur - 1); }
    });
    var x0 = null;
    v.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    v.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  });

  var tabs = $all("[data-type]");
  function pick(i) {
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      var p = document.getElementById(t.getAttribute("aria-controls"));
      if (p) p.hidden = !on;
    });
  }
  tabs.forEach(function (t, k) {
    t.addEventListener("click", function () { pick(k); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { pick((k + 1) % tabs.length); tabs[(k + 1) % tabs.length].focus(); }
      if (e.key === "ArrowLeft") { pick((k + tabs.length - 1) % tabs.length); tabs[(k + tabs.length - 1) % tabs.length].focus(); }
    });
  });

  var chains = $all(".lx-chain");
  if (!("IntersectionObserver" in window) || reduce) { chains.forEach(function (c) { c.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  chains.forEach(function (c) { io.observe(c); });
})();

(function () {
  Array.prototype.slice.call(document.querySelectorAll("[data-share]")).forEach(function (b) {
    var label = b.textContent;
    b.addEventListener("click", function () {
      var url = location.origin + "/";
      if (navigator.share) { navigator.share({ title: "Zibura | You're The Link", url: url }).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = label; }, 2200); }).catch(function () {});
      }
    });
  });
})();
