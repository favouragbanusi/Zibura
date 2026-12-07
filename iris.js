// The ZIris (said "Z iris"; "the ZIris seal" in official use): the one master drawing of the Zibura spiral eye emblem.
// Every place that draws the emblem in code reads its rings from here, so the lines and the spiral stay identical
// on the Zi Card, the home page, Zi Republic and anything new. Only the finish changes (colour, foil, glow, motion).
// Four woven rings, outer to inner. Each ring is a hypotrochoid: R = fixed circle, r = rolling circle, d = pen offset,
// size = outer radius of that ring on a 250 x 250 canvas (the emblem is 250 wide).
// Works in Node (build) and in the browser (window.ZiIris).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ZiIris = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var RINGS = [
    { R: 47, r: 4, d: 7.6, size: 125 },
    { R: 37, r: 3, d: 5.4, size: 100 },
    { R: 29, r: 3, d: 4.2, size: 72 },
    { R: 19, r: 2, d: 2.8, size: 50 }
  ];
  var STEPS = 2400;
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  // Points of one ring, scaled so the whole emblem has radius 125 * k.
  function points(ring, k) {
    var R = ring.R, r = ring.r, dd = ring.d, sc = ring.size / ((R - r) + dd) * (k || 1), turns = r / gcd(R, r), out = [];
    for (var i = 0; i <= STEPS; i++) {
      var t = 2 * Math.PI * turns * i / STEPS;
      out.push([((R - r) * Math.cos(t) + dd * Math.cos((R - r) / r * t)) * sc, ((R - r) * Math.sin(t) - dd * Math.sin((R - r) / r * t)) * sc]);
    }
    return out;
  }
  // SVG path data for each ring, centred on 0 0. radius = outer radius you want (default 125).
  function paths(radius) {
    var k = (radius || 125) / 125;
    return RINGS.map(function (ring) {
      return points(ring, k).map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ") + "Z";
    });
  }
  // Canvas Path2D for each ring at radius 125 (browser only).
  function path2d() {
    return RINGS.map(function (ring) {
      var p = new Path2D();
      points(ring, 1).forEach(function (q, i) { if (i) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); });
      p.closePath();
      return p;
    });
  }
  // A whole standalone SVG. opts: radius, stroke (colour or "holo-light"/"holo-navy"), width.
  function svg(opts) {
    opts = opts || {};
    var rad = opts.radius || 125, pad = Math.round(rad * 0.12), v = rad + pad, w = opts.width || 0.9 * rad / 125;
    var holo = { "holo-light": ["#4f7fcf", "#a77ccb", "#4fb0b0", "#c9a94c", "#6a7ad6", "#4f7fcf"], "holo-navy": ["#b4d6ff", "#e2c4f0", "#b9f0dc", "#f2e4b4", "#c6c0ff", "#b4d6ff"] }[opts.stroke];
    var defs = "", stroke = opts.stroke || "currentColor";
    if (holo) {
      defs = '<defs><linearGradient id="zi-iris-f" gradientUnits="userSpaceOnUse" x1="' + -rad + '" y1="' + -rad + '" x2="' + rad + '" y2="' + rad + '">' +
        holo.map(function (c, i) { return '<stop offset="' + (i * 20) + '%" stop-color="' + c + '"/>'; }).join("") + "</linearGradient></defs>";
      stroke = "url(#zi-iris-f)";
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + -v + " " + -v + " " + 2 * v + " " + 2 * v + '">' + defs +
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + w.toFixed(2) + '" stroke-linejoin="round">' +
      paths(rad).map(function (d) { return '<path d="' + d + '"/>'; }).join("") + "</g></svg>";
  }
  return { RINGS: RINGS, STEPS: STEPS, points: points, paths: paths, path2d: path2d, svg: svg };
});
