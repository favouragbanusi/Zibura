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

  // bLink loading screen: an eye wakes, blinks three times with the brand in its iris, then opens onto the page. Plays once per visit.
  $all("[data-loader]").forEach(function (ld) {
    var tz = ld.querySelector(".tz"), root = document.documentElement;
    var seen = false; try { seen = window.sessionStorage.getItem("zld") === "1"; } catch (e) {}
    function finish() {
      if (ld.getAttribute("data-gone")) return; ld.setAttribute("data-gone", "1");
      try { window.sessionStorage.setItem("zld", "1"); } catch (e) {}
      ld.classList.add("out"); root.classList.remove("ld-on");
      setTimeout(function () { if (ld.parentNode) ld.parentNode.removeChild(ld); }, 1000);
    }
    if (reduce || seen) { if (ld.parentNode) ld.parentNode.removeChild(ld); return; }
    root.classList.add("ld-on");
    ld.addEventListener("click", function (e) { if (!e.target.closest("[data-sound]")) finish(); });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "Enter") finish(); });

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

    var NS = "http://www.w3.org/2000/svg";
    var clipPath = tz.querySelector("#tz-open path"), top = tz.querySelector(".tz-top"), low = tz.querySelector(".tz-low"), crease = tz.querySelector(".tz-crease");
    var lashG = tz.querySelector(".tz-lashes"), lashLow = tz.querySelector(".tz-lashes-low"), gaze = tz.querySelector(".tz-gaze"), stria = tz.querySelector(".tz-stria");
    var A = [120, 262], B = [880, 238];
    var lerp = function (a, b, k) { return a + (b - a) * k; };
    // Iris fibres
    var fib = "";
    for (var i = 0; i < 72; i++) {
      var an = (i / 72) * Math.PI * 2 + Math.sin(i * 7.1) * 0.03, r0 = 50 + (i % 3) * 3, r1 = 92 + ((i * 7) % 12);
      fib += "M" + (500 + Math.cos(an) * r0).toFixed(1) + " " + (216 + Math.sin(an) * r0).toFixed(1) + "L" + (500 + Math.cos(an) * r1).toFixed(1) + " " + (216 + Math.sin(an) * r1).toFixed(1);
    }
    var fp = document.createElementNS(NS, "path"); fp.setAttribute("d", fib); fp.setAttribute("stroke", "#d49a52"); fp.setAttribute("stroke-opacity", ".28"); fp.setAttribute("stroke-width", "2"); fp.setAttribute("fill", "none"); stria.appendChild(fp);
    // Lash shapes: tapered, curved, fanning outward. Direction swings from up to down as the lid closes.
    var JIT = []; for (var q = 0; q < 30; q++) JIT.push(0.5 + 0.5 * Math.sin(q * 12.9898 + 1.7));
    function bez(p0, p1, p2, p3, u) {
      var m = 1 - u;
      return [m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0], m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]];
    }
    function dbez(p0, p1, p2, p3, u) {
      var m = 1 - u;
      return [3 * m * m * (p1[0] - p0[0]) + 6 * m * u * (p2[0] - p1[0]) + 3 * u * u * (p3[0] - p2[0]), 3 * m * m * (p1[1] - p0[1]) + 6 * m * u * (p2[1] - p1[1]) + 3 * u * u * (p3[1] - p2[1])];
    }
    function lash(p, tan, up, theta, len, w, curl) {
      var tl = Math.hypot(tan[0], tan[1]) || 1, nx = up * tan[1] / tl, ny = -up * tan[0] / tl;
      var c = Math.cos(theta), s = Math.sin(theta), dx = nx * c - ny * s, dy = nx * s + ny * c;
      var px = -dy, py = dx;
      var mx = p[0] + dx * len * 0.55 + px * curl * len, my = p[1] + dy * len * 0.55 + py * curl * len;
      var ex = p[0] + dx * len + px * curl * len * 1.7, ey = p[1] + dy * len + py * curl * len * 1.7;
      return "M" + (p[0] - px * w).toFixed(1) + " " + (p[1] - py * w).toFixed(1) + "Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + ex.toFixed(1) + " " + ey.toFixed(1) + "Q" + (mx + px * w * 0.7).toFixed(1) + " " + (my + py * w * 0.7).toFixed(1) + " " + (p[0] + px * w).toFixed(1) + " " + (p[1] + py * w).toFixed(1) + "Z";
    }
    function paint(t) {
      t = clamp(t, 0, 1);
      var u1 = [300, lerp(344, 56, t)], u2 = [700, lerp(344, 46, t)], l1 = [300, lerp(344, 362, t)], l2 = [700, lerp(344, 366, t)];
      var up = ["M" + A[0] + " " + A[1] + "C" + u1[0] + " " + u1[1].toFixed(1) + " " + u2[0] + " " + u2[1].toFixed(1) + " " + B[0] + " " + B[1]];
      var lo = "C" + l2[0] + " " + l2[1].toFixed(1) + " " + l1[0] + " " + l1[1].toFixed(1) + " " + A[0] + " " + A[1];
      clipPath.setAttribute("d", up[0] + lo + "Z");
      top.setAttribute("d", up[0]);
      low.setAttribute("d", "M" + A[0] + " " + A[1] + "C" + l1[0] + " " + l1[1].toFixed(1) + " " + l2[0] + " " + l2[1].toFixed(1) + " " + B[0] + " " + B[1]);
      var cy1 = lerp(300, 8, t), cy2 = lerp(296, -2, t);
      crease.setAttribute("d", "M150 238C320 " + cy1.toFixed(1) + " 690 " + cy2.toFixed(1) + " 860 214");
      crease.setAttribute("opacity", (0.12 + 0.5 * t).toFixed(2));
      var s = "", n = 26, swing = (1 - t) * Math.PI * 0.94;
      for (var i = 0; i < n; i++) {
        var u = 0.06 + (i / (n - 1)) * 0.9, p = bez(A, u1, u2, B, u), tn = dbez(A, u1, u2, B, u);
        var len = 34 + 26 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * 0.6 + 20 * u + JIT[i] * 12;
        s += lash(p, tn, 1, 0.1 + u * 0.75 + swing * (0.75 + 0.25 * u), len * (0.7 + 0.3 * t), 3.4, 0.14);
      }
      lashG.setAttribute("d", "");
      lashG.innerHTML = '<path d="' + s + '"/>';
      var s2 = "";
      for (var k = 0; k < 14; k++) {
        var v = 0.14 + (k / 13) * 0.78, pl = bez(A, [300, lerp(344, 362, t)], [700, lerp(344, 366, t)], B, v), tl2 = dbez(A, [300, lerp(344, 362, t)], [700, lerp(344, 366, t)], B, v);
        s2 += lash(pl, tl2, -1, -0.2 - v * 0.5, 16 + JIT[k + 4] * 10, 1.8, -0.1);
      }
      lashLow.innerHTML = '<path d="' + s2 + '"/>';
    }
    var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); }, easeIn = function (x) { return x * x; }, easeIO = function (x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    function tween(from, to, ms, ease, done) {
      var t0 = null;
      function step(now) {
        if (t0 === null) t0 = now;
        var k = clamp((now - t0) / ms, 0, 1);
        paint(from + (to - from) * ease(k));
        if (k < 1) requestAnimationFrame(step); else if (done) done();
      }
      requestAnimationFrame(step);
    }
    function look(x, y, ms) { gaze.style.transition = "transform " + ms + "ms cubic-bezier(.3,.7,.3,1)"; gaze.style.transform = "translate(" + x + "px," + y + "px)"; }
    function blink(layer, hold, next, gx, gy) {
      // The lid drops fast, rests a beat, then lifts a little slower.
      tween(1, 0, 120, easeIn, function () {
        tz.setAttribute("data-layer", layer); tone();
        setTimeout(function () {
          look(gx || 0, gy || 0, 0);
          tween(0, 1, 230, easeOut, function () { setTimeout(next, hold); });
        }, 70);
      });
    }
    paint(0); look(-34, 10, 0);
    setTimeout(function () {
      // The eye wakes slowly, looking a little to the side, then settles on you.
      tween(0, 1, 520, easeIO, function () {
        look(0, 0, 620);
        setTimeout(function () {
          blink("1", 640, function () {
            blink("2", 760, function () {
              blink("3", 820, function () {
                blink("0", 380, function () {
                  tz.setAttribute("data-step", "word");
                  setTimeout(finish, 1200);
                }, 6, -2);
              }, -4, 3);
            }, 5, 2);
          }, 0, 0);
        }, 420);
      });
    }, 700);
    setTimeout(finish, 12000);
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
