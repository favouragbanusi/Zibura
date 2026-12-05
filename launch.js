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
      <div><dt>${T("bag.dl-material", "Finish")}</dt><dd>${T("bag.material", "Soft, fine grain")}</dd></div>
      <div><dt>${T("bag.dl-hardware", "Hardware")}</dt><dd>${T("bag.hardware", "Two gold-tone rings and our Z logo")}</dd></div>
      <div><dt>${T("bag.dl-style", "Style")}</dt><dd>${T("bag.style", "Soft, rounded shoulder bag")}</dd></div>
    </dl>`;
  const ALT_MAIN = T("launch.alt-main", "The Link, a deep navy bag with gold links and a gold Z, on a marble cafe table");
  const eager = (h) => h.replace(' loading="lazy"', "");
  const pos = (h, p, m) => h.replace("<img ", `<img style="--op:${p}${m ? ";--opm:" + m : ""}" `);
  const VIEWS = [
    ["Front", "lk-front", ALT_MAIN],
    ["Back", "lk-back", T("launch.alt-back", "The back of The Link, deep navy with a soft, fine grain")],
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

  const detail = (k, h, p, name, alt, op, zoom) => `<div class="lx-detail">
      <figure class="lx-detail-fig" data-zs${zoom ? ` style="--zc:${zoom[0]};--zo:${zoom[1]}"` : ""}>${pos(img(name, alt), op || "50% 40%")}</figure>
      <div class="lx-detail-copy" data-reveal><p class="lx-k">${k}</p><h3 class="lx-h3">${h}</h3><p class="lx-body">${p}</p></div>
    </div>`;
  const build = () => `<section class="lx-sec lx-build" id="craft"><div class="lx-wrap">
  <div class="lx-build-head" data-reveal>
    <h2 class="lx-h2">${T("launch.craft-title", "How we built The Link.")}</h2>
    <p class="lx-lede">${T("launch.craft-sub", "We started with the moment you reach out and asked what a bag should do there. It should sit softly on your shoulder and look right in every room.")}</p>
  </div>
  ${detail(T("launch.d1k", "The rings"), T("launch.d1", "Two gold-tone rings join the handle to the bag."), T("launch.d1t", "The handle folds over and passes through two gold-tone rings. They are the link, and they give the bag its name."), "lk-side", T("launch.alt-rings", "A gold-tone ring joining the handle to the deep navy bag"), "50% 50%", [2.3, "57% 31%"])}
  ${detail(T("launch.d2k", "The handle"), T("launch.d2", "Carry it in your hand or on your shoulder."), T("launch.d2t", "The handle folds over into the rings, so the bag sits softly both ways."), "lk-handle", T("launch.alt-handle", "A hand holding the folded handle of The Link"), "50% 30%")}
  ${detail(T("launch.d3k", "The finish"), T("launch.d3", "Deep navy, with soft curved seams."), T("launch.d3t", "A soft, fine grain, curved seams and fine contrast stitching. Our Z logo sits at the centre of the front in gold tone."), "lk-back", T("launch.alt-back2", "Close on the soft grain of The Link"), "50% 50%", [2.1, "52% 62%"])}
