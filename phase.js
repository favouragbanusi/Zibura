// Picks the home page phase from the visitor's date. Add ?phase=teaser, ?phase=love or ?phase=full to preview one.
(function () {
  var d = document.documentElement, p = "full";
  try {
    var q = /[?&]phase=(teaser|love|full)/.exec(location.search);
    if (q) { p = q[1]; }
    else {
      var n = new Date();
      p = n < new Date(2027, 2, 8) ? "teaser" : n < new Date(2027, 2, 15) ? "love" : "full";
    }
  } catch (e) {}
  d.setAttribute("data-phase", p);
  if (p === "teaser" && /^\/bag\/?$/.test(location.pathname)) location.replace("/");
})();
