// Sets exact copy lines in Sanity by key, from scripts/copy-updates.json ({ "key": "new text" }).
// Dry run by default: prints every change. Set APPLY=1 to write. Needs SANITY_WRITE_TOKEN.
const fs = require("fs");
const path = require("path");
const PROJECT = process.env.SANITY_PROJECT_ID || "fketmxf5";
const DATASET = process.env.SANITY_DATASET || "production";
const TOKEN = process.env.SANITY_WRITE_TOKEN;
const APPLY = process.env.APPLY === "1";
const API = `https://${PROJECT}.api.sanity.io/v2024-01-01`;
if (!TOKEN) { console.error("SANITY_WRITE_TOKEN is missing."); process.exit(1); }
const updates = JSON.parse(fs.readFileSync(path.join(__dirname, "copy-updates.json"), "utf8"));

async function api(url, opts) {
  const res = await fetch(url, { ...opts, headers: { Authorization: "Bearer " + TOKEN, ...(opts && opts.headers) } });
  const text = await res.text();
  if (!res.ok) throw new Error("Sanity said " + res.status + ": " + text.slice(0, 300));
  return JSON.parse(text);
}

(async () => {
  const q = encodeURIComponent('*[_type=="copyGroup"]{_id, items}');
  const docs = (await api(`${API}/data/query/${DATASET}?query=${q}&perspective=raw`)).result;
  const found = new Set();
  const mutations = [];
  for (const d of docs) {
    let changed = false;
    const items = (d.items || []).map((it) => {
      if (!(it.key in updates)) return it;
      found.add(it.key);
      if (it.text === updates[it.key]) return it;
      changed = true;
      console.log(`[${d._id} ${it.key}]\n  was: ${it.text}\n  now: ${updates[it.key]}`);
      return { ...it, text: updates[it.key] };
    });
    if (changed) mutations.push({ patch: { id: d._id, set: { items } } });
  }
  const missing = Object.keys(updates).filter((k) => !found.has(k));
  if (missing.length) console.log("Not in Sanity (the code default is used): " + missing.join(", "));
  console.log(`\n${mutations.length} groups change.`);
  if (!APPLY) { console.log("Dry run. Nothing written."); return; }
  if (mutations.length) await api(`${API}/data/mutate/${DATASET}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mutations }) });
  console.log("Written.");
})().catch((e) => { console.error(e.message); process.exit(1); });
