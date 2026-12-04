// Launch mode: the one product Zibura site.
// Switch it on with a Visibility row: site.launch-mode = yes. Remove the row (or set it to no) and the full site comes back.
// Sale phase: add the row site.launch-sale = yes when the bag is on sale. Without it, the bag page collects waitlist sign ups.
// Nothing is deleted. The full site pages stay in build.js and return when launch mode is off.

const fs = require("fs");
const path = require("path");

// The pages that are hidden while launch mode is on, with the page each one sends visitors to.
// These are temporary (302) redirects, so search engines keep the original pages on record and the pages can return later.
const HIDDEN = [
  { vis: "page.explore", from: "/explore/", to: "/brand/" },
  { vis: "page.looks", from: "/looks/", to: "/bag/" },
  { vis: "page.style-compass", from: "/style-compass/", to: "/bag/" },
  { vis: "page.shop", from: "/shop/", to: "/bag/" }
];

// Wording that changes while one bag is the whole launch. Only the built in wording changes here. Wording typed into the Copy tab stays as typed.
const SWAPS = [
  ["Join the waitlist to hear when the capsule collection launches.", "Join the waitlist to shop The Link first."],
  ["Anyone may apply. Join the waitlist to hear when the capsule collection launches.", "Anyone may apply. Join the waitlist to shop The Link first."],
  ["Want first word on the capsule collection?", "Want first word on The Link?"],
  ["Text me the capsule collection announcements.", "Text me The Link announcements."],
  ["Be the first through the door when the capsule collection opens.", "Be first to grab your Link."],
  ["Join the Zibura waitlist for first word on the capsule collection.", "Join the Zibura waitlist for first word on The Link."]
];

// Photo slots. Save a photo in the repo with the slot name (for example link-01.jpg) and it replaces the placeholder on the next build.
const SHOTS = {
  "link-01": ["Portrait, 4:5", "A woman walking through the city with The Link on her shoulder. Golden hour, full length, deep navy and warm tones."],
  "link-02": ["Portrait, 4:5", "A man carrying The Link on his shoulder, relaxed stride, street or doorway, warm light."],
  "link-03": ["Landscape, 3:2", "Friends laughing around a dinner table. The Link sits on the table or a chair. Candlelight, warm tones."],
  "link-04": ["Portrait, 4:5", "Close up of hands putting phone, keys, gloss and an invite into The Link. Soft window light."],
  "link-05": ["Portrait, 4:5", "A wedding guest in celebration clothes with The Link, mid laugh or mid dance. Gold and navy in frame."],
  "link-06": ["Landscape, 3:2", "Two friends hugging at a reunion, The Link on one shoulder. Airport, station or front door."],
  "link-07": ["Square, 1:1", "Close up of The Link strap and gold rings against a shoulder and a jacket or dress. Skin, fabric and gold."],
  "bag-side": ["Product, square or 1199 x 1312", "The Link from the side at eye level on the same blush backdrop and light as the front view. Shows the depth and the curve of the body."],
  "bag-back": ["Product, same size as the front view", "The Link from the back, same backdrop and light. Shows the back panel and how the strap rings sit."],
  "bag-inside": ["Product, same size as the front view", "The Link open and shot from above, same backdrop. Shows the lining and the inside pocket."],
  "bag-strap": ["Product, same size as the front view", "The Link with the strap fully extended and hanging, same backdrop. Shows the full strap drop."],
  "link-08": ["Landscape, 16:9", "Four or five friends side by side, arms linked, styled in navy, gold and warm neutrals. The Link in the middle."]
};
function ph(id, alt) {
  const s = SHOTS[id] || ["", ""];
  return `<div class="lh-ph" role="img" aria-label="${alt.replace(/"/g, "&quot;")}"><i aria-hidden="true"></i><b>${id.startsWith("link-") ? "Photo " + id.slice(-2) : "Bag view: " + id.replace("bag-", "")}</b><span>${s[0]}</span><em>${s[1]}</em></div>`;
}

