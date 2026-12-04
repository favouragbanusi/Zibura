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
  const specs = `<dl class="lx-specs">
      <div><dt>${T("bag.dl-colour", "Colour")}</dt><dd>${T("bag.colour", "Deep navy")}</dd></div>
      <div><dt>${T("bag.dl-material", "Finish")}</dt><dd>${T("bag.material", "Pebbled finish")}</dd></div>
      <div><dt>${T("bag.dl-hardware", "Hardware")}</dt><dd>${T("bag.hardware", "Two gold rings and a gold Z")}</dd></div>
      <div><dt>${T("bag.dl-style", "Style")}</dt><dd>${T("bag.style", "Soft, rounded shoulder bag")}</dd></div>
    </dl>`;
  const ALT_MAIN = T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z, on a marble cafe table");
  const eager = (h) => h.replace(' loading="lazy"', "");
  const pos = (h, p, m) => h.replace("<img ", `<img style="--op:${p}${m ? ";--opm:" + m : ""}" `);
  const VIEWS = [
    ["Front", "lk-front", ALT_MAIN],
    ["Back", "lk-back", T("launch.alt-back", "The back of The Link, deep navy with a soft pebbled finish")],
    ["Side", "lk-side", T("launch.alt-side", "The Link from the side, showing its soft curve and the gold ring on the handle")],
    ["Gold rings", "lk-rings", T("launch.alt-rings", "Two gold rings joining the handle to the deep navy bag")],
    ["At the cafe", "lk-seated", T("launch.alt-seated", "A woman at a cafe table with The Link on the chair beside her")]
  ];
  const viewer = () => `<div class="lx-viewer" data-viewer>
    <div class="lx-stage">${VIEWS.map((v, i) => `<figure class="lx-view${i ? "" : " on"}" data-view="${i}" aria-label="${esc(v[0])}">${i === 0 ? img(v[1], v[2], true) : img(v[1], v[2])}</figure>`).join("")}
      <button type="button" class="lx-arrow prev" aria-label="Previous view" data-view-step="-1"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="lx-arrow next" aria-label="Next view" data-view-step="1"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="lx-thumbs" role="tablist" aria-label="${esc(TR("launch.views-label", "Views of The Link"))}">${VIEWS.map((v, i) => `<button type="button" role="tab" class="lx-thumb${i ? "" : " on"}" aria-selected="${i ? "false" : "true"}" aria-label="${esc(v[0])}" data-view-btn="${i}">${photo(["lk-front", "lk-back", "lk-t4", "lk-t2", "lk-t1"][i], "")}</button>`).join("")}</div>
  </div>`;

  const SAY = ["Come, there’s someone you should meet.", "Come through.", "Home safe?", "This is you.", "Let me link you.", "We’re linking Saturday.", "Pass me my Link.", "Good things happen when we link."];
  const sayList = SAY.map((s, i) => `<li>${esc(T("launch.say" + (i + 1), s))}</li><li class="gl"></li>`).join("");
  const ticker = `<div class="ticker" aria-hidden="true"><div class="track" data-ticker="-1"><ul>${sayList}</ul><ul>${sayList}</ul></div></div>`;

  const detail = (k, h, p, name, alt, op) => `<div class="lx-detail">
      <figure class="lx-detail-fig" data-drift>${pos(img(name, alt), op || "50% 40%")}</figure>
      <div class="lx-detail-copy" data-reveal><p class="lx-k">${k}</p><h3 class="lx-h3">${h}</h3><p class="lx-body">${p}</p></div>
    </div>`;
  const build = () => `<section class="lx-sec lx-build" id="craft"><div class="lx-wrap">
  <div class="lx-build-head" data-reveal>
    <h2 class="lx-h2">${T("launch.craft-title", "How we built The Link.")}</h2>
    <p class="lx-lede">${T("launch.craft-sub", "We started with the moment you reach out and asked what a bag should do there. It should sit softly on your shoulder and look right in every room.")}</p>
  </div>
  ${detail(T("launch.d1k", "The rings"), T("launch.d1", "Two gold rings join the handle to the bag."), T("launch.d1t", "The handle folds over and passes through two gold rings. They are the link, and they give the bag its name."), "lk-rings", T("launch.alt-rings", "Two gold rings joining the handle to the deep navy bag"), "50% 35%")}
  ${detail(T("launch.d2k", "The handle"), T("launch.d2", "Carry it in your hand or on your shoulder."), T("launch.d2t", "The handle folds over into the gold rings, so the bag sits softly both ways."), "lk-handle", T("launch.alt-handle", "A hand holding the folded handle of The Link"), "50% 30%")}
  ${detail(T("launch.d3k", "The finish"), T("launch.d3", "Deep navy, with curved seams."), T("launch.d3t", "A pebbled finish, curved seams and fine contrast stitching. Our Z sits at the centre in sculpted gold."), "lk-side", T("launch.alt-side", "The Link from the side, showing its soft curve"), "50% 50%")}
</div></section>`;

  const MOMENTS = [
    ["lk-man", "50% 6%", "62% 6%", T("launch.m1", "“Come, there’s someone you should meet.”"), T("launch.alt-man", "A man in a brown jacket with The Link on his shoulder")],
    ["lk-seated", "50% 32%", "28% 55%", T("launch.m2", "The group chat becomes a Saturday."), T("launch.alt-seated", "A woman at a cafe table with The Link on the chair beside her"), 1],
    ["lk-shoulder", "50% 28%", "55% 75%", T("launch.m3", "“Home safe?”"), T("launch.alt-shoulder", "A woman looking back over her shoulder, holding The Link by its handle"), 1],
    ["lk-street", "50% 30%", "50% 30%", T("launch.m4", "“This is you.”"), T("launch.alt-street", "A man in a brown jacket carrying The Link on the street")],
    ["lk-hero", "50% 60%", "50% 60%", T("launch.m5", "“Come through.” A seat is saved for you."), ALT_MAIN, 1]
  ];
  const moments = `<section class="hscroll" data-hscroll aria-label="${esc(TR("launch.moments-label", "Link moments"))}">
  <div class="hs-pin">
    <div class="wrap hs-head"><h2>${T("launch.moments-title", "Link moments")}</h2><p>${T("launch.moments-sub", "Where The Link goes.")}</p></div>
    <div class="hs-track">
      ${MOMENTS.map((m) => `<figure class="hs-card${m[5] ? " up r" : ""}">${pos(eager(img(m[0], m[4])), m[1], m[2])}<figcaption>${m[3]}</figcaption></figure>`).join("\n      ")}
      <a class="hs-end" href="/waitlist/"><span>${T("launch.moments-end", "Join the waitlist")}</span></a>
    </div>
    <div class="hs-bar" aria-hidden="true"><i></i></div>
  </div>
</section>`;

  const closeBlock = (id, share) => `<section class="lx-sec lx-close" id="waitlist"><div class="lx-wrap lx-close-in">
  <div class="lx-close-copy" data-reveal>
    <h2 class="lx-h2">${T("launch.wl-title", "Grab your Link.")}</h2>
    <p class="lx-lede">${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale. Waitlist members shop first.")}</p>
  </div>
  <div class="lx-form" data-reveal>${waitlistForm(id)}${share ? `<p class="lx-share"><span>${T("launch.share-t", "Someone came to mind?")}</span> <button type="button" data-share>${T("launch.share-b", "Send them this link")}</button></p>` : ""}</div>
</div></section>`;

  const home = `<main class="lx">
<section class="lx-hero" aria-labelledby="lx-title"><div class="lx-wrap lx-hero-in">
  <div class="lx-hero-copy">
    <p class="lx-k">${T("launch.tag", "New from Zibura")}</p>
    <h1 id="lx-title" class="lx-h1"><span>${T("launch.hero-a", "You’re")}</span><span>${T("launch.hero-b", "The Link.")}</span></h1>
    <p class="lx-lede">${T("launch.hero-lede", "Our first bag, made for every link up. Deep navy, two gold links and our Z.")}</p>
    <div class="lx-actions"><a class="btn" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a><a class="btn line" href="#the-link">${T("launch.see-bag", "See The Link")}</a></div>
    <div class="lx-open"><p>${T("launch.count-k", "The shop opens April 18, 2027")}</p>${count("lx-count")}</div>
  </div>
  <figure class="lx-hero-fig" data-drift>${slot("lk-cover", T("launch.alt-cover", "A woman at a cafe table with The Link beside her, resting her chin on her hand")).replace(' loading="lazy"', ' fetchpriority="high"')}</figure>
</div></section>

${ticker}

<section class="section statement collage-sec" id="why">
  <div class="wrap collage-wrap">
    <div class="collage" aria-hidden="true">
      <figure class="cl a" data-parallax="0.22">${photo("lk-t3", "")}</figure>
      <figure class="cl b" data-parallax="-0.18">${photo("lk-t5", "")}</figure>
      <figure class="cl c" data-parallax="0.32">${photo("lk-t2", "")}</figure>
    </div>
    <p class="lx-k">${T("launch.why-k", "Why we made it")}</p>
    <p class="scrollwords" data-scrollwords>${T("launch.why-text", "Good things start when somebody reaches out. A message goes out and a plan begins. We made The Link to go with that person.")}</p>
  </div>
</section>

<section class="lx-product" id="the-link"><div class="lx-wrap lx-product-in">
  ${viewer()}
  <div class="lx-product-copy" data-reveal>
    <p class="lx-k">${T("launch.name-k", "The name")}</p>
    <h2 class="lx-h2">${T("launch.pack-title", "“Pass me my Link.”")}</h2>
    <p class="lx-lede">${T("launch.pack-text", "Phone, keys, gloss and the invite go in. Off to the meeting, then dinner. Back home with a new number and a story.")}</p>
    ${specs}
    <div class="lx-actions"><a class="btn" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a><a class="btn line" href="/bag/">${T("launch.details", "All the details")}</a></div>
  </div>
</div></section>

${build()}

${moments}

<section class="lx-sec lx-youwrap"><div class="lx-wrap">
  <p class="lx-k" data-reveal>${T("launch.man-k", "What it means")}</p>
  <div class="lx-you">
    <p class="p1" data-reveal>${T("launch.tale1", "Maybe you link loudly, with a group chat and a dress code. Maybe you link softly, with a “Home safe?”")}</p>
    <figure class="f1" data-parallax="0.10"><div class="lx-fig">${photo("lk-t7", T("launch.alt-man", "A man in a brown jacket with The Link on his shoulder"))}</div></figure>
    <figure class="f2" data-parallax="-0.08"><div class="lx-fig">${photo("lk-t8", T("launch.alt-gaze", "A woman at a cafe table with The Link beside her"))}</div></figure>
    <p class="p2" data-reveal>${T("launch.tale2", "Either way, you remember the birthday, save the seat and send the address with “Come through.”")}</p>
    <p class="p3" data-reveal>${T("launch.tale3", "You send your friend the job post with “This is you.” You go to the wedding for the couple and leave knowing the cousins, the DJ and who made that outfit.")}</p>
    <figure class="f3" data-parallax="0.12"><div class="lx-fig tall">${photo("lk-walk", T("launch.alt-walk", "A woman walking down the street with The Link in her hand"))}</div></figure>
    <div class="final" data-reveal><p class="lx-h1">${T("launch.man6", "That someone is you.")}</p><p class="after">${T("launch.man-after", "One link becomes a friendship. One friendship becomes your people.")}</p></div>
  </div>
</div></section>

<section class="navy-band lx-moment"><div class="lx-wrap lx-moment-in" data-reveal>
  <p class="lx-h1">${T("launch.statement", "Good things happen when we link.")}</p>
  <p>${T("launch.moment-sub", "Waitlist members shop The Link first.")}</p>
  <a class="btn light" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a>
</div></section>

<section class="lx-sec lx-steps" id="how"><div class="lx-wrap lx-steps-in">
  <div class="lx-steps-head" data-reveal><h2 class="lx-h2">${T("launch.steps-title", "Waitlist members shop first.")}</h2><p class="lx-lede">${T("launch.steps-sub", "The shop opens April 18, 2027.")}</p></div>
  <ol class="lx-steplist" data-reveal>
    <li><span>${T("launch.step1", "Join the waitlist with your email.")}</span></li>
    <li><span>${T("launch.step2", "We email you when The Link goes on sale.")}</span></li>
    <li><span>${T("launch.step3", "Shop before everyone else.")}</span></li>
  </ol>
</div></section>

${closeBlock("lx", true)}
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
    ? `<a class="btn" href="/product/${esc(bag.slug)}/">${T("launch.buy", "Grab your Link")}</a>`
    : `<a class="btn" href="#waitlist">${T("launch.join", "Join the waitlist")}</a>`;
  const bagPage = `<main class="lx lx-bagpage">
