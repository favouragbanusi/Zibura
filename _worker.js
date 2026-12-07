// Handles the two store functions and serves every other page as a static file.
const CURRENCIES = ["CAD", "USD", "GBP", "EUR", "AUD", "AED", "ZAR", "NGN"];
const CURRENCY_BY_COUNTRY = { CA: "CAD", US: "USD", GB: "GBP", NG: "NGN", AU: "AUD", AE: "AED", ZA: "ZAR", DE: "EUR", FR: "EUR", IE: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", PT: "EUR", AT: "EUR", FI: "EUR", GR: "EUR" };
// Ship to every country that has a checkout currency, so anyone who can pay can also get their order.
const SHIP_TO = Object.keys(CURRENCY_BY_COUNTRY);

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...extra }
  });
}


// ---------- Security helpers: headers, rate limits, safe comparison, upload checks ----------
const CSP = "default-src 'self'; script-src 'self' 'sha256-N9v3EnPaUyp6HvI/g75KoK11mUw7quk1fPSwEhREnaU=' https://static.cloudflareinsights.com https://www.googletagmanager.com https://connect.facebook.net https://www.clarity.ms https://scripts.clarity.ms; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://www.facebook.com https://*.google-analytics.com https://*.googletagmanager.com https://*.clarity.ms https://c.bing.com; media-src 'self' blob:; connect-src 'self' https://cloudflareinsights.com https://www.facebook.com https://*.facebook.com https://*.facebook.net https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.clarity.ms https://c.bing.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests";
function secure(res) {
  const h = new Headers(res.headers);
  h.set("x-content-type-options", "nosniff");
  h.set("referrer-policy", "strict-origin-when-cross-origin");
  h.set("x-frame-options", "SAMEORIGIN");
  h.set("permissions-policy", "camera=(), microphone=(), geolocation=(), payment=(self)");
  h.set("strict-transport-security", "max-age=31536000");
  if (!h.has("content-security-policy")) h.set("content-security-policy", CSP);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
function safeEqual(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
function imageKind(buf) {
  const b = new Uint8Array(buf.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return "";
}
const IMAGE_HEADERS = { "content-security-policy": "default-src 'none'; sandbox" };
const clientIp = (request) => request.headers.get("cf-connecting-ip") || "unknown";
// Rate limits live in the D1 table rate_limits (see security-update.sql). Until that table exists, limits stay off and the site works as before.
async function rateCount(env, key, windowSec, add) {
  if (!env.DB) return 0;
  const now = Date.now();
  try {
    if (add) {
      const row = await env.DB.prepare("INSERT INTO rate_limits (k, n, reset_at) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN reset_at < ? THEN 1 ELSE n + 1 END, reset_at = CASE WHEN reset_at < ? THEN ? ELSE reset_at END RETURNING n")
        .bind(key, now + windowSec * 1000, now, now, now + windowSec * 1000).first();
      if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM rate_limits WHERE reset_at < ?").bind(now).run();
      return row ? row.n : 0;
    }
    const row = await env.DB.prepare("SELECT n, reset_at FROM rate_limits WHERE k = ?").bind(key).first();
    return row && row.reset_at >= now ? row.n : 0;
  } catch (e) { return 0; }
}
async function tooMany(env, request, name, max, windowSec) {
  const n = await rateCount(env, name + ":" + clientIp(request), windowSec, true);
  return n > max ? json({ error: "Too many attempts. Please wait a few minutes and try again." }, 429, { "retry-after": String(windowSec) }) : null;
}

function region(request) {
  const country = (request.cf && request.cf.country) || "";
  const currency = CURRENCY_BY_COUNTRY[country] || "USD";
  return json({ country, currency }, 200, { "cache-control": "no-store" });
}

async function createSession(env, origin, lines, currency) {
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", origin + "/thanks/?session_id={CHECKOUT_SESSION_ID}");
  params.set("cancel_url", origin + "/cart/");
  SHIP_TO.forEach((c, i) => {
    params.set("shipping_address_collection[allowed_countries][" + i + "]", c);
  });
  lines.forEach((line, i) => {
    const amount = Math.round(line.piece.prices[currency] * 100);
    const p = "line_items[" + i + "]";
    params.set(p + "[quantity]", String(line.qty));
    params.set(p + "[price_data][currency]", currency.toLowerCase());
    params.set(p + "[price_data][unit_amount]", String(amount));
    params.set(p + "[price_data][product_data][name]", line.piece.name);
    params.set(
      p + "[price_data][product_data][description]",
      line.size ? line.color + ", " + line.size : line.color
    );
  });
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: "Bearer " + env.STRIPE_SECRET_KEY,
      "content-type": "application/x-www-form-urlencoded"
    },
    body: params.toString()
  });
  const data = await res.json();
  return { ok: res.ok, data };
}

async function checkout(request, env) {
  const limited = await tooMany(env, request, "checkout", 30, 600); if (limited) return limited;
  if (!env.STRIPE_SECRET_KEY) {
    return json({ error: "Checkout is being set up. Please check back soon." }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "The request could not be read." }, 400);
  }

  const currency = CURRENCIES.includes(body.currency) ? body.currency : "USD";
  const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
  if (items.length === 0) {
    return json({ error: "Your cart is empty. The Republic has plenty to show you." }, 400);
  }

  const origin = new URL(request.url).origin;
  const catalogRes = await env.ASSETS.fetch(new URL("/catalog.json", origin));
  const catalog = await catalogRes.json();
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));

  const lines = [];
  for (const item of items) {
    if (!item || typeof item !== "object") return json({ error: "A product in your cart is no longer available." }, 400);
    const piece = bySlug.get(item.slug);
    if (!piece || !piece.colors.includes(item.color) || (piece.sizes.length ? !piece.sizes.includes(item.size) : false)) {
      return json({ error: "A product in your cart is no longer available." }, 400);
    }
    const qty = Math.min(Math.max(parseInt(item.qty, 10) || 1, 1), 10);
    lines.push({ piece, color: item.color, size: piece.sizes.length ? item.size : "", qty });
  }

  let result = await createSession(env, origin, lines, currency);
  if (!result.ok && currency !== "USD") {
    result = await createSession(env, origin, lines, "USD");
  }
  if (!result.ok || !result.data.url) {
    return json({ error: "Something went wrong on our side. Try again in a moment." }, 502);
  }
  try {
    const user = await currentUser(request, env);
    if (env.DB && user) {
      const cur = result.data.currency ? result.data.currency.toUpperCase() : currency;
      const items = lines.map((l) => ({ slug: l.piece.slug, name: l.piece.name, color: l.color, size: l.size, qty: l.qty, unit: l.piece.prices[cur] || l.piece.prices.USD }));
      await env.DB.prepare("INSERT OR IGNORE INTO orders (user_id, stripe_session, status, currency, total, items_json, ship_json, created_at) VALUES (?, ?, 'pending', ?, ?, ?, '', ?)")
        .bind(user.id, result.data.id, cur, Math.round((result.data.amount_total || items.reduce((s, i) => s + i.unit * i.qty * 100, 0))), JSON.stringify(items), new Date().toISOString()).run();
    }
  } catch (e) {}
  return json({ url: result.data.url });
}

// ---------- Account extras: orders, profile, addresses, saved, security ----------
async function stripeSession(env, id) {
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(id), { headers: { authorization: "Bearer " + env.STRIPE_SECRET_KEY } });
  return res.ok ? res.json() : null;
}
async function confirmOrder(request, env) {
  const off = needDb(env); if (off) return off;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The request could not be read." }, 400); }
  const id = clean(b.session_id, 200);
  if (!id || !env.STRIPE_SECRET_KEY) return json({ ok: false });
  const s = await stripeSession(env, id);
  if (!s || s.payment_status !== "paid") return json({ ok: false });
  const sd = s.shipping_details || (s.collected_information && s.collected_information.shipping_details) || null;
  const ship = sd ? JSON.stringify({ name: sd.name, address: sd.address }) : "";
  const who = await currentUser(request, env);
  if (who) {
    await env.DB.prepare("UPDATE orders SET status = 'paid', total = ?, currency = ?, ship_json = ?, email = ? WHERE stripe_session = ? AND user_id = ?")
      .bind(s.amount_total || 0, String(s.currency || "usd").toUpperCase(), ship, (s.customer_details && s.customer_details.email) || "", id, who.id).run();
  } else {
    await env.DB.prepare("UPDATE orders SET status = 'paid', total = ?, currency = ?, ship_json = ?, email = ? WHERE stripe_session = ?")
      .bind(s.amount_total || 0, String(s.currency || "usd").toUpperCase(), ship, (s.customer_details && s.customer_details.email) || "", id).run();
  }
  const row = await (who ? env.DB.prepare("SELECT id FROM orders WHERE stripe_session = ? AND user_id = ?").bind(id, who.id) : env.DB.prepare("SELECT id FROM orders WHERE stripe_session = ?").bind(id)).first();
  try { await finalizeOrder(env, id); } catch (e) { console.log("Order follow up failed", String(e)); }
  return json({ ok: true, number: row ? orderNo(row.id) : "" });
}

