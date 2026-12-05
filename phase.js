// The full homepage is the live page. This sets the phase marker the stylesheet reads, and adds the button feel.
(function () {
  var root = document.documentElement;
  root.setAttribute("data-phase", "full");
  // Safety net: if the page script does not start the hero entrance, start it here.
  setTimeout(function () { root.classList.add("hero-go"); }, 14000);

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  ready(function () {
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var SEL = "a.btn, button.btn";
    var cur = null;
    function release(b) {
      if (!b) return;
      b.style.removeProperty("--tx"); b.style.removeProperty("--ty"); b.classList.remove("mag");
    }
    // Buttons lean towards the pointer and catch a soft shine
    if (fine && !calm) {
      document.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var b = e.target.closest ? e.target.closest(SEL) : null;
        if (b !== cur) { release(cur); cur = b; }
        if (!b || b.disabled) return;
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.setProperty("--tx", (dx * 12).toFixed(1) + "px");
        b.style.setProperty("--ty", (dy * 9).toFixed(1) + "px");
        b.style.setProperty("--gx", (((e.clientX - r.left) / r.width) * 100).toFixed(0) + "%");
        b.classList.add("mag");
      }, { passive: true });
      document.addEventListener("pointerleave", function () { release(cur); cur = null; }, true);
    }
    // A ripple from the point of touch on every press
    document.addEventListener("pointerdown", function (e) {
      var b = e.target.closest ? e.target.closest(SEL + ", .vid-play") : null;
      if (!b || b.disabled || calm) return;
      var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
      var d = document.createElement("span");
      d.className = "rip"; d.setAttribute("aria-hidden", "true");
      d.style.cssText = "width:" + s + "px;height:" + s + "px;left:" + (e.clientX - r.left - s / 2) + "px;top:" + (e.clientY - r.top - s / 2) + "px";
      b.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 750);
    }, { passive: true });
  });
})();

// Soft sound set, made in the browser. Off until the visitor touches the page, and the round button turns it on or off.
(function () {
  "use strict";
  var AC = null, on = true, last = 0;
  try { on = localStorage.getItem("zs") !== "0"; } catch (e) {}
  function ctx() {
    if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } }
    if (AC.state === "suspended") AC.resume();
    return AC;
  }
  function tone(f, t0, d, type, g, f2) {
    var o = AC.createOscillator(), v = AC.createGain(), t = AC.currentTime + t0;
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(t0, d, f1, f2, g) {
    var n = Math.max(1, Math.floor(AC.sampleRate * d)), b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0), i;
    for (i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = AC.createBufferSource(), fl = AC.createBiquadFilter(), v = AC.createGain(), t = AC.currentTime + t0;
    s.buffer = b; fl.type = "bandpass"; fl.Q.value = 1.1; fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + d);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(v); v.connect(AC.destination); s.start(t);
  }
  var S = {
    click: function () { tone(1250, 0, 0.06, "sine", 0.05, 800); },
    tick: function () { tone(2300, 0, 0.025, "triangle", 0.02); },
    send: function () { noise(0, 0.2, 500, 2600, 0.05); tone(540, 0, 0.16, "sine", 0.045, 900); },
    recv: function () { tone(988, 0, 0.32, "sine", 0.06); tone(1319, 0.1, 0.5, "sine", 0.05); },
    flip: function () { noise(0, 0.14, 3200, 1100, 0.05); },
    shutter: function () { noise(0, 0.035, 3400, 2600, 0.1); noise(0.07, 0.05, 2400, 1800, 0.08); },
    beat: function () { tone(660, 0, 0.22, "sine", 0.03, 880); }
  };
  window.ZS = {
    play: function (n) {
      if (!on || !AC || AC.state !== "running" || !S[n]) return;
      var now = performance.now(); if (n === "click" && now - last < 60) return; last = now;
      try { S[n](); } catch (e) {}
    },
    set: function (v) { on = !!v; try { localStorage.setItem("zs", on ? "1" : "0"); } catch (e) {} }
  };
  ["pointerdown", "keydown", "touchend"].forEach(function (ev) { window.addEventListener(ev, function () { ctx(); }, { passive: true }); });
  document.addEventListener("visibilitychange", function () { if (AC) { if (document.hidden) AC.suspend(); else AC.resume(); } });
  document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest ? e.target.closest(".btn, .vid-play, .lx-pick, [data-share], button[type=submit], .pc") : null;
    if (!t || t.disabled) return;
    ctx(); window.ZS.play(t.classList.contains("pc") ? "flip" : "click");
  }, true);
  function mk() {
    var b = document.createElement("button"); b.type = "button"; b.className = "zs-btn";
    b.setAttribute("aria-label", "Sound"); b.setAttribute("aria-pressed", on ? "true" : "false");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z" fill="currentColor" stroke="none"/><path class="zs-w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="zs-x" d="M16 9l5 6M21 9l-5 6"/></svg>';
    b.addEventListener("click", function () {
      var v = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", v ? "true" : "false");
      window.ZS.set(v); ctx(); if (v) window.ZS.play("recv");
    });
    document.body.appendChild(b);
  }
  if (document.body) mk(); else document.addEventListener("DOMContentLoaded", mk);
})();
