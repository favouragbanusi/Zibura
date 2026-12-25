ZIBURA SITE FILES

Upload every file in this folder to the root of the GitHub repository (branch main).

Cloudflare Pages settings: build command node build.js, build output directory dist.
Secrets and bindings: STRIPE_SECRET_KEY, D1 database DB (zibura), R2 bucket PHOTOS (zibura-photos), Brevo key.

PAGES AND LOGIC
build.js: builds every page, sitemap, robots, headers, manifest and redirects into dist.
sheet.js: reads the Google Sheet tabs (Pieces, Copy, Images, Links, Looks, Visibility) during the build.
sanity.js: reads Sanity (project fketmxf5, dataset production) instead when the Cloudflare variable CONTENT_SOURCE is sanity. It writes the same files, and falls back to sheet.js if Sanity cannot be reached.
studio/: the Sanity Studio, published to zibura.sanity.studio by .github/workflows/studio-deploy.yml.
scripts/import-sheet-to-sanity.js: copies the Sheet into Sanity, run from the "Copy the Sheet into Sanity" GitHub Action.
_worker.js: handles /api routes (checkout, accounts, waitlist, reviews, Zi Cards, admin) and every redirect.
app.js: shared behaviour (menu, cart, cursor, reveals, Zi Card).
looks.js: Zi Looks wall.
waitlist.js: waitlist page effects.
styles.css: all styling.
schema.sql, update.sql, update-passport.sql: database setup and updates.

ADDRESSES
The MOVES table near the top of build.js sets every page address. Old addresses redirect to the new ones for good.
Campaign pages: /campaign-name/ (The Link landing is /the-link/, its pages sit under it).
Products: /product/name/ (The Link is /product/the-link/). Zi Republic pages: /zi-republic/ (Zi Card: /zi-republic/zi-card/).
Founder note: /zi-in-chief/. Collections: /collections/. Test and ad landing pages: /lp/name/, always hidden from search engines.
While launch mode is on, zibura.com/ sends visitors to /the-link/ until the Zibura brand home page is built.

DATA
products.json: product list.
taxonomy.json: categories and types.
colors.json: colour names.

IMAGES AND BRAND FILES
logo-wordmark-navy.png, logo-wordmark-sky.png, logo-icon-navy.png, logo-icon-sky.png: logos.
favicon.png, favicon-dark.png, favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png: browser and phone icons.
share.png: link preview image (1200 by 630).
ruova.jpg: founder photo. The home page image comes from the content library.
zi-card-*.png: Zi Card artwork.
Product photos (name-1.jpg, name-2.jpg): one pair per product.

DOCUMENTS
DESIGN_SYSTEM.md: colours, type, space, shape, buttons, fields, motion, do and do not.
QA_REPORT.md: the audit report.
CHANGELOG_QA.md: every change with old and new values.
