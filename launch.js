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

function install(ctx) {
  const { T, TR, esc, write, layout, photo, waitlistForm, subscribeForm, fs: _fs, dist, find, BUILD_V, sale, bag } = ctx;

  write("assets/launch.css", fs.readFileSync(find("launch.css")));

  const img = (name, alt, eager) => {
    let h = photo(name, alt);
    if (eager) h = h.replace(' loading="lazy"', ' fetchpriority="high"');
    return h;
  };
  const NAME = TR("bag.name", bag.name);
  const joinBtn = (cls) => `<a class="btn${cls ? " " + cls : ""}" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a>`;

  // ---------- Launch home ----------
  const home = `<main>
<section class="lh-hero" aria-labelledby="lh-title">
  <div class="lh-hero-copy">
    <p class="lh-tag">${T("launch.tag", "New from Zibura")}</p>
    <h1 id="lh-title" class="lh-title">${T("launch.hero-title", "You're The Link.")}</h1>
    <p class="lh-lede">${T("launch.hero-lede", "The Link is a deep navy bag with gold links and a gold Z. Join the waitlist to shop first.")}</p>
    <div class="cta-pair">${joinBtn("")}<a class="btn line" href="/bag/">${T("launch.see-bag", "See The Link")}</a></div>
  </div>
  <figure class="lh-hero-fig">${img("zi-hobo-1", T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z"), true)}</figure>
</section>

<section class="section lh-intro"><div class="wrap lh-narrow" data-reveal>
  <p class="lh-big">${T("launch.intro", "Good things happen when we link.")}</p>
  <p>${T("launch.intro-2", "Zibura is a lifestyle brand built around personal expression. Zi Republic is its country, and anyone may apply to join.")}</p>
</div></section>

<section class="section lh-details" id="details"><div class="wrap">
  <h2 class="display h2" data-reveal>${T("launch.details-title", "Take a closer look.")}</h2>
  <div class="lh-trio">
    <figure data-reveal><div class="lh-ph">${img("zi-hobo-2", T("launch.alt-clasp", "The gold Z on the deep navy bag"))}</div><figcaption><b>${T("launch.d1-h", "The gold Z")}</b><span>${T("launch.d1-t", "Our Z sits at the centre of the bag.")}</span></figcaption></figure>
    <figure data-reveal><div class="lh-ph">${img("zi-hobo-3", T("launch.alt-rings", "Gold links joining the strap to the bag"))}</div><figcaption><b>${T("launch.d2-h", "Gold links")}</b><span>${T("launch.d2-t", "Two gold rings join the handle to the bag. They are the link.")}</span></figcaption></figure>
    <figure data-reveal><div class="lh-ph">${img("zi-hobo-4", T("launch.alt-grain", "The pebbled finish of the deep navy bag"))}</div><figcaption><b>${T("launch.d3-h", "Pebbled finish")}</b><span>${T("launch.d3-t", "Fine contrast stitching follows the curved seams.")}</span></figcaption></figure>
  </div>
</div></section>

<section class="section lh-steps"><div class="wrap">
  <h2 class="display h2" data-reveal>${T("launch.how-title", "How it works")}</h2>
  <ol class="lh-ol">
    <li data-reveal><b>${T("launch.s1-h", "Join the waitlist")}</b><span>${T("launch.s1-t", "Add your name and email. It takes a minute.")}</span></li>
    <li data-reveal><b>${T("launch.s2-h", "Hear first")}</b><span>${T("launch.s2-t", "Waitlist members shop first. We email you when it opens.")}</span></li>
    <li data-reveal><b>${T("launch.s3-h", "Grab your Link")}</b><span>${T("launch.s3-t", "The shop opens April 18, 2027.")}</span></li>
  </ol>
</div></section>

<section class="section navy-band lh-republic"><div class="wrap split">
  <div data-reveal><h2 class="display h2">${T("launch.rep-title", "Zi Republic is the Zibura country.")}</h2></div>
  <div data-reveal><p class="big">${T("launch.rep-text", "Zi Republic has its own charter and calendar. Anyone may apply to join.")}</p>
    <div class="cta-pair"><a class="btn light" href="/brand/">${T("launch.rep-btn", "Read about Zi Republic")}</a><a class="btn ghost-light" href="/zi-card/">${T("launch.rep-apply", "Apply for Zi Residency")}</a></div></div>
</div></section>

<section class="section lh-wl" id="waitlist"><div class="wrap lh-narrow">
  <h2 class="display h2" data-reveal>${T("launch.wl-title", "Grab your Link.")}</h2>
  <p data-reveal>${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale.")}</p>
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

  // ---------- Launch waitlist page ----------
  const wl = `<main class="lh-wl-page">
<section class="wrap lh-wl-grid">
  <figure class="lh-wl-fig">${img("zi-hobo-1", T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z"), true)}</figure>
  <div>
    <p class="lh-tag">${T("launch.tag", "New from Zibura")}</p>
    <h1 class="lh-title sm">${T("waitlist.launch-title", "Join the waitlist.")}</h1>
    <p class="lh-lede">${T("waitlist.launch-lede", "Be first to grab your Link. Waitlist members shop first.")}</p>
    <div class="lh-form">${waitlistForm("wl")}</div>
    <p class="small">${T("waitlist.launch-note", "You can also get the Zi Memo, the Zibura newsletter, with news from Zibura and Zi Republic.")}</p>
  </div>
</section>
</main>
<script src="/assets/waitlist.js?v=${BUILD_V}" defer></script>`;
  write("waitlist/index.html", layout({
    title: TR("waitlist.launch-meta-title", "Join the Zibura waitlist | The Link"),
    description: TR("waitlist.meta-description", "Join the Zibura waitlist for first word on The Link."),
    page: "waitlist",
    body: wl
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

module.exports = { HIDDEN, SWAPS, install, chrome };
