# Handover: Skyscraper.io

For the next Claude session working on this project. Read this file first, then `README.md`.

## What this is

A browser trivia game for civil-engineering students, built for the **ACI Technological Institute of the Philippines, Quezon City Student Chapter**. Each round has 8 prompts with 25 seconds per answer. Answers are scored by **rarity** across 6 tiers, and they build a skyscraper of up to 1,000 m. The mechanic is borrowed from Krillion.io's Daily Dive; its branding, art and sounds are not.

- **Repo:** https://github.com/ACIP-TIP-QC-SC/Structure.io (`main`). **Live:** https://acip-tip-qc-sc.github.io/Structure.io/
- Static site with **no build step and no dependencies**, using plain `<script>` tags. It must keep working from `file://` as well as GitHub Pages: no ES modules and no `fetch()`.
- Working style: make the change, take desktop (1440×900) and mobile (390×844) screenshots, send them, commit to `main`.

## Current state (v2, 2026-11-26)

The v2 engine rework from `HANDOFF_engine_rework.md` (written by the ACI Website project session) is implemented:

| Area | Where |
|---|---|
| Phases `intro → countdown → question → hoist → reveal → … → topping → end` on `body[data-phase]` | `js/game.js` |
| 3 s read-then-countdown (Enter skips) | `showCountdown()` |
| Retry mechanic (Krillion-style): a rejected answer shows a cue, clears the box and is listed as a struck-through chip; the player keeps trying until one is accepted or 25 s runs out. Repeats get "Already tried"; a partial name that fits several answers gets "Be more specific". A timeout reveal shows 3 answers that would have worked | `submit()` / `reject()` in `js/game.js` |
| Forgiving matcher, no AI: case/accents/punctuation, plurals, typos, then extra generic words ("pervious concrete" → Pervious) and dropped generic words ("St Francis" → St. Francis Dam). Generic = words in the prompt, `strip` words, a short global list, and words shared by 3+ answers of the prompt. Specific extra words are refused ("London bridge" ≠ Bridge crane). A number the player typed is never treated as a typo (ACI 318 ≠ ACI 314, 12 mm ≠ 16 mm), and an input made only of filler words ("development", "construction") can't typo-match. Prompts with `numeric: true` (rebar sizes) also tidy numbers first: "10mm"/"Ø10"/"10 mm bar" → 10, 3/8" → one fraction token, "#4"/"No. 4" → bar number, so imperial, metric and bar-number forms of one size land on one entry | `SkyMatcher.analyze()` in `js/matcher.js` |
| Hoist: the answer rides the crane hook past the tier lines, with time scaled by rarity (0.6–4.6 s) | `Fx.hoist()` in `js/fx.js`, times in `CFG.FX` |
| Full-screen reveal on every answer, with intensity from `TIERS[i].fx`; gold is reserved for the gem | `showReveal()`; `.reveal*` CSS |
| No "other answers" list and no gem spoiler on the end screen | removed |
| Flat 2D front-elevation gameplay: floors slam in, dust, sparks, crane climbs, altitude zones, milestone lines, YOU marker | `js/flat.js` |
| Isometric tower only on the end screen: lazy `Tower.init`, quick timelapse from 60% height, then `finish()` | `endRound()`, `js/tower.js` |
| WebAudio sound effects (synthesised) + looping background music. Two tracks in `assets/audio/`; `MUSIC` in sfx.js picks one (now "Feeling on Top", streamed via <audio>; "Rhythm Sketches" 46 s loop is decoded and looped gaplessly when selected). Starts instantly on first tap/key, volume 0.22 under sfx 0.6; one mute button covers both, persisted in `localStorage.sky_mute`. Bump the `?v=` tags in index.html on each release | `js/sfx.js` |
| Tier-coloured pips (gold for the gem), HEIGHT plus a Skyscraper+ count, mute button | `renderPips()`, `setHud()` |
| "Hook" mascot, kept minimal: the crane hook wears a yellow hard hat during the hoist | `drawHook()` in `js/fx.js` |

The end screen is unchanged: white blueprint grid, isometric tower on the right, a rotating multi-coloured 3D CAD model with a legend on the left (`js/cad.js`, untouched), plan sheets and the summary.

**Verified on 2026-11-26:** 3 full rounds with no console errors; works from `file://`; no errors without WebAudio; reduced motion gives a calm version; mute survives a reload; 60 fps in a Pixel 7 emulation during a gem hoist, reveal and build-up (measured on a server CPU, not a real phone). Hoist timings match the brief within about 250 ms.

## 2026-11-29 patch: tier reveals, tapering tower, landmark models

