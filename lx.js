// The Link pages: bLink teaser, scroll sequences, quiz cards, postcards, product views and the postcard form.
(function () {
  var $all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // Meet Zi Republic: each word darkens as it passes the reading line, and the lead's marker sweeps in once the section shows.
  $all("[data-zr-read]").forEach(function (sec) {
    var words = $all(".zr-read-body .rw", sec), raf = 0;
    var rm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) { sec.classList.add("lit"); words.forEach(function (w) { w.classList.add("on"); }); return; }
    function tick() {
      raf = 0;
      var line = window.innerHeight * (window.innerWidth < 961 ? 0.8 : 0.62);
      for (var i = 0; i < words.length; i++) { var r = words[i].getBoundingClientRect(); words[i].classList.toggle("on", r.top < line); }
      var sr = sec.getBoundingClientRect(); if (sr.top < window.innerHeight * 0.7 && sr.bottom > 0) sec.classList.add("lit");
    }
    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    window.addEventListener("resize", function () { if (!raf) raf = requestAnimationFrame(tick); });
    tick();
  });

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

  // The hero headline rises once the loading screen has gone
  function heroGo() { document.documentElement.classList.add("hero-go"); }
  if (!$all("[data-loader]").length) { heroGo(); }

  // bLink loading screen: an eye wakes, blinks three times with the brand in its iris, then opens onto the page. Plays once per visit.
  $all("[data-loader]").forEach(function (ld) {
    var tz = ld.querySelector(".tz"), root = document.documentElement;
    var seen = false; try { seen = window.sessionStorage.getItem("zld") === "1"; } catch (e) {}
    // Right after the password the loading screen plays again, even if it already played this visit.
    if (/(?:^|;\s*)zibura_in=1/.test(document.cookie)) { seen = false; document.cookie = "zibura_in=; Path=/; Max-Age=0; Secure; SameSite=Lax"; }
    function finish() {
      if (ld.getAttribute("data-gone")) return; ld.setAttribute("data-gone", "1");
      try { window.sessionStorage.setItem("zld", "1"); } catch (e) {}
      alive = false; ld.classList.add("out"); root.classList.remove("ld-on"); heroGo();
      setTimeout(function () { if (ld.parentNode) ld.parentNode.removeChild(ld); }, 1000);
    }
    if (reduce || seen) { if (ld.parentNode) ld.parentNode.removeChild(ld); heroGo(); return; }
    root.classList.add("ld-on");
    ld.addEventListener("click", function (e) { finish(); });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "Enter") finish(); });

    var NS = "http://www.w3.org/2000/svg";
    var clipPath = tz.querySelector("#tz-open path"), top = tz.querySelector(".tz-top"), low = tz.querySelector(".tz-low"), crease = tz.querySelector(".tz-crease");
    var lashG = tz.querySelector(".tz-lashes"), lashLow = tz.querySelector(".tz-lashes-low"), gaze = tz.querySelector(".tz-gaze"), stria = tz.querySelector(".tz-stria");
    var pup = tz.querySelector(".tz-pupil"), refl = tz.querySelector(".tz-refl"), cheek = tz.querySelector(".tz-cheek"), svgEl = tz.querySelector(".tz-svg");
    var A = [120, 262], B = [880, 238];
    var lerp = function (a, b, k) { return a + (b - a) * k; };
    // Iris: warm fibres, dark fibres, a wavy collarette ring near the pupil
    function rnd(i, s) { var v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); }
    function pol(a, r) { return [500 + Math.cos(a) * r, 216 + Math.sin(a) * r]; }
    function fibres(n, r0min, r0var, r1min, r1var, seed) {
      var d = "";
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2 + (rnd(i, seed) - 0.5) * 0.09;
        var p0 = pol(a, r0min + rnd(i, seed + 1) * r0var), p2 = pol(a + (rnd(i, seed + 2) - 0.5) * 0.07, r1min + rnd(i, seed + 3) * r1var);
        var pm = pol(a + (rnd(i, seed + 4) - 0.5) * 0.1, (r0min + r1min) / 2 + 6);
        d += "M" + p0[0].toFixed(1) + " " + p0[1].toFixed(1) + "Q" + pm[0].toFixed(1) + " " + pm[1].toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
      }
      return d;
    }
    function addPath(d, stroke, op, w) {
      var p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("stroke", stroke); p.setAttribute("stroke-opacity", op); p.setAttribute("stroke-width", w); p.setAttribute("fill", "none"); p.setAttribute("stroke-linecap", "round"); stria.appendChild(p);
    }
    addPath(fibres(70, 46, 8, 70, 30, 1), "#a8662a", ".42", "3.2");
    addPath(fibres(110, 48, 6, 84, 24, 2), "#efbd74", ".30", "1.5");
    addPath(fibres(96, 60, 10, 98, 12, 3), "#190a04", ".50", "2.4");
    var col = ""; for (var c = 0; c <= 140; c++) { var ca = (c / 140) * Math.PI * 2, cp = pol(ca, 66 + 4.5 * Math.sin(ca * 13) + 2 * Math.sin(ca * 5 + 1)); col += (c ? "L" : "M") + cp[0].toFixed(1) + " " + cp[1].toFixed(1); }
    addPath(col + "Z", "#f0c27a", ".34", "2.6");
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
    // t is how open the eye is (0 shut, 1 open). w bends the shut lid into a smiling arch for the wink. dy lets the upper lid follow the gaze.
    function paint(t, w, dy) {
      t = clamp(t, 0, 1); w = clamp(w, 0, 1);
      var base = lerp(344, 112, w), top1 = 72 + dy, top2 = 62 + dy;
      var u1 = [300, lerp(base, top1, t)], u2 = [700, lerp(base, top2, t)], l1 = [300, lerp(base, 362, t)], l2 = [700, lerp(base, 366, t)];
      var up = ["M" + A[0] + " " + A[1] + "C" + u1[0] + " " + u1[1].toFixed(1) + " " + u2[0] + " " + u2[1].toFixed(1) + " " + B[0] + " " + B[1]];
      var lo = "C" + l2[0] + " " + l2[1].toFixed(1) + " " + l1[0] + " " + l1[1].toFixed(1) + " " + A[0] + " " + A[1];
      clipPath.setAttribute("d", up[0] + lo + "Z");
      top.setAttribute("d", up[0]);
      low.setAttribute("d", "M" + A[0] + " " + A[1] + "C" + l1[0] + " " + l1[1].toFixed(1) + " " + l2[0] + " " + l2[1].toFixed(1) + " " + B[0] + " " + B[1]);
      var cy1 = lerp(lerp(300, 70, w), 8, t), cy2 = lerp(lerp(296, 66, w), -2, t);
      crease.setAttribute("d", "M150 238C320 " + cy1.toFixed(1) + " 690 " + cy2.toFixed(1) + " 860 214");
      crease.setAttribute("opacity", (0.12 + 0.5 * t).toFixed(2));
      top.setAttribute("stroke-width", (9 + 4 * w).toFixed(1)); low.setAttribute("stroke-width", (3 + 3 * w).toFixed(1));
      var s = "", n = 26, swing = (1 - t) * Math.PI * 0.94;
      for (var i = 0; i < n; i++) {
        var u = 0.06 + (i / (n - 1)) * 0.9, p = bez(A, u1, u2, B, u), tn = dbez(A, u1, u2, B, u);
        var len = 34 + 26 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * 0.6 + 20 * u + JIT[i] * 12;
        s += lash(p, tn, 1, 0.1 + u * 0.75 + swing * (0.75 + 0.25 * u), len * (0.7 + 0.3 * t), 3.4, 0.14);
      }
      lashG.innerHTML = '<path d="' + s + '"/>';
      var s2 = "";
      for (var k = 0; k < 14; k++) {
        var v = 0.14 + (k / 13) * 0.78, pl = bez(A, [300, lerp(base, 362, t)], [700, lerp(base, 366, t)], B, v), tl2 = dbez(A, [300, lerp(base, 362, t)], [700, lerp(base, 366, t)], B, v);
        s2 += lash(pl, tl2, -1, -0.2 - v * 0.5, 16 + JIT[k + 4] * 10, 1.8, -0.1);
      }
      lashLow.innerHTML = '<path d="' + s2 + '"/>';
    }
    var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); }, easeIn = function (x) { return x * x; }, easeIO = function (x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    var easeSac = function (x) { var c1 = 0.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    // State drawn every frame: lid openness, gaze, pupil size
    var lid = { t: 0, w: 0 }, G = { x: -34, y: 10 }, PR = { v: 44 }, alive = true;
    function anim(o, k, to, ms, ease, done) {
      var from = o[k], t1 = null;
      function step(now) {
        if (t1 === null) t1 = now;
        var u = clamp((now - t1) / ms, 0, 1);
        o[k] = from + (to - from) * ease(u);
        if (u < 1) requestAnimationFrame(step); else if (done) done();
      }
      requestAnimationFrame(step);
    }
    // A saccade: the eye jumps fast, overshoots a touch and settles. Longer jumps take a little longer.
    function saccade(x, y, done) {
      var x0 = G.x, y0 = G.y, d = Math.max(70, 40 + Math.hypot(x - x0, y - y0) * 2.8), t1 = null;
      function step(now) {
        if (t1 === null) t1 = now;
        var u = clamp((now - t1) / d, 0, 1), e = easeSac(u);
        G.x = x0 + (x - x0) * e; G.y = y0 + (y - y0) * e;
        if (u < 1) requestAnimationFrame(step); else if (done) done();
      }
      requestAnimationFrame(step);
    }
    function tick(now) {
      if (!alive) return;
      // Tiny constant drift and a slow pupil flutter keep the eye alive between jumps
      var dx = Math.sin(now / 330) * 0.7 + Math.sin(now / 97) * 0.25, dyy = Math.cos(now / 290) * 0.55 + Math.sin(now / 121) * 0.2;
      var gx = G.x + dx, gy = G.y + dyy, sx = 1 - Math.min(0.06, Math.abs(gx) / 700);
      gaze.setAttribute("transform", "translate(" + gx.toFixed(2) + " " + gy.toFixed(2) + ") translate(500 216) scale(" + sx.toFixed(3) + " 1) translate(-500 -216)");
      refl.setAttribute("transform", "translate(" + (gx * 0.5).toFixed(2) + " " + (gy * 0.5).toFixed(2) + ")");
      pup.setAttribute("r", (PR.v + Math.sin(now / 420) * 0.9 + Math.sin(now / 155) * 0.4).toFixed(2));
      paint(lid.t, lid.w, clamp(G.y, -12, 14) * 0.35);
      cheek.setAttribute("opacity", (lid.w * 0.85).toFixed(2));
      cheek.setAttribute("transform", "translate(0 " + (-46 * lid.w).toFixed(1) + ")");
      svgEl.style.transform = lid.w > 0.001 ? "rotate(" + (-2.6 * lid.w).toFixed(2) + "deg) translateY(" + (-6 * lid.w).toFixed(1) + "px)" : "";
      requestAnimationFrame(tick);
    }
    paint(0, 0, 0);
    requestAnimationFrame(tick);
    function blink(layer, hold, next, gx, gy, pr) {
      // The lid drops fast, rests a beat, then lifts a little slower. The eye rolls up a touch as it shuts.
      anim(G, "y", G.y - 5, 120, easeIn);
      anim(lid, "t", 0, 120, easeIn, function () {
        tz.setAttribute("data-layer", layer);
        setTimeout(function () {
          G.x = gx || 0; G.y = gy || 0; PR.v = pr || 44;
          anim(lid, "t", 1, 230, easeOut, function () { setTimeout(next, hold); });
        }, 70);
      });
    }
    function wink(done) {
      // One eye, one wink: the lid closes into a smile, the cheek lifts, then it opens again
      saccade(0, 0);
      setTimeout(function () {
        tz.setAttribute("data-wink", "1");
        anim(lid, "w", 1, 150, easeOut);
        anim(lid, "t", 0, 180, easeIn, function () {
          setTimeout(function () {
            tz.removeAttribute("data-wink"); anim(lid, "w", 0, 280, easeIO);
            anim(lid, "t", 1, 280, easeOut, function () { setTimeout(done, 240); });
          }, 360);
        });
      }, 120);
    }
    function zoom() {
      // The eye opens onto the page: we fall through the pupil
      ld.classList.add("zm");
      anim(PR, "v", 72, 1000, easeIn);
      setTimeout(heroGo, 460);
      setTimeout(finish, 1500);
    }
    setTimeout(function () {
      // The eye wakes slowly, looking a little to the side, then jumps to you
      anim(lid, "t", 1, 520, easeIO, function () {
        setTimeout(function () {
          saccade(0, 0, function () {
            setTimeout(function () {
              blink("1", 520, function () {
                saccade(6, -3);
                blink("2", 600, function () {
                  blink("3", 680, function () {
                    blink("0", 300, function () {
                      saccade(-5, 2, function () {
                        setTimeout(function () { saccade(0, 0); }, 260);
                        tz.setAttribute("data-step", "word");
                        setTimeout(function () { wink(zoom); }, 760);
                      });
                    }, 7, -3, 46);
                  }, 0, 0, 44);
                }, 0, 0, 44);
              }, 0, 0, 36);
            }, 260);
          });
        }, 380);
      });
    }, 450);
    setTimeout(finish, 14000);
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
    var heads = $all(".lx-h1, .lx-h2, .lx-h3, .lx-details li, .lx-sign .lx-h1").filter(function (h) { return !h.closest("[data-seq], .hs-pin, .tz, .qc, .st-pin, .lx-pick, .lx-result"); });
    var hio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); hio.unobserve(e.target); } }); }, { threshold: 0.4 });
    heads.forEach(function (h) {
      if (h.querySelector("*")) return;
      var words = h.textContent.trim().split(/\s+/);
      var full = h.textContent.trim(), isH = /^H[1-6]$/.test(h.tagName);
      if (isH) h.setAttribute("aria-label", full);
      // A paragraph or list item cannot carry a label, so screen readers get the whole sentence from a hidden copy.
      h.innerHTML = (isH ? "" : '<span class="vh">' + full.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>") + words.map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span></span>"; }).join(" ");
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

  // Product page while the sale is on: Grab your Link adds the bag to the cart and opens the cart.
  $all("[data-add-link]").forEach(function (b) {
    b.addEventListener("click", function () {
      var slug = b.getAttribute("data-add-link"), color = b.getAttribute("data-color"), size = b.getAttribute("data-size");
      var cart = [];
      try { cart = JSON.parse(localStorage.getItem("zibura_cart") || "[]") || []; } catch (e) {}
      var line = cart.filter(function (l) { return l.slug === slug && l.color === color && l.size === size; })[0];
      if (line) line.qty = Math.min(line.qty + 1, 10); else cart.push({ slug: slug, color: color, size: size, qty: 1 });
      try { localStorage.setItem("zibura_cart", JSON.stringify(cart)); } catch (e) {}
      location.href = "/cart/";
    });
  });

  // Share the site link
  $all("[data-share]").forEach(function (b) {
    var label = b.textContent;
    function note(t) { b.textContent = t; setTimeout(function () { b.textContent = label; }, 2400); }
    b.addEventListener("click", function () {
      var url = location.origin + "/the-link/";
      var data = { title: "Zibura | The Link", text: "Saw this and thought of you.", url: url };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      function legacy() {
        var t = document.createElement("textarea"); t.value = url; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0;top:0;left:0";
        document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(t); note(ok ? "Link copied" : url);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { note("Link copied"); }).catch(legacy); else legacy();
    });
  });

  // Quiz answers
  $all("[data-pick]").forEach(function (q) {
    $all("[data-pick-btn]", q).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-pick-btn");
        $all("[data-pick-btn]", q).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        $all("[data-result]", q).forEach(function (r) { r.hidden = r.getAttribute("data-result") !== k; });
        var shown = q.querySelector("[data-result=\"" + k + "\"]");
        if (shown && shown.scrollIntoView) { var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; shown.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); }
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
          if (x.ok) { f.reset(); f.classList.remove("tried"); ok.hidden = false; btn.hidden = true; }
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
          if (x.ok) { f.reset(); f.classList.remove("tried"); ok.hidden = false; btn.hidden = true; }
          else { err.textContent = (x.j && x.j.error) || "Something went wrong. Try again in a moment."; err.hidden = false; btn.disabled = false; }
        })
        .catch(function () { err.textContent = "Something went wrong. Try again in a moment."; err.hidden = false; btn.disabled = false; });
    });
  });

  // ---------- Hero story: the headline, a scroll story, and a ticker that runs on its own ----------
  var setW = function (el, w) { el.style.fontVariationSettings = '"wght" ' + w + ', "opsz" 40'; };
  $all("[data-story]").forEach(function (sec) {
    var pin = sec.querySelector(".st-pin"), stage = sec.querySelector(".st-stage"), beats = $all(".st-beat", sec), rings = sec.querySelector(".st-rings");
    var mq = sec.querySelector(".st-mq-in"), letters = $all(".st-h1 .kl", sec), root = document.documentElement;
    var pinned = false, vis = true, b = -1, raf = 0, vel = 0, lastY = window.scrollY, lastT = 0, mqx = 0, frame = 0, lc = [], pvx = -999, pvy = -999, lastMove = 0;
    letters.forEach(function (el, i) { el.style.transitionDelay = (i * 42) + "ms"; });
    function hdr() {
      var n = document.querySelector(".notice"), h = document.querySelector(".site-header");
      root.style.setProperty("--hdr", ((n ? n.offsetHeight : 0) + (h ? h.offsetHeight : 0)) + "px");
    }
    function mode() { hdr(); pinned = !reduce && window.innerHeight >= 540; root.classList.toggle("story-on", pinned); }
    function calc() {
      var r = sec.getBoundingClientRect(), span = sec.offsetHeight - window.innerHeight;
      var p = pinned && span > 0 ? clamp(-r.top / span, 0, 1) : 0;
      var T = [0.1, 0.32, 0.54, 0.76], nb = 0;
      for (var i = 0; i < T.length; i++) { if (p >= T[i]) nb = i + 1; }
      if (!pinned) nb = 0;
      if (nb !== b) {
        b = nb; pin.setAttribute("data-b", String(b)); if (window.ZS) window.ZS.play("beat");
        beats.forEach(function (el, k) { el.classList.toggle("on", k + 1 === b); el.classList.toggle("past", k + 1 < b); });
      }
      if (rings) rings.style.setProperty("--rp", clamp((p - 0.5) / 0.2, 0, 1).toFixed(3));
      if (stage) stage.style.setProperty("--sy", (-p * 150).toFixed(1) + "px");
    }
    function measure() {
      lc = letters.map(function (el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    }
    function tick(t) {
      if (!vis) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      var dt = lastT ? Math.min(3, (t - lastT) / 16.7) : 1; lastT = t;
      var y = window.scrollY; vel += (Math.min(60, Math.abs(y - lastY)) - vel) * 0.12; lastY = y;
      if (mq) {
        mqx -= (0.7 + vel * 0.45) * dt;
        var w = mq.scrollWidth / 4; if (w > 0 && -mqx > w) mqx += w;
        mq.style.transform = "translate3d(" + mqx.toFixed(1) + "px,0,0)";
      }
      if (b <= 0 && letters.length && document.documentElement.classList.contains("hero-go")) {
        frame++; if (frame % 10 === 1) measure();
        var idle = t - lastMove > 1800, vx = pvx, vy = pvy;
        if (idle) { vx = window.innerWidth * (0.3 + 0.22 * Math.sin(t * 0.0007)); vy = window.innerHeight * 0.45; }
        for (var i = 0; i < letters.length; i++) {
          var wv = 0.5 + 0.5 * Math.sin(t * 0.0017 - i * 0.55), d = 0;
          if (lc[i]) { var dist = Math.hypot(lc[i][0] - vx, lc[i][1] - vy); d = Math.pow(clamp(1 - dist / 240, 0, 1), 2); }
          setW(letters[i], Math.round(300 + 130 * wv + 270 * d));
        }
      }
    }
    mode(); calc();
    window.addEventListener("scroll", calc, { passive: true });
    window.addEventListener("resize", function () { mode(); calc(); measure(); });
    window.addEventListener("pointermove", function (e) { pvx = e.clientX; pvy = e.clientY; lastMove = performance.now(); }, { passive: true });
    if (!reduce) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) { raf = requestAnimationFrame(tick); } }, { threshold: 0 }).observe(sec);
      }
      raf = requestAnimationFrame(tick);
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(measure); }
    }
  });

  // ---------- Hero: a side-scrolling rail that drifts on its own and follows the hand ----------
  $all("[data-hero]").forEach(function (sec) {
    var rail = sec.querySelector(".hh-rail.front"), back = sec.querySelector(".hh-rail.back .hh-track"), letters = $all(".st-h1 .kl", sec), root = document.documentElement;
    var track = rail && rail.querySelector(".hh-track");
    function hdr() {
      var n = document.querySelector(".notice"), h = document.querySelector(".site-header");
      root.style.setProperty("--hdr", ((n ? n.offsetHeight : 0) + (h ? h.offsetHeight : 0)) + "px");
    }
    hdr(); window.addEventListener("resize", hdr);
    letters.forEach(function (el, i) { el.style.transitionDelay = (i * 42) + "ms"; });
    if (!rail || !track) return;
    var half = 0, dragging = false, sx = 0, sl = 0, paused = false, resumeAt = 0, vis = true, raf = 0, lastT = 0, pos = 0, moved = 0;
    function measureHalf() { half = track.scrollWidth / 2; }
    function wrap() { if (half > 0) { if (rail.scrollLeft >= half) rail.scrollLeft -= half; else if (rail.scrollLeft <= 0) rail.scrollLeft += half; } }
    var cards = $all(".hc", rail);
    function focus() {
      var cx = window.innerWidth / 2, span = Math.max(300, window.innerWidth * 0.6);
      for (var i = 0; i < cards.length; i++) {
        var r = cards[i].getBoundingClientRect();
        if (r.right < -80 || r.left > window.innerWidth + 80) continue;
        var d = Math.min(1, Math.abs(r.left + r.width / 2 - cx) / span), k = 1 - d;
        cards[i].style.transform = "translateY(" + (d * 22).toFixed(1) + "px) scale(" + (0.9 + 0.12 * k).toFixed(3) + ")";
        cards[i].style.opacity = (0.55 + 0.45 * k).toFixed(2);
      }
    }
    function paintBack() { if (back) back.style.transform = "translate3d(" + (-(rail.scrollLeft * 0.45)).toFixed(1) + "px,0,0)"; }
    function hold(ms) { resumeAt = performance.now() + ms; }
    rail.addEventListener("scroll", function () { wrap(); paintBack(); focus(); }, { passive: true });
    rail.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) hold(2600);
    }, { passive: true });
    rail.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") { hold(2600); return; }
      dragging = true; moved = 0; sx = e.clientX; sl = rail.scrollLeft; rail.classList.add("drag"); try { rail.setPointerCapture(e.pointerId); } catch (x) {}
    });
    rail.addEventListener("pointermove", function (e) {
      if (!dragging) return; var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); rail.scrollLeft = sl - dx; hold(2600);
    });
    function end() { if (!dragging) return; dragging = false; rail.classList.remove("drag"); hold(2600); }
    rail.addEventListener("pointerup", end); rail.addEventListener("pointercancel", end);
    rail.addEventListener("touchstart", function () { hold(3000); }, { passive: true });
    rail.addEventListener("mouseenter", function () { paused = true; });
    rail.addEventListener("mouseleave", function () { paused = false; });
    rail.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { rail.scrollBy({ left: 320, behavior: "smooth" }); hold(3000); e.preventDefault(); }
      if (e.key === "ArrowLeft") { rail.scrollBy({ left: -320, behavior: "smooth" }); hold(3000); e.preventDefault(); }
    });
    function tick(t) {
      if (!vis) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      var dt = lastT ? Math.min(3, (t - lastT) / 16.7) : 1; lastT = t;
      if (!paused && !dragging && t > resumeAt) {
        pos = rail.scrollLeft + 0.55 * dt; rail.scrollLeft = pos;
      }
    }
    measureHalf(); wrap(); paintBack(); focus();
    window.addEventListener("resize", function () { measureHalf(); focus(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureHalf);
    window.addEventListener("load", measureHalf);
    if (!reduce) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) { lastT = 0; raf = requestAnimationFrame(tick); } }, { threshold: 0 }).observe(sec);
      }
      raf = requestAnimationFrame(tick);
    }
  });

  // ---------- Closing band: the headline answers your scroll ----------
  $all("[data-kinetic='scroll']").forEach(function (h) {
    if (reduce) return;
    var ls = $all(".kl", h), host = h.closest("section") || h;
    function paint() {
      var r = host.getBoundingClientRect(), p = clamp(1 - (r.top + r.height * 0.5) / (window.innerHeight + r.height * 0.5), 0, 1);
      ls.forEach(function (el, i) { var t = clamp((p - 0.18) * 2.3 - i * 0.035, 0, 1); setW(el, Math.round(300 + 400 * Math.sin(t * Math.PI))); });
    }
    window.addEventListener("scroll", paint, { passive: true }); window.addEventListener("resize", paint); paint();
  });

  // ---------- A soft 3D tilt on phones, cards and the film frame ----------
  var sway = [], swayRaf = 0;
  function swayLoop(t) {
    var any = false;
    sway.forEach(function (s, k) {
      if (!s.on) return; any = true;
      s.el.style.setProperty("--ry", (Math.sin(t * 0.0008 + k) * s.amp).toFixed(2) + "deg");
      s.el.style.setProperty("--rx", (Math.cos(t * 0.0006 + k * 2) * s.amp * 0.6).toFixed(2) + "deg");
    });
    swayRaf = any ? requestAnimationFrame(swayLoop) : 0;
  }
  $all("[data-tilt]").forEach(function (el) {
    if (reduce) return;
    var amp = el.getAttribute("data-tilt") === "soft" ? 3 : 8;
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", (x * amp * 2).toFixed(2) + "deg"); el.style.setProperty("--rx", (-y * amp * 2).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    } else if ("IntersectionObserver" in window) {
      var s = { el: el, amp: amp * 0.7, on: false }; sway.push(s);
      new IntersectionObserver(function (es) { s.on = es[0].isIntersecting; if (s.on && !swayRaf) { swayRaf = requestAnimationFrame(swayLoop); } }, { threshold: 0.1 }).observe(el);
    }
  });



  // ---------- Bag page: zoom on the main photo, and a slow push-in on the detail photos ----------
  $all(".lx-stage").forEach(function (st) {
    var hint = document.createElement("span"); hint.className = "lx-zhint"; hint.setAttribute("aria-hidden", "true");
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    hint.textContent = fine ? "Move over the photo to zoom" : "Tap the photo to zoom"; st.appendChild(hint);
    function origin(e) {
      var r = st.getBoundingClientRect();
      st.style.setProperty("--zx", Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)).toFixed(1) + "%");
      st.style.setProperty("--zy", Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)).toFixed(1) + "%");
    }
    if (fine) {
      st.addEventListener("pointerenter", function () { st.classList.add("zoom", "seen"); });
      st.addEventListener("pointermove", origin);
      st.addEventListener("pointerleave", function () { st.classList.remove("zoom"); });
    } else {
      st.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest(".lx-arrow")) return;
        origin(e); st.classList.toggle("zoom"); st.classList.add("seen");
      });
    }
    st.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".lx-arrow")) st.classList.remove("zoom"); });
  });
  var zs = $all("[data-zs]");
  if (zs.length && !reduce) {
    var zraf = 0;
    function zsTick() {
      zraf = 0; var h = window.innerHeight;
      zs.forEach(function (f) {
        var r = f.getBoundingClientRect(); if (r.bottom < 0 || r.top > h) return;
        var p = 1 - (r.top + r.height / 2) / (h + r.height / 2); // about 0 to 1 through the view
        f.style.setProperty("--z", (1 + Math.max(0, Math.min(1, p)) * 0.12).toFixed(3));
      });
    }
    window.addEventListener("scroll", function () { if (!zraf) zraf = requestAnimationFrame(zsTick); }, { passive: true });
    zsTick();
  }


  // ---------- Scripted phone chats ----------
  $all("[data-chat]").forEach(function (rp) {
    var th = rp.querySelector(".rp-thread"), txt = rp.querySelector(".rp-txt");
    var msgs = $all(".m", rp), start = +rp.getAttribute("data-start") || 0, timers = [], seen = false;
    function snd(n) { if (window.ZS && rp.closest(".duo")) window.ZS.play(n); }
    function at(ms, fn) { timers.push(setTimeout(fn, Math.max(0, ms))); }
    function wipe() {
      timers.forEach(clearTimeout); timers = [];
      msgs.forEach(function (m) { m.classList.remove("show", "tail"); });
      $all(".rcpt", rp).forEach(function (r) { r.remove(); });
      rp.classList.remove("typing-on", "compose", "flash"); txt.textContent = "";
    }
    function reveal(m) {
      $all(".rcpt", rp).forEach(function (r) { r.remove(); });
      var same = m.classList.contains("me") ? "me" : "them";
      msgs.forEach(function (x) { if (x !== m && x.classList.contains("show") && x.classList.contains(same)) x.classList.remove("tail"); });
      msgs.forEach(function (x) { if (x.classList.contains("show") && !x.classList.contains(same)) x.classList.remove("tail"); });
      m.classList.add("show"); m.classList.add("tail");
    }
    function receipt(m) {
      var r = document.createElement("small"); r.className = "rcpt"; r.textContent = "Delivered";
      m.parentNode.insertBefore(r, m.nextSibling);
      at(1500, function () { if (r.parentNode) r.textContent = "Read"; });
    }
    function showAll() {
      msgs.forEach(function (m) { m.classList.add("show"); });
      msgs.forEach(function (m, i) { var n = msgs[i + 1]; if (!n || n.className.indexOf(m.classList.contains("me") ? "me" : "them") < 0) m.classList.add("tail"); });
    }
    function play() {
      wipe();
      msgs.forEach(function (m) {
        var t = start + (+m.getAttribute("data-at") || 0), me = m.classList.contains("me");
        if (me) {
          var label = m.classList.contains("card") ? "" : m.textContent.trim();
          at(t - 750, function () { rp.classList.add("compose"); txt.textContent = label; snd("tick"); });
          at(t, function () {
            rp.classList.remove("compose"); txt.textContent = ""; reveal(m); snd("send"); receipt(m);
            if (m.classList.contains("photo")) { rp.classList.add("flash"); snd("shutter"); at(900, function () { rp.classList.remove("flash"); }); }
          });
        } else if (m.classList.contains("rx")) {
          at(t, function () { reveal(m); snd("recv"); rp.parentNode.classList.add("ping"); at(700, function () { rp.parentNode.classList.remove("ping"); }); });
        } else {
          at(t - 1100, function () { rp.classList.add("typing-on"); snd("tick"); });
          at(t, function () { rp.classList.remove("typing-on"); reveal(m); snd("recv"); });
        }
      });
      rp.dispatchEvent(new CustomEvent("chatplay"));
    }
    if (reduce || !("IntersectionObserver" in window)) { showAll(); return; }
    new IntersectionObserver(function (es, ob) {
      if (es[0].isIntersecting && !seen) { seen = true; play(); }
    }, { threshold: 0.45 }).observe(rp);
    rp.addEventListener("click", function () { if (seen) play(); });
    rp.style.cursor = "pointer";
  });

  // ---------- Liquid trail on the closing band ----------
  $all("[data-liquid]").forEach(function (host) {
    var cv = host.querySelector(".st-liquid"); if (!cv || reduce) { if (cv) cv.style.display = "none"; return; }
    var cx = cv.getContext("2d"), cw = 0, ch = 0, S = 0.5, vis = false, raf = 0, lx = null, ly = null, tx = 0, ty = 0, moved = 0, n = 0;
    function size() { var r = host.getBoundingClientRect(); cw = cv.width = Math.max(2, Math.round(r.width * S)); ch = cv.height = Math.max(2, Math.round(r.height * S)); }
    function blob(x, y, rad) {
      var gold = (n++ % 6) === 0, g = cx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, gold ? "rgba(246,214,140,.95)" : "rgba(255,255,255,.95)");
      g.addColorStop(0.55, gold ? "rgba(232,185,90,.55)" : "rgba(210,234,255,.6)");
      g.addColorStop(1, "rgba(210,234,255,0)");
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rad, 0, 6.2832); cx.fill();
    }
    function tick(t) {
      if (!vis) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      cx.globalCompositeOperation = "destination-out"; cx.fillStyle = "rgba(0,0,0,.07)"; cx.fillRect(0, 0, cw, ch);
      cx.globalCompositeOperation = "source-over";
      var x = tx, y = ty;
      if (t - moved > 1600) { x = cw * (0.5 + 0.36 * Math.sin(t * 0.0006)); y = ch * (0.5 + 0.3 * Math.sin(t * 0.0009 + 1.2)); }
      if (lx !== null) {
        var dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy), k = Math.min(8, Math.ceil(d / 6));
        for (var i = 1; i <= k; i++) { blob(lx + dx * i / k, ly + dy * i / k, 13 + Math.min(d, 50) * 0.28); }
      }
      lx = x; ly = y;
    }
    function aim(e) { var r = host.getBoundingClientRect(); tx = (e.clientX - r.left) * S; ty = (e.clientY - r.top) * S; moved = performance.now(); }
    host.addEventListener("pointermove", aim, { passive: true });
    host.addEventListener("touchmove", function (e) { if (e.touches[0]) aim(e.touches[0]); }, { passive: true });
    window.addEventListener("resize", size); size();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) { raf = requestAnimationFrame(tick); } }, { threshold: 0.05 }).observe(host);
    }
  });

  // ---------- Film: plays on its own, quietly, while on screen ----------
  $all("[data-video]").forEach(function (w) {
    var v = w.querySelector("video"); if (!v) return;
    v.muted = true; v.loop = true; v.playsInline = true;
    var sb = w.querySelector("[data-snd]");
    if (sb) sb.addEventListener("click", function (e) {
      e.stopPropagation();
      v.muted = !v.muted; if (!v.muted) { v.volume = 1; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      sb.setAttribute("aria-pressed", v.muted ? "false" : "true");
      sb.setAttribute("aria-label", v.muted ? "Turn sound on" : "Turn sound off");
      w.classList.toggle("snd-on", !v.muted);
    });
    if (reduce) { v.removeAttribute("autoplay"); v.pause(); return; }
    function go() { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) go(); else { v.pause(); if (!v.muted) { v.muted = true; w.classList.remove("snd-on"); if (sb) { sb.setAttribute("aria-pressed", "false"); sb.setAttribute("aria-label", "Turn sound on"); } } } }); }, { threshold: 0.25 }).observe(w);
    } else go();
  });

  // ---------- Card deck hero ----------
  $all("[data-deck]").forEach(function (sec) {
    var stack = sec.querySelector("[data-deck-stack]"); if (!stack) return;
    var cards = $all(".dk-card", stack), dots = $all(".dk-dot", stack), n = cards.length, top = 0, timer = null, paused = false;
    function place() {
      cards.forEach(function (c, i) {
        var d = (i - top + n) % n; c.setAttribute("data-p", String(d));
        c.setAttribute("aria-hidden", d === 0 ? "false" : "true");
      });
      var nEl = sec.querySelector("[data-deck-n]"); if (nEl) nEl.textContent = "0" + (top + 1);
      dots.forEach(function (d, i) { d.classList.toggle("on", i === top); d.setAttribute("aria-current", i === top ? "true" : "false"); });
    }
    function step(k) { top = (top + k + n) % n; place(); }
    function start() { stop(); if (reduce || paused) return; timer = setInterval(function () { if (!document.hidden) step(1); }, 4200); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    $all("[data-deck-step]", sec).forEach(function (b) { b.addEventListener("click", function () { step(parseInt(b.getAttribute("data-deck-step"), 10)); start(); }); });
    dots.forEach(function (d, i) { d.addEventListener("click", function () { top = i; place(); start(); }); });
    cards.forEach(function (c) { c.addEventListener("click", function () { if (swiped) { swiped = false; return; } if (c.getAttribute("data-p") !== "0") { top = cards.indexOf(c); place(); start(); } else { step(1); start(); } }); });
    stack.addEventListener("mouseenter", function () { paused = true; stop(); });
    stack.addEventListener("mouseleave", function () { paused = false; start(); });
    stack.addEventListener("focusin", function () { paused = true; stop(); });
    stack.addEventListener("focusout", function () { paused = false; start(); });
    stack.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { step(1); start(); } else if (e.key === "ArrowLeft") { step(-1); start(); } });
    var sx = null, swiped = false;
    stack.setAttribute("tabindex", "0");
    stack.addEventListener("pointerdown", function (e) { sx = e.clientX; swiped = false; });
    stack.addEventListener("pointerup", function (e) { if (sx === null) return; var d = e.clientX - sx; sx = null; if (Math.abs(d) > 40) { swiped = e.pointerType === "mouse"; step(d < 0 ? 1 : -1); start(); } });
    if (!reduce && window.matchMedia("(hover: hover)").matches) {
      sec.addEventListener("pointermove", function (e) {
        var r = sec.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        stack.style.setProperty("--px", (x * 10).toFixed(2) + "deg"); stack.style.setProperty("--py", (y * -6).toFixed(2) + "deg");
      });
      sec.addEventListener("pointerleave", function () { stack.style.setProperty("--px", "0deg"); stack.style.setProperty("--py", "0deg"); });
    }
    place(); start();
  });

  // ---------- Ministries accordion ----------
  $all("[data-acc]").forEach(function (acc) {
    var rows = $all(".rb-it-row", acc);
    rows.forEach(function (row) {
      var btn = row.querySelector("button");
      btn.addEventListener("click", function () {
        var open = !row.classList.contains("open");
        rows.forEach(function (r) { r.classList.remove("open"); r.querySelector("button").setAttribute("aria-expanded", "false"); });
        if (open) { row.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
      });
    });
  });

  // ---------- Republic calendar: mark what is next ----------
  $all("[data-days]").forEach(function (ol) {
    var now = new Date(), nxt = null;
    $all("li", ol).forEach(function (li) {
      var d = new Date(li.getAttribute("data-iso") + "T23:59:59");
      var w = li.querySelector("[data-when]");
      if (d < now) { li.classList.add("past"); }
      else if (!nxt) { nxt = li; li.classList.add("next"); if (w) w.textContent = "Next up"; }
    });
  });
})();


