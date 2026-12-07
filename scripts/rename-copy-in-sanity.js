// One-off: renames Zi Residency / Zi Resident wording and "title" wording inside the Sanity page copy.
// Dry run by default: prints every change. Set APPLY=1 to write. Needs SANITY_WRITE_TOKEN.
const fs = require("fs");
const path = require("path");
const PROJECT = process.env.SANITY_PROJECT_ID || "fketmxf5";
const DATASET = process.env.SANITY_DATASET || "production";
const TOKEN = process.env.SANITY_WRITE_TOKEN;
const APPLY = process.env.APPLY === "1";
const API = `https://${PROJECT}.api.sanity.io/v2024-01-01`;
if (!TOKEN) { console.error("SANITY_WRITE_TOKEN is missing."); process.exit(1); }
const pairs = JSON.parse(fs.readFileSync(path.join(__dirname, "term-pairs.json"), "utf8"));

async function api(url, opts) {
  const res = await fetch(url, { ...opts, headers: { Authorization: "Bearer " + TOKEN, ...(opts && opts.headers) } });
  const text = await res.text();
  if (!res.ok) throw new Error("Sanity said " + res.status + ": " + text.slice(0, 300));
  return JSON.parse(text);
}
const fix = (t) => { let o = t; for (const [a, b] of pairs) o = o.split(a).join(b); return o; };

(async () => {
  const q = encodeURIComponent('*[_type=="copyGroup"]{_id, items}');
  const docs = (await api(`${API}/data/query/${DATASET}?query=${q}&perspective=raw`)).result;
  const mutations = [];
  let n = 0;
  for (const d of docs) {
    let changed = false;
    const items = (d.items || []).map((it) => {
      if (!it.text) return it;
      const t = fix(it.text);
      if (t === it.text) return it;
      changed = true; n++;
      console.log(`[${it.key}]\n  was: ${it.text}\n  now: ${t}`);
      return { ...it, text: t };
    });
    if (changed) mutations.push({ patch: { id: d._id, set: { items } } });
  }
  console.log(`\n${n} lines change in ${mutations.length} groups.`);
  const left = [];
  for (const d of docs) for (const it of d.items || []) { const t = fix(it.text || ""); if (/residen/i.test(t) || /\btitle\b/i.test(t)) left.push(`${it.key}: ${t.slice(0, 120)}`); }
  console.log("Still mention residen* or title after the rename (check by hand):\n" + (left.join("\n") || "none"));
  if (!APPLY) { console.log("Dry run. Nothing written."); return; }
  if (mutations.length) await api(`${API}/data/mutate/${DATASET}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mutations }) });
  console.log("Written.");
})().catch((e) => { console.error(e.message); process.exit(1); });
