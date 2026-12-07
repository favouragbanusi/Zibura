// The gift card picture. One source for the build (Node) and the browser (window.ZiGiftCard).
(function (root) {
  function guilloche() {
    var paths = "";
    for (var i = 0; i < 26; i++) {
      var pts = [];
      for (var k = 0; k <= 360; k += 6) {
        var t = k * Math.PI / 180;
        var x = 50 + (30 + i * 0.9) * Math.cos(t) * (1 + 0.18 * Math.sin(5 * t + i * 0.25));
        var y = 50 + (26 + i * 0.8) * Math.sin(t) * (1 + 0.18 * Math.sin(5 * t + i * 0.25));
        pts.push((x * 2).toFixed(1) + "," + (y * 1.26).toFixed(1));
      }
      paths += '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#D2EAFF" stroke-opacity="' + (0.10 + 0.012 * i).toFixed(2) + '" stroke-width=".35"/>';
    }
    return '<svg class="guil" viewBox="0 0 200 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + paths + "</svg>";
  }
  var GUIL = guilloche();
  var CHIP = '<span class="gx-chip"><svg viewBox="0 0 60 46" aria-hidden="true"><defs><linearGradient id="gxcg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe6ad"/><stop offset=".35" stop-color="#d9a940"/><stop offset=".6" stop-color="#f5d98e"/><stop offset="1" stop-color="#b9862c"/></linearGradient><linearGradient id="gxcs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x=".5" y=".5" width="59" height="45" rx="7" fill="url(#gxcg)" stroke="#8a6420" stroke-width=".8"/><g fill="none" stroke="#7a561a" stroke-width=".9" stroke-linecap="round"><rect x="19" y="9" width="22" height="28" rx="5"/><path d="M.5 16H19M.5 30H19M41 16H59.5M41 30H59.5M19 23H41M30 9V37"/></g><rect x="3" y="3" width="54" height="40" rx="5" fill="url(#gxcs)" opacity=".5"/></svg></span>';
  var NFC = '<svg class="nfc" viewBox="0 0 24 24" fill="none" stroke="#D2EAFF" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M7 5c3 4 3 10 0 14M11.5 3.5c4 5 4 12 0 17M16 2c5 6 5 14 0 20"/></svg>';
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  // o.amount: text such as "100" (empty hides the amount), o.cur: "CAD", o.cls: "mini" or "thumb", o.tail: last four of the code, o.live: lets a page change the amount.
  function card(o) {
    o = o || {};
    var amt = o.amount ? '<div class="amt"><small>' + esc(o.cur || "CAD") + "</small>" + esc(o.amount) + "</div>" : '<div class="amt"></div>';
    var no = '<span class="no">ZIB &bull; &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; ' + esc(o.tail || "9HRT") + "</span>";
    return '<div class="gx-card' + (o.cls ? " gx-" + o.cls : "") + '"' + (o.live ? " data-gx-live" : "") + ">" + GUIL + '<span class="tex"></span><img class="wm" src="/assets/logo-wordmark-sky.png" alt="Zibura" width="636" height="120"><span class="lab">GIFT CARD</span>' + CHIP + NFC + amt + no + '<span class="shine"></span><span class="edge"></span></div>';
  }
  var api = { card: card };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ZiGiftCard = api;
})(typeof window !== "undefined" ? window : this);