// ---------- Message flights between the two phones, and a soft message sound ----------
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ctxA = null, unlocked = false;
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) { ctxA = new AC(); if (ctxA.resume) ctxA.resume(); } } catch (e) { ctxA = null; }
  }
  ["pointerdown", "touchstart", "keydown"].forEach(function (ev) { window.addEventListener(ev, unlock, { once: true, passive: true }); });
  function tone(f, t0, dur, vol, type) {
    var o = ctxA.createOscillator(), g = ctxA.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, ctxA.currentTime + t0);
    g.gain.setValueAtTime(0.0001, ctxA.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol, ctxA.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, ctxA.currentTime + t0 + dur);
    o.connect(g); g.connect(ctxA.destination); o.start(ctxA.currentTime + t0); o.stop(ctxA.currentTime + t0 + dur + 0.05);
  }
  var reduceM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.ZS = {
    play: function (n) {
      if (!ctxA || reduceM || document.hidden) return;
      try {
        if (n === "send") { tone(660, 0, 0.14, 0.05); tone(990, 0.06, 0.16, 0.04); }
        else if (n === "recv") { tone(880, 0, 0.18, 0.06); tone(1320, 0.11, 0.26, 0.05); }
      } catch (e) {}
    }
  };
  var duo = $(".duo[data-flight]"); if (!duo) return;
  var pa = $(".ph.pa", duo), pb = $(".ph.pb", duo), fly = $(".fly", duo), svg = $(".lx-orbit", duo);
  var FL = +duo.getAttribute("data-flight") || 1000, timers = [], raf = 0;
  function pt(P, t) { var u = 1 - t; return [u*u*u*P[0][0] + 3*u*u*t*P[1][0] + 3*u*t*t*P[2][0] + t*t*t*P[3][0], u*u*u*P[0][1] + 3*u*u*t*P[1][1] + 3*u*t*t*P[2][1] + t*t*t*P[3][1]]; }
  var TOP = [[150, 300], [150, 70], [850, 70], [850, 300]], BOT = [[850, 300], [850, 530], [150, 530], [150, 300]];
  function send(path) {
    var r = svg.getBoundingClientRect(), d = duo.getBoundingClientRect(), t0 = null;
    if (!r.width || !r.height) return;
    cancelAnimationFrame(raf);
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / (FL - 80)), e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2) / 2, p = pt(path, e);
      fly.style.transform = "translate(" + (r.left - d.left + p[0] / 1000 * r.width) + "px," + (r.top - d.top + p[1] / 600 * r.height) + "px) scale(" + (0.6 + 0.4 * Math.sin(Math.PI * k)) + ")";
      fly.style.opacity = String(Math.min(1, Math.sin(Math.PI * k) * 2.2));
      if (k < 1) raf = requestAnimationFrame(frame); else fly.style.opacity = "0";
    }
    raf = requestAnimationFrame(frame);
  }
  function plan() {
    timers.forEach(clearTimeout); timers = [];
    [[pa, TOP], [pb, BOT]].forEach(function (pp) {
      var rp = $(".rp", pp[0]), st = +rp.getAttribute("data-start") || 0;
      Array.prototype.forEach.call(rp.querySelectorAll(".m.me"), function (m) {
        timers.push(setTimeout(function () { send(pp[1]); }, st + (+m.getAttribute("data-at") || 0)));
      });
    });
  }
  var ra = $(".rp", pa); if (ra && !reduceM) ra.addEventListener("chatplay", plan);
})();


