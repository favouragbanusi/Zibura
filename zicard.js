/* Zi Card front. Draws the Navy Foil front on a canvas in the card's master space (1011 x 637).
   Fonts: Bricolage Grotesque, Public Sans and Caveat (the role line). Exposes window.ZiCardFront.draw(canvas, card, sample, images). */
(function () {
  var NAVY = "#111c44", SKY = "#d2eaff", WHITE = "#ffffff", HONEY = "#f0b04a";

  var DISP = '"Bricolage Grotesque", sans-serif';

  var SANS = '"Public Sans", sans-serif';

  var W = 1011, H = 637;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function cover(ctx, im, x, y, w, h) {
    var s = Math.max(w / im.width, h / im.height);
    ctx.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s);
  }

  function text(ctx, t, x, y, font, color, ls, align, alpha) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.letterSpacing = (ls || 0) + "px";
    ctx.textAlign = align || "left";
    // Letter spacing adds a trailing gap; take it back so centred and right aligned text sits true.
    var shift = align === "center" ? (ls || 0) / 2 : align === "right" ? (ls || 0) : 0;
    ctx.fillText(t, x + shift, y);
    ctx.restore();
  }

  // Shrinks text until it fits a width.
  function fit(ctx, t, x, y, weight, family, size, min, maxW, color, ls, align) {
    for (;;) {
      ctx.font = weight + " " + size + "px " + family;
      ctx.letterSpacing = (ls || 0) + "px";
      if (ctx.measureText(t).width <= maxW || size <= min) break;
      size -= 0.5;
    }
    text(ctx, t, x, y, weight + " " + size + "px " + family, color, ls, align);
    ctx.letterSpacing = "0px";
  }

  function label(ctx, t, x, y, color, alpha, align) {
    text(ctx, t, x, y, "600 9.5px " + SANS, color, 1.9, align, alpha);
  }

  function hair(ctx, x1, y1, x2, y2, color, alpha) {
    ctx.save();
    ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }

  var EYE_P = null;

  var EYEL = ["#4f7fcf", "#a77ccb", "#4fb0b0", "#c9a94c", "#6a7ad6", "#4f7fcf"];

  var EYEF = ["#b4d6ff", "#e2c4f0", "#b9f0dc", "#f2e4b4", "#c6c0ff", "#b4d6ff"];

  // The iris, slightly looser than the home page: three woven rings with fewer windings.
  function irisPaths() {
    function curve(R, r, dd, maxR) {
      var p = new Path2D(), n = 2400, sc = maxR / ((R - r) + dd), turns = r / (function g(a, b) { return b ? g(b, a % b) : a; })(R, r);
      for (var i = 0; i <= n; i++) {
        var t = 2 * Math.PI * turns * i / n;
        var x = (R - r) * Math.cos(t) + dd * Math.cos((R - r) / r * t);
        var y = (R - r) * Math.sin(t) - dd * Math.sin((R - r) / r * t);
        if (i) p.lineTo(x * sc, y * sc); else p.moveTo(x * sc, y * sc);
      }
      p.closePath(); return p;
    }
    return [curve(47, 4, 7.6, 125), curve(37, 3, 5.4, 100), curve(29, 3, 4.2, 72), curve(19, 2, 2.8, 50)];
  }

  // Holographic rosette: only the circle from the home page eye, drawn in multicolour foil lines. d = diameter on the card.
  function eyeSeal(ctx, cx, cy, d, tone, opt) {
    opt = opt || {};
    if (!EYE_P) EYE_P = { almonds: [], rose: irisPaths() };
    var dark = tone !== "light";
    var sc = ctx.getTransform().a, size = d * 1.25;
    var layer = document.createElement("canvas");
    layer.width = Math.ceil(size * sc); layer.height = Math.ceil(size * sc);
    var lc = layer.getContext("2d");
    var k = d / 250 * sc;
    lc.translate(layer.width / 2, layer.height / 2); lc.scale(k, k);
    lc.lineJoin = "round"; lc.strokeStyle = "#000";
    EYE_P.rose.forEach(function (p, i) { lc.lineWidth = (opt.lw || 0.7) / (d / 250); lc.globalAlpha = 0.9; lc.stroke(p); });
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = "source-in";
    var g = lc.createConicGradient(0.6, layer.width * 0.5, layer.height * 0.5);
    var PAL = dark ? EYEF : EYEL;
    PAL.forEach(function (c, i) { g.addColorStop(i / (PAL.length - 1), c); });
    lc.fillStyle = g; lc.fillRect(0, 0, layer.width, layer.height);
    lc.globalCompositeOperation = "source-atop";
    var sw = lc.createLinearGradient(0, 0, layer.width, layer.height);
    sw.addColorStop(0.35, "rgba(255,255,255,0)"); sw.addColorStop(0.5, "rgba(255,255,255,0.45)"); sw.addColorStop(0.65, "rgba(255,255,255,0)");
    lc.fillStyle = sw; lc.fillRect(0, 0, layer.width, layer.height);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = dark ? 0.3 : 0.14; ctx.filter = "blur(" + (Math.max(2, d / 30) * sc) + "px)";
    ctx.drawImage(layer, cx * sc - layer.width / 2, cy * sc - layer.height / 2);
    ctx.filter = "none"; ctx.globalAlpha = dark ? 1 : 0.85;
    ctx.drawImage(layer, cx * sc - layer.width / 2, cy * sc - layer.height / 2);
    ctx.restore();
  }

  // Security print: two sets of fine interlaced waves, like the background of a banknote.
  function guilloche(ctx, x, y, w, h, color, alpha, lines, amp) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = 0.6;
    for (var set = 0; set < 2; set++) {
      ctx.globalAlpha = alpha * (set ? 0.8 : 1);
      for (var i = -4; i < lines + 4; i++) {
        var oy = y + i * h / lines;
        ctx.beginPath();
        for (var px = x; px <= x + w; px += 3) {
          var py = oy + amp * Math.sin(px * 0.011 + i * 0.32 + set * 1.9) + amp * 0.45 * Math.sin(px * 0.027 + i * 0.21 + set * 0.7);
          if (px === x) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Holographic foil: soft pastel bands that shift across the surface.
  var HOLO = ["#dbeeff", "#ffd9ee", "#d6fff0", "#fff1c8", "#e4dcff", "#cfe8ff", "#ffe0f0", "#d8fff2", "#dbeeff"];

  var FOIL = ["#c4e2ff", "#ffcde8", "#c6f7e6", "#ffeab8", "#d9ceff", "#bcdcff", "#ffd3ea", "#c9f6e8", "#c4e2ff"];

  function holoFill(ctx, x, y, w, h, alpha, cx, cy, angle, stops) {
    ctx.save();
    ctx.globalAlpha = alpha;
    var g = ctx.createConicGradient(angle || 0, cx, cy);
    var S = stops || HOLO;
    S.forEach(function (c, i) { g.addColorStop(i / (S.length - 1), c); });
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function sheen(ctx, x1, y1, x2, y2, alpha) {
    ctx.save();
    var g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.45, "rgba(255,255,255," + alpha + ")");
    g.addColorStop(0.55, "rgba(255,255,255," + alpha + ")");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Fine grain so the surface reads as printed card stock.
  function grain(ctx, amount) {
    var c = ctx.canvas, id = ctx.getImageData(0, 0, c.width, c.height), d = id.data;
    var seed = 7;
    for (var i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      seed = (seed * 16807) % 2147483647;
      var n = ((seed / 2147483647) - 0.5) * amount;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    ctx.putImageData(id, 0, 0);
  }

  // Microtext: tiny repeated words along a line, readable only up close.
  function micro(ctx, x, y, w, color, alpha) {
    var s = "ZI REPUBLIC  YOUR EXPRESSION, YOUR WORLD  ";
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y - 6, w, 8); ctx.clip();
    text(ctx, s + s + s + s + s + s, x, y, "500 4.8px " + SANS, color, 0.7, "left", alpha);
    ctx.restore();
  }

  // Portrait, or a soft head and shoulders outline on the sample card.
  function portrait(ctx, path, x, y, w, h, photo, bg, fg) {
    ctx.save();
    path(); ctx.clip();
    ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
    if (photo) cover(ctx, photo, x, y, w, h);
    else {
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.4, w * 0.19, w * 0.23, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 1.02, w * 0.45, h * 0.33, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function begin(canvas) {
    var ctx = canvas.getContext("2d");
    var k = canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    return ctx;
  }

  function clipCard(ctx) { ctx.save(); rr(ctx, 0, 0, W, H, 44); ctx.clip(); }

  // ---------- B. Navy foil (final): navy card, foil panel for the portrait, field boxes for the details ----------
  function fieldBox(ctx, x, y, w, h) {
    ctx.save();
    rr(ctx, x, y, w, h, 12);
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(210,234,255,0.14)"); g.addColorStop(1, "rgba(210,234,255,0.07)");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = SKY; ctx.globalAlpha = 0.2; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }

  function foil(canvas, card, sample, im) {
    var ctx = begin(canvas);
    clipCard(ctx);
    navyBase(ctx, canvas);
    guilloche(ctx, 360, 0, W - 360, H, SKY, 0.06, 58, 7);

    // Foil panel
    var fw = 362;
    foilPanel(ctx, 0, 0, fw, H, -260, 760);
    regrain(ctx, canvas, 6);
    hair(ctx, fw + 0.5, 0, fw + 0.5, H, WHITE, 0.55);

    // Portrait window: same proportions as the site's crop frame (281 x 362)
    var px = 40, py = 48, pw = 281, ph = 362;
    ctx.save(); ctx.shadowColor = "rgba(17,28,68,0.28)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
    rr(ctx, px, py, pw, ph, 28); ctx.fillStyle = SKY; ctx.fill(); ctx.restore();
    portrait(ctx, function () { rr(ctx, px, py, pw, ph, 28); }, px, py, pw, ph, im.photo, SKY, "rgba(17,28,68,0.10)");
    ctx.save(); rr(ctx, px + 1, py + 1, pw - 2, ph - 2, 27); ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    if (sample && !im.photo) text(ctx, "YOUR PORTRAIT", px + pw / 2, py + ph - 22, "600 10px " + SANS, NAVY, 2.4, "center", 0.45);

    // Role: handwritten on a line, like an office signed in
    if (card.title) {
      var lx1 = px + 14, lx2 = px + pw - 14;
      fit(ctx, card.title, px + pw / 2, 486, "600", '"Caveat", "Bricolage Grotesque", cursive', 40, 20, lx2 - lx1, NAVY, 0, "center");
      hair(ctx, lx1, 500.5, lx2, 500.5, NAVY, 0.55);
      label(ctx, "ROLE", px + pw / 2, 521, NAVY, 0.6, "center");
    }
    micro(ctx, 40, 584, fw - 80, NAVY, 0.45);

    // Header
    var x = 410, rx = 955;
    text(ctx, "ZI CARD", x - 2, 118, "800 58px " + DISP, WHITE, -0.5);
    text(ctx, "YOUR EXPRESSION, YOUR WORLD.", x, 143, "600 10px " + SANS, SKY, 2.4, "left", 0.85);
    if (im.iconSky) ctx.drawImage(im.iconSky, 913, 64, 42, 42 * im.iconSky.height / im.iconSky.width);
    hair(ctx, x, 168, rx, 168, SKY, 0.22);
    label(ctx, "ISSUED BY ZI REPUBLIC", x, 190, SKY, 0.95);
    label(ctx, "MINISTRY OF REPUBLIC ADMINISTRATION", rx, 190, SKY, 0.6, "right");

    // Details in field boxes
    var c2 = 700, bw1 = 270, bh = 52;
    label(ctx, "NAME", x, 224, SKY, 0.75);
    fieldBox(ctx, x, 232, rx - x, bh);
    fit(ctx, String(card.name), x + 16, 232 + 35, "700", DISP, 28, 15, rx - x - 32, WHITE, -0.2);
    label(ctx, "ID NUMBER", x, 306, SKY, 0.75);
    fieldBox(ctx, x, 314, bw1, bh);
    fit(ctx, card.id, x + 16, 314 + 34, "600", SANS, 20, 12, bw1 - 28, WHITE, 2);
    label(ctx, "STATUS", c2, 306, SKY, 0.75);
    fieldBox(ctx, c2, 314, rx - c2, bh);
    fit(ctx, card.status, c2 + 16, 314 + 34, "500", SANS, 20, 12, rx - c2 - 28, WHITE, 0.6);
    label(ctx, "ISSUED", x, 388, SKY, 0.75);
    fieldBox(ctx, x, 396, bw1, bh);
    fit(ctx, card.issued, x + 16, 396 + 34, "500", SANS, 20, 12, bw1 - 28, WHITE, 0.6);
    label(ctx, "VALIDITY", c2, 388, SKY, 0.75);
    fieldBox(ctx, c2, 396, rx - c2, bh);
    fit(ctx, card.validity, c2 + 16, 396 + 34, "500", SANS, 20, 12, rx - c2 - 28, WHITE, 0.6);

    // Footer: the republic, and the iris
    hair(ctx, x, 484.5, rx, 484.5, SKY, 0.18);
    star(ctx, x + 6, 530, 6, HONEY);
    text(ctx, "ZI REPUBLIC", x + 22, 534, "600 10.5px " + SANS, SKY, 3.2, "left", 0.9);
    micro(ctx, x, 566, 380, SKY, 0.35);
    eyeSeal(ctx, 912, 538, 84, "dark");
    ctx.restore();
  }

  function star(ctx, x, y, s, color) {
    ctx.save(); ctx.fillStyle = color; ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s); ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s); ctx.fill();
    ctx.restore();
  }

  function navyBase(ctx, canvas) {
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(240, 90, 20, 240, 90, 820);
    glow.addColorStop(0, "#22336f"); glow.addColorStop(1, "rgba(17,28,68,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }

  function foilPanel(ctx, x, y, w, h, cx, cy) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = "#e4f1ff"; ctx.fillRect(x, y, w, h);
    holoFill(ctx, x, y, w, h, 0.9, cx, cy, 0.2, FOIL);
    holoFill(ctx, x, y, w, h, 0.35, cx + 900, cy - 900, 2.4);
    sheen(ctx, x, y + h * 0.1, x + w, y + h * 0.6, 0.55);
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 0.7;
    for (var i = x - h; i < x + w + h; i += 5) { ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i + h * 0.6, y + h); ctx.stroke(); }
    guilloche(ctx, x, y, w, h, NAVY, 0.06, Math.round(h / 10), 6);
    ctx.restore();
  }

  function regrain(ctx, canvas, a) { ctx.setTransform(1, 0, 0, 1, 0, 0); grain(ctx, a); ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); }

  window.ZiCardFront = { draw: foil };
})();