// Runs once per paid order: confirmation email to the buyer, a note to you, and the buyer added to Brevo. Safe to call twice.
async function finalizeOrder(env, id) {
  if (!env.DB || !env.STRIPE_SECRET_KEY) return false;
  const done = await env.DB.prepare("SELECT id FROM submissions WHERE kind = 'order' AND name = ?").bind(id).first();
  if (done) return false;
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(id) + "?expand[]=line_items", { headers: { authorization: "Bearer " + env.STRIPE_SECRET_KEY } });
  if (!res.ok) return false;
  const s = await res.json();
  if (s.payment_status !== "paid") return false;
  const cd = s.customer_details || {};
  const email = String(cd.email || "").toLowerCase();
  if (!email) return false;
  await env.DB.prepare("INSERT INTO submissions (kind, name, email, data, created_at) VALUES ('order', ?, ?, '{}', ?)").bind(id, email, new Date().toISOString()).run();
  const esc = (v) => String(v || "").replace(/[<>&]/g, "");
  const cur = String(s.currency || "usd").toUpperCase();
  const total = ((s.amount_total || 0) / 100).toFixed(2) + " " + cur;
  const row = await env.DB.prepare("SELECT id FROM orders WHERE stripe_session = ?").bind(id).first();
  const ref = row ? orderNo(row.id) : "";
  const items = ((s.line_items && s.line_items.data) || []).map((l) => esc(l.description) + " x " + l.quantity);
  const sd = s.shipping_details || (s.collected_information && s.collected_information.shipping_details) || null;
  const addr = sd && sd.address ? [sd.name, sd.address.line1, sd.address.line2, sd.address.city, sd.address.state, sd.address.postal_code, sd.address.country].filter(Boolean).map(esc).join(", ") : "";
  const first = esc((cd.name || "").split(" ")[0]) || "there";
  const sentTpl = await sendTemplate(env, email, TPL.orderConfirmation, { FIRSTNAME: first, ORDER_NUMBER: ref || id.slice(-8).toUpperCase(), TOTAL: total });
  if (!sentTpl) await sendMail(env, email, "Your Zibura order" + (ref ? " " + ref : ""),
    "<p>Hi " + first + ",</p><p>Thank you for your order. We have it and we are getting it ready.</p>" +
    (ref ? "<p>Order number: " + ref + "</p>" : "") +
    "<p>" + (items.length ? items.join("<br>") : "Your Zibura order") + "</p><p>Total: " + total + "</p>" +
    (addr ? "<p>Shipping to: " + addr + "</p>" : "") +
    "<p>We will email you again when it ships.</p><p>Warm regards,<br>Zibura</p>");
  await notifyOwner(env, "New order " + (ref || "") + " " + total, [(cd.name || "") + " (" + email + ")", items.join(", "), "Total: " + total, addr]);
  const nm = String(cd.name || "").trim().split(/\s+/);
  await addToBrevo(env, email, { first: nm[0] || "", last: nm.slice(1).join(" "), country: sd && sd.address && sd.address.country, city: sd && sd.address && sd.address.city, source: "order", order_count: ((await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE email = ? AND status = 'paid'").bind(email).first()) || {}).n || 1, last_order: new Date().toISOString(), last_product: ((s.line_items && s.line_items.data) || []).map((l) => l.description).filter(Boolean).join(", "), joined: new Date().toISOString() }, "Zibura Customers");
  return true;
}

// Stripe tells us when a payment completes, even if the buyer closes the page before it loads the thank you page.
async function stripeWebhook(request, env) {
  if (!env.STRIPE_WEBHOOK_SECRET) return json({ error: "The webhook is not set up." }, 503);
  const raw = await request.text();
  const sig = request.headers.get("stripe-signature") || "";
  const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=")));
  const t = parts.t, v1 = parts.v1;
  if (!t || !v1 || Math.abs(Date.now() / 1000 - Number(t)) > 300) return json({ error: "Bad signature." }, 400);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(t + "." + raw))));
  if (!safeEqual(mac, v1)) return json({ error: "Bad signature." }, 400);
  let ev; try { ev = JSON.parse(raw); } catch (e) { return json({ error: "Bad body." }, 400); }
  const o = ev && ev.data && ev.data.object;
  if ((ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") && o && o.id && o.payment_status === "paid") {
    const sd = o.shipping_details || (o.collected_information && o.collected_information.shipping_details) || null;
    const ship = sd ? JSON.stringify({ name: sd.name, address: sd.address }) : "";
    try {
      await env.DB.prepare("UPDATE orders SET status = 'paid', total = ?, currency = ?, ship_json = ?, email = ? WHERE stripe_session = ?")
        .bind(o.amount_total || 0, String(o.currency || "usd").toUpperCase(), ship, (o.customer_details && o.customer_details.email) || "", o.id).run();
      await finalizeOrder(env, o.id);
    } catch (e) { console.log("Webhook order failed", String(e)); return json({ error: "Try again." }, 500); }
  }
  return json({ ok: true });
}
const orderNo = (id) => "ZR-" + String(1000 + id);

async function account(request, env) {
  const off = needDb(env); if (off) return off;
  const user = await currentUser(request, env);
  if (!user) return json({ user: null }, 200, { "cache-control": "no-store" });
  const db = env.DB;
  const full = await db.prepare("SELECT birth_day, birth_month, created_at FROM users WHERE id = ?").bind(user.id).first();
  const prof = (await db.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first()) || {};
  try { await db.prepare("DELETE FROM orders WHERE user_id = ? AND status = 'pending' AND created_at < ?").bind(user.id, new Date(Date.now() - 36e5 * 24).toISOString()).run(); } catch (e) {}
  const orders = (await db.prepare("SELECT id, status, currency, total, items_json, ship_json, created_at FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY id DESC LIMIT 100").bind(user.id).all()).results || [];
  const addresses = (await db.prepare("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC").bind(user.id).all()).results || [];
  const saved = ((await db.prepare("SELECT slug FROM saved WHERE user_id = ? ORDER BY created_at DESC").bind(user.id).all()).results || []).map((r) => r.slug);
  let style = null, prefs = {};
  try { style = prof.style_json ? JSON.parse(prof.style_json) : null; } catch (e) {}
  try { prefs = prof.prefs_json ? JSON.parse(prof.prefs_json) : {}; } catch (e) {}
  const hasAvatar = !!(env.PHOTOS && prof.avatar_key);
  return json({
    user: { first: user.first, last: user.last, email: user.email, birth_day: full && full.birth_day, birth_month: full && full.birth_month, since: full && full.created_at },
    profile: { province: prof.province || "", phone: prof.phone || "", city: prof.city || "", country: prof.country || "", bio: prof.bio || "", pronouns_note: "", avatar: hasAvatar, style, prefs },
    orders: orders.map((o) => ({ number: orderNo(o.id), status: o.status, currency: o.currency, total: o.total, items: safeParse(o.items_json, []), ship: safeParse(o.ship_json, null), at: o.created_at })),
    addresses, saved
  }, 200, { "cache-control": "no-store" });
}
function safeParse(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }

async function saveProfile(request, env) {
  const off = needDb(env); if (off) return off;
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in first." }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  const cur = (await env.DB.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.id).first()) || {};
  const next = {
    province: b.province !== undefined ? clean(b.province, 20) : cur.province || "",
    phone: b.phone !== undefined ? clean(b.phone, 40) : cur.phone || "",
    city: b.city !== undefined ? clean(b.city, 80) : cur.city || "",
    country: b.country !== undefined ? clean(b.country, 80) : cur.country || "",
    bio: b.bio !== undefined ? clean(b.bio, 280) : cur.bio || "",
    style_json: b.style !== undefined ? JSON.stringify(b.style).slice(0, 4000) : cur.style_json || "",
    prefs_json: b.prefs !== undefined ? JSON.stringify(b.prefs).slice(0, 4000) : cur.prefs_json || ""
  };
  await env.DB.prepare("INSERT INTO profiles (user_id, province, phone, city, country, bio, style_json, prefs_json, avatar_key, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET province=excluded.province, phone=excluded.phone, city=excluded.city, country=excluded.country, bio=excluded.bio, style_json=excluded.style_json, prefs_json=excluded.prefs_json, updated_at=excluded.updated_at")
    .bind(user.id, next.province, next.phone, next.city, next.country, next.bio, next.style_json, next.prefs_json, cur.avatar_key || "", new Date().toISOString()).run();
  if (b.first !== undefined || b.last !== undefined || b.birth_day !== undefined) {
    const first = clean(b.first, 60) || user.first, last = clean(b.last, 60) || user.last;
    await env.DB.prepare("UPDATE users SET first = ?, last = ?, birth_day = ?, birth_month = ? WHERE id = ?")
      .bind(first, last, parseInt(b.birth_day, 10) || null, parseInt(b.birth_month, 10) || null, user.id).run();
  }
  // Keep the Brevo contact in step with the account.
  try {
    const u = await env.DB.prepare("SELECT first, last, birth_day, birth_month FROM users WHERE id = ?").bind(user.id).first();
    await addToBrevo(env, user.email, { first: u && u.first, last: u && u.last, birth_day: u && u.birth_day, birth_month: u && u.birth_month, city: next.city, country: next.country, phone: next.phone, style: next.province }, "Zibura Accounts");
  } catch (e) {}
  return json({ ok: true });
}

async function avatarPost(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "upload", 20, 3600); if (limited) return limited;
  if (!env.PHOTOS) return json({ error: "Photo storage is being set up." }, 503);
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in first." }, 401);
  let form; try { form = await request.formData(); } catch (e) { return json({ error: "The photo could not be read." }, 400); }
  const file = form.get("photo");
  if (!file || typeof file === "string" || file.size < 500 || file.size > 2 * 1024 * 1024) return json({ error: "Please choose a photo under 2 MB." }, 400);
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return json({ error: "Please choose a JPG, PNG, or WebP photo." }, 400);
  const key = "avatars/" + user.id;
  const bytes = await file.arrayBuffer();
  const kind = imageKind(bytes);
  if (!kind) return json({ error: "Please choose a JPG, PNG, or WebP photo." }, 400);
  await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: kind } });
  await env.DB.prepare("INSERT INTO profiles (user_id, avatar_key, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET avatar_key = excluded.avatar_key, updated_at = excluded.updated_at")
    .bind(user.id, key, new Date().toISOString()).run();
  return json({ ok: true });
}
async function avatarGet(request, env) {
  const user = await currentUser(request, env);
  if (!user || !env.PHOTOS) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS.get("avatars/" + user.id);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=60", ...IMAGE_HEADERS } });
}