// ---------- Box: pointer, drag and scroll depth ----------
(function () {
  var boxes = Array.prototype.slice.call(document.querySelectorAll(".bx3"));
  if (!boxes.length) return;
  boxes.forEach(function (b) { b.classList.add("shut"); b.addEventListener("click", function () { b.classList.add("tapped"); }); });
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) { boxes.forEach(function (b) { b.addEventListener("click", function () { b.classList.toggle("shut"); }); }); return; }
  boxes.forEach(function (box) {
    box.classList.add("js3d");
    var ry = -34, rx = -24, ty = -34, tx = -24, drag = false, lastX = 0, lastY = 0, hover = false, visible = false, raf = 0, idle = 0;
    function scrollBias() {
      var r = box.getBoundingClientRect(), vh = window.innerHeight || 800;
      var p = (r.top + r.height / 2) / vh;
      return (p - 0.5) * -70;
    }
    function frame(t) {
      var auto = (!drag && !hover) ? Math.sin(t / 2600) * 14 : 0;
      var goalY = Math.max(-24, Math.min(-10, ty + scrollBias() * 0.25 + auto * 0.6)), goalX = Math.max(-26, Math.min(-14, tx));
      ry += (goalY - ry) * 0.09; rx += (goalX - rx) * 0.09;
      box.style.setProperty("--ry", ry.toFixed(2) + "deg");
      box.style.setProperty("--rx", rx.toFixed(2) + "deg");
      box.style.setProperty("--sh", (1 + Math.abs(Math.sin((ry * Math.PI) / 180)) * 0.25).toFixed(3));
      if (visible) raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
    }, { threshold: 0.05 }).observe(box);
    box.addEventListener("pointermove", function (e) {
      var r = box.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      box.style.setProperty("--px", px.toFixed(3)); box.style.setProperty("--py", py.toFixed(3));
      if (drag) { ty += (e.clientX - lastX) * 0.6; tx = Math.max(-60, Math.min(10, tx - (e.clientY - lastY) * 0.35)); lastX = e.clientX; lastY = e.clientY; }
      else if (e.pointerType === "mouse") { hover = true; ty = -34 + px * 80; tx = -24 + py * -24; }
    });
    box.addEventListener("pointerleave", function () { hover = false; if (!drag) { tx = -24; ty = -34; } });
    box.addEventListener("pointerdown", function (e) { drag = true; lastX = e.clientX; lastY = e.clientY; box.classList.add("drag"); try { box.setPointerCapture(e.pointerId); } catch (x) {} });
    var downX = 0, downY = 0;
    box.addEventListener("pointerdown", function (e) { downX = e.clientX; downY = e.clientY; });
    box.addEventListener("click", function (e) { if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) < 6) box.classList.toggle("shut"); });
    function end() { drag = false; box.classList.remove("drag"); tx = -24; }
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
  });
})();