</div></section>`;

  const closeBlock = (id, share) => `<section class="lx-sec lx-close" id="waitlist"><div class="lx-wrap lx-close-in">
  <div class="lx-close-copy" data-reveal>
    <h2 class="lx-h2">${T("launch.wl-title", "Grab your Link.")}</h2>
    <p class="lx-lede">${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale. Waitlist members shop first.")}</p>
  </div>
  <div class="lx-form" data-reveal>${waitlistForm(id)}${share ? `<p class="lx-share"><span>${T("launch.share-t", "Someone came to mind?")}</span> <button type="button" data-share>${T("launch.share-b", "Send them this link")}</button></p>` : ""}</div>
</div></section>`;


  // ---------- Realistic phone with a scripted chat ----------
  const IC = {
    sig: `<svg viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>`,
    wifi: `<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1-1.1A10.2 10.2 0 0 0 8 .7 10.2 10.2 0 0 0 1 3.5l1 1.1A8.7 8.7 0 0 1 8 2.2zm0 3.4c1.4 0 2.6.5 3.6 1.4l1-1.1A7 7 0 0 0 8 4.1a7 7 0 0 0-4.6 1.8l1 1.1c1-.9 2.2-1.4 3.6-1.4zm0 3.3c.7 0 1.3.3 1.8.7L8 11.3 6.2 9.6c.5-.4 1.1-.7 1.8-.7z"/></svg>`,
    bat: `<svg viewBox="0 0 27 13" aria-hidden="true"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="19" height="9" rx="2.2" fill="currentColor"/><path d="M24.5 4.5v4c.8-.3 1.5-1.1 1.5-2s-.7-1.7-1.5-2z" fill="currentColor" opacity=".5"/></svg>`,
    back: `<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2L2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    mic: `<svg viewBox="0 0 14 20" aria-hidden="true"><rect x="4" y="1" width="6" height="11" rx="3" fill="currentColor"/><path d="M1.5 9.5a5.5 5.5 0 0 0 11 0M7 15v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
    up: `<svg viewBox="0 0 14 16" aria-hidden="true"><path d="M7 14V2M2 7l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    plus: `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    person: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15" r="7.5" fill="#fff" opacity=".92"/><path d="M5 40c1-9 7-14 15-14s14 5 15 14z" fill="#fff" opacity=".92"/></svg>`
  };
  // msgs: [{ f: "me" | "them", at: ms, t: text, html: card markup, cls }]
  const phone = (o) => {
    const group = !!o.group;
    const av = group
      ? `<span class="rp-av grp" aria-hidden="true"><i>${IC.person}</i><i>${IC.person}</i><i>${IC.person}</i></span>`
      : `<span class="rp-av" aria-hidden="true">${IC.person}</span>`;
    const items = o.msgs.map((m) => m.html
      ? `<div class="m ${m.f} card${m.cls ? " " + m.cls : ""}" data-at="${m.at}">${m.html}</div>`
      : `<p class="m ${m.f}" data-at="${m.at}">${m.t}</p>`).join("");
    return `<div class="rp${o.cls ? " " + o.cls : ""}" data-chat data-start="${o.start || 0}"${o.tilt === false ? "" : ' data-tilt'}>
  <span class="rp-key k1" aria-hidden="true"></span><span class="rp-key k2" aria-hidden="true"></span><span class="rp-key k3" aria-hidden="true"></span><span class="rp-key k4" aria-hidden="true"></span>
  <div class="rp-frame"><div class="rp-screen">
    <div class="rp-status" aria-hidden="true"><b>9:41</b><span class="rp-island"></span><span class="rp-sys">${IC.sig}${IC.wifi}${IC.bat}</span></div>
    <div class="rp-head"><span class="rp-back" aria-hidden="true">${IC.back}</span>${av}<span class="rp-who"><b>${o.name}</b><small>${o.sub}</small></span></div>
    <div class="rp-thread" aria-label="${esc(TR("launch.chat-aria", "Sample conversation"))}"><p class="rp-day">${T("launch.chat-day", "Today 6:42 PM")}</p>${items}<p class="rp-typing" aria-hidden="true"><i></i><i></i><i></i></p></div>
    <div class="rp-input" aria-hidden="true"><span class="rp-plus">${IC.plus}</span><span class="rp-field"><em class="rp-ph">${T("launch.chat-ph", "Message")}</em><em class="rp-txt"></em><span class="rp-mic">${IC.mic}</span><span class="rp-send">${IC.up}</span></span></div>
    <span class="rp-home" aria-hidden="true"></span>
    ${o.flash ? '<span class="gc-flash" aria-hidden="true"></span>' : ""}
  </div></div>
</div>`;
  };
  const FLAGS = {
    ng: `<rect width="60" height="40" fill="#fff"/><rect width="20" height="40" fill="#008751"/><rect x="40" width="20" height="40" fill="#008751"/>`,
    gb: `<rect width="60" height="40" fill="#012169"/><path d="M0 0L60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0L60 40M60 0L0 40" stroke="#c8102e" stroke-width="3"/><path d="M30 0V40M0 20H60" stroke="#fff" stroke-width="13"/><path d="M30 0V40M0 20H60" stroke="#c8102e" stroke-width="7"/>`,
    qa: `<rect width="60" height="40" fill="#8a1538"/><path d="M0 0H18L24 2.2L18 4.4L24 6.7L18 8.9L24 11.1L18 13.3L24 15.6L18 17.8L24 20L18 22.2L24 24.4L18 26.7L24 28.9L18 31.1L24 33.3L18 35.6L24 37.8L18 40H0Z" fill="#fff"/>`,
    ca: `<rect width="60" height="40" fill="#fff"/><rect width="15" height="40" fill="#d52b1e"/><rect x="45" width="15" height="40" fill="#d52b1e"/><path d="M30 7l2.6 5.2 3.4-1.6-1.2 7.2 4.4-3.4-.8 3.6 3 .8-7 6 .8 3.2-5-.8V34h-1.4v-4.4l-5 .8.8-3.2-7-6 3-.8-.8-3.6 4.4 3.4-1.2-7.2 3.4 1.6z" fill="#d52b1e"/>`,
    fr: `<rect width="60" height="40" fill="#fff"/><rect width="20" height="40" fill="#0055a4"/><rect x="40" width="20" height="40" fill="#ef4135"/>`,
    gh: `<rect width="60" height="13.4" fill="#ce1126"/><rect y="13.3" width="60" height="13.4" fill="#fcd116"/><rect y="26.6" width="60" height="13.4" fill="#006b3f"/><path d="M30 14.6l1.9 5.6h5.8l-4.7 3.4 1.8 5.5-4.8-3.4-4.8 3.4 1.8-5.5-4.7-3.4h5.8z" fill="#111"/>`,
    jp: `<rect width="60" height="40" fill="#fff"/><circle cx="30" cy="20" r="11" fill="#bc002d"/>`
  };
  const flag = (k, cls) => `<svg class="${cls || "fg"}" viewBox="0 0 60 40" aria-hidden="true">${FLAGS[k]}</svg>`;
  const SAMPLES = [
    ["Lagos", "ng", "Greetings from", "Came for dinner. Left with weekend plans."],
    ["London", "gb", "Hello from", "Asked for directions. Got a café recommendation too."],
    ["Doha", "qa", "Linked in", "New city, first saved number."],
    ["Toronto", "ca", "Weekend in", "Same Link, new skyline. Met up with the whole group chat."],
    ["Accra", "gh", "Sunshine from", "Every market stall had a story. The Link got compliments all week."],
    ["Paris", "fr", "Bonjour from", "Wandered for hours. The Link carried everything."]
  ];
  const postcards = (all) => `<div class="lx-cards" data-cards data-draw>${SAMPLES.slice(0, all ? 6 : 3).map((c, i) => {
    const id = "pcs" + i;
    const front = `<svg class="pc-art" viewBox="0 0 300 200" aria-hidden="true">
      <defs><pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#fff"/><rect width="7" height="14" fill="#14214d"/><rect x="7" width="3.5" height="14" fill="#f0b04a"/></pattern></defs>
      <rect width="300" height="200" fill="url(#${id})"/>
      <rect x="9" y="9" width="282" height="182" rx="3" fill="#eef3fb"/>
      <g class="pc-dots" fill="#14214d" opacity=".13">${Array.from({ length: 11 }, (_, r) => Array.from({ length: 20 }, (_, q) => `<circle cx="${22 + q * 13.5}" cy="${110 + r * 7.2}" r="1.1"/>`).join("")).join("")}</g>
      <path class="pc-route" d="M32 168Q120 92 236 150" fill="none" stroke="#14214d" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/>
      <circle cx="32" cy="168" r="3.6" fill="#14214d"/><circle cx="236" cy="150" r="5.5" fill="#f0b04a" stroke="#14214d" stroke-width="2"/>
      <text x="32" y="184" class="pc-sm">Calgary</text>
      <text x="236" y="170" class="pc-sm" text-anchor="middle">${c[0]}</text>
      <text x="30" y="40" class="pc-kick">${T("launch.pc-k" + (i + 1), c[2])}</text>
      <text x="28" y="86" class="pc-city">${T("launch.pc-front" + (i + 1), c[0])}</text>
      <g transform="translate(222 22)"><rect width="56" height="70" fill="#fff" stroke="#eef3fb" stroke-width="5" stroke-dasharray="0 6" stroke-linecap="round"/><rect x="5" y="5" width="46" height="60" fill="#fff"/><svg x="8" y="9" width="40" height="27" viewBox="0 0 60 40">${FLAGS[c[1]]}</svg><rect x="8" y="9" width="40" height="27" fill="none" stroke="#14214d" stroke-opacity=".25"/><text x="28" y="50" class="pc-st" text-anchor="middle">1 Link</text><text x="28" y="59" class="pc-st2" text-anchor="middle">Zibura</text></g>
      <g class="pc-mark" transform="translate(214 84) rotate(-12)" fill="none" stroke="#14214d" stroke-opacity=".5" stroke-width="1.3"><circle r="17"/><circle r="14" stroke-opacity=".5"/><text y="3.5" class="pc-pm" text-anchor="middle" fill="#14214d" stroke="none">Linked</text></g>
    </svg>`;
    return `<button type="button" class="pc" aria-pressed="false" aria-label="${esc(T("launch.pc-front" + (i + 1), c[0]))}. ${esc(TR("launch.pc-flip", "Tap to flip the postcard"))}"><span class="pc-in"><span class="pc-f">${front}</span><span class="pc-b"><span class="pc-stamp" aria-hidden="true">${flag(c[1])}</span><span class="pc-msg">${T("launch.pc-back" + (i + 1), c[3])}</span><span class="pc-lines" aria-hidden="true"><i></i><i></i><i></i></span></span></span></button>`;
  }).join("")}</div>`;
  const flagRibbon = () => `<div class="lx-flags" aria-hidden="true"><div class="lx-flags-in">${[0, 1].map(() => SAMPLES.map(c => `<span>${flag(c[1])}<b>${c[0]}</b></span>`).join("")).join("")}</div></div>`;

  // ---------- Launch home: three date phases ----------
  // Phase 1 (March 1 to 7, 2027): bLink teaser, bag hidden. Phase 2 (March 8 to 14): Love at first link, bag shown.
  // Phase 3 (March 15 to April 17): the full homepage. assets/phase.js picks the phase from the visitor's date. Add ?phase=teaser, ?phase=love or ?phase=full to any home URL to preview a phase.
  const pph = (id, label, note, cls) => `<div class="lx-ph${cls ? " " + cls : ""}" role="img" aria-label="${esc(label)}"><b>${esc(label)}</b><em>${esc(note)}</em></div>`;
  const tbc = (label, cls, href) => `<a class="btn${cls ? " " + cls : ""}" href="${href}">${label}</a>`;
  const filmFile = fs.existsSync(path.join(__dirname, "link-film.mp4")) ? "link-film.mp4" : null;
  if (filmFile) write("assets/media/" + filmFile, fs.readFileSync(path.join(__dirname, filmFile)));

  const mediaSrc = (n) => ((img(n, "").match(/src="([^"]+)"/) || [])[1] || "");
  const loader = `<div class="ld" data-loader aria-hidden="true">
  <div class="tz">
    <div class="tz-eye">
      <svg class="tz-svg" viewBox="0 0 1000 500" focusable="false">
        <defs>
          <radialGradient id="tz-skin" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5b3725"/><stop offset=".5" stop-color="#3f2518" stop-opacity=".9"/><stop offset="1" stop-color="#111c44" stop-opacity="0"/></radialGradient>
          <linearGradient id="tz-sclera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9aea3"/><stop offset=".3" stop-color="#efe8df"/><stop offset=".75" stop-color="#f4eee6"/><stop offset="1" stop-color="#d9cdc1"/></linearGradient>
          <linearGradient id="tz-edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a3b32" stop-opacity=".55"/><stop offset=".16" stop-color="#7a3b32" stop-opacity="0"/><stop offset=".86" stop-color="#2b1a14" stop-opacity="0"/><stop offset="1" stop-color="#2b1a14" stop-opacity=".45"/></linearGradient>
          <linearGradient id="tz-shadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0d08" stop-opacity=".62"/><stop offset=".5" stop-color="#1a0d08" stop-opacity="0"/></linearGradient>
          <radialGradient id="tz-iris" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3a1f10"/><stop offset=".45" stop-color="#6b3a1a"/><stop offset=".8" stop-color="#2c170b"/><stop offset="1" stop-color="#120a05"/></radialGradient>
          <radialGradient id="tz-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2c4"/><stop offset=".45" stop-color="#f0b04a"/><stop offset="1" stop-color="#8f5a14"/></radialGradient>
          <clipPath id="tz-open"><path d="M120 262C300 342 700 342 880 238C700 342 300 342 120 262Z"/></clipPath>
          <clipPath id="tz-cut"><circle cx="500" cy="216" r="112"/></clipPath>
        </defs>
        <ellipse cx="500" cy="262" rx="640" ry="360" fill="url(#tz-skin)"/>
        <g clip-path="url(#tz-open)">
          <rect x="0" y="0" width="1000" height="500" fill="url(#tz-sclera)"/>
          <rect x="0" y="0" width="1000" height="500" fill="url(#tz-edge)"/>
          <path d="M120 262C150 238 178 244 196 262C176 286 146 286 120 262Z" fill="#b8665a" opacity=".75"/>
          <g class="tz-gaze">
            <circle cx="500" cy="216" r="112" fill="url(#tz-iris)"/>
            <g class="tz-stria"></g>
            <circle class="tz-pupil" cx="500" cy="216" r="46" fill="#05070f"/>
            <circle class="tz-glowc" cx="500" cy="216" r="112" fill="url(#tz-glow)"/>
            <g clip-path="url(#tz-cut)"><image class="tz-img-rings" href="${mediaSrc("lk-rings")}" x="330" y="-300" width="1000" height="1000" preserveAspectRatio="xMidYMid slice"/></g>
            <g clip-path="url(#tz-cut)"><image class="tz-img-z" href="${mediaSrc("lk-front")}" x="120" y="-380" width="760" height="760" preserveAspectRatio="xMidYMid slice"/></g>
            <circle cx="500" cy="216" r="105" fill="none" stroke="#0a0503" stroke-width="16" opacity=".8"/>
            <circle cx="462" cy="172" r="17" fill="#fff" opacity=".92"/>
            <circle cx="548" cy="262" r="8" fill="#fff" opacity=".6"/>
          </g>
          <rect x="0" y="0" width="1000" height="500" fill="url(#tz-shadow)"/>
        </g>
        <path class="tz-crease" fill="none" stroke="#1d0f09" stroke-width="3" stroke-linecap="round"/>
        <path class="tz-low" fill="none" stroke="#2a1710" stroke-width="3" stroke-linecap="round" opacity=".7"/>
        <g class="tz-lashes-low" fill="#0b0f22" opacity=".75"></g>
        <path class="tz-top" fill="none" stroke="#0b0f22" stroke-width="9" stroke-linecap="round"/>
        <g class="tz-lashes" fill="#0b0f22"></g>
      </svg>
    </div>
    <p class="ld-word">${T("launch.tz-h", "bLink.")}</p>
    <button type="button" class="tz-sound" data-sound aria-pressed="false"><span>${T("launch.sound-off", "Sound off")}</span></button>
  </div>
</div>`;

  const fl = (cls, name, par) => `<figure class="lx-fl ${cls}" data-parallax="${par}" aria-hidden="true"><div class="lx-fl-in">${photo(name, "")}</div></figure>`;
  const MOMENTS = [
    ["lk-walk", "50% 78%", "74% 50%", T("launch.m1", "Off to meet my people."), T("launch.alt-walk", "A woman walking down the street with The Link in her hand"), 1],
    ["lk-shoulder", "50% 12%", "70% 50%", T("launch.m2", "Come on, we’re late."), T("launch.alt-shoulder", "A woman looking back over her shoulder, holding The Link by its handle"), 1],
    ["lk-seated", "50% 32%", "28% 55%", T("launch.m3", "Coffee first, then the plan."), T("launch.alt-seated", "A woman at a cafe table with The Link on the chair beside her"), 1],
    ["lk-cover", "50% 46%", "66% 50%", T("launch.m4", "Tell me everything."), T("launch.alt-cover", "A woman at a cafe table with The Link beside her, resting her chin on her hand")],
    ["lk-hero", "50% 60%", "50% 60%", T("launch.m5", "Pass me my Link."), ALT_MAIN, 1]
  ];
  const moments = `<section class="hscroll" data-hscroll aria-label="${esc(TR("launch.moments-label", "The Link, in the day"))}">
  <div class="hs-pin">
    <div class="wrap hs-head"><h2>${T("launch.moments-title", "Meet The Link.")}</h2></div>
    <div class="hs-track">
      ${MOMENTS.map((m) => `<figure class="hs-card${m[5] ? " up r" : ""}">${pos(eager(img(m[0], m[4])), m[1], m[2])}<figcaption>${m[3]}</figcaption></figure>`).join("\n      ")}
      <a class="hs-end" href="/bag/"><span>${T("launch.i-btn", "See The Link")}</span></a>
    </div>
    <div class="hs-bar" aria-hidden="true"><i></i></div>
  </div>
</section>`;

  const posterFile = fs.existsSync(path.join(__dirname, "link-film-poster.jpg")) ? "link-film-poster.jpg" : null;
  if (posterFile) write("assets/media/" + posterFile, fs.readFileSync(path.join(__dirname, posterFile)));

  const kin = (s) => s.split(" ").map((w) => `<span class="kw">${Array.from(w).map((c) => `<span class="kl" aria-hidden="true">${esc(c)}</span>`).join("")}</span>`).join(" ");
  const H1 = T("launch.h1", "Everybody needs a link.");
  const MQ = [T("launch.mq1", "Everybody needs a link"), T("launch.mq2", "Don’t blink"), T("launch.mq3", "Get the link")];
  const mqSet = MQ.map((t) => `<span>${t}</span><i></i>`).join("");
  const story = `<section class="lx-story" data-story aria-labelledby="lx-title">
  <div class="st-pin" data-b="0">
    <div class="st-glow" aria-hidden="true"></div>
    <div class="st-stage" aria-hidden="true">
      <figure class="st-card c1" style="--d:.5">${pos(eager(img("lk-seated", "")), "44% 36%")}</figure>
      <figure class="st-card c2" style="--d:1">${pos(eager(img("lk-walk", "")), "50% 40%")}</figure>
      <figure class="st-card c3" style="--d:.75">${pos(img("lk-shoulder", ""), "54% 24%")}</figure>
      <figure class="st-card c4" style="--d:.45">${pos(img("lk-hero", ""), "50% 62%")}</figure>
    </div>
    <svg class="st-rings" viewBox="0 0 400 200" aria-hidden="true" focusable="false"><path class="ln" pathLength="1" d="M44 110C150 20 250 200 356 90"/><circle class="da" cx="44" cy="110" r="11"/><circle class="db" cx="356" cy="90" r="11"/></svg>
    <div class="st-copy">
      <h1 id="lx-title" class="st-h1" aria-label="${esc(H1)}">${kin(H1)}</h1>
      <p class="st-sub lx-it">${T("launch.h1-sub", "Don’t blink. Get the link.")}</p>
      <div class="st-cta">${joinBtn("light")}<a class="btn ghost-light" href="/bag/">${T("launch.b-btn", "See The Link")}</a></div>
    </div>
    <div class="st-beats">
      <p class="st-beat" data-i="1">${T("launch.s1", "Some days we’re looking for one.")}</p>
      <p class="st-beat" data-i="2">${T("launch.s2", "Some days we get to be one.")}</p>
      <p class="st-beat" data-i="3">${T("launch.s3", "Something’s linking.")}</p>
      <div class="st-beat last" data-i="4"><p>${T("launch.s4", "Get the link.")}</p><p class="st-sub lx-it">${T("launch.s4-sub", "Waitlist members shop first.")}</p><div class="st-cta">${joinBtn("light")}<a class="btn ghost-light" href="/bag/">${T("launch.b-btn", "See The Link")}</a></div></div>
    </div>
    <div class="st-mq" aria-hidden="true"><div class="st-mq-in">${mqSet}${mqSet}${mqSet}${mqSet}</div></div>
    <p class="st-cue" aria-hidden="true">${T("launch.scroll", "Scroll")}</p>
  </div>
</section>`;
  const full = `<div data-phase-show="full">
${story}

<section class="lx-seq lx-carry" data-seq aria-label="${esc(TR("launch.bag-label", "The bag"))}">
  <div class="lx-seq-pin lx-carry-pin">
    <div class="lx-wrap lx-carry-in">
      <div class="lx-carry-copy">
        <h2 class="lx-h1 sm" data-seq-item>${T("launch.b-h", "Shoulder or hand.")}</h2>
        <p class="lx-lede" data-seq-item>${T("launch.b-line", "The handle folds over the rings, so The Link sits softly both ways.")}</p>
        <div data-seq-item><a class="btn" href="/bag/">${T("launch.b-btn", "See The Link")}</a></div>
      </div>
      <div class="lx-carry-stage" data-seq-swap>
        <figure class="on">${pos(img("lk-walk", T("launch.alt-walk", "A woman walking down the street with The Link in her hand")), "50% 38%")}</figure>
        <figure>${pos(img("lk-handle", T("launch.alt-handle", "A hand holding the folded handle of The Link")), "50% 30%")}</figure>
      </div>
    </div>
  </div>
</section>

${moments}
<section class="lx-sec lx-who" aria-labelledby="who-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="who-h" class="lx-h2">${T("launch.w-h", "Who’s your link?")}</h2>
    <p class="lx-lede">${T("launch.w-line", "Someone came to mind? Send them this link.")}</p>
    ${tbc(T("launch.w-btn", "Tag your link"), "", "/tag/")}
  </div>
  <div class="duo" data-draw>
    <div class="ph pa" data-parallax="0.05">${phone({ name: T("launch.chat-mine", "My link"), sub: T("launch.chat-active", "Active now"), start: 400, msgs: [
      { f: "me", at: 700, t: T("launch.chat-1", "Saw this and thought of you.") },
      { f: "me", at: 2300, html: `${img("lk-front", "")}<span>${T("launch.chat-card", "The Link")}</span>`},
      { f: "them", at: 5200, t: T("launch.chat-2", "Link up?") },
      { f: "me", at: 6900, t: T("launch.chat-3", "I’m in.") }
    ] })}</div>
    <svg class="lx-wire" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 28 C 45 28, 55 74, 100 74" vector-effect="non-scaling-stroke"/></svg>
    <div class="ph pb" data-parallax="-0.05">${phone({ name: T("launch.chat-mine", "My link"), sub: T("launch.chat-active", "Active now"), start: 400, msgs: [
      { f: "them", at: 1900, t: T("launch.chat-1", "Saw this and thought of you.") },
      { f: "them", at: 3400, html: `${img("lk-front", "")}<span>${T("launch.chat-card", "The Link")}</span>`},
      { f: "me", at: 5200, t: T("launch.chat-2", "Link up?") },
      { f: "them", at: 6900, t: T("launch.chat-3", "I’m in.") }
    ] })}</div>
  </div>
  <p class="lx-sample"><span class="pc-tag">${T("launch.sample", "Sample")}</span></p>
</div></section>

<section class="lx-sec lx-quiz-sec" aria-labelledby="q-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="q-h" class="lx-h2">${T("launch.q-h", "Which link are you?")}</h2>
    <p class="lx-lede">${T("launch.q-line", "Pick the one that sounds like you.")}</p>
  </div>
  <div class="lx-quiz" data-quiz data-draw tabindex="0" aria-label="${esc(TR("launch.q-label", "Quiz cards, swipe sideways"))}">
    <article class="qc qa" data-tilt>
      <svg class="qi" viewBox="0 0 400 250" role="img" aria-label="${esc(TR("launch.q-alt-a", "A calendar with one evening circled in gold, and a chat saying Saturday is booked"))}">
        <rect x="34" y="30" width="236" height="196" rx="20" fill="#fff" stroke="#111c44" stroke-width="2.5"/>
        <path d="M34 50a20 20 0 0 1 20-20h196a20 20 0 0 1 20 20v28H34z" fill="#111c44"/>
        <text x="56" y="62" fill="#fff" font-size="17" font-family="Bricolage Grotesque, Helvetica, Arial, sans-serif">Saturday</text>
        ${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => `<circle class="dot" style="--i:${r * 5 + c}" cx="${66 + c * 44}" cy="${112 + r * 40}" r="6" fill="#bcd3ee"/>`).join("")).join("")}
        <circle class="sel" cx="198" cy="152" r="20" fill="none" stroke="#e8b95a" stroke-width="5" pathLength="1"/>
        <path class="tick" d="M188 153l7 7 13-15" fill="none" stroke="#111c44" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
        <g class="bub" style="--i:0"><rect x="278" y="40" width="112" height="40" rx="20" fill="#d2eaff"/><text x="334" y="66" text-anchor="middle" fill="#111c44" font-size="15" font-family="Public Sans, Helvetica, Arial, sans-serif">${T("launch.q-a-ask", "Saturday?")}</text></g>
        <g class="bub" style="--i:1"><rect x="208" y="188" width="164" height="42" rx="21" fill="#111c44"/><text x="290" y="215" text-anchor="middle" fill="#fff" font-size="16" font-family="Public Sans, Helvetica, Arial, sans-serif">${T("launch.q-a-note", "7pm. Booked.")}</text></g>
      </svg>
      <p class="lx-h3">${T("launch.q-a", "The one with the plan.")}</p>
    </article>
    <article class="qc qb" data-tilt>
      <svg class="qi" viewBox="0 0 400 250" role="img" aria-label="${esc(TR("launch.q-alt-b", "A group chat with quick replies and a typing bubble"))}">
        <g class="bb" style="--i:0"><rect x="30" y="26" width="150" height="46" rx="23" fill="#d2eaff"/><text x="105" y="55" text-anchor="middle" fill="#111c44" font-size="17" font-family="Public Sans, Helvetica, Arial, sans-serif">${T("launch.q-b-1", "Dinner?")}</text></g>
        <g class="bb" style="--i:1"><rect x="210" y="92" width="160" height="46" rx="23" fill="#fff"/><text x="290" y="121" text-anchor="middle" fill="#111c44" font-size="17" font-family="Public Sans, Helvetica, Arial, sans-serif">${T("launch.q-b-2", "I’m in.")}</text></g>
        <g class="bb" style="--i:2"><rect x="30" y="158" width="176" height="46" rx="23" fill="#d2eaff"/><text x="118" y="187" text-anchor="middle" fill="#111c44" font-size="17" font-family="Public Sans, Helvetica, Arial, sans-serif">${T("launch.q-b-3", "Say less.")}</text></g>
        <g class="bb" style="--i:3"><rect x="240" y="166" width="110" height="46" rx="23" fill="#fff"/><circle class="td" style="--i:0" cx="272" cy="189" r="5" fill="#111c44"/><circle class="td" style="--i:1" cx="295" cy="189" r="5" fill="#111c44"/><circle class="td" style="--i:2" cx="318" cy="189" r="5" fill="#111c44"/></g>
      </svg>
      <p class="lx-h3">${T("launch.q-b", "The one who’s always down.")}</p>
    </article>
  </div>
  <div class="lx-actions" data-reveal>${tbc(T("launch.q-btn", "Find my link"), "", "/quiz/")}</div>
</div></section>

<section class="lx-sec lx-how" aria-labelledby="h-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="h-h" class="lx-h2">${T("launch.h-h", "How We Linked")}</h2>
    <p class="lx-lede">${T("launch.h-line", "So, how did you link? Who asked, and who said yes?")}</p>
    ${tbc(T("launch.h-btn", "Tell us how you linked"), "light", "/how-we-linked/")}
  </div>
  <div class="vid" data-video>
    <p class="vid-bub two msg me" aria-hidden="true">${T("launch.chat-3", "I’m in.")}</p>
    <div class="vid-frame" data-tilt="soft">
      ${filmFile ? `<video muted loop playsinline preload="metadata" ${posterFile ? `poster="/assets/media/${posterFile}"` : ""} aria-label="${esc(TR("launch.vid-label", "The Link film"))}"><source src="/assets/media/${filmFile}" type="video/mp4"></video>` : ""}
      <button type="button" class="vid-play"><i aria-hidden="true"></i><span>${T("launch.vid-play", "Play with sound")}</span></button>
    </div>
    <p class="vid-bub msg them" aria-hidden="true">${T("launch.chat-2", "Link up?")}</p>
  </div>
</div></section>

<section class="lx-sec lx-city" aria-labelledby="c-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="c-h" class="lx-h2">${T("launch.c-h", "New city, new links.")}</h2>
    <p class="lx-lede">${T("launch.c-line", "Wherever you go, your Link goes. Send us a postcard from where you are.")}</p>
    <a class="btn" href="/postcards/">${T("launch.c-btn", "Send a postcard")}</a>
  </div>
  ${flagRibbon()}
  ${postcards()}
</div></section>

<section class="lx-sec lx-party" aria-labelledby="p-h"><div class="lx-wrap lx-party-in">
  <div class="lx-party-copy" data-reveal>
    <h2 id="p-h" class="lx-h2">${T("launch.p-h", "Link up, dress up.")}</h2>
    <p class="lx-lede">${T("launch.p-line", "The group chat is ready. Come outside.")}</p>
    <button type="button" class="btn" data-share>${T("launch.p-btn", "Send it to the group chat")}</button>
  </div>
  <div class="gc" data-draw>
    <div class="gc-phone">${phone({ group: true, name: T("launch.gc-name", "The group chat"), sub: T("launch.gc-sub", "4 people"), flash: true, start: 300, msgs: [
      { f: "them", at: 800, t: T("launch.gc-1", "Saturday?") },
      { f: "them", at: 2700, t: T("launch.gc-2", "What are we wearing?") },
      { f: "me", at: 4400, t: T("launch.gc-3", "Navy and gold.") },
      { f: "them", at: 6000, t: T("launch.gc-4", "I’m in.") },
      { f: "me", at: 8000, cls: "photo", html: pos(img("lk-walk", ""), "50% 30%") },
      { f: "me", at: 9800, t: T("launch.gc-5", "Outside in 10.") }
    ] })}</div>
    <p class="lx-sample"><span class="pc-tag">${T("launch.sample", "Sample")}</span></p>
  </div>
</div></section>

<section class="lx-sec lx-grab" id="waitlist" aria-labelledby="g-h"><div class="lx-wrap lx-grab-in">
  <div data-reveal><h2 id="g-h" class="lx-h2">${T("launch.g-h", "Grab your Link.")}</h2>
  <p class="lx-lede">${T("launch.g-line", "The shop opens April 18, 2027, and the waitlist gets first pick.")}</p></div>
  <div class="lx-grab-side" data-reveal>${count("lx-count")}${joinBtn("")}</div>
</div></section>

<section class="navy-band lx-moment lx-sign" data-liquid>${fl("c", "lk-t2", "0.16")}${fl("d", "lk-t8", "-0.12")}<canvas class="st-liquid" aria-hidden="true"></canvas><div class="lx-wrap" data-reveal>
  <p class="lx-h1 sign-h" data-kinetic="scroll" aria-label="${esc(TR("launch.statement", "Good things happen when we link."))}">${kin(TR("launch.statement", "Good things happen when we link."))}</p>
</div></section>
</div>`;

  const home = `<main class="lx">
<svg class="st-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><filter id="st-goo" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/></filter></defs></svg>
${loader}
${full}
</main>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`;

  write("index.html", layout({
    title: TR("launch.home-title", "Zibura | You're The Link"),
    description: TR("launch.home-desc", "Zibura is a lifestyle brand built around personal expression. The Link is a deep navy bag with gold links and a gold Z. Join the waitlist."),
    page: "home",
    body: home
  }));

  // ---------- Postcard page ----------
  const pcForm = `<form class="lx-pcform" data-postcard novalidate>
    <div class="lx-field"><label for="pc-photo">${T("launch.pf-photo", "Add your photo")}</label><input id="pc-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></div>
    <div class="lx-field"><label for="pc-where">${T("launch.pf-where", "Where are you?")}</label><input id="pc-where" name="where" type="text" maxlength="80" autocomplete="off" required></div>
    <div class="lx-field"><label for="pc-story">${T("launch.pf-story", "What’s the story?")}</label><textarea id="pc-story" name="story" rows="4" maxlength="400" required></textarea></div>
    <div class="lx-field"><label for="pc-sign">${T("launch.pf-sign", "Sign your postcard")}</label><input id="pc-sign" name="sign" type="text" maxlength="60" autocomplete="name" required></div>
    <label class="lx-check"><input type="checkbox" name="consent" required><span>${T("launch.pf-consent", "I took this photo or have permission to share it. Everyone in it is happy for Zibura to feature it.")}</span></label>
    <input class="lx-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="lx-err" role="alert" hidden></p>
    <button class="btn" type="submit">${T("launch.pf-btn", "Send my postcard")}</button>
    <p class="lx-ok" role="status" hidden>${T("launch.pf-ok", "Postcard received. Keep an eye on the wall.")}</p>
  </form>`;
  const pcPage = `<main class="lx lx-pcpage">
<div class="lx-wrap">${ctx.crumbs([["Home", "/"], [T("launch.c-h", "New city, new links.")]])}</div>
<section class="lx-sec lx-wrap lx-pc-grid">
  <div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.c-h", "New city, new links."))}</h1><p class="lx-lede">${T("launch.pf-line", "Show us where you are. Your postcard could be featured here.")}</p></div>
  ${pcForm}
</section>
<section class="lx-sec lx-wrap lx-city">${postcards(true)}</section>
</main>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`;
  write("postcards/index.html", layout({
    title: TR("launch.pc-title", "Send a postcard | Zibura"),
    description: TR("launch.pc-desc", "Show us where you are. Your postcard could be featured on the Zibura wall."),
    page: "postcards",
    body: pcPage
  }));
  write("assets/phase.js", fs.readFileSync(find("phase.js")));

  // ---------- The four pages behind the section buttons ----------
  const shell = (slug, title, desc, crumbLabel, inner) => write(slug + "/index.html", layout({
    title: TR("launch." + slug + "-title", title + " | Zibura"),
    description: desc,
    page: slug,
    body: `<main class="lx lx-pcpage">
<div class="lx-wrap">${ctx.crumbs([["Home", "/"], [crumbLabel]])}</div>
<section class="lx-sec lx-wrap lx-pc-grid">${inner}</section>
</main>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`
  }));
  const field = (id, label, type, extra) => `<div class="lx-field"><label for="${id}">${label}</label><input id="${id}" name="${id.replace(/^f-/, "")}" type="${type}" ${extra || ""} required></div>`;
  const subForm = (kind, fields, consent, btn, okText) => `<form class="lx-pcform" data-submit="${kind}" novalidate>
    ${fields}
    ${consent ? `<label class="lx-check"><input type="checkbox" name="consent" required><span>${consent}</span></label>` : ""}
    <input class="lx-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="btn" type="submit">${btn}</button>
    <p class="lx-ok" role="status" hidden>${okText}</p>
  </form>`;

  shell("tag", "Who’s your link?", "Someone came to mind? Send them this link.", T("launch.w-h", "Who’s your link?"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.w-h", "Who’s your link?"))}</h1><p class="lx-lede">${T("launch.w-line", "Someone came to mind? Send them this link.")}</p><div class="lx-art" data-reveal>${phone({ name: T("launch.chat-mine", "My link"), sub: T("launch.chat-active", "Active now"), start: 500, cls: "rp-page", msgs: [
      { f: "me", at: 800, t: T("launch.chat-1", "Saw this and thought of you.") },
      { f: "me", at: 2400, html: `${img("lk-front", "")}<span>${T("launch.chat-card", "The Link")}</span>` },
      { f: "them", at: 4800, t: T("launch.chat-2", "Link up?") },
      { f: "me", at: 6400, t: T("launch.chat-3", "I’m in.") }
    ] })}</div></div>
    <div class="lx-pcform lx-tagbox"><p class="lx-h3">${T("launch.tag-box", "Good things happen when we link.")}</p><button type="button" class="btn" data-share>${T("launch.share-b", "Send them this link")}</button></div>`);

  shell("quiz", "Which link are you?", "Pick the one that sounds like you.", T("launch.q-h", "Which link are you?"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.q-h", "Which link are you?"))}</h1><p class="lx-lede">${T("launch.q-line", "Pick the one that sounds like you.")}</p><div class="lx-art" data-reveal>${phone({ name: T("launch.chat-mine", "My link"), sub: T("launch.chat-active", "Active now"), start: 500, cls: "rp-page", msgs: [
      { f: "them", at: 800, t: T("launch.qz-1", "Quick one. Which link are you?") },
      { f: "them", at: 2800, t: T("launch.qz-2", "The one with the plan, or the one who’s always down?") },
      { f: "me", at: 4800, t: T("launch.qz-3", "The plan. Saturday, 7pm.") },
      { f: "them", at: 6600, t: T("launch.qz-4", "Booked.") }
    ] })}</div></div>
    <div class="lx-pcform" data-pick>
      <div class="lx-picks"><button type="button" class="lx-pick" data-pick-btn="0">${T("launch.q-a", "The one with the plan.")}</button><button type="button" class="lx-pick alt" data-pick-btn="1">${T("launch.q-b", "The one who’s always down.")}</button></div>
      <div class="lx-result" data-result="0" hidden><p class="lx-h3">${T("launch.q-ra", "You’re the one with the plan.")}</p><button type="button" class="btn" data-share>${T("launch.share-b", "Send them this link")}</button></div>
      <div class="lx-result" data-result="1" hidden><p class="lx-h3">${T("launch.q-rb", "You’re the one who’s always down.")}</p><button type="button" class="btn" data-share>${T("launch.share-b", "Send them this link")}</button></div>
    </div>`);

  shell("how-we-linked", "How We Linked", "So, how did you link? Who asked, and who said yes?", T("launch.h-h", "How We Linked"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.h-h", "How We Linked"))}</h1><p class="lx-lede">${T("launch.h-line", "So, how did you link? Who asked, and who said yes?")}</p><div class="lx-art" data-reveal>${phone({ name: T("launch.chat-mine", "My link"), sub: T("launch.chat-active", "Active now"), start: 500, cls: "rp-page", msgs: [
      { f: "them", at: 800, t: T("launch.hw-1", "How did we link again?") },
      { f: "me", at: 2600, t: T("launch.hw-2", "You asked.") },
      { f: "them", at: 4200, t: T("launch.hw-3", "And you said yes.") },
      { f: "me", at: 5800, t: T("launch.hw-4", "Best yes.") }
    ] })}</div></div>
    ${subForm("story", field("f-name", T("launch.hf-name", "Your name"), "text", 'maxlength="60" autocomplete="name"') + field("f-friend", T("launch.hf-friend", "Your link’s name"), "text", 'maxlength="60"') + `<div class="lx-field"><label for="f-story">${T("launch.hf-story", "How did you link?")}</label><textarea id="f-story" name="story" rows="5" maxlength="600" required></textarea></div>` + field("f-email", T("launch.hf-email", "Your email"), "email", 'maxlength="160" autocomplete="email"'), T("launch.hf-consent", "Zibura may feature my story."), T("launch.h-btn", "Tell us how you linked"), T("launch.hf-ok", "Story received. Thank you."))}`);

  shell("link-up", "Link up, dress up.", "The group chat is ready. Come outside.", T("launch.p-h", "Link up, dress up."),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.p-h", "Link up, dress up."))}</h1><p class="lx-lede">${T("launch.p-line", "The group chat is ready. Come outside.")}</p><div class="lx-art" data-reveal>${phone({ group: true, name: T("launch.gc-name", "The group chat"), sub: T("launch.gc-sub", "4 people"), flash: true, start: 500, cls: "rp-page", msgs: [
      { f: "them", at: 800, t: T("launch.gc-1", "Saturday?") },
      { f: "them", at: 2700, t: T("launch.gc-2", "What are we wearing?") },
      { f: "me", at: 4400, t: T("launch.gc-3", "Navy and gold.") },
      { f: "me", at: 6200, cls: "photo", html: pos(img("lk-walk", ""), "50% 30%") },
      { f: "me", at: 8000, t: T("launch.gc-5", "Outside in 10.") }
    ] })}</div></div>
    <div class="lx-pcform lx-tagbox"><p class="lx-h3">${T("launch.p-bring", "Bring your Link. Bring your people.")}</p><button type="button" class="btn" data-share>${T("launch.p-btn", "Send it to the group chat")}</button></div>`);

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
    <h1 class="lx-h1 sm" data-kinetic="scroll">${kin(NAME)}</h1>
    ${price ? `<p class="lx-price">${price}</p>` : ""}
    <p class="lx-lede">${T("bag.lede", "The Link is a deep navy shoulder bag with a soft curve, two gold-tone rings and our Z logo at the centre.")}</p>
    ${sale ? "" : `<div class="lx-buybox"><p class="lx-buy-price"><span>${T("launch.price-l", "Price")}</span>${T("launch.price-cs", "Coming soon")}</p><p class="lx-buy-date">${T("launch.count-k", "The shop opens April 18, 2027")}</p><button type="button" class="btn" disabled>${T("launch.cs-btn", "Coming soon")}</button></div>`}
    <div class="lx-actions">${action}</div>
    ${specs}
  </div>