| Area | Where |
|---|---|
| Each tier has a `color` in `TIERS` (Low-Rise grey, Vanity orange, High-Rise green, Skyscraper sky blue, Supertall violet, Megatall gold). Used by the reveal, pips, hoist lines and icons | `js/config.js` |
| Tier building icons (one silhouette per tier). Animated version: ground line draws, mini crane, floors stack, crown drops, crane leaves. Static version is used in the end-screen rows | `js/icons.js` (`SkyIcons.building`) |
| Reveal: icon left of the tier name, tier-tinted scrim with blur, per-tier title entrance (Low-Rise rise, Vanity wobble + stamp, High-Rise tracking, Skyscraper wipe, Supertall stagger + glow, Megatall gold sheen) | `showReveal()`, "tier reveal" block at the end of `css/style.css` |
| In-game tower is drawn corner-on from the same nine bundled tubes as the end-screen model, so it steps in as it rises (6 → 5 → 4 → 3 → 2 tube widths at 240, 330, 780, 880 m) | `drawTower()` / `spanAt()` in `js/flat.js` |
| End screen: rotating wireframe of the tallest landmark cleared (or Pisa as the next target) to the left of the tower's structural model, same scale and rotation, with dashed height lines. 16 parametric models | `js/landmarks.js`, `CadModel.start(cv, h, landmark)` in `js/cad.js` |
| Polish: hoist tier labels moved to the left edge (they collided with the ruler), real letter-spacing on the zone caption, no blinking timer/topping text, question card hidden during hoist and reveal | `js/fx.js`, `js/flat.js`, CSS |

## Data

- **Prompt rule (from Ellis, 2026-11-26):** keep a prompt only if a typical CE undergraduate can name several valid answers. Rarity should come from going deeper, not from needing obscure trivia to score at all. "Name a bridge type" (suspension, arch, tied-arch…) is the model. "Name a named truss" was removed because even its common tiers are 19th-century patent names.
- **2026-11-27 batch (14 prompts, from Ellis):** CE jobs, PH construction companies, CE organizations (ACI / ACIP / American Concrete Institute Philippines is forced to Megatall at Ellis's request), rebar diameters (metric, imperial and bar-number forms share one entry and tier; uncommon commercial sizes rank higher), FRC fibers, concrete aggregates, codes/standards/manuals, concrete defects, dam types, contract/delivery methods, PPE, CE sub-disciplines, construction-management documents, and historic structures. Acronyms and full names are aliases of one entry. Companies: only names confirmed by web search or well documented were added; the rest of Ellis's list is in the project file `skyscraper.io/prompts-2026-11-27/companies-not-yet-added.md`.
- `data/questions.js` is the v2 bank: 67 prompts (53 before the 2026-11-27 batch), including 7 tagged `NSCP 2015` with `source` citations. Removed for being too obscure: truss types and the NSCP prompts for irregularities, soil profiles, wind classes, anchors and welds; on 2026-11-26 also the niche wood-product, masonry-term and earthwork-term prompts. Added in the simple style: slab types, column types, formwork types and water-treatment processes, and on 2026-11-26 six "Units" prompts (temperature, length, force, energy, volume, mass; at most one per round in the first pass). The engineers prompt also accepts CE textbook authors (Hibbeler, Gillesania, Besavilla, White, Das…). Every gem has a `facts` entry. Philippine dams and bridges are included, and footing and foundation count as structural elements.
- `data/expansions.js` holds about 850 long-tail answers for open-ended prompts: real bridges (about 395 total), real dams (about 236), failures, engineers, PH roads, CE software and formula names. It is merged by prompt id in `SkyMatcher.applyExpansions()`, and curated tiers win. **Add newly reported "this real X wasn't accepted" answers here**, choosing the tier by fame:
  - High-Rise: famous worldwide
  - Skyscraper: known to engineers
  - Supertall: a genuine deep cut
- `node tools/check-dataset.js` must report **0 errors**. It errors on gems without facts, facts keys that aren't display names, duplicate keys and unknown expansion ids. The warnings are typo-tolerance pairs, where an exact match still wins.
- Wikidata and Wikipedia rate-limit this cloud environment, so the long tail was curated by hand and spot-checked with web searches. Unbuilt or unconfirmed entries were dropped: the Bataan–Cavite bridge from "real bridge", plus Laiban, Chico River, Pasonanca and Upper Pulangi. Bataan–Cavite and Samal–Davao are still accepted in `ph-bridges` only, because both are well-known projects under way.
- Tier placement is editorial judgement. The chapter's members are the best reviewers of it.

## Open questions for Ellis (defaults in effect)

1. Remove the gem spoiler from the end-screen rows: **done** (each row now shows the tier's one-liner on hover or tap instead).
2. Gold accent for gems only: **yes**, using `#f5b400`. The Vanity tier line and stamp also use amber, so the trap reads as a warning.
3. More than one NSCP prompt per round: **no**, one per category in the first pass. To change it, allow `cats["NSCP 2015"] < 2` in `pickRound()`.
4. Full "Hook" mascot that follows the player and celebrates in the reveal: only the hook-with-hard-hat in the hoist is built.

## Testing recipe

```bash
python3 -m http.server 8766
```

Drive it with Playwright:
1. Click `#startBtn`. For each of the 8 prompts:
   - press Enter (skips the countdown)
   - fill `#answer` from `SkyGame.state.round[i].tiers[...]` and press Enter
   - wait for `SkyGame.state.phase === "reveal"`, then click `#nextBtn`
2. To force a timeout, set `SkyGame.state.deadline = performance.now() + 300`.
3. Set `SkyGame.skipFx = true` to make every animation instant, which is useful for fast multi-round tests.
4. Collect `pageerror` and console errors; there should be none.

## Possible next steps

- More open-ended long tails (PH flyovers, PH buildings) and a printable tier sheet for member review.
- The out-of-scope items from the brief (percentile curve, daily mode) need a server.