// ---------- Letter: each thought fades in toward the middle of the screen and eases out above it ----------
(function () {
  var bs = Array.prototype.slice.call(document.querySelectorAll("[data-letter] .zl-b"));
  if (!bs.length) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var tick = 0;
  function run() {
    tick = 0;
    var vh = window.innerHeight || 800;
    bs.forEach(function (b) {
      var t = b.querySelector(".zl-t"), r = t.getBoundingClientRect();
      var c = (r.top + r.height / 2) / vh;
      var o = c > 0.55 ? 1 - (c - 0.55) / 0.35 : (c < 0.35 ? 1 - (0.35 - c) / 0.3 : 1);
      o = Math.max(0.08, Math.min(1, o));
      b.style.setProperty("--o", o.toFixed(3));
    });
    var nt = document.querySelector(".note"), ph = document.querySelector(".note .photo-frame");
    if (nt && ph) { var nr = nt.getBoundingClientRect(), rp = Math.max(0, Math.min(1, -nr.top / Math.max(1, nr.height - vh))); ph.style.setProperty("--rp", rp.toFixed(3)); }
  }
  function req() { if (!tick) tick = requestAnimationFrame(run); }
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", req);
  run();
})();

// ---------- Link types: cards that move with the arrows or a swipe ----------
(function () {
  var root = document.querySelector("[data-lm-root]");
  if (!root) return;
  var track = root.querySelector(".lm-track");
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var x = 0, target = null, last = 0, vis = false, hover = false, raf = 0, BASE = 0;
  function half() { return track.scrollWidth / 2 + (parseFloat(getComputedStyle(track).columnGap) || 0) / 2; }
  function step() { var c = track.querySelector(".lm-card"); return c ? c.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0) : 300; }
  function frame(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    var h = half();
    if (target !== null) {
      var d = target - x; x += d * Math.min(1, dt * 7);
      if (Math.abs(d) < 0.5) { x = target; target = null; }
    } else if (!hover) { x -= BASE * dt; }
    if (x <= -h) { x += h; if (target !== null) target += h; }
    if (x > 0) { x -= h; if (target !== null) target -= h; }
    track.style.transform = "translateX(" + x.toFixed(2) + "px)";
    if (vis) raf = requestAnimationFrame(frame); else last = 0;
  }
  new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } }, { threshold: 0.01 }).observe(root);
  root.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
  root.addEventListener("pointerleave", function () { hover = false; });
  // Open with a slice of the last card on the left, so the row reads as something you can move both ways.
  x = Math.min(0, root.getBoundingClientRect().width * 0.08 - half()); track.style.transform = "translateX(" + x.toFixed(2) + "px)";
  var view = root.querySelector(".lm-view"), from = null;
  view.addEventListener("pointerdown", function (e) { from = { p: e.clientX, x: x }; target = null; });
  window.addEventListener("pointermove", function (e) { if (from) target = from.x + (e.clientX - from.p) * 1.4; });
  function drop() { from = null; }
  window.addEventListener("pointerup", drop); window.addEventListener("pointercancel", drop);
  var hold = 0;
  Array.prototype.forEach.call(root.querySelectorAll("[data-lm]"), function (b) {
    b.addEventListener("click", function () {
      var dir = parseInt(b.getAttribute("data-lm"), 10), cards = Array.prototype.slice.call(track.querySelectorAll(".lm-card"));
      var vw = root.getBoundingClientRect().width, cur = target !== null ? target : x, best = 0, bd = 1e9;
      cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 + cur - vw / 2); if (d < bd) { bd = d; best = i; } });
      var k = best + dir, c2 = cards[Math.max(0, Math.min(cards.length - 1, k))];
      target = vw / 2 - (c2.offsetLeft + c2.offsetWidth / 2);
      hold = performance.now() + 5000;
    });
  });
  var _f = frame;
  frame = function (t) { if (hold && t < hold && target === null) { last = t; track.style.transform = "translateX(" + x.toFixed(2) + "px)"; if (vis) raf = requestAnimationFrame(frame); return; } return _f(t); };
})();

