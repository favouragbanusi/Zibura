// Launch mode: the one product Zibura site.
// Switch it on with a Visibility row: site.launch-mode = yes. Remove the row (or set it to no) and the full site comes back.
// Sale phase: add the row site.launch-sale = yes when the bag is on sale. Without it, the bag page collects waitlist sign ups.
// Nothing is deleted. The full site pages stay in build.js and return when launch mode is off.

const fs = require("fs");
const path = require("path");

// The pages that are hidden while launch mode is on, with the page each one sends visitors to.
// These are temporary (302) redirects, so search engines keep the original pages on record and the pages can return later.
const HIDDEN = [
  { vis: "page.explore", from: "/collections/", to: "/zi-republic/" },
  { vis: "page.looks", from: "/looks/", to: "/product/the-link/" },
  { vis: "page.style-compass", from: "/style-compass/", to: "/product/the-link/" },
  { vis: "page.shop", from: "/shop/", to: "/product/the-link/" }
];

// Wording that changes while one bag is the whole launch. Only the built in wording changes here. Wording typed into the Copy tab stays as typed.
const SWAPS = [
  ["Join the waitlist to hear when the capsule collection launches.", "Join the waitlist to hear first when The Link goes live."],
  ["Anyone may apply. Join the waitlist to hear when the capsule collection launches.", "Anyone may apply. Join the waitlist to hear first when The Link goes live."],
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
  const count = (cls) => `<div class="${cls}" data-jn-count data-date="${COUNT_DATE}" role="timer" aria-label="${esc(TR("launch.count-label", "Countdown to The Link"))}">
      <div class="mu-count-row lx-count-row">
        <div><b data-u="d">00</b><span>${T("join.count-days", "Days")}</span></div>
        <div><b data-u="h">00</b><span>${T("join.count-hours", "Hours")}</span></div>
        <div><b data-u="m">00</b><span>${T("join.count-minutes", "Minutes")}</span></div>
        <div><b data-u="s">00</b><span>${T("join.count-seconds", "Seconds")}</span></div>
      </div>
      <p class="mu-count-done" hidden>${T("join.count-done", "The doors are open.")}</p>
    </div>`;
  const specs = "";
  const ALT_MAIN = T("launch.alt-main", "The Link on a marble cafe table");
  const eager = (h) => h.replace(' loading="lazy"', "");
  const pos = (h, p, m) => h.replace("<img ", `<img style="--op:${p}${m ? ";--opm:" + m : ""}" `);
  const VIEWS = [
    ["Front", "lk-front", ALT_MAIN],
    ["Back", "lk-back", T("launch.alt-back", "The back of The Link")],
    ["Side", "lk-side", T("launch.alt-side", "The Link from the side, showing its soft curve and the gold ring on the handle")],
    ["Gold rings", "lk-rings", T("launch.alt-rings", "Where the handle meets The Link")],
    ["The Z", "lk-clasp", T("launch.alt-clasp", "Close on the gold Z on the front of The Link")]
  ];
  const viewer = () => `<div class="lx-viewer" data-viewer>
    <div class="lx-stage">${VIEWS.map((v, i) => `<figure class="lx-view${i ? "" : " on"}" data-view="${i}" aria-label="${esc(v[0])}">${i === 0 ? img(v[1], v[2], true) : img(v[1], v[2])}</figure>`).join("")}
      <button type="button" class="lx-arrow prev" aria-label="Previous view" data-view-step="-1"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="lx-arrow next" aria-label="Next view" data-view-step="1"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="lx-thumbs" role="tablist" aria-label="${esc(TR("launch.views-label", "Views of The Link"))}">${VIEWS.map((v, i) => `<button type="button" role="tab" class="lx-thumb${i ? "" : " on"}" aria-selected="${i ? "false" : "true"}" aria-label="${esc(v[0])}" data-view-btn="${i}">${photo(["lk-front", "lk-back", "lk-t4", "lk-t2", "lk-clasp"][i], "")}</button>`).join("")}</div>
  </div>`;

  const detail = (k, h, p, name, alt, op, zoom) => `<div class="lx-detail">
      <figure class="lx-detail-fig" data-zs${zoom ? ` style="--zc:${zoom[0]};--zo:${zoom[1]}"` : ""}>${pos(img(name, alt), op || "50% 40%")}</figure>
      <div class="lx-detail-copy" data-reveal><p class="lx-k">${k}</p><h3 class="lx-h3">${h}</h3><p class="lx-body">${p}</p></div>
    </div>`;
  const para = (arr) => arr.map(([k, v]) => `<p class="lx-body">${T(k, v)}</p>`).join("");
  const dblock = (h, body, name, alt, op, zoom) => `<div class="lx-detail">
      <figure class="lx-detail-fig" data-zs${zoom ? ` style="--zc:${zoom[0]};--zo:${zoom[1]}"` : ""}>${pos(img(name, alt), op || "50% 40%")}</figure>
      <div class="lx-detail-copy" data-reveal><h2 class="lx-h3">${h}</h2>${body}</div>
    </div>`;
  const build = () => `<section class="lx-sec lx-build" id="craft"><div class="lx-wrap">
  ${dblock(T("bag2.n-h", "A name with a little connection."), para([
    ["bag2.n1", "When we started designing The Link, we wanted an everyday bag with a simple, distinctive design. Something you could reach for often, with a detail that would make it recognisably ours."],
    ["bag2.n2", "That detail became the metallic link connecting the handle to the body of the bag. We loved how it brought the design together, so we named the bag after it."],
    ["bag2.n3", "But we liked what the name meant beyond the design, too."],
    ["bag2.n4", "A link is also a connection. Between people, places and sometimes two people who really should have met sooner."],
    ["bag2.n5", "And that’s how The Link got its name."]
  ]), "lk-side", T("launch.alt-rings", "A close look at where the handle meets The Link"), "50% 50%", [2.3, "57% 31%"])}
  ${dblock(T("bag2.d-h", "Made for the days that fill up."), para([
    ["bag2.d1", "You know how a day can start with one plan and end with five?"],
    ["bag2.d2", "A quick coffee turns into lunch. Lunch turns into a little shopping. Then someone suggests dinner, and suddenly you’re glad you didn’t go straight home."],
    ["bag2.d3", "The Link is made for days like that. The everyday errands, the planned outings and the spontaneous additions."],
    ["bag2.d4", "One bag to take along, whatever the day has in store."]
  ]), "lk-handle", T("launch.alt-handle", "A hand holding the folded handle of The Link"), "50% 30%")}
  <div class="lx-daystrip" data-reveal aria-label="${esc(TR("launch.strip-label", "The Link, styled nine ways"))}">${(() => {
    const STRIP = [
      ["lk-cobalt-chair", "50% 50%", T("launch.alt-n5", "A woman in a blue fringe dress, sitting on a chair with The Link beside her")],
      ["lk-rust-floor", "50% 80%", T("launch.alt-n4", "A woman in a rust fringe dress, sitting on the floor with The Link in front of her")],
      ["lk-cream-stand", "50% 75%", T("launch.alt-n2", "A woman in a cream fringe dress, standing with The Link in her hand")],
      ["lk-green-chin", "50% 100%", T("launch.alt-n8", "A woman in a green fringe dress, resting her chin on her hand, with The Link in front of her")],
      ["lk-wine-lift", "50% 30%", T("launch.alt-n9", "A woman in a wine fringe dress, sitting on a stool and holding up The Link")],
      ["lk-cream-chin", "50% 100%", T("launch.alt-n1", "A woman in a cream fringe dress, resting her chin on her hand, with The Link at her side")],
      ["lk-cobalt-shoulder", "50% 50%", T("launch.alt-n6", "A woman in a blue fringe dress, with The Link on her shoulder")],
      ["lk-yellow-full", "50% 50%", T("launch.alt-n7y", "A woman in a long yellow fringe dress, standing with The Link in her hand")],
      ["lk-cream-hold", "50% 60%", T("launch.alt-n3", "A woman in a cream fringe dress, holding The Link on her knee")]
    ];
    const fig = (s, dup) => `<figure${dup ? ' aria-hidden="true"' : ""}>${pos(dup ? img(s[0], "") : img(s[0], s[2]), s[1])}</figure>`;
    return `<div class="lx-ds-track">${STRIP.map((s) => fig(s, false)).join("")}${STRIP.map((s) => fig(s, true)).join("")}</div>`;
  })()}</div>
  ${dblock(T("bag2.p-h", "And the people you meet along the way."), para([
    ["bag2.p1", "Of course, the best part of going places is often who you meet when you get there."],
    ["bag2.p2", "A friend introduces you to someone. Someone recommends a new restaurant. A quick hello turns into a conversation, and a conversation turns into plans for next weekend."],
    ["bag2.p3", "Some days, we’re looking for a link. Some days, we’re the link."],
    ["bag2.p4", "Either way, we’re glad you came out."]
  ]), "lk-back", T("launch.alt-back2", "Close on the soft grain of The Link"), "50% 50%", [1.9, "40% 76%"])}
</div></section>`;

  const closeBlock = (id, share) => `<section class="lx-sec lx-close lx-close-big" id="waitlist"><div class="lx-wrap lx-close-in">
  <div class="lx-close-copy" data-reveal>
    <h2 class="lx-h2">${T("bag3.w-h", "Be first to grab your Link.")}</h2>
    <p class="lx-lede">${T("bag3.w-t", "Join the waitlist and we’ll email you as soon as it’s available.")}</p>
    <p class="lx-close-btn"><a class="btn" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a></p>
  </div>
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
  const LINKCARD = `${img("lk-front", "")}<span>${T("launch.chat-url", "zibura.com")}</span>`;
  // msgs: [{ f: "me" | "them", at: ms, t: text, html: card markup, cls }]
  const phone = (o) => {
    const group = !!o.group;
    const av = o.photo ? `<span class="rp-av has-ph" aria-hidden="true">${img(o.photo, "")}</span>` : group
      ? `<span class="rp-av grp" aria-hidden="true"><i>${IC.person}</i><i>${IC.person}</i><i>${IC.person}</i></span>`
      : `<span class="rp-av" aria-hidden="true">${IC.person}</span>`;
    const items = o.msgs.map((m) => m.html
      ? `<div class="m ${m.f} card${m.cls ? " " + m.cls : ""}${m.rx ? " rx" : ""}" data-at="${m.at}">${m.html}</div>`
      : `<p class="m ${m.f}${m.rx ? " rx" : ""}" data-at="${m.at}">${m.t}</p>`).join("");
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

  // ---------- Which link are you: two photo cards ----------
  const PIN = `<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1C6.5 1 2 5.4 2 10.8 2 18 12 31 12 31s10-13 10-20.200C22 5.400 17.500 1 12 1z" fill="#111c44"/><circle cx="12" cy="11" r="4" fill="#fff"/></svg>`;
  const BOLT = `<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M14 1L3 18h7l-2 13 12-18h-8z" fill="#fff"/></svg>`;
  const artA = () => `<span class="zq-art za" aria-hidden="true">
          <svg class="za-map" viewBox="0 0 400 352" preserveAspectRatio="xMidYMid slice"><rect width="400" height="352" fill="#dbe7f3"/><path d="M-10 250C80 230 150 300 240 270S360 190 420 210V360H-10Z" fill="#b9d6ef"/><rect x="236" y="36" width="120" height="84" rx="10" fill="#cfe6d6"/><rect x="24" y="190" width="82" height="60" rx="10" fill="#cfe6d6"/><g fill="#eef3f9"><rect x="24" y="30" width="70" height="46" rx="6"/><rect x="112" y="30" width="96" height="46" rx="6"/><rect x="24" y="96" width="52" height="70" rx="6"/><rect x="94" y="96" width="114" height="70" rx="6"/><rect x="236" y="140" width="64" height="62" rx="6"/><rect x="318" y="140" width="62" height="62" rx="6"/></g><g stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"><path d="M-10 84H420"/><path d="M-10 178H420"/><path d="M104 -10V360"/><path d="M222 -10V360"/><path d="M308 -10L372 360"/></g><g stroke="#f6c9b5" stroke-width="3" fill="none"><path d="M-10 84H420"/></g></svg>
          <svg class="za-route" viewBox="0 0 400 352" preserveAspectRatio="xMidYMid slice"><path d="M64 262C64 200 104 178 104 130S170 84 222 84 308 120 322 178" /></svg>
          <span class="za-pin p1"><i></i></span><span class="za-pin p2"><i></i></span><span class="za-pin p3 me"><i></i></span>
          <span class="za-cal"><b>${T("launch.qz-sat2", "Saturday")}</b><strong>${T("hp.qz-time", "7 PM")}</strong><em>${T("launch.qz-t2", "Table for four")}</em></span>
          <span class="za-ok"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2f9e6e"/><path d="M7 12.500l3.200 3.200L17 9" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>${T("launch.qz-bub-a2", "Booked.")}</span>
          <span class="za-ppl"><i>${img("lk-face-w", "")}</i><i>${img("lk-face-m", "")}</i><i class="plus">+2</i></span>
        </span>`;
  const artB = () => `<span class="zq-art zb" aria-hidden="true">
          <span class="zb-glow"></span>
          <span class="zb-ban b1"><i>${img("lk-face-w", "")}</i><span><b>${T("launch.chat-n2", "Lindsay")}</b><em>${T("launch.qz-n1", "Anyone free tonight?")}</em></span><small>${T("launch.qz-now", "now")}</small></span>
          <span class="zb-ban b2"><i>${img("lk-face-m", "")}</i><span><b>${T("launch.chat-n1", "Lincoln")}</b><em>${T("hp.qz-n2", "Say less. I’m in. Be there in 10.")}</em></span><small>${T("launch.qz-now", "now")}</small></span>
          <span class="zb-seen">${T("launch.qz-seen", "Delivered")}</span>
          <span class="zb-bolt">${BOLT}</span>
        </span>`;
  const quizBlock = () => `<div class="zq" data-pick data-draw>
    <div class="zq-cards">
      <button type="button" class="zq-card" data-pick-btn="0" aria-pressed="false">
        ${artA()}
        <span class="zq-foot"><span class="zq-tx"><span class="zq-t">${T("launch.q-a", "The one with the plan.")}</span><span class="zq-d">${T("hp.q-da", "Restaurant picked. Reservation made. Group chat updated. You’re wondering why everyone else is still asking what the plan is.")}</span></span><span class="zq-me">${T("launch.q-me", "That’s me")}</span></span>
      </button>
      <button type="button" class="zq-card alt" data-pick-btn="1" aria-pressed="false">
        ${artB()}
        <span class="zq-foot"><span class="zq-tx"><span class="zq-t">${T("launch.q-b", "The one who’s always down.")}</span><span class="zq-d">${T("hp.q-db", "You don’t need much convincing. Just send the time and location. You’re already figuring out what to wear.")}</span></span><span class="zq-me">${T("launch.q-me", "That’s me")}</span></span>
      </button>
    </div>
    <div class="zq-res" data-result="0" role="status" hidden><p class="zq-rb">${T("launch.q-ra", "You’re the one with the plan.")}</p><p class="zq-rn">${T("launch.q-rna", "Every group needs someone who turns “we should do something” into Saturday at 7. That’s you. Your people show up because you made it easy to say yes, and the best nights start with a message from you.")}</p><button type="button" class="btn" data-share>${T("launch.share-b2", "Share your link")}</button></div>
    <div class="zq-res" data-result="1" role="status" hidden><p class="zq-rb">${T("launch.q-rb", "You’re the one who’s always down.")}</p><p class="zq-rn">${T("launch.q-rnb", "You say yes before the question is finished, and that’s what makes every plan feel like a good idea. You bring the energy, and the night gets better the moment you walk in.")}</p><button type="button" class="btn" data-share>${T("launch.share-b2", "Share your link")}</button></div>
  </div>`;
  // ---------- Which link are you: link types that rhyme in pairs and move on their own ----------
  const lmPhoto = (name, op, who, face, msg, cls) => `<span class="zq-art lm-ph" aria-hidden="true">${pos(img(name, ""), op)}<span class="lm-b ${cls || ""}"><i>${img(face, "")}</i><span><b>${who}</b><em>${msg}</em></span></span></span>`;
  const lmPin = (name, op, msg) => `<span class="zq-art lm-ph" aria-hidden="true">${pos(img(name, ""), op)}<span class="lm-pinb"><span class="lm-pin">${PIN}</span>${msg}</span></span>`;
  const LM = [
    { art: () => artA(), t: T("launch.q-a", "The one with the plan."), d: T("hp.q-da", "Restaurant picked. Reservation made. Group chat updated. You’re wondering why everyone else is still asking what the plan is.") },
    { art: () => lmPhoto("lk-cream-chin", "50% 6%", T("launch.chat-n1", "Lincoln"), "lk-face-m", T("hp.lm-m2", "You have to wear that."), "br"), t: T("hp.lm-t2", "The one who’s your biggest fan."), d: T("hp.lm-d2", "First to like it. First to say you have to wear that.") },
    { art: () => artB(), t: T("launch.q-b", "The one who’s always down."), d: T("hp.q-db", "You don’t need much convincing. Just send the time and location. You’re already figuring out what to wear.") },
    { art: () => lmPin("lk-cream-stand", "50% 22%", T("hp.lm-m4", "Best table in town.")), t: T("hp.lm-t4", "The one who knows the town."), d: T("hp.lm-d4", "Best coffee, best table, best spot you haven’t heard of yet. They know it.") },
    { art: () => lmPhoto("lk-handle", "50% 30%", T("launch.chat-n2", "Lindsay"), "lk-face-w", T("hp.lm-m5", "Got snacks. Check the bag."), "tl"), t: T("hp.lm-t5", "The one who brings the snack."), d: T("hp.lm-d5", "There’s something in the bag for everyone. It’s always the right thing.") },
    { art: () => lmPhoto("lk-face-m", "50% 30%", T("launch.chat-n2", "Lindsay"), "lk-face-w", T("hp.lm-m6", "Whatever you need. Call me."), "br"), t: T("hp.lm-t6", "The one who has your back."), d: T("hp.lm-d6", "Late call, early flight, big news. They pick up.") },
    { art: () => lmPhoto("lk-cobalt-shoulder", "50% 2%", T("launch.chat-n2", "Lindsay"), "lk-face-w", T("hp.lm-m7", "Be there in 5."), "tl"), t: T("hp.lm-t7", "The one who’s fashionably late."), d: T("hp.lm-d7", "Everyone is seated. They walk in and the night starts.") },
    { art: () => lmPhoto("lk-wine-lift", "50% 30%", T("launch.chat-n1", "Lincoln"), "lk-face-m", T("hp.lm-m8", "Where are you? I’m here!"), "br"), t: T("hp.lm-t8", "The one who can’t wait."), d: T("hp.lm-d8", "Early, excited and already at the table.") }
  ];
  const lmBlock = () => {
    const card = (c, i, dup) => `<article class="lm-card${i % 2 ? " alt" : ""}"${dup ? ' aria-hidden="true"' : ""}>${c.art()}<div class="lm-foot"><h3 class="lm-t">${c.t}</h3><p class="lm-d">${c.d}</p></div></article>`;
    const arrow = (d, label, path) => `<button type="button" class="lm-arr ${d < 0 ? "prev" : "next"}" data-lm="${d}" aria-label="${label}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    return `<div class="zq lm" data-draw data-lm-root><div class="lm-view"><div class="lm-track" role="list" aria-label="${esc(TR("hp.q-h", "Which Link are you?"))}">${LM.map((c, i) => card(c, i, false)).join("")}${LM.map((c, i) => card(c, i, true)).join("")}</div></div><div class="lm-ctl">${arrow(-1, T("hp.lm-prev", "Previous"), "M15 5l-7 7 7 7")}${arrow(1, T("hp.lm-next", "Next"), "M9 5l7 7-7 7")}</div></div>`;
  };
  const LMR = [
    [T("launch.q-ra", "You’re the one with the plan."), T("launch.q-rna", "Every group needs someone who turns “we should do something” into Saturday at 7. That’s you. Your people show up because you made it easy to say yes, and the best nights start with a message from you.")],
    [T("qz.r2h", "You’re the biggest fan."), T("qz.r2b", "First to like it. First to say you have to wear that. Your people walk out the door feeling good because you said so.")],
    [T("launch.q-rb", "You’re the one who’s always down."), T("launch.q-rnb", "You say yes before the question is finished, and that’s what makes every plan feel like a good idea. You bring the energy, and the night gets better the moment you walk in.")],
    [T("qz.r4h", "You’re the one who knows the town."), T("qz.r4b", "Best coffee, best table, best spot nobody has heard of yet. Your people never search for a place because you already know where to go.")],
    [T("qz.r5h", "You’re the one who brings the snack."), T("qz.r5b", "There is something in your bag for everyone, and it’s always the right thing. Your people are glad you came.")],
    [T("qz.r6h", "You’re the one who has their back."), T("qz.r6b", "Late call, early flight, big news. You pick up. Your people know who to call.")],
    [T("qz.r7h", "You’re the one who’s fashionably late."), T("qz.r7b", "Everyone is seated. You walk in and the night starts.")],
    [T("qz.r8h", "You’re the one who can’t wait."), T("qz.r8b", "Early, excited and already at the table. Your people love that you are there before the plan has even started.")]
  ];
  const quizAll = () => `<div class="zq" data-pick data-draw>
    <div class="zq-cards many">${LM.map((c, i) => `<button type="button" class="zq-card${i % 2 ? " alt" : ""}" data-pick-btn="${i}" aria-pressed="false">${c.art()}<span class="zq-foot"><span class="zq-tx"><span class="zq-t">${c.t}</span><span class="zq-d">${c.d}</span></span><span class="zq-me">${T("launch.q-me", "That’s me")}</span></span></button>`).join("")}</div>
    ${LMR.map((r, i) => `<div class="zq-res" data-result="${i}" role="status" hidden><p class="zq-rb">${r[0]}</p><p class="zq-rn">${r[1]}</p><button type="button" class="btn" data-share>${T("launch.share-b2", "Share your link")}</button></div>`).join("")}
  </div>`;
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
    ["Lagos", "ng", "Greetings from", "Left home at 8. Had a 9 AM appointment. It’s 11. At least traffic introduced us to someone new."],
    ["London", "gb", "Hello from", "Said “You alright?” Got a full life update. Apparently, we are now friends."],
    ["Doha", "qa", "Greetings from", "Made plans to explore the city. The AC in the hotel lobby had other plans. Met someone who agreed."],
    ["Toronto", "ca", "Hello from", "It was minus 15. Someone asked if we wanted to go for a walk. We asked if they were okay. Friends now."],
    ["Accra", "gh", "Greetings from", "Said Nigerian jollof was better. They disagreed. We ordered both. Nobody changed their mind. Dinner was excellent."],
    ["Paris", "fr", "Postcard from", "Asked someone to take one picture. Got a full photoshoot, three outfit suggestions and a dinner invitation."]
  ];
  const postcards = (all) => `<div class="lx-pcwrap" data-pcwrap><div class="lx-cards" data-cards data-draw>${SAMPLES.map((c, i) => {
    const id = "pcs" + i;
    const front = `<svg class="pc-art" viewBox="0 0 300 200" aria-hidden="true">
      <defs><pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#fff"/><rect width="7" height="14" fill="#111c44"/><rect x="7" width="3.5" height="14" fill="#f0b04a"/></pattern></defs>
      <rect width="300" height="200" fill="url(#${id})"/>
      <rect x="9" y="9" width="282" height="182" rx="3" fill="#eef3fb"/>
      <g class="pc-dots" fill="#111c44" opacity=".13">${Array.from({ length: 11 }, (_, r) => Array.from({ length: 20 }, (_, q) => `<circle cx="${22 + q * 13.5}" cy="${110 + r * 7.2}" r="1.1"/>`).join("")).join("")}</g>
      <path class="pc-route" d="M32 168Q120 92 236 150" fill="none" stroke="#111c44" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/>
      <circle cx="32" cy="168" r="3.6" fill="#111c44"/><circle cx="236" cy="150" r="5.5" fill="#f0b04a" stroke="#111c44" stroke-width="2"/>
      <text x="32" y="184" class="pc-sm">Calgary</text>
      <text x="236" y="170" class="pc-sm" text-anchor="middle">${c[0]}</text>
      <text x="30" y="40" class="pc-kick">${T("launch.pck" + (i + 1), c[2])}</text>
      <text x="28" y="86" class="pc-city">${T("launch.pc-front" + (i + 1), c[0])}</text>
      <g transform="translate(222 22)"><rect width="56" height="70" fill="#fff" stroke="#eef3fb" stroke-width="5" stroke-dasharray="0 6" stroke-linecap="round"/><rect x="5" y="5" width="46" height="60" fill="#fff"/><svg x="8" y="9" width="40" height="27" viewBox="0 0 60 40">${FLAGS[c[1]]}</svg><rect x="8" y="9" width="40" height="27" fill="none" stroke="#111c44" stroke-opacity=".25"/><text x="28" y="50" class="pc-st" text-anchor="middle">1 Link</text><text x="28" y="59" class="pc-st2" text-anchor="middle">Zibura</text></g>
      <g class="pc-mark" transform="translate(214 84) rotate(-12)" fill="none" stroke="#111c44" stroke-opacity=".5" stroke-width="1.3"><circle r="17"/><circle r="14" stroke-opacity=".5"/><text y="3.5" class="pc-pm" text-anchor="middle" fill="#111c44" stroke="none">Linked</text></g>
    </svg>`;
    return `<button type="button" class="pc" aria-pressed="false" aria-label="${esc(T("launch.pc-front" + (i + 1), c[0]))}. ${esc(TR("launch.pc-flip", "Tap to flip the postcard"))}"><span class="pc-in"><span class="pc-f">${front}</span><span class="pc-b"><span class="pc-stamp" aria-hidden="true">${flag(c[1])}</span><span class="pc-msg">${T("launch.pcw" + (i + 1), c[3])}</span><span class="pc-lines" aria-hidden="true"><i></i><i></i><i></i></span></span></span></button>`;
  }).join("")}</div><div class="lx-pcctl"><button type="button" class="lm-arr" data-pcarr="-1" aria-label="${esc(T("hp.lm-prev", "Previous"))}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="lm-arr" data-pcarr="1" aria-label="${esc(T("hp.lm-next", "Next"))}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>`;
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
          <linearGradient id="tz-sclera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3a79b"/><stop offset=".3" stop-color="#ece4da"/><stop offset=".75" stop-color="#f3ede4"/><stop offset="1" stop-color="#d4c7ba"/></linearGradient>
          <linearGradient id="tz-edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a3b32" stop-opacity=".6"/><stop offset=".18" stop-color="#7a3b32" stop-opacity="0"/><stop offset=".84" stop-color="#2b1a14" stop-opacity="0"/><stop offset="1" stop-color="#2b1a14" stop-opacity=".5"/></linearGradient>
          <linearGradient id="tz-shadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0d08" stop-opacity=".66"/><stop offset=".45" stop-color="#1a0d08" stop-opacity="0"/><stop offset=".86" stop-color="#1a0d08" stop-opacity="0"/><stop offset="1" stop-color="#1a0d08" stop-opacity=".18"/></linearGradient>
          <radialGradient id="tz-iris" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d79a45"/><stop offset=".38" stop-color="#c98a3d"/><stop offset=".5" stop-color="#97592a"/><stop offset=".78" stop-color="#52290f"/><stop offset=".93" stop-color="#26120a"/><stop offset="1" stop-color="#0d0603"/></radialGradient>
          <radialGradient id="tz-pup" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#020306"/><stop offset=".82" stop-color="#05070f"/><stop offset="1" stop-color="#05070f" stop-opacity="0"/></radialGradient>
          <radialGradient id="tz-dome" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>
          <radialGradient id="tz-sheen" cx=".32" cy=".26" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <radialGradient id="tz-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2c4"/><stop offset=".45" stop-color="#f0b04a"/><stop offset="1" stop-color="#8f5a14"/></radialGradient>
          <radialGradient id="tz-cheek" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6a4129" stop-opacity=".95"/><stop offset="1" stop-color="#6a4129" stop-opacity="0"/></radialGradient>
          <filter id="tz-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.3"/></filter>
          <clipPath id="tz-open"><path d="M120 262C300 342 700 342 880 238C700 342 300 342 120 262Z"/></clipPath>
          <clipPath id="tz-cut"><circle cx="500" cy="216" r="112"/></clipPath>
        </defs>
        <ellipse cx="500" cy="262" rx="640" ry="360" fill="url(#tz-skin)"/>
        <ellipse class="tz-cheek" cx="500" cy="352" rx="330" ry="52" fill="url(#tz-cheek)" opacity="0"/>
        <g clip-path="url(#tz-open)">
          <rect x="0" y="0" width="1000" height="500" fill="url(#tz-sclera)"/>
          <g fill="none" stroke="#c4574f" stroke-linecap="round" opacity=".28"><path d="M126 258C158 252 196 258 232 270" stroke-width="1.3"/><path d="M138 270C170 266 200 276 228 284" stroke-width="1"/><path d="M146 252C176 246 212 248 250 256" stroke-width=".9"/><path d="M872 244C838 238 800 246 764 258" stroke-width="1.2"/><path d="M864 256C832 254 800 264 772 276" stroke-width=".9"/></g>
          <rect x="0" y="0" width="1000" height="500" fill="url(#tz-edge)"/>
          <path d="M120 262C150 238 178 244 196 262C176 286 146 286 120 262Z" fill="#b8665a" opacity=".78"/>
          <g class="tz-gaze">
            <circle cx="500" cy="216" r="112" fill="url(#tz-iris)"/>
            <g class="tz-stria"></g>
            <circle class="tz-pupil" cx="500" cy="216" r="44" fill="url(#tz-pup)"/>
            <circle class="tz-glowc" cx="500" cy="216" r="112" fill="url(#tz-glow)"/>
            <g clip-path="url(#tz-cut)"><image class="tz-img-rings" href="${mediaSrc("lk-rings")}" x="207" y="-614" width="1680" height="1680" preserveAspectRatio="xMidYMid slice"/></g>
            <g clip-path="url(#tz-cut)"><image class="tz-img-z" href="${mediaSrc("lk-front")}" x="-8" y="-538" width="1008" height="1008" preserveAspectRatio="xMidYMid slice"/></g>
            <circle cx="500" cy="216" r="112" fill="url(#tz-dome)"/>
            <circle cx="500" cy="216" r="106" fill="none" stroke="#0a0503" stroke-width="13" opacity=".78"/>
          </g>
          <g class="tz-refl">
            <path class="tz-cl" d="M434 150h30a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6h-30a6 6 0 0 1-6-6v-18a6 6 0 0 1 6-6Z" fill="#fff" opacity=".9" filter="url(#tz-soft)"/>
            <path class="tz-cl" d="M449 150v30M434 165h36" stroke="#2a1a10" stroke-opacity=".3" stroke-width="1.6" fill="none"/>
            <circle class="tz-cl s" cx="566" cy="282" r="5" fill="#fff" opacity=".4" filter="url(#tz-soft)"/>
            <circle cx="500" cy="216" r="112" fill="url(#tz-sheen)"/>
          </g>
          <rect x="0" y="0" width="1000" height="500" fill="url(#tz-shadow)"/>
        </g>
        <path class="tz-crease" fill="none" stroke="#1d0f09" stroke-width="3" stroke-linecap="round"/>
        <path class="tz-low" fill="none" stroke="#2a1710" stroke-width="3" stroke-linecap="round" opacity=".7"/>
        <g class="tz-lashes-low" fill="#0b0f22" opacity=".75"></g>
        <path class="tz-top" fill="none" stroke="#0b0f22" stroke-width="9" stroke-linecap="round"/>
        <g class="tz-lashes" fill="#0b0f22"></g>
        <path class="tz-spark" d="M820 74C824 96 832 104 854 108C832 112 824 120 820 142C816 120 808 112 786 108C808 104 816 96 820 74Z" fill="#f0b04a"/>
      </svg>
    </div>
    <p class="ld-word">${T("launch.tz-h", "bLink.")}</p>
  </div>
</div>`;

  const HOWSTORY = `<p class="lx-lede">${T("hp.h-s1", "Every link starts somewhere. We’d love to hear how yours did.")}</p>
      <p class="lx-body">${T("hp.h-s2", "A hello across a room. A message asking if you’re free Saturday. A friend who knew the two of you had to meet. Sometimes, all it takes is someone making the introduction.")}</p>
      <p class="lx-body">${T("hp.h-s3", "How did you and your person find each other? Who reached out first? What was the first conversation like?")}</p>
      <p class="lx-body">${T("hp.h-s4", "Tell us the story, including the funny parts. We’d love to feature some of your stories right here.")}</p>`;
  const fl = (cls, name, par) => `<figure class="lx-fl ${cls}" data-parallax="${par}" aria-hidden="true"><div class="lx-fl-in">${photo(name, "")}</div></figure>`;
  const MOMENTS = [
    ["lk-yellow-full-wide-e", "100% 50%", "88% 50%", T("launch.m1", "Off to meet my people."), T("launch.alt-n7y", "A woman in a long yellow fringe dress, standing with The Link in her hand"), 1, "lk-yellow-full-wided-e"],
    ["lk-cobalt-chair-wide-e", "100% 50%", "100% 50%", T("launch.m3", "Coffee first, then the plan."), T("launch.alt-n5", "A woman in a blue fringe dress, sitting on a chair with The Link beside her"), 1, "lk-cobalt-chair-wided-e"],
    ["lk-cream-hold-wide-e", "50% 50%", "50% 50%", T("launch.m5", "Pass me my Link."), T("launch.alt-n3", "A woman in a cream fringe dress, holding The Link on her knee"), 1]
  ];
  const moments = `<section class="hscroll" data-hscroll aria-label="${esc(TR("launch.moments-label", "The Link, in the day"))}">
  <div class="hs-pin">
    <div class="wrap hs-head"><h2>${T("hp.m-h", "Get the Link.")}</h2></div>
    <div class="hs-track">
      ${MOMENTS.map((m, i) => `<figure class="hs-card${m[5] ? " up r" : ""}">${m[6] ? pos(img(m[6], m[4]), "50% 50%").replace("<img ", '<img data-hsd ') : ""}${pos(eager(img(m[0], m[4])), m[1], m[2]).replace("<img ", m[6] ? '<img data-hsp ' : "<img ")}${i === MOMENTS.length - 1 ? `<a class="btn light hs-cta" href="/product/the-link/">${T("launch.i-btn", "See The Link")}</a>` : ""}</figure>`).join("\n      ")}
    </div>
    <div class="hs-bar" aria-hidden="true"><i></i></div>
  </div>
</section>`;

  const posterFile = fs.existsSync(path.join(__dirname, "link-film-poster.jpg")) ? "link-film-poster.jpg" : null;
  if (posterFile) write("assets/media/" + posterFile, fs.readFileSync(path.join(__dirname, posterFile)));

  const kin = (s) => `<span class="sr">${esc(s)}</span>` + s.split(" ").map((w) => `<span class="kw">${Array.from(w).map((c) => `<span class="kl" aria-hidden="true">${esc(c)}</span>`).join("")}</span>`).join(" ");
  const H1 = T("launch.h1", "Everybody needs a link.");
  const DECK = [
    ["lk-cream-hold", "50% 30%", T("launch.alt-n3", "A woman in a cream fringe dress, holding The Link on her knee"), ".61", "70"],
    ["lk-green-chin", "50% 40%", T("launch.alt-n8", "A woman in a green fringe dress, resting her chin on her hand, with The Link in front of her"), ".46", "68"],
    ["lk-rust-floor", "50% 40%", T("launch.alt-n4", "A woman in a rust fringe dress, sitting on the floor with The Link in front of her"), ".64", "66"],
    ["lk-cobalt-shoulder", "50% 30%", T("launch.alt-n6", "A woman in a blue fringe dress, with The Link on her shoulder"), ".58", "70"],
    ["lk-wine-lift", "50% 40%", T("launch.alt-n9", "A woman in a wine fringe dress, sitting on a stool and holding up The Link"), ".62", "72"]
  ];
  const kw = (w) => `<span class="kw">${Array.from(w).map((c) => `<span class="kl" aria-hidden="true">${esc(c)}</span>`).join("")}</span>`;
  const story = `<section class="lx-top lx-deck" data-deck aria-labelledby="lx-title">
  <div class="dk-glow" aria-hidden="true"></div>
  <div class="dk-grid">
    <h1 id="lx-title" class="dk-h1 st-h1" aria-label="${esc(H1)}"><span class="dk-w a">${kw("Everybody")}</span> <span class="dk-w b lx-it">${kw("needs")}</span> <span class="dk-w c">${kw("a")} ${kw("link")}<span class="dk-dot-end" aria-hidden="true">.</span></span></h1>
    <div class="dk-stack" data-deck-stack role="group" aria-roledescription="carousel" aria-label="${esc(TR("launch.deck-label", "Photos of The Link"))}">
      ${DECK.map((d, i) => `<figure class="dk-card" data-p="${i}" style="--fx:${d[3]};--fy:${d[4]}%">${pos(i < 2 ? eager(img(d[0], d[2])) : img(d[0], d[2]), d[1])}</figure>`).join("\n      ")}
      <span class="dk-frame" aria-hidden="true"></span>
      <svg class="dk-badge" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="dkc" d="M100 100m-78 0a78 78 0 1 1 156 0a78 78 0 1 1-156 0"/></defs><g class="dk-spin"><text><textPath href="#dkc" startOffset="0">${esc(TR("hp.badge", "Don’t blink. Get the Link. Don’t blink. Get the Link. "))}</textPath></text></g><circle cx="100" cy="100" r="46" class="dk-bc"/><circle cx="100" cy="100" r="7" class="dk-bd"/></svg>
    </div>
    <div class="dk-foot">
      <p class="st-sub lx-it">${T("hp.hero-sub", "Don’t blink. Get the Link.")}</p>
      <div class="st-cta">${joinBtn("light")}<a class="btn ghost-light" href="/product/the-link/">${T("launch.b-btn", "See The Link")}</a></div>
    </div>
  </div>
</section>`;
  const full = `<div data-phase-show="full">
${story}

<section class="lx-seq lx-carry" data-seq aria-label="${esc(TR("launch.bag-label", "The bag"))}">
  <div class="lx-seq-pin lx-carry-pin">
    <div class="lx-wrap lx-carry-in">
      <div class="lx-carry-copy">
        <h2 class="lx-h1 sm" data-seq-item>${T("launch.b-h", "Your Link, your way.")}</h2>
        <p class="lx-lede" data-seq-item>${T("launch.b-line2", "Easy to carry, easy to love.")}</p>
        <p class="lx-body" data-seq-item>${T("hp.b-body", "Meet The Link. Your new everyday bag, ready for wherever you’re headed.")}</p>
        <div data-seq-item><a class="btn" href="/product/the-link/">${T("launch.b-btn", "See The Link")}</a></div>
      </div>
      <div class="lx-carry-stage" data-seq-swap>
        <figure class="on">${pos(img("lk-cobalt-shoulder", T("launch.alt-n6", "A woman in a blue fringe dress, with The Link on her shoulder")), "50% 35%")}</figure>
        <figure>${pos(img("lk-handle", T("launch.alt-handle", "A hand holding the folded handle of The Link")), "50% 30%")}</figure>
      </div>
    </div>
  </div>
</section>

${moments}
<section class="lx-sec lx-who" aria-labelledby="who-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="who-h" class="lx-h2">${T("launch.w-h2", "Did someone come to mind?")}</h2>
    <p class="lx-lede">${T("hp.w-line", "Send them this link. We have a feeling they’ll like it.")}</p>
    <button type="button" class="btn" data-share>${T("launch.w-btn2", "Share your link")}</button>
  </div>
  <div class="duo" data-draw data-flight="1000">
    <svg class="lx-orbit" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path class="o1" d="M150 300C150 70 850 70 850 300"/><path class="o2" d="M850 300C850 530 150 530 150 300"/></svg>
    <span class="fly" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg></span>
    <div class="ph pa" data-parallax="0.05">${phone({ name: T("launch.chat-n1", "Lincoln"), photo: "lk-face-m", sub: T("launch.chat-active", "Active now"), start: 400, msgs: [
      { f: "me", at: 700, t: T("launch.chat-1", "Saw this and thought of you.") },
      { f: "me", at: 2600, html: LINKCARD },
      { f: "them", rx: 1, at: 6200, t: T("launch.chat-r1", "Oh my god, that’s so cute. I want!") },
      { f: "me", at: 7700, t: T("launch.chat-r2", "That’s why I sent you the link. I knew you would. 😉") }
    ] })}</div>
    <div class="ph pb" data-parallax="-0.05">${phone({ name: T("launch.chat-n2", "Lindsay"), photo: "lk-face-w", sub: T("launch.chat-active", "Active now"), start: 400, msgs: [
      { f: "them", rx: 1, at: 1700, t: T("launch.chat-1", "Saw this and thought of you.") },
      { f: "them", rx: 1, at: 3600, html: LINKCARD },
      { f: "me", at: 5200, t: T("launch.chat-r1", "Oh my god, that’s so cute. I want!") },
      { f: "them", rx: 1, at: 8700, t: T("launch.chat-r2", "That’s why I sent you the link. I knew you would. 😉") }
    ] })}</div>
  </div></section>

<section class="lx-sec lx-quiz-sec" aria-labelledby="q-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="q-h" class="lx-h2">${T("hp.q-h", "Which Link are you?")}</h2>
    <p class="lx-lede">${T("hp.q-l", "Every group has its characters. Which one sounds like you?")}</p>
  </div>
</div>
  ${lmBlock()}
</section>

<section class="lx-sec lx-how" aria-labelledby="h-h"><div class="lx-wrap">
  <div class="lx-how-grid">
    <div class="lx-who-head" data-reveal>
      <h2 id="h-h" class="lx-h2">${T("launch.h-h", "How We Linked")}</h2>
      ${HOWSTORY}
      ${tbc(T("launch.h-btn", "Tell us how you linked"), "light", "/the-link/how-we-linked/")}
    </div>
  </div>
  <div class="vid" data-video>
    <div class="vid-frame" data-tilt="soft">
      ${filmFile ? `<video muted loop playsinline autoplay preload="auto" ${posterFile ? `poster="/assets/media/${posterFile}"` : ""} aria-label="${esc(TR("launch.vid-label", "The Link film"))}"><source src="/assets/media/${filmFile}" type="video/mp4"></video>
      <button class="vid-snd" type="button" data-snd aria-pressed="false" aria-label="${esc(TR("launch.vid-snd", "Turn sound on"))}"><svg class="s-off" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg><svg class="s-on" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/></svg></button>` : ""}
    </div>
  </div>
</div></section>

<section class="lx-sec lx-city" aria-labelledby="c-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="c-h" class="lx-h2">${T("launch.c-h", "New city, new links.")}</h2>
    <p class="lx-lede">${T("hp.c-line", "Wherever you go, your Link goes.")}</p>
    <p class="lx-body">${T("hp.c-b1", "A new city means new places to see, new people to meet and, hopefully, a few good recommendations along the way.")}</p>
    <p class="lx-body">${T("hp.c-b2", "Send us a postcard from wherever you and your Link happen to be. We’d love to see where you’re taking it.")}</p>
    <a class="btn" href="/the-link/postcards/">${T("launch.c-btn", "Send a postcard")}</a>
  </div>
  ${flagRibbon()}
  ${postcards()}
  <p class="lx-body lx-pc-cap">${T("bag2.c-cap", "Postcards from Calgary, Lagos, London, Doha, Toronto, Accra, Paris and wherever else The Link finds itself.")}</p>
</div></section>

<section class="lx-sign" id="waitlist" aria-label="${esc(TR("launch.statement", "Good things happen when we link."))}"><div class="lx-wrap lx-sign-in">
  <p class="lx-h1 sign-h" data-kinetic="scroll"><span class="sr">${esc(TR("launch.statement", "Good things happen when we link."))}</span><span aria-hidden="true">${kin("Good things happen")}<br><span class="lx-it sign-it">${kin("when we link.")}</span></span></p>
  <p class="sign-l">${T("hp.f-l", "Your Link is coming. Join the waitlist and we’ll let you know when it’s available.")}</p>
  <div class="cta-pair sign-cta"><a class="btn" href="/waitlist/">${T("site.join-the-waitlist", "Join the waitlist")}</a></div>
</div></section>

<section class="lx-sec lx-memo" id="zi-memo" aria-labelledby="memo-h"><div class="lx-wrap">
  <div class="lx-memo-card" data-reveal>
    <div class="lx-memo-copy">
      <h2 id="memo-h" class="lx-h2">${T("hp.n-h", "Get the Zi Memo.")}</h2>
      <p class="lx-body">${T("hp.n-t", "A little note from Zibura. New things, updates, things we’re working on and the occasional announcement from Zi Republic.")}</p>
    </div>
    <form class="subscribe-form lx-memo-form" novalidate>
      <input type="hidden" name="first" value="Friend"><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><input type="checkbox" name="email_consent" checked hidden>
      <label class="sr" for="memo-email">${T("hp.n-ph", "Your email address")}</label>
      <input id="memo-email" name="email" type="email" autocomplete="email" placeholder="${esc(TR("hp.n-ph", "Your email address"))}" required>
      <button class="btn" type="submit">${T("hp.n-btn", "Sign me up")}</button>
      <p class="form-legal">${T("hp.n-legal", "By signing up you agree to get the Zi Memo by email. You can unsubscribe at any time.")}</p>
      <div class="msg sub-msg" role="status"></div>
    </form>
  </div>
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
    description: TR("launch.home-desc", "Zibura is a lifestyle brand built around personal expression. Meet The Link, and join the waitlist to shop first."),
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
  const pcPage = `<main class="lx lx-pcpage"><div class="lx-hd">
<div class="lx-wrap">${ctx.crumbs([["Home", "/"], [esc(NAME), "/the-link/"], [T("launch.c-h", "New city, new links.")]])}</div>
<section class="lx-sec lx-wrap lx-pc-grid">
  <div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.c-h", "New city, new links."))}</h1><p class="lx-lede">${T("launch.pf-line", "Show us where you are. Your postcard could be featured here.")}</p></div>
  ${pcForm}
</section></div>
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
    body: `<main class="lx lx-pcpage"><div class="lx-hd">
<div class="lx-wrap">${ctx.crumbs([["Home", "/"], [esc(NAME), "/the-link/"], [crumbLabel]])}</div>
<section class="lx-sec lx-wrap lx-pc-grid">${inner}</section></div>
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
    <div class="lx-pcform lx-tagbox"><p class="lx-h3">${T("launch.tag-box", "Good things happen when we link.")}</p><button type="button" class="btn" data-share>${T("launch.share-b2", "Share your link")}</button></div>`);

  shell("quiz", "Which link are you?", "Pick the one that sounds like you.", T("launch.q-h", "Which link are you?"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.q-h", "Which link are you?"))}</h1><p class="lx-lede">${T("launch.q-line", "Pick the one that sounds like you.")}</p><div class="lx-art" data-reveal>${phone({ name: T("launch.chat-mine", "My link"), sub: T("launch.chat-active", "Active now"), start: 500, cls: "rp-page", msgs: [
      { f: "them", at: 800, t: T("launch.qz-1", "Quick one. Which link are you?") },
      { f: "them", at: 2800, t: T("launch.qz-2", "The one with the plan, or the one who’s always down?") },
      { f: "me", at: 4800, t: T("launch.qz-3", "The plan. Saturday, 7pm.") },
      { f: "them", at: 6600, t: T("launch.qz-4", "Booked.") }
    ] })}</div></div>
    ${quizAll()}
    <div class="lx-pcform lx-tagbox lx-other" id="other" data-other><p class="lx-h3">${T("qz.o-h", "Not on the list?")}</p><p class="lx-lede">${T("qz.o-line", "Tell us what kind of link you are. We read every one, and the best ones could join the list.")}</p>
    <form class="lx-oform" data-submit="linktype" novalidate>
      <fieldset class="lx-step" data-step="1"><legend>${T("qz.o-s1", "Where does your link show up?")}</legend><div class="lx-chips" role="group"><button type="button" class="lx-chip" data-cat="Plans" data-sugg='["makes the plan", "books the table", "sends the time and place"]' aria-pressed="false">Plans</button><button type="button" class="lx-chip" data-cat="Showing up" data-sugg='["is always early", "walks in and the night starts", "is already on the way"]' aria-pressed="false">Showing up</button><button type="button" class="lx-chip" data-cat="Style" data-sugg='["has the outfit sorted", "says you have to wear that", "knows what goes with what"]' aria-pressed="false">Style</button><button type="button" class="lx-chip" data-cat="Food" data-sugg='["brings the snack", "knows the best table", "orders for everyone"]' aria-pressed="false">Food</button><button type="button" class="lx-chip" data-cat="Places" data-sugg='["knows the town", "knows a spot nobody has heard of", "has the map"]' aria-pressed="false">Places</button><button type="button" class="lx-chip" data-cat="Support" data-sugg='["picks up on the first ring", "has your back", "shows up with help"]' aria-pressed="false">Support</button><button type="button" class="lx-chip" data-cat="Energy" data-sugg='["is always down", "starts the music", "makes everyone laugh"]' aria-pressed="false">Energy</button><button type="button" class="lx-chip" data-cat="Something else" data-sugg='[]' aria-pressed="false">Something else</button></div></fieldset>
      <fieldset class="lx-step" data-step="2" hidden><legend>${T("qz.o-s2", "Finish the line. The one who…")}</legend><div class="lx-chips lx-sugg" data-sugg-box></div>
        <div class="lx-field"><label for="f-type">${T("qz.o-type", "Your own words")}</label><input id="f-type" name="type" type="text" maxlength="80" placeholder="The one who…" required></div>
        <div class="lx-prev" data-prev hidden><p class="zq-rb" data-prev-t></p></div></fieldset>
      <fieldset class="lx-step" data-step="3" hidden><legend>${T("qz.o-s3", "Last bit")}</legend>
        <div class="lx-field"><label for="f-line">${T("qz.o-say", "What your people say about you")}</label><input id="f-line" name="line" type="text" maxlength="200"></div>
        <div class="lx-field"><label for="f-name">${T("qz.o-name", "Your name")}</label><input id="f-name" name="name" type="text" autocomplete="given-name" maxlength="60" required></div>
        <div class="lx-field"><label for="f-email">${T("qz.o-email", "Your email")}</label><input id="f-email" name="email" type="email" autocomplete="email" maxlength="160" required></div>
        <label class="lx-check"><input type="checkbox" name="consent"><span>${T("qz.o-consent", "Keep me posted on The Link.")}</span></label>
        <input type="hidden" name="category" value="">
        <input class="lx-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn" type="submit">${T("qz.o-btn", "Send my link type")}</button>
        <p class="lx-err" role="alert" hidden></p>
        <p class="lx-ok" role="status" hidden>${T("qz.o-ok", "Got it. Thank you for sending your link type.")}</p></fieldset>
    </form></div>`);

  shell("how-we-linked", "How We Linked", "So, how did you link? Who asked, and who said yes?", T("launch.h-h", "How We Linked"),
    `<div class="lx-pc-copy"><h1 class="lx-h1 sm" data-kinetic="scroll">${kin(TR("launch.h-h", "How We Linked"))}</h1>${HOWSTORY}<div class="lx-art" data-reveal>${phone({ name: T("launch.chat-n1", "Lincoln"), photo: "lk-face-m", sub: T("launch.chat-active", "Active now"), start: 500, cls: "rp-page", msgs: [
      { f: "them", at: 800, t: T("launch.hw-1", "How did we link again?") },
      { f: "me", at: 2600, t: T("launch.hw-2", "You asked.") },
      { f: "them", at: 4200, t: T("launch.hw-3", "And you said yes.") },
      { f: "me", at: 5800, t: T("launch.hw-4", "Best yes.") }
    ] })}</div></div>
    ${subForm("story", field("f-name", T("launch.hf-name", "Your name"), "text", 'maxlength="60" autocomplete="name"') + field("f-friend", T("launch.hf-friend", "Your link’s name"), "text", 'maxlength="60"') + `<div class="lx-field"><label for="f-story">${T("launch.hf-story", "How did you link?")}</label><textarea id="f-story" name="story" rows="5" maxlength="600" required></textarea></div>` + field("f-email", T("launch.hf-email", "Your email"), "email", 'maxlength="160" autocomplete="email"'), T("launch.hf-consent", "Zibura may feature my story."), T("launch.h-btn", "Tell us how you linked"), T("launch.hf-ok", "Story received. Thank you."))}`);

  // ---------- The bag page ----------
  const price = ctx.priceText;
  // This page is the product page for The Link at /product/the-link/. While the sale is on, the button adds the bag to the cart.
  const action = sale
    ? `<button class="btn" type="button" data-add-link="${esc(bag.slug)}" data-color="${esc((bag.colors || ["Navy"])[0])}" data-size="${esc((bag.sizes || ["One size"])[0])}">${T("launch.buy", "Grab your Link")}</button>`
    : `<a class="btn" href="/waitlist/">${T("launch.join", "Join the waitlist")}</a>`;
  const bagPage = `<main class="lx lx-bagpage">