<div class="lx-wrap">${ctx.crumbs([["Home", "/"], [esc(NAME)]])}</div>
<section class="lx-wrap lx-bag-grid">
  ${viewer()}
  <div class="lx-info">
    <p class="lx-k">${sale ? T("launch.status-sale", "On sale now") : T("launch.status-cs", "Coming soon")}</p>
    <h1 class="lx-h1 sm">${esc(NAME)}</h1>
    ${price ? `<p class="lx-price">${price}</p>` : ""}
    <p class="lx-lede">${T("bag.lede", "The Link is a deep navy shoulder bag with a soft curve, gold links and our Z at the centre.")}</p>
    ${sale ? "" : `<div class="lx-buybox"><p class="lx-buy-price"><span>${T("launch.price-l", "Price")}</span>${T("launch.price-cs", "Coming soon")}</p><p class="lx-buy-date">${T("launch.count-k", "The shop opens April 18, 2027")}</p><button type="button" class="btn" disabled>${T("launch.cs-btn", "Coming soon")}</button></div>`}
    <div class="lx-actions">${action}</div>
    ${specs}
    <div class="lx-faq">
      <details><summary>${T("bag.q1", "When does The Link go on sale?")}</summary><p>${T("bag.a1", "The shop opens April 18, 2027. Waitlist members shop first.")}</p></details>
      <details><summary>${T("bag.q2", "How do I join the waitlist?")}</summary><p>${T("bag.a2", "Use the form on this page. It takes a minute.")}</p></details>
      <details><summary>${T("bag.q3", "Where can I read about shipping and returns?")}</summary><p>${T("bag.a3", "The")} <a href="/shipping-returns/">${T("policy.shipping-link", "Shipping and returns")}</a> ${T("bag.a3b", "page explains both.")}</p></details>
    </div>
  </div>
</section>
${build()}
${sale ? "" : closeBlock("lb", false)}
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

module.exports = { HIDDEN, SWAPS, SHOTS, ph, install, chrome };
