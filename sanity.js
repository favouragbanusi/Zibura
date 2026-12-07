// Pulls content from Sanity before the build when CONTENT_SOURCE=sanity.
// It writes the same files in /content that sheet.js writes, so the pages do not change.
// If Sanity cannot be reached or has no products yet, it runs sheet.js instead, so the site always builds.
const fs = require("fs");
const path = require("path");
const https = require("https");
const { spawnSync } = require("child_process");

const PROJECT = process.env.SANITY_PROJECT_ID || "fketmxf5";
const DATASET = process.env.SANITY_DATASET || "production";
const HOST = process.env.SANITY_API_HOST || `${PROJECT}.apicdn.sanity.io`;
const out = path.join(__dirname, "content");

const QUERY = `{
  "products": *[_type == "product"] | order(name asc) { slug, name, category, type, collection, capsule, description, material, colors, sizes, audience, inStock, isNew, customAmount, minAmount, maxAmount, priceCAD, priceUSD, priceGBP, priceEUR, priceAUD, priceAED, priceZAR, priceNGN },
  "settings": *[_type == "siteSettings"][0] { launchMode, launchSale, pages },
  "copy": *[_type == "copyGroup"] { items },
  "links": *[_type == "siteLink"] { key, url },
  "looks": *[_type == "look"] | order(name asc) { name, audience, blurb, "pieces": pieces[]->slug },
  "images": *[_type == "siteImage" && defined(image.asset)] { name, "url": image.asset->url }
}`;

function get(url, redirects = 5) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { "user-agent": "zibura-build" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
          res.resume();
          return resolve(get(new URL(res.headers.location, url).toString(), redirects - 1));
        }
        if (res.statusCode !== 200) { res.resume(); return reject(new Error("HTTP " + res.statusCode)); }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve({ body: Buffer.concat(chunks), type: res.headers["content-type"] || "" }));
      })
      .on("error", reject);
  });
}

function fallback(why) {
  console.log("sanity.js: using the Google Sheet instead,", why);
  const r = spawnSync(process.execPath, [path.join(__dirname, "sheet.js")], { stdio: "inherit" });
  process.exit(r.status || 0);
}

(async () => {
  let data;
  try {
    const url = `https://${HOST}/v2024-01-01/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`;
    data = JSON.parse((await get(url)).body.toString("utf8")).result;
  } catch (e) { return fallback("Sanity could not be reached (" + e.message + ")."); }
  if (!data || !data.products || !data.products.length) return fallback("Sanity has no products yet.");

  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, "images"), { recursive: true });
  const n = (v) => Number(v) || 0;
  const write = (name, value) => fs.writeFileSync(path.join(out, name), JSON.stringify(value));

  const products = data.products.filter((p) => p.slug).map((p) => ({
    slug: p.slug, name: p.name || "", category: p.category || "", type: p.type || "", collection: p.collection || "", capsule: p.capsule || "",
    description: p.description || "",
    prices: { CAD: n(p.priceCAD), USD: n(p.priceUSD), GBP: n(p.priceGBP), EUR: n(p.priceEUR), AUD: n(p.priceAUD), AED: n(p.priceAED), ZAR: n(p.priceZAR), NGN: n(p.priceNGN) },
    colors: p.colors || [], sizes: p.sizes || [], audience: p.audience || [], material: p.material || "",
    inStock: p.inStock !== false, isNew: !!p.isNew,
    ...(p.customAmount ? { customAmount: true, minAmount: n(p.minAmount), maxAmount: n(p.maxAmount) } : {})
  }));
  write("pieces.json", products);
  console.log("sanity.js: Products", products.length);

  const copy = {};
  (data.copy || []).forEach((g) => (g.items || []).forEach((i) => { if (i.key && i.text) copy[i.key] = i.text; }));
  write("copy.json", copy);
  console.log("sanity.js: Copy", Object.keys(copy).length);

  const links = {};
  (data.links || []).forEach((l) => { if (l.key && l.url) links[l.key] = l.url; });
  write("links.json", links);
  console.log("sanity.js: Links", Object.keys(links).length);

  const looks = (data.looks || []).filter((l) => l.pieces && l.pieces.length)
    .map((l) => ({ name: l.name, audience: l.audience || "", pieces: l.pieces.filter(Boolean).join(","), blurb: l.blurb || "" }));
  if (looks.length) write("looks.json", looks);
  console.log("sanity.js: Looks", looks.length);

  // Site settings: the two launch switches, then one row per page or section that is hidden or shown.
  const vis = {};
  const s = data.settings || {};
  if (typeof s.launchMode === "boolean") vis["site.launch-mode"] = s.launchMode;
  if (typeof s.launchSale === "boolean") vis["site.launch-sale"] = s.launchSale;
  (s.pages || []).forEach((r) => { if (r.key) vis[r.key.toLowerCase()] = r.show !== false; });
  write("visibility.json", vis);
  console.log("sanity.js: Visibility", Object.keys(vis).length, "rows");

  let imgs = 0;
  for (const im of data.images || []) {
    try {
      const { body, type } = await get(im.url);
      const ext = /png/.test(type) ? "png" : /webp/.test(type) ? "webp" : "jpg";
      fs.writeFileSync(path.join(out, "images", `${im.name}.${ext}`), body);
      imgs++;
    } catch (e) { console.log("sanity.js: image skipped", im.name, e.message); }
  }
  console.log("sanity.js: Images", imgs);
})();
