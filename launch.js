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

  const closeBlock = (id, share) => `<section class="lx-sec lx-close" id="waitlist"><div class="lx-wrap lx-close-in">
  <div class="lx-close-copy" data-reveal>
    <h2 class="lx-h2">${T("launch.wl-title", "Grab your Link.")}</h2>
    <p class="lx-lede">${T("launch.wl-text", "Join the waitlist and we will email you when The Link goes on sale. Waitlist members shop first.")}</p>
  </div>
  <div class="lx-form" data-reveal>${waitlistForm(id)}${share ? `<p class="lx-share"><span>${T("launch.share-t", "Someone came to mind?")}</span> <button type="button" data-share>${T("launch.share-b", "Send them this link")}</button></p>` : ""}</div>
</div></section>`;

  const SAMPLES = [
    ["Greetings from Lagos", "Came for dinner. Left with weekend plans."],
    ["Hello from London", "Asked for directions. Got a café recommendation too."],
    ["Linked in Doha", "New city, first saved number."]
  ];
  const PCPH = [["lk-walk", "50% 62%"], ["lk-seated", "50% 40%"], ["lk-shoulder", "50% 30%"]];
  const postcards = (all) => `<div class="lx-cards" data-cards data-draw>${SAMPLES.map((c, i) => `<button type="button" class="pc" aria-pressed="false" aria-label="${esc(T("launch.pc-front" + (i + 1), c[0]))}. ${esc(TR("launch.pc-flip", "Tap to flip the postcard"))}"><span class="pc-in"><span class="pc-f">${pos(img(PCPH[i][0], ""), PCPH[i][1])}<span class="pc-cap">${T("launch.pc-front" + (i + 1), c[0])}</span><span class="pc-tag">${T("launch.sample", "Sample")}</span></span><span class="pc-b"><span class="pc-stamp" aria-hidden="true"></span><span class="pc-msg">${T("launch.pc-back" + (i + 1), c[1])}</span><span class="pc-tag">${T("launch.sample", "Sample")}</span></span></span></button>`).join("")}</div>`;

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
    ["lk-hero", "50% 60%", "50% 60%", T("launch.m5", "Saved you a seat."), ALT_MAIN, 1]
  ];
  const moments = `<section class="hscroll" data-hscroll aria-label="${esc(TR("launch.moments-label", "The Link, in the day"))}">
  <div class="hs-pin">
    <div class="wrap hs-head"><h2>${T("launch.moments-title", "The Link")}</h2></div>
    <div class="hs-track">
      ${MOMENTS.map((m) => `<figure class="hs-card${m[5] ? " up r" : ""}">${pos(eager(img(m[0], m[4])), m[1], m[2])}<figcaption>${m[3]}</figcaption></figure>`).join("\n      ")}
      <a class="hs-end" href="/bag/"><span>${T("launch.b-btn", "Meet The Link")}</span></a>
    </div>
    <div class="hs-bar" aria-hidden="true"><i></i></div>
  </div>
</section>`;

  const film = filmFile
    ? `<video class="lx-film-bg" autoplay muted loop playsinline poster="/assets/media/lk-cover.jpg" src="/assets/media/${filmFile}"></video>`
    : `<div class="lx-film-bg" data-drift>${eager(img("lk-cover", ""))}</div>`;
  const full = `<div data-phase-show="full">
<section class="lx-film" aria-labelledby="lx-title">
  ${film}
  <div class="lx-film-in">
    <h1 id="lx-title" class="lx-h1">${T("launch.h1", "Everybody needs a link.")}</h1>
    <p class="lx-lede">${T("launch.h1-line", "Some days we’re looking for one. Some days we get to be one.")}</p>
    ${joinBtn("light")}
  </div>
</section>

<section class="lx-seq lx-intro" data-seq aria-label="${esc(TR("launch.intro-label", "Introduction"))}">
  <div class="lx-seq-pin">
    ${fl("a", "lk-t4", "0.14")}${fl("b", "lk-t1", "-0.1")}
    <div class="lx-wrap lx-intro-in">
      <p class="lx-h1" data-seq-item>${T("launch.i1", "Everybody needs an everyday bag.")}</p>
      <p class="lx-h1" data-seq-item>${T("launch.i2", "Everybody needs a link.")}</p>
      <div class="lx-intro-end" data-seq-item><p class="lx-lede">${T("launch.i3", "Meet the one that’s both.")}</p><a class="btn" href="/bag/">${T("launch.i-btn", "See The Link")}</a></div>
    </div>
  </div>
</section>

<section class="lx-seq lx-carry" data-seq aria-label="${esc(TR("launch.bag-label", "The bag"))}">
  <div class="lx-seq-pin lx-carry-pin">
    <div class="lx-wrap lx-carry-in">
      <div class="lx-carry-copy">
        <h2 class="lx-h1 sm" data-seq-item>${T("launch.b-h", "Your everyday plus one.")}</h2>
        <p class="lx-lede" data-seq-item>${T("launch.b-line", "For the plans on the calendar and the ones that pop up at 6.")}</p>
        <div data-seq-item><a class="btn" href="/bag/">${T("launch.b-btn", "Meet The Link")}</a></div>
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
    <p class="lx-lede">${T("launch.w-line", "That name you just thought of? Send them this link.")}</p>
    ${tbc(T("launch.w-btn", "Tag your link"), "", "/tag/")}
  </div>
  <div class="lx-pair" data-draw>
    <figure class="pa" data-parallax="0.08">${pph("pair-1", "Portrait one", "Placeholder. A Black woman in warm light, natural skin texture, looking at her phone and smiling.")}</figure>
    <svg class="lx-wire" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 28 C 45 28, 55 74, 100 74" vector-effect="non-scaling-stroke"/></svg>
    <figure class="pb" data-parallax="-0.08">${pph("pair-2", "Portrait two", "Placeholder. A Black friend in warm light, natural skin texture, laughing mid reply.")}</figure>
  </div>
</div></section>

<section class="lx-sec lx-quiz-sec" aria-labelledby="q-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="q-h" class="lx-h2">${T("launch.q-h", "Which link are you?")}</h2>
    <p class="lx-lede">${T("launch.q-line", "The one with the plan, or the one who’s always down?")}</p>
  </div>
  <div class="lx-quiz" data-quiz data-draw tabindex="0" aria-label="${esc(TR("launch.q-label", "Quiz cards, swipe sideways"))}">
    <article class="lx-qc">${pos(img("lk-seated", T("launch.alt-seated", "A woman at a cafe table with The Link on the chair beside her")), "40% 35%")}<p class="lx-h3">${T("launch.q-a", "The one with the plan.")}</p></article>
    <article class="lx-qc alt">${pos(img("lk-shoulder", T("launch.alt-shoulder", "A woman looking back over her shoulder, holding The Link by its handle")), "58% 28%")}<p class="lx-h3">${T("launch.q-b", "The one who’s always down.")}</p></article>
  </div>
  <div class="lx-actions" data-reveal>${tbc(T("launch.q-btn", "Find my link"), "", "/quiz/")}</div>
</div></section>

<section class="lx-sec lx-how" aria-labelledby="h-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="h-h" class="lx-h2">${T("launch.h-h", "How We Linked")}</h2>
    <p class="lx-lede">${T("launch.h-line", "Every good friendship has two versions of how it started.")}</p>
    ${tbc(T("launch.h-btn", "Tell us yours"), "", "/how-we-linked/")}
  </div>
  <div class="lx-frame" data-parallax="0.05">
    ${pph("frame", "Video space", "Placeholder. Two friends close together in one frame, each telling their side. Video goes here.", "frame")}
    <span class="lx-frame-play" aria-hidden="true"></span>
  </div>
</div></section>

<section class="lx-sec lx-city" aria-labelledby="c-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="c-h" class="lx-h2">${T("launch.c-h", "New city, new links.")}</h2>
    <p class="lx-lede">${T("launch.c-line", "Same Link, new view. Send us a postcard from wherever you are.")}</p>
    <a class="btn" href="/postcards/">${T("launch.c-btn", "Send a postcard")}</a>
  </div>
  ${postcards()}
</div></section>

<section class="lx-sec lx-party" aria-labelledby="p-h"><div class="lx-wrap">
  <figure class="lx-flash" data-draw>${pph("group", "Group photo", "Placeholder. A flash photo of friends dressed up and close together outside, navy, gold and warm neutrals, mid laugh.", "wide")}</figure>
  <div class="lx-party-copy" data-reveal>
    <h2 id="p-h" class="lx-h2">${T("launch.p-h", "Link up, dress up.")}</h2>
    <p class="lx-lede">${T("launch.p-line", "The group chat is ready. Come outside.")}</p>
    <ul class="lx-details"><li>${T("launch.p-date", "[DATE]")}</li><li>${T("launch.p-city", "[CITY]")}</li><li>${T("launch.p-venue", "[VENUE]")}</li></ul>
    ${tbc(T("launch.p-btn", "Save my place"), "", "/link-up/")}
  </div>
</div></section>

<section class="lx-sec lx-grab" id="waitlist" aria-labelledby="g-h"><div class="lx-wrap lx-grab-in">
  <div data-reveal><h2 id="g-h" class="lx-h2">${T("launch.g-h", "Grab your Link.")}</h2>
  <p class="lx-lede">${T("launch.g-line", "The shop opens April 18, 2027, and the waitlist gets first pick.")}</p></div>
  <div class="lx-grab-side" data-reveal>${count("lx-count")}${joinBtn("")}</div>
</div></section>

<section class="navy-band lx-moment lx-sign">${fl("c", "lk-t2", "0.16")}${fl("d", "lk-t8", "-0.12")}<div class="lx-wrap" data-reveal>
  <p class="lx-h1">${T("launch.statement", "Good things happen when we link.")}</p>
</div></section>
</div>`;

  const home = `<main class="lx">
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
  <div class="lx-pc-copy"><h1 class="lx-h1 sm">${T("launch.c-h", "New city, new links.")}</h1><p class="lx-lede">${T("launch.pf-line", "Show us where you are. Your postcard could be featured here.")}</p></div>
  ${pcForm}
</section>
<section class="lx-sec lx-wrap lx-city">${postcards()}</section>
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

  shell("tag", "Who’s your link?", "That name you just thought of? Send them this link.", T("launch.w-h", "Who’s your link?"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm">${T("launch.w-h", "Who’s your link?")}</h1><p class="lx-lede">${T("launch.w-line", "That name you just thought of? Send them this link.")}</p></div>
    <div class="lx-pcform lx-tagbox"><p class="lx-h3">${T("launch.tag-box", "Good things happen when we link.")}</p><button type="button" class="btn" data-share>${T("launch.share-b", "Send them this link")}</button></div>`);

  shell("quiz", "Which link are you?", "The one with the plan, or the one who’s always down?", T("launch.q-h", "Which link are you?"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm">${T("launch.q-h", "Which link are you?")}</h1><p class="lx-lede">${T("launch.q-line", "The one with the plan, or the one who’s always down?")}</p></div>
    <div class="lx-pcform" data-pick>
      <div class="lx-picks"><button type="button" class="lx-pick" data-pick-btn="0">${T("launch.q-a", "The one with the plan.")}</button><button type="button" class="lx-pick alt" data-pick-btn="1">${T("launch.q-b", "The one who’s always down.")}</button></div>
      <div class="lx-result" data-result="0" hidden><p class="lx-h3">${T("launch.q-ra", "You’re the one with the plan.")}</p><button type="button" class="btn" data-share>${T("launch.share-b", "Send them this link")}</button></div>
      <div class="lx-result" data-result="1" hidden><p class="lx-h3">${T("launch.q-rb", "You’re the one who’s always down.")}</p><button type="button" class="btn" data-share>${T("launch.share-b", "Send them this link")}</button></div>
    </div>`);

  shell("how-we-linked", "How We Linked", "Every good friendship has two versions of how it started.", T("launch.h-h", "How We Linked"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm">${T("launch.h-h", "How We Linked")}</h1><p class="lx-lede">${T("launch.h-line", "Every good friendship has two versions of how it started.")}</p></div>
    ${subForm("story", field("f-name", T("launch.hf-name", "Your name"), "text", 'maxlength="60" autocomplete="name"') + field("f-friend", T("launch.hf-friend", "Your link’s name"), "text", 'maxlength="60"') + `<div class="lx-field"><label for="f-story">${T("launch.hf-story", "How did you link?")}</label><textarea id="f-story" name="story" rows="5" maxlength="600" required></textarea></div>` + field("f-email", T("launch.hf-email", "Your email"), "email", 'maxlength="160" autocomplete="email"'), T("launch.hf-consent", "Zibura may feature my story."), T("launch.h-btn", "Tell us yours"), T("launch.hf-ok", "Story received. Thank you."))}`);

  shell("link-up", "Link up, dress up.", "The group chat is ready. Come outside.", T("launch.p-h", "Link up, dress up."),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm">${T("launch.p-h", "Link up, dress up.")}</h1><p class="lx-lede">${T("launch.p-line", "The group chat is ready. Come outside.")}</p><ul class="lx-details"><li>${T("launch.p-date", "[DATE]")}</li><li>${T("launch.p-city", "[CITY]")}</li><li>${T("launch.p-venue", "[VENUE]")}</li></ul></div>
    ${subForm("rsvp", field("f-name", T("launch.hf-name", "Your name"), "text", 'maxlength="60" autocomplete="name"') + field("f-email", T("launch.hf-email", "Your email"), "email", 'maxlength="160" autocomplete="email"'), "", T("launch.p-btn", "Save my place"), T("launch.rsvp-ok", "Your place is saved."))}`);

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
