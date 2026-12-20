(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Hero letters rise in one after the other
  var d = 0; document.querySelectorAll(".zh-h1 .kl").forEach(function (k, i) { k.style.animationDelay = (0.15 + i * 0.025) + "s"; });

  // Loud, quiet and everything in between: one word at a time as you scroll
  var v = document.querySelector("[data-zh-voice]");
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function voice() {
    if (!v || reduce) return;
    var r = v.getBoundingClientRect(), span = v.offsetHeight - innerHeight;
    var p = clamp(-r.top / span, 0, 1), q = p * 4;
    v.style.setProperty("--vp", p.toFixed(3));
    var w = v.querySelectorAll(".zh-w"), g = v.querySelectorAll(".zh-glow"), foot = v.querySelector(".zh-voice-foot");
    var f = clamp((q - 3) * 4, 0, 1);
    [0, 1, 2].forEach(function (i) {
      var local = clamp(q - i, 0, 1);
      var on = (q < i) ? 0 : clamp(local * 3, 0, 1) * clamp((1 - local) * 3, 0, 1);
      if (i === 0 && q < 0.34) on = clamp(q * 3, 0, 1) < 1 ? clamp(0.55 + q * 1.3, 0, 1) : 1;
      var s = i === 0 ? 0.86 + 0.16 * local : i === 1 ? 1.06 - 0.1 * local : 0.94 + 0.08 * local;
      var el = w[i];
      el.style.opacity = on.toFixed(3);
      el.style.transform = "translate(-50%, -50%) scale(" + s.toFixed(3) + ")";
      if (i === 2) el.style.fontVariationSettings = "'wght' " + Math.round(300 + 400 * Math.abs(Math.sin(local * Math.PI)));
      if (g[i]) g[i].style.opacity = (on * 0.95 + f * 0.3).toFixed(3);
    });
    if (foot) { foot.style.opacity = f.toFixed(3); foot.style.transform = "translate(-50%, calc(-50% + " + ((1 - f) * 24).toFixed(1) + "px))"; }
  }
  addEventListener("scroll", voice, { passive: true }); addEventListener("resize", voice); voice();

  // Cards lean toward the pointer
  if (!reduce && matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("[data-zh-tilt]").forEach(function (el) {
      var host = el.closest(".zh-door, .zh-release, .zh-memo") || el;
      host.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--gx", ((x + 0.5) * 100).toFixed(0) + "%"); el.style.setProperty("--gy", ((y + 0.5) * 100).toFixed(0) + "%");
        el.style.setProperty("--ry", (x * 12).toFixed(2) + "deg"); el.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
      });
      host.addEventListener("pointerleave", function () { el.style.removeProperty("--ry"); el.style.removeProperty("--rx"); });
    });
  }

  // The envelope opens once you reach it
  var env = document.querySelector("[data-zh-env]");
  if (env) {
    if (reduce || !("IntersectionObserver" in window)) env.classList.add("open");
    else new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { setTimeout(function () { env.classList.add("open"); }, 350); io.disconnect(); } }); }, { threshold: 0.55 }).observe(env);
  }
  // Cards ease in as you reach them
  var doors = document.querySelectorAll(".zh-door");
  if (doors.length) {
    if (reduce || !("IntersectionObserver" in window)) doors.forEach(function (d) { d.classList.add("in"); });
    else { var dio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); dio.unobserve(e.target); } }); }, { threshold: 0.18 }); doors.forEach(function (d) { dio.observe(d); }); }
  }
  // Hero objects drift with the pointer
  var art = document.querySelector("[data-zh-par]");
  if (art && !reduce && matchMedia("(hover: hover)").matches) {
    var hero = art.closest(".zh-hero");
    hero.addEventListener("pointermove", function (e) { var r = hero.getBoundingClientRect(); hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%"); hero.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%"); art.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5) * 24); art.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5) * 24); });
  }
  // Closing line: letters light up with scroll, then the box lines fall away
  var close = document.querySelector(".zh-close");
  if (close) {
    var ks = close.querySelectorAll(".kl");
    var paint = function () {
      var r = close.getBoundingClientRect();
      var p = clamp((innerHeight - r.top) / (innerHeight * 0.9 + r.height * 0.3), 0, 1);
      if (reduce) p = 1;
      var n = Math.round(p * ks.length);
      ks.forEach(function (k, i) { k.classList.toggle("on", i < n); });
      close.classList.toggle("open", p >= 1);
      var cube = close.querySelector(".zh-cube"), beam = close.querySelector(".zh-beam");
      if (cube) cube.style.setProperty("--cp", p.toFixed(3));
      if (beam) beam.style.setProperty("--bo", clamp((p - 0.35) * 1.6, 0, 1).toFixed(3));
    };
    addEventListener("scroll", paint, { passive: true }); paint();
  }
})();