// ---------- Postcards: arrows bring the next card front and centre ----------
(function () {
  Array.prototype.forEach.call(document.querySelectorAll("[data-pcwrap]"), function (w) {
    var row = w.querySelector(".lx-cards");
    Array.prototype.forEach.call(w.querySelectorAll("[data-pcarr]"), function (b) {
      b.addEventListener("click", function () {
        var dir = parseInt(b.getAttribute("data-pcarr"), 10), cards = Array.prototype.slice.call(row.querySelectorAll(".pc"));
        var mid = row.scrollLeft + row.clientWidth / 2, best = 0, bd = 1e9;
        cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
        var k = best + dir; if (k >= cards.length) k = 0; if (k < 0) k = cards.length - 1;
        var c2 = cards[k];
        row.scrollTo({ left: c2.offsetLeft + c2.offsetWidth / 2 - row.clientWidth / 2, behavior: "smooth" });
      });
    });
  });
})();

// ---------- Postcards: approved ones from visitors go on the wall ----------
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll("[data-pcwrap] .lx-cards"));
  if (!rows.length || !window.fetch) return;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function card(p) {
    var b = el("button", "pc pc-real"), inner = el("span", "pc-in"), front = el("span", "pc-f"), back = el("span", "pc-b"), img = el("img");
    b.type = "button"; b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", "Postcard from " + p.place + ". Tap to flip the postcard");
    img.src = "/api/postcard-image?id=" + p.id; img.alt = ""; img.loading = "lazy";
    front.appendChild(img); front.appendChild(el("span", "pc-cap", p.place));
    back.appendChild(el("span", "pc-msg" + (p.story.length > 170 ? " long" : ""), p.story)); back.appendChild(el("span", "pc-tag", p.signed));
    inner.appendChild(front); inner.appendChild(back); b.appendChild(inner);
    b.addEventListener("click", function () { b.setAttribute("aria-pressed", b.classList.toggle("flip") ? "true" : "false"); });
    return b;
  }
  fetch("/api/postcards").then(function (r) { return r.json(); }).then(function (d) {
    var list = (d && d.postcards) || [];
    if (!list.length) return;
    rows.forEach(function (row) {
      var samples = Array.prototype.slice.call(row.querySelectorAll(".pc"));
      var first = row.firstChild;
      list.forEach(function (p) { row.insertBefore(card(p), first); });
      // Each real postcard takes the place of a sample one.
      samples.slice(Math.max(0, samples.length - list.length)).forEach(function (s) { s.remove(); });
    });
  }).catch(function () {});
})();