async function addressPost(request, env) {
  const off = needDb(env); if (off) return off;
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in first." }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  if (b.action === "delete") {
    await env.DB.prepare("DELETE FROM addresses WHERE id = ? AND user_id = ?").bind(parseInt(b.id, 10) || 0, user.id).run();
    return json({ ok: true });
  }
  if (b.action === "default") {
    await env.DB.prepare("UPDATE addresses SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE user_id = ?").bind(parseInt(b.id, 10) || 0, user.id).run();
    return json({ ok: true });
  }
  const a = { label: clean(b.label, 40) || "Home", name: clean(b.name, 80), line1: clean(b.line1, 120), line2: clean(b.line2, 120), city: clean(b.city, 80), region: clean(b.region, 80), postal: clean(b.postal, 20), country: clean(b.country, 60), phone: clean(b.phone, 40) };
  if (!a.name || !a.line1 || !a.city || !a.postal || !a.country) return json({ error: "Please add a name, street address, city, postal code, and country." }, 400);
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM addresses WHERE user_id = ?").bind(user.id).first();
  if (!b.id && count.n >= 10) return json({ error: "You can keep up to 10 addresses." }, 400);
  if (b.id) {
    await env.DB.prepare("UPDATE addresses SET label=?, name=?, line1=?, line2=?, city=?, region=?, postal=?, country=?, phone=? WHERE id=? AND user_id=?")
      .bind(a.label, a.name, a.line1, a.line2, a.city, a.region, a.postal, a.country, a.phone, parseInt(b.id, 10) || 0, user.id).run();
  } else {
    await env.DB.prepare("INSERT INTO addresses (user_id, label, name, line1, line2, city, region, postal, country, phone, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(user.id, a.label, a.name, a.line1, a.line2, a.city, a.region, a.postal, a.country, a.phone, count.n === 0 ? 1 : 0).run();
  }
  return json({ ok: true });
}

async function savedPost(request, env) {
  const off = needDb(env); if (off) return off;
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in first." }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The request could not be read." }, 400); }
  const slug = clean(b.slug, 80);
  if (!slug) return json({ error: "Missing product." }, 400);
  const row = await env.DB.prepare("SELECT 1 AS x FROM saved WHERE user_id = ? AND slug = ?").bind(user.id, slug).first();
  if (row) { await env.DB.prepare("DELETE FROM saved WHERE user_id = ? AND slug = ?").bind(user.id, slug).run(); return json({ ok: true, saved: false }); }
  await env.DB.prepare("INSERT INTO saved (user_id, slug, created_at) VALUES (?, ?, ?)").bind(user.id, slug, new Date().toISOString()).run();
  return json({ ok: true, saved: true });
}

async function passwordPost(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "password", 10, 900); if (limited) return limited;
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in first." }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  const row = await env.DB.prepare("SELECT salt, pass_hash FROM users WHERE id = ?").bind(user.id).first();
  if (!row || !safeEqual(await hashPassword(String(b.current || ""), row.salt), row.pass_hash)) return json({ error: "Your current password does not match." }, 403);
  const next = String(b.next || "");
  if (next.length < 8 || next.length > 200) return json({ error: "Your new password needs at least 8 characters." }, 400);
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.prepare("UPDATE users SET salt = ?, pass_hash = ? WHERE id = ?").bind(salt, await hashPassword(next, salt), user.id).run();
  // Other devices sign out after a password change. This device stays signed in.
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?").bind(user.id, await sha256(cookieValue(request, "zs"))).run();
  return json({ ok: true });
}

// ---------- Password reset by email (Brevo) ----------
async function sendMail(env, to, subject, html) {
  if (!env.BREVO_API_KEY || !env.MAIL_FROM) return false;
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Zibura", email: env.MAIL_FROM }, to: [{ email: to }], subject, htmlContent: html })
  });
  if (!res.ok) console.log("Brevo email failed", res.status, (await res.text()).slice(0, 200));
  return res.ok;
}
// Sends one of the designed Brevo templates. Returns false if Brevo refuses (for example the template is not active yet).
const TPL = { accountWelcome: 2, applicationReceived: 3, cardReady: 4, orderConfirmation: 5, waitlistThanks: 31 };
async function sendTemplate(env, to, templateId, params, scheduledAt) {
  if (!env.BREVO_API_KEY) return false;
  try {
    const body = { templateId, to: [{ email: to }], params: params || {} };
    if (scheduledAt) body.scheduledAt = scheduledAt;
    const res = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) console.log("Brevo template " + templateId + " failed", res.status, (await res.text()).slice(0, 200));
    return res.ok;
  } catch (e) { console.log("Brevo template error", String(e)); return false; }
}