<div class="lx-wrap">${ctx.crumbs([["Home", "/"], [esc(NAME)]])}</div>
<section class="lx-wrap lx-bag-grid">
  ${viewer()}
  <div class="lx-info">
    <h1 class="lx-h1 sm lx-bag-h">${T("bag4.h", "The Link")}</h1>
    ${price ? `<p class="lx-price">${price}</p>` : ""}
    <p class="lx-lede lx-pd-lede">${T("bag4.i1", "Designed to go everywhere your day takes you.")}</p>
    <p class="lx-lede lx-pd-lede">${T("bag3.i3", "Everybody needs a good bag. Everybody needs a link.")}</p>
    <div class="lx-actions lx-pd-act">${action}</div>
    ${ctx.giftLine || ""}
    ${specs}
  </div>
</section>
${build()}
<section class="lx-sec lx-city lx-wander" aria-labelledby="wd-h"><div class="lx-wrap">
  <div class="lx-who-head" data-reveal>
    <h2 id="wd-h" class="lx-h2">${T("launch.wd-h", "Wherever you go, your Link goes.")}</h2>
    <p class="lx-lede">${T("bag2.c-l", "Every place has a story, and sometimes the best ones start with a simple hello. Here are a few postcards from The Link.")}</p>
  </div>
  ${flagRibbon()}
  ${postcards()}
  <p class="lx-body lx-pc-cap">${T("bag2.c-cap", "Postcards from Calgary, Lagos, London, Doha, Toronto, Accra, Paris and wherever else The Link finds itself.")}</p>