// ---------- Letter book: pages turn, ink writes itself in on the pages you can see ----------
(function () {
  var bk = document.querySelector("[data-book]");
  var flat = document.querySelector("[data-flat]");
  if (flat) {
    var row = flat.querySelector(".bk-flat-row"), slides = Array.prototype.slice.call(row.querySelectorAll(".bk-slide")), n = slides.length, at = 0, busy = false;
    function paint() {
      slides.forEach(function (s, i) {
        s.classList.toggle("past", i < at); s.classList.toggle("cur", i === at);
        if (!s.getAttribute("data-moving")) s.style.zIndex = i < at ? i + 1 : n - i;
        var pg = s.querySelector(".bk-pg"); if (pg && i !== at) pg.classList.remove("live");
      });
      setTimeout(function () { var pg = slides[at].querySelector(".bk-pg"); if (pg) pg.classList.add("live"); }, 500);
      var c = flat.querySelector(".bk-count"); if (c) c.textContent = at === 0 ? "Cover" : at === n - 1 ? "The end" : "Page " + at + " of " + (n - 2);
      Array.prototype.forEach.call(flat.querySelectorAll("[data-flat-arr]"), function (b) { var d = parseInt(b.getAttribute("data-flat-arr"), 10); b.disabled = (d < 0 && at === 0) || (d > 0 && at === n - 1); });
    }
    function turn(d) {
      var t = Math.max(0, Math.min(n - 1, at + d)); if (t === at || busy) return;
      var mv = slides[d > 0 ? at : t]; mv.setAttribute("data-moving", "1"); mv.style.zIndex = 100; busy = true;
      at = t; paint();
      setTimeout(function () { mv.removeAttribute("data-moving"); paint(); busy = false; }, 950);
    }
    Array.prototype.forEach.call(flat.querySelectorAll("[data-flat-arr]"), function (b) { b.addEventListener("click", function () { turn(parseInt(b.getAttribute("data-flat-arr"), 10)); }); });
    var sx = null, sy = 0;
    row.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; });
    row.addEventListener("pointerup", function (e) { if (sx === null) return; var dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1); else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) { var r = row.getBoundingClientRect(); turn(e.clientX - r.left > r.width / 2 ? 1 : -1); } });
    row.addEventListener("pointercancel", function () { sx = null; });
    paint();
  }
  if (!bk) return;
  var book = bk.querySelector(".bk-book"), leaves = Array.prototype.slice.call(bk.querySelectorAll(".bk-leaf")), N = leaves.length, cur = 0;
  var prev = bk.querySelector("[data-bk='-1']"), next = bk.querySelector("[data-bk='1']"), count = bk.querySelector(".bk-count");
  function show() {
    leaves.forEach(function (l, i) { l.classList.toggle("flipped", i < cur); if (!l.getAttribute("data-moving")) l.style.setProperty("--z", ((i < cur ? i + 1 : N - i) * 0.7) + "px"); });
    book.setAttribute("data-spread", cur);
    Array.prototype.forEach.call(bk.querySelectorAll(".bk-pg.live"), function (p) { p.classList.remove("live"); });
    var a = leaves[cur - 1], b = leaves[cur];
    setTimeout(function () {
      if (a) a.querySelector(".bk-back .bk-pg").classList.add("live");
      if (b) b.querySelector(".bk-front .bk-pg").classList.add("live");
    }, 450);
    prev.disabled = cur === 0; next.disabled = cur === N;
    count.textContent = cur === 0 ? "Cover" : cur === N ? "The end" : "Page " + (cur * 2 - 1) + " and " + (cur * 2);
  }
  function go(d) {
    var n = Math.max(0, Math.min(N, cur + d)); if (n === cur) return;
    var l = leaves[d > 0 ? cur : cur - 1]; l.setAttribute("data-moving", "1"); l.style.setProperty("--z", "30px");
    cur = n; show();
    setTimeout(function () { var k = Array.prototype.indexOf.call(leaves, l); l.removeAttribute("data-moving"); l.style.setProperty("--z", ((k < cur ? k + 1 : N - k) * 0.7) + "px"); }, 1000);
  }
  prev.addEventListener("click", function () { go(-1); }); next.addEventListener("click", function () { go(1); });
  book.addEventListener("click", function (e) { var r = book.getBoundingClientRect(), x = e.clientX - r.left; if (x > r.width / 2) go(1); else if (cur > 0) go(-1); });
  document.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); });
  var sx = null;
  book.addEventListener("pointerdown", function (e) { sx = e.clientX; });
  book.addEventListener("pointerup", function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { e.stopPropagation(); go(dx < 0 ? 1 : -1); } });
  show();
})();

