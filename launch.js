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
  "link-08": ["Landscape, 16:9", "Four or five friends side by side, arms linked, styled in navy, gold and warm neutrals. The Link in the middle."]
};
function ph(id, alt) {
  const s = SHOTS[id] || ["", ""];
  return `<div class="lh-ph" role="img" aria-label="${alt.replace(/"/g, "&quot;")}"><i aria-hidden="true"></i><b>Photo ${id.slice(-2)}</b><span>${s[0]}</span><em>${s[1]}</em></div>`;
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
  const SVG = (p) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const LINES = [T("launch.m1", "Good things happen when we link."), T("launch.m2", "You're The Link."), T("launch.m3", "Grab your Link."), T("launch.m4", "Everybody needs a link."), T("launch.m5", "Wherever you go, your Link goes.")];
  const marq = LINES.map((l) => `<span>${l}</span><i aria-hidden="true"></i>`).join("");
  const TYPES = [
    ["The Planner", "You have already picked the date.", "We're linking Saturday.", "Charger, reservation."],
    ["The Introducer", "You love saying, \u201cYou two should meet.\u201d", "Let me link you.", "Cards, pen."],
    ["The Quiet One", "You remember the little things.", "Home safe? Stay linked.", "Birthday note, earphones."],
    ["The Host", "Everyone ends up at your place.", "Link at mine.", "Spare keys, hand cream."],
    ["The Hype", "You share your friend's work first.", "Go see this. Link in my bio.", "Flyers, gloss."],
    ["The Finder", "You always know a place.", "I'll send you the link.", "Receipts, shades."],
    ["The New Face", "You arrive curious and leave with friends.", "New city, new links.", "Camera, mints."]
  ];
  const typeCards = TYPES.map((t, i) => `<button type="button" class="mini lh-type" aria-expanded="false" data-reveal style="transition-delay:${i * 40}ms"><span class="mn">${esc(T("launch.t" + (i + 1) + "-n", t[0]))}</span><span class="mx" aria-hidden="true"></span><span class="md"><span>${esc(T("launch.t" + (i + 1) + "-a", t[1]))}<br><em>\u201c${esc(T("launch.t" + (i + 1) + "-b", t[2]))}\u201d</em><br><small>${T("launch.in-link", "In your Link:")} ${esc(T("launch.t" + (i + 1) + "-c", t[3]))}</small></span></span></button>`).join("");
  const hs = [
    ["link-01", "Blink. Something's linking.", T("launch.alt-walk", "A woman walking with The Link on her shoulder"), 1],
    ["zi-hobo-3", "Two gold rings. That's the link.", T("launch.alt-rings", "Gold links joining the strap to the bag")],
    ["link-03", "Love at first link.", T("launch.alt-dinner", "Friends laughing at dinner with The Link on the table"), 1],
    ["zi-hobo-2", "Found: your link.", T("launch.alt-clasp", "The gold Z on the deep navy bag")],
    ["link-05", "Link up.", T("launch.alt-wedding", "A wedding guest dancing with The Link"), 1],
    ["zi-hobo-1", "Wherever you go, your Link goes.", T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z")]
  ];
  const hsCards = hs.map((c, i) => `      <figure class="hs-card${i % 2 ? " low" : ""}">${c[3] ? slot(c[0], c[2]) : img(c[0], c[2])}<figcaption>${esc(T("launch.hs" + (i + 1), c[1]))}</figcaption></figure>`).join("\n");
  const home = `<main class="lh-home">
<section class="lh-hero" aria-labelledby="lh-title">
  <div class="lh-hero-copy">
    <p class="lh-tag">${T("launch.tag", "New from Zibura")}</p>
    <h1 id="lh-title" class="lh-title">${T("launch.hero-title", "You're The Link.")}</h1>
    <p class="lh-lede">${T("launch.hero-lede", "Meet The Link, a deep navy shoulder bag with gold links and our Z. Join the waitlist to shop first.")}</p>
    <div class="cta-pair">${joinBtn("")}<a class="btn ghost-light" href="/bag/">${T("launch.see-bag", "See The Link")}</a></div>
    <div class="lh-count" data-jn-count data-date="${TR("join.count-date", "2027-04-18")}" role="timer" aria-label="${esc(TR("launch.count-label", "Countdown to the shop opening on April 18, 2027"))}">
      <p class="lh-count-k">${T("launch.count-k", "The shop opens in")}</p>
      <div class="mu-count-row lh-count-row">
        <div><b data-u="d">00</b><span>${T("join.count-days", "Days")}</span></div>
        <div><b data-u="h">00</b><span>${T("join.count-hours", "Hours")}</span></div>
        <div><b data-u="m">00</b><span>${T("join.count-minutes", "Minutes")}</span></div>
        <div><b data-u="s">00</b><span>${T("join.count-seconds", "Seconds")}</span></div>
      </div>
      <p class="mu-count-done" hidden>${T("join.count-done", "The doors are open.")}</p>
    </div>
  </div>
  <figure class="lh-hero-fig">${img("zi-hobo-1", T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z"), true)}<figcaption class="lh-sticker">${T("launch.sticker", "Waitlist members shop first")}</figcaption></figure>
</section>

<div class="lh-marq" aria-hidden="true"><div class="lh-marq-track">${marq}${marq}${marq}${marq}</div></div>

<section class="section lh-statement"><div class="wrap lh-narrow">
  <p class="scrollwords" data-scrollwords>${T("launch.statement", "You start the plan, make the introduction and keep your people close. Good things happen when we link. You're The Link.")}</p>
</div></section>

<section class="hscroll" data-hscroll aria-label="${esc(TR("launch.hs-label", "The Link up close"))}">
  <div class="hs-pin">
    <div class="wrap hs-head"><h2>${T("launch.hs-title", "Meet The Link")}</h2><p>${T("launch.hs-sub", "Deep navy. Gold links. Our Z.")}</p></div>
    <div class="hs-track">
${hsCards}
      <a class="hs-end" href="/waitlist/"><span>${T("launch.hs-end", "Join the waitlist")}</span></a>
    </div>
    <div class="hs-bar" aria-hidden="true"><i></i></div>
  </div>
</section>

<section class="section lh-types" id="which-link"><div class="wrap">
  <div class="mini-head" data-reveal><h2 class="display h2">${T("launch.types-title", "Which link are you?")}</h2><p>${T("launch.types-sub", "Everybody needs a link. Tap yours.")}</p></div>
  <div class="mini-grid lh-type-grid">${typeCards}</div>
  <p class="lh-center" data-reveal>${joinBtn("")}</p>
</div></section>

<section class="section lh-story" id="stories"><div class="wrap">
  <h2 class="display h2" data-reveal>${T("launch.story-title", "Phone, keys, gloss and the invite go in.")}</h2>
  <div class="lh-story-grid">
    <figure data-reveal>${slot("link-04", T("launch.alt-pack", "Hands packing The Link"))}<figcaption>${T("launch.story-1", "Pack it.")}</figcaption></figure>
    <figure data-reveal>${slot("link-02", T("launch.alt-man", "A man carrying The Link"))}<figcaption>${T("launch.story-2", "Carry it.")}</figcaption></figure>
    <figure data-reveal>${slot("link-06", T("launch.alt-reunion", "Friends hugging at a reunion"))}<figcaption>${T("launch.story-3", "Link up.")}</figcaption></figure>
  </div>
</div></section>

<section class="section lh-details-sec" id="details"><div class="wrap lh-split">
  <figure class="lh-wide" data-reveal>${img("zi-hobo-8", T("launch.alt-base", "The Link resting on a stone ledge"))}</figure>
  <div data-reveal>
    <h2 class="display h2">${T("launch.pack-title", "Deep navy. Gold links. Our Z.")}</h2>
    <p class="lh-lede">${T("launch.pack-text", "Carry it to work, dinner, the wedding and that plan you finally made. Wherever you go, your Link goes.")}</p>
    <ul class="lh-facts">
      <li><b>${T("launch.f1-h", "Deep navy")}</b><span>${T("launch.f1-t", "A pebbled finish and a soft, rounded body.")}</span></li>
      <li><b>${T("launch.f2-h", "Two gold rings")}</b><span>${T("launch.f2-t", "The handle folds over into the gold links.")}</span></li>
      <li><b>${T("launch.f3-h", "Our Z")}</b><span>${T("launch.f3-t", "A sculpted gold Z sits at the centre.")}</span></li>
    </ul>
  </div>
</div></section>

<section class="section navy-band lh-republic"><div class="wrap split">
  <div data-reveal>${ctx.flipCard ? ctx.flipCard() : ""}</div>
  <div data-reveal><h2 class="display">${T("launch.rep-title", "Zi Republic is the Zibura country.")}</h2>
    <p class="lead">${T("launch.rep-text", "Anyone may apply. Apply and receive your Zi Card.")}</p>
    <p class="cta-pair" style="margin-top:32px"><a class="btn light" href="/zi-card/">${T("launch.rep-apply", "Apply for Zi Residency")}</a><a class="btn ghost-light" href="/brand/">${T("launch.rep-btn", "Read about Zi Republic")}</a></p></div>
</div></section>

<section class="section lh-wl" id="waitlist"><div class="wrap lh-narrow">
  <h2 class="display h2" data-reveal>${T("launch.wl-title", "Grab your Link.")}</h2>
  <p data-reveal>${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale. Waitlist members shop first.")}</p>
  <div class="lh-form" data-reveal>${waitlistForm("lh")}</div>
</div></section>
</main>`;
  write("index.html", layout({
    title: TR("launch.home-title", "Zibura | You're The Link"),
    description: TR("launch.home-desc", "Zibura is a lifestyle brand built around personal expression. The Link is a deep navy bag with gold links and a gold Z. Join the waitlist."),
    page: "home",
    body: home
  }));

  // ---------- The bag landing page ----------
  const price = ctx.priceText;
  const action = sale
    ? `<a class="btn" href="/product/${esc(bag.slug)}/">${T("launch.buy", "Grab your Link")}</a>`
    : `${joinBtn("")}`;
  const bagPage = `<main class="lh-bag">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-current="page">${esc(NAME)}</span></nav>
<section class="wrap lh-bag-grid">
  <div class="lh-gallery">
    <figure class="lh-g-main">${img("zi-hobo-1", T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z"), true)}</figure>
    <figure>${img("zi-hobo-2", T("launch.alt-clasp", "The gold Z on the deep navy bag"))}</figure>
    <figure>${img("zi-hobo-3", T("launch.alt-rings", "Gold links joining the strap to the bag"))}</figure>
    <figure>${img("zi-hobo-4", T("launch.alt-grain", "The pebbled finish of the deep navy bag"))}</figure>
  </div>
  <div class="lh-info">
    <p class="lh-tag">${sale ? T("launch.status-sale", "On sale now") : T("launch.status-wl", "Waitlist open")}</p>
    <h1 class="lh-title sm">${esc(NAME)}</h1>
    ${price ? `<p class="lh-price">${price}</p>` : ""}
    <p class="lh-lede">${T("bag.lede", "The Link is a deep navy shoulder bag with a soft curve, gold links and our Z at the centre.")}</p>
    <p class="lh-line">${T("bag.line", "Wherever you go, your Link goes.")}</p>
    <div class="cta-pair">${action}</div>
    <dl class="lh-dl">
      <div><dt>${T("bag.dl-colour", "Colour")}</dt><dd>${T("bag.colour", "Deep navy")}</dd></div>
      <div><dt>${T("bag.dl-material", "Finish")}</dt><dd>${T("bag.material", "Pebbled finish")}</dd></div>
      <div><dt>${T("bag.dl-hardware", "Hardware")}</dt><dd>${T("bag.hardware", "Two gold rings and a gold Z")}</dd></div>
      <div><dt>${T("bag.dl-style", "Style")}</dt><dd>${T("bag.style", "Soft, rounded shoulder bag")}</dd></div>
    </dl>
    <div class="faq lh-faq">
      <details><summary>${T("bag.q1", "When does The Link go on sale?")}</summary><p>${T("bag.a1", "The shop opens April 18, 2027. Waitlist members shop first.")}</p></details>
      <details><summary>${T("bag.q2", "How do I join the waitlist?")}</summary><p>${T("bag.a2", "Use the form on this page. It takes a minute.")}</p></details>
      <details><summary>${T("bag.q3", "Where can I read about shipping and returns?")}</summary><p>${T("bag.a3", "The")} <a href="/shipping-returns/">${T("policy.shipping-link", "Shipping and returns")}</a> ${T("bag.a3b", "page explains both.")}</p></details>
    </div>
  </div>
</section>
${sale ? "" : `<section class="section lh-wl" id="waitlist"><div class="wrap lh-narrow">
  <h2 class="display h2" data-reveal>${T("launch.wl-title", "Grab your Link.")}</h2>
  <p data-reveal>${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale.")}</p>
  <div class="lh-form" data-reveal>${waitlistForm("lb")}</div>
</div></section>`}
</main>`;
  write("bag/index.html", layout({
    title: TR("bag.meta-title", "The Link | Deep navy shoulder bag | Zibura"),
    description: TR("bag.meta-desc", "The Link is a deep navy shoulder bag with gold links and our Z. Join the Zibura waitlist to shop first."),
    page: "bag",
    body: bagPage
  }));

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
      <p class="f-big">${T("site.your-expression", "Your expression,")}<br>${T("site.your-world", "your world.")}</p>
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
