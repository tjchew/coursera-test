# TJ's scorecard

A fixed-format score card for project articles (new launches, ECs, and resale project reviews). It sits right after the `::: stats` row so a reader gets the verdict in one screen on a phone, then reads the article for the reasons.

## Syntax

```
::: score Provisional: price list not out yet. Scored on my S$2,380 psf estimate.
Price vs similar land | 3 | Evidence with numbers.
Price vs older homes nearby | 4 | ...
MRT and transport | 5 | ...
Schools | 4 | ...
Daily living | 4 | ...
Holding and exit | 3 | ...
+ Suits | Who it suits, one line.
- Think harder if | Who should pause, one line.
:::
```

- Always the same six criteria, in this order, each scored 1 to 5 (total out of 30). The build also shows the total as a percentage, e.g. "21/30 (70%)", worked out from the scores so it cannot drift. The build adds a "How the scores work" panel with the thresholds below (`SCORE_RUBRIC` in `build.mjs`).
- Every score needs a number from the article in its evidence line (psf, %, metres, applicants vs places). No adjectives without a figure.
- Before the price list: say "Provisional" in the note and score price on the article's estimate. Re-score when prices are out and add `updated:`.
- Keep evidence lines to the facts behind the score (tj, 1 Dec): no "rises to 4 if..." lines, no ballot commentary (school names are enough), no "No MOP" on private condos.
- No buy/avoid verdicts and no "best buy" language (CEA). "Suits" and "Think harder if" describe buyers, not the project.

## Thresholds

Set with tj on 1 Dec 2026 (one school within 1km scores 2; an EC premium of S$40–55 per year of age scores 3). Change a score by changing the threshold here and in `SCORE_RUBRIC`, never by hand on one article, so every article stays comparable. 25 Dec 2026 (tj): MOE's 12 two-track schools (ACS Junior and Primary, CHIJ Katong, Methodist Girls', Nanyang, Ngee Ann, Pei Hwa, Raffles Girls', SCGS, St Margaret's, Tanjong Katong, Tao Nan) count within 2km from the 2027 exercise; every other school stays at 1km. Score the 1km schools first; a two-track school at 1 to 2km only adds to the count and its ballot is ignored, so it can raise a score but never lower it. Addresses: MOE SchoolFinder (St Margaret's Primary is at Sophia Road).

| Criterion | How it is scored |
|---|---|
| Price vs similar land | Launch psf against launches that paid about the same for land, like for like (condo, integrated or EC). 5: >5% below their range. 4: below. 3: within. 2: up to 5% above. 1: >5% above. |
| Price vs older homes nearby | Condo: location premium from the rebuilt-equivalent method (REBUILT_EQUIVALENT.md). 5: below −5%. 4: −5% to +5%. 3: +5% to +10%. 2: +10% to +15%. 1: above +15%. EC: new-building premium per year of the older EC's age after +5% harmonisation and lease top-up. 5: <S$25. 4: S$25–40. 3: S$40–55. 2: S$55–70. 1: >S$70. |
| MRT and transport | Walk to nearest MRT. 5: ≤400m. 4: ≤600m. 3: ≤900m. 2: ≤1.2km. 1: further. An LRT station counts one point lower. +1 (max 5) for a bus interchange or MRT link on site. A station that is built but not yet open scores as open if it is expected before the project completes (tj, 25 Dec 2026; One Marina Gardens). |
| Schools | Choice of primary schools within 1km, plus any of MOE's 12 two-track schools within 2km, and the latest Phase 2C result (sgschooling.com). Only ballots among residents within 1km count, so a two-track school beyond 1km can raise the score but never lower it. 5: three or more, at most one balloted for residents within 1km. 4: two, or three or more with two or more balloted. 3: two, both balloted. 2: only one. 1: none. |
| Daily living | Food, groceries, healthcare within a short walk vs noise sources near the blocks (expressway, air base, rail viaduct, bus interchange). 5: on site or ≤300m, no major noise. 4: close, one manageable noise source. 3: within 1km, or noise affecting many stacks. 2–1: weaker on both. |
| Holding and exit | MOP/privatisation rules, competing supply nearby, who you will sell to. 5: no restriction, little supply. 4: short restriction or modest supply. 3: long restriction or large supply (incl. new HDB). 2–1: both. |