</section>
${build()}
<section class="lx-sec lx-city lx-wander" aria-labelledby="wd-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="wd-h" class="lx-h2">${T("launch.wd-h", "Wherever you go, your Link goes.")}</h2>
    <a class="btn" href="/postcards/">${T("launch.c-btn", "Send a postcard")}</a>
  </div>
  ${flagRibbon()}
  ${postcards()}
</div></section>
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
  const notice = `<div class="notice">${sale ? T("launch.notice-sale", "The Link is on sale now.") : T("launch.notice", "The Link is coming.")} <a href="${sale ? "/bag/" : "/waitlist/"}">${sale ? T("launch.notice-link-sale", "Grab your Link") : T("notice_link", "Join the waitlist")}</a></div>`;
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
      <p class="f-big">${T("launch.footer-big", "Waitlist members shop The Link first.")}</p>
      <div class="f-cta"><p>${T("launch.footer-cta", "The shop opens April 18, 2027.")}</p><div class="cta-pair"><a class="btn light" href="/waitlist/">${T("site.join-the-waitlist", "Join the waitlist")}</a><a class="btn ghost-light" href="/waitlist/" data-open-waitlist>${T("site.get-the-zi-memo", "Get the Zi Memo")}</a></div></div>
    </div>
    <div class="top">
      <div class="f-brand">
        <img class="word" src="/assets/logo-wordmark-sky.png" alt="Zibura" width="636" height="120">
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