</div></section>
${sale ? "" : closeBlock("lb", false)}
</main>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`;
  write("bag/index.html", layout({
    title: TR("bag.meta-title", "The Link | Zibura"),
    description: TR("bag.meta-desc", "The Link is the bag you reach for when someone says, link up? Join the Zibura waitlist to shop first."),
    page: "bag",
    body: bagPage
  }));
  // ---------- Zi Republic page ----------
  const MI = {
    design: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26l3-9L22 4l6 6-13 13z M19 7l6 6 M6 26l9-3"/></svg>`,
    people: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="11" r="4.5"/><circle cx="23" cy="13" r="3.5"/><path d="M3 27c0-5 4-8.500 9-8.500s9 3.500 9 8.500 M20.500 19.500c4.500-.5 8 2 8.500 7"/></svg>`,
    voice: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 13v6l5 1 11 6V6L10 12z M25 11c2 1.500 2 8.500 0 10"/></svg>`,
    trade: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 11h18l-1.500 16h-15z M11 11a5 5 0 0 1 10 0"/></svg>`,
    admin: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26h20 M9 26v-9h14v9 M12 17v-4h8v4 M16 4v9 M16 4l5 2.500-5 2.500"/></svg>`,
    looks: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13.500 8a2.500 2.500 0 1 1 2.500 2.500v2 M16 12.500L4.500 21.500c-1 .8-.5 2.500.8 2.500h21.400c1.300 0 1.800-1.700.8-2.500z"/></svg>`
  };
  const MINISTRY = [
    ["design", T("rep.m1n", "Ministry of Creative and Design"), T("rep.m1t", "The creative heartbeat of the Republic."), T("rep.m1d", "This is where our creative direction, design, visual identity and product concepts come together.")],
    ["people", T("rep.m2n", "Ministry of Community and Culture"), T("rep.m2t", "Looking after our people, traditions and shared experiences."), T("rep.m2d", "This Ministry oversees community programmes, cultural initiatives, Republic events, Zi Day and Ziesta.")],
    ["voice", T("rep.m3n", "Ministry of Communications"), T("rep.m3t", "Our official voice."), T("rep.m3d", "Responsible for public announcements, campaigns, editorial and media relations. We do occasionally have things to say.")],
    ["trade", T("rep.m4n", "Ministry of Commerce and Trade"), T("rep.m4t", "Where business gets done."), T("rep.m4d", "This Ministry oversees our products, sales, orders, partnerships, Zillar and commercial activity.")],
    ["admin", T("rep.m5n", "Ministry of Republic Administration"), T("rep.m5t", "Someone has to keep the official business in order."), T("rep.m5d", "This Ministry looks after Zi Cards, passports, Zi Card applications, Zitizenship Calls and our official records.")],
    ["looks", T("rep.m6n", "Ministry of Looks"), T("rep.m6t", "Style, fit and finish, inspection of every piece and the hang tag."), T("rep.m6d", "This Ministry oversees style, fit and finish, inspection of every piece and the hang tag.")]
  ];
  const DAYS = [
    ["2027-01-09", "January", "9", T("rep.c1n", "Zigzag Day"), T("rep.c1d", "Straight lines are overrated. Today, we celebrate the detours, unexpected turns and wonderfully unconventional ways of doing things. If it isn’t a little zigzag, are you even participating?")],
    ["2027-02-05", "February", "5", T("rep.c2n", "Zillar Day"), T("rep.c2d", "It’s payday in the Republic. Well, sort of. Today, we celebrate Zillar, our very own currency and rewards system. Earn it, collect it, spend it. Money matters. Even here.")],
    ["2027-03-12", "March", "12", T("rep.c3n", "Zibra Crossing Day"), T("rep.c3d", "Life rarely moves in a straight line. Today is about the people we meet, the paths we cross and the little moments that take us somewhere unexpected. Here’s to crossing paths and making connections.")],
    ["2027-04-18", "April", "18", T("rep.c4n", "Zi Day"), T("rep.c4d", "Our founding day. The day Zi Republic came to be, and quite possibly the most important date on our calendar. One country, many ways to be. Naturally, we intend to celebrate.")],
    ["2027-06-12", "June", "12", T("rep.c5n", "Ziesta"), T("rep.c5d", "The Republic is outside. A celebration of our people, our culture and everything that makes this place what it is. Expect good company, good energy and a reason to show up as yourself.")]
  ];
  const PRINCIPLES = [
    [T("rep.p1h", "People are complex."), T("rep.p1b", "No one is just one thing. We are made up of different interests, ideas, influences and identities. We believe every part deserves to be seen.")],
    [T("rep.p2h", "Every way of being deserves space."), T("rep.p2b", "There is no standard way to be a person. You can be loud or quiet, understated or expressive, familiar or unexpected. You don’t have to fit a particular mould to belong.")],
    [T("rep.p3h", "Expression is personal."), T("rep.p3b", "Your expression belongs to you. Wear what you want, like what you like, explore what interests you. You don’t need permission or an explanation.")],
    [T("rep.p4h", "Identity can change."), T("rep.p4b", "Who you are today doesn’t have to be who you are tomorrow. You can grow, experiment, change direction and surprise even yourself. We think that’s perfectly reasonable.")],
    [T("rep.p5h", "Belonging doesn’t require conformity."), T("rep.p5b", "We don’t have to be alike to belong together. A shared community should leave room for different perspectives, personalities and ways of showing up.")],
    [T("rep.p6h", "Structure should serve freedom."), T("rep.p6b", "We believe in building things that make participation easier, expression more accessible and community more meaningful. The structure should support the people, not the other way around.")]
  ];
  // Meet Zi Republic: words light up as you read, and two phrases in the lead get a marker sweep.
  const rw = (h) => h.split(/(\s+)/).map((w) => (/^\s+$/.test(w) || !w ? w : `<span class="rw">${w}</span>`)).join("");
  const mark = (h, bits) => bits.reduce((acc, b) => acc.replace(b, `<mark class="zr-mk">${b}</mark>`), h);
  const repPage = `<div class="rep-merge">
<section class="page-head zr-hero"><div class="wrap zr-hero-grid"><div class="zr-hero-copy">
  ${ctx.crumbs([[T("site.home", "Home"), "/"], [T("site.zi-republic", "Zi Republic")]])}
  <h1 class="display rise">${ctx.words(TR("rep.h1", "A country of our own. A style of your own."))}</h1>
  <p class="fade big">${T("rep.hero-l", "Welcome to Zi Republic, the country of Zibura.")}</p>
  <p class="fade">${T("rep.hero-1", "Built around expression, individuality and belonging, we’re a country with an identity of our own. We have our institutions, membership, traditions, calendar and rewards system. As any self-respecting country should.")}</p>
  <p class="fade">${T("rep.hero-2", "There’s quite a bit going on around here. Come have a look.")}</p>
  <p class="cta-pair fade" style="margin-top:28px"><a class="btn" href="#introduction">${T("rep.cta-explore", "Explore the Republic")}</a><a class="btn line" href="/zi-republic/zi-card/">${T("rep.cta-apply", "Apply for your Zi Card")}</a></p>
</div>
<div class="zr-seal" aria-hidden="true"><div class="zr-seal-in"><img src="/assets/zi-emblem-light.png" alt="" width="600" height="600"><svg viewBox="0 0 200 200"><defs><path id="zr-ring" d="M100,100 m-84,0 a84,84 0 1,1 168,0 a84,84 0 1,1 -168,0"/></defs><text textLength="520" lengthAdjust="spacing"><textPath href="#zr-ring" textLength="520" lengthAdjust="spacing">ZI REPUBLIC · YOUR EXPRESSION, YOUR WORLD · ZI REPUBLIC · YOUR EXPRESSION, YOUR WORLD ·</textPath></text></svg></div></div>
</div></section>


<section class="section zr-read" id="introduction" data-zr-read><div class="wrap split">
  <div class="zr-read-side">
    <h2 class="display">${T("rep.i-h", "Meet Zi Republic.")}</h2>
    <p class="zr-read-lead">${mark(T("rep.i-l", "Zibura started with an idea. Then we gave it a country."), ["an idea", "a country"])}</p>
  </div>
  <div class="prose zr-read-body">
    <p class="zr-read-first">${rw(T("rep.r-1", "The idea was simple: people shouldn’t have to fit into one version of themselves to belong."))}</p>
    <p>${rw(T("rep.r-2", "Zibura was created to make room for expression beyond The Box. As the brand grew, so did the idea behind it. We started asking what it would look like to take that philosophy beyond the products and give it a world of its own."))}</p>
    <p>${rw(T("rep.r-3", "A place people could identify with. A community they could be part of. A country they could call their own."))}</p>
    <p class="zr-read-turn">${rw(T("rep.r-4", "And so, Zi Republic came to be."))}</p>
    <p>${rw(T("rep.r-5", "Zi Republic is the country of Zibura. It gives the ideas behind the brand a shared identity and gives people a place to connect, participate and belong. Here, expression becomes something we don’t just share, but experience together."))}</p>
  </div>
</div></section>

<div class="lx rb">
<section class="rb-sec rb-box" id="box" data-boxfx><div class="lx-wrap rb-box-in">
  <div class="rb-copy" data-reveal>
    <h2 class="rb-h2">${T("rep.b-h", "There’s more to you than The Box.")}</h2>
    <p class="rb-body">${T("rep.b-1", "We know a thing or two about The Box. It’s the pressure to fit one look, one label or one version of yourself.")}</p>
    <p class="rb-body">${T("rep.b-2", "It’s the expectation to be one thing, stay one thing and make yourself easy to categorise. One look. One label. One lane.")}</p>
    <p class="rb-body">${T("rep.b-3", "But people are rarely that simple. Our identities evolve. Our interests overlap. Our tastes change. We can be many things, sometimes all at once.")}</p>
    <p class="rb-body">${T("rep.b-4", "Zibura exists to make room for that. We take that idea further here in Zi Republic, bringing people together around the freedom to define themselves.")}</p>
    <p class="rb-lede">${T("rep.b-5", "You don’t have to fit The Box to find your place here.")}</p>
  </div>
  <div class="rb-boxart bx3" data-draw><button type="button" class="bx-tap" aria-label="Open the box"><span>${T("rep4.tap", "Go on, open me")}</span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 4v13M6 12l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="bx3-floor"></div><div class="bx3-stage">
    <div class="bx3-cube">
      <div class="f front"><i class="tape"></i><span class="bx-label"><em>${T("rep4.k", "Contents")}</em><b>${T("rep4.c", "Hard to categorise.")}</b><svg class="bx-bar" viewBox="0 0 66 22" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="2" height="22"/><rect x="4" y="0" width="1" height="22"/><rect x="7" y="0" width="3" height="22"/><rect x="12" y="0" width="1" height="22"/><rect x="15" y="0" width="2" height="22"/><rect x="19" y="0" width="1" height="22"/><rect x="22" y="0" width="3" height="22"/><rect x="27" y="0" width="1" height="22"/><rect x="30" y="0" width="2" height="22"/><rect x="34" y="0" width="1" height="22"/><rect x="37" y="0" width="3" height="22"/><rect x="42" y="0" width="1" height="22"/><rect x="45" y="0" width="2" height="22"/><rect x="49" y="0" width="1" height="22"/><rect x="52" y="0" width="3" height="22"/><rect x="57" y="0" width="1" height="22"/><rect x="60" y="0" width="2" height="22"/><rect x="64" y="0" width="1" height="22"/></svg></span><svg class="bx-pm" viewBox="0 0 90 60" aria-hidden="true"><circle cx="24" cy="30" r="19" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="24" cy="30" r="14" fill="none" stroke="currentColor" stroke-width="1"/><path d="M24 20v20M16 30h16" stroke="currentColor" stroke-width="1.4"/><path d="M46 18q6-5 12 0t12 0t12 0M46 27q6-5 12 0t12 0t12 0M46 36q6-5 12 0t12 0t12 0M46 45q6-5 12 0t12 0t12 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span class="bx-stamp">${T("rep4.b", "We wouldn’t know where to start.")}</span></div>
      <div class="f right"><i class="tape"></i><svg class="bx-up" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 11l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="bx-stamp bx-side">${T("rep4.r", "Please don’t try.")}</span></div>
      <div class="f left"><img class="zz" src="/assets/logo-icon-navy.png" alt="" width="120" height="120"></div>
      <div class="f back"><img class="zz" src="/assets/logo-icon-navy.png" alt="" width="120" height="120"></div><div class="f bottom"></div><div class="f in a"></div><div class="f in b"></div><div class="f in c"></div><div class="f in d"></div>
      <div class="lid"><i class="f lid-top"></i></div>
    </div>

  </div>
    <div class="bx3-fan" aria-hidden="true">
      <div class="bf bo bo-tk bq1"><div class="tk-p"><div class="tk-main"><img class="tk-wm" src="/assets/zi-emblem-light.png" alt="" width="152" height="152" loading="lazy"><span class="tk-k">Zi Republic</span><b class="tk-h">Entry</b><span class="tk-a">Admit one</span><span class="tk-row"><span><em>Date</em>Apr 18</span><span><em>No.</em>000418</span></span></div><div class="tk-stub"><span class="tk-s">Zi Day</span><svg class="tk-bar" viewBox="0 0 60 14" preserveAspectRatio="none" aria-hidden="true">${[0,2,3,6,8,9,12,15,16,18,21,23,24,27,30,31,33,36,38,39,42,44,47,48,50,53,55,56,58].map((x,i)=>`<rect x="${x}" y="0" width="${i%4?1:1.6}" height="14"/>`).join("")}</svg><span class="tk-sn">000418</span></div></div></div>
      <div class="bf bo bo-cd bq3"><img src="/assets/zi-card-back.webp" alt="" width="1011" height="637" loading="lazy"><i class="cd-sheen"></i></div>
      <div class="bf bo bo-nt bq4"><div class="nt-p"><p>${T("rep4.n2", "You have the right to be anything you want to be.")}</p><p class="nt-2">${T("rep4.n3", "There’s more to you than meets the eye.")}</p></div></div>
      <div class="bf bo bo-vy bq5"><i class="vy-g"></i><i class="vy-l"><img src="/assets/zi-emblem-light.png" alt="" width="152" height="152" loading="lazy"></i><i class="vy-sh"></i></div>
      <div class="bf bo bo-ir bq10"><img src="/assets/zi-emblem-light.png" alt="" width="152" height="152" loading="lazy"><i class="ir-holo"></i></div>
      <div class="bf bo bo-sk bq7"><svg viewBox="0 0 124 104"><g fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"><circle cx="46" cy="40" r="32"/><circle cx="78" cy="40" r="32"/><rect x="10" y="72" width="104" height="24" rx="12"/></g><circle cx="46" cy="40" r="32" fill="#d2eaff"/><circle cx="78" cy="40" r="32" fill="#ff7a59" fill-opacity=".85" style="mix-blend-mode:multiply"/><rect x="10" y="72" width="104" height="24" rx="12" fill="#111c44"/><text x="62" y="88.5" text-anchor="middle">${T("rep4.s2", "Interests overlap.")}</text><ellipse cx="38" cy="26" rx="16" ry="7" fill="#fff" opacity=".35" transform="rotate(-25 38 26)"/></svg></div>
      <div class="bf bo bo-sk bq8"><svg viewBox="0 0 120 120"><defs><radialGradient id="bxb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#d2eaff"/><stop offset="1" stop-color="#b9cdf3"/></radialGradient></defs><path d="M60.0 4.0 L67.1 10.5 L75.8 6.3 L80.8 14.5 L90.3 12.9 L92.7 22.2 L102.3 23.3 L102.1 33.0 L110.9 36.7 L108.0 45.9 L115.4 52.0 L110.0 60.0 L115.4 68.0 L108.0 74.1 L110.9 83.3 L102.1 87.0 L102.3 96.7 L92.7 97.8 L90.3 107.1 L80.8 105.5 L75.8 113.7 L67.1 109.5 L60.0 116.0 L52.9 109.5 L44.2 113.7 L39.2 105.5 L29.7 107.1 L27.3 97.8 L17.7 96.7 L17.9 87.0 L9.1 83.3 L12.0 74.1 L4.6 68.0 L10.0 60.0 L4.6 52.0 L12.0 45.9 L9.1 36.7 L17.9 33.0 L17.7 23.3 L27.3 22.2 L29.7 12.9 L39.2 14.5 L44.2 6.3 L52.9 10.5Z" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="M60.0 4.0 L67.1 10.5 L75.8 6.3 L80.8 14.5 L90.3 12.9 L92.7 22.2 L102.3 23.3 L102.1 33.0 L110.9 36.7 L108.0 45.9 L115.4 52.0 L110.0 60.0 L115.4 68.0 L108.0 74.1 L110.9 83.3 L102.1 87.0 L102.3 96.7 L92.7 97.8 L90.3 107.1 L80.8 105.5 L75.8 113.7 L67.1 109.5 L60.0 116.0 L52.9 109.5 L44.2 113.7 L39.2 105.5 L29.7 107.1 L27.3 97.8 L17.7 96.7 L17.9 87.0 L9.1 83.3 L12.0 74.1 L4.6 68.0 L10.0 60.0 L4.6 52.0 L12.0 45.9 L9.1 36.7 L17.9 33.0 L17.7 23.3 L27.3 22.2 L29.7 12.9 L39.2 14.5 L44.2 6.3 L52.9 10.5Z" fill="url(#bxb)"/><circle cx="60" cy="60" r="41" fill="none" stroke="#111c44" stroke-opacity=".5" stroke-width="1"/><circle cx="60" cy="60" r="37" fill="none" stroke="#111c44" stroke-opacity=".5" stroke-width=".6"/><text x="60" y="56" text-anchor="middle">${T("rep4.s1a", "Identities")}</text><text x="60" y="72" text-anchor="middle">${T("rep4.s1b", "evolve.")}</text></svg></div>
      <div class="bf bo bo-sk bq9"><svg viewBox="0 0 150 48"><defs><linearGradient id="bxg" x1="0" x2="1"><stop offset="0" stop-color="#d2eaff"/><stop offset="1" stop-color="#c9bdf7"/></linearGradient></defs><rect x="5" y="5" width="140" height="38" rx="19" fill="#fff" stroke="#fff" stroke-width="9"/><rect x="5" y="5" width="140" height="38" rx="19" fill="url(#bxg)"/><text x="75" y="29.5" text-anchor="middle">${T("rep4.s3", "Tastes change.")}</text><rect x="16" y="9" width="118" height="7" rx="3.5" fill="#fff" opacity=".35"/></svg></div>
    </div>
  
  </div>
</div></section>

<section class="rb-sec rb-charter" id="charter"><div class="lx-wrap rb-charter-in">
  <div class="rb-charter-head" data-reveal>
    <h2 class="rb-h2">${T("rep.ch-h", "What we stand for.")}</h2>
    <p class="rb-body">${T("rep.ch-l", "Every country has its founding principles. We have ours. They’re rather important around here.")}</p>
  </div>
  <ol class="rb-prin">${PRINCIPLES.map((p, i) => `<li data-reveal><span class="n">0${i + 1}</span><div><h3>${p[0]}</h3><p>${p[1]}</p></div></li>`).join("")}</ol>
</div></section>

<section class="rb-sec rb-min" id="ministries"><div class="lx-wrap rb-min-in">
  <div class="rb-min-head" data-reveal>
    <h2 class="rb-h2">${T("rep.mn-h", "Every country needs a government. Meet ours.")}</h2>
    <p class="rb-body">${T("rep.mn-l", "We’ve got a few important institutions keeping things moving. From creative direction and cultural affairs to commerce and administration, each Ministry has a part to play.")}</p>
  </div>
  <div class="rb-acc" data-acc>${MINISTRY.map((m, i) => `<div class="rb-it-row"><h3><button type="button" id="mn-b${i}" aria-expanded="false" aria-controls="mn-p${i}"><span class="ic">${MI[m[0]]}</span><span class="nm"><b>${m[1]}</b><em>${m[2]}</em></span><span class="chev" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 9l6 6 6-6"/></svg></span></button></h3><div class="pn" id="mn-p${i}" role="region" aria-labelledby="mn-b${i}"><div><p>${m[3]}</p></div></div></div>`).join("")}</div>
