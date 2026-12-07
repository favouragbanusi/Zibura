// Copies the Google Sheet content into Sanity. Run by the "Copy the Sheet into Sanity" GitHub Action.
// Needs: content/ (written by sheet.js), the wording list at $COPY_EXPORT (written by build.js), and SANITY_WRITE_TOKEN.
// Safe to run again: every entry has a fixed id, so a second run updates entries in place.
// Only The Link is copied as a product. The sample products in products.json are not.
const fs = require("fs");
const path = require("path");

const PROJECT = process.env.SANITY_PROJECT_ID || "fketmxf5";
const DATASET = process.env.SANITY_DATASET || "production";
const TOKEN = process.env.SANITY_WRITE_TOKEN;
const API = `https://${PROJECT}.api.sanity.io/v2024-01-01`;
const content = path.join(__dirname, "..", "content");
if (!TOKEN) { console.error("SANITY_WRITE_TOKEN is missing. Add it under Settings, Secrets and variables, Actions."); process.exit(1); }

const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return d; } };
const slugId = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const k = (() => { let i = 0; return () => "k" + (++i); })();

async function api(url, opts) {
  const res = await fetch(url, { ...opts, headers: { Authorization: "Bearer " + TOKEN, ...(opts && opts.headers) } });
  const text = await res.text();
  if (!res.ok) throw new Error("Sanity said " + res.status + ": " + text.slice(0, 300));
  return JSON.parse(text);
}

async function mutate(docs) {
  for (let i = 0; i < docs.length; i += 25) {
    await api(`${API}/data/mutate/${DATASET}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ mutations: docs.slice(i, i + 25).map((d) => ({ createOrReplace: d })) })
    });
  }
}

(async () => {
  const docs = [];

  // Product: The Link only. CAD 470 unless the Sheet already has a price. Other currencies use the same ratios as the old sample prices until Fay sets exact ones.
  const pieces = readJson(path.join(content, "pieces.json"), []);
  const sheetLink = pieces.find((p) => p.slug === "the-link") || {};
  const pr = sheetLink.prices || {};
  const cad = pr.CAD > 0 ? pr.CAD : 470;
  const conv = (code, rate) => (pr[code] > 0 ? pr[code] : code === "NGN" ? Math.round((cad * rate) / 1000) * 1000 : Math.round(cad * rate));
  docs.push({
    _id: "product-the-link", _type: "product",
    slug: "the-link", name: sheetLink.name || "The Link", category: sheetLink.category || "Bags", type: sheetLink.type || "Shoulder",
    collection: sheetLink.collection || "Launch", capsule: sheetLink.capsule || "Launch",
    description: sheetLink.description || "The bag you reach for when someone says, link up?", material: sheetLink.material || "The Link",
    colors: sheetLink.colors && sheetLink.colors.length ? sheetLink.colors : ["Navy"], sizes: sheetLink.sizes && sheetLink.sizes.length ? sheetLink.sizes : ["One size"],
    audience: sheetLink.audience && sheetLink.audience.length ? sheetLink.audience : ["Women", "Men"],
    inStock: sheetLink.inStock !== false, isNew: true,
    priceCAD: cad, priceUSD: conv("USD", 0.705), priceGBP: conv("GBP", 0.529), priceNGN: conv("NGN", 947.6),
    priceEUR: pr.EUR > 0 ? pr.EUR : undefined, priceAUD: pr.AUD > 0 ? pr.AUD : undefined, priceAED: pr.AED > 0 ? pr.AED : undefined, priceZAR: pr.ZAR > 0 ? pr.ZAR : undefined
  });
  console.log(`Product: The Link at ${cad} CAD (other prices set from it, EUR AUD AED ZAR left for the build to convert).`);

  // Site settings
  const vis = readJson(path.join(content, "visibility.json"), {});
  docs.push({
    _id: "siteSettings", _type: "siteSettings",
    launchMode: vis["site.launch-mode"] === true, launchSale: vis["site.launch-sale"] === true,
    pages: Object.keys(vis).filter((key) => !key.startsWith("site.launch-")).map((key) => ({ _key: k(), _type: "pageSwitch", key, show: vis[key] }))
  });
  console.log("Site settings: launch mode", vis["site.launch-mode"] === true, ", launch sale", vis["site.launch-sale"] === true);

  // Copy: every key the site uses, with the Sheet wording where there is one and the site's own wording otherwise.
  const keysFile = process.env.COPY_EXPORT || "/tmp/copy-keys.json";
  const reg = readJson(keysFile, []);
  const sheetCopy = readJson(path.join(content, "copy.json"), {});
  const merged = {};
  reg.forEach((r) => { merged[r.key] = r.text; });
  Object.assign(merged, sheetCopy);
  const groups = {};
  Object.keys(merged).sort().forEach((key) => { const g = key.split(".")[0].split("_")[0] || "other"; (groups[g] = groups[g] || []).push(key); });
  Object.entries(groups).forEach(([g, keys]) => docs.push({
    _id: "copy-" + slugId(g), _type: "copyGroup", title: g.charAt(0).toUpperCase() + g.slice(1),
    items: keys.map((key) => ({ _key: k(), _type: "copyLine", key, text: String(merged[key]) }))
  }));
  console.log(`Copy: ${Object.keys(merged).length} lines in ${Object.keys(groups).length} groups (${Object.keys(sheetCopy).length} from the Sheet).`);

  // Links
  const links = readJson(path.join(content, "links.json"), {});
  Object.entries(links).forEach(([key, url]) => docs.push({ _id: "link-" + slugId(key), _type: "siteLink", key, url }));
  console.log("Links:", Object.keys(links).length);

  // Looks: only pieces that exist in Sanity (The Link). A look with no pieces left is skipped.
  let looksCopied = 0;
  (readJson(path.join(content, "looks.json"), [])).forEach((l) => {
    const slugs = String(l.pieces || "").split(",").map((s) => s.trim()).filter((s) => s === "the-link");
    if (!slugs.length) { console.log("Look skipped (its pieces are not in Sanity):", l.name); return; }
    docs.push({ _id: "look-" + slugId(l.name), _type: "look", name: l.name, audience: l.audience, blurb: l.blurb, pieces: slugs.map((s) => ({ _key: k(), _type: "reference", _ref: "product-" + s })) });
    looksCopied++;
  });
  console.log("Looks:", looksCopied);

  // Images: upload each file, then one Images entry per name.
  const imgDir = path.join(content, "images");
  const files = fs.existsSync(imgDir) ? fs.readdirSync(imgDir) : [];
  for (const f of files) {
    const ext = path.extname(f).slice(1).toLowerCase();
    const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    const name = path.basename(f, "." + ext);
    try {
      const up = await api(`${API}/assets/images/${DATASET}?filename=${encodeURIComponent(f)}`, { method: "POST", headers: { "content-type": type }, body: fs.readFileSync(path.join(imgDir, f)) });
      docs.push({ _id: "image-" + slugId(name), _type: "siteImage", name, image: { _type: "image", asset: { _type: "reference", _ref: up.document._id } } });
    } catch (e) { console.log("Image skipped:", f, e.message); }
  }
  console.log("Images:", files.length);

  await mutate(docs);
  console.log(`Done. ${docs.length} entries are in Sanity. Open zibura.sanity.studio to check them.`);
})().catch((e) => { console.error("Import stopped:", e.message); process.exit(1); });
