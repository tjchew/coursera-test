# Image copy finder: implementation plan

**Goal:** one-page app that finds where an image appears online.
**Architecture:** browser -> `POST /api/search` -> daily cap -> provider -> normalised matches.
**Spec:** `../specs/2026-12-26-image-search-design.md`

**Constraints:** Node >= 22.18, no runtime dependencies, key only on the server.

**Review focus (each has a test)**
- Provider returns a person's name in entities: it never reaches the client.
- Page titles containing HTML, or `javascript:` links: rendered inert or dropped.
- Spreadsheet formulas in titles: neutralised in the CSV.
- Provider reports an error inside an HTTP 200: shown as an error, not "no matches".
- Server restarts mid-day: the cap still holds.

- [x] **Task 1, provider** `src/vision.ts`: `searchVision(input: ImageInput, key, fetchFn): Promise<Match[]>`,
  `normalise(webDetection): Match[]`; `Match = {pageUrl, title, site, kind: 'exact'|'partial', imageUrl: string|null}`
- [x] **Task 2, cap** `src/quota.ts`: `new Quota(file, limit)`, `take(now?): boolean`, `remaining(now?): number`
- [x] **Task 3, server** `src/app.ts`, `src/server.ts`, `src/demo.ts`: `GET /api/status`, `POST /api/search`, static files
- [x] **Task 4, page** `public/`: search, results, filter, compare, CSV; checked in a real browser