// Not on the list: pick a category, pick or write the line, then sign off
(function () {
  var box = document.querySelector("[data-other]"); if (!box) return;
  var f = box.querySelector("form"), s1 = f.querySelector('[data-step="1"]'), s2 = f.querySelector('[data-step="2"]'), s3 = f.querySelector('[data-step="3"]');
  var sugg = f.querySelector("[data-sugg-box]"), type = f.querySelector('[name="type"]'), cat = f.querySelector('[name="category"]');
  var prev = f.querySelector("[data-prev]"), prevT = f.querySelector("[data-prev-t]");
  function show() {
    var v = type.value.trim().replace(/^the one who\s*/i, "");
    if (!v) { prev.hidden = true; s3.hidden = true; return; }
    prevT.textContent = "You’re the one who " + v.replace(/^you\s+/i, "") + ".";
    prev.hidden = false; s3.hidden = false;
  }
  Array.prototype.forEach.call(s1.querySelectorAll("[data-cat]"), function (b) {
    b.addEventListener("click", function () {
      Array.prototype.forEach.call(s1.querySelectorAll("[data-cat]"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      cat.value = b.getAttribute("data-cat");
      if (/^the one who /i.test(type.value)) { type.value = ""; prev.hidden = true; s3.hidden = true; }
      var list = []; try { list = JSON.parse(b.getAttribute("data-sugg")); } catch (e) {}
      sugg.innerHTML = "";
      list.forEach(function (t) {
        var c = document.createElement("button"); c.type = "button"; c.className = "lx-chip"; c.textContent = "The one who " + t; c.setAttribute("aria-pressed", "false");
        c.addEventListener("click", function () {
          Array.prototype.forEach.call(sugg.children, function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); });
          type.value = "The one who " + t; show();
        });
        sugg.appendChild(c);
      });
      sugg.hidden = !list.length; s2.hidden = false;
      if (!list.length) { type.value = ""; prev.hidden = true; s3.hidden = true; }
      type.focus({ preventScroll: true });
    });
  });
  type.addEventListener("input", show);
})();

