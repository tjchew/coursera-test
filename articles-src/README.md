# Articles (newlaunch.rsvp/articles)

- Write posts in `posts/` as Markdown, starting from `TEMPLATE.md`. Follow `STYLE_GUIDE.md`.
- Preview any post (drafts too): `node articles-src/build.mjs --preview <slug>` → `articles-src/preview/<slug>.html` (gitignored, has a DRAFT banner and noindex).
- Build the live pages: `node articles-src/build.mjs` → `articles/index.html` and `articles/<slug>/index.html`. Only `status: published` posts are built. Commit the output.
- Markdown supported: `##`/`###` headings, paragraphs, `-`/`1.` lists, tables, `>` quotes, `![alt](src)` images, `[^n]` citations (link to the numbered `## Sources` list), boxes `::: key|warn|note Title` … `:::`, key figures `::: stats` (lines: `Number | label`), and bar charts `::: bars Eyebrow | Takeaway title | Source note` (lines: `Label | value or low-high | shown text | hl|muted`).
- Workflow: Claude drafts with `status: draft` in a PR; tj vets; on approval set `status: published`, rebuild, merge. Never auto-publish.
- Hosting: GitHub Pages serves `https://tjchew.github.io/coursera-test/articles/`; the `articles-page` Worker (`cloudflare/articles-page.js`) puts it on `newlaunch.rsvp/articles`.
