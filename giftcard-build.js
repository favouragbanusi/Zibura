// Gift card pages: the gift card page, the balance page, the two item shop page and the line on The Link page.
// Everything here is built only while the gift card is on sale (see GIFT_SALE in build.js).
const fs = require("fs");
const { card } = require("./giftcard-card.js");

const RANGE = "CAD 1 to 1,000";
const spark = (style) => `<svg class="spark" style="${style}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0Z"/></svg>`;

// The line under the buy button on The Link page.
exports.giftLine = function ({ T }) {
  return `<a class="gx-giftline gx" href="/product/gift-card/"><span class="gx-mini">${card({ cls: "mini" })}</span><span>${T("gift.line", "Buying for someone?")} <u>${T("gift.line-link", "Send a gift card.")}</u></span></a>`;
};

exports.install = function ({ T, TR, esc, write, layout, find, photo, crumbs, BUILD_V, launch, dist }) {
  for (const f of ["giftcard.css", "giftcard.js", "giftcard-card.js"]) write("assets/" + f, fs.readFileSync(find(f)));
  const css = `<link rel="stylesheet" href="/assets/giftcard.css?v=${BUILD_V}">`;
  const js = (f) => `<script src="/assets/${f}?v=${BUILD_V}" defer></script>`;
  const page = (rel, args, scripts) => write(rel, layout(args).replace("</head>", css + "\n</head>").replace("</body>", scripts.map(js).join("\n") + "\n</body>"));

  // Gift card page
  page("product/gift-card/index.html", {
    title: TR("gift.meta-title", "Zibura Gift Card | Zibura"),
    description: TR("gift.meta-desc", "Send a Zibura Gift Card by email. Pick any amount, add a note, and they choose what to spend it on."),
    page: "giftcard",
    body: `<main class="gx gx-pp" data-gx-product>
<div class="gx-wrap">
${crumbs([[T("site.shop", "Shop"), launch ? "/shop/" : "/"], [T("gift.name", "Zibura Gift Card")]])}
<div class="gx-pp-grid">
  <div class="gx-stage">
    ${spark("left:9%;top:10%")}${spark("right:12%;top:16%;width:14px;height:14px")}
    ${card({ amount: "100", cur: "CAD", live: true })}
    <div class="note-tag" id="gx-tag" hidden><b>${T("gift.note-tag", "YOUR NOTE")}</b><span id="gx-tagtext"></span></div>
  </div>
  <div>
    <p class="gx-kick">${T("gift.kick", "Gift card")}</p>
    <h1>${T("gift.h", "Let them choose.")}</h1>
    <p class="gx-body">${T("gift.body", "You pick the amount. They pick what to spend it on. We email it with your note, and they can spend it all at once or a bit at a time.")}</p>
    <div class="gx-fld">
      <div class="lbl">${T("gift.amount", "Amount")} <span id="gx-range">${RANGE}</span></div>
      <div class="gx-amts" id="gx-quick"></div>
      <div class="gx-own"><select id="gx-cur" aria-label="Currency"></select><input id="gx-amt" inputmode="numeric" placeholder="${T("gift.own", "Or type any amount")}" aria-label="Amount"></div>
      <div class="gx-hint" id="gx-hint">${T("gift.whole", "Whole amounts only.")}</div>
    </div>
    <div class="gx-fld">
      <div class="lbl">${T("gift.who", "Who's it for?")}</div>
      <div class="gx-seg" id="gx-who"><button type="button" aria-pressed="false" data-w="them">${T("gift.them", "Send it to them")}</button><button type="button" aria-pressed="false" data-w="me">${T("gift.me", "Send it to me")}</button></div>
    </div>
    <div id="gx-them">
      <div class="gx-fld gx-two">
        <div><label for="gx-rn">${T("gift.rname", "Their name")}</label><input class="gx-in" id="gx-rn" maxlength="60" autocomplete="off"></div>
        <div><label for="gx-re">${T("gift.remail", "Their email")}</label><input class="gx-in" id="gx-re" type="email" maxlength="120" autocomplete="off"></div>
      </div>
      <div class="gx-fld"><label for="gx-from">${T("gift.from", "Your name")}</label><input class="gx-in" id="gx-from" maxlength="60" autocomplete="name"></div>
      <div class="gx-fld"><label for="gx-note">${T("gift.note", "Add a note")} <span>(${T("gift.optional", "optional")})</span></label><textarea class="gx-in" id="gx-note" maxlength="300"></textarea><div class="gx-hint gx-right" id="gx-count">0 / 300</div></div>
    </div>
    <div id="gx-me" hidden><p class="gx-hint gx-pad">${T("gift.me-text", "We'll email the code to the address you use at checkout. Print it, forward it or keep it.")}</p></div>
    <button class="gx-btn full" id="gx-add" type="button">${T("gift.add", "Add to cart")}</button>
    <p class="gx-hint err gx-msg" id="gx-msg" role="status"></p>
    <p class="gx-small" id="gx-under">${T("gift.under-them", "It lands in their inbox a few minutes after you pay.")}</p>
    <div class="gx-facts">
      <details><summary>${T("gift.f1", "Spending it")}</summary><p>${T("gift.f1-t", "Type the code in the cart. Whatever isn't spent stays on the code for next time. Check what's left any time at")} <a href="/gift-card/balance/">zibura.com/gift-card/balance</a>.</p></details>
      <details><summary>${T("gift.f2", "Currency")}</summary><p>${T("gift.f2-t", "The card keeps the currency it was bought in. When it's applied, the cart switches to that currency, so it's always spent at full value.")}</p></details>
      <details><summary>${T("gift.f3", "Final sale")}</summary><p>${T("gift.f3-t", "Gift cards are final sale. Once a gift card is bought, it can't be refunded.")}</p></details>
    </div>
  </div>
</div>
</div>
</main>`
  }, ["giftcard-card.js", "giftcard.js"]);

  // Balance page
  page("gift-card/balance/index.html", {
    title: TR("giftbal.meta-title", "Check your gift card balance | Zibura"),
    description: TR("giftbal.meta-desc", "Type your Zibura gift card code to see what is left to spend."),
    page: "giftbalance",
    body: `<main class="gx gx-bal"><div class="gx-wrap">
  <div>
    <p class="gx-kick">${T("gift.kick", "Gift card")}</p>
    <h1>${T("giftbal.h", "Check your gift card balance")}</h1>
    <form data-gx-balance novalidate><div class="inrow"><input class="gx-in" id="gx-code" placeholder="ZIB-XXXX-XXXX-XXXX" autocomplete="off" aria-label="Gift card code"><button class="gx-btn gold" id="gx-check" type="submit">${T("giftbal.check", "Check")}</button></div></form>
    <div class="res" id="gx-res" role="status" hidden></div>
  </div>
  <div class="gx-panel">${card({ amount: "40", cur: "CAD" })}</div>
</div></main>`
  }, ["giftcard-card.js", "giftcard.js"]);

  // Shop page with The Link and the gift card, used while the site is in launch mode.
  if (launch) {
    const img = photo("the-link-1", "The Link") || photo("link-01", "The Link") || photo("lk-front", "The Link") || '<span class="gx-noimg"></span>';
    page("shop/index.html", {
      title: TR("giftshop.meta-title", "Shop | Zibura"),
      description: TR("giftshop.meta-desc", "Shop The Link and the Zibura Gift Card."),
      page: "giftshop",
      body: `<main class="gx gx-shop"><div class="gx-wrap">
  <h1>${T("giftshop.h", "Shop")}</h1>
  <p class="gx-lead">${T("giftshop.lead", "The Link and the Zibura Gift Card. More on the way.")}</p>
  <div class="gx-grid2">
    <a class="gx-pc" href="/product/the-link/"><div class="gx-ph">${img}</div><div class="gx-meta"><b>${T("bag4.h", "The Link")}</b><span data-price-for="the-link"></span></div></a>
    <a class="gx-pc" href="/product/gift-card/"><div class="gx-ph gcbg">${card({ amount: "100", cur: "CAD" })}</div><div class="gx-meta"><b>${T("gift.name", "Zibura Gift Card")}</b><span data-gx-range>${RANGE}</span></div></a>
  </div>
</div></main>`
    }, ["giftcard-card.js", "giftcard.js"]);
  }

  // Pages built elsewhere that need the card styles and the card picture.
  for (const rel of ["product/the-link/index.html", "cart/index.html"]) {
    const f = require("path").join(dist, rel);
    if (!fs.existsSync(f)) continue;
    let h = fs.readFileSync(f, "utf8");
    if (!h.includes("giftcard.css")) h = h.replace("</head>", css + "\n</head>");
    if (rel.startsWith("cart/") && !h.includes("giftcard-card.js")) h = h.replace(/(<script src="\/assets\/app\.js)/, js("giftcard-card.js") + "\n$1");
    fs.writeFileSync(f, h);
  }
};