// ---------- Brevo as the CRM: every sign up becomes a contact with its details, on a named list ----------
const BREVO = "https://api.brevo.com/v3";
const BREVO_ATTRS = { COUNTRY: "text", CITY: "text", BIRTH_DAY: "float", BIRTH_MONTH: "float", BIRTHDAY: "date", SOURCE: "text", STYLE: "text", SMS_CONSENT: "boolean", JOINED: "date", ZI_CARD_STATUS: "text", ZI_CARD_ID: "text", ORDER_COUNT: "float", LAST_ORDER: "date", LAST_PRODUCT: "text", POSTED: "text" };
let brevoReady = null; const brevoLists = {};
function brevoHeaders(env) { return { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" }; }
async function brevoSetup(env) {
  // Creates any missing contact fields once per worker start. Safe to repeat.
  if (brevoReady) return brevoReady;
  brevoReady = (async () => {
    try {
      const r = await fetch(BREVO + "/contacts/attributes", { headers: brevoHeaders(env) });
      const have = r.ok ? ((await r.json()).attributes || []).map((a) => String(a.name).toUpperCase()) : [];
      for (const [name, type] of Object.entries(BREVO_ATTRS)) {
        if (have.includes(name)) continue;
        const c = await fetch(BREVO + "/contacts/attributes/normal/" + name, { method: "POST", headers: brevoHeaders(env), body: JSON.stringify({ type }) });
        if (!c.ok) console.log("Brevo field " + name + " not created", c.status);
      }
    } catch (e) { console.log("Brevo setup error", String(e)); }
    return true;
  })();
  return brevoReady;
}
async function brevoListId(env, name) {
  // Finds the list by name, or creates it in the first folder.
  if (brevoLists[name]) return brevoLists[name];
  try {
    const r = await fetch(BREVO + "/contacts/lists?limit=50&offset=0", { headers: brevoHeaders(env) });
    const lists = r.ok ? (await r.json()).lists || [] : [];
    const hit = lists.find((l) => l.name === name);
    if (hit) return (brevoLists[name] = hit.id);
    const f = await fetch(BREVO + "/contacts/folders?limit=1&offset=0", { headers: brevoHeaders(env) });
    const folderId = f.ok ? ((await f.json()).folders || [{ id: 1 }])[0].id : 1;
    const c = await fetch(BREVO + "/contacts/lists", { method: "POST", headers: brevoHeaders(env), body: JSON.stringify({ name, folderId }) });
    if (c.ok) return (brevoLists[name] = (await c.json()).id);
  } catch (e) { console.log("Brevo list error", String(e)); }
  return null;
}
// d: { first, last, country, city, birth_day, birth_month, phone, style, source, sms, joined }
async function addToBrevo(env, email, d, listName) {
  if (!env.BREVO_API_KEY) return false;
  try {
    await brevoSetup(env);
    const listId = await brevoListId(env, listName);
    const attrs = {};
    if (d.first) attrs.FIRSTNAME = d.first;
    if (d.source) attrs.SOURCE = d.source;
    if (d.last) attrs.LASTNAME = d.last;
    if (d.country) attrs.COUNTRY = d.country;
    if (d.city) attrs.CITY = d.city;
    if (d.birth_day) attrs.BIRTH_DAY = d.birth_day;
    if (d.birth_month) attrs.BIRTH_MONTH = d.birth_month;
    if (d.birth_day && d.birth_month) attrs.BIRTHDAY = "2000-" + String(d.birth_month).padStart(2, "0") + "-" + String(d.birth_day).padStart(2, "0");
    if (d.style) attrs.STYLE = d.style;
    if (d.sms !== undefined) attrs.SMS_CONSENT = !!d.sms;
    if (d.joined) attrs.JOINED = String(d.joined).slice(0, 10);
    if (d.card_status) attrs.ZI_CARD_STATUS = d.card_status;
    if (d.card_id) attrs.ZI_CARD_ID = d.card_id;
    if (d.order_count) attrs.ORDER_COUNT = d.order_count;
    if (d.last_order) attrs.LAST_ORDER = String(d.last_order).slice(0, 10);
    if (d.last_product) attrs.LAST_PRODUCT = String(d.last_product).slice(0, 200);
    if (d.posted) attrs.POSTED = d.posted;
    const phone = String(d.phone || "").replace(/[^\d+]/g, "");
    if (/^\+\d{8,15}$/.test(phone)) attrs.SMS = phone;
    const body = { email, attributes: attrs, updateEnabled: true };
    if (listId) body.listIds = [listId];
    let res = await fetch(BREVO + "/contacts", { method: "POST", headers: brevoHeaders(env), body: JSON.stringify(body) });
    if (!res.ok && attrs.SMS) { delete attrs.SMS; res = await fetch(BREVO + "/contacts", { method: "POST", headers: brevoHeaders(env), body: JSON.stringify(body) }); }
    if (!res.ok) console.log("Brevo contact sync failed", res.status, (await res.text()).slice(0, 200));
    return res.ok;
  } catch (e) { console.log("Brevo contact sync error", String(e)); return false; }
}
// Admin: sends everyone already in the database to Brevo. Run once after deploying.
// Brevo tells us when someone unsubscribes or an address bounces. We ask Brevo to confirm before changing anything.
async function brevoWebhook(request, env) {
  if (!env.DB || !env.BREVO_API_KEY) return json({ ok: true });
  let ev; try { ev = JSON.parse(await request.text()); } catch (e) { return json({ error: "Bad body." }, 400); }
  const email = String((ev && ev.email) || "").trim().toLowerCase();
  const kind = String((ev && ev.event) || "").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !/unsub|hard_bounce|spam|blocked|invalid/.test(kind)) return json({ ok: true });
  const r = await fetch(BREVO + "/contacts/" + encodeURIComponent(email), { headers: brevoHeaders(env) });
  if (!r.ok) return json({ ok: true });
  const c = await r.json();
  const gone = c.emailBlacklisted === true || (Array.isArray(c.listUnsubscribed) && c.listUnsubscribed.length > 0);
  if (!gone) return json({ ok: true });
  try {
    await env.DB.prepare("UPDATE waitlist SET email_consent = 0, sms_consent = 0 WHERE email = ?").bind(email).run();
    await env.DB.prepare("DELETE FROM subscribers WHERE email = ?").bind(email).run();
  } catch (e) { console.log("Unsubscribe update failed", String(e)); return json({ error: "Try again." }, 500); }
  return json({ ok: true });
}
async function syncCard(env, appId) {
  try {
    const r = await env.DB.prepare("SELECT u.email, u.first, u.last, a.status, a.card_id FROM applications a JOIN users u ON u.id = a.user_id WHERE a.id = ?").bind(appId).first();
    if (r) await addToBrevo(env, r.email, { first: r.first, last: r.last, card_status: r.status, card_id: r.card_id }, "Zibura Accounts");
  } catch (e) { console.log("Card sync error", String(e)); }
}
async function brevoBackfill(request, env) {
  if (!isAdmin(request, env)) return json({ error: "Not allowed." }, 401);
  if (!env.DB || !env.BREVO_API_KEY) return json({ error: "The database or the Brevo key is not set." }, 503);
  const out = { waitlist: 0, newsletter: 0, accounts: 0, community: 0, customers: 0, failed: 0 };
  const w = await env.DB.prepare("SELECT email, first, last, country, city, birth_day, birth_month, phone, sms_consent, province, created_at FROM waitlist WHERE email_consent = 1").all();
  for (const r of w.results || []) { (await addToBrevo(env, r.email, { first: r.first, last: r.last, country: r.country, city: r.city, birth_day: r.birth_day, birth_month: r.birth_month, phone: r.phone, sms: r.sms_consent, style: r.province, source: "waitlist", joined: r.created_at }, "Zibura Waitlist")) ? out.waitlist++ : out.failed++; }
  const n = await env.DB.prepare("SELECT email, first, province, created_at FROM subscribers").all();
  for (const r of n.results || []) { (await addToBrevo(env, r.email, { first: r.first, style: r.province, source: "newsletter", joined: r.created_at }, "Zibura Newsletter")) ? out.newsletter++ : out.failed++; }
  const u = await env.DB.prepare("SELECT u.email, u.first, u.last, u.birth_day, u.birth_month, u.created_at, p.city, p.country, p.phone, p.province, a.status AS card_status, a.card_id FROM users u LEFT JOIN profiles p ON p.user_id = u.id LEFT JOIN applications a ON a.user_id = u.id").all();
  for (const r of u.results || []) { (await addToBrevo(env, r.email, { first: r.first, last: r.last, birth_day: r.birth_day, birth_month: r.birth_month, city: r.city, country: r.country, phone: r.phone, style: r.province, card_status: r.card_status, card_id: r.card_id, source: "account", joined: r.created_at }, "Zibura Accounts")) ? out.accounts++ : out.failed++; }
  const c = await env.DB.prepare("SELECT email, name, kind, MIN(created_at) AS first_at FROM submissions WHERE email != '' GROUP BY email").all();
  for (const r of c.results || []) { (await addToBrevo(env, r.email, { first: String(r.name || "").split(/\s+/)[0], posted: r.kind, source: r.kind === "story" ? "how-we-linked" : "signup", joined: r.first_at }, "Zibura Community")) ? out.community++ : out.failed++; }
  const o = await env.DB.prepare("SELECT email, COUNT(*) AS n, MAX(created_at) AS last_at FROM orders WHERE email IS NOT NULL AND email != '' AND status != 'pending' GROUP BY email").all();
  for (const r of o.results || []) { (await addToBrevo(env, r.email, { order_count: r.n, last_order: r.last_at, source: "order" }, "Zibura Customers")) ? out.customers++ : out.failed++; }
  return json({ ok: true, ...out });
}
async function notifyOwner(env, subject, lines) {
  if (!env.NOTIFY_TO) return false;
  const html = "<p>" + lines.map((l) => String(l).replace(/[<>&]/g, "")).join("</p><p>") + "</p>";
  return sendMail(env, env.NOTIFY_TO, subject, html);
}
async function status(env) {
  const out = { database: !!env.DB, photos: !!env.PHOTOS, mail: !!(env.BREVO_API_KEY && env.MAIL_FROM), mailFrom: env.MAIL_FROM ? String(env.MAIL_FROM).replace(/^.*@/, "@") : null, notify: !!env.NOTIFY_TO, admin: !!env.ADMIN_KEY, stripe: !!env.STRIPE_SECRET_KEY, stripeWebhook: !!env.STRIPE_WEBHOOK_SECRET, tables: {} };
  if (env.DB) {
    for (const t of ["waitlist", "users", "sessions", "postcards", "submissions", "subscribers", "password_resets", "rate_limits"]) {
      try { await env.DB.prepare("SELECT 1 FROM " + t + " LIMIT 1").first(); out.tables[t] = true; } catch (e) { out.tables[t] = false; }
    }
  }
  return json(out);
}
async function forgotPassword(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "forgot", 5, 3600); if (limited) return limited;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  const email = clean(b.email, 160).toLowerCase();
  const done = json({ ok: true });
  if (!emailOk(email)) return done;
  const user = await env.DB.prepare("SELECT id, first FROM users WHERE email = ?").bind(email).first();
  if (!user) return done;
  const recent = await env.DB.prepare("SELECT created_at FROM password_resets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").bind(user.id).first();
  if (recent && Date.now() - recent.created_at < 60000) return done;
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256(token), user.id, Date.now() + 3600000, Date.now()).run();
  const link = new URL(request.url).origin + "/reset/?token=" + token;
  await sendMail(env, email, "Reset your Zibura password",
    "<p>Hello " + user.first.replace(/[<>&]/g, "") + ",</p><p>Republic Administration received a request to reset your password. Use the link below within one hour.</p><p><a href=\"" + link + "\">Reset my password</a></p><p>If you did not ask for this, you can ignore this email. Your password stays the same.</p>");
  return done;
}
async function resetPassword(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "reset", 10, 3600); if (limited) return limited;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  const password = String(b.password || "");
  if (password.length < 8 || password.length > 200) return json({ error: "Your new password needs at least 8 characters." }, 400);
  const row = await env.DB.prepare("SELECT user_id, expires_at FROM password_resets WHERE token_hash = ?").bind(await sha256(String(b.token || ""))).first();
  if (!row || row.expires_at < Date.now()) return json({ error: "This reset link has expired. Ask for a new one." }, 400);
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.prepare("UPDATE users SET salt = ?, pass_hash = ? WHERE id = ?").bind(salt, await hashPassword(password, salt), row.user_id).run();
  await env.DB.prepare("DELETE FROM password_resets WHERE user_id = ?").bind(row.user_id).run();
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(row.user_id).run();
  return json({ ok: true });
}

async function deleteAccount(request, env) {
  const off = needDb(env); if (off) return off;
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in first." }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  const limited = await tooMany(env, request, "password", 10, 900); if (limited) return limited;
  const row = await env.DB.prepare("SELECT salt, pass_hash FROM users WHERE id = ?").bind(user.id).first();
  if (!row || !safeEqual(await hashPassword(String(b.password || ""), row.salt), row.pass_hash)) return json({ error: "Your password does not match." }, 403);
  for (const t of ["sessions", "applications", "profiles", "addresses", "saved", "orders", "password_resets"]) {
    await env.DB.prepare("DELETE FROM " + t + " WHERE user_id = ?").bind(user.id).run();
  }
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id).run();
  if (env.PHOTOS) { await env.PHOTOS.delete("photos/" + user.id); await env.PHOTOS.delete("avatars/" + user.id); }
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}