// interest tags: pick one and the matching words in the paragraph light up; tags also drift toward the pointer
(function () {
  var foot = document.querySelector(".zh-voice-foot"); if (!foot) return;
  var chips = foot.querySelectorAll(".zh-chip-b"), hls = foot.querySelectorAll(".zh-hl");
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var on = c.getAttribute("aria-pressed") !== "true";
      c.setAttribute("aria-pressed", on);
      hls.forEach(function (h) { if (h.dataset.k === c.dataset.k) h.classList.toggle("on", on); });
      c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop");
    });
  });
  hls.forEach(function (h) {
    h.addEventListener("click", function () { var c = foot.querySelector('.zh-chip-b[data-k="' + h.dataset.k + '"]'); if (c) c.click(); });
  });
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && matchMedia("(hover: hover)").matches) {
    foot.addEventListener("pointermove", function (e) {
      var r = foot.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      chips.forEach(function (c, i) { var d = (i % 2 ? -1 : 1) * (6 + i * 3); c.style.setProperty("--dx", (x * d).toFixed(1) + "px"); c.style.setProperty("--dy", (y * d * .8).toFixed(1) + "px"); });
    });
    foot.addEventListener("pointerleave", function () { chips.forEach(function (c) { c.style.setProperty("--dx", "0px"); c.style.setProperty("--dy", "0px"); }); });
  }
})();

// passport opens on click / tap / Enter / Space
(function () {
  var book = document.querySelector(".zh-book"); if (!book) return;
  function toggle(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var on = !book.classList.contains("open");
    book.classList.toggle("open", on); book.setAttribute("aria-expanded", on);
    book.setAttribute("aria-label", on ? "Close the Zi Republic passport" : "Open the Zi Republic passport");
  }
  book.addEventListener("click", toggle);
  book.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") toggle(e); });
})();


// envelope: also opens and closes when you click it
(function () {
  var env = document.querySelector("[data-zh-env]"); if (!env) return;
  function t(e) { if (e) { e.preventDefault(); } var on = !env.classList.contains("open"); env.classList.toggle("open", on); env.setAttribute("aria-expanded", on); env.setAttribute("aria-label", on ? "Close the envelope" : "Open the envelope"); }
  env.addEventListener("click", t);
  env.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") t(e); });
  new MutationObserver(function () { env.setAttribute("aria-expanded", env.classList.contains("open")); }).observe(env, { attributes: true, attributeFilter: ["class"] });
})();
// The box gets bigger as you scroll through the closing
(function () {
  var close = document.querySelector(".zh-close"), box = close && close.querySelector(".zh-eye");
  if (!box) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function paint() {
    var r = close.getBoundingClientRect();
    var p = Math.max(0, Math.min(1, (innerHeight - r.top) / ((innerHeight + r.height) / 2)));
    box.style.setProperty("--cp", (reduce ? 1 : p).toFixed(3));
  }
  addEventListener("scroll", paint, { passive: true }); addEventListener("resize", paint); paint();
})();
(function(){function s(){var h=document.querySelector('.zh-hero');if(!h)return;var t=h.getBoundingClientRect().top+window.pageYOffset;document.documentElement.style.setProperty('--zh-hh',Math.round(t)+'px');}s();window.addEventListener('resize',s);window.addEventListener('load',s);})();
// Preview only: ?env=a, b or c shows that envelope design
(function () { var e = document.querySelector(".zh-env2"), o = new URLSearchParams(location.search).get("env"); if (e && /^[abc]$/.test(o || "")) e.setAttribute("data-opt", o); })();
