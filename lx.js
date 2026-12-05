// The Link pages: bLink teaser, scroll sequences, quiz cards, postcards, product views and the postcard form.
(function () {
  var $all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // Product views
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

  // bLink teaser: a closed eye, four blinks, then the headline. Plays once.
  $all("[data-teaser]").forEach(function (tz) {
    var snd = tz.querySelector("[data-sound]"), on = false, ctx = null;
    function tone() {
      if (!on) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        [523.25, 659.25].forEach(function (f, i) {
          var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.14;
          o.type = "sine"; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
          o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.36);
        });
      } catch (e) {}
    }
    if (snd) snd.addEventListener("click", function () {
      on = !on;
      snd.setAttribute("aria-pressed", on ? "true" : "false");
      snd.firstChild.textContent = on ? "Sound on" : "Sound off";
      if (on) { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.resume) ctx.resume(); } catch (e) {} }
    });
    if (reduce) { tz.setAttribute("data-step", "done"); return; }
    function blink(layer, at, hold) {
      setTimeout(function () { tz.setAttribute("data-layer", layer); tz.classList.add("open"); tone(); }, at);
      setTimeout(function () { tz.classList.remove("open"); }, at + hold);
    }
    blink("1", 900, 500);
    blink("2", 1900, 800);
    blink("3", 3200, 800);
    setTimeout(function () { tz.setAttribute("data-layer", "0"); tz.classList.add("open"); tone(); }, 4500);
    setTimeout(function () { tz.setAttribute("data-step", "done"); }, 5000);
  });

  // Scroll sequences: items appear one after the other, pictures swap
  var seqs = $all("[data-seq]");
  function seqPaint() {
    seqs.forEach(function (sec) {
      var items = $all("[data-seq-item]", sec), swap = sec.querySelector("[data-seq-swap]");
      var r = sec.getBoundingClientRect(), span = sec.offsetHeight - window.innerHeight;
      var p = span > 0 ? clamp(-r.top / span, 0, 1) : 1;
      items.forEach(function (el, i) { el.classList.toggle("on", reduce || p >= (i / (items.length + 0.4)) * 0.9 + 0.04); });
      if (swap) {
        var figs = $all("figure", swap), k = clamp(Math.floor(p * figs.length * 0.999), 0, figs.length - 1);
        figs.forEach(function (f, i) { f.classList.toggle("on", i === k); });
      }
    });
  }
  if (seqs.length) {
    document.documentElement.classList.add("seq-on");
    window.addEventListener("scroll", seqPaint, { passive: true });
    window.addEventListener("resize", seqPaint);
    seqPaint();
  }

  // Draw the gold line and flash the group photo once they come into view
  var draws = $all("[data-draw]");
  if (draws.length) {
    if (!("IntersectionObserver" in window) || reduce) { draws.forEach(function (d) { d.classList.add("in"); }); }
    else {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.35 });
      draws.forEach(function (d) { io.observe(d); });
    }
  }

  // Headlines rise in word by word
  if (!reduce && "IntersectionObserver" in window) {
    var heads = $all(".lx-h1, .lx-h2, .lx-h3, .lx-details li, .lx-sign .lx-h1").filter(function (h) { return !h.closest("[data-seq], .hs-pin, .tz, .lx-qc, .lx-pick, .lx-result"); });
    var hio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); hio.unobserve(e.target); } }); }, { threshold: 0.4 });
    heads.forEach(function (h) {
      if (h.querySelector("*")) return;
      var words = h.textContent.trim().split(/\s+/);
      h.setAttribute("aria-label", h.textContent.trim());
      h.innerHTML = words.map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span></span>"; }).join(" ");
      h.classList.add("rise");
      hio.observe(h);
    });
  }

  // Postcards flip from photo to message
  $all(".pc").forEach(function (c) {
    c.addEventListener("click", function () {
      var f = c.classList.toggle("flip");
      c.setAttribute("aria-pressed", f ? "true" : "false");
    });
  });

  // Share the site link
  $all("[data-share]").forEach(function (b) {
    var label = b.textContent;
    b.addEventListener("click", function () {
      var url = location.origin + "/";
      if (navigator.share) { navigator.share({ title: "Zibura | The Link", url: url }).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = label; }, 2200); }).catch(function () {});
      }
    });
  });

  // Quiz answers
  $all("[data-pick]").forEach(function (q) {
    $all("[data-pick-btn]", q).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-pick-btn");
        $all("[data-pick-btn]", q).forEach(function (x) { x.classList.toggle("on", x === b); });
        $all("[data-result]", q).forEach(function (r) { r.hidden = r.getAttribute("data-result") !== k; });
      });
    });
  });

  // Simple forms that send a short entry
  $all("[data-submit]").forEach(function (f) {
    var ok = f.querySelector(".lx-ok"), btn = f.querySelector("button[type=submit]");
    var err = document.createElement("p"); err.className = "lx-err"; err.setAttribute("role", "alert"); err.hidden = true; btn.parentNode.insertBefore(err, btn);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); err.hidden = true;
      if (!f.checkValidity()) { f.classList.add("tried"); err.textContent = "Please fill in every field."; err.hidden = false; return; }
      var data = { kind: f.getAttribute("data-submit") };
      $all("input, textarea", f).forEach(function (i) { if (i.name) data[i.name] = i.type === "checkbox" ? i.checked : i.value; });
      btn.disabled = true;
      fetch("/api/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (x.ok) { f.reset(); ok.hidden = false; btn.hidden = true; }
          else { err.textContent = (x.j && x.j.error) || "Something went wrong. Try again in a moment."; err.hidden = false; btn.disabled = false; }
        })
        .catch(function () { err.textContent = "Something went wrong. Try again in a moment."; err.hidden = false; btn.disabled = false; });
    });
  });

  // Postcard form
  $all("[data-postcard]").forEach(function (f) {
    var ok = f.querySelector(".lx-ok"), btn = f.querySelector("button[type=submit]");
    var err = f.querySelector(".lx-err");
    if (!err) { err = document.createElement("p"); err.className = "lx-err"; err.setAttribute("role", "alert"); err.hidden = true; btn.parentNode.insertBefore(err, btn); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      err.hidden = true;
      if (!f.checkValidity()) {
        f.classList.add("tried");
        err.textContent = f.querySelector("[name=consent]").checked ? "Please fill in every field." : "Please tick the box about your photo.";
        err.hidden = false; return;
      }
      btn.disabled = true;
      fetch("/api/postcard", { method: "POST", body: new FormData(f) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (x.ok) { f.reset(); ok.hidden = false; btn.hidden = true; }
          else { err.textContent = (x.j && x.j.error) || "Something went wrong. Try again in a moment."; err.hidden = false; btn.disabled = false; }
        })
        .catch(function () { err.textContent = "Something went wrong. Try again in a moment."; err.hidden = false; btn.disabled = false; });
    });
  });
})();