async function waitlist(request, env) {
  if (!env.DB) {
    return json({ error: "The waitlist is being set up. Please check back soon." }, 503);
  }
  const limited = await tooMany(env, request, "waitlist", 10, 3600); if (limited) return limited;
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "The form could not be read." }, 400);
  }
  if (body.website) return json({ ok: true });
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const first = clean(body.first, 60) || "Friend";
  const last = clean(body.last, 60);
  const email = clean(body.email, 160).toLowerCase();
  const country = clean(body.country, 60);
  const city = clean(body.city, 80);
  const day = parseInt(body.birth_day, 10) || null;
  const month = parseInt(body.birth_month, 10) || null;
  const phone = clean(body.phone, 30).replace(/[^\d+()\-\s]/g, "");
  const emailOk = body.email_consent ? 1 : 0;
  const smsOk = phone && body.sms_consent ? 1 : 0;
  const province = ["Minimalist", "Classicist", "Maximalist", "Romantic", "Provocateur", "Naturalist", "Mover", "Colourist", "Avant-gardist", "Easy Dresser", "Ripple", "Glow", "Blaze", "Bloom", "Dash", "Swirl", "Composed", "Warm", "Bold", "Grounded", "Playful", "Layered"].includes(body.province || body.leaning) ? (body.province || body.leaning) : null;
  if (!first || !last || !country || !city || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return json({ error: "Please complete every field with a valid email." }, 400);
  }
  if (!emailOk) return json({ error: "Please tick the box to receive news from Zi Republic." }, 400);
  if ((day && (day < 1 || day > 31)) || (month && (month < 1 || month > 12))) {
    return json({ error: "Please check your birthday." }, 400);
  }
  try {
    await env.DB.prepare(
      "INSERT INTO waitlist (email, first, last, country, city, birth_day, birth_month, phone, email_consent, sms_consent, province, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(email, first, last, country, city, day, month, phone || null, emailOk, smsOk, province, new Date().toISOString()).run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) {
      await env.DB.prepare("UPDATE waitlist SET province = COALESCE(?, province), birth_day = COALESCE(?, birth_day), birth_month = COALESCE(?, birth_month), phone = COALESCE(?, phone), sms_consent = MAX(sms_consent, ?) WHERE email = ?")
        .bind(province, day, month, phone || null, smsOk, email).run();
      return json({ ok: true, again: true });
    }
    if (String(e).includes("no such column") || String(e).includes("no such table")) {
      return json({ error: "The database needs its update. Run launch.sql in the D1 Console, then try again." }, 500);
    }
    return json({ error: "Something went wrong on our side. Try again in a moment." }, 500);
  }
  try {
    const sent = await sendTemplate(env, email, TPL.waitlistThanks, { FIRSTNAME: first });
    if (!sent) await sendMail(env, email, "You are on the Zibura waitlist",
      "<p>Hi " + first.replace(/[<>&]/g, "") + ",</p><p>You are on the list for The Link. Waitlist members shop first.</p><p>We will email you as soon as the shop opens.</p><p>Warm regards,<br>Zibura</p>");
    await notifyOwner(env, "New waitlist sign up", [first + " " + last + " (" + email + ")", city + ", " + country]);
  } catch (e) {}
  await addToBrevo(env, email, { first, last, country, city, birth_day: day, birth_month: month, phone, sms: smsOk, style: province, source: "waitlist", joined: new Date().toISOString() }, "Zibura Waitlist");
  return json({ ok: true });
}

async function submitPost(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "submit", 10, 3600); if (limited) return limited;
  let body; try { body = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  if (body.website) return json({ ok: true });
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const kind = body.kind === "story" || body.kind === "rsvp" || body.kind === "linktype" ? body.kind : null;
  if (!kind) return json({ error: "The form could not be read." }, 400);
  const name = clean(body.name, 60), email = clean(body.email, 160).toLowerCase();
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Please add your name and a valid email." }, 400);
  const data = kind === "story" ? { friend: clean(body.friend, 60), story: clean(body.story, 600), consent: !!body.consent } : kind === "linktype" ? { category: clean(body.category, 30), type: clean(body.type, 80), line: clean(body.line, 200), consent: !!body.consent } : {};
  if (kind === "linktype" && !data.type) return json({ error: "Please tell us the kind of link you are." }, 400);
  if (kind === "story" && (!data.story || !data.friend || !data.consent)) return json({ error: "Please fill in every field." }, 400);
  try {
    await env.DB.prepare("INSERT INTO submissions (kind, name, email, data, created_at) VALUES (?, ?, ?, ?, ?)").bind(kind, name, email, JSON.stringify(data), new Date().toISOString()).run();
  } catch (e) {
    if (String(e).includes("no such table")) return json({ error: "The database needs its update. Run launch.sql in the D1 Console, then try again." }, 500);
    return json({ error: "Something went wrong on our side. Try again in a moment." }, 500);
  }
  if (kind !== "linktype" || data.consent) await addToBrevo(env, email, { first: name, source: kind === "story" ? "how-we-linked" : kind === "linktype" ? "link-type" : "signup", joined: new Date().toISOString() }, "Zibura Community");
  await notifyOwner(env, "New " + (kind === "story" ? "How We Linked story" : kind === "linktype" ? "link type" : "sign up") + " from " + name, [name + " (" + email + ")", data.story || (data.type ? (data.category ? data.category + ": " : "") + data.type + (data.line ? " | " + data.line : "") : "")]);
  return json({ ok: true });
}
async function postcardPost(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "postcard", 5, 3600); if (limited) return limited;
  let form; try { form = await request.formData(); } catch (e) { return json({ error: "The postcard could not be read." }, 400); }
  if (form.get("website")) return json({ ok: true });
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const where = clean(form.get("where"), 80), story = clean(form.get("story"), 400), sign = clean(form.get("sign"), 60);
  if (!where || !story || !sign) return json({ error: "Please fill in every field." }, 400);
  if (!form.get("consent")) return json({ error: "Please confirm the photo box before sending." }, 400);
  const file = form.get("photo");
  if (!file || typeof file === "string" || file.size < 500 || file.size > 5 * 1024 * 1024) return json({ error: "Please choose a photo under 5 MB." }, 400);
  if (!env.PHOTOS) return json({ error: "Photo storage is being set up." }, 503);
  const bytes = await file.arrayBuffer();
  const kind = imageKind(bytes);
  if (!kind) return json({ error: "Please choose a JPG, PNG, or WebP photo." }, 400);
  const key = "postcards/" + crypto.randomUUID();
  await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: kind } });
  try {
    await env.DB.prepare("INSERT INTO postcards (photo_key, place, story, signed, consent, status, created_at) VALUES (?, ?, ?, ?, 1, 'pending', ?)")
      .bind(key, where, story, sign, new Date().toISOString()).run();
  } catch (e) {
    if (String(e).includes("no such table")) return json({ error: "The database needs its update. Run launch.sql in the D1 Console, then try again." }, 500);
    return json({ error: "Something went wrong on our side. Try again in a moment." }, 500);
  }
  await notifyOwner(env, "New postcard from " + sign, [where, story]);
  return json({ ok: true });
}
async function subscribe(request, env) {
  if (!env.DB) return json({ error: "Sign up is being set up. Please check back soon." }, 503);
  const limited = await tooMany(env, request, "subscribe", 10, 3600); if (limited) return limited;
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  if (body.website) return json({ ok: true });
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const first = clean(body.first, 60) || "Friend";
  const email = clean(body.email, 160).toLowerCase();
  const province = ["Minimalist", "Classicist", "Maximalist", "Romantic", "Provocateur", "Naturalist", "Mover", "Colourist", "Avant-gardist", "Easy Dresser", "Ripple", "Glow", "Blaze", "Bloom", "Dash", "Swirl", "Composed", "Warm", "Bold", "Grounded", "Playful", "Layered"].includes(body.province || body.leaning) ? (body.province || body.leaning) : null;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Please add a valid email." }, 400);
  if (!body.email_consent) return json({ error: "Please tick the box to receive news from Zi Republic." }, 400);
  try {
    await env.DB.prepare("INSERT INTO subscribers (email, first, province, created_at) VALUES (?, ?, ?, ?)")
      .bind(email, first, province, new Date().toISOString()).run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return json({ ok: true, again: true });
    if (String(e).includes("no such table")) return json({ error: "The database needs its update. Run launch.sql in the D1 Console, then try again." }, 500);
    return json({ error: "Something went wrong on our side. Try again in a moment." }, 500);
  }
  try {
    await sendMail(env, email, "You are on the Zibura list",
      "<p>Hi " + first.replace(/[<>&]/g, "") + ",</p><p>Thank you for joining. We will send you the Zi Memo and The Link news.</p><p>Warm regards,<br>Zibura</p>");
    await notifyOwner(env, "New email sign up", [first + " (" + email + ")"]);
  } catch (e) {}
  await addToBrevo(env, email, { first, style: province, source: "newsletter", joined: new Date().toISOString() }, "Zibura Newsletter");
  return json({ ok: true });
}

async function reviewsGet(url, env) {
  if (!env.DB) return json({ reviews: [], count: 0, avg: 0, dist: [0, 0, 0, 0, 0] });
  const slug = String(url.searchParams.get("slug") || "").slice(0, 80);
  const rows = await env.DB.prepare(
    "SELECT name, rating, title, body, created_at FROM reviews WHERE slug = ? ORDER BY id DESC LIMIT 100"
  ).bind(slug).all();
  const list = rows.results || [];
  const dist = [0, 0, 0, 0, 0];
  let sum = 0;
  list.forEach((r) => { dist[r.rating - 1] += 1; sum += r.rating; });
  return json({ reviews: list, count: list.length, avg: list.length ? sum / list.length : 0, dist }, 200, { "cache-control": "no-store" });
}

async function ratingsGet(env) {
  if (!env.DB) return json({});
  const rows = await env.DB.prepare("SELECT slug, COUNT(*) AS n, AVG(rating) AS avg FROM reviews GROUP BY slug").all();
  const out = {};
  (rows.results || []).forEach((r) => { out[r.slug] = { count: r.n, avg: r.avg }; });
  return json(out, 200, { "cache-control": "public, max-age=60" });
}

