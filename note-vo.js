// The founder's note as a voiceover scroll page. One scene per paragraph. Timings come from note-timing.json,
// which lines each word up with the recording in audio/zi-chief.mp3. Without the recording the page still reads by scrolling.
const fs = require("fs");
const path = require("path");

module.exports = function noteVo(ctx) {
  const { esc, BUILD_V } = ctx;
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "note-timing.json"), "utf8"));
  const wordsHtml = (sc) => sc.words.map((w) => `<span class="zw" data-s="${w[1]}" data-e="${w[2]}">${esc(w[0])}</span>`).join(" ");

  const ripple = `<svg viewBox="0 0 400 300" aria-hidden="true"><circle class="zrip zr1" cx="200" cy="150" r="40"/><circle class="zrip zr2" cx="200" cy="150" r="40"/><circle class="zrip zr3" cx="200" cy="150" r="40"/><circle class="zrip zr4" cx="200" cy="150" r="40"/><circle cx="200" cy="150" r="12" fill="#f0b04a"/></svg>`;
  const hanger = `<svg viewBox="0 0 400 300" aria-hidden="true"><path class="dr" pathLength="1" d="M200 96c0-14 12-22 26-20 16 2 24 16 14 28-8 9-20 12-40 24L86 190c-18 11-10 32 10 32h208c20 0 28-21 10-32L200 128"/><circle class="zsp zs1" cx="96" cy="70" r="5"/><circle class="zsp zs2" cx="320" cy="96" r="4"/><circle class="zsp zs3" cx="338" cy="180" r="6"/></svg>`;
  const tags = `<div class="zt"><span class="zt1">appropriate?</span><span class="zt2">goes together?</span><span class="zt3">too much?</span><span class="zt4">acceptable?</span></div>`;
  const fan = `<div class="zf"><i class="zc1"></i><i class="zc2"></i><i class="zc3"></i><i class="zc4"></i><i class="zc5"></i></div>`;
  const flag = `<svg viewBox="0 0 400 300" aria-hidden="true"><rect x="96" y="40" width="8" height="230" rx="4" fill="#9fb0d8"/><circle cx="100" cy="36" r="9" fill="#f0b04a"/><g class="zflag"><path fill="#f0b04a"><animate attributeName="d" dur="3.4s" repeatCount="indefinite" values="M104 56C150 36 190 76 240 56S320 40 344 58V176C320 160 280 196 240 176S150 156 104 176Z;M104 56C150 76 190 36 240 56S320 74 344 58V176C320 192 280 156 240 176S150 196 104 176Z;M104 56C150 36 190 76 240 56S320 40 344 58V176C320 160 280 196 240 176S150 156 104 176Z"/></path><image href="/assets/logo-icon-navy.png" x="196" y="82" width="64" height="64"/></g></svg>`;
  const cards = `<div class="zcards"><div class="zca"><small>the country you’re</small><b>born into</b></div><div class="zcb"><small>the one you</small><b>choose</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#111c44" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>`;
  const seal = `<svg viewBox="0 0 300 300" aria-hidden="true"><g class="zstp"><circle cx="150" cy="150" r="128" fill="none" stroke="#f0b04a" stroke-width="6"/><circle cx="150" cy="150" r="98" fill="none" stroke="#f0b04a" stroke-width="2"/><defs><path id="znring" d="M150 150m-112 0a112 112 0 1 1 224 0a112 112 0 1 1-224 0"/></defs><text font-family="Bricolage Grotesque, Arial, sans-serif" font-weight="800" font-size="20" letter-spacing="5" fill="#f0b04a"><textPath href="#znring" textLength="690" lengthAdjust="spacing">ZI REPUBLIC · FREE WILL · ZIBURA ·</textPath></text><path d="M150 96l15 33 36 4-27 24 8 36-32-18-32 18 8-36-27-24 36-4z" fill="#f0b04a"/></g></svg>`;
  const marquee = `<div class="zm" aria-hidden="true"><div><span>ZI REPUBLIC ZI REPUBLIC ZI REPUBLIC ZI REPUBLIC </span></div><div class="rev"><span>ZIBURA ZIBURA ZIBURA ZIBURA ZIBURA ZIBURA </span></div><div><span>ZI REPUBLIC ZI REPUBLIC ZI REPUBLIC ZI REPUBLIC </span></div></div>`;
  const globe = `<svg viewBox="0 0 400 300" aria-hidden="true"><g class="zgl" fill="none" stroke="#9fb0d8" stroke-width="2"><circle class="dr" pathLength="1" cx="200" cy="150" r="118"/><ellipse class="dr" pathLength="1" cx="200" cy="150" rx="46" ry="118"/><ellipse class="dr" pathLength="1" cx="200" cy="150" rx="92" ry="118"/><path class="dr" pathLength="1" d="M82 150h236M96 100h208M96 200h208"/></g><g class="zor zo1"><circle cx="200" cy="32" r="9" fill="#f0b04a"/></g><g class="zor zo2"><circle cx="318" cy="150" r="8" fill="#f2f7fd"/></g><g class="zor zo3"><circle cx="200" cy="268" r="7" fill="#6a88cc"/></g></svg>`;
  const house = `<svg viewBox="0 0 400 300" aria-hidden="true"><path class="glow" d="M110 132V252H290V132L200 52Z" fill="#f0b04a"/><g fill="none" stroke="#f0b04a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path class="dr" pathLength="1" d="M70 150L200 44L330 150"/><path class="dr" pathLength="1" d="M110 130V252H290V130"/><path class="dr" pathLength="1" d="M176 252V190H224V252"/><path class="dr" pathLength="1" d="M236 150h34v34h-34z"/></g></svg>`;
  const sign = `<p class="zsig" aria-label="Ruova">Ruova</p><p class="zrole">Zi-in-Chief</p>`;
  const eq = `<span class="zeq" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</span>`;
  const photo = `<div class="zp"><span class="ztp za1"></span><span class="ztp zb1"></span><div class="zsn"><img src="/assets/ruova.jpg" alt="Ruova, founder of Zibura" width="1000" height="1500"></div></div>${eq}`;

  const arts = [photo, ripple, hanger, tags, fan, flag, cards, seal, marquee, globe, house, sign];
  const scenes = data.scenes.map((sc, i) => `<section class="zs zs-${i}${sc.words.length > 50 ? " zxlong" : sc.words.length > 32 ? " zlong" : ""}" data-scene="${i}" data-start="${sc.start}" data-end="${sc.end}" aria-label="Part ${i + 1}">
  <div class="zart">${arts[i]}</div>
  <p class="zs-t">${wordsHtml(sc)}</p>
</section>`).join("\n");

  const cover = `<section class="zs zs-cover" data-cover>
  <p class="zk">A message from the Zi-in-Chief</p>
  <h1 class="zh">Hi there.</h1>
  <button type="button" class="zplay" data-zn-play aria-label="Play the voiceover"><svg class="pi" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><span class="zpl">Press play</span></button>
  <p class="zhint">or just scroll and read</p>
  <span class="zdown" aria-hidden="true"></span>
</section>`;

  const bar = `<div class="zbar" data-zbar hidden><button type="button" class="zb-btn" data-zn-play aria-label="Play or pause"><svg class="pi" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><svg class="pa" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg></button><span class="ztime" data-ztime>0:00</span><div class="ztrack" data-ztrack role="slider" aria-label="Voiceover position" tabindex="0"><i data-zfill></i>${data.scenes.map((sc) => `<b style="left:${((sc.start / data.duration) * 100).toFixed(2)}%"></b>`).join("")}</div><span class="ztime">${Math.floor(data.duration / 60)}:${String(Math.round(data.duration % 60)).padStart(2, "0")}</span></div>`;

  return `<main class="zn" data-zn data-dur="${data.duration}">
${cover}
${scenes}
${bar}
<audio data-zaudio preload="metadata" src="/assets/zi-chief.mp3"></audio>
<noscript><p class="zns">Turn on JavaScript to hear the voiceover.</p></noscript>
</main>
<script src="/assets/lx.js?v=${BUILD_V}" defer></script>`;
};
