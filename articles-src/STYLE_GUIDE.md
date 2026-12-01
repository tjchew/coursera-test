# newlaunch.rsvp article style guide

Every article follows this format (tj's rules, 30 Nov 2026). Weekly market drafts too.

## 1. Hook readers early
- **Start with tension or curiosity.** Open with a surprising fact, a sharp question, or an unexpected detail that makes the reader want the next line. No "In today's market..." openers.
- **State the payoff quickly.** Within the first few sentences, say why the topic matters and what the reader will gain ("By the end you'll know...").
- **One core idea.** One thesis or problem per article. Save side tangents for another piece.

## 2. Add real substance and perspective
- **Go beyond summaries.** Don't repeat headlines or brochure copy. Explain what others miss, connect ideas (e.g. land price → launch price), show real-world stakes for a buyer.
- **Stories and concrete examples.** Worked numbers for a real unit size, a scenario a buyer will face, a side-by-side with a neighbouring project.
- **Clear, natural voice.** Plain, polite Singaporean English, the way a professional local agent writes to a client. Active verbs, no Singlish or colloquialisms.
- **A light touch of humour.** TJ's voice is direct and a little cheeky ("Remember Chuan Park?", "Private dining beyond the waitlist"). Add 3 to 5 dry, observational lines per article, in the hook, a section opener and the bottom line, e.g. "the developers came back for seconds", "book the BBQ pit well in advance". Never joke about the buyer's money or about the facts.
- **Headlines should entice**, not explain the method. Avoid "How to read the numbers..." style titles.
- **Byline is "By TJ Chew"** (no agency in the byline).
- **No slogan-style lines.** Avoid punchy coaching phrases such as "Treat them as a rough range, not a promise" or "Here is the part most ads skip". State the fact and what it means for the buyer instead.

## 3. Make it easy to read
- **Short paragraphs** (1 to 3 sentences), clear `##` subheadings, white space.
- **Visuals in every article**: a `::: stats` row of key figures near the top, at least one `::: bars` chart (bids, prices, unit mix, supply), a fact table, a `::: key` box with worked numbers, a `::: warn` checklist. Style reference: chart cards with an eyebrow label, a one-line takeaway as the title, and a source note underneath.
- **Cut fluff.** Every sentence earns its place. Remove filler, repetition and weak transitions.

## Facts and compliance (non-negotiable)
- Every figure carries a citation `[^n]` that points to the numbered `## Sources` list at the end.
- If sources disagree or a fact is not officially announced, say so in the text ("not officially announced"). Never present an estimate as the developer's price.
- Label analyst views by role and date (e.g. "an agency research head, July 2025").
- **No real estate agency names in article text** (ERA, PropNex, SRI, Huttons, OrangeTee and so on), including analyst attributions, source descriptions and image alt text. Say "an agency research head" or "agency sources" instead. Developer names stay. News outlets and portals (99.co, EdgeProp, The Business Times) are fine. The page footer's CEA registration and licence line is separate and stays.
- **Benchmark against land-price peers:** compare with recent launches whose land cost about the same psf ppr and whose launch average is known (table: land, launch average, % sold, multiple of land cost). Separate integrated developments from plain condos.
- **Older resale comparisons:** use the rebuilt-equivalent method in `REBUILT_EQUIVALENT.md` (tj's standard from 1 Dec 2026): land today + S$1,400, location premium, then split the gap into lease top-up and new-building premium. Flag pre-harmonised psf.
- **Charts:** give each project its own colour (`c1`..`c6` flags; `hl` for the article's project) and keep it the same across charts; separate projects or groups with `--- Label` divider lines.
- **Harmonisation:** when comparing psf, say whether each project is pre-harmonised or harmonised (URA circular DC22-09: GLS sites launched from 1 Sep 2022 and applications from 1 Jun 2023 are harmonised). Pre-harmonised psf looks lower because sizes can include AC ledges and voids, so adjust or compare on living area and total price.
- Do not add a salesperson line inside the article body; the page footer already carries TJ's CEA and ERA details.
- CEA advertising: no misleading or exaggerated claims, no guaranteed returns or "confirm profit" language, no claims of being the developer's official/exclusive agent unless true. The page footer already shows TJ's name, CEA registration, ERA and its licence; keep it.
- New articles start as `status: draft`. tj vets and approves; only then flip to `status: published`.

## Search (SEO)
- Put the project name at the start of `seo_title` (50 to 60 characters), e.g. "Chencharu Central Residences Review: Price, Land Cost, Schools". The on-page title can stay playful.
- `seo_description`: project name, district, the one number that matters, and what the reader gets. Up to about 155 characters.
- Use the words buyers search for in headings and body naturally: project name, street, MRT station, district, "price", "launch", "review".
- Link to related articles on the site (same area, same developer, nearby launches) once they exist.

## Images
- Every article gets a cover photo (`cover:`, `cover_alt:`, `cover_credit:` in frontmatter). Use free-licence photos only (Unsplash free licence, not Unsplash+), credit the photographer, and say "Illustrative" if it is not the actual site.
- Local images go in `articles-src/img/` and are referenced as `![caption](img/file.jpg)`. Use maps of the land plot and OneMap school queries for project articles.

## Structure that works
1. Hook (1 to 3 short paragraphs) and payoff line, then the `::: stats` row and **TJ's scorecard** (`::: score`, project articles only; see SCORECARD.md)
2. Key facts table (for project articles)
3. 2 to 4 sections that build the one core idea
4. "Who it suits / who should think harder"
5. A `::: warn` box of things to check
6. **TJ's take** (not "The bottom line"): "What I like" and "What I would watch" bullets, then a short verdict and a soft, specific offer of help
7. `## Sources`