async function reviewPost(request, env) {
  if (!env.DB) return json({ error: "Reviews are being set up. Please check back soon." }, 503);
  const limited = await tooMany(env, request, "review", 5, 3600); if (limited) return limited;
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "The review could not be read." }, 400); }
  if (body.website) return json({ ok: true });
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const slug = clean(body.slug, 80);
  const name = clean(body.name, 60);
  const title = clean(body.title, 100);
  const text = clean(body.body, 1500);
  const rating = parseInt(body.rating, 10);
  if (!slug || !name || !title || text.length < 10 || !(rating >= 1 && rating <= 5)) {
    return json({ error: "Please add a rating, your name, a headline, and a comment of at least 10 characters." }, 400);
  }
  const origin = new URL(request.url).origin;
  const cat = await (await env.ASSETS.fetch(new URL("/catalog.json", origin))).json();
  if (!cat.some((p) => p.slug === slug)) return json({ error: "That product could not be found." }, 400);
  await env.DB.prepare(
    "INSERT INTO reviews (slug, name, rating, title, body, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(slug, name, rating, title, text, new Date().toISOString()).run();
  return json({ ok: true });
}

// ---------- Accounts, applications, and the Zi Card ----------
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s) => new Uint8Array((s.match(/../g) || []).map((h) => parseInt(h, 16)));

async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(saltHex), iterations: 100000 }, key, 256);
  return hex(bits);
}
async function sha256(text) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
function cookieValue(request, name) {
  const m = (request.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + name + "=([^;]+)"));
  return m ? m[1] : "";
}
function sessionCookie(token, maxAge) {
  return "zs=" + token + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + maxAge;
}
async function currentUser(request, env) {
  if (!env.DB) return null;
  const token = cookieValue(request, "zs");
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT u.id, u.email, u.first, u.last FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?"
  ).bind(await sha256(token), Date.now()).first();
  return row || null;
}
async function startSession(env, userId) {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const token = hex(raw);
  const maxAge = 60 * 60 * 24 * 30;
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(token), userId, Date.now() + maxAge * 1000).run();
  return sessionCookie(token, maxAge);
}
const needDb = (env) => (env.DB ? null : json({ error: "Accounts are being set up. Please check back soon." }, 503));
const clean = (v, n) => String(v || "").trim().slice(0, n);
const emailOk = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

async function signup(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "signup", 5, 3600); if (limited) return limited;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  const email = clean(b.email, 160).toLowerCase();
  const first = clean(b.first, 60), last = clean(b.last, 60);
  const password = String(b.password || "");
  const bday = parseInt(b.birth_day, 10) || null, bmonth = parseInt(b.birth_month, 10) || null;
  if (!first || !last || !emailOk(email) || password.length < 8 || password.length > 200) {
    return json({ error: "Please add your name, a valid email, and a password of at least 8 characters." }, 400);
  }
  const exists = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (exists) return json({ error: "An account with that email already exists. Try signing in." }, 409);
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashPassword(password, salt);
  const res = await env.DB.prepare("INSERT INTO users (email, first, last, salt, pass_hash, birth_day, birth_month, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(email, first, last, salt, hash, bday, bmonth, new Date().toISOString()).run();
  const id = res.meta.last_row_id;
  const cookie = await startSession(env, id);
  await addToBrevo(env, email, { first, last, birth_day: bday, birth_month: bmonth, source: "account", joined: new Date().toISOString() }, "Zibura Accounts");
  await sendTemplate(env, email, TPL.accountWelcome, { FIRSTNAME: first });
  return json({ ok: true }, 200, { "set-cookie": cookie });
}

async function login(request, env) {
  const off = needDb(env); if (off) return off;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "The form could not be read." }, 400); }
  const email = clean(b.email, 160).toLowerCase();
  const ip = clientIp(request);
  if ((await rateCount(env, "login-ip:" + ip, 900, true)) > 40 || (await rateCount(env, "login:" + ip + ":" + (await sha256(email)).slice(0, 16), 900, true)) > 8) {
    return json({ error: "Too many attempts. Please wait a few minutes and try again." }, 429, { "retry-after": "900" });
  }
  const u = await env.DB.prepare("SELECT id, salt, pass_hash FROM users WHERE email = ?").bind(email).first();
  const bad = json({ error: "The email or password is incorrect. Try again or reset your password." }, 401);
  // The same work runs whether or not the email exists, so response time does not reveal which emails have accounts.
  const hash = await hashPassword(String(b.password || ""), u ? u.salt : "00".repeat(16));
  if (!u || !safeEqual(hash, u.pass_hash)) return bad;
  return json({ ok: true }, 200, { "set-cookie": await startSession(env, u.id) });
}

async function logout(request, env) {
  if (env.DB) {
    const token = cookieValue(request, "zs");
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  }
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}

function cardView(app, env) {
  if (!app || app.status !== "approved") return null;
  const d = new Date(app.decided_at);
  const mo = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
  const years = parseInt(env.CARD_VALID_YEARS, 10) || 5;
  return { id: app.card_id, name: app.name, issued: mo[d.getUTCMonth()] + " " + d.getUTCFullYear(), status: "ZI RESIDENT", validity: mo[d.getUTCMonth()].slice(0, 3) + " " + (d.getUTCFullYear() + years), title: app.title || "" };
}

async function me(request, env) {
  const off = needDb(env); if (off) return off;
  const user = await currentUser(request, env);
  if (!user) return json({ user: null }, 200, { "cache-control": "no-store" });
  const app = await env.DB.prepare("SELECT status, name, submitted_at, decided_at, card_id, title FROM applications WHERE user_id = ?").bind(user.id).first();
  // A card is released on its release date, which is set when the application arrives.
  const released = !!(app && app.status === "approved" && app.decided_at && new Date(app.decided_at) <= new Date());
  return json({
    user: { first: user.first, last: user.last, email: user.email },
    open: env.APPLICATIONS_OPEN !== "false",
    application: app ? { status: released ? app.status : (app.status === "approved" ? "pending" : app.status), name: app.name, submitted_at: app.submitted_at } : null,
    card: released ? cardView(app, env) : null
  }, 200, { "cache-control": "no-store" });
}

async function apply(request, env) {
  const off = needDb(env); if (off) return off;
  const limited = await tooMany(env, request, "upload", 20, 3600); if (limited) return limited;
  if (!env.PHOTOS) return json({ error: "Applications are being set up. Please check back soon." }, 503);
  if (env.APPLICATIONS_OPEN === "false") return json({ error: "Applications are paused right now." }, 403);
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in first." }, 401);
  let form; try { form = await request.formData(); } catch (e) { return json({ error: "The application could not be read." }, 400); }
  const file = form.get("photo");
  const name = clean(form.get("name"), 80) || (user.first + " " + user.last);
  if (!file || typeof file === "string" || file.size < 1000 || file.size > 3 * 1024 * 1024) {
    return json({ error: "Please upload a portrait photo under 3 MB." }, 400);
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return json({ error: "Please upload a JPG, PNG, or WebP photo." }, 400);
  }
  const existing = await env.DB.prepare("SELECT status FROM applications WHERE user_id = ?").bind(user.id).first();
  if (existing && existing.status === "approved") return json({ error: "Your Zi Residency application is already approved." }, 409);
  const key = "photos/" + user.id;
  const bytes = await file.arrayBuffer();
  const kind = imageKind(bytes);
  if (!kind) return json({ error: "Please upload a JPG, PNG, or WebP photo." }, 400);
  await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: kind } });
  const now = new Date().toISOString();
  if (existing) {
    await env.DB.prepare("UPDATE applications SET status = 'pending', name = ?, photo_key = ?, submitted_at = ?, decided_at = NULL WHERE user_id = ?")
      .bind(name.toUpperCase(), key, now, user.id).run();
  } else {
    await env.DB.prepare("INSERT INTO applications (user_id, status, name, photo_key, submitted_at) VALUES (?, 'pending', ?, ?, ?)")
      .bind(user.id, name.toUpperCase(), key, now).run();
  }
  { const ap = await env.DB.prepare("SELECT id FROM applications WHERE user_id = ?").bind(user.id).first(); if (ap) await syncCard(env, ap.id); }
  if (env.AUTO_APPROVE !== "false") {
    const row = await env.DB.prepare("SELECT id FROM applications WHERE user_id = ?").bind(user.id).first();
    const hours = env.CARD_DELAY_HOURS !== undefined && env.CARD_DELAY_HOURS !== "" ? parseFloat(env.CARD_DELAY_HOURS) : 48;
    const readyAt = new Date(Date.now() + (isNaN(hours) ? 48 : hours) * 3600 * 1000);
    await approveApplication(env, row.id, readyAt);
    // Brevo can hold an email for up to 72 hours, so the Zi Card Ready email goes out when the card appears.
    if (readyAt.getTime() - Date.now() <= 71 * 3600 * 1000) await sendTemplate(env, user.email, TPL.cardReady, { FIRSTNAME: user.first }, readyAt.toISOString());
  }
  await sendTemplate(env, user.email, TPL.applicationReceived, { FIRSTNAME: user.first });
  return json({ ok: true });
}

// Member's own portrait, used when drawing the approved card.
async function ownPhoto(request, env) {
  const user = await currentUser(request, env);
  if (!user || !env.PHOTOS) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS.get("photos/" + user.id);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=300", ...IMAGE_HEADERS } });
}

// ---------- Admin (the Ministry of Republic Administration) ----------
function isAdmin(request, env) {
  const key = request.headers.get("x-admin-key") || "";
  return !!env.ADMIN_KEY && key.length > 0 && safeEqual(key, env.ADMIN_KEY);
}
// After 10 wrong keys from one address, that address is locked out for 15 minutes.
async function adminGate(request, env) {
  const k = "admin:" + clientIp(request);
  if ((await rateCount(env, k, 900, false)) >= 10) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429, { "retry-after": "900" });
  if (isAdmin(request, env)) return null;
  await rateCount(env, k, 900, true);
  return json({ error: "Not authorized." }, 401);
}
const base36 = (n) => n.toString(36).toUpperCase().padStart(6, "0");