</div></section>

<section class="rb-sec rb-cal" id="calendar"><div class="lx-wrap rb-cal-in">
  <div class="rb-cal-head" data-reveal>
    <h2 class="rb-h2">${T("rep.cl-h", "There’s always something happening here.")}</h2>
    <p class="rb-body">${T("rep.cl-l", "We have a calendar of our own, complete with national holidays, Republic celebrations and occasions worth celebrating. Each day has its own character, traditions and reasons to take part.")}</p>
    <p class="rb-cal-k"><b class="rep-script">${T("rep.cl-k", "The Republic Calendar")}</b><span>${T("rep.cl-y", "2027 | Upcoming in the Republic")}</span></p>
  </div>
  <ol class="rb-days" data-days>${DAYS.map((d) => `<li data-iso="${d[0]}"><time datetime="${d[0]}"><span class="mo">${d[1].slice(0, 3)}</span><span class="dy">${d[2]}</span></time><div class="tx"><h3>${d[3]}</h3><p>${d[4]}</p></div><span class="when" data-when></span></li>`).join("")}</ol>
</div></section>
</div>

<section class="hscroll" data-hscroll aria-label="Zi Card, Zitizenship and Zillar"><div class="hs-pin">
  <div class="wrap hs-head"><h2>${T("rep.me-h", "Find your place in the Republic.")}</h2><p>${T("rep.me-l", "Every country has its people. Here’s how membership works around here.")}</p></div>
  <div class="hs-track">
    <div class="hs-card tier" id="residency"><div class="hs-bg">${ctx.media("tier-resident", "")}</div><h3>${T("rep.t1n", "Zi Card")}</h3><p class="what">${T("rep.t1s", "Your first step into the Republic.")}</p><p>${T("rep.t1a", "Apply for your Zi Card to become a Zi Card holder. Once your application is processed, you’ll receive a Zi Card, your everyday credential of membership.")} ${T("rep.t1b", "Consider it your official introduction to the Republic. You’ll want to keep it handy.")}</p></div>
    <div class="hs-card tier" id="zitizenship"><div class="hs-bg">${ctx.media("tier-zitizen", "")}</div><h3>${T("rep.t2n", "Zitizenship")}</h3><p class="what">${T("rep.t2s", "A little more history with the Republic.")}</p><p>${T("rep.t2a", "Zitizenship is an additional recognition for Zi Card holders who have made a meaningful contribution to the Republic over time.")} ${T("rep.t2b", "Zi Card holders can apply during designated Zitizenship Calls. Applications are reviewed based on participation and contribution.")} ${T("rep.t2c", "Approved Zitizens receive a Zi Republic passport, an additional credential that recognises their place in the Republic. Your Zi Card stays with you.")}</p></div>
    <div class="hs-card tier" id="zillar"><div class="hs-bg">${ctx.media("tier-zillar", "")}</div><h3>${T("rep.t3n", "Zillar")}</h3><p class="what">${T("rep.t3s", "Our official currency and rewards system.")}</p><p>${T("rep.t3a", "Zillar gives Zi Card holders another way to participate in the Republic.")} ${T("rep.t3b", "Earn Zillar through eligible purchases and selected activities, then redeem it for designated rewards, benefits and experiences.")} ${T("rep.t3c", "Think of it as having a little Republic currency of your own. Product prices, of course, remain listed in standard currencies. We haven’t gone that far.")}</p></div>
  </div>
  <div class="hs-bar" aria-hidden="true"><i></i></div>