function install(ctx) {
  const { T, TR, esc, write, layout, photo, waitlistForm, subscribeForm, dist, find, BUILD_V, sale, bag } = ctx;

  write("assets/launch.css", fs.readFileSync(find("launch.css")));

  const slot = (id, alt) => photo(id, alt) || ph(id, alt);
  const img = (name, alt, eager) => {
    let h = photo(name, alt);
    if (eager) h = h.replace(' loading="lazy"', ' fetchpriority="high"');
    return h;
  };
  const NAME = TR("bag.name", bag.name);
  const joinBtn = (cls) => `<a class="btn${cls ? " " + cls : ""}" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a>`;

  // ---------- Launch home ----------
  const COUNT_DATE = TR("join.count-date", "2027-04-18");
  const count = (cls) => `<div class="${cls}" data-jn-count data-date="${COUNT_DATE}" role="timer" aria-label="${esc(TR("launch.count-label", "Countdown to the shop opening on April 18, 2027"))}">
      <div class="mu-count-row lx-count-row">
        <div><b data-u="d">00</b><span>${T("join.count-days", "Days")}</span></div>
        <div><b data-u="h">00</b><span>${T("join.count-hours", "Hours")}</span></div>
        <div><b data-u="m">00</b><span>${T("join.count-minutes", "Minutes")}</span></div>
        <div><b data-u="s">00</b><span>${T("join.count-seconds", "Seconds")}</span></div>
      </div>
      <p class="mu-count-done" hidden>${T("join.count-done", "The doors are open.")}</p>
    </div>`;
  const TYPES = [
    ["The Planner", "You have already picked the date.", "We're linking Saturday.", "Charger, reservation."],
    ["The Introducer", "You love saying, “You two should meet.”", "Let me link you.", "Cards, pen."],
    ["The Quiet One", "You remember the little things.", "Home safe? Stay linked.", "Birthday note, earphones."],
    ["The Host", "Everyone ends up at your place.", "Link at mine.", "Spare keys, hand cream."],
    ["The Hype", "You share your friend's work first.", "Go see this. Link in my bio.", "Flyers, gloss."],
    ["The Finder", "You always know a place.", "I'll send you the link.", "Receipts, shades."],
    ["The New Face", "You arrive curious and leave with friends.", "New city, new links.", "Camera, mints."]
  ];
  const typeTabs = TYPES.map((t, i) => `<button type="button" class="lx-tab${i ? "" : " on"}" role="tab" aria-selected="${i ? "false" : "true"}" aria-controls="lx-tp-${i}" id="lx-tb-${i}" data-type="${i}">${esc(T("launch.t" + (i + 1) + "-n", t[0]))}</button>`).join("");
  const typePanels = TYPES.map((t, i) => `<div class="lx-tpanel" role="tabpanel" id="lx-tp-${i}" aria-labelledby="lx-tb-${i}"${i ? " hidden" : ""}>
      <p class="lx-quote">“${esc(T("launch.t" + (i + 1) + "-b", t[2]))}”</p>
      <p class="lx-tdesc">${esc(T("launch.t" + (i + 1) + "-a", t[1]))}</p>
      <p class="lx-tpack"><span>${T("launch.in-link", "In your Link:")}</span> ${esc(T("launch.t" + (i + 1) + "-c", t[3]))}</p>
    </div>`).join("");
  const specs = `<dl class="lx-specs">
      <div><dt>${T("bag.dl-colour", "Colour")}</dt><dd>${T("bag.colour", "Deep navy")}</dd></div>
      <div><dt>${T("bag.dl-material", "Finish")}</dt><dd>${T("bag.material", "Pebbled finish")}</dd></div>
      <div><dt>${T("bag.dl-hardware", "Hardware")}</dt><dd>${T("bag.hardware", "Two gold rings and a gold Z")}</dd></div>
      <div><dt>${T("bag.dl-style", "Style")}</dt><dd>${T("bag.style", "Soft, rounded shoulder bag")}</dd></div>
    </dl>`;
  const ALT_MAIN = T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z");
  const VIEWS = [
    ["Front", "zi-hobo-1", ALT_MAIN, 0],
    ["On the table", "link-bag", T("launch.alt-table", "The Link on a cafe table"), 0],
    ["Gold Z", "zi-hobo-2", T("launch.alt-clasp", "The gold Z on the deep navy bag"), 0],
    ["Gold links", "zi-hobo-3", T("launch.alt-rings", "Gold links joining the strap to the bag"), 0],
    ["Finish", "zi-hobo-4", T("launch.alt-grain", "The pebbled finish of the deep navy bag"), 0]
  ];
  const viewer = (eager) => `<div class="lx-viewer" data-viewer>
    <div class="lx-stage">${VIEWS.map((v, i) => `<figure class="lx-view${i ? "" : " on"}" data-view="${i}" aria-label="${esc(v[0])}">${v[3] ? slot(v[1], v[2]) : (eager && i === 0 ? img(v[1], v[2], true) : img(v[1], v[2]))}</figure>`).join("")}
      <button type="button" class="lx-arrow prev" aria-label="Previous view" data-view-step="-1"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="lx-arrow next" aria-label="Next view" data-view-step="1"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="lx-thumbs" role="tablist" aria-label="${esc(TR("launch.views-label", "Views of The Link"))}">${VIEWS.map((v, i) => `<button type="button" role="tab" class="lx-thumb${i ? "" : " on"}" aria-selected="${i ? "false" : "true"}" data-view-btn="${i}">${esc(v[0])}</button>`).join("")}</div>
  </div>`;
  const chain = `<div class="lx-chain" aria-hidden="true"><svg viewBox="0 0 120 56" width="120" height="56" fill="none" stroke="#c9a24a" stroke-width="2.5"><rect class="r1" x="8" y="8" width="64" height="40" rx="20"/><rect class="r2" x="48" y="8" width="64" height="40" rx="20"/></svg></div>`;
  const home = `<main class="lx">
<section class="lx-hero" aria-labelledby="lx-title">
  <figure class="lx-hero-fig">${slot("link-01", T("launch.alt-walk", "A woman at a cafe table with The Link on her shoulder")).replace(' loading="lazy"', ' fetchpriority="high"')}</figure>
  <div class="lx-hero-copy">
    <p class="lx-kicker">${T("launch.tag", "New from Zibura")}</p>
    <h1 id="lx-title" class="lx-hero-h1"><span>${T("launch.hero-a", "You’re")}</span> <span>${T("launch.hero-b", "The Link.")}</span></h1>
    <p class="lx-hero-lede">${T("launch.hero-lede", "Our first bag, made for every link up. Deep navy, two gold links and our Z.")}</p>
    <div class="lx-actions"><a class="lx-btn gold" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a><a class="lx-link light" href="#the-link">${T("launch.see-bag", "See The Link")}</a></div>
  </div>
  <div class="lx-hero-bar"><p>${T("launch.count-k", "The shop opens April 18, 2027")}</p>${count("lx-count")}</div>
</section>

<section class="lx-story" id="why"><div class="lx-wrap lx-story-in">
  <div class="lx-story-head"><p class="lx-kicker dark" data-reveal>${T("launch.why-k", "Why we made it")}</p>
  <h2 class="lx-h2" data-reveal>${T("launch.why-title", "It all starts with a message.")}</h2></div>
  <div class="lx-story-body" data-reveal>
    <p>${T("launch.why-1", "Before the plan, there was a text. Before the friendship, there was an introduction.")}</p>
    <p>${T("launch.why-2", "Every one of those starts with somebody reaching out. We made The Link to go with that person.")}</p>
    <p>${T("launch.why-3", "It goes to the meeting, the dinner, the wedding and the plan you finally made.")}</p>
  </div>
</div></section>

<section class="lx-product" id="the-link"><div class="lx-wrap lx-product-in">
  ${viewer(true)}
  <div class="lx-product-copy">
    <p class="lx-kicker dark">${T("launch.name-k", "The name")}</p>
    <h2 class="lx-h2">${T("launch.pack-title", "“Pass me my Link.”")}</h2>
    <p class="lx-lede">${T("launch.pack-text", "Phone, keys, gloss and the invite go in. Off to the meeting, then dinner. Back home with a new number and a story.")}</p>
    ${specs}
    <div class="lx-actions"><a class="lx-btn" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a><a class="lx-link" href="/bag/">${T("launch.details", "All the details")}</a></div>
  </div>
</div></section>


<section class="lx-craft" id="craft"><div class="lx-wrap">
  <div class="lx-scenes-head"><h2 class="lx-h2">${T("launch.craft-title", "The two gold rings are the link.")}</h2><p class="lx-lede">${T("launch.craft-sub", "The handle folds over into two gold rings. That is where the name comes from.")}</p></div>
  <div class="lx-craft-grid">
    <figure class="c1">${img("zi-hobo-3", T("launch.alt-rings", "Gold links joining the strap to the bag"))}<figcaption><b>${T("launch.d1", "Two gold rings")}</b><span>${T("launch.d1t", "Where the handle meets the bag.")}</span></figcaption></figure>
    <figure class="c2">${img("zi-hobo-2", T("launch.alt-clasp", "The gold Z on the deep navy bag"))}<figcaption><b>${T("launch.d2", "Our Z")}</b><span>${T("launch.d2t", "Sculpted in gold, at the centre.")}</span></figcaption></figure>
    <figure class="c3">${img("zi-hobo-4", T("launch.alt-grain", "The pebbled finish of the deep navy bag"))}<figcaption><b>${T("launch.d3", "Pebbled finish")}</b><span>${T("launch.d3t", "Soft, rounded and deep navy.")}</span></figcaption></figure>
  </div>
</div></section>

<section class="lx-tale"><div class="lx-wrap">
  <p class="lx-kicker dark" data-reveal>${T("launch.man-k", "Every good moment has a link")}</p>
  <div class="lx-tale-grid">
    <p class="t1" data-reveal>${T("launch.tale1", "It starts with a message. Someone says, “Come, there’s someone you should meet.” A few months later, those two are building something together.")}</p>
    <figure class="f1" data-reveal>${img("link-01-face", T("launch.alt-face", "A woman at a cafe table, resting her chin on her hand"))}</figure>
    <p class="t2" data-reveal>${T("launch.tale2", "Maybe you link loudly, with a group chat and a dress code. Maybe you link softly, with a “Home safe?” Either way, you remember the birthday, save the seat and send the address with “Come through.”")}</p>
    <figure class="f2" data-reveal>${img("link-01-hand", T("launch.alt-hand", "Gold bracelets on a woman's wrist"))}</figure>
    <p class="t3" data-reveal>${T("launch.tale3", "You send your friend the job post with “This is you.” You go to the wedding for the couple and leave knowing the cousins, the DJ and who made that outfit.")}</p>
    <p class="t4" data-reveal>${T("launch.man6", "That someone is you.")}</p>
    <p class="t5" data-reveal>${T("launch.man-after", "One link becomes a friendship. One friendship becomes your people.")}</p>
  </div>
</div></section>

<section class="lx-moment">
  <p class="lx-moment-line" data-reveal>${T("launch.statement", "Good things happen when we link.")}</p>
</section>





<section class="lx-steps" id="how"><div class="lx-wrap lx-steps-in">
  <div class="lx-steps-head"><h2 class="lx-h2">${T("launch.steps-title", "Waitlist members shop first.")}</h2><p class="lx-lede">${T("launch.steps-sub", "The shop opens April 18, 2027.")}</p><div class="lx-actions"><a class="lx-btn" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a></div></div>
  <ol class="lx-steplist">
    <li><b>1</b><span>${T("launch.step1", "Join the waitlist with your email.")}</span></li>
    <li><b>2</b><span>${T("launch.step2", "We email you when The Link goes on sale.")}</span></li>
    <li><b>3</b><span>${T("launch.step3", "Shop before everyone else.")}</span></li>
  </ol>
</div></section>

${chain}

<section class="lx-close" id="waitlist"><div class="lx-wrap lx-close-in">
  <div class="lx-close-copy">
    <h2 class="lx-h2">${T("launch.wl-title", "Grab your Link.")}</h2>
    <p class="lx-lede">${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale. Waitlist members shop first.")}</p>
  </div>
  <div class="lx-form">${waitlistForm("lx")}<p class="lx-share"><span>${T("launch.share-t", "Someone came to mind?")}</span> <button type="button" class="lx-link" data-share>${T("launch.share-b", "Send them this link")}</button></p></div>
</div></section>
</main>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`;
  write("index.html", layout({
    title: TR("launch.home-title", "Zibura | You're The Link"),
    description: TR("launch.home-desc", "Zibura is a lifestyle brand built around personal expression. The Link is a deep navy bag with gold links and a gold Z. Join the waitlist."),
    page: "home",
    body: home
  }));

  // ---------- The bag page ----------
  const price = ctx.priceText;
  const action = sale
    ? `<a class="lx-btn" href="/product/${esc(bag.slug)}/">${T("launch.buy", "Grab your Link")}</a>`
    : `<a class="lx-btn" href="#waitlist">${T("launch.join", "Join the waitlist")}</a>`;
  const bagPage = `<main class="lx lx-bagpage">
<div class="lx-wrap">${ctx.crumbs([["Home", "/"], [esc(NAME)]])}</div>
<section class="lx-wrap lx-bag-grid">
  ${viewer(true)}
  <div class="lx-info">
    <p class="lx-kicker dark">${sale ? T("launch.status-sale", "On sale now") : T("launch.status-cs", "Coming soon")}</p>
    <h1 class="lx-h1 sm">${esc(NAME)}</h1>
    ${price ? `<p class="lx-price">${price}</p>` : ""}
    <p class="lx-lede">${T("bag.lede", "The Link is a deep navy shoulder bag with a soft curve, gold links and our Z at the centre.")}</p>
    ${sale ? "" : `<div class="lx-buybox"><p class="lx-buy-price"><span>${T("launch.price-l", "Price")}</span> ${T("launch.price-cs", "Coming soon")}</p><p class="lx-buy-date">${T("launch.count-k", "The shop opens April 18, 2027")}</p><button type="button" class="lx-btn off" disabled>${T("launch.cs-btn", "Coming soon")}</button></div>`}
    <div class="lx-actions">${action}</div>
    ${specs}
    <div class="lx-faq">
      <details><summary>${T("bag.q1", "When does The Link go on sale?")}</summary><p>${T("bag.a1", "The shop opens April 18, 2027. Waitlist members shop first.")}</p></details>
      <details><summary>${T("bag.q2", "How do I join the waitlist?")}</summary><p>${T("bag.a2", "Use the form on this page. It takes a minute.")}</p></details>
      <details><summary>${T("bag.q3", "Where can I read about shipping and returns?")}</summary><p>${T("bag.a3", "The")} <a href="/shipping-returns/">${T("policy.shipping-link", "Shipping and returns")}</a> ${T("bag.a3b", "page explains both.")}</p></details>
    </div>
  </div>
</section>
<section class="lx-craft" id="craft"><div class="lx-wrap">
  <div class="lx-scenes-head"><h2 class="lx-h2">${T("launch.craft-title", "The two gold rings are the link.")}</h2><p class="lx-lede">${T("launch.craft-sub", "The handle folds over into two gold rings. That is where the name comes from.")}</p></div>
  <div class="lx-craft-grid">
    <figure class="c1">${img("zi-hobo-3", T("launch.alt-rings", "Gold links joining the strap to the bag"))}<figcaption><b>${T("launch.d1", "Two gold rings")}</b><span>${T("launch.d1t", "Where the handle meets the bag.")}</span></figcaption></figure>
    <figure class="c2">${img("zi-hobo-2", T("launch.alt-clasp", "The gold Z on the deep navy bag"))}<figcaption><b>${T("launch.d2", "Our Z")}</b><span>${T("launch.d2t", "Sculpted in gold, at the centre.")}</span></figcaption></figure>
    <figure class="c3">${img("zi-hobo-4", T("launch.alt-grain", "The pebbled finish of the deep navy bag"))}<figcaption><b>${T("launch.d3", "Pebbled finish")}</b><span>${T("launch.d3t", "Soft, rounded and deep navy.")}</span></figcaption></figure>
  </div>
</div></section>
${sale ? "" : `<section class="lx-close" id="waitlist"><div class="lx-wrap lx-close-in">
  <div class="lx-close-copy"><h2 class="lx-h2">${T("launch.wl-title", "Grab your Link.")}</h2><p class="lx-lede">${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale. Waitlist members shop first.")}</p></div>
  <div class="lx-form">${waitlistForm("lb")}</div>
</div></section>`}
</main>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`;
  write("bag/index.html", layout({
    title: TR("bag.meta-title", "The Link | Deep navy shoulder bag | Zibura"),
    description: TR("bag.meta-desc", "The Link is a deep navy shoulder bag with gold links and our Z. Join the Zibura waitlist to shop first."),
    page: "bag",
    body: bagPage
  }));
  write("assets/lx.js", fs.readFileSync(find("lx.js")));
  ctx.launchWaitlist = { count, slot, img, ALT_MAIN };
}

// Navigation, drawer, notice and footer for launch mode. layout() calls these in place of the full site versions.
function chrome(ctx) {
  const { T, TR, esc, SOCIAL, sale } = ctx;
  const NAME = TR("bag.name", ctx.bag.name);
  const notice = `<div class="notice">${sale ? T("launch.notice-sale", "The Link is on sale now.") : T("launch.notice", "Official notice: The Link is launching soon.")} <a href="${sale ? "/bag/" : "/waitlist/"}">${sale ? T("launch.notice-link-sale", "Grab your Link") : T("notice_link", "Join the waitlist")}</a></div>`;
  const nav = `<nav class="nav" aria-label="Main">
      <a href="/bag/">${esc(NAME)}</a>
      <a href="/brand/">${T("site.zi-republic", "Zi Republic")}</a>
      <a href="/note/">${T("site.from-the-zi-in-chief", "From the Zi-in-Chief")}</a>
    </nav>`;
  const cta = `<a class="btn nav-cta" href="${sale ? "/bag/" : "/waitlist/"}">${sale ? T("launch.nav-shop", "Grab your Link") : T("site.join-the-waitlist", "Join the waitlist")}</a>`;
  const drawer = `<div class="drawer-in">
    <a class="d-link big" href="/bag/">${esc(NAME)}</a>
    <a class="d-link big" href="/brand/">${T("site.zi-republic", "Zi Republic")}</a>
    <a class="d-link big" href="/note/">${T("site.from-the-zi-in-chief", "From the Zi-in-Chief")}</a>
    <a class="d-link" href="/zi-card/">${T("site.apply-for-zi-residency", "Apply for Zi Residency")}</a>
    <a class="d-link" href="/account/" id="acct-link-m">${T("site.my-account", "My account")}</a>
    <a class="d-link" href="/cart/">${T("site.cart", "Cart")}</a>
    <div class="d-cur" role="group" aria-label="Currency">${["CAD", "USD", "GBP", "EUR", "AUD", "AED", "ZAR", "NGN"].map((c) => `<button type="button" data-cur="${c}">${c}</button>`).join("")}</div>
    <div class="socs d-socs">${SOCIAL}</div>
    <a class="btn wide" href="${sale ? "/bag/" : "/waitlist/"}">${sale ? T("launch.nav-shop", "Grab your Link") : T("site.join-the-waitlist", "Join the waitlist")}</a>
  </div>`;
  const footer = `<div class="f-hero">
      <p class="f-big">${T("launch.footer-big", "Good things happen when we link.")}</p>
      <div class="f-cta"><p>${T("launch.footer-cta", "Join the waitlist to shop The Link first.")}</p><div class="cta-pair"><a class="btn light" href="/waitlist/">${T("site.join-the-waitlist", "Join the waitlist")}</a><a class="btn ghost-light" href="/waitlist/" data-open-waitlist>${T("site.get-the-zi-memo", "Get the Zi Memo")}</a></div></div>
    </div>
    <div class="top">
      <div class="f-brand">
        <img class="word" src="/assets/logo-wordmark-navy.png" alt="Zibura" width="636" height="120">
        <p class="s">${T("footer_about", "Zibura is a lifestyle brand built around personal expression. Zi Republic is its country, and anyone may apply to join.")}</p>
      </div>
      <div>
        <h2 class="foot-h">${T("launch.f-bag", "The Link")}</h2>
        <a href="/bag/">${esc(NAME)}</a>
        <a href="/cart/">${T("site.your-cart", "Your cart")}</a>
      </div>
      <div>
        <h3>${T("site.zi-republic-heading", "Zi Republic")}</h3>
        <a href="/brand/">${T("site.about-zi-republic", "About Zi Republic")}</a>
        <a href="/brand/#ministries">${T("site.the-ministries", "The Ministries")}</a>
        <a href="/zi-card/">${T("site.zi-residency", "Zi Residency")}</a>
        <a href="/brand/#calendar">${T("site.zi-day-and-ziesta", "Zi Day and Ziesta")}</a>
      </div>
      <div>
        <h3>${T("site.explore-heading", "Explore")}</h3>
        <a href="/note/">${T("site.from-the-zi-in-chief", "From the Zi-in-Chief")}</a>
        <a href="/waitlist/">${T("site.join-the-waitlist", "Join the waitlist")}</a>
        <a href="/account/">${T("site.your-account", "Your account")}</a>
        <h3 class="f-follow">${T("site.follow-zibura", "Follow Zibura")}</h3>
        <div class="socs">${SOCIAL}</div>
      </div>
    </div>`;
  return { notice, nav, cta, drawer, footer };
}

function waitlistBody(ctx) {
  const { T, TR, esc, slot, img, count, ICON_IG, ICON_TT, LINKS, arrivalCard, crumbs, BUILD_V, ALT_MAIN } = ctx;
  return `<div class="mu lw">
<main class="lw-split">
  <figure class="lw-fig">${slot("link-01", T("launch.alt-walk", "A woman at a cafe table with The Link on her shoulder")).replace(' loading="lazy"', ' fetchpriority="high"')}
    <a class="lw-logo" href="/" aria-label="Zibura home"><img src="/assets/logo-wordmark-sky.png" alt="Zibura" width="636" height="120"></a>
  </figure>
  <div class="lw-panel">
    <nav class="lw-soc" aria-label="Social">
      <a href="${LINKS.instagram || "https://www.instagram.com/thezibura/"}" target="_blank" rel="noopener" aria-label="Zibura on Instagram">${ICON_IG}</a>
      <a href="${LINKS.tiktok || "https://www.tiktok.com/@thezibura"}" target="_blank" rel="noopener" aria-label="Zibura on TikTok">${ICON_TT}</a>
    </nav>
    <div class="lw-body">
      <div class="lw-crumbs">${crumbs([["Home", "/"], [T("launch.wl-crumb", "Waitlist")]])}</div>
      <p class="lx-kicker">${T("launch.tag", "New from Zibura")}</p>
      <h1 class="lw-h1">${T("launch.wl-title", "Grab your Link.")}</h1>
      <p class="lw-lede">${T("waitlist.launch-tagline", "Join the waitlist. Waitlist members shop The Link first.")}</p>
      <form class="lw-mail" novalidate data-mu-mail>
        <label class="sr" for="mu-email">${T("forms.email", "Email")}</label>
        <input id="mu-email" type="email" name="email" autocomplete="email" placeholder="${esc(TR("waitlist.placeholder", "your@email.com"))}" required>
        <button type="submit" class="lx-btn gold">${T("join.button", "Join the waitlist")}</button>
        <p class="mu-err" role="status"></p>
      </form>
      <div class="lw-open"><p>${T("launch.count-k", "The shop opens April 18, 2027")}</p>${count("lx-count")}</div>
    </div>
    <p class="lw-foot"><a href="/bag/">${T("launch.see-bag", "See The Link")}</a> <a href="/">${T("join.enter", "Enter Zibura")}</a></p>
  </div>
</main>
<div data-mu-zoom hidden></div>
<dialog class="mu-dialog" id="mu-dialog" aria-label="${esc(TR("waitlist.dialog-label", "Join the waitlist"))}">
  <button class="mu-x" type="button" aria-label="Close" data-mu-close>&times;</button>
  <div class="mu-form" data-mu-form>${arrivalCard("w")}</div>
  <div class="mu-done" data-mu-done hidden tabindex="-1">
    <img src="/assets/zi-card-seal.png" alt="" width="304" height="300">
    <h2><span data-mu-name>${T("join.done-title", "You are on the list.")}</span></h2>
    <p>${T("join.done-text", "A confirmation is on its way to your inbox.")}</p>
  </div>
</dialog>
</div>
<script src="/assets/waitlist.js?v=${BUILD_V}" defer></script>`;
}

module.exports = { HIDDEN, SWAPS, SHOTS, ph, install, chrome, waitlistBody };
