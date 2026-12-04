# newlaunch.rsvp/huathappens

- `huathappens-page` Worker (this folder, `huathappens-page.js`) is routed to exactly `newlaunch.rsvp/huathappens`.
  It serves the game from GitHub Pages: `https://tjchew.github.io/coursera-test/huathappens/` (this repo, branch
  `claude/interactive-game-link-m6mbl5`, file `huathappens/index.html`). Pushing that file updates the live game within ~2 minutes.
- `huathappens` Worker (deployed separately with wrangler) still serves the homepage, `/tj/*`, the leaderboard API
  `/huathappens/api/*` (D1 database `huathappens-db`) and `/tj/api/stats`. It is not changed by this setup.
- Rollback: delete the `newlaunch.rsvp/huathappens` route of `huathappens-page`; the old stored copy is served again.

# newlaunch.rsvp/articles

- `articles-page` Worker (`articles-page.js`) needs the route `newlaunch.rsvp/articles*`. It serves `articles/` from GitHub Pages
  (same repo and branch as the game). Rebuild with `node articles-src/build.mjs` and push; live within ~5 minutes.
- Rollback: delete the route.

# newlaunch.rsvp/ (homepage wrapper)

- `home-page` Worker (`home-page.js`) is on route `newlaunch.rsvp/` (and `newlaunch.rsvp/home-preview` for previews), plus
  `newlaunch.rsvp/*` (fail open, added 4 Dec 2026) because exact routes skip URLs with a query string (?fbclid, ?utm_...).
  More specific routes (/articles*, /tj/*, /huathappens*) still win; other paths pass straight through to SITE.
  It calls the `huathappens` Worker through a service binding named `SITE` (so the homepage files are unchanged) and adds
  the Articles link and the latest-articles row from `articles/index.json`.
- Rollback: point the `newlaunch.rsvp/` route back to `huathappens`.

# SEO (robots.txt, sitemap, duplicate copy)

- `home-page` also needs the routes `newlaunch.rsvp/robots.txt` and `newlaunch.rsvp/sitemap.xml`. robots.txt points to
  `/sitemap.xml`, which is the articles sitemap plus the homepage and `/huathappens`. Submit `https://newlaunch.rsvp/sitemap.xml`
  in Google Search Console (property: Domain `newlaunch.rsvp`).
- `articles-src/build.mjs` has `ORIGIN_NOINDEX = true`: every page carries `<meta name="robots" content="noindex, follow" data-origin-only>`,
  so the tjchew.github.io copy stays out of Google. `articles-page.js` removes that tag on newlaunch.rsvp. If that Worker is ever
  replaced, keep the HTMLRewriter step, or every live article drops out of Google.
- `build.mjs` compresses `articles/img/` with `articles-src/optimize-images.py` (python3 + Pillow). Sources in `articles-src/img/` stay as uploaded.

## Free checklist book (homepage, /home-preview only until approved)

- `home-page.js` adds a rotating 3D book + lead form under the hero. The form POSTs JSON to `/` (or `/home-preview`) on the same Worker, without a query string (Worker routes skip URLs with one),
  which validates it and emails tj via Cloudflare Email Routing (send_email binding `LEAD_MAIL`,
  plain-text variable `LEAD_TO` = tj's verified destination address, sender leads@newlaunch.rsvp). No sheet (tj chose email only, 2 Dec). The PDF is `downloads/sellers-checklist.pdf` (generic seller's checklist), served from GitHub Pages.
- Go live: drop the `if (preview)` checks on the `section.hero` and `head` handlers for BOOK/BOOK_CSS and redeploy.