</div></section>

<section class="section navy-band"><div class="wrap split">
  <h2 class="display" data-reveal>${T("rep.j-h", "Every country starts somewhere. Yours could start here.")}</h2>
  <div class="prose" data-reveal>
    <p class="big">${T("rep.j-1", "Whether you’re here for the style, the ideas or the community, there’s a place for you in the Republic.")}</p>
    <p>${T("rep.j-2", "We’d love to have you.")}</p>
    <p style="margin-top:28px"><a class="btn light" href="/zi-republic/zi-card/">${T("rep.cta-apply", "Apply for your Zi Card")}</a></p>
  </div>
</div></section>

</div>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`;
  write("brand/index.html", layout({
    title: TR("rep.meta-title", "Zi Republic | Zibura"),
    description: TR("rep.meta-desc", "Zi Republic is the country of Zibura, built around expression, individuality and belonging. Anyone can apply to belong."),
    page: "brand",
    body: `<main>${repPage}</main>`
  }));

  write("assets/lx.js", fs.readFileSync(find("lx.js")));
  ctx.launchWaitlist = { count, slot, img, ALT_MAIN };
}

// Navigation, drawer, notice and footer for launch mode. layout() calls these in place of the full site versions.
function chrome(ctx) {
  const { T, TR, esc, SOCIAL, sale } = ctx;
  const NAME = TR("bag.name", ctx.bag.name);
  const notice = `<div class="notice">${sale ? T("launch.notice-sale", "The Link is on sale now.") : T("launch.notice", "The Link is coming.")} <a href="${sale ? "/product/the-link/" : "/waitlist/"}">${sale ? T("launch.notice-link-sale", "Grab your Link") : T("notice_link", "Join the waitlist")}</a></div>`;
  const nav = `<nav class="nav" aria-label="Main">
      <a href="/the-link/">${esc(NAME)}</a>
      ${ctx.gift ? `<a href="/shop/">${T("site.shop", "Shop")}</a>` : ""}
      <a href="/zi-republic/">${T("site.zi-republic", "Zi Republic")}</a>
      <a href="/zi-in-chief/">${T("site.from-the-zi-in-chief", "From the Zi-in-Chief")}</a>
    </nav>`;
  const cta = `<a class="btn nav-cta" href="${sale ? "/product/the-link/" : "/waitlist/"}">${sale ? T("launch.nav-shop", "Grab your Link") : T("site.join-the-waitlist", "Join the waitlist")}</a>`;
  const drawer = `<div class="drawer-in">
    <a class="d-link big" href="/the-link/">${esc(NAME)}</a>
    ${ctx.gift ? `<a class="d-link big" href="/shop/">${T("site.shop", "Shop")}</a>` : ""}
    <a class="d-link big" href="/zi-republic/">${T("site.zi-republic", "Zi Republic")}</a>
    <a class="d-link big" href="/zi-in-chief/">${T("site.from-the-zi-in-chief", "From the Zi-in-Chief")}</a>
    <a class="d-link" href="/zi-republic/zi-card/">${T("site.apply-for-zi-residency", "Apply for your Zi Card")}</a>
    <a class="d-link" href="/account/" id="acct-link-m">${T("site.my-account", "My account")}</a>
    <a class="d-link" href="/cart/">${T("site.cart", "Cart")}</a>
    <div class="d-cur" role="group" aria-label="Currency">${["CAD", "USD", "GBP", "EUR", "AUD", "AED", "ZAR", "NGN"].map((c) => `<button type="button" data-cur="${c}">${c}</button>`).join("")}</div>
    <div class="socs d-socs">${SOCIAL}</div>
    <a class="btn wide" href="${sale ? "/product/the-link/" : "/waitlist/"}">${sale ? T("launch.nav-shop", "Grab your Link") : T("site.join-the-waitlist", "Join the waitlist")}</a>
  </div>`;
  const footer = `<div class="top">
      <div class="f-brand">
        <img class="word foot-logo" src="/assets/logo-main-sky.png" alt="Zibura" width="568" height="600">
        <p class="s">${T("launch.footer-about", "A lifestyle brand built around personal expression. Zi Republic is our country, and we’d love for you to be part of it.")}</p>
      </div>
      <div>
        <h2 class="foot-h">${T("launch.f-bag", "The Link")}</h2>
        <a href="/the-link/">${esc(NAME)}</a>
        ${ctx.gift ? `<a href="/product/gift-card/">${T("gift.name", "Zibura Gift Card")}</a>` : ""}
        <a href="/cart/">${T("site.your-cart", "Your cart")}</a>
      </div>
      <div>
        <h3>${T("site.zi-republic-heading", "Zi Republic")}</h3>
        <a href="/zi-republic/">${T("site.about-zi-republic", "About Zi Republic")}</a>
        <a href="/zi-republic/#ministries">${T("site.the-ministries", "The Ministries")}</a>
        <a href="/zi-republic/zi-card/">${T("site.zi-residency", "Zi Card")}</a>
        <a href="/zi-republic/#calendar">${T("site.zi-day-and-ziesta", "Zi Day and Ziesta")}</a>
      </div>
      <div>
        <h3>${T("site.explore-heading", "Explore")}</h3>
        <a href="/zi-in-chief/">${T("site.from-the-zi-in-chief", "From the Zi-in-Chief")}</a>
        <a href="/waitlist/">${T("site.join-the-waitlist", "Join the waitlist")}</a>
        <a href="/account/">${T("site.your-account", "Your account")}</a>
        <h3 class="f-follow">${T("site.follow-zibura", "Follow Zibura")}</h3>
        <div class="socs">${SOCIAL}</div>
      </div>
    </div>`;
  return { notice, nav, cta, drawer, footer };
}

module.exports = { HIDDEN, SWAPS, SHOTS, ph, install, chrome };