async function adminList(request, env) {
  const gate = await adminGate(request, env); if (gate) return gate;
  const status = new URL(request.url).searchParams.get("status") || "pending";
  const rows = await env.DB.prepare(
    "SELECT a.id, a.status, a.name, a.submitted_at, a.decided_at, a.card_id, u.email, u.first, u.last FROM applications a JOIN users u ON u.id = a.user_id WHERE a.status = ? ORDER BY a.submitted_at ASC LIMIT 200"
  ).bind(status).all();
  return json({ applications: rows.results || [] }, 200, { "cache-control": "no-store" });
}
const ADMIN_SQL = {
  waitlist: ["Email, first, last, city, country, birth_day, birth_month, email_consent, sms_consent, phone, created_at", "SELECT email, first, last, city, country, birth_day AS day, birth_month AS month, email_consent AS email_ok, sms_consent AS sms_ok, phone, province AS style, created_at AS joined FROM waitlist ORDER BY id DESC LIMIT 2000"],
  accounts: ["", "SELECT u.email, u.first, u.last, u.birth_day AS day, u.birth_month AS month, p.city, p.country, p.phone, a.status AS zi_card, a.card_id, u.created_at AS joined FROM users u LEFT JOIN profiles p ON p.user_id = u.id LEFT JOIN applications a ON a.user_id = u.id ORDER BY u.id DESC LIMIT 2000"],
  newsletter: ["", "SELECT email, first, province AS style, created_at AS joined FROM subscribers ORDER BY id DESC LIMIT 2000"],
  community: ["", "SELECT kind, name, email, data, created_at AS sent FROM submissions ORDER BY id DESC LIMIT 2000"],
  orders: ["", "SELECT id AS number, email, status, currency, ROUND(total / 100.0, 2) AS total, items_json AS items, created_at AS ordered FROM orders WHERE status = 'paid' ORDER BY id DESC LIMIT 2000"],
  postcards: ["", "SELECT id, place, story, signed, status, created_at AS sent FROM postcards ORDER BY id DESC LIMIT 500"]
};
async function adminData(request, env) {
  const gate = await adminGate(request, env); if (gate) return gate;
  const kind = new URL(request.url).searchParams.get("kind") || "overview";
  if (kind === "overview") {
    const out = {};
    const q = { waitlist: "SELECT COUNT(*) AS n FROM waitlist", accounts: "SELECT COUNT(*) AS n FROM users", newsletter: "SELECT COUNT(*) AS n FROM subscribers", community: "SELECT COUNT(*) AS n FROM submissions", postcards: "SELECT COUNT(*) AS n FROM postcards", postcards_pending: "SELECT COUNT(*) AS n FROM postcards WHERE status = 'pending'", orders: "SELECT COUNT(*) AS n FROM orders WHERE status = 'paid'", cards_pending: "SELECT COUNT(*) AS n FROM applications WHERE status = 'pending'", cards_approved: "SELECT COUNT(*) AS n FROM applications WHERE status = 'approved'" };
    for (const [k, sql] of Object.entries(q)) { try { out[k] = (await env.DB.prepare(sql).first()).n; } catch (e) { out[k] = 0; } }
    return json({ overview: out }, 200, { "cache-control": "no-store" });
  }
  const spec = ADMIN_SQL[kind]; if (!spec) return json({ error: "Unknown list." }, 400);
  let rows = [];
  try { rows = (await env.DB.prepare(spec[1]).all()).results || []; } catch (e) { return json({ rows: [], error: "This list is not set up yet." }, 200); }
  return json({ rows }, 200, { "cache-control": "no-store" });
}
async function adminPostcardPhoto(request, env) {
  const gate = await adminGate(request, env); if (gate) return gate;
  const id = parseInt(new URL(request.url).searchParams.get("id"), 10);
  const row = await env.DB.prepare("SELECT photo_key FROM postcards WHERE id = ?").bind(id).first();
  const obj = row && (await env.PHOTOS.get(row.photo_key));
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "no-store", ...IMAGE_HEADERS } });
}
async function adminPostcardDecide(request, env) {
  const gate = await adminGate(request, env); if (gate) return gate;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }
  const status = b.decision === "approve" ? "approved" : b.decision === "decline" ? "declined" : null;
  if (!status) return json({ error: "Unknown decision." }, 400);
  await env.DB.prepare("UPDATE postcards SET status = ? WHERE id = ?").bind(status, parseInt(b.id, 10)).run();
  return json({ ok: true });
}
async function adminPhoto(request, env) {
  const gate = await adminGate(request, env); if (gate) return gate;
  const id = parseInt(new URL(request.url).searchParams.get("id"), 10);
  const row = await env.DB.prepare("SELECT photo_key FROM applications WHERE id = ?").bind(id).first();
  if (!row) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS.get(row.photo_key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "no-store", ...IMAGE_HEADERS } });
}
async function adminDecide(request, env) {
  const gate = await adminGate(request, env); if (gate) return gate;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }
  const id = parseInt(b.id, 10);
  const app = await env.DB.prepare("SELECT id, status FROM applications WHERE id = ?").bind(id).first();
  if (!app) return json({ error: "Application not found." }, 404);
  const now = new Date();
  if (b.decision === "decline") {
    await env.DB.prepare("UPDATE applications SET status = 'declined', decided_at = ? WHERE id = ?").bind(now.toISOString(), id).run();
    await syncCard(env, id);
    return json({ ok: true });
  }
  if (b.decision !== "approve") return json({ error: "Unknown decision." }, 400);
  if (app.status === "approved") return json({ ok: true });
  const r = await approveApplication(env, id);
  if (r) { try { const u = await env.DB.prepare("SELECT u.email, u.first FROM applications a JOIN users u ON u.id = a.user_id WHERE a.id = ?").bind(id).first(); if (u) await sendTemplate(env, u.email, TPL.cardReady, { FIRSTNAME: u.first }); } catch (e) {} }
  return r ? json({ ok: true, card_id: r }) : json({ error: "Could not assign a card number. Please try again." }, 500);
}

// Card titles are government and community offices, so a Zi Card reads like a real post in the Republic.
const OFFICES_OF = ["Minister", "Vice President", "Ambassador", "Counsellor", "Commissioner", "Secretary", "Envoy", "Governor", "Chancellor", "Deputy Minister", "Under-Secretary", "Attorney General", "Senator", "Speaker", "Magistrate", "Treasurer", "Consul", "Chief Justice", "Mayor", "Registrar", "Prime Minister", "Director General", "Chief of Staff", "Ombudsman", "Chief Whip", "High Commissioner", "Auditor General", "Minister of State", "Lord Chancellor", "Chief Counsel", "Solicitor General", "Postmaster General", "Surgeon General", "Lord Mayor", "Premier", "Deputy Premier", "Chief Magistrate", "Cabinet Secretary", "Press Secretary", "Chief Minister", "Chief Envoy", "Grand Chancellor", "Justice", "Marshal", "Warden", "Steward", "Controller", "Archivist", "Curator", "Provost", "Director of State"];
const OFFICE_DOMAINS = ["Style", "Colour", "Fit", "Mood", "Light", "Trade", "Culture", "Rhythm", "Texture", "Craft", "Taste", "Silhouette", "Movement", "Music", "Fabric", "Layering", "Accessories", "Denim", "Glamour", "Comfort", "Confidence", "Attitude", "Print", "Tailoring", "Detail", "Streetwear", "Footwear", "Vision", "Nightlife", "Heritage", "Fashion", "Form", "Motion", "Sound", "Hues", "Linen", "Leather", "Knitwear", "Outerwear", "Silk", "Cotton", "Wool", "Pattern", "Shape", "Proportion", "Elegance", "Ease", "Boldness", "Charm", "Grace", "Flair", "Edge", "Ritual", "Sunday Best", "Weekends", "Travel", "Evenings", "Layers", "Neutrals", "Statement Pieces", "Dressing", "Wardrobe", "Looks", "Trends", "Elements", "Essentials", "Finish", "Fusion", "Swagger"];
function pickTitle() {
  for (let i = 0; i < 40; i++) {
    const r = crypto.getRandomValues(new Uint32Array(2));
    const t = OFFICES_OF[r[0] % OFFICES_OF.length] + " of " + OFFICE_DOMAINS[r[1] % OFFICE_DOMAINS.length];
    if (t.length <= 26) return t;
  }
  return "Minister of Style";
}

async function approveApplication(env, id, when) {
  const row = await env.DB.prepare("SELECT u.email FROM applications a JOIN users u ON u.id = a.user_id WHERE a.id = ?").bind(id).first();
  const founder = env.FOUNDER_EMAIL && row && row.email === String(env.FOUNDER_EMAIL).trim().toLowerCase();
  const title = founder ? "Zi-in-Chief" : pickTitle();
  const now = when || new Date();
  for (let attempt = 0; attempt < 5; attempt++) {
    const last = await env.DB.prepare("SELECT COALESCE(MAX(card_seq), 0) AS m FROM applications").first();
    const seq = last.m + 1;
    const cardId = "ZI" + String(now.getUTCFullYear()).slice(-2) + String(now.getUTCMonth() + 1).padStart(2, "0") + base36(seq);
    try {
      await env.DB.prepare("UPDATE applications SET status = 'approved', decided_at = ?, card_seq = ?, card_id = ?, title = ? WHERE id = ?")
        .bind(now.toISOString(), seq, cardId, title, id).run();
      await syncCard(env, id);
      return cardId;
    } catch (e) { /* number taken by a simultaneous approval, try the next one */ }
  }
  return null;
}

