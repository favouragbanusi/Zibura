// Gift card page and balance page. The cart lives in app.js.
(function () {
  var CUR = {
    CAD: { min: 1, max: 1000, q: [25, 50, 100, 250] }, USD: { min: 1, max: 700, q: [25, 50, 100, 250] }, GBP: { min: 1, max: 550, q: [25, 50, 100, 250] }, EUR: { min: 1, max: 650, q: [25, 50, 100, 250] },
    AUD: { min: 1, max: 1000, q: [25, 50, 100, 250] }, AED: { min: 5, max: 2500, q: [100, 200, 400, 1000] }, ZAR: { min: 15, max: 11500, q: [500, 1000, 2000, 5000] }, NGN: { min: 1000, max: 950000, q: [25000, 50000, 100000, 250000] }
  };
  var CART_KEY = "zibura_cart", CUR_KEY = "zibura_currency";
  function $(s, r) { return (r || document).querySelector(s); }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function fmt(n) { return Number(n).toLocaleString("en-CA"); }

  function product() {
    var root = $("[data-gx-product]");
    if (!root) return;
    var cur = load(CUR_KEY, null);
    if (!CUR[cur]) cur = "CAD";
    var amount = 100, forSelf = false;
    var sel = $("#gx-cur"), quick = $("#gx-quick"), inp = $("#gx-amt"), hint = $("#gx-hint"), card = $(".gx-card[data-gx-live] .amt");
    Object.keys(CUR).forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o); });
    sel.value = cur;
    function paint() {
      var r = CUR[cur];
      $("#gx-range").textContent = cur + " " + fmt(r.min) + " to " + fmt(r.max);
      quick.innerHTML = "";
      r.q.forEach(function (v) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = fmt(v); b.setAttribute("aria-pressed", String(v === amount));
        b.onclick = function () { amount = v; inp.value = ""; setHint("", false); paint(); };
        quick.appendChild(b);
      });
      if (card) card.innerHTML = "<small>" + cur + "</small>" + fmt(amount);
      $("#gx-add").textContent = "Add to cart, " + cur + " " + fmt(amount);
    }
    function setHint(t, err) { hint.textContent = t || "Whole amounts only."; hint.classList.toggle("err", !!err); }
    sel.onchange = function () { cur = sel.value; amount = CUR[cur].q[2]; inp.value = ""; setHint("", false); save(CUR_KEY, cur); paint(); };
    inp.oninput = function () {
      var v = parseInt(inp.value.replace(/[^0-9]/g, ""), 10), r = CUR[cur];
      inp.value = isNaN(v) ? "" : fmt(v);
      if (isNaN(v)) { setHint("", false); return; }
      if (v < r.min || v > r.max) { setHint("Pick an amount from " + cur + " " + fmt(r.min) + " to " + fmt(r.max) + ".", true); return; }
      setHint("", false); amount = v; paint();
    };
    var who = $("#gx-who");
    [].forEach.call(who.querySelectorAll("button"), function (b) {
      b.onclick = function () {
        [].forEach.call(who.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        forSelf = b.getAttribute("data-w") === "me";
        $("#gx-them").hidden = forSelf; $("#gx-me").hidden = !forSelf;
        $("#gx-tag").hidden = forSelf || !$("#gx-note").value;
        $("#gx-under").textContent = forSelf ? "It lands in your inbox a few minutes after you pay." : "It lands in their inbox a few minutes after you pay.";
      };
    });
    var note = $("#gx-note");
    note.oninput = function () { $("#gx-count").textContent = note.value.length + " / 300"; $("#gx-tagtext").textContent = note.value; $("#gx-tag").hidden = !note.value; };
    $("#gx-add").onclick = function () {
      var r = CUR[cur], msg = $("#gx-msg");
      msg.textContent = "";
      if (!(amount >= r.min && amount <= r.max)) { setHint("Pick an amount from " + cur + " " + fmt(r.min) + " to " + fmt(r.max) + ".", true); return; }
      var line = { slug: "gift-card", cur: cur, amount: amount, forSelf: forSelf, qty: 1, toName: "", toEmail: "", fromName: "", note: "" };
      if (!forSelf) {
        line.toName = $("#gx-rn").value.trim(); line.toEmail = $("#gx-re").value.trim(); line.fromName = $("#gx-from").value.trim(); line.note = note.value.trim();
        if (!line.toName) { msg.textContent = "Add the name of the person getting the gift card."; $("#gx-rn").focus(); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(line.toEmail)) { msg.textContent = "Check the email address for the gift card."; $("#gx-re").focus(); return; }
        if (!line.fromName) { msg.textContent = "Add your name so they know who it's from."; $("#gx-from").focus(); return; }
      }
      var cart = load(CART_KEY, []);
      if (cart.filter(function (l) { return l.slug === "gift-card"; }).length >= 5) { msg.textContent = "You can buy up to 5 gift cards in one order."; return; }
      cart.push(line); save(CART_KEY, cart); save(CUR_KEY, cur);
      window.location = "/cart/";
    };
    paint();
  }

  function balance() {
    var form = $("[data-gx-balance]");
    if (!form) return;
    var inp = $("#gx-code"), res = $("#gx-res"), btn = $("#gx-check");
    function show(cls, big, small) { res.hidden = false; res.className = "res" + (cls ? " " + cls : ""); res.innerHTML = ""; var b = document.createElement("b"); b.textContent = big; res.appendChild(b); if (small) { var s = document.createElement("span"); s.textContent = small; res.appendChild(s); } }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var code = inp.value.trim();
      if (!code) return;
      btn.disabled = true;
      fetch("/api/giftcard/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: code }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (x) {
          btn.disabled = false;
          if (!x.ok) { show("err", x.d.error || "We couldn't check that code. Try again."); return; }
          var d = x.d, amt = (d.balance / 100).toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          var when = d.lastUsed ? new Date(d.lastUsed).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" }) : "";
          show("", d.balance > 0 ? d.currency + " " + amt + " left to spend." : "Nothing left on this card.", "Card ending " + d.last4 + (when ? ". Last used " + when + "." : "."));
        })
        .catch(function () { btn.disabled = false; show("err", "Something went wrong on our side. Try again in a moment."); });
    });
  }
  function shop() {
    var els = document.querySelectorAll("[data-gx-range]");
    if (!els.length) return;
    var cur = load(CUR_KEY, null); if (!CUR[cur]) cur = "CAD";
    var r = CUR[cur];
    [].forEach.call(els, function (e) { e.textContent = cur + " " + fmt(r.min) + " to " + fmt(r.max); });
  }
  function init() { product(); balance(); shop(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
