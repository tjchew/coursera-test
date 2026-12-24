# newlaunch.rsvp article brief (read this only; tj's rules as of 11 Dec 2026)

Pages branch `claude/interactive-game-link-m6mbl5`; source `articles-src/posts/*.md`; build `node articles-src/build.mjs --preview <slug>`. Detail only if needed: STYLE_GUIDE.md, REBUILT_EQUIVALENT.md, SCORECARD.md, TEMPLATE.md.

## Workflow (lean)
- Draft as `status: draft` in a PR (base = Pages branch). tj vets; never publish without his OK.
- Photos: use tj's uploads or developer images. No base64-through-browser photo fetching. Free-licence photo only if tj supplies it; credit it.
- Previews link images, not embed them. Build one preview at the very end for tj's review.
- tj replies with one combined round of feedback. Apply it all, then rebuild once.
- Dates/timelines: estimated dates (not "within N months"), shown as calendar graphics, blue shades (not cream).
- Launch calendar: preview ~10 days ending on the Tuesday of the last week, showflat closed Wed to Fri, booking on Saturday.
- Updated article: set `updated:` (shows italic "Updated <date>").
- Scheduled publish tasks are unreliable (disabled 8 Dec); say the article needs a manual merge on its date.

## Voice and format
- Hook early with tension or curiosity; payoff in the first few sentences; one core idea, no tangents.
- Real substance: what others miss, concrete examples, real stakes. Plain, polite Singaporean English: no slang, no slogan or stock coaching lines, no hand-holding or cautionary "mansplaining" lines. Facts terse.
- 3 to 5 dry, cheeky lines of tj's humour (hook, section openers, take). Enticing title, never "How to read the numbers".
- Short paragraphs (1 to 3 sentences), subheadings, boxes, charts, lists. Cut fluff. No stats jargon (correlation, median, tercile); say "typical"; explain psf once.
- Byline "By TJ Chew" (no ERA). No agent or CEA line in the body; the footer has it.
- Estimates are ours: "we estimate S$X", "we feel". Never attribute to a research head, consultant or analyst. Never name or cite Stacked Homes or other media as opinion sources; cite primary data (SLA, URA caveats, tenders, RealSmart).
- No agency names (ERA, PropNex, SRI, Huttons, OrangeTee) anywhere, including alt text. Developer names are fine.
- Use OCR/RCR/CCR, not "suburban". Backlink every project or article mentioned; cross-link related ones (Chencharu and Sembawang Road EC).
- Every figure cited `[^n]` to `## Sources`. If unannounced, say "not officially announced". Never present an estimate as the developer's price.
- CEA: no guaranteed returns, no "confirm profit", no buy/avoid verdicts.
- tj's view: fewer storeys does not mean lower price; developers may load psf to spread costs and protect margin.
- SEO: `seo_title` starts with project name (50 to 60 chars); `seo_description` about 155 chars with district, key number.

## Visuals
- Cover photo (`cover`, `cover_alt`, `cover_credit`; "Illustrative" if not the site). Photos of places mentioned (site, landmarks), credited.
- A location map whenever a site is named: real street background (OSM), site marked, distance to MRT. If no map is possible, a schematic.
- `::: stats` row near top, `::: bars` charts, `::: key` boxes, `::: warn`, `::: line` for trends (`gap |` shades spread), `::: split` for composition. Vary chart types.
- One colour per project (`c1`..`c6`, `hl` for the subject), same across charts; `--- Label` dividers between groups.
- Side contents bar is automatic (always visible, clickable).

## Comparisons (like for like)
- psf: flag pre-harmonised vs harmonised (DC22-09: GLS from 1 Sep 2022 are harmonised). Pre-harmonised looks lower.
- Land-price peers: launches with similar land psf ppr and known launch average (land, average, % sold, multiple). Separate integrated from plain condos.
- Older resale: rebuilt-equivalent method, standard for every private NL article.
  - Resale = median URA caveats, last 6 to 12 months. Land today = same-town GLS in last ~2 years (cross-check: own bid indexed by URA PPI, or LBC x 100/70 x 96%).
  - Rebuilt = land + S$1,400. City fringe/CCR: use nearby launches' price above land instead (River Valley about S$1,825).
  - Location premium = new psf / rebuilt - 1 (<-5% good value, +-5% fair, >+5% name the reason).
  - Gap = lease top-up (land x (1 - table% / 96%)) + new-building premium. Per-year figure is reference only. 999-year: convert 99-yr GLS with SLA table (/0.96); top-up about 0. Recompute top-up below ~60 years left.
  - Rebuilt price is a ceiling, not a valuation. Label new-launch figure "our estimate, not developer pricing" until the price list.
  - Paste the two standard tables (price table; gap table).
- ECs: cost base S$1,000 to 1,125 above land. Older EC comparable: resale +5% harmonisation + lease top-up (price x (96/table% - 1)); the rest is new-building premium (per year of age, reference). Do not give the older EC the new launch's land price.
- P1: add 2026 Phase 2C ballot figures (sgschooling.com) for schools within 1km.

## Scorecard (project articles only; right after stats)
- `::: score` with six fixed criteria in order: Price vs similar land, Price vs older homes nearby, MRT and transport, Schools, Daily living, Holding and exit. 1 to 5 each, out of 30. Each evidence line has a number. Then `+ Suits` and `- Think harder if` (buyers, not the project).
- Provisional before price list (say so; re-score after). Facts only: no "rises to" lines, no ballot commentary, no "No MOP", no non-issues.
- Never hand-edit a score; thresholds are in SCORECARD.md and `SCORE_RUBRIC`. MRT distance = to the nearest station access (not station centre); LRT one point lower. One school within 1km = 2. EC premium S$40 to 55 per year = 3.

## Section order
Private NL: hook and payoff; stats; scorecard; project at a glance (facts table); land bids; land-price peers; launch-average comparison with `::: key` worked dollars; location and map; rebuilt-equivalent resale comparison; what you are paying for (unit mix); who this may suit; `::: warn` things to check; TJ's take; Sources.
EC: hook; stats; scorecard; at a glance; bids; land record; peer launches; location (map, schools); resale comparison; THEN deferred payment, old rules, income ceiling and affordability near the bottom; who this may suit; TJ's take; Sources.
Comparison always comes before any deferred payment section.
TJ's take: "What I like", "What I would watch", short verdict, soft specific offer of help. Not "The bottom line".