// Founder note: voiceover scroll page. Scenes follow the recording, words light up as they are spoken,
// graphics appear on their cue word, and the page scrolls itself with the voice.
(function () {
  var root = document.querySelector("[data-zn]"); if (!root) return;
  var audio = root.querySelector("[data-zaudio]"), bar = root.querySelector("[data-zbar]"), chip = root.querySelector("[data-zfollow]");
  var scenes = Array.prototype.slice.call(root.querySelectorAll(".zs[data-scene]"));
  var words = Array.prototype.slice.call(root.querySelectorAll(".zw")).map(function (el) { return { el: el, s: parseFloat(el.getAttribute("data-s")), e: parseFloat(el.getAttribute("data-e")) }; });
  var starts = scenes.map(function (s, i) { return parseFloat(s.getAttribute("data-start")) - (i ? 0.7 : 0.2); });
  var track = root.querySelector("[data-ztrack]"), fill = root.querySelector("[data-zfill]"), timeEl = root.querySelector("[data-ztime]");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dur = parseFloat(root.getAttribute("data-dur")) || 150, cur = -1, started = false, raf = 0, ready = false;
  function fmt(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function clean(w) { return String(w).toLowerCase().replace(/[^a-z0-9']/g, ""); }

  // Cues: each [data-cue] piece shows when its word is first spoken in its scene.
  // They match by word, so a new recording only needs a new note-timing.json.
  var cues = [];
  scenes.forEach(function (sc, si) {
    var ws = Array.prototype.slice.call(sc.querySelectorAll(".zw"));
    Array.prototype.forEach.call(sc.querySelectorAll("[data-cue]"), function (el, k) {
      var want = clean(el.getAttribute("data-cue")), at = null;
      for (var i = 0; i < ws.length; i++) { var w = clean(ws[i].textContent); if (w === want || w.indexOf(want) === 0) { at = parseFloat(ws[i].getAttribute("data-s")); break; } }
      if (at === null) at = parseFloat(sc.getAttribute("data-start")) + k; // word not found: show in order from the start of the scene
      cues.push({ el: el, t: at - 0.05, scene: si, k: k });
    });
  });
  function paintCues(t) { cues.forEach(function (c) { var on = t >= c.t; if (c.on !== on) { c.on = on; c.el.classList.toggle("in", on); } }); }
  // Reading without the voice: a scene's cues come in one after another once it is in view
  function readCues(si) {
    cues.forEach(function (c) {
      if (c.scene !== si || c.on) return; c.on = true;
      if (calm) { c.el.classList.add("in"); return; }
      setTimeout(function () { if (!started || audio.paused) c.el.classList.add("in"); }, 500 + c.k * 700);
    });
  }

  // Pen drawings: a [data-pen] path draws itself with a pen tip (.zhg-pen) riding the line, then its svg gets .drawn
  function pens(sc, on) {
    Array.prototype.forEach.call(sc.querySelectorAll("[data-pen]"), function (path) {
      var svg = path.ownerSVGElement, pen = svg.querySelector(".zhg-pen"), L = path.getTotalLength(), dur = parseFloat(path.getAttribute("data-pen")) * 1000 || 2500;
      cancelAnimationFrame(path._raf); path.style.strokeDasharray = L;
      if (!on) { svg.classList.remove("drawn", "drawing"); path.style.strokeDashoffset = L; return; }
      if (calm) { path.style.strokeDashoffset = 0; svg.classList.add("drawn"); return; }
      var t0 = performance.now() + 250; svg.classList.add("drawing");
      (function step(now) {
        var q = Math.max(0, Math.min(1, (now - t0) / dur)), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        path.style.strokeDashoffset = L * (1 - e);
        if (pen) { var pt = path.getPointAtLength(L * e); pen.setAttribute("cx", pt.x); pen.setAttribute("cy", pt.y); }
        if (q < 1) path._raf = requestAnimationFrame(step); else { svg.classList.remove("drawing"); svg.classList.add("drawn"); }
      })(performance.now());
    });
  }
  scenes.forEach(function (s) { pens(s, false); });
  function setScene(i) { if (i === cur) return; cur = i; scenes.forEach(function (s, k) { var on = k === i; if (s.classList.contains("act") !== on) { s.classList.toggle("act", on); pens(s, on); } }); }
  function sceneAt(t) { var k = 0; for (var i = 0; i < starts.length; i++) if (t >= starts[i]) k = i; return k; }
  function paint(t) {
    for (var i = 0; i < words.length; i++) {
      var w = words[i], on = t >= w.s, now = on && t < w.e;
      if (w.on !== on) { w.on = on; w.el.classList.toggle("on", on); }
      if (w.now !== now) { w.now = now; w.el.classList.toggle("now", now); }
    }
    paintCues(t);
    if (fill) fill.style.width = Math.min(100, (t / dur) * 100) + "%";
    if (track) { var pc = Math.round(Math.min(100, (t / dur) * 100)) || 0; if (track.getAttribute("aria-valuenow") !== String(pc)) { track.setAttribute("aria-valuenow", pc); track.setAttribute("aria-valuetext", Math.floor(t / 60) + " min " + Math.floor(t % 60) + " s"); } }
    if (timeEl) timeEl.textContent = fmt(t);
  }

  // Auto scroll. While the voice plays, the page rests on the scene being spoken.
  // A scene taller than the screen (long text on a phone) moves down with the words.
  // Scrolling by hand lets go of the page; "Follow along", or resting on the spoken scene, picks it back up.
  var follow = true, lastSet = -1, lastUser = 0;
  function sceneTop(el) { return el.getBoundingClientRect().top + window.pageYOffset; }
  function wantY(t) {
    var i = sceneAt(t), sc = scenes[i]; if (!sc) return null;
    var top = sceneTop(sc), extra = Math.max(0, sc.offsetHeight - window.innerHeight);
    if (!extra) return top;
    var s = parseFloat(sc.getAttribute("data-start")), e = parseFloat(sc.getAttribute("data-end"));
    var p = Math.max(0, Math.min(1, (t - s) / Math.max(1, e - s)));
    return top + extra * p;
  }
  function jump(to) { lastSet = Math.round(to); window.scrollTo({ top: to, left: 0, behavior: "instant" }); }
  function steer(t) {
    if (!follow) return;
    var to = wantY(t); if (to === null) return;
    var now = window.pageYOffset;
    if (lastSet >= 0 && Math.abs(now - lastSet) > 4) { letGo(); return; } // moved by something other than us
    if (calm) { if (Math.abs(to - now) > 2) jump(to); return; }
    var d = to - now;
    if (Math.abs(d) < 1) { lastSet = Math.round(now); return; }
    jump(Math.abs(d) < 10 ? to : now + d * 0.085 + (d > 0 ? 1 : -1));
  }
  function letGo() { if (!follow) return; follow = false; lastSet = -1; showChip(); }
  function pickUp() { follow = true; lastSet = -1; showChip(); }
  function showChip() { if (chip) chip.hidden = follow || audio.paused || !started; }
  function userMoved() { lastUser = Date.now(); if (!audio.paused) letGo(); }
  window.addEventListener("wheel", userMoved, { passive: true });
  window.addEventListener("touchmove", userMoved, { passive: true });
  window.addEventListener("keydown", function (e) {
    var t = e.target, tag = t && t.tagName;
    if (tag === "BUTTON" || tag === "INPUT" || tag === "TEXTAREA" || (t && t.getAttribute && t.getAttribute("role") === "slider")) return;
    if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| |Spacebar)$/.test(e.key)) userMoved();
  });
  if (chip) chip.addEventListener("click", function () { pickUp(); });
  // Resting on the scene being spoken picks the follow back up
  setInterval(function () {
    if (follow || audio.paused || Date.now() - lastUser < 1500) return;
    var sc = scenes[cur]; if (!sc) return;
    var r = sc.getBoundingClientRect(), vis = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (vis > window.innerHeight * 0.6) pickUp();
  }, 500);

  function tick() {
    var t = audio.currentTime; paint(t);
    setScene(sceneAt(t));
    if (!audio.paused && !audio.ended) { steer(t); raf = requestAnimationFrame(tick); }
  }
  function begin() {
    if (!started) { started = true; root.classList.add("vo"); scenes.forEach(function (s) { s.classList.remove("read"); }); cues.forEach(function (c) { c.on = null; }); }
  }
  function toggle() {
    if (!ready) return;
    if (audio.ended) audio.currentTime = 0;
    if (audio.paused) { begin(); pickUp(); var p = audio.play(); if (p && p.catch) p.catch(function () {}); } else audio.pause();
  }
  Array.prototype.forEach.call(root.querySelectorAll("[data-zn-play]"), function (b) { b.addEventListener("click", toggle); });
  audio.addEventListener("play", function () { root.classList.add("playing"); showChip(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); });
  audio.addEventListener("pause", function () { root.classList.remove("playing"); showChip(); tick(); });
  audio.addEventListener("ended", function () { root.classList.remove("playing"); showChip(); tick(); });
  audio.addEventListener("seeked", function () { tick(); });
  function ok() { if (ready) return; ready = true; if (bar) bar.hidden = false; root.classList.add("has-audio"); }
  var foot = document.querySelector(".site-footer");
  if (bar && foot && window.IntersectionObserver) new IntersectionObserver(function (es) { bar.classList.toggle("off", es[0].isIntersecting); }).observe(foot);
  audio.addEventListener("loadedmetadata", function () { if (audio.duration > 20) { dur = audio.duration; ok(); } });
  audio.addEventListener("error", function () { ready = false; if (bar) bar.hidden = true; var pl = root.querySelector(".zs-cover .zplay"); if (pl) pl.hidden = true; var h = root.querySelector(".zhint"); if (h) h.textContent = "Scroll to read"; });
  if (audio.readyState >= 1 && audio.duration > 20) ok();
  // Seeking from the bar or a word brings the page back to the voice
  function seek(t) { audio.currentTime = Math.max(0, Math.min(dur - 0.05, t)); begin(); pickUp(); if (audio.paused) { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } tick(); }
  if (track) {
    track.addEventListener("click", function (e) { var r = track.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * dur); });
    track.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") seek(audio.currentTime + 5); else if (e.key === "ArrowLeft") seek(audio.currentTime - 5); });
  }
  words.forEach(function (w) { w.el.addEventListener("click", function () { if (ready) seek(w.s); }); });
  // Reading mode: scenes show in full once they come into view, and their graphics come in one by one
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var i = scenes.indexOf(e.target);
      if (!started) { e.target.classList.add("read"); readCues(i); }
      if (audio.paused || !started) setScene(i);
      if (started && audio.paused) readCues(i);
    });
  }, { threshold: 0.3 }) : null;
  scenes.forEach(function (s, i) { if (io) io.observe(s); else { s.classList.add("read", "act"); readCues(i); } });
  var cover = root.querySelector(".zs-cover");
  if (cover) cover.classList.add("read");

})();