async function adminReset(request, env) {
  const gate = await adminGate(request, env); if (gate) return gate;
  let b; try { b = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }
  const email = clean(b.email, 160).toLowerCase();
  const password = String(b.password || "");
  if (password.length < 8 || password.length > 200) return json({ error: "The new password needs 8 characters or more." }, 400);
  const u = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (!u) return json({ error: "No account uses that email." }, 404);
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.prepare("UPDATE users SET salt = ?, pass_hash = ? WHERE id = ?").bind(salt, await hashPassword(password, salt), u.id).run();
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(u.id).run();
  return json({ ok: true });
}

// Old addresses and hidden pages. build.js fills this list from its address table on every build.
// Each entry is [from, to, status]. A from ending in * covers every address under it, and :splat in to carries the rest over.
const REDIRECTS = [];
function redirectFor(url) {
  let p = url.pathname;
  if (!p.endsWith("/") && !/\.[a-z0-9]+$/i.test(p)) p += "/";
  for (const [from, to, status] of REDIRECTS) {
    let dest = null;
    if (from.endsWith("*")) { const base = from.slice(0, -1); if (p.startsWith(base)) dest = to.replace(":splat", p.slice(base.length)); }
    else if (p === from) dest = to;
    if (dest !== null && dest !== p) return new Response(null, { status, headers: { location: dest + url.search + url.hash } });
  }
  return null;
}


// The Link pages (/the-link/ and everything under it) sit behind a shared password until launch. The worker checks a cookie before it serves the page.
// The password is LOL unless the LINK_PASSWORD setting says otherwise. Case does not matter.
async function gateToken(env) {
  const pw = String(env.LINK_PASSWORD || "LOL").toUpperCase();
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("zibura-link-gate:" + pw));
  return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function gatedPath(p) { return p === "/the-link" || p.startsWith("/the-link/"); }
function hasGateCookie(request, token) {
  const m = /(?:^|;\s*)zibura_link=([a-f0-9]+)/.exec(request.headers.get("cookie") || "");
  return !!m && safeEqual(m[1], token);
}
function gatePage(wrong) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>The Link | Zibura</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111C44;color:#fff;font-family:"Public Sans",system-ui,sans-serif;padding:24px}main{width:100%;max-width:380px;text-align:center}h1{font-family:"Bricolage Grotesque","Public Sans",system-ui,sans-serif;font-size:34px;line-height:1.1;margin:0 0 10px}p{margin:0 0 22px;color:#D2EAFF;line-height:1.5}form{display:grid;gap:12px}input{font:inherit;font-size:18px;padding:14px 16px;border-radius:999px;border:2px solid #D2EAFF;background:transparent;color:#fff;text-align:center;letter-spacing:.08em}input:focus{outline:3px solid #FFCE1B;outline-offset:2px}button{font:inherit;font-weight:600;font-size:17px;padding:14px 16px;border-radius:999px;border:0;background:#FFCE1B;color:#111C44;cursor:pointer}.e{color:#FFCE1B;margin:0 0 12px}</style></head>
<body><main><h1>The Link is almost here.</h1><p>Enter the password to come in.</p>${wrong ? '<p class="e">That password is not right. Try again.</p>' : ""}
<form method="post" action="/api/the-link-access"><input type="password" name="password" aria-label="Password" autocomplete="off" autofocus required><button type="submit">Come in</button></form></main></body></html>`;
  return new Response(html, { status: 401, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}
async function gateSubmit(request, env) {
  const limited = await tooMany(env, request, "linkgate", 10, 600);
  if (limited) return limited;
  const form = new URLSearchParams(await request.text());
  const given = String(form.get("password") || "").trim().toUpperCase();
  const pw = String(env.LINK_PASSWORD || "LOL").toUpperCase();
  if (!safeEqual(given, pw)) return gatePage(true);
  const token = await gateToken(env);
  return new Response(null, { status: 303, headers: { location: "/the-link/", "cache-control": "no-store", "set-cookie": `zibura_link=${token}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax` } });
}

async function route(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" || request.method === "HEAD") { const r = redirectFor(url); if (r) return r; }
    if (url.pathname.startsWith("/api/") && request.method !== "GET" && request.method !== "HEAD") {
      // Requests from other websites are refused, and request bodies are capped so nobody can send huge payloads.
      const origin = request.headers.get("origin");
      if (origin) { let same = false; try { same = new URL(origin).host === url.host; } catch (e) {} if (!same) return json({ error: "This request was blocked." }, 403); }
      const multipart = /multipart\/form-data/i.test(request.headers.get("content-type") || "");
      if (!multipart) {
        const text = await request.text();
        if (text.length > 65536) return json({ error: "That request is too large." }, 413);
        request = new Request(request.url, { method: request.method, headers: request.headers, body: text });
      } else if (parseInt(request.headers.get("content-length") || "0", 10) > 4 * 1024 * 1024) {
        return json({ error: "That upload is too large." }, 413);
      }
    }
    if (url.pathname === "/api/the-link-access" && request.method === "POST") return gateSubmit(request, env);
    if (gatedPath(url.pathname) && (request.method === "GET" || request.method === "HEAD") && !hasGateCookie(request, await gateToken(env))) return gatePage(false);
    if (url.pathname === "/api/status" && request.method === "GET") return status(env);
    if (url.pathname === "/api/region" && request.method === "GET") {
      return region(request);
    }
    if (url.pathname === "/api/checkout" && request.method === "POST") {
      return checkout(request, env);
    }
    if (url.pathname === "/api/reviews" && request.method === "GET") return reviewsGet(url, env);
    if (url.pathname === "/api/reviews" && request.method === "POST") return reviewPost(request, env);
    if (url.pathname === "/api/ratings" && request.method === "GET") return ratingsGet(env);
    if (url.pathname === "/api/auth/signup" && request.method === "POST") return signup(request, env);
    if (url.pathname === "/api/auth/login" && request.method === "POST") return login(request, env);
    if (url.pathname === "/api/auth/logout" && request.method === "POST") return logout(request, env);
    if (url.pathname === "/api/me" && request.method === "GET") return me(request, env);
    if (url.pathname === "/api/auth/forgot" && request.method === "POST") return forgotPassword(request, env);
    if (url.pathname === "/api/auth/reset" && request.method === "POST") return resetPassword(request, env);
    if (url.pathname === "/api/account" && request.method === "GET") return account(request, env);
    if (url.pathname === "/api/profile" && request.method === "POST") return saveProfile(request, env);
    if (url.pathname === "/api/avatar" && request.method === "POST") return avatarPost(request, env);
    if (url.pathname === "/api/avatar" && request.method === "GET") return avatarGet(request, env);
    if (url.pathname === "/api/address" && request.method === "POST") return addressPost(request, env);
    if (url.pathname === "/api/saved" && request.method === "POST") return savedPost(request, env);
    if (url.pathname === "/api/password" && request.method === "POST") return passwordPost(request, env);
    if (url.pathname === "/api/account/delete" && request.method === "POST") return deleteAccount(request, env);
    if (url.pathname === "/api/orders/confirm" && request.method === "POST") return confirmOrder(request, env);
    if (url.pathname === "/api/apply" && request.method === "POST") return apply(request, env);
    if (url.pathname === "/api/photo" && request.method === "GET") return ownPhoto(request, env);
    if (url.pathname === "/api/admin/applications" && request.method === "GET") return adminList(request, env);
    if (url.pathname === "/api/admin/photo" && request.method === "GET") return adminPhoto(request, env);
    if (url.pathname === "/api/admin/data" && request.method === "GET") return adminData(request, env);
    if (url.pathname === "/api/admin/postcard-photo" && request.method === "GET") return adminPostcardPhoto(request, env);
    if (url.pathname === "/api/admin/postcard-decide" && request.method === "POST") return adminPostcardDecide(request, env);
    if (url.pathname === "/api/admin/reset" && request.method === "POST") return adminReset(request, env);
    if (url.pathname === "/api/admin/decide" && request.method === "POST") return adminDecide(request, env);
    if (url.pathname === "/api/stripe/webhook" && request.method === "POST") return stripeWebhook(request, env);
    if (url.pathname === "/api/brevo/webhook" && request.method === "POST") return brevoWebhook(request, env);
    if (url.pathname === "/api/admin/brevo-sync" && request.method === "POST") return brevoBackfill(request, env);
    if (url.pathname === "/api/postcard" && request.method === "POST") return postcardPost(request, env);
    if (url.pathname === "/api/submit" && request.method === "POST") return submitPost(request, env);
    if (url.pathname === "/api/subscribe" && request.method === "POST") return subscribe(request, env);
    if (url.pathname === "/api/waitlist" && request.method === "POST") {
      return waitlist(request, env);
    }
    const res = await env.ASSETS.fetch(request);
    // Pages and data refresh on every visit. Versioned assets keep for a year because their address changes with each build.
    const headers = new Headers(res.headers);
    const versioned = url.pathname.startsWith("/assets/") && url.searchParams.has("v");
    const stable = /\.(jpg|jpeg|png|webp|mp4|webm|woff2?)$/i.test(url.pathname);
    headers.set("cache-control", versioned ? "public, max-age=31536000, immutable" : stable ? "public, max-age=3600, must-revalidate" : "no-cache");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
export default {
  async fetch(request, env) {
    let res;
    try { res = await route(request, env); }
    catch (e) { res = json({ error: "Something went wrong on our side. Try again in a moment." }, 500); }
    res = secure(res);
    // Preview copies of the site (the pages.dev addresses) stay out of search engines. Only zibura.com is indexed.
    const host = new URL(request.url).hostname;
    if (host !== "zibura.com" && host !== "www.zibura.com") res.headers.set("x-robots-tag", "noindex, nofollow");
    return res;
  }
};
