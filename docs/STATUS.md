# Current state and implementation plan

Updated 2027-01-02. **Single authoritative handoff.** Read `AGENTS.md` first. Older handoffs are in `docs/STATUS_ARCHIVE.md` (reference only). Direct user instructions win.

## Done 2027-01-02: All 48/48 Play Tabletops Complete + Custom Home Screens Batch 5 (56 of 78)

- **Batch 5 Assets Shipped (10 new → 56 / 78 ready, `3,846 KiB` total across upgraded assets; all at `q=82`):**
  - **Play tabletops completed (48/48 — 100%):** `league-champion:p` (`69.2 KiB`), `league-champion:l` (`75.2 KiB`). Every primary theme (15/15) and crawl biome (9/9) now ships card-aware portrait (`720×1280`) and landscape (`1280×720`) tabletops.
  - **Custom card-free Home Screen backgrounds started (8/30):** `home-tavern:p` (`65.7 KiB`), `home-tavern:l` (`80.9 KiB`), `home-speakeasy:p` (`48.0 KiB`), `home-speakeasy:l` (`66.0 KiB`), `home-vip:p` (`63.5 KiB`), `home-vip:l` (`68.6 KiB`), `home-cabin:p` (`81.0 KiB`), `home-summer:p` (`65.0 KiB`) — zero central card-well boxes, open calm centers behind Title Crest / Setup controls, matched to shipped card backs.
- **Cycle-Free Home Screen CSS Wiring (`src/style.css`, `src/presentation/theme-palettes.css`, `src/presentation/landscape.css`):**
  - Routed `body:before`, `html.standalone body:before`, and `html.standalone .status-edge` through `var(--active-table-art, var(--table-art))` with `html:has(.setup) { --active-table-art: var(--home-art, var(--table-art)); }` (avoiding any `--table-art` cycle).
  - Scoped Tavern's `--home-art` strictly to `html:not([data-table]), html[data-table="tavern"]` (never bare `:root`) so un-generated themes fall back seamlessly to their own `--table-art`, and set `--home-art: initial;` in `landscape.css` for portrait-only Home themes (`cabin`, `summer`).
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**73/73 files, 917/917 tests**), and `BASE_PATH=/side-quest/ npm run build` (**13,860 KiB runtime**, **201.1 KiB gzip initial**, **602.6 KiB gzip lazy**; all 2,562 cards validated; all budgets passed; 0 warnings). Projected 78/78 runtime is ~15.3 MiB (safely under 18 MiB).
- **Risks:** None; no budget limits, balance bands, existing save fixtures, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana weekly quota reset (`2027-01-08T03:16:00Z` / **Jan 7, 2027 at 7:16 PM PT**) for the remaining **22 / 78** custom Home Screen backgrounds (`cabin:l`, `summer:l`, `observatory`, `spring`, `autumn`, `winter`, `quest`, `arcane-sanctum`, `gilded-crusade`, `league`, `championship-gold`, `shadow-syndicate`).

## Done 2027-01-01: Card-Aware Nano Banana Tabletops — Batch 4 (46 of 78; All 7 Quest Biomes + League Route Complete)

- **Batch 4 Tabletops Shipped (14 new → 46 / 78 ready, `3,163 KiB` total across upgraded assets; all at `q=82`):**
  - **Quest crawl biomes completed (7/7, both orientations):** `biome-forest:l` (`71.3 KiB`), `biome-mines:l` (`70.5 KiB`), `biome-crypt:p` (`58.8 KiB`), `biome-crypt:l` (`57.5 KiB`), `biome-tower:p` (`55.2 KiB`), `biome-tower:l` (`54.1 KiB`), `biome-frost:p` (`86.0 KiB`), `biome-frost:l` (`85.5 KiB`), `biome-fire:p` (`55.6 KiB`), `biome-fire:l` (`54.2 KiB`), `biome-coast:p` (`84.2 KiB`), `biome-coast:l` (`88.0 KiB`).
  - **Pokémon League biomes (1/2 complete):** `league-route:p` (`71.7 KiB`), `league-route:l` (`76.3 KiB`).
  - All 14 images preserve clean flat empty card wells, zero corner cutout rings, zero text/cards inside wells, and 1:1 portrait/landscape twin material unity. No Home Screen WebPs exist yet, so `--home-art` CSS stays untouched until Batch 5 begins.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**73/73 files, 917/917 tests**), and `BASE_PATH=/side-quest/ npm run build` (**13,214 KiB runtime**, **201.1 KiB gzip initial**, **602.6 KiB gzip lazy**; all 2,562 cards validated; all budgets passed; 0 warnings). Projected 78/78 runtime stays safely under 18 MiB (~15.5 MiB).
- **Risks:** None; no budget limits, balance bands, existing save fixtures, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana quota reset (`2027-01-02T06:19:00Z` / `10:19 PM PT`) for the remaining **32 / 78** backgrounds (`league-champion:p/l` finishing all 48/48 Play tabletops, then the 30 custom card-free Home Screen backgrounds).

## Done 2027-01-01: Binary Solo Won/Lost Challenges & Built-in Battle Countdown Clock

- **Why:** group-judged prompts (votes, heckles, laughs, subjective praise/acting) and teammate 1v1 duels (arm-wrestle, thumb war, RPS, staring contest) could be cheesed or thrown to protect shared party HP.
- **Content rework (all 210 Won/Lost battles and boss phases across `src/content/league/*.ts` and `src/content/dungeon/*.ts`):**
  - Rewrote **114** Pokémon League encounters (`66` battle cards + `48` boss phases across Kanto–Paldea, `league/routes.ts`, `league/phases.ts`; kept `pokemon.route-veteran-victory` untouched for the badge-case lock and `pokemon.gym-byron#phase1` untimed with `Bastiodon`).
  - Rewrote **96** The Quest encounters (`72` battle cards + `24` boss phases across all 9 regions, `rares.ts`, `echoes.ts`, `side-quests.ts`, `dungeon/phases.ts`; kept `dungeon.bridge-troll#phase1` untimed).
  - Every encounter is now a strictly binary, objective, solo challenge (trivia/category/math/reverse-spell/tongue-twister/balance/hold/chug/exercise) with Pokémon League kept clean, Realms within its voice rules, and zero rewritten rules over 90 characters.
- **Built-in battle countdown clock (`src/game/types.ts`, `src/game/timer.ts`, `src/game/crawl/bosses.ts`, `src/game/crawl/rival.ts`, `src/content/validate.ts`, `src/content/author.ts`, `src/components/CardActions.tsx`, `src/screens/Play.tsx`, `src/presentation/crawl.css`, `src/presentation/landscape.css`):**
  - Added `Phase.timer?: TimerDefinition` and `TimerDefinition.hold?: true` (countdown-only on non-dice `battle: true` cards/phases; `hold` rejected on non-battle cards and fuses). Exported `clock(seconds, end)` and `hold(seconds, end)` in `src/content/author.ts`, and extended `atBeat()` to swap `phase.timer` while stripping base `dice`/`timer`.
  - Extracted `CountdownLive` from `CardActions.tsx` for reuse inside `Play.tsx`'s timed verdict UI: no `Skip` plaque on battles; `clock()` sprints show `[clock] [Won] [Lost]` (3 plaques fitting cleanly at 320px); `hold()` locks `Won` until the clock completes while `Lost` settles early.
  - Added `paused` support to `useCardActions` and tracked `inVerdict` in `Play.tsx` so early wins that trigger the `Felled` stamp or `SpoilsSheet` pause the clock and hide `CardActions`/`TimerBlast`. Kept Gary's `invoice` enabled on timed battle cards in `src/game/crawl/rival.ts` (preserving exact RNG/balance equivalence) and gated `acting` with `!rivalHold`.
- **Tests, fixtures, and generated files:** added `tests/binary-challenges.test.ts` (all 210 encounters, subjective/1v1 regex, countdown-seconds match, League clean check, validation/`atBeat`/save round-trip), updated `tests/variety.test.ts` (`table fight` before `timer`), `tests/browser/crawl.spec.ts` (switched trial test to `dungeon.lichs-scribe`, updated `bridge-troll`, added hold trial, 320px sprint fit, and early-won boss spoils-pause tests), and `tests/browser/quest.spec.ts` (`Start the clock` scoped to `.card-choice` on `gym-jasmine`, idle timed base plaque count on `route-fisherman`). Added 2 new save fixtures (`tests/fixtures/saves/2027-01-01-league-timed-battle.json`, `2027-01-01-crawl-timed-trial.json`) via `scripts/save-fixtures.ts`. Regenerated `docs/CARD_REVIEW.md` and `docs/card-review.csv` (`content:manifest` checked, unchanged); updated `docs/AUTHORING.md`.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**73/73 files, 917/917 tests**), `npm run test:balance` (**2/2 files, 12/12 tests**: League **25.6%** win, **67.5** draws, evolution 50%/25%, Bidoof 6% vs next worst 17%; Dungeon **31.3%** win, **60.9** draws, dragon 69% reached / 46% win, rivals joined 42% / duel won 48% / went in first 42% / betrayed 29%, jokes 1%/2%/3% vs next worst 23%, heroic **11.8%**), `BASE_PATH=/side-quest/ npm run build` (**2,562 cards** validated, **12,450 KiB runtime**, **201.1 KiB gzip initial**, **602.5 KiB gzip lazy**, largest chunk `library-D4xjEotE.js` **148.9 KiB**; budgets passed), Playwright `@release` (**28/28** Chromium + WebKit; WebKit `dice.spec.ts:147` timed out once on 2 workers and passed solo), and **9/9** modified/new battle specs in Chromium.
- **Note on non-`@release` baseline drift:** unrelated pre-existing failures observed in `crawl.spec.ts:1378` (two `input[switch]` nodes since haptics PR), `quest.spec.ts:131/187/259` & `moments.spec.ts:372` (evolutions moved to rare pool in PR #151), and `moments.spec.ts:160/252` were left untouched outside scope.
- **Risks:** None; no budget limit, balance band, existing save fixture, or `reference/` file modified.

## Done 2027-01-01: Longer League Type Clash & Two-Step Poké Ball Tap

- **Longer League "Super effective!" / prompt screen (`src/components/moments/views.tsx`, `src/presentation/moments.css`):**
  - Extended `LENGTH.clash` and `.moment-clash`'s `--hold` from `1600ms` to `2600ms`, and adjusted `@keyframes clash-hold` entry stops (`24%/29%/33%` → `15%/18%/21%`) so the shout and prompt line still snap in at ~0.39s and hold steady to 90% (~2.34s). `clash` stays ambient and in `CUT_ON_MOTION`, so rolling still dismisses it immediately.
- **Two-step Poké Ball tap & click-through fix (`src/components/BallThrow.tsx`, `src/presentation/ball/stage.ts`):**
  - Tapping while the Poké Ball is moving (`!landed`) now transitions to the throw result on the same view (`setLanded(true)`) instead of immediately unmounting, and `mountBallStage` exposes `resolveNow()` (with extracted `burstResult()`) to snap the 3D ball straight to its final caught/broke-free pose and burst (also handled if the 3D chunk finishes loading after an early tap).
  - Tapping once the result is shown (`landed`) dismisses the overlay back to the original card view.
  - Added `event.preventDefault()` and `swallowClick()` in `BallThrowStage`'s `onPointerDown` so the follow-up click never falls through to discard the card underneath.
- **Verified:** `npm run typecheck`, `npm run lint`, `npm test` (**72/72 files, 905/905 tests**), `BASE_PATH=/side-quest/ npm run build` (**12,438 KiB runtime**, **200.7 KiB gzip initial**, **601.0 KiB gzip lazy**, largest chunk `library-DfePuprJ.js` **149.0 KiB**; all 2,562 cards validated; budgets passed).
- **Risks:** None; display/interaction-only changes, no engine math, budget limits, balance bands, existing save fixtures, or `reference/` files touched.
- **Next task:** Push/PR/merge when requested, and continue the Tabletop Art batch queue on quota reset.

## Done 2027-01-01: Consistent Gross Roll Targets & Active Modifier Seal in Adventure Modes

- **Why it was confusing:** in The Quest and Pokémon League, the bottom-right target gem (`.stake-target`) showed the *net* raw die face needed (`base - bonus`), while bonuses were announced as `+N` / `−N` (HUD send-in chip, perks, push-your-luck) and the results screen showed the math to the *gross* total (`face + bonus = total`) right above the *net* gem (so `8 + 2 = 10` next to `9+` could be a loss, or `12 − 2 = 10` next to `12+` could be a win).
- **Consistent gross target + active roll modifier (`src/game/dice.ts`, `src/components/crawl/CardStakes.tsx`, `src/components/Cards.tsx`, `src/components/crawl/Record.tsx`, `src/presentation/crawl.css`, `src/presentation/landscape.css`):**
  - Extended `rollTarget(session, card)` to return `{ target, base, bonus, count, sides }` (preserving `.target` unchanged for balance simulations and unit tests, with zero save/engine math changes).
  - The bottom-right `.stake-target` gem now always displays the **gross** total to beat (`target.base+`), both before rolling and on the results screen, so `[ face ] ±bonus = [ total ]` compares directly against the gem.
  - Added a compact `.stake-bonus` pill (`+2 roll` / `−2 roll`, portrait + landscape) beside `.stake-target` before rolling whenever `target.bonus !== 0` (hidden once resolved since the results equation already shows the modifier), and updated `SealLegend` in How to play.
  - Skipped printing misleading `+bonus = total` arithmetic on Natural 20 and Natural 1 results (`!roll.natural`), since naturals ignore roll modifiers (never showing `1 + 2 = 1` or `20 − 2 = 20`).
- **Verified (`tests/starters.test.ts`, `tests/lair.test.ts`, `tests/browser/quest.spec.ts`, `tests/browser/crawl.spec.ts`):**
  - `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 905/905 tests**), `BASE_PATH=/side-quest/ npm run build` (**12,437 KiB runtime**, **200.5 KiB gzip initial**, **600.9 KiB gzip lazy**; all 2,562 cards validated; all budgets passed; 0 warnings), and Playwright `@release` Chromium (**14/14 passed** + visual screenshot check of `send-in.png` / `sent-in.png`).
- **Risks:** None; display-only change, no engine math, budget limits, balance bands, existing save fixtures, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana quota reset (`2027-01-02T01:19:00Z` / `5:19 PM PT`) for the remaining **46 / 78** backgrounds (`biome-forest:l`, `biome-mines:l`, remaining 7 crawl biomes × 2, and all 15 custom Home Screen backgrounds × 2).

## Done 2027-01-01: Card-Aware Nano Banana Tabletops — Batch 3 (32 of 78; All 15 Primary Themes Complete)

- **Batch 3 Tabletops Shipped (14 new → 32 / 78 ready, `2,194 KiB` total across upgraded assets; all at `q=82`):**
  - **The Quest completed (3/3):** `quest:p` (`70.6 KiB`), `quest:l` (`71.2 KiB`), `arcane-sanctum:p` (`69.9 KiB`), `arcane-sanctum:l` (`65.2 KiB`), `gilded-crusade:p` (`72.3 KiB`), `gilded-crusade:l` (`70.8 KiB`).
  - **Pokémon League completed (3/3):** `league:p` (`78.3 KiB`), `league:l` (`82.5 KiB`), `championship-gold:p` (`63.1 KiB`), `championship-gold:l` (`64.8 KiB`), `shadow-syndicate:p` (`62.7 KiB`), `shadow-syndicate:l` (`50.0 KiB`).
  - **Crawl Biomes started (2/18):** `biome-forest:p` (`75.9 KiB`), `biome-mines:p` (`65.7 KiB`).
  - **All 15 primary themes** (Night, Seasonal, The Quest, Pokémon League) are now 100% upgraded in both portrait (`720×1280`) and landscape (`1280×720`) with 1:1 twin material unity, clean flat empty card wells, zero corner cutout rings, and zero text/cards inside the wells. No Home Screen WebPs exist yet, so `--home-art` CSS stays untouched until Group 6 begins.
  - Follow-up opportunity: measure painted prop light anchors in `src/presentation/lighting.ts` for the 6 newly upgraded Quest & League themes (matching PR #150 for Night & Seasonal).
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 904/904 tests**), and `BASE_PATH=/side-quest/ npm run build` (**12,435 KiB runtime**, **200.3 KiB gzip initial**, **600.9 KiB gzip lazy**; all 2,562 cards validated; all budgets passed; 0 warnings).
- **Risks:** None; no budget limits, balance bands, existing save fixtures, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana quota reset (`2027-01-02T01:19:00Z` / `5:19 PM PT`) for the remaining **46 / 78** backgrounds (`biome-forest:l`, `biome-mines:l`, remaining 7 crawl biomes × 2, and all 15 custom Home Screen backgrounds × 2).

## Done 2027-01-01: League harder, send-in strategy, rarer evolutions

- **Why it felt easy:** the balance bot assumed 55% on Won/Lost challenges; real tables win ~75%+. `tests/league.balance.test.ts` now uses 0.75, and late bosses (Legendary/Elite 6, Champion 7) were easier than mid-game.
- **Difficulty:** `shared.ts` `GYM_NEED=[5,6,7,8,9,9,10,10]`, `LEGENDARY_NEED=9`, `ELITE_NEED=9`, `CHAMPION_NEED=11`; `journey.ts` `WILD_NEED=[5,5,6,7,8,8,9,9,10]`, `WILD_HURT=[1,1,1,1,2,2,2,2,2]`, `HIDEOUT_BOSS_NEED=9`. Pewter Mart "Drink 3" is a Great Ball, Saffron Mart "Drink 4" an Ultra.
- **Team switching:** `sendInEffect` (`game/crawl/team.ts`): a super-effective teammate may enter d6/2d6/3d6 fights (advantage) and on a d20 fight cancels the starter's type disadvantage as well as adding its bonus. No save field; an old `assist` on a d6 fight just reads as advantage.
- **Evolutions:** `EVOLUTION_ODDS = 0.1` (`journey.ts`); each route's evolution cards moved from its main pool to a `rare` pool (all 9 kept).
- **Measured (4,200 runs @75%):** win 25.6%, 67.5 draws, evolve>=1 50%, final form 25%, worst starter piplup 17%, Bidoof 6%.
- **Verified:** typecheck, lint, `npm test` (904), balance test, build (200.3 KiB gzip initial, budgets pass).
- **Risks:** calibration now assumes 75% verdict wins. Team test for the d20 weakness cancel uses a gym card placed off-slot, so it does not play the round.

## Done 2027-01-01: Batch 2 Painted Prop Light Anchors (All 9 Night & Seasonal Themes)

- **Pixel-Measured Batch 2 Anchors (`src/presentation/lighting.ts`):**
  - Replaced placeholder `cabin.landscape` coordinates with measured values from `public/art/landscape/table-cabin.webp` (brass hurricane lantern `ember`, steaming cocoa mug `steam`).
  - Added measured portrait & landscape `PROP_LIGHT_ANCHORS` for `observatory` (wax candle `lamp`, moonstone crystal `sparkle`), `spring` (garden lantern `lamp`, porcelain teacup `steam`), `summer` (brass nautical lantern `lamp`, sunlit iced amber drink `sparkle`), `autumn` (copper lantern `ember`, pillar candle `ember`), and `winter` (storm lantern `lamp`, mulled-wine mug `steam`). All 9 `NIGHT_THEME_IDS` now have 2 exact painted prop anchors in both orientations, verified outside the central card well.
- **Verified (`tests/particles-lighting.test.ts`):**
  - Asserted every theme in `NIGHT_THEME_IDS` defines 2 portrait & 2 landscape anchors, checked `winter` landscape lookup and `autumn` `packPropLights`, and moved the corner-fallback check to `"unmapped-theme"`.
  - `npm run typecheck` (0 errors), `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 903/903 tests**), `BASE_PATH=/side-quest/ npm run build` (**11,820 KiB runtime**, **199.9 KiB gzip initial**, **600.7 KiB gzip lazy**, largest chunk `library-C8_EPuXC.js` **149.0 KiB**; 2,562 cards validated; all budgets passed; 0 warnings).
- **Risks:** None; display-only coordinates, no budget limits, balance bands, existing save fixtures, or `reference/` files touched.

## Done 2027-01-01: Next-Gen Cross-Layer Lighting, Prop Anchors, Under-Card Auras & Particle Polish

- **Live Tabletop Pin Projection & Unified Light Bus (`src/presentation/table-pin.ts`, `src/presentation/lighting.ts`):**
  - Exported `CardRect`, `LiveTableGeometry`, `getLiveTableGeometry`, `projectTableUvToScreen`, and optional `meta` on `applyTablePin` so shaders, CSS halos, and particle emitters follow the exact rendered tabletop image and measured card rect.
  - Added `PROP_LIGHT_ANCHORS` for painted Batch 1 portrait & landscape tabletops (`tavern`, `speakeasy`, `vip`, `cabin`) with fallback corner key-lamps (`propLightsFor`), bounded multi-harmonic `flickerFactor`, `packPropLights`, `resolveLampRestDirection`, active scene rig tracking (`setActiveLightScene` / `getActiveLightRig`), stride-7 `packActiveLightsScreen`, and zero-idle `subscribeFlashPulse`.
- **60 fps Shaders, Prop Halos, Foil Coupling & Shadow Contrast (`src/presentation/stage/shader.ts`, `src/components/TableShader.tsx`, `src/components/RareFoil.tsx`, `src/components/Atmosphere.tsx`, `src/presentation/theme.css`):**
  - Capped `runShader` to ~60 fps (`MIN_FRAME_MS`), switched soft half-res tabletop shaders to 3-octave `fbm3`, added `propGlow` / `flickerAmp` across all 11 tabletop backdrops, and coupled `RareFoil` to the active theme key light + dynamic tabletop flashes.
  - Exposed `--light-flicker`, `--lamp-x`, and `--lamp-y` on `:root` to anchor `.firelight` and `.candle`, and added a GPU-composited `.table-shadow` (`canopy`, `hearth`, `spotlight`, `calm`; hidden under Reduced Motion).
- **Card Speculars, Resting Lamp Shadows & Flash Rim Bounce (`src/style.css`, `src/presentation/theme.css`, `src/screens/Play.tsx`):**
  - Replaced hardcoded warm cream speculars in `.card-front::before`, `.card-back::before`, and `.card-stage.flip .card-front::after` with `var(--light-key)`.
  - Added `.card-flash-rim` inside both card faces, flash-reactive `.card-edge`, resting lamp shadow/rim direction vars (`--rest-shadow-*`, `--rest-rim-*`, `--rest-rim-alpha` gated behind `!reducedMotion()`), and `subscribeFlashPulse` on `stageRef`.
- **Shared-Clock Ambient Engine, Tension Weather, Prop Emitters & Scattering (`src/components/AmbientCanvas.tsx`):**
  - Unified `AmbientCanvas` and `ForegroundBokeh` onto one shared rAF/tilt clock, made `edgeWeight`/`rimBokehWeight` card-rect-aware (preserving 4-arg compatibility), added tension-coupled wind/speed/turbulence, prop-originated emitters (`ember`, `steam`, `lamp`, `sparkle`), dynamic light + analytic beam volumetric scattering (with zero-initialized RGB tint accumulation), Speakeasy mist wisps, backlit petals/leaves, and outer-rim constellation hairlines.
- **Under-Card Shockwaves, Spline Trails, Persistent Auras & Homing Streams (`src/style.css`, `src/presentation/moments-eager.css`, `src/components/moments/particles.ts`, `src/presentation/card-aura-fx.ts`, `src/screens/Play.tsx`, `src/components/crawl/PartyPulse.tsx`, `src/components/moments/views.tsx`):**
  - Added `--z-particles-under: -1` and lazy `.moment-particles-under` stepped with the over canvas in one loop, quadratic-midpoint spline trails with hot white cores, and contact shadows under bouncing coins and shards.
  - Added `card-aura-fx.ts` (`resolveCardAura` + low-rate under-card `startCardAuraEmitter`) for boss/dragon, climbing pot, Last Call, and active jinx cards; added under-card reveal shockwaves (no center flip dust puff), HP loss bleed `stream()`, pot escalation `stream()`, and `streamToChip` / `convergeStreams` across `Badge`, `LootFound`, `Join`, `JinxLaid`, `Evolution`, and `LevelUp`.
- **3D Stage Flicker & Bounce Pools (`src/presentation/dice/library.ts`, `src/presentation/coin/stage.ts`):**
  - Wired live `keyLight` flicker during toss and ~24 fps settled gleam on dice, heavy-bounce under-card shockwaves (`energy >= 0.78`), additive dramatic settle glow pools beneath Nat 20/doubles/fumble dice, and coin key-light flicker + metallic tabletop bounce glow disc.
- **Verified (`tests/table-pin.test.ts`, `tests/particles-lighting.test.ts`):**
  - `npm run typecheck` (0 errors), `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 903/903 tests**), `BASE_PATH=/side-quest/ npm run build` (**11,818 KiB runtime** post-merge with PR #148 Batch 2 tabletops, **199.7 KiB gzip initial**, **600.7 KiB gzip lazy**, largest chunk `library-CSXfh2bP.js` **149.0 KiB**; all budgets passed; 0 warnings), and Playwright `@release` Chromium (**14/14 passed** in 1.1 m pre-merge; CI runs Chromium + WebKit shards on the merge commit).
- **Risks:** None; display-only changes, all continuous effects respect Reduced Motion and pause on hidden/idle/modal, no budget limits, balance bands, existing save fixtures, or `reference/` files touched.

## Done 2027-01-01: Card-Aware Nano Banana Tabletops — Batch 2 (18 of 78; All 9 Night & Seasonal Complete)

- **Cross-VM Tabletop Pipeline Tracking (`scripts/tabletop-art.ts`):**
  - Added `isUpgradedOutput` checking committed WebP dimensions (`720×1280` portrait, `1280×720` landscape) so progress stays accurate across VMs/conversations without raw artifacts on disk, and skipped re-encoding unchanged raw files unless `--force` is passed.
- **Batch 2 Tabletops Shipped (11 new → 18 / 78 ready, `1,231 KiB` total across upgraded assets; all at `q=82`):**
  - **Night completed:** `cabin:l` (`59.9 KiB`), `observatory:p` (`65.8 KiB`), `observatory:l` (`80.5 KiB`) — **Cabin**, **Starlight**, **Tavern**, **Speakeasy**, and **VIP** are now 100% upgraded in both portrait and landscape.
  - **Seasonal completed:** `spring:p` (`61.8 KiB`), `spring:l` (`57.7 KiB`), `summer:p` (`62.6 KiB`), `summer:l` (`60.2 KiB`), `autumn:p` (`76.1 KiB`), `autumn:l` (`64.9 KiB`), `winter:p` (`97.8 KiB`), `winter:l` (`84.7 KiB`) — **all 4 Seasonal themes** are now 100% upgraded in both portrait and landscape.
  - All 11 images preserve clean, flat, uncluttered central card wells matched to `zone_guide_portrait.png` / `zone_guide_landscape.png` with rich theme-matched overhead props strictly in the outer margins and zero text/cards inside the wells. No Home Screen WebPs generated yet, so `--home-art` CSS stays untouched until Group 6 begins.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 899/899 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,795 KiB runtime**, **194.6 KiB gzip initial**, **599.3 KiB gzip lazy**; all 2,562 cards validated; all budgets passed; 0 warnings).
- **Risks:** None; no budget limits, balance bands, existing save fixtures, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana quota reset (`2027-01-01T20:20:00Z` / `12:20 PT`) for the remaining **60 / 78** backgrounds (3 Quest themes × 2, 3 League themes × 2, 9 crawl biomes × 2, and 15 custom Home Screen backgrounds × 2).

## Done 2026-12-31: Remove Center Particle Burst on Card Flip

- **Removed Center Flip Dust Puff (`src/screens/Play.tsx`):**
  - Removed the `emitBurst("dust", { x: cx, y: midY, ... })` particle puff fired at the center of `.card-stage` on every card flip (and removed the now-unused `"dust"` literal from `emitBurst`'s preset union). Subtle background ambient wake (`impulseAmbient`), tabletop light (`flashLight`), and special-card reveal bursts remain intact.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 899/899 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,327 KiB runtime**, **194.6 KiB gzip initial**, **599.3 KiB gzip lazy**; all budgets passed; 0 warnings).
- **Risks:** None; display-only change, no budget limits, balance bands, existing save fixtures, or `reference/` files touched.

## Done 2026-12-31: Motion Tilt On by Default (Matching Haptics) with Once-Per-Session Play-Tap iOS Prompt

- **Opt-Out Motion Tilt Default (`src/app/persistence.ts`, `src/main.tsx`, `src/screens/GameDialogs.tsx`, `src/components/tray/Menu.tsx`):**
  - Switched `Preferences.gyro?: true` to `Preferences.gyroOff?: true` (omitted when Motion tilt is on, matching `muted?: true` and `hapticsOff?: true` — Haptics was already on by default), preserved across `loadPreferences`, `chooseLength`, and `chooseQuest`.
  - Synced `setGyroEnabled(!prefs.gyroOff)` on boot/changes and updated `CrawlMenu` default prop to `gyro = true`.
- **Once-Per-Session iOS Permission on Play (`src/presentation/gyro.ts`, `src/main.tsx`, `tests/card-physics.test.ts`):**
  - Added `requestGyroPermissionOnStart()` called synchronously inside `start()` (**Play**) and `replay()` (**Play again**) whenever `!prefs.gyroOff`. On Android/non-iOS it resolves immediately with zero prompts; on iOS Safari it prompts `DeviceOrientationEvent.requestPermission()` at most once per page session, re-binding `deviceorientation` immediately on grant and never re-prompting on subsequent Play taps if declined (while the Pause menu **Motion tilt** row still lets the user explicitly grant or turn it off). Turning Motion tilt off (`gyroOff: true`) skips the Play prompt altogether.
  - Updated unit tests in `tests/card-physics.test.ts` covering Play-tap once-per-session iOS prompting, Pause opt-in, and `Preferences.gyroOff` persistence.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 899/899 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,327 KiB runtime**, **194.7 KiB gzip initial**, **599.3 KiB gzip lazy**; all budgets passed; 0 warnings).
- **Risks:** None; no budget limits, balance bands, existing save fixtures, or `reference/` files touched.

## Done 2026-12-31: Fix iOS 26.5+ Button Text Wrapping & Chevron Styling with Haptic Overlays

- **Resilient Direct-Child Button Selectors (`src/presentation/theme.css`, `src/presentation/house-packs.css`):**
  - On iOS Safari 26.5+, `initHaptics()` (`src/app/haptics.ts`) appends a trailing `<label for="sq-haptic-direct" class="haptic-hit">` inside eligible `<button>` elements, which caused `:last-child` selectors on direct `<span>` children to stop matching: `.quest-mode > span:last-child` lost `display: grid` (collapsing `Pokémon League` / `The Quest` titles and subtitles onto one inline run) and `.pack-selector > span:last-child` lost its `2rem` gold chevron sizing.
  - Switched both rules to `:last-of-type` (plus `min-width: 0` on `.quest-mode > span:last-of-type`) and scoped `.house-field label` to `.house-field > label` so button haptic overlays are never matched.
- **Regression Tests & Verification (`tests/haptics.test.ts`, `tests/browser/layout.spec.ts`):**
  - Added a CSS safety unit guard in `tests/haptics.test.ts` and a Setup browser layout test in `tests/browser/layout.spec.ts` simulating appended `.haptic-hit` `<label>` overlays and asserting vertical title/subtitle stacking and `2rem` chevron sizing.
  - Verified: `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 899/899 tests**), `BASE_PATH=/side-quest/ npm run build` (**11,327 KiB runtime**, **194.6 KiB gzip initial**, **599.2 KiB gzip lazy**; all budgets passed; 0 warnings), and Chromium screenshot verification of Setup with `.haptic-hit` overlays attached.
- **Risks:** None; no budget limits, balance bands, existing save fixtures, or `reference/` files touched.

## Done 2026-12-31: Premium Multi-Beat Card Flip & Every-Bounce Dice/Coin/Ball Haptics

- **Fixed iOS Switch Bounces & Direct-Tap Interference (`src/app/haptics.ts`, `src/components/Cards.tsx`, `src/screens/Play.tsx`):**
  - Removed the `|| hasSwitchSupport()` early return in `hapticBounce(energy)` so every 3D dice bounce, wall rebound, die-to-die clack, coin bounce/rim-spiral, and Poké Ball landing/wobble fires Taptic Engine ticks on iOS Safari (with a crisp double-tick on heavy slams `>= 0.72`) as well as punchier `12–38 ms` pulses (`26 ms` rate-limit) on Android.
  - Separated the hidden programmatic switch (`#sq-haptic-switch`) from the iOS 26.5+ direct-tap switch (`#sq-haptic-direct`, mounted via `needsDirectTapOverlay()` only on Safari 26.5+/27+ with click listeners attached directly on the `<label>` overlay instead of calling `stopImmediatePropagation()` in `window` capture) so iOS 18–26.4 programmatic ticks are never suppressed and iOS 26.5+ native switch activation is never blocked.
- **Choreographed Tactile Rhythms & Expanded Coverage (`src/app/haptics.ts`, `src/presentation/dice/{trajectory,library}.ts`, `src/presentation/ball/stage.ts`, `src/components/CardActions.tsx`, `src/screens/{Play,Setup}.tsx`, `tests/haptics.test.ts`):**
  - Upgraded card flips to a 3-beat choreography synced to the 560 ms turn (`lift → mid-air snap → tabletop land`), deals to a 4-card riffle, discards to a 2-beat flick, and dialed up Android pattern weights (`12–75 ms`).
  - Lowered `detectDiceImpacts` table-bounce threshold (`dvz > 0.85`) to catch late-roll settle hops, boosted die-on-die clacks, lowered dice micro-shake threshold (`>= 0.42`), added a crisp `select` settle click on ordinary dice rolls, and added both Poké Ball tabletop landing bounce haptics before the capture wobbles.
  - Enabled live fuse heartbeat ticks across all haptic backends and added tap haptics to the remaining Setup/Play sheet buttons (`Use`, `House Rules`, `Card packs Done`).

## Done 2026-12-31: Stop Repeated iOS Motion & Orientation Permission Prompts

- **No Unsolicited iOS Permission Popups (`src/presentation/gyro.ts`, `src/screens/GameDialogs.tsx`, `tests/card-physics.test.ts`):**
  - Removed the global `window` capture click interceptor (`bindIOSRecovery` / `onIOSRecoveryTap`) that had been calling `DeviceOrientationEvent.requestPermission()` on the first tap of every launch/reload whenever `prefs.gyro` was saved (and could re-prompt immediately after granting before the first sensor event arrived).
  - Added `hasGyroPermission()` tracking explicit session grants (`iosPermissionGranted`) or passive sensor events (`gyroEventSeen`), and wired `gyroOn = !!prefs.gyro && hasGyroPermission()` in `GameDialogs.tsx` so iOS **only** prompts when the user explicitly taps **Motion tilt** in the Pause menu.
  - Added regression test in `tests/card-physics.test.ts` asserting zero `click` listeners and zero automatic `requestPermission()` calls when `setGyroEnabled(true)` runs on iOS.

## Done 2026-12-31: Prevalent, Premium Cross-Platform Haptics & Vibrations

- **Dual-Engine Tactile Haptics (`src/app/haptics.ts`, `src/style.css`, `src/app/CLAUDE.md`):**
  - Replaced the single-pulse hidden switch experiment with a 13-pattern semantic vocabulary (`tick`, `tap`, `select`, `flip`, `discard`, `deal`, `roll`, `success`, `heavy`, `warning`, `error`, `fanfare`, `boom`) plus energy-scaled, rate-limited `hapticBounce(energy)` (`8–26 ms`, `32 ms` minimum gap).
  - **Android / Chromium (`navigator.vibrate`):** full calibrated millisecond rhythms across UI taps, gestures, physics collisions, fuses/countdowns, and hero moments.
  - **iOS Safari 18–26.4:** synchronous `<input type="checkbox" switch>` ticks plus scheduled multi-pulse rhythms (`roll`/`success`/`heavy`/`warning` double-pulse; `error`/`fanfare`/`boom` triple-pulse) within the active gesture window.
  - **iOS Safari 26.5+ / iOS 27 (WebKit bug 309082):** automatic `initHaptics()` DOM observer equips eligible leaf `<button>`s with transparent `<label for="sq-haptic-switch" class="haptic-hit">` overlays (zero-specificity `:where(.haptic-host)` anchor), `.card-back` renders a direct-tap overlay, and active play `CardFace` renders its root as `<label for="sq-haptic-switch" class="study-face haptic-card-face">` (preserving native `.study-rules` scrolling). Real taps ride the native switch activation only when the handler calls `haptic()`, and call `event.preventDefault()` otherwise so disabled/scrolled/conditional taps stay silent while `window` capture stops `"LABEL"`/`"INPUT"` targets from leaking.
- **User Preference & Pause Menu Toggles (`src/app/persistence.ts`, `src/main.tsx`, `src/screens/GameDialogs.tsx`, `src/components/tray/Menu.tsx`):**
  - Added optional `Preferences.hapticsOff?: true` (default **On**, omitted when on; preserved across `loadPreferences`, `chooseLength`, `chooseQuest`) and **Haptics: On / Off** rows in both Plain Pause and Crawl Pause menus (gated by `supportsHaptics()`).
- **Prevalent Coverage Across Cards, Gestures, Timers, 3D Stages & Moments (`src/screens/{Play,Setup,Completion}.tsx`, `src/components/{Cards,CardActions,UI,ThemeStudioModal,FullScreenDice,BallThrow}.tsx`, `src/components/tray/{Tray,Inventory}.tsx`, `src/components/crawl/PartyPulse.tsx`, `src/components/moments/Director.tsx`, `src/presentation/{dice/library,coin/stage,ball/stage}.ts`):**
  - Card tap reveal (`flip`), roll (`roll`), discard (`discard`), blocked-plaque nudge (`warning`), drag-to-flip 90° midpoint detent & swipe-to-discard threshold detent (`tick`), Won/Lost/Spoils/Offers/Choice/Press/Catch/Rival/Item plaques.
  - Secret hold/release wax-seal ticks, fuse ignition (`roll`), live escalating fuse heartbeat ticks, 3-2-1 countdown warning beats, BOOM/TIME slams, and Most Likely To `3, 2, 1, POINT!` rhythmic cadence.
  - Physics-synced 3D dice collisions + Nat 20/Nat 1/Doubles settle bursts, 3D coin bounces/rim-spiral/settle, 3D Poké Ball escalating capture wobbles + catch fanfare / break-free shudder, Party Pulse heart hurt/heal/wipe, Moment Director hero beats, Setup modes/packs/themes/start, Prologue, Tray, and Completion fanfare/unlock seals.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**72/72 files, 896/896 tests**, including new `tests/haptics.test.ts`), and `BASE_PATH=/side-quest/ npm run build` (**11,326 KiB runtime**, **194.5 KiB gzip initial**, **599.2 KiB gzip lazy**; all budgets passed; 0 warnings).
- **Risks:** None; no budget limits, balance bands, existing save fixtures, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana quota reset (`2027-01-01T00:22:00-08:00`) for the remaining **71 / 78** tabletops & custom Home Screen backgrounds.

## Done 2026-12-31: Pin Tabletop Card Well to Actual Card Center + Expand Plan to 78 (Adding 15 Custom Home Screens)

- **Dynamic Card-Center Tabletop Pinning (`src/presentation/table-pin.ts`, `src/screens/Play.tsx`, `src/style.css`, `src/presentation/landscape.css`, `src/presentation/theme.css`, `tests/table-pin.test.ts`):**
  - Added pure `computeTablePin` + `applyTablePin` measuring `.card-stage`'s exact live bounding rect on mount, resize, `ResizeObserver`, `visualViewport` resize, and orientation changes so the painted tabletop's card-landing well pins dead-center to the actual card (with a subtle symmetric ~4% halo and guaranteed full viewport coverage with zero exposed edges) across iPhone SE, iPhone 15/16 Pro (with/without Dynamic Island insets), iPad, and 16:9 AirPlay/TV.
  - Wired `var(--table-bg-pos, ...)` and `var(--table-bg-size, ...)` identically across `body:before`, `html.standalone body:before`, `html.standalone .status-edge`, and `.biome-surface` so the standalone iOS status-bar strip and crawl biome overlays stay 100% locked in step; clears automatically on unmount for Setup & Completion.
- **Portrait Blueprint Recentering & Home Screen Pipeline (`scripts/tabletop-art.ts`, `public/art/table{,-speakeasy,-vip,-cabin}.webp`):**
  - Shifted `zone_guide_portrait.png` well center from `46%` → `50%` (`w=68%`, `h=56%`) and cleanly reframed the 4 Batch 1 portrait tabletops via a 3-band vertical shift (zero side mirroring, 100% untouched circular bottom props) so the brass/gold/copper card well wraps the real iPhone card symmetrically on all four sides.
  - Expanded `scripts/tabletop-art.ts` to **78 total targets** (48 Play tabletops + **30 custom Home Screen backgrounds** for all 15 themes in Portrait & Landscape using card-free `home_guide_*.png` blueprints).
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**71/71 files, 891/891 tests**, including new `tests/table-pin.test.ts`), and `BASE_PATH=/side-quest/ npm run build` (**11,319 KiB runtime**, **192.6 KiB gzip initial**, **599.0 KiB gzip lazy**; all budgets passed; 0 warnings).
- **Risks:** None; no budget limits, balance bands, saves, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana quota reset (`2027-01-01T00:22:00-08:00`) to generate, PR, verify, merge, and deploy the remaining **71 / 78** tabletops & custom Home Screen backgrounds across quota cycles until all 78/78 are live.

## Done 2026-12-31: Card-Aware Nano Banana Tabletop Overhaul — Batch 1 (7 of 48)

- **Blueprint-Guided Card-Aware Tabletop Pipeline (`scripts/tabletop-art.ts`):**
  - Added a reproducible pipeline generating `9:16` portrait (`720×1280`) and `16:9` landscape (`1280×720`) card-zone blueprint guides (`zone_guide_portrait.png`, `zone_guide_landscape.png`) so every Nano Banana tabletop painting keeps a completely flat, dark, uncluttered central card well while placing rich overhead storytelling props strictly in the outer margins (portrait bottom apron, corners, and iPad side flanks; landscape left and right wings).
  - Adaptive WebP compression targets `<= 148 KiB` per image (averaging ~`66 KiB` at `q=82`).
- **Batch 1 Tabletops Shipped (7 / 48 — `public/art/table{,-speakeasy,-vip,-cabin}.webp`, `public/art/landscape/table{,-speakeasy,-vip}.webp`):**
  - **Tavern** (`59.9 KiB` portrait, `77.4 KiB` landscape): aged dark walnut card well framed by brass tavern lantern, oak tankard & damp coaster, gold coins, beeswax candle, barley/hops, leather dice cup, and rolled map.
  - **Speakeasy** (`54.1 KiB` portrait, `55.8 KiB` landscape): deep oxblood crushed-velvet card well set in mahogany & Art Deco brass inlay with banker's lamp, coupe glass with lemon twist, vintage poker chips, brass lighter, and fountain pen.
  - **VIP Night** (`81.7 KiB` portrait, `73.4 KiB` landscape): royal amethyst crushed-velvet card well in black-veined onyx marble & gold baroque filigree with gilded candle votive, crystal whiskey rocks glass, loose amethysts, cufflinks, and velvet tassel.
  - **Cabin Portrait** (`59.4 KiB`): forest-green lodge felt well in cedar timber with hammered copper corners, brass camp lantern, steaming enamel cocoa mug on bark-edge wood slice, brass compass, pine boughs, and pinecones.
- **CSS Framing & Vignette Calibration (`src/style.css`, `src/presentation/landscape.css`, `src/presentation/theme-palettes.css`):**
  - Updated installed iOS standalone portrait `.status-edge` cover geometry in `src/style.css` from `2:3` to `9:16` so the top status-bar strip aligns pixel-for-pixel with the new `9:16` portrait tabletops.
  - Softened `--ui-table-vignette-a` (`26` alpha) and `--ui-table-vignette-b` (`70` alpha) across all 15 themes so outer tabletop props shine clearly while preserving Setup, Play, and Completion readability.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**70/70 files, 888/888 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,319 KiB runtime**, **191.9 KiB gzip initial**, **599.0 KiB gzip lazy**; all 2,562 cards validated; all budgets passed; 0 warnings).
- **Risks:** None; no budget limits, balance bands, saves, or `reference/` files touched.
- **Next task:** Automatic recursive continuation at Nano Banana quota reset (`2027-01-01T00:22:00-08:00`) to generate, merge, and deploy the remaining **41 / 48** tabletops (`cabin:l`, `observatory`, `spring`, `summer`, `autumn`, `winter`, `quest`, `arcane-sanctum`, `gilded-crusade`, `league`, `championship-gold`, `shadow-syndicate`, and all 9 crawl biomes in Portrait & Landscape).

## Done 2026-12-31: Milestone 10.3 Complete (15 of 15) — Final 6 Back-Referenced Playing-Card Fronts

- **Completed all remaining 6 back-referenced fronts (`scripts/deck-pairs-art.ts`, `src/presentation/art/{cabin,observatory,spring,summer,autumn,winter}-front.webp`, `src/presentation/art/landscape/{cabin,observatory,spring,summer,autumn,winter}-front.webp`):**
  - Generated **Cabin** (`cabin_front_v3_1798773378842.jpg`: `64.3 KiB` portrait `parchY 297→305`, `30.4 KiB` landscape), **Starlight** (`starlight_front_v2_1798773378716.jpg`: `65.9 KiB` portrait `parchY 297→305`, `31.6 KiB` landscape), **Spring** (`spring_front_v2_1798773412415.jpg`: `63.8 KiB` portrait `parchY 276→305`, `35.4 KiB` landscape), **Summer** (`summer_front_v2_1798773407703.jpg`: `77.0 KiB` portrait `parchY 297→305`, `39.9 KiB` landscape), **Autumn** (`autumn_front_v2_1798773441359.jpg`: `65.7 KiB` portrait `parchY 297→305`, `33.4 KiB` landscape), and **Winter** (`winter_front_v2_1798773441367.jpg`: `64.1 KiB` portrait `parchY 277→305`, `31.9 KiB` landscape) from their finished card backs using `src/presentation/art/speakeasy-front.webp` as the layout reference (zero Tavern hop-cone or Art Deco bleed).
  - Rebuilt portrait (`768×1152`) and 3:2 landscape (`960×640`) assets via `scripts/deck-pairs-art.ts` + `scripts/landscape-art.ts` and visually audited every portrait and landscape pair — all **15 of 15 themes** (plus Heroic Quest) now have 1:1 physical front/back card-flip unity in both portrait and landscape.
- **Verified:** `npx tsx scripts/audit-card-backs.ts` (32/32 PASS), `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**70/70 files, 888/888 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,106 KiB runtime**, **191.9 KiB gzip initial**, **599.0 KiB gzip lazy**; all 2,562 cards validated; all budgets passed; 0 warnings).
- **Risks:** None; no budget limits, balance bands, saves, or `reference/` files touched.
- **Next task:** All planned Nano Banana image-generation milestones (Milestones 7A, 7B, 10.1, 10.2, and 10.3 — 15/15 themes) are complete. Await next owner direction (optional: run manual `full_validation` workflow dispatch for full `@sweep` / Playwright coverage across all 15 themes).

## Done 2026-12-31: Switch Pass-Object Cards to Pass the Phone

- **Fuse Cards & Dragon Move (`src/content/secrets.ts`, `src/content/dungeon/{kings-road,crypt,mines,caverns,frozen-pass,dragons}.ts`):**
  - Updated all 18 Secrets & surprises fuse cards (`secrets.potato-01`..`12` and `secrets.fuse-*`) from passing/holding a beer to passing/holding the phone (updating `secrets.potato-06` end text to `"Boom. Whoever's holding the phone finishes their drink."`).
  - Updated all 6 Quest fuse cards (`dungeon.bats-under-the-bridge`, `dungeon.zombie-lodger`, `dungeon.powder-keg`, `dungeon.lava-spout`, `dungeon.hot-rock`, `dungeon.avalanche`) and Stormcrown's enraged move (`Ball Lightning`) from passing/holding a cup to passing/holding the phone, tightening two Quest rules to stay within the 100-character content limit.
- **UI Plaque, Docs & Tests (`src/components/CardActions.tsx`, `docs/AUTHORING.md`, `tests/secrets.test.ts`, `tests/browser/secrets.spec.ts`):**
  - Changed the unlit fuse button hint from `"phone stays put"` to `"pass the phone"` (matching `"keep it moving"` once lit).
  - Updated `docs/AUTHORING.md`, unit tests (asserting every fuse card across the catalog passes and holds the phone), and `tests/browser/secrets.spec.ts`.
  - Verified: `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**70/70 files, 888/888 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,033 KiB runtime**, **191.9 KiB gzip initial JS**, **599.0 KiB gzip lazy JS**; all 2,562 cards validated; all budgets passed; 0 warnings).
- **Risks:** None; save snapshots and existing fixtures are untouched (older saves with frozen card text still load and play cleanly).
- **Next task:** Finish **Milestone 10.3** (regenerate the remaining 6 back-referenced card fronts once Nano Banana quota resets; see below).

## Done 2026-12-31: Decrease Motion Tilt Amount

- **Gentler Gyro Sensitivity & Smoother Filtering (`src/presentation/gyro.ts`):**
  - Raised `GYRO_FULL_SCALE_DEG` from `20°` to `28°` and low-pass smoothing `GYRO_SMOOTH_TAU_S` from `85 ms` to `100 ms` so casual hand motion stays calm while deliberate tilting still sweeps smoothly; softened organic idle float amplitude (`0.16/0.06` X, `0.14/0.05` Y).
- **Subtler 3D Card Tilt, Perspective & Parallax (`src/screens/Play.tsx`, `src/style.css`, `src/presentation/landscape.css`, `src/components/AmbientCanvas.tsx`):**
  - Reduced max 3D card tilt to `±4.8° Y / ±4° X` for gyro (down from `±9.5° / ±8°`), `±5.5° / ±4.6°` for pointer, and `~1.1° / ~0.8°` effective for idle float, with smaller shift (`±2px / ±1.5px`), cast shadow offset (`±11px / ±8px`), Fresnel rim (`5px`), edge opacity (`0.36` cap), and glare boost (`0.56` gyro) so lighting stays alive without over-skewing the card.
  - Widened `.card-stage` perspective (`1400px` portrait, `1500px` landscape) and trimmed background particle (`11 / 8`) and foreground bokeh (`18 / 14`) tilt parallax.
- **Tests & Verification (`tests/card-physics.test.ts`):**
  - Updated gyro unit test to assert calm partial deflection at `14°` and full steady deflection at `28°`.
  - Verified: `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**70/70 files, 888/888 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,033 KiB runtime**, **191.9 KiB gzip initial JS**, **599.0 KiB gzip lazy JS**; all budgets passed; 0 warnings).
- **Risks:** None; display-only calibration, Reduced Motion still disables tilt cleanly.
- **Next task:** Finish **Milestone 10.3** (regenerate the remaining 6 back-referenced card fronts once Nano Banana quota resets; see below).

## Done 2026-12-31: Full Lighting & Particle Overhaul (Phases 1–4)

- **Phase 1 — Bloom Particle Engine, Curl-Noise, Ribbon Trails & 3-Plane Foreground Bokeh (`src/components/AmbientCanvas.tsx`, `src/components/Atmosphere.tsx`, `src/components/moments/particles.ts`, `src/style.css`, `src/presentation/theme.css`):**
  - Replaced flat Canvas2D dots with pre-rendered Gaussian bloom, lens-bokeh, 4-point star, and smoke sprites using additive blending (`lighter`) for luminous worlds, 2D divergence-free `curlFlow` eddies, tangential vortex swirl wakes (`impulseAmbient`), and live gyro/pointer depth parallax.
  - Added a rim-masked `ForegroundBokeh` depth plane (`--z-foreground-fx: 4`, strictly zero opacity over the central card-reading zone via `rimBokehWeight`) with inverted gyro parallax and automatic idle/hidden/Reduced Motion shutdown.
  - Overhauled `moments/particles.ts` with zero-allocation cached sprites, tapered multi-point ribbon trails, expanding additive `shockwave` rings, anamorphic `flare` starbursts, virtual tabletop bounce physics (coins/shards), firework crackle sub-emitters, and curved cubic-Bézier homing `stream()` bursts.
- **Phase 2 — Unified Dynamic Light Bus & All-15-Theme WebGL2 Shaders (`src/presentation/lighting.ts`, `src/presentation/stage/{scenes,shader}.ts`, `src/components/{TableShader,LairBackdrop,Atmosphere,CardActions}.tsx`, `src/presentation/juice.ts`, `src/main.tsx`):**
  - Built zero-rerender `lighting.ts` with per-theme key/rim/bounce/flicker light rigs, a 4-slot transient dynamic point-light pool (`flashLight` / `packActiveLights`), and session-driven `computeTension` (critical HP, Dragon rage, Boss fights, climbing Pot, Last Call) powering `.tension-spotlight` chiaroscuro.
  - Expanded WebGL2 `shader.ts` + `scenes.ts` to cover **all 15 tabletop themes and Quest/League biomes** with 6 new bespoke shaders (`speakeasy`, `vip`, `cathedral`, `stadium`, `syndicate`, `mist`) plus live `dynamicLights(q, aspect)`, gyro tilt light parallax, and tension coupling across both `TableShader` and `LairBackdrop`.
  - Coupled `vignettePulse`, fireworks, heavy spark bursts, fuse perimeter sparks (plus smoke wisps), fuse Boom/Time blasts, and Most Likely To `POINT!` to dynamic tabletop `flashLight` impulses.
- **Phase 3 — Material-Aware Card Lighting, Secret Candlelight & Homing HUD Streams (`src/style.css`, `src/screens/Play.tsx`, `src/components/CardActions.tsx`, `src/components/crawl/PartyPulse.tsx`, `src/components/moments/views.tsx`):**
  - Upgraded card lighting with theme-key specular sweeps, colored Fresnel inset rim highlights (`--light-rim`, `--rim-x`/`--rim-y`) on both front & back faces, two-layer contact AO + lifted cast shadow, and tilt-boosted `.card-aura` bounce glow.
  - Added card-flip deck dust puffs + ambient wakes + rare/special reveal lens flares, directional swipe-discard slipstream sparks, interactive hold-to-read Secret candlelight lantern (`.secret-candlelight` dim + flickering warm point light + rising candle embers), homing emerald heal streams from card to Heart Vial / League HP ring, and hero moment (`Natural` 20/1, `Gate`, `Clash`, `Badge`) tabletop light flashes & flares.
- **Phase 4 — Theme-Matched 3D PBR Studio Environments & Stage FX (`src/presentation/stage/env3d.ts`, `src/presentation/dice/library.ts`, `src/presentation/coin/stage.ts`, `src/presentation/ball/stage.ts`):**
  - Replaced generic white `RoomEnvironment` across 3D Dice, Coin, and Poké Ball with procedural 15-theme PMREM studio chambers (`createThemeEnvironment`) featuring dark themed floors and tinted key/fill/rim reflection panels.
  - Wired live gyro-coupled 3D key lights on settled Dice and Coin, heavy die/coin bounce flashes & sparks, Nat 20 / Doubles / Coin settle shockwaves & anamorphic flares, and a Poké Ball tabletop additive LED light pool synced to capture wobbles and emerald lock / crimson break-free bursts.
- **Tests & Verification (`tests/particles-lighting.test.ts`, `tests/shader-scenes.test.ts`):**
  - Added unit tests covering `curlFlow`, `rimBokehWeight`, `cubicBezierPoint`, all 15 theme shaders, all 15 theme light rigs, tension clamping, dynamic light packing, and all 15 3D studio palettes.
  - Verified: `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**70/70 files, 888/888 tests**), and `BASE_PATH=/side-quest/ npm run build` (**11,034 KiB runtime**, **191.9 KiB gzip initial JS**, **598.9 KiB gzip lazy JS**; all budgets passed; 0 warnings).
- **Risks:** None; all effects are display-only, respect Reduced Motion, pause on hidden/idle/modal, and keep zero raster asset additions.
- **Next task:** Finish **Milestone 10.3** (regenerate the remaining 6 back-referenced card fronts once Nano Banana quota resets; see below).

## Done 2026-12-31: Drastically Stronger 3D Motion Tilt, Landscape Gyro & Specular Glare

## Done 2026-12-31: Calibrated 3D Motion Tilt, Landscape Gyro & Satin Specular Glare

- **Gyroscope Engine & iOS Recovery (`src/presentation/gyro.ts`, `src/screens/GameDialogs.tsx`):**
  - Mapped device `(beta, gamma)` into screen-aligned `(roll, pitch)` across portrait (`0°`/`180°`) and landscape (`90°`/`270°`) orientations (`mapOrientationAngles`), resetting the resting baseline on orientation change (`recenterGyro`).
  - Calibrated wrist sensitivity (`20°` full-scale deflection), slow time-based posture drift (`τ = 12 s`, 5× slower while actively tilted so held angles stay steady), and velvety `85 ms` JS low-pass smoothing.
  - Added automatic one-shot iOS Safari `DeviceOrientationEvent.requestPermission()` recovery on the first tap when `prefs.gyro` was restored from storage without active sensor events (e.g., after PWA relaunch), plus immediate `setGyroEnabled(true)` on toggle grant.
  - Added `TiltSource` (`"gyro" | "pointer" | "idle" | "none"`) broadcast so gyro, pointer, and idle float scale independently.
- **Balanced 3D Tilt, Face-Down Support, Glare & Foil (`src/screens/Play.tsx`, `src/style.css`, `src/presentation/landscape.css`, `src/presentation/stage/shader.ts`):**
  - Tuned 3D perspective (`1150px` portrait, `1250px` landscape) and balanced max tilt (`±9.5° Y / ±8° X` for gyro, `±8.5° / ±7.5°` for pointer, `~2.2°` for idle float) alongside subtle floating parallax (`±4.5px / ±3.5px`), moving tabletop shadows (`±20px / ±14px`), and subtle gilded 3D edges (`--edge-opacity` up to `0.55`).
  - Enabled 3D tilt and soft satin specular lighting on **both face-down (`.back`) and face-up (`.face`) cards**, replaced the laggy `150ms` CSS transition fighting 60 Hz gyro updates with zero-lag `.tilting` streaming (keeping `200ms` glide-back on release and `560ms` `.flip` untouched), and cleared tilt vars synchronously before flips.
  - Tuned WebGL2 `RareFoil` tilt coupling to match.
- **Tests & Verification (`tests/card-physics.test.ts`):**
  - Added unit tests for portrait/landscape axis mapping, tilt source tracking, wrist sensitivity, and held-tilt stability.
  - Verified: `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (69/69 files, 879/879 tests), and `BASE_PATH=/side-quest/ npm run build` (all budgets passed; 0 warnings).
- **Risks:** None; Reduced Motion still disables tilt and idle float cleanly, and `.flip` clears tilt vars synchronously before turning.
- **Next task:** Finish **Milestone 10.3** (regenerate the remaining 6 back-referenced card fronts once Nano Banana quota resets; see below).

## Done 2026-12-31: Milestone 10.3 (WIP — 9 of 15): Ship Back-Referenced VIP Card Front

- **VIP Back-Referenced Playing-Card Front (`src/presentation/art/vip-front.webp`, `src/presentation/art/landscape/vip-front.webp`, `scripts/deck-pairs-art.ts`):**
  - Regenerated **VIP** from `public/art/card-back-vip.webp` (`vip_front_v2_1798746267957.jpg`) with 1:1 physical frame unity: black onyx rails, antique gold bevels, baroque gold acanthus corner scrollwork (no extra corner gems), 4 oval faceted purple amethyst side/top/bottom clasps, smooth royal plum leather header, curved gold divider with centered oval amethyst clasp, and clean luxury cream vellum.
  - Built portrait (`768×1152`, `64.6 KiB`, `parchY 306→305`) and 3:2 landscape (`960×640`, `33.3 KiB`) assets via `scripts/deck-pairs-art.ts` + `scripts/landscape-art.ts` and visually audited both pairs against `card-back-vip.webp` and `landscape/card-back-vip.webp`.
  - Discarded a **Cabin** draft that bled Tavern walnut rails, brass studs, and hop cones from `ornate-teal-frame.webp`. **Lesson for the remaining 6 themes:** pass `src/presentation/art/speakeasy-front.webp` (clean arch geometry, zero hop cones) instead of `ornate-teal-frame.webp` as the second layout reference—especially for wood-framed themes (**Cabin**, **Spring**, **Summer**, **Autumn**)—so Tavern hardware never bleeds in.
- **Verified:** `npx tsx scripts/audit-card-backs.ts` (32/32 PASS), `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (69/69 files, 877/877 tests), and `BASE_PATH=/side-quest/ npm run build` (**10,998 KiB runtime**, **184.7 KiB gzip initial**, **596.1 KiB gzip lazy**; all budgets passed; 0 warnings).
- **Blocker / risk:** `gemini-nano-banana-3` hit quota exhaustion (`retry after ~7h26m`, resetting around 2026-12-31 19:10 PT) after generating VIP + the discarded Cabin draft.
- **Next task:** Finish **Milestone 10.3** — once Nano Banana quota resets, regenerate the remaining **6 back-referenced card fronts** (**Cabin**, **Starlight** (`observatory`), **Spring**, **Summer**, **Autumn**, **Winter**) from `public/art/card-back-*.webp` using `src/presentation/art/speakeasy-front.webp` as the layout reference, wire `bespokeFrontSrc` in `scripts/deck-pairs-art.ts`, rebuild portrait & 3:2 landscape `.webp` assets, visually verify all 6 pairs, run full verification (`typecheck`, `lint`, `npm test`, `build`, `audit-card-backs.ts`, Playwright `night-themes` + `orientation` + `@release`), and update `docs/STATUS.md`.

## Done 2026-12-27: 3D Poké Ball Capture Suspense, Spoiler Fix & Richer PBR Finish

- **No-Spoiler Roll Reveal (`src/components/BallThrow.tsx`, `src/presentation/moments-eager.css`):**
  - Hid `.ball-3d-face` (the bottom-right rolled number badge) while the Poké Ball is flying, landing, and shaking, revealing it with a pop-in animation only once `landed` is true alongside the catch/break-free verdict.
  - Raised the 3D stage backstop timer to `STAGE_BACKSTOP_MS` (`7200 ms`, keeping `SPIN_MS + 400` for the 2D fallback) and extended `RESULT_MS` to `2000 ms`.
- **Pokémon-Style Multi-Shake Pacing (`src/presentation/ball/stage.ts`, `tests/juice.test.ts`):**
  - Added a `450 ms` tabletop settle beat after the `850 ms` arc throw and an `850 ms` dead-still suspenseful pause (with LED fade-out) after each `520 ms` wobble (`ballStageDurationMs`: ~3.0 s for 1-wobble Critical Capture / wide miss, ~4.3 s for 2 wobbles, ~5.7 s for 3-wobble catch or near-miss).
- **Richer, Non-Washed-Out 3D Poké Ball Materials (`src/presentation/ball/stage.ts`):**
  - Deepened shell texture pigments (`#c8161d` crimson Poké Ball, richer Great/Ultra/Master hues), lowered `toneMappingExposure` (`1.04 → 0.88`), key/rim/ambient light intensities, and `envMapIntensity` (`0.18–0.35`) with satin-lacquer clearcoat so the dome stays deep red, the seam stays matte black, and the lower half keeps crisp 3D shading without bright white `RoomEnvironment` glare.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (69/69 files, including updated `tests/juice.test.ts`), and `BASE_PATH=/side-quest/ npm run build` (**10,976 KiB runtime**, **184.7 KiB gzip initial**, **596.1 KiB gzip lazy**; all budgets passed; 0 warnings).
- **Risks:** None; tapping anywhere still skips the sequence immediately, and Reduced Motion still skips it outright.
- **Next task:** Finish **Milestone 10.3** (regenerate the remaining 7 back-referenced card fronts once Nano Banana quota resets).

## Done 2026-12-27: iPhone Landscape Adventure Moments Fit & Opening/Ending Screen Centering

- **Opening & Ending Screen Centering & Button Polish (`src/presentation/prologue.css`, `src/presentation/landscape.css`, `src/presentation/theme.css`, `src/presentation/crawl.css`, `src/style.css`, `src/screens/Completion.tsx`, `src/presentation/moments.css`):**
  - Switched `.prologue`, `.app:has(.setup)`, and `.app:has(.complete)` in landscape to symmetric horizontal safe-area padding (`max(22–24px, var(--left-safe), var(--right-safe))`) with `align-items: center`, and changed `.complete` to symmetric `1fr 1fr` columns (replacing lopsided `1.15fr 0.85fr`) plus explicit `left: 0; right: 0` centering on `.ending-words`, `.whiteout-words`, `.wiped-candles`, and `.toast-words`.
  - Fixed Completion screen buttons appearing greyed out: styled `.complete-secondary .complete-setup-btn` and `.complete-secondary .poster-share` as matching themed buttons (fixing `.complete > .ballad-share` and `.complete > p.*` / `img` selectors broken when `.complete-main` / `.complete-actions` were introduced), and stopped disabling Completion buttons during the `celebrate` fade-in.
  - Changed `.pro-stage` and `.pro-foot:not(:has(.pro-roads))` in landscape to `width: fit-content; max-width: min(100%, 780px); margin: 0 auto` so short titles/copy stay dead-center instead of anchoring to the left edge of a 780px track; tightened art/typography/road-card clamps for short iPhone Safari toolbar heights (`320px`).
  - Changed `.app:has(.setup)` and `.app:has(.complete)` to `justify-content: safe center` (preventing top clipping on tall Quest/League recaps) and compacted `.complete-main` crawl spacing and `.chronicle-seal` wax stamp in landscape.
- **Adventure Scenes, Moments & Endings Landscape Fit (`src/presentation/moments.css`, `src/presentation/landscape.css`):**
  - Added a comprehensive `@media (orientation: landscape) and (min-aspect-ratio: 6 / 5)` layout block in `src/presentation/moments.css` scaling all adventure moments and endings by `vh` instead of portrait `vw` offsets: **Evolution**, **Level Up / Forge** (fixes `.forge-mark` top clipping and `.forge-line` bottom clipping), **VS Entrance** (replaces width-relative `-14%`/`+16%` `margin-top` with `-3vh`/`+3vh` so hero/foe plates never clip off-screen), **Legendary / Boss Gate / Ambush**, **Type Clash**, **Send In** (fixes `.sendin-bonus` bottom clipping), **Omen / Starter Ball / Adventurer Tarot**, **Badge & Loot**, **Team Faint & Join**, **Jinx**, **Doubles / Door / Press / By a Thread**, **Natural 20 / 1**, **all 5 Endings** (`Hall of Fame`, `Survived`, `Whiteout`, `Wiped`, `Toast`), and **The Quest 2.0/2.1 scenes** (`Lair`, `Enraged`, `Wanted`, `Dragon Move`, `Lore`, `Ally`, `Fallen`, `Map Opens` 300×380 scroll, `Road So Far` + `.company-pennants`, `Echo`, `Hidden`, `Rivals`).
  - Scaled `.point-countdown` (`.point-num`, `.point-ring`, `.point-word`) and `.chronicle-seal` to `vh` in `landscape.css`.
- **Adventure & Plain Pause Menus + Tray Side-Dock Landscape Fit (`src/presentation/tray.css`, `src/presentation/landscape.css`):**
  - Fixed `.tray-sheet:has(> .menu-body)` `grid-template-rows` from `auto auto minmax(0, auto)` to `auto auto minmax(0, 1fr)` so overflowing menu sheets actually scroll instead of being hard-clipped by `.tray-sheet { overflow: hidden }`.
  - Compacted `.menu-sheet` rows, icons, and League/Quest tray headers in landscape (`max-height: 540px`) and Plain Pause Menu rows so all 7 Crawl actions (including Sound & Motion tilt) and all 6 Plain actions fit cleanly on one iPhone landscape view with zero clipping.
  - Fixed `.tray-sheet:has(.tray-dock)` landscape selector typo (`.tray-body` → `.tray-viewport`), added `touch-action: pan-y` on the landscape `.tray-dock` rail so it scrolls on touch if it overflows, and respected horizontal safe-area insets on landscape dialogs and trays.
- **Tests (`tests/browser/orientation.spec.ts`):**
  - Added an iPhone 15 Pro landscape test (`852×393` with asymmetric `--left-safe: 59px; --right-safe: 0px`) asserting horizontal centering and zero clipping on Prologue, Completion, and the League Pause Menu.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (69/69 files), and `BASE_PATH=/side-quest/ npm run build` (all budgets passed; 0 warnings).
- **Risks:** None; portrait rules (`< 6/5` aspect) are completely untouched.
- **Next task:** Finish **Milestone 10.3** (regenerate the remaining 7 back-referenced card fronts once Nano Banana quota resets).

## Done 2026-12-26: AAA Polish Phase E — Tabletop Shaders, Fuse Sparks, Ink Secrets & Museum Polish (All 5 AAA Phases Complete)

- **Theme-Specific WebGL2 Tabletop Lighting Shaders (`src/presentation/stage/{scenes,shader}.ts`, `src/components/TableShader.tsx`, `src/components/Atmosphere.tsx`, `src/presentation/theme.css`):**
  - Added 5 lightweight, center-attenuated GLSL fragment shaders (`caustics`, `canopy`, `arcane`, `hearth`, `aurora`) mapped via eager `scenes.ts` (`< 0.5 kB`) so `TableShader.tsx` (`0.42 kB gzip`) and `shader.ts` (`3.42 kB gzip`) stay 100% lazy. Automatically yields to Dragon Lair shaders and pauses on hidden/idle/Reduced Motion.
- **Tactile Mechanics (`src/components/CardActions.tsx`, `src/presentation/card-front.css`):**
  - Added a live rAF perimeter spark emitter tracing the card border while a fuse burns (`fuseLit`).
  - Upgraded hold-to-read Secrets with a glowing broken wax seal and a warm candlelight invisible-ink dissolve (`@keyframes ink-reveal`).
- **Setup Studio & Interactive 3D Badges (`src/presentation/theme.css`, `src/components/QuestRecord.tsx`):**
  - Added a periodic metallic gold sheen across Setup's primary CTA, 3D hover tilt on Theme Studio miniature card backs, and interactive 3D pointer-tilt + specular glow on earned League Gym Badges.
- **Verified (All 5 AAA Phases A–E):** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**69/69 files**, including `audio`, `card-physics`, `dice-drama`, `juice`, and `shader-scenes`), and `BASE_PATH=/side-quest/ npm run build` (**10,964 KiB runtime** — only +47 KiB total across all 5 phases with 0 KiB new audio/raster assets; **184.6 KiB gzip initial JS**, **595.9 KiB gzip lazy JS**; all budgets passed; 0 warnings).
- **Next task:** Commit/PR/deploy Phases A–E when authorized by the owner, and finish **Milestone 10.3** (regenerate the remaining 7 back-referenced card fronts once Nano Banana quota resets).

## Done 2026-12-26: AAA Polish Phase D — 3D PBR Poké Ball, Unified Juice, Living HUD, Odometer & Hero Transitions

- **3D PBR Poké Ball Capture Stage (`src/presentation/ball/stage.ts`, `src/components/BallThrow.tsx`, `src/presentation/moments-eager.css`):**
  - Built a lazy Three.js PBR Poké / Great / Ultra / Master Ball (`2.45 kB gzip` lazy chunk, sharing `RoomEnvironment` with dice & coin) with clearcoat shells, pulsing capture LED, arc throw, 1–3 physics-eased rocking wobbles scaled to `face` vs. `need` (`wobbleCountFor`, with 1-wobble Critical Capture twitch on Nat 20 / Master Ball), emerald lock-click spark burst, and break-free shell pop + shards; retains `DonutBall` as automatic WebGL fallback.
- **Unified Juice & Fluid Ambient Wakes (`src/presentation/juice.ts`, `src/components/AmbientCanvas.tsx`, `src/presentation/dice/library.ts`, `src/screens/Play.tsx`):**
  - Added `tableShake()` and `vignettePulse()` (auto-quiet under Reduced Motion) plus `impulseAmbient()` fluid velocity wakes in `AmbientCanvas` triggered by card swipes and heavy 3D dice impacts.
- **Living HUD Gauges, Odometer & Shared-Element View Transition (`src/components/Odometer.tsx`, `src/components/TopBar.tsx`, `src/components/hud/{QuestHud,LeagueHud}.tsx`, `src/presentation/hud-{quest,league}.css`, `src/presentation/theme.css`, `src/style.css`):**
  - Built single-node GPU-composited mechanical `Odometer` digits (`data-prev` + `::before`, keeping exact DOM `textContent`) for Plain card counter, Quest hearts, and League Team HP.
  - Added sloshing liquid meniscus wave (`.qh-vial-wave`) to Quest's heart vial and a 320 ms trailing white/amber ghost damage lag arc (`.ring-ghost`) to League's Team HP ring.
  - Wired `view-transition-name: hero-deck` morphing Setup's active theme card preview straight into Play's `.card-stage`.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**68/68 files**, including new `tests/juice.test.ts`), and `BASE_PATH=/side-quest/ npm run build` (**10,958 KiB runtime**, **184.0 KiB gzip initial JS**, **595.1 KiB gzip lazy JS**; all budgets passed; 0 warnings).
- **Next task:** **AAA Polish Phase E** — Subtle theme-specific WebGL2 tabletop lighting shaders (`caustics`, `canopy`, `arcane`, `hearth`, `aurora`), live burning fuse spark emitter, invisible-ink secret reveal, Setup studio polish, interactive 3D metallic Gym Badges & Dragon Seals, and Completion wax-seal stamp.

## Done 2026-12-26: AAA Polish Phase C — PBR 3D Dice, Collision Impact FX & Crit Bullet-Time

- **PBR Engraved Dice Skin (`src/presentation/dice/skin.ts`):**
  - Added `resolveDiceFinish()` mapping tabletop themes to physical roughness/metalness/clearcoat/envMapIntensity profiles (clearcoated enamel, frosted Winter crystal, smoked obsidian VIP, satin Shadow Syndicate metal).
  - Baked companion tangent-space normal maps (`pbrNormal`) and metalness maps (`pbrMetal`) per cached face so engraved numerals, pip wells, and inlaid bevels catch studio specular light cleanly while keeping 4.5:1 numeral contrast.
- **PBR Studio Lighting & Impact FX (`src/presentation/dice/library.ts`):**
  - Upgraded the Three.js dice renderer to `ACESFilmicToneMapping`, `sRGBEncoding`, `PMREMGenerator` + shared `RoomEnvironment` (automatically shared with `coin/stage.ts` in Vite's lazy chunk graph), and `MeshPhysicalMaterial` with full GPU disposal on teardown.
  - Added 3D-to-screen projected tabletop dust & spark bursts at exact collision frames, directional key-light shadow offset, and golden/crimson spotlight spark bursts on Nat 20 / Nat 1 / doubles settle.
- **Dramatic Crit Bullet-Time (`src/presentation/dice/trajectory.ts`):**
  - Added pure `dramaForRoll()` (`crit` on Nat 20, `fumble` on Nat 1, `doubles` on 2d6) and monotonic `warpProgress()` stretching the final 18% landing tumble into smooth ~0.30× slow-motion without altering physics or predetermined outcomes (tap-to-finish still expedites in 240 ms).
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**67/67 files**, including new `tests/dice-drama.test.ts`), and `BASE_PATH=/side-quest/ npm run build` (**10,947 KiB runtime**, **183.3 KiB gzip initial JS**, **592.1 KiB gzip lazy JS**; all budgets passed; 0 warnings).
- **Next task:** **AAA Polish Phase D** — 3D PBR Poké Ball capture stage, unified juice controller (`tableShake` / `vignettePulse`), interactive `AmbientCanvas` wakes, mechanical `Odometer` digits, sloshing Quest heart vial, League ghost damage ring, and Setup ↔ Play `hero-deck` View Transition.

## Done 2026-12-26: AAA Polish Phase B — Physical 3D Card Stock, Spring Gestures, Tilt Lighting, Gyro & Reactive Foil

- **Gesture Physics & Unified Tilt Bus (`src/presentation/card-physics.ts`, `src/presentation/gyro.ts`):**
  - Added pure velocity-tracking swipe-discard (`computeVelocity`, `evaluateSwipeDiscard`) and face-down drag-to-flip (`dragToFlipAngle`, `evaluateDragFlip`).
  - Built zero-rerender tilt bus (`subscribeTilt`, `setPointerTilt`, `setGyroEnabled`, `requestGyroPermission`, `startIdleFloat`) combining pointer hover/press, optional mobile gyroscope (auto-recentering baseline), and Balatro-style organic idle float (capped ~30fps, paused when hidden or under Reduced Motion).
- **Physical Card Stock, Continuous Swipe & Dynamic Lighting (`src/screens/Play.tsx`, `src/style.css`):**
  - Added 3D card slab thickness (`translateZ(1.5px)` separation + gilded `.card-edge-l`/`.card-edge-r` bevels visible at ~90° mid-flip) while preserving WebKit matrix backface culling.
  - Replaced snap-back swipe discard with continuous velocity-preserving flight from `--discard-start-x`/`--discard-start-y`/`--discard-start-rot` (with underdamped `linear()` spring snap-back on early release) plus interactive drag-to-flip on face-down cards.
  - Added tilt-reactive opposite-moving drop shadow (`--shadow-x`/`--shadow-y`), radial card-front specular glaze (`--light-x`/`--light-y`), and soft `.card-aura` tabletop ambient glow tinted to card finish/accent.
- **Tilt-Reactive WebGL2 Foil (`src/presentation/stage/shader.ts`, `src/components/RareFoil.tsx`):**
  - Added `uniform vec2 tilt` and `uniform float kind` to the WebGL2 `foil` shader and mounted `RareFoil` across `prism`, `gold` (antique gold-leaf), and `silver` (anisotropic moonlit pewter) finishes with live tilt subscription.
- **Motion Tilt Preference (`src/app/persistence.ts`, `src/main.tsx`, `src/screens/GameDialogs.tsx`, `src/components/tray/Menu.tsx`):**
  - Added optional `Preferences.gyro?: true` (omitted when off) and `Motion tilt: On / Off` rows in Plain Pause and Crawl Pause menus (triggering iOS `DeviceOrientationEvent.requestPermission()` inside the tap).
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**66/66 files**, including new `tests/card-physics.test.ts`), and `BASE_PATH=/side-quest/ npm run build` (**10,942 KiB runtime**, **183.2 KiB gzip initial JS**, **590.4 KiB gzip lazy JS**; all budgets passed; 0 warnings).
- **Next task:** **AAA Polish Phase C** — PBR 3D Dice (`MeshPhysicalMaterial` + `RoomEnvironment` PMREM + engraved normal/roughness/metalness maps), collision-synced tabletop dust/spark bursts, dramatic Nat 20/1/doubles bullet-time slow-motion, and flick-directed throws.

## Done 2026-12-26: AAA Polish Phase A — Procedural Foley & Spatial Audio Engine

- **Zero-asset Web Audio synthesizer (`src/presentation/audio/{index,engine,foley}.ts`):**
  - Eager lightweight facade (`index.ts`, `< 1 KiB`) lazy-loads `engine.ts` + `foley.ts` (`3.81 kB gzip` lazy chunk) on first user gesture, auto-suspends on `document.hidden` or mute, and degrades cleanly to no-op when Web Audio is unavailable.
  - Procedurally synthesized master dynamics bus, stereo panner, and per-surface impulse-response `ConvolverNode` reverb mapped across all 15 tabletop themes (`wood`, `felt`, `stone`, `ice`, `sand`, `metal`).
  - Handcrafted foley patches: 4-card riffle `deal`, cardstock flex + 50% snap `flip`, velocity/pan `discard`, UI micro-ticks, modal-resonator dice impacts (`table`/`wall`/`die`), inharmonic metallic coin bounces/spiral/settle, musical moment stingers (`nat20`, `nat1`, `boss`, `badge`, `heal`, `hurt`, `pot`, `cashout`, `levelup`, `complete`), Poké Ball throw/catch/break, continuous fuse sizzle + boom, and secret wax-seal shimmer.
- **Physics-synced 3D Dice & Coin integration (`src/presentation/dice/{trajectory,library}.ts`, `src/presentation/coin/stage.ts`):**
  - Added pure single-pass `detectDiceImpacts()` over recorded Cannon frames to trigger stereo-panned surface-matched dice impact foley at exact visual bounce frames (zero physics mutation).
  - Wired 3D coin bounces (`t = 0.50`, `0.64`), tightening rim-spiral chatter, and flat settle ping into `coin/stage.ts`.
- **Controls & Persistence (`src/app/persistence.ts`, `src/main.tsx`, `src/screens/Setup.tsx`, `src/screens/GameDialogs.tsx`, `src/components/tray/Menu.tsx`, `src/presentation/theme.css`):**
  - Sound defaults to **On** (softly mixed), unlocked on first gesture, with optional `Preferences.muted?: true` (omitted when unmuted so legacy preference shape is unchanged).
  - Added 1-tap top-left mute stud in Setup and `Sound: On / Off` rows in both Plain Pause and Crawl Pause menus.
  - Hooked `PresentationController` effects, `MomentDirector`, `PartyPulse`, `CardActions` (fuse/secret), and `BallThrow`.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**65/65 files**, including new `tests/audio.test.ts`), and `BASE_PATH=/side-quest/ npm run build` (**10,933 KiB runtime**, **181.4 KiB gzip initial JS**, **589.9 KiB gzip lazy JS**, `engine-*.js` **3.81 kB gzip**; all budgets passed; 0 warnings).
- **Next task:** **AAA Polish Phase B** — Physical 3D card stock thickness, continuous velocity-preserving swipe discard & drag-to-flip, tilt-reactive specular lighting & shadows, optional iOS Motion Tilt toggle, and tilt-reactive WebGL2 foil (`prism`/`gold`/`silver`).

## Done 2026-12-26: Overhaul Professor's Quiz & Secret-on-a-Clock Guessing Pools

- **Pokémon League Quiz Overhaul (`src/content/league/whosthat.ts`, `src/content/league/routes.ts`):**
  - Fixed `pokemon.route-professors-quiz` ("Professor's Quiz" on Route 1), which had been left hardcoded to `PIKACHU` on a 45 s timer instead of using `whosThat` / `secretPool`.
  - Expanded `src/content/league/whosthat.ts` from 264 to **340 distinct Pokémon** (+76 iconic Gen 3–9 favorites across Hoenn through Paldea, each with 4 banned words).
  - Switched `routes.ts` to `quizPools(4)` so all four Pokémon League quiz cards (`Professor's Quiz`, `Who's That Pokémon?`, `Who's That, Again?`, and `Last Silhouette`) share the 20 s countdown timer and each draws randomly from its own disjoint **85-Pokémon** `secretPool` (zero repeat risk within a single run).
- **The Quest Guessing Cards (`src/content/dungeon/secrets.ts`, `old-forest.ts`, `marsh.ts`, `tower.ts`, `coast.ts`, `caverns.ts`):**
  - Replaced the single hardcoded secrets on all six Quest secret-on-a-clock guessing cards (`The Silent Druid`, `The Bog Hermit`, `The Wizard's Portrait`, `The Wizard's Dare`, `The Old Sailor`, `The Imp's Spit`) with **24 distinct floor-themed prompts** each (144 prompts total, preserving each card's original prompt first).
- **Engine & Tests (`src/game/engine.ts`, `tests/whos-that.test.ts`):**
  - Applied `withSecret(s, card)` inside `findCard` so `previousCard(s)` resolves the same randomly chosen `secretPool` entry as `currentCard(s)`.
  - Expanded `tests/whos-that.test.ts` to enforce all 4 League quiz cards (≥ 50 Pokémon each, 340+ total, zero overlap, varied picks across games and replays, no hardcoded League secret cards) and all 6 Quest guessing cards (≥ 20 distinct prompts each).
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**64/64 files, 856/856 tests**), `npm run test:balance` (**2/2 files, 12/12 tests**), and `BASE_PATH=/side-quest/ npm run build` (**10,917 KiB runtime**, **180.3 KiB gzip initial JS**, **585.2 KiB gzip lazy JS**; all budgets passed; 0 warnings).
- **Risks:** None; `secretPool` is already validated by `validate.ts` and supported by all existing save fixtures without schema changes.
- **Next task:** Unchanged — finish **Milestone 10.3** (regenerate the remaining 7 back-referenced card fronts once Nano Banana quota resets; see below).

## Done 2026-12-26: Codebase Optimization, Bundle Split & Cleanup Pass

- **Retired dead UI chrome assets & preloads (−220 KiB runtime):**
  - Removed retired `public/art/button.webp` (92 KiB), `public/art/panel.webp` (84 KiB), and `public/art/bezel.webp` (44 KiB), removed them from `src/presentation/theme.ts`, dropped the dead `<link rel="preload">` from `index.html`, and updated `tests/browser/secondary.spec.ts` (panel surface + Milestone 8B multi-pack logo row) and `tests/browser/pages.spec.ts` (intercept live `side-quest-title-crest.webp` instead of retired `button.webp`).
- **Dead CSS removal, landscape `.rare-foil` mask fix & `chronicle.css` fix (−6.7 kB initial CSS):**
  - Removed dead `.card-enamel` / `.enamel-*` / `@keyframes enamel-drift` rules from `src/presentation/card-front.css` and `src/presentation/landscape.css`, and fixed `.rare-foil` in `landscape.css` to apply `landscape/title-enamel.webp` instead of falling back to the portrait mask.
  - Removed dead Milestone 8 CSS (`.theme-link`, `.theme-dot`, `.guide-link`, `.plaque-track`, `.hud-track`, `.hud-chip`, `.boon-trinket`) and fixed a broken `.chronicle-rivals` block in `src/screens/chronicle.css` that had been emitting esbuild CSS minifier warnings.
- **Runtime, GPU & startup performance:**
  - Removed dead `--fx`/`--fy` `getBoundingClientRect()` work on `pointermove` in `src/components/Cards.tsx`.
  - Cached the card bounding rect on `pointerenter`/`pointerdown` (invalidated on resize/reset) and batched 3D tilt updates via `requestAnimationFrame` in `src/screens/Play.tsx`; switched `Play.tsx`'s `particles` burst call to a static import (matching `CardActions` / `PartyPulse`, removing a Rollup warning).
  - Retired the redundant 14-node CSS `.embers`/`.dust` particle layer from `src/components/Atmosphere.tsx` and `src/presentation/theme.css` (leaving firelight/candle glow + `<AmbientCanvas>`), made idle listeners passive, and updated `tests/browser/game.spec.ts`.
  - Optimized `src/components/AmbientCanvas.tsx`: pre-rendered cached offscreen radial sprites for `mist` (zero per-frame `createRadialGradient` allocations), separated RAF pause/resume from canvas/particle initialization so modals don't respawn particles, and capped draws to ~60 fps on 120 Hz ProMotion screens.
  - Made boot `firstScreen` preloading in `src/main.tsx` theme-aware (reading `SETTINGS_KEY` + guarded `SAVE_KEY` so Setup and resumed games decode their active theme surfaces rather than default Tavern/Dragonhold/Ancient Temple) and inlined the `#import=` check so `src/app/pack-share.ts` stays 100% lazy.
- **Initial bundle trim & `Crawl.tsx` modularization (−77.0 kB raw / −16.1 KiB gzip initial JS; 0 Vite warnings):**
  - Split lightweight `src/content/pack-summaries.generated.ts` (6.3 KiB raw, regenerated by `npm run content:manifest` and checked by `tests/manifest.test.ts`) for Setup, HUD, `StageBanner`, `persistence.ts`, and `presentation/packs.ts`, moving the 132 KiB full `src/content/manifest.generated.ts` into a lazy chunk loaded by `src/content/loaders.ts` alongside pack cards.
  - Split the 2,183-line `src/components/Crawl.tsx` into focused modules under `src/components/crawl/{shared,CardStakes,Plaques,Record,PartyPulse}.tsx` with a 31-line barrel in `src/components/Crawl.tsx`, and removed unused `preloadArt` + unnecessary internal exports.
- **Deduplication, scripts, raw assets & doc sync (−22.8 MiB repo raw masters):**
  - Shared `hashSeed` across `night-themes.ts` and `mode-themes.ts`, derived surface & validation lists in `src/presentation/frame-surfaces.ts` and `scripts/validate-content.ts` directly from theme specs, parameterized `SIDE_QUEST_ART_DIR` in `scripts/deck-pairs-art.ts` and `scripts/fix-card-backs-center.ts`, removed 4 obsolete art scripts and 10 superseded raw masters under `assets/source/`, and synced `AGENTS.md` (18 MiB runtime cap) and `src/presentation/CLAUDE.md`.
- **Verified:** `npm run typecheck`, `npm run lint` (0 errors/warnings), `npm test` (**64/64 files, 855/855 tests**), `scripts/audit-card-backs.ts` (**32/32 PASS**), `BASE_PATH=/side-quest/ npm run build` (**10,909 KiB runtime**, down from 11,126 KiB; **180.4 KiB gzip initial JS**, down from 196.5 KiB; **45.37 kB gzip initial CSS**, down from 46.97 kB; **0 build warnings**), Playwright Chromium (`secondary`, `pages`, `game`, `tactility`, `night-themes`, `orientation`, `moments`: **66/66**; `@release`: **14/14**), and `npm run test:update` (**PASS**).
- **Next task:** Unchanged — finish **Milestone 10.3** (regenerate the remaining 7 back-referenced card fronts once Nano Banana quota resets; see below).

## Done 2026-12-25: 15-Theme Full UI & Visual Overhaul + Pack Curation (Milestones 1–6)

Shipped the complete **15-Theme Full UI Overhaul** across all 3 modes (portrait + 3:2 landscape + 16:9 widescreen tabletops), symmetric medallion & scrollwork card-back centering, mode-exclusive Setup Theme Studio, and Pack Curation:

- **Milestone 1 (`43c2f85`) — Semantic UI Chrome Token Engine, Ambient Particles & Night Tabletops:**
  - Built `src/presentation/theme-palettes.css` powering every screen, button, modal, HUD, and tray from semantic `--ui-*`, `--qh-*`, `--lh-*`, `--t-*`, `--qt-*`, and `--lg-*` CSS tokens per active theme.
  - Upgraded `src/components/AmbientCanvas.tsx` with seasonal & mode-exclusive particle behaviors (`petals`, `sunbeams`, `leaves`, `frost`, `arcane`, `champion`, `sparks`) and rebuilt all 4 Night Theme tabletops via `scripts/art-synth/`.
  - Raised `RUNTIME_LIMIT` in `scripts/check-budget.ts` to `18 MiB` (owner-authorized for modern iOS 26 devices) to precache all 15 portrait + landscape theme suites cleanly offline.
- **Milestone 1B & 2 (`4d619fb`) — True Symmetric Card-Back Centering + 4 Seasonal Themes (`Spring`, `Summer`, `Autumn`, `Winter`):**
  - Rewrote `scripts/fix-card-backs-center.ts` with a C1-smooth piecewise vertical warp inside the inner scrollwork field while keeping the outer wood/hardware frame and circular medallion 100% rigid, fixing bilateral scrollwork symmetry in both portrait (`768×1152`) and landscape (`960×640`). Verified by `scripts/audit-card-backs.ts` (`±2px` & `<= 500 KiB` across all 32 card backs).
  - Generated 4 bespoke Nano Banana Seasonal card backs (`spring`, `summer`, `autumn`, `winter`), exact-matching painted card fronts (`scripts/deck-pairs-art.ts`), portrait/landscape twins (`scripts/landscape-art.ts`), 8 bespoke Seasonal tabletops (`scripts/art-synth/seasonal-tables.ts`), matched 3D dice, Canvas2D particles, and full UI palettes.
- **Milestone 3 (`64b1007`) — The Quest Exclusive Themes (`Arcane Sanctum` & `Gilded Crusade` alongside `Dragonhold`):**
  - Generated bespoke Nano Banana card backs, matched Quest sword-and-oak fronts, portrait/landscape tabletops (`scripts/art-synth/mode-tables.ts`), full Quest HUD/Tray palettes, matched 3D dice, and run-long theme continuity (`src/presentation/mode-themes.ts`, `prefs.questTheme`).
- **Milestone 4 (`1a1dd6a`) — Pokémon League Exclusive Themes (`Championship Gold` & `Shadow Syndicate` alongside `Ancient Temple`):**
  - Generated bespoke Nano Banana card backs, matched League fronts (preserving Legendary/Champion Relic frames & Type title enamels), portrait/landscape arena tabletops, full League HUD/Tray palettes, matched 3D dice, and run-long theme continuity (`prefs.leagueTheme`).
- **Milestone 5 (`97b4228`) — Mode-Exclusive Setup Theme Studio & 15-Theme QA (`src/screens/Setup.tsx`, `tests/browser/night-themes.spec.ts`):**
  - Standard/Infinite (9 themes + Auto), The Quest (3 exclusive themes + Auto), and Pokémon League (3 exclusive themes + Auto) each display their own live-previewing Theme Studio modal and persist their chosen theme independently.
- **Milestone 6 — Pack Curation (Hide Dealer's Choice & Overhaul Great Minds):**
  - Hid `dealer` (Dealer's Choice) from Setup's Pack Picker and default setup preferences (`src/screens/Setup.tsx`, `src/app/persistence.ts`) while keeping `src/content/dealer.ts` and loaders intact so every existing saved game and fixture loads cleanly.
  - Overhauled all 65 `herd` prompts in `src/content/minds.ts` (preserving `minds.herd-001`..`065` IDs) to replace divergent lone-answer questions with high-convergence pop-culture, food, movie, game, and everyday-classic prompts (*Best Star Wars movie*, *Best Pop-Tart flavor*, *Best Pixar movie*, *Best Mario Kart character*, etc.).
- **Post-M6 Polish (`b69dd39`) — Unified Tavern UI Chrome, Auto-Radius Landscape Backs & First 4 From-Scratch Decks:**
  - Unified Tavern's dialog, primary button, recovery box, and HUD stud styling in `src/presentation/theme.css` with the other 14 themes (menus no longer shrink or jump width on Tavern).
  - Upgraded `scripts/landscape-art.ts` with `detectPortraitMedallion` to auto-detect each card back's exact inner bezel opening radius, eliminating Summer's partially-rotated wave artifact.
  - Regenerated **Tavern**, **Speakeasy** (1920s Art Deco), **VIP** (black onyx & amethyst velvet), and **Cabin** (cedar logs & copper pinecones) 100% from scratch with matching fronts and landscape twins.
- **Milestone 7A (`299fcc9`) — All 13 Custom Card Backs Fresh From Scratch + First Bespoke Card Front (`Speakeasy`):**
  - Regenerated **Starlight** (celestial slate, silver star-compass corners, crescent clasps, constellations), **Spring** (honey-cherry wood, rose-gold sakura clasps, quilted sage leather), **Summer** (golden teak, scallop shells & starfish, turquoise sea-glass mosaic), **Autumn** (carved maple wood, forged copper oak/acorn corners, glowing maple leaf), **Winter** (frosted glacial-silver, ice-star clasps, sapphire studs, crystal snowflake), **Arcane Sanctum** (carved obsidian stone, glowing amethyst crystal corners, summoning rings, spellbook & eye), and **Gilded Crusade** (ivory cathedral marble, 24k gold fleur-de-lis, ruby clasps, paladin shield & swords) 100% from scratch — zero patchwork or legacy Tavern wood-frame lineage.
  - Added `bespokeFrontSrc` support in `scripts/deck-pairs-art.ts` and shipped the first 100% from-scratch Nano Banana painted card front: **Speakeasy** (`speakeasy-front.webp` 33.9 KiB portrait / 16.7 KiB landscape — clean 1920s Art Deco oxblood header & brass divider, zero hop cones).
  - Audited all **32 card backs** (`±2px` & `<= 500 KiB`), `12,070 KiB` runtime build, 855/855 unit tests, 16/16 theme/orientation, and 28/28 `@release` Playwright tests.
- **Milestone 8 — Complete Menu, HUD & Landscape Ergonomics Overhaul:**
  - **Setup Screen (`src/screens/Setup.tsx`):** Renamed `"How long?"` → `"Game mode"`, moved `How to play` to a clean top-right `?` icon stud, promoted Theme out of the tiny header link into a tactile `.theme-selector` button with a live mini card-back preview paired beside `Choose packs` / adventure brief in `.setup-deck-row`.
  - **Shared Live Theme Studio (`src/components/ThemeStudioModal.tsx`):** Extracted reusable live-previewing Theme Studio modal with sticky header/footer (`.modal-scroll` + `.modal-foot`) and 5×2 landscape grid for Standard/Infinite (4×1 for Quest/League), now accessible both from Setup and **live mid-game** from every mode's Pause menu.
  - **Pack Picker (`src/screens/Setup.tsx`):** Wrapped pack cards in `.modal-scroll` + sticky `.modal-foot`, upgrading landscape to a 2-column grid (4-column on iPad/Apple TV).
  - **Plain-Mode Pause Menu (`src/screens/GameDialogs.tsx`):** Reworked into crisp icon+chevron rows (`.plain-menu-grid`, 2×2 in landscape) with a compact status strip (`Card N / Limit` + active pack seals), **Undo last move** first when available, **Table & deck** (live theme switch), **How to play**, and inline **End game** confirmation (`"Call it a night?"`). Dropped redundant `Previous card` row from Plain Pause (kept on the 1-tap Play HUD stud and in `CrawlMenu`). Added `Quest theme` / `League theme` row to `CrawlMenu` (`src/components/tray/Menu.tsx`).
  - **Completion Screen (`src/screens/Completion.tsx`):** Renamed `"Change deck"` → `"Back to setup"` and structured `.complete-main` + `.complete-actions` into a zero-scroll 2-column landscape trophy spread.
  - **Plain-Mode & Adventure-Mode 4-Corner Invisible HUD (`355811b` + Milestone 8B, `src/presentation/theme.css`, `src/presentation/landscape.css`):** Replaced all floating side stacks across Standard/Infinite, The Quest, and Pokémon League with a unified corner-anchored HUD — top-left frameless counter/HP gauge, top-right quiet smoked-glass Menu stud, bottom-left Previous stud / Route-Floor progress, and bottom-right Adventure gear/team/bag/badges chips. Leaves the entire horizontal band around the centered card open tabletop.
  - **Setup `Choose packs` & `Theme` Polish (`src/screens/Setup.tsx`, `src/presentation/theme.css`):** Removed the overflowing raw card count when multiple packs are picked (cleanly contained pack logos with `overflow: hidden`) and matched `.theme-selector`'s rounded card border/gradient/shadow to `.pack-selector`.
  - **Landscape Tray Side-Dock Fix (`src/presentation/tray.css`):** Fixed `.tray-dock [role="tablist"]` vertical column stacking on desktop/iPad/phone landscape, hid the horizontal sliding `.dock-lamp`, added active tab highlight, and widened desktop/iPad tray sheets (`min(92vw, 840px)`). Visually verified on `1280×760` Mac & `852×393` iPhone landscape.
- **Milestone 9 — High-Impact Non-Image-Gen Polish:**
  - **15-Theme Shareable Run Posters (`src/presentation/run-poster.ts`):** Party, Quest, and League group-chat recap posters now match all 15 active Night, Seasonal, Quest, and League themes.
  - **Theme-Matched 3D Coin (`src/presentation/coin/stage.ts`):** 3D coin finish dynamically adapts its metal palette to all 15 themes (frosted silver for Winter, rose-gold for Spring, amethyst-gold for Arcane Sanctum, crimson-titanium for Shadow Syndicate, etc.).
  - **Chronicle Landscape Overhaul (`src/screens/chronicle.css`, `src/screens/Setup.tsx`):** Added sticky modal header/footer + 6-column dragon seal shelf & 2-column widescreen trophy/ballad/rival grids in landscape.
  - **Pack Picker 1-Tap Party Mix Presets (`src/screens/Setup.tsx`, `src/presentation/theme.css`):** Added `Core Only`, `Party Mix`, `Chaos`, and `All In` quick-mix preset pills at the top of `Card packs`.
  - **Card-Flip Specular Juice & Bundle Trim (`src/presentation/theme.css`, `src/main.tsx`):** Added a diagonal satin specular light sweep on card flips (respecting `prefers-reduced-motion`); `Completion` was kept static in `fd6ab06` so mid-game PWA updates never preload-reload on game end.
  - **Verified:** `typecheck`, `lint`, `npm test` (64/64 files, 855/855 tests), `build` (`12,090 KiB` runtime), Playwright (`tray`, `orientation`, `dialogs`, `night-themes`, `layout`: 40/40), `@release` across Chromium + WebKit (28/28), and visual screenshot audit on `1280×760` & `852×393`.
  - **Adventure Trays Landscape Side-Dock (`src/presentation/tray.css`, `src/presentation/landscape.css`):** `.tray-sheet:has(.tray-dock)` switches from a bottom dock to a compact left vertical rail (`96px` phone / `132px` iPad+) in landscape, reclaiming ~65px of vertical room, and `.menu-sheet .menu-rows` uses a 2-column grid in landscape.
  - **Verified:** `typecheck`, `lint`, `npm test` (64/64 files, 855/855 tests), `build` (`12,080 KiB` runtime), Playwright (`dialogs`, `night-themes`, `orientation`, `tray`, `layout`, `game`, `pages`: 71/71), and `@release` across Chromium + WebKit (28/28).
- **Milestone 7B — All 13 Bespoke 100% From-Scratch Card Fronts (Frame + Header + Divider + Thematic Parchment/Vellum):**
  - Generated the remaining 12 100% original Nano Banana painted card fronts (**Tavern**, **VIP**, **Cabin**, **Starlight**, **Spring**, **Summer**, **Autumn**, **Winter**, **Arcane Sanctum**, **Gilded Crusade**, **Championship Gold**, **Shadow Syndicate** alongside **Speakeasy**) — zero old hop-cone/template splicing and zero shared generic parchment; every theme has its own matching border, corner clasps, header band, center divider clasp, and bespoke thematic parchment/vellum/cardstock surface.
  - Added `alignBespokeFrontVertical` in `scripts/deck-pairs-art.ts` so every front's header/divider aligns cleanly to `y = 26.5%` (`305px`), and expanded `scripts/landscape-art.ts`'s header slice (`336px → 368px`) so every 3:2 landscape center clasp (snowflake, ruby paladin shield, hexagonal ruby, copper lantern, solstice sun, maple leaf, crescent moon, amethyst gem) renders 100% whole and unclipped.
  - **Verified:** `audit-card-backs.ts` (32/32 PASS), visual audit of portrait & landscape fronts, `typecheck`, `lint`, `npm test` (64/64 files, 855/855 tests), `build` (`11,335 KiB` runtime — 754 KiB lighter than before!), `npm run test:update`, Playwright `night-themes` + `orientation` + `layout` (21/21), and `@release` across Chromium + WebKit (28/28).
- **Milestone 10.1 & 10.2 — Title-Band Enamel Overlay Removed + Default Adventure Card Backs Rebuilt From Scratch:**
  - Removed `.card-enamel` from `src/components/Cards.tsx` (and updated `tests/browser/moments.spec.ts`), eliminating the blotchy Pokémon-type/Quest color wash and legacy hop-cone mask cutouts over painted card front headers.
  - Regenerated **Dragonhold** (`card-back-quest.webp` + `card-back-quest-heroic.webp`: forged iron, dragon-scale bronze, crimson dragon-hide, coiled gold dragon & sword) and **Ancient Temple** (`card-back-league.webp`: carved emerald-jade temple stone, Aztec gold relic corners, glowing emerald opals, golden Mew with iridescent psychic eyes) 100% from scratch in portrait and 3:2 landscape — all 15 card backs in the app now have zero Tavern wood-frame/hop-cone lineage (`audit-card-backs.ts` 32/32 PASS).
  - **Verified:** `typecheck`, `lint`, `build` (`11,157 KiB` runtime), Playwright `moments` + `orientation` (22/22), `@release` Chromium + WebKit (28/28).
- **Milestone 10.3 (WIP checkpoint — 8 of 15 back-referenced fronts shipped):**
  - Rebuilt portrait (`768×1152`) and 3:2 landscape (`960×640`) back-referenced playing-card fronts for **Tavern** (`ornate-teal-frame`), **Speakeasy** (`speakeasy-front`, `50.4 KiB` portrait / `25.7 KiB` landscape, `parchY 301→305`), **Dragonhold** (`quest-front` + `quest-heroic-front`), **Ancient Temple** (`league-front`), **Arcane Sanctum** (`arcane-sanctum-front`), **Gilded Crusade** (`gilded-crusade-front`), **Championship Gold** (`championship-gold-front`), and **Shadow Syndicate** (`shadow-syndicate-front`).
  - Visually verified **Heroic Quest** (`quest-heroic-front.webp`) against `card-back-quest-heroic.webp`: its `buildMatchingFront` composite over the rebuilt `quest-front.webp` already matches 1:1 with zero artifacts, so no separate Heroic generation is needed.
  - Added `existsSync` guards to `scripts/deck-pairs-art.ts` and `scripts/fix-card-backs-center.ts` so remote/cloud sessions skip already-committed `.webp` outputs whose Mac-local source `.jpg`s are absent.
  - **Verified:** `npm run typecheck`, `npm run lint`, `npm test` (64/64 files, 855/855 tests), `audit-card-backs.ts` (32/32 PASS), `BASE_PATH=/side-quest/ npm run build` (`11,126 KiB` runtime; 196.5 KiB gzip initial; 563.3 KiB gzip lazy; all budgets passed), plus visual audit of portrait & landscape **Speakeasy** pairs. (Playwright browsers were not cached in the remote VM; run `night-themes` + `orientation` + `@release` after completing the remaining 7 fronts.)
  - **Blocker / risk:** `gemini-nano-banana-3` image generation hit quota exhaustion (`retry after ~132h`) immediately after generating **Speakeasy**.
- **Next task (Finish Milestone 10.3):** Once Nano Banana image-generation quota resets (or using another session/account with quota), regenerate the remaining **7 card fronts** from their finished card backs (`public/art/card-back-*.webp`) using `src/presentation/art/ornate-teal-frame.webp` as the layout reference so all 15 themes share 1:1 physical playing-card frame unity when flipped: **VIP**, **Cabin**, **Starlight** (`observatory`), **Spring**, **Summer**, **Autumn**, and **Winter**. Wire `bespokeFrontSrc` paths into `scripts/deck-pairs-art.ts`, rebuild portrait & 3:2 landscape `.webp` assets (`scripts/deck-pairs-art.ts` + `scripts/landscape-art.ts`), visually verify portrait + landscape alignment, run full verification (`typecheck`, `lint`, `npm test`, `build`, `audit-card-backs.ts`, Playwright `night-themes` + `orientation` + `@release` Chromium/WebKit), and update `docs/STATUS.md`.

## Done 2026-12-24: Bespoke Painted Card Back & Matching Card Front Pairs (`scripts/deck-pairs-art.ts`)

- **4 brand-new Nano Banana painted Night Theme card backs (no more HSL-tinted green tankard backs!):**
  - **Speakeasy** (`card-back-speakeasy.webp` + 3:2 landscape twin): dark mahogany wood, hammered antique brass, deep oxblood-burgundy crushed leather, Art Deco fan filigree, and a crystal coupe cocktail glass medallion.
  - **VIP** (`card-back-vip.webp` + 3:2 landscape twin): dark walnut wood, antique gold acanthus & star filigree, velvet-plum royal amethyst leather, and an amethyst-studded royal crown medallion.
  - **Cabin** (`card-back-cabin.webp` + 3:2 landscape twin): rustic cedar wood, hammered antique copper pinecones & pine needles, deep evergreen spruce leather, and a warm glowing cabin lantern medallion.
  - **Starlight / Observatory** (`card-back-observatory.webp` + 3:2 landscape twin): weathered dark charcoal-ash wood, moonlit pewter-silver celestial filigree with gold four-point stars, midnight-sapphire leather, and a crescent moon & brass astrolabe medallion.
- **5 exact-matching painted card fronts (portrait `768×1152` + 3:2 landscape `960×640` twins):**
  - `speakeasy-front.webp`, `vip-front.webp`, `cabin-front.webp`, `observatory-front.webp`, and `quest-heroic-front.webp` (charred ironwood & molten bronze matching `card-back-quest-heroic.webp`). Each front shares its deck back's exact wood border, corner brackets, rivets, hardware patina, and leather palette while keeping the locked parchment reading field untouched.
- **Deck-matched front wiring + rare card exceptions (`src/presentation/card-front.css`, `src/presentation/landscape.css`, `src/components/cardAccent.ts`, `src/presentation/frame-surfaces.ts`, `src/main.tsx`):**
  - Every normal plain-mode card now flips from its Night Theme's card back into the exact matching card front (preloaded per orientation alongside the table and back). Only genuinely rare/special cards override the deck front: **Last Call** (`last-call-front.webp`), high-stakes **Pot** cards (`dealer-front.webp`), **Dragon Lairs** (`lair-*.webp`), and **Pokémon League Legendaries/Champions** (`league-relic-frame.webp`); **Heroic Quest** flips onto `quest-heroic-front.webp`. Removed unused `secrets-front.webp` / `house-front.webp` and plain-mode `PACK_ACCENTS` overrides so deck flips never clash.
- **Checked:** `npm run typecheck`, `npm run lint`, `npm test` (**64/64 files, 855/855 tests**), `BASE_PATH=/side-quest/ npm run build` (**9,367 KiB runtime** under 12 MiB cap; 192.5 KiB gzip initial; 561.9 KiB gzip lazy), `night-themes.spec.ts` + `orientation.spec.ts` Chromium + WebKit (**14/14**), `test:release` Chromium + WebKit (**28/28**), plus live Playwright visual QA of portrait & landscape back/front pairs.

## Done 2026-12-24: Landscape & AirPlay Tabletop Mode (Phases 11–15)

Owner authorized full autonomous implementation (`/goal`) of native **Landscape & AirPlay Tabletop Mode** across iPhone landscape (SE / 15 / 16 / Pro Max, Safari toolbar & standalone), AirPlay mirrored to Apple TV (16:9), iPad landscape, and desktop, with bespoke 3:2 horizontal card art, widescreen tabletops, and purpose-built menus across every screen:

- **Phase 11 (`8fadfe7`) — Bespoke 3:2 Landscape Card & 16:9 Tabletop Art Pipeline (`scripts/landscape-art.ts`, `scripts/validate-content.ts`):**
  - Generated **28 landscape painted assets (1,768 KiB total)**: **12 geometry-locked 3:2 card fronts** (`src/presentation/art/landscape/*.webp`, `960×640`) covering every plain pack, special finish, Quest, Dragon Lair, and Pokémon League / Relic frame + matching **`title-enamel.webp`** (`480×320`) mask; **8 aspect-true 3:2 card backs** (`public/art/landscape/card-back*.webp`, `960×640`) using 90°-rotated 4-way symmetric borders with 0° upright circular medallions aligned inside the hammered-gold bezel; and **7 widescreen 16:9 tabletop surfaces** (`public/art/landscape/table*.webp`, `1024×576`).
- **Phase 12 (`9f38b3a`) — Remove Portrait Gate, Unlock PWA Rotation & Core 3:2 Landscape Play Tabletop (`src/presentation/landscape.css`, `vite.config.ts`, `src/main.tsx`, `src/components/AmbientCanvas.tsx`):**
  - Deleted `src/components/PortraitGate.tsx` and `.orientation-gate` CSS; updated PWA manifest `orientation` from `"portrait"` → `"any"`.
  - Activates at `@media (orientation: landscape) and (min-aspect-ratio: 6 / 5)` (portrait stays 100% untouched): 2-column widescreen Play console with a left-hand Tabletop HUD Rail (Plain studs + counter, Quest leather console + 2-col brass marks, League glass console + 2-col status marks) beside a huge 3:2 card stage (~4× larger card area on iPhone landscape / AirPlay than a shrunk 2:3 card), calibrated `cqw` typography/ribbons/gems/plaques, matching 3:2 `.previous-card`, sideways Dynamic Island safe-area padding, and landscape center-damped `AmbientCanvas`.
- **Phase 13 (`d3b85d2`) — Landscape Setup Studio, Cinematic Prologue, Completion Hall, Modals & Trays (`src/presentation/landscape.css`, `prologue.css`, `tray.css`, `house-packs.css`, `crawl.css`):**
  - **Setup Studio:** 2-column tabletop dashboard fitting above the fold with zero scroll at `844×390` & `1180×820` (also aligned `.section-label:has(.theme-link)` on one clean row in both orientations).
  - **Prologue & Rival Interlude:** 2-column cinematic chapter stage (emblem/medallion left, kicker/title/rules/ladder right, horizontal CTA footer).
  - **Completion, Dialogs & Trays:** Widescreen trophy spread, 2-column Pack Picker, 3-column Theme Gallery, horizontal QR share layout, compact-header full-height Trays, and height-scaled banners/blasts.
- **Phase 14 (`9cffc1b`) — Landscape 3D Dice, 3D Coin & Orientation-Aware Preloading (`src/presentation/dice/library.ts`, `src/components/fullscreen-dice.css`, `src/presentation/coin/stage.ts`, `src/presentation/frame-surfaces.ts`, `src/main.tsx`):**
  - Added left/right safe-area insets to `.roll-stage-band`; calibrated landscape dice scale & horizontal multi-die throw trajectories so 1–4 dice stay cleanly inside short phone landscape walls; clamped widescreen coin landing over the center card; switched frame/table/back preloading to load the active orientation's surfaces cleanly.
- **Phase 15 (`efb0f58`) & iPhone 15 Pro Landscape Polish — Verification & Docs (`tests/browser/orientation.spec.ts`, `tests/browser/game.spec.ts`, `tests/browser/pages.spec.ts`, `src/presentation/landscape.css`, `src/style.css`, `docs/ART_DIRECTION.md`, `src/components/CLAUDE.md`):**
  - Rewrote `orientation.spec.ts` to verify native iPhone landscape play (`844×390`), portrait ↔ landscape rotation continuity (active card, save, mid-roll dice result, pause menu & 3:2 Previous Card), iPad landscape (`1180×820`), Apple TV 16:9 (`1280×720`), Quest Prologue, League HUD rail, a landscape card-fit sweep across content extremes, and an explicit **iPhone 15 Pro landscape** safe-area test (`852×393` standalone with posed `59px` left/right Dynamic Island + `21px` bottom home-bar insets + `0px` top `.status-edge`, plus `852×320` Safari toolbar height).
  - Polished iPhone 15 / 15 Pro / 16 Pro / Pro Max landscape & card centering: switched `.app.playing` to a **symmetric 3-column grid** (`var(--land-rail) minmax(0, 1fr) var(--land-rail)` with symmetric `--land-pad-x: max(16px, var(--left-safe), var(--right-safe))`) so the 3:2 card stays **horizontally dead-center** on every landscape screen (iPhone, iPad, Apple TV 16:9) while the menu/HUD rail sits cleanly to the left (`96px` plain / `142px` crawl on phones, `136px` plain / `184px` crawl on iPad/TV) with balanced multi-line wrap on long crawl place names; unified `--left-safe` / `--right-safe` custom properties across all landscape shells (`landscape.css`, `prologue.css`, `tray.css`, `fullscreen-dice.css`, `style.css`, `theme.css`); and collapsed `html.standalone .status-edge` to `var(--top-safe)` (`0px` when iOS hides the status bar in phone landscape).
  - **Checked:** `npm run typecheck`, `npm run lint`, `npm test` (**64/64 test files, 855/855 tests**), `BASE_PATH=/side-quest/ npm run build` (**9,106 KiB runtime** under 12 MiB cap; 192.5 KiB gzip initial; 561.9 KiB gzip lazy; 0 warnings), `orientation.spec.ts` + `layout.spec.ts` Chromium + WebKit (**38/38**), `test:release` Chromium + WebKit (**28/28**), `game` + `pages` + `title-fit` + `night-themes` + `quest` + `crawl` Chromium (**108/108**), `dice` + `tactility` + `custom-packs` + `poster` + `moments` + `tray` + `secrets` Chromium (**60/60**), `test:sweep` Chromium (**15/15** across all 2,562 cards), `npm run test:update` (passed).

## Done 2026-12-13: Visual World 2.0 Phase 10 — Living Canvas Ambient Particle Engine & Standard-Mode Celebrations

- **Living Canvas2D ambient engine (`src/components/AmbientCanvas.tsx`, `src/components/Atmosphere.tsx`, `src/presentation/theme.css`):**
  - Mounted a GPU-friendly, `dpr <= 2` ambient particle canvas inside `<Atmosphere>` supporting **20 scene/theme mappings across 12 distinct physical behaviors**: hearth embers (Tavern/Inn/Mines), brass lounge dust & diamond glints (Speakeasy), hollow specular champagne bubbles (VIP), organic pulsing fireflies (Cabin), twinkling four-point starlight (Observatory/Tower/Hidden), emerald spores (Old Forest/League Routes), rising translucent bubbles (Marsh/Coast), ghostly mist wisps (Crypt), depth-parallax diagonal snowflakes (Frozen Pass), molten volcanic embers (Fire Caverns/Lair), crackling sparks (Rival/Hideout), and golden stadium bokeh (League Champion).
  - Smoothly damps particles inside the central card zone so 5-foot reading contrast stays spotless, and pauses automatically when hidden, idle (60 s), or under Reduced Motion.
- **Standard-mode tactile celebrations & micro-bursts (`src/screens/Play.tsx`):**
  - Lazy-triggers `particles.ts` bursts (zero initial-bundle cost, quiet under Reduced Motion) on live card transitions: golden confetti + sparks when revealing **Last Call**, crimson-gold sparks on **Dealer's Choice Pot** cards, prismatic violet-silver sparks on **Outbreak Callbacks**, midnight-blue motes on **Secrets**, golden glints on **3D Coin** settlement, and cascading gold coins (`burst("coins")`) on **Pot Cash Out / Ride On**.
- **Compatibility fixes:** omitted `theme` on `Preferences` when unset so legacy `loadPreferences()` keeps the exact `{ config, choice }` shape; updated `tests/crawl-theme.test.ts` to assert Phase 9 League progression scenes.
- **Checked:** `npm run typecheck`, `npm run lint`, `npm test` (**64/64 test files, 855/855 tests**), `BASE_PATH=/side-quest/ npm run build` (**7,317 KiB runtime**; 192.7 KiB gzip initial; 561.8 KiB gzip lazy; 0 warnings), `game.spec.ts` + `moments.spec.ts` + `night-themes.spec.ts` Chromium (35/35), `test:release` Chromium + WebKit (28/28), `npm run test:update` (passed).

## Done 2026-12-13: Visual World 2.0 Phase 9 — Living Biome Tabletops for The Quest & Pokémon League Progression

- **9 quiet-center painted biome & League tabletops (`scripts/phase9-art.ts`, `public/art/tables/*.webp` — 185.3 KiB total, validated in `scripts/validate-content.ts`):**
  - **The Quest:** `biome-forest.webp` (Old Forest & Marsh), `biome-mines.webp` (Goblin Mines), `biome-crypt.webp` (Haunted Crypt), `biome-tower.webp` (Wizard's Tower & Hidden Room with inlaid arcane rings), `biome-frost.webp` (Frozen Pass), `biome-fire.webp` (Fire Caverns & Lair), `biome-coast.webp` (Sunken Coast shipwreck planks), plus warm walnut planks (`art/table.webp`) for The Inn.
  - **Pokémon League:** `league-route.webp` (mossy cobblestone Routes 1–8), `league-champion.webp` (burnished gold championship arena floor for Victory Road, Legendary, Elite Four & Champion), plus crimson-aura `league-hideout` atmosphere for Villain Hideouts; Gyms keep classic `table-league.webp`.
- **Crossfading tabletop layer (`src/components/Atmosphere.tsx`, `src/components/crawlTheme.ts`, `src/presentation/theme.css`):**
  - Added `leagueScene()` to Pokémon League's `flourish.scene` (without affecting `cardAccent` type colors).
  - `<Atmosphere>` renders a smooth 900 ms dissolving `.biome-surface` layer (instant under Reduced Motion) whenever a crawl enters a new region, inn, route, or championship tier.
- **Checked:** `npm run typecheck`, `npm run lint`, `vitest run tests/card-accent.test.ts` (4/4), `BASE_PATH=/side-quest/ npm run build` (**7,309 KiB runtime**; 190.3 KiB gzip initial; 0 warnings), `crawl.spec.ts` Chromium (42/42), `test:release` Chromium + WebKit (28/28).

## Done 2026-12-13: Visual World 2.0 Phase 8 — Painted Prologue & Interlude Scenes (The Quest + Pokémon League)

- **8 dark-centered painted scenic backdrops (`scripts/phase8-art.ts`, `public/art/scenes/*.webp` — 81.7 KiB total, validated in `scripts/validate-content.ts`):**
  - **The Quest (6 scenes):** `quest-adventurer.webp` (candlelit gothic guild hall), `quest-omen.webp` (indigo astrolabe observatory), `quest-summons.webp` (royal study & scarlet seal light), `quest-road.webp` (dusk archway & distant dragon-peak horizon), `quest-rival.webp` (storm-lit electric-violet hall & rain), `quest-handoff.webp` (torchlit stone dungeon threshold).
  - **Pokémon League (2 scenes):** `league-starter.webp` (dawn-lit arena hall), `league-handoff.webp` (grand championship stadium tunnel).
- **Cinematic Prologue backdrop (`src/screens/Prologue.tsx`, `src/presentation/prologue.css`):**
  - Renders each step's painted scene inside `.pro-backdrop` with smooth 720 ms entrance crossfade, subtle slow Ken Burns drift (auto-paused when `.suspended` and disabled under Reduced Motion), and preloads every scene for the active crawl on mount.
- **Test update:** updated `tests/browser/quest.spec.ts` line 661 to accept any plain Night Theme card back (`card-back(?:-[a-z]+)?\.webp`) while verifying it never wears the League back.
- **Checked:** `npm run typecheck`, `npm run lint`, `BASE_PATH=/side-quest/ npm run build` (**7,122 KiB runtime**; 190.1 KiB gzip initial; 0 warnings), `quest.spec.ts` Chromium (20/20), `test:release` Chromium + WebKit (28/28).

## Done 2026-12-13: Visual World 2.0 Phase 7 — Pack-Distinct Title Enamels, 5 Bespoke Painted Card Fronts & Special Finishes

- **5 bespoke painted card fronts (`scripts/phase7-art.ts`, `src/presentation/art/*.webp`, exact 2:3 safe zones & untouched parchment field):**
  - `dealer-front.webp` (121 KiB) — Crimson leather & bright brass frame for **Dealer's Choice** & live **Pot** cards.
  - `vip-front.webp` (120 KiB) — Royal amethyst-plum leather & champagne-gold filigree for **VIP Night**.
  - `secrets-front.webp` (100 KiB) — Deep midnight-indigo leather & cool moonlit pewter-silver hardware for **Secrets & Surprises** & **Outbreak**.
  - `last-call-front.webp` (126 KiB) — Burnished antique gold-leaf frame & imperial ruby header for every **Last Call** closing card.
  - `house-front.webp` (123 KiB) — Evergreen forest-pine leather & hammered copper-cedar frame for custom **House Rules** decks.
- **Per-pack jewel title enamels & finishes (`src/components/cardAccent.ts`, `src/components/Cards.tsx`, `src/presentation/card-front.css`, `src/components/moments/detect.ts`):**
  - Added `cardFrontKind(card)` (`data-front` on `.study-face`; crawl `.quest-deck` and `.league-deck` keep their dedicated mode frames).
  - Added `PACK_ACCENTS` for plain packs sharing the classic walnut frame: Never Have I Ever (sapphire), Most Likely To (copper-amber), Great Minds (emerald sage), Pokémon plain (cerulean), Realms plain (woodland bronze); Core stays classic tavern teal.
  - Upgraded `cardFinish()` in plain modes: **Last Call** wears burnished `"gold"` foil, **Pot** cards gleam `"silver"` and upgrade to `"gold"` while riding, and **Outbreak Callbacks** gleam `"prism"`.
- **Checked:** `npm run typecheck`, `npm run lint`, `vitest run tests/card-accent.test.ts tests/moments.test.ts tests/rare.test.ts` (36/36), `BASE_PATH=/side-quest/ npm run build` (**7,038 KiB runtime**; 190.1 KiB gzip initial; 0 warnings), `test:sweep` Chromium (15/15 across all 2,562 cards), `test:release` Chromium + WebKit (28/28).

## Done 2026-12-13: Visual World 2.0 Phase 6 — Dynamic Night Themes, Card Back Gallery, Matched 3D Dice & Heroic Quest Back

- **Precache budget (`scripts/check-budget.ts`):** raised `RUNTIME_LIMIT` from `6 MiB` → `12 MiB` (owner authorized for modern iOS 26 / fast internet so all multi-theme artwork precaches offline with zero pop-in).
- **9 new painted tabletop & card-back assets (`scripts/phase6-art.ts`, archived master `assets/source/phase6/table-speakeasy.jpg`, validated in `scripts/validate-content.ts`):**
  - **Speakeasy (`speakeasy`):** `public/art/table-speakeasy.webp` (newly generated emerald casino baize with carved mahogany rail & warm amber edge light) + `public/art/card-back-speakeasy.webp` (crimson leather & hammered gold).
  - **Midnight VIP (`vip`):** `public/art/table-vip.webp` (obsidian-plum velvet & champagne-gold rail) + `public/art/card-back-vip.webp` (royal plum leather & champagne gold).
  - **Campfire Cabin (`cabin`):** `public/art/table-cabin.webp` (amber-lit cedar planks) + `public/art/card-back-cabin.webp` (evergreen pine leather & hammered copper).
  - **Arcane Observatory / Starlight (`observatory`):** `public/art/table-observatory.webp` (midnight-indigo velvet with inlaid brass constellation arcs) + `public/art/card-back-observatory.webp` (sapphire leather & moonlit pewter-silver).
  - **Heroic Quest (`heroic-deck`):** `public/art/card-back-quest-heroic.webp` (charred obsidian-iron & glowing crimson-gold coiled dragon crest automatically equipped on Heroic Quest runs).
- **Night Themes engine & live Setup gallery (`src/presentation/night-themes.ts`, `src/app/persistence.ts`, `src/screens/Setup.tsx`, `src/screens/Play.tsx`, `src/main.tsx`, `src/style.css`, `src/presentation/theme.css`):**
  - Default `"auto"` mode deterministically hashes each new Standard/Infinite session's dealt order so every new game rotates themes automatically while reloads preserve the exact same table, back, atmosphere, and matched 3D dice.
  - Compact **"Auto deck ›"** trigger in Setup opens a visual 2-column **Table and deck** miniature card-back gallery that live-previews each tabletop and persists the choice in `SETTINGS_KEY` (zero save-schema change).
  - Three.js dice (`<FullScreenDice>`) receive `nightTheme.dice` in plain modes (WCAG `>= 4.5:1` numeral contrast verified).
- **Tests:** added `tests/night-themes.test.ts` and `tests/browser/night-themes.spec.ts`.
- **Checked:** `npm run typecheck`, `npm run lint`, `vitest run tests/night-themes.test.ts`, `BASE_PATH=/side-quest/ npm run build` (**6,446 KiB runtime**; 189.7 KiB gzip initial; 0 warnings), `night-themes.spec.ts` + `layout.spec.ts` Chromium + WebKit (28/28), `test:release` Chromium + WebKit (28/28).

## Done 2026-12-13: Master Upgrade Phase 5 — In-App "House Rules" Custom Pack Builder & Zero-Backend QR/Link Share

- **Custom pack store & engine integration (`src/app/custom-packs.ts`, `src/app/persistence.ts`, `src/presentation/packs.ts`, `src/main.tsx`, `public/art/packs/house.svg`):**
  - Stored separately under `side-quest.custom-packs.v1` (never alters `SAVE_KEY` or official save fixtures).
  - Supports 5 card mechanics: **Plain**, **Coin** (3D coin flip), **d6**, **d20**, and **Secret** (hold-to-read), materialized into valid `CardDefinition`s (`house-<slug>.<card-slug>` IDs) that pass `validateCatalog`, play alongside official packs via `evenShuffle`, show a custom House Rules debossed watermark, and survive reloads via the game's saved card snapshot.
- **Zero-backend offline sharing & QR codes (`src/app/pack-share.ts`, `src/app/qr.ts`, `src/components/QrCode.tsx`):**
  - Native `CompressionStream("deflate-raw")` piped via `Blob.stream().pipeThrough(...)` + compact wire format + base64url into `#import=<payload>` links.
  - Zero-dependency ISO/IEC 18004 QR Code matrix encoder (Byte mode, Versions 1–20, ECL-L, 8-mask penalty selection) rendered as crisp offline SVG (`<QrCode>`).
  - Boot/hashchange detector in `src/main.tsx` decodes `#import=...`, opens the lazy **"House Deck Shared"** preview modal (`ImportPackModal`), and strips the hash cleanly.
- **Lazy House Rules UI (`src/components/HousePackModal.tsx`, `src/presentation/house-packs.css`, `src/screens/Setup.tsx`):**
  - Accessible from Setup → **Choose packs** → **House Rules decks ›** (lazy chunk `4.85 kB gzip`, zero initial-load impact): create/edit/delete decks, rapid-fire add cards with big 48 px touch targets, and share via scannable QR code or native Share Sheet / Copy link.
- **Tests:** added `tests/qr.test.ts` (ISO/IEC 18004 finder/timing/dark/version/capacity checks), `tests/custom-packs.test.ts` (validation, all 5 card kinds, `createSession`/`parseSession` + `evenShuffle`, deflate round-trip & tamper rejection), and `tests/browser/custom-packs.spec.ts` (Chromium + WebKit E2E creating a deck, rendering QR, playing & reloading offline, and importing via `#import=`).
- **Checked:** `npm run typecheck`, `npm run lint`, `npm test` (63/63 files), `BASE_PATH=/side-quest/ npm run build` (**5,415 KiB runtime** — still 120 KiB below pre-Phase-0 baseline; `HousePackModal` 4.85 kB gzip; `run-poster` 3.64 kB gzip; all budgets passed), `custom-packs.spec.ts` Chromium + WebKit (4/4), `test:release` Chromium + WebKit (28/28), `npm run test:update` (passed).

## Done 2026-12-13: Master Upgrade Phase 4 — Shareable End-of-Night Run Posters for All Modes

- **Pure poster data builder (`src/presentation/run-poster-data.ts`):** builds structured poster payloads for all three modes (The Quest, Pokémon League, and Plain Party games) with evolution/rank paths, earned gym badge artwork URLs, team rosters, rival status, mixed pack names, and stat tiles.
- **Lazy 1080×1440 painted canvas renderer (`src/presentation/run-poster.ts`, replacing `ballad-image.ts`):**
  - **The Quest:** illuminated parchment with deterministic grain, dragon-colored medallion (lazy-importing `quest-art.generated` only on Quest posters), adventurer rank path, rival status, centered ballad verse, and Heart/Trophy/Card medallions.
  - **Pokémon League:** midnight-slate & hammered-gold (or crimson on white-out) arena poster with blended `hall-of-fame.webp` backdrop on wins, starter evolution path, 8-slot velvet Gym Badge Case painting real `public/art/badges/*.webp` medals, caught team pills, and Badge/HP/Card stats.
  - **Plain Party Game:** dark-walnut framed parchment plaque with `side-quest-emblem.webp`, "To good company." title, mixed pack pills, and Card/Deck stats.
  - Shares via native iOS/OS Share Sheet (`navigator.share({ files })`) with automatic PNG download fallback.
- **Completion screen (`src/screens/Completion.tsx`, `src/main.tsx`, `src/presentation/crawl.css`):** added a 48 px gold-trimmed **"Share poster"** button across every completion state.
- **Tests:** added `tests/run-poster.test.ts` (unit coverage for all 3 modes) and `tests/browser/poster.spec.ts` (Chromium + WebKit E2E against real frozen completed saves verifying PNG generation > 20 KB).
- **Checked:** `npm run typecheck`, `npm run lint`, `npm test` (61/61 files), `BASE_PATH=/side-quest/ npm run build` (all budgets passed), `poster.spec.ts` Chromium + WebKit (6/6), `test:release` Chromium + WebKit (28/28).

## Done 2026-12-13: Master Upgrade Phase 3 — Physical Card & Deck Tactility + Table Readability

- **Dynamic physical deck stack thinning (`src/screens/Play.tsx`, `src/style.css`):** `deckDepth(session)` computes remaining card stack thickness (`data-deck="full" | "mid" | "low" | "last"`) on `.card-stage`, progressively slimming `.deck-under` shadows and hiding the stack completely on the final card of a finite run.
- **3D tilt-to-inspect & horizontal flick-to-discard (`src/screens/Play.tsx`, `src/style.css`):**
  - Pointer-tracked subtle 3D perspective tilt (`--tilt-x`, `--tilt-y` ±5.5°) on revealed cards.
  - Horizontal flick gesture (`|dx| >= 88px` or brisk `>= 52px` in `< 240ms`, horizontal-dominance guard `|dx| > |dy| * 1.65`) discards plain/resolved face-up cards in the flick direction (`--discard-dir`) with tactile haptics while preserving vertical scroll for long rules, never discarding cards blocked by unrolled dice/plaques/timers, and suppressing stray click activation after cancelled or blocked drags.
- **5-foot table readability (`src/style.css`, `src/presentation/card-front.css`):** widened iPad `.card-stage` cap `760px → 820px` and deepened card parchment ink (`#2f1d0d`) for crisp contrast from across a table.
- **Tests:** added `tests/browser/tactility.spec.ts` (deck thinning to `"last"`, flick discard, unrolled-dice drag protection).
- **Checked:** `npm run typecheck`, `npm run lint`, `npm test` (60/60 files), `BASE_PATH=/side-quest/ npm run build` (5,380 KiB runtime; all budgets passed), `tactility.spec.ts` + `layout.spec.ts` Chromium + WebKit (32/32), `test:release` Chromium + WebKit (28/28).

## Done 2026-12-13: Master Upgrade Phase 2 — Cohesive Multi-Mode Painted Visual World

Every major mode now has its own bespoke, geometry-locked painted physical kit generated from one shared Hearthstone-grade studio grammar (walnut, hammered bronze, iron, opal, warm upper-left candlelight, exact 2:3 safe regions verified with `scripts/verify-frame.ts`):

- **The Quest (Realms) physical kit:**
  - `public/art/card-back-quest.webp` (184 KiB): carved walnut, hammered bronze oak-leaf scrollwork, and a sculpted coiled-dragon & broadsword medallion (also used on the tarot draw in `moments.css`).
  - `src/presentation/art/quest-front.webp` (112 KiB): matched oak & crossed-sword card front on `.quest-deck`.
  - `src/presentation/art/lair-{fire,frost,tide}.webp` (97 / 95 / 109 KiB — 306 KiB smaller than the old hue-shifted tavern frames): true custom painted Fire Dragon obsidian-iron & dragon-scale, Frost alpine ironwood & ice-crystal, and Sunken Coast shipwreck bronze & sea-serpent frames.
  - `public/art/table-quest.webp` (35 KiB): weathered castle flagstones with dark center and warm edge torchlight (`html[data-table="quest"]`).
  - `public/art/quest-hall.webp` (66 KiB): candlelit dragon-slayer trophy hall backdrop on `.painted-hall.quest-hall` (`Completion.tsx`).
- **Pokémon League upgrades:**
  - `src/presentation/art/league-relic-frame.webp` (112 KiB): hammered antique gold & iridescent opal Relic frame for Legendaries and Champions (`.league-deck .study-face.foil-gold`).
  - `public/art/table-league.webp` (35 KiB): carved midnight-slate & recessed antique-bronze arena ring tabletop (`html[data-table="league"]`).
- **Tooling & docs:** added `scripts/verify-frame.ts` (safe-zone overlay verification), `scripts/phase2-art.ts` (reproducible WebP export from `assets/source/phase2/`), `validate-content.ts` checks for the 4 new `public/art/` files, and documented the Multi-Mode Visual World in `docs/ART_DIRECTION.md`.
- **Checked:** `npm run typecheck`, `npm run lint`, `BASE_PATH=/side-quest/ npm run build` (**5,377 KiB runtime** — still 158 KiB below pre-Phase-0 baseline; 0 warnings), `test:release` Chromium + WebKit (28/28), `layout` + `crawl` + `quest` Chromium (75/75), `test:sweep` Chromium (15/15 every-card fit across all 2,562 cards).

## Done 2026-12-13: Master Upgrade Phase 1 — Lazy-load moments CSS (−43% initial CSS)

- Split `src/presentation/moments.css` (6,831 lines) into eager `src/presentation/moments-eager.css` (506 lines: particles canvas, flier clone, BallThrow, Most Likely To countdown, and RivalMedal shared with HUD/Chronicle) imported in `src/main.tsx`, and lazy `src/presentation/moments.css` (6,328 lines) imported by lazy `src/components/moments/views.tsx` and `src/components/moments/Ending.tsx` (warmed automatically by `warmMoments()` when a game starts).
- Critical-path CSS (`dist/assets/index-*.css`) dropped **209.1 kB → 118.6 kB** (**45.8 kB → 27.9 kB gzip**, −43%).
- **Checked:** `npm run typecheck`, `npm run lint`, `BASE_PATH=/side-quest/ npm run build` (5,124 KiB runtime, 0 warnings), `test:release` Chromium + WebKit (28/28), `moments.spec.ts` Chromium + WebKit (32/32), `npm run test:update` (passed).

## Done 2026-12-13: Master Upgrade Phase 0 — Foundation cleanup, ErrorBoundary, branch prune & 411 KiB reclaim

Owner authorized full multi-phase autonomous upgrade (`/goal`, auto-commit & push each phase on `main`, prune all stale branches, audio stays permanently off, modern iPhone/iPad + fast internet target, big & legible from 5 ft on a table).

- **Resilience & bug fixes:**
  - `src/components/ErrorBoundary.tsx`: added `<AppErrorBoundary>` in `src/main.tsx` (reload + corrupt-save-preserving reset UI) and `<MomentErrorBoundary>` in `src/components/moments/Director.tsx` (skips a failing moment cleanly without crashing the live game).
  - `src/components/moments/particles.ts`: `ensure()` binds `window.resize` and `document.visibilitychange` listeners once instead of duplicating on canvas reconnect.
- **Pruned retired subsystems & branches:**
  - Deleted retired **Imprint Lattice** subsystem (`CardImprint.tsx`, `src/content/imprint.ts`, `src/presentation/imprint*`, `IconBrowser.tsx`, `StudyFace.tsx`, `scripts/imprint.ts`, `tests/imprint.test.ts`, dead CSS, and build/package hooks).
  - Deleted dormant **Preview channel** plumbing (`src/app/channel.ts`, `vite.config.ts` `channel-title` + `next/` denylist, `html[data-channel="preview"]` CSS); `side-quest.*` keys and `drink-at-ron.*` migration unchanged.
  - Deleted orphaned/retired art (`public/art/cheers.webp`, `public/art/tankard.svg`, `src/presentation/art/continuous-frame.webp`, `src/presentation/art/parchment-frame.webp`); `artwork.ts` maps legacy `"art/cheers.webp"` → `"art/tankard.webp"`. Stopped eagerly decoding `tankard.webp` on startup.
  - Deleted all 59 stale local branches and 73 stale remote branches; only `main` remains.
- **Budget & docs:**
  - Re-encoded the 4 card surfaces (`card-back.webp`, `card-back-league.webp`, `ornate-teal-frame.webp`, `league-front.webp`) from lossless `assets/source/` masters at `768×1152` WebP `q78`. Runtime precache dropped **5,535 KiB → 5,124 KiB** (**411 KiB reclaimed**). Set `chunkSizeWarningLimit: 650` in `vite.config.ts`.
  - Archived pre-2026-11-24 `docs/STATUS.md` history (`515 KiB → 19 KiB`) into `docs/STATUS_ARCHIVE.md`.
- **Checked:** `npm run typecheck`, `npm run lint`, `npm test` (60 files passed), `BASE_PATH=/side-quest/ npm run build` (5,124 KiB runtime; 183.8 KiB gzip initial; 0 warnings), `test:release` Chromium + WebKit, `npm run test:update`.

## Done 2026-12-06: every pack fills a Standard game; more variety

**Checked**: `npm test` 851 passed (plus the new fill test); lint; typecheck; build; Chromium `test:e2e` 208 of 208 and `test:sweep` 15 of 15. Owner: "Do any decks or sub decks need expansion so they have more variety and also enough cards to fill out a normal standard game", then "/goal build merge and deploy automatically". Dealer's Choice had 30 cards, so a Standard game of it alone dealt 20 again to reach 50 and never got its Last Call. Now 59: 10 pots (`dealer.double-down` to `final-hand`), 7 calls (`sic-bo` to `tipping-jar`), 12 table cards (`check-raise` to `house-money`). Great Minds scale 40 to 60 (`minds.scale-041` to `-060`), VIP night 75 to 100 (`vip.baby-photo` to `party-crasher`). `tests/even-deal.test.ts` now holds every pack to 49 deck cards or more. Share of a pack seen in one 50-card game played alone: Dealer's Choice 83% (was 100% plus 20 repeats), VIP 49% (was 65%), Great Minds scale 41% (was 61%). Left as is: Outbreak (26), the smallest sub-deck, since its cards each need a callback.

## Done 2026-12-05: variety for the small sub-decks

Same goal. **Checked**: `npm test` 851 passed; lint; typecheck; build; Chromium `test:e2e` 208 of 208 and `test:sweep` 15 of 15. Each sub-deck now gets an equal share, so the small ones repeat first; they grew. Secrets: 20 missions (`secrets.mission-21` to `-40`), 10 quickfire topics (`secrets.quick-11` to `-20`), 6 hot potato topics (`secrets.potato-07` to `-12`); its sub-decks are paranoia 78, missions 43, guessing 70, clock 49, outbreak 26. Great Minds gets sub-decks, `herd` (65 prompts and the 5 specials) and `scale`, plus 21 scale prompts (`minds.scale-020` to `-040`). No new save field: `deck` shipped in the previous PR and its fixture covers it. Next candidates: Never Have I Ever's 15 dice and coin cards are not a sub-deck on purpose (they would be half the pack); the Guessing sub-deck could split once each kind is bigger.

## Done 2026-12-05: sub-decks and 48 more Paranoia cards

Owner: "make sub decks in main decks, and then when you start, make sure each game has an equal distribution of sub decks", then "/goal iterate, build on decks to add more variety, deploy and merge automatically". `CardDefinition.deck` (optional) names a card's sub-deck; `evenShuffle` deals each pack's share in rounds across its sub-decks the way it deals packs. Core: `main` (109 + 10 coin), `house` (92), `cabin` (84). Secrets: `paranoia` (78), `missions` (missions and secret rules, 23), `guessing` (Fact or Cap, stories, Forehead, Banned Words, charades, 70), `clock` (countdowns, quickfire, hot potato, fuses, 33), `outbreak` (26). Other packs are one kind of card and have none. 48 new Paranoia questions (`secrets.paranoia-31` to `-78`; prompts that repeat Most Likely To were dropped). Fixture `2026-12-05-standard-sub-decks-mid`. Changed: `src/game/types.ts`, `src/game/engine.ts`, `src/content/{validate,core-deck,secrets,outbreak}.ts`, `scripts/save-fixtures.ts`, tests (`even-deal`, `callbacks`, `secrets`, `workshop` counts).

## Done 2026-12-05: the even deal

Owner: "is it better to stack the deck with an even amount of each deck? That's probably better". Packs range from 30 cards (Dealer's Choice) to 295 (Core), and a game dealt from one shuffle of every chosen card: with Core and Dealer's Choice, about 1 card in 11 was Dealer's Choice. Now `dealOrder` deals through `evenShuffle` (`src/game/engine.ts`): each pack is shuffled alone and dealt in rounds, one card from each pack in a random order per round, until a pack runs out; the rest keep going (in a long or Infinite game the big packs fill the tail). A pack's size now sets its variety, not how often it comes up. A one-pack deck (crawls, the balance runs) deals exactly as before, same randomness. Reshuffles, replays and new games all use it; a saved game keeps its order. Sequels and Last Call are placed after the deal as before. `deckOf` reads a card's pack from its ID prefix (`outbreak.*` is `secrets`). New `tests/even-deal.test.ts`. **Checked**: `npm test` (all files) passed; lint; typecheck; build (budgets pass); Chromium `test:e2e` 208 of 208. **Not run locally**: WebKit; CI runs it.

## Done 2026-12-05: Paranoia cards read by the drawer

Owner, on Plausible Deniability: "Why not just have the drawer read alone? Also can we reword and make it simpler". All 30 `secrets.paranoia-*` cards share one rule line, now "Read alone, then say a name. That player can drink 5 to see the question." (was "Left neighbor reads alone and names a player. That player may drink 5 to see the question."). The hand-off to the neighbor added a step and changed nothing: the questions read the same from any seat. Saves keep their snapshot text. Changed `src/content/secrets.ts`, `tests/browser/secrets.spec.ts`, the example in `docs/AUTHORING.md`, regenerated `docs/CARD_REVIEW.md` and `docs/card-review.csv`. **Checked**: `npm test` 842 passed; lint; build (budgets pass); Chromium `secrets.spec.ts` 7 of 7. **Not run locally**: WebKit; CI runs it.

## Done 2026-11-26: flaky tests fixed, tests and CI faster

Owner: "fix flakey tests. I need to speed tests up if possible too".

**Flakes and failures** (found from CI history since 2026-11-16 and three full Chromium e2e passes):
- `game.spec.ts` "offline reload keeps the same revealed card" (2 of 10 passed) and the `@release` "legacy finite game" had the same race: they read the title with `innerText`, which is "" for hidden text, and under Reduced Motion the title's `visibility` lags the card face by a frame. Cause: the global Reduced Motion rule sets `transition-duration: 0.01ms` on `*`, and `transition-property` starts as `all`, so every inherited change is a transition. They read `textContent` now (20 of 20). The app shows the title a frame late under Reduced Motion; not visible, not changed.
- `moments.spec.ts` "a beaten gym's badge flies": the flier lasts 620 ms and removes itself; a loaded runner read it after it landed. `watchFliers` (`support.ts`) sees fliers from inside the page and holds the badge's flight at its start; the jinx test counts its flier the same way.
- `secondary.spec.ts`: two hard-coded counts (374, 925) were stale since the 2026-11-25 review retired 3 cards; both read the catalog now.
- `pages.yml`: run #409's deploy failed twice. The deploy job uploaded the Pages artifact and deployed it at once, before GitHub had registered it ("No artifacts named github-pages"), and the re-run uploaded a second and failed on the duplicate. The build job uploads it now (on `main` only).

**Speed** (same results: balance statistics diffed old vs new, identical):
- `createSession` 34 ms to 6 ms on a Realms game: pool cards looked up in a map, not `catalog.find` per ID.
- `finaleCard` uses an index built once per run's `stages` array (a `WeakMap`; the engine never changes a `stages` array in place), instead of searching every pool on each read; `runNames` called it for every card in the run.
- `renameId` skips strings with a space (card text) and tests each pattern only with its marker: `parseSession` about 40% faster on a 532 KB save. `renamed-ids.test.ts` checks no renamed ID holds a space.
- `save-fixtures.test.ts` is now `save-fixtures.ts` plus four `save-fixtures-<n>.test.ts` files, so Vitest runs them at once.
- CI: WebKit's release suite is two jobs (`--shard`, 7 tests each); it was the slowest browser job (85 s).

| Measured here (4 cores) | Before | After |
|---|---|---|
| `npm test` | 72 s | 46 s |
| Quest balance file | 258 s | 82 s |
| League balance file | 151 s | 64 s |
| `npm run test:balance` | about 4.5 min | 98 s |

- **Checked**: `npm test` 842 passed; typecheck; lint; build (budgets pass); `npm run test:balance` 12 passed; Chromium `test:e2e` 208 of 208; Chromium `test:release` 70 of 70 (5 repeats); the fixed specs 210 of 210 (5 repeats). **Not run locally**: WebKit (cannot run in this container); CI runs it.

## Done 2026-11-26: Last Call closers for Great Minds and Dealer's Choice

Owner: "add last call closes for the new packs". Three closers each in `src/content/last-call.ts` (`mindsLastCall`, `dealerLastCall`), wired as `PackDefinition.lastCall` in `minds.ts` and `dealer.ts` (the closers are in the pack's loaded cards, not its deck, as in Never Have I Ever).

- Great Minds: Last Herd (lone answers finish), How Gone Are We (a 1-to-5 scale), One Mind (call heads or tails, coin).
- Dealer's Choice: Last Hand (deal out 10 drinks), The House Always Wins (d6: everyone drinks the total, a 6 finishes), Cash Out (coin).
- Packs with no pool now: Secrets & surprises, Pokémon, Realms.
- Counts: catalog 2,377 → 2,383 (`workshop.test.ts`), coin cards 31 → 33 (`coin.test.ts`). Decks and saved games deal as before: the closer is picked after the shuffle.
- **Checked**: `npm test` 841 passed; typecheck; lint; build (budgets pass: 5,516 KiB runtime, 182.4 KiB gzip initial); Chromium `@sweep` "every new standard card" 3 of 3 (it covers every closer); `npm run cards:review` regenerated.

## Done 2026-11-26: device checklists removed

Owner: "Remove all the test on my phone instructions and checklist ... Ever single time ... on every single merge and push I test the app." The owner tests every merge on their iPhone and brings feedback to a session.

- Deleted `docs/DEVICE_CHECKLIST.md` and `docs/PLAYTEST.md` (still in git history).
- Removed the rules and pointers that sent agents to them (`AGENTS.md`, `CLAUDE.md`, `docs/CLAUDE.md`, `tests/CLAUDE.md`, `src/app/CLAUDE.md`, `src/presentation/CLAUDE.md`, `README.md`, `docs/GITHUB_PAGES.md`, `docs/ART_DIRECTION.md`, the owner's-table phases in `docs/RIVALS_PLAN.md` and `docs/QUEST_2_PLAN.md`, `VARIETY_STUDY.md`, and code comments in `haptics.ts`, `Play.tsx`, `layout.spec.ts`, `game.spec.ts`). The new rule: do not ask for device checks, write device-test steps, or keep a device checklist; report what was run, and do not claim device behavior from emulation.
- Older sections below still mention the checklist, "Not checked: a phone" and table playtests. They are history, not open tasks.
- No app behavior changed (comments and one skip message only).

## Done 2026-11-25: every card reviewed; titles unique; the League cleaned

Owner: "do a full, really intelligent review of every single card string ... if things are too complicated to fit ... change what the card text is entirely". All 2,380 cards were read (rules, dice outcomes, phases, dragon moves, omens, plaques, secrets, rival lines); the owner approved the list, then: drop Whinnie the Pooh, "everyone who drank" for Drink, bitch, Buffalo means finish your drink if it's in your dominant hand (This Sucks flips it), retire any cards that need it, the League "playful and clean", "make titles unique", and "make all other changes you deem fit".

- **Retired** (`RETIRED_SHEET_IDS` in `custom.ts`; saves keep their snapshot; `renamed-ids.test.ts` accepts them as retired targets): `core.house-037`, `core.house-079`, `core.cabin-whinnie-the-pooh`. Core 298 → 295, catalog 2,380 → 2,377.
- **Unique titles**: 265 cards shared a title; every title is now unique across the catalog, kept by the new `tests/titles.test.ts`. Templated Secrets cards take one title per prompt from lists in `secrets.ts` (a secret card's title never hints at its secret); story cards' second tellings have their own titles, and `secrets.test.ts` now pairs truth and lie by topic. Plain Pokémon cards that shared a League name were renamed (Caught a Pikachu, Kyogre Rises...); League champions are "Champion X"; the road cards are The Naked Parade, The Shut Forest, The Flooded Marsh, The Full Crypt, The Goblin Strike, The Wandering Tower (their stage labels, The Road Out and The Signpost, are unchanged; the map moment shows the card's title, so `moments.test.ts` expects one of the three).
- **Wording**: crammed templates split into steps (Paranoia, Fact or Cap, stories, side bets "Others bet thumbs up or down", Realms omens), logic bugs fixed (Sealed Envelope and Calling It callbacks, Bridge Troll's doubled toll, Lich Lord and Fortune Teller hidden tails, Never #081/#135 double negatives, Great Minds scales about yourself, sip auctions with no reason to bid, omen boon text that disagreed with its card), missing penalties added, props swapped for mimes or phones (League phases, Kahili, Safari Toss, Realms coasters). House and Pokémon changes are listed in `reference/README.md`; the League voice rule is in `CARD_VOICE_REFERENCE.md`.
- **Checked**: `npm test` 841 passed; `npm run test:balance` 12 passed; typecheck; lint; build (budgets pass: 5,515 KiB runtime, 182.3 KiB gzip initial); `npm run cards:review` regenerated; Chromium `test:sweep` 15 of 15 (every card fits its face). **Not checked**: WebKit, a phone, the table.

## Done 2026-11-24: the WebKit "legacy finite game" failure on `main`

#118's `main` run failed WebKit `@release` "legacy finite game" (`.progress` not visible 5 s after Play), so it did not deploy. Cause, in the test: since the 2026-11-16 diagnostics, `traceTransitions` (`tests/browser/support.ts`) installs `startViewTransition` as the document's own property, so the test's `delete Document.prototype.startViewTransition` left the wrapper in place and Play crossfaded again (the job's diagnosis shows the transition starting); that crossfade is what took 3 to 4 s to draw on CI's software-rendered WebKit. The test now deletes the document's own property too and asserts `startViewTransition` is gone (in Chromium: fails with the old opt-out, passes with the new). The failed job was re-run once as well.

## Done 2026-11-24: packs reordered, Outbreak folded into Secrets

Owner: "Can we reorder and potentially combine some packs?" Answers to the options put to them: order by kind; merge Outbreak into Secrets & fuses; keep Great Minds and Dealer's Choice separate.

- **Order** (`packs` in `src/content/catalog.ts`, which setup and the manifest follow; `loaders.ts` matches, `manifest.test.ts` checks it): Core, Never Have I Ever, Most Likely To, Great Minds, Secrets & surprises, Dealer's Choice, VIP night, Pokémon, Realms. The `cards` array keeps its order, so a game's shuffle input is unchanged.
- **Merge**: the `secrets` pack is now **Secrets & surprises** (182 deck cards: 156 secrets and timers plus Outbreak's 26; `planted` holds Outbreak's 20 callbacks). `outbreak.ts` keeps its cards and `outbreak.*` IDs (IDs never change) and exports no pack; the `secrets` loader loads both modules. `RETIRED_PACKS` reads a saved `outbreak` as `secrets` (selection and saved games); `cardPacks` also marks a pack's planted cards. `public/art/packs/outbreak.svg` stays (old pack metadata may be kept), unused.
- **Tests**: `secrets.test.ts` (182 and 20; the resume test checks only `secrets.*` cards are secrets or timers), `callbacks.test.ts` (plays `secrets`; a new test loads the two `2026-11-24-*callbacks*` fixtures, saved with `outbreak`, as `secrets`), `game.spec.ts` (9 packs), `secondary.spec.ts` ("Secrets & surprises", 925 cards), `sweeps.spec.ts` (Outbreak's cards by ID).
- **Checked**: below in the PR. **Not checked**: a phone.

## Done 2026-11-24: 13 Core cards, Great Minds, Outbreak (callbacks), Dealer's Choice (pots)

Owner: "Propose more expansions and card ideas ... research online ... cabiin style of crude humor", then "implement the new cards, then expansions 2, 5, and 6. Commit and merge automatically". Standard modes only; the crawls are untouched.

- **Core** (`src/content/standard-expansion.ts`): 13 new cards (Trust Fall, Two Truths and a Shart, Taco Bell Roulette, Hold My Beer, Ope, Per My Last Email, Bench Warmer, Venmo Request, Who Hurt You, Ghost Protocol, Dirty Pint, Brown Note (coin), Hostile Takeover). Core 285 → 298.
- **Great Minds** (`src/content/minds.ts`, pack `minds`, logo `delapouite/cow`): 89 cards. Herd Mentality's rule (65 "On 3, everyone names X. Lone answers drink 2."), Wavelength's scale (19 "Show 1 to 5 fingers on 3: X? Furthest from you drinks 2."), 5 specials (one d6, one coin).
- **Outbreak** (`src/content/outbreak.ts`, pack `outbreak`, logo `lorc/biohazard`): the callbacks STATUS proposed on 2026-11-23, built as `CardDefinition.sequel: { cardId, after: [min, max] }` plus `planted: true` and `PackDefinition.planted`. Placement happens at deal time, not discard time: `dealOrder` (shuffle without planted cards, then `plantSequels`) runs in `createSession`, on each reshuffle in `discardCard`, and in `replaySession`. A deck with no planting card draws no extra randomness, so every older game and seeded test deals as before. No save field; the sequel is in `cards` and `order`. Sequels due past the deck's end close it, sooner than planned; a finite game can end before a callback comes. 8 viruses (a rule "until the cure", cure 4 to 8 draws later), 3 grenades (2 to 10), 3 debts, 6 memory cards (3 to 9), and 6 plain cards: 26 deck cards, 20 callbacks (ribbon "Callback"). `card-logic.test.ts` lets a `sequel` rule last "until the cure".
- **Dealer's Choice** (`src/content/dealer.ts`, pack `dealer`, logo `lorc/poker-hand`): 30 cards. 12 pot cards (`CardDefinition.pot`, push your luck in Standard: the crawl's `awaitingPress`/`pressOn`/`cashOut` take a plain-mode branch, `SessionState.press` counts pulls, `discard` clears it, `parseSession` checks it, `currentCard` puts the pot on the ribbon through `withPot`, `PressPlaques` shows Cash out / Give N and Ride on / For M). Odds stay the same each pull (the crawl's −2 per pull is d20-battle only); the pot rises. Plus 6 one-roll calls (Red or Black, Higher or Lower, Over Under, Slot Machine, Boxcars, Free Bet) and 12 table cards. "Higher or Lower" is "everyone calls high or low, then roll d6": a true higher-than-the-last-card game would need a call the app can read.
- **Wording the tests caught**: the dice-content guard rejects "even" inside words ("seven", "sevens") and "doubles" in outcome lines; non-crawl d20 cards need "Natural 1! " / "Natural 20! " leads (`naturals.test.ts` lists the four Dealer d20 pots).
- **Tests**: new `tests/callbacks.test.ts` (6) and `tests/pot.test.ts` (6). Count updates: `workshop.test.ts` (2,380 cards; Core 298, its categories and dice), `coin.test.ts` (31), `naturals.test.ts`, `game.spec.ts` (10 packs), `secondary.spec.ts` (899 and 374). The `@sweep` "every new standard card" now covers the three packs, their callbacks and the 13 Core cards (3 parts). Fixtures `2026-11-24-standard-callback-dealt`, `-infinite-callbacks-second-round`, `-standard-pot-waiting`, `-standard-pot-riding`.
- **Checked**: `npm test` (all pass, below); typecheck; lint; build (budgets pass: 5,513 KiB runtime, 182.4 KiB gzip initial); `npm run test:balance`; Chromium `test:release` 14 of 14; Chromium `game.spec` + `secondary.spec` 26 of 26; Chromium new-card sweep 3 of 3; screenshots of a pot waiting, a pot ridden and a callback at 390x844. **Not run**: WebKit locally, the full e2e suite, a phone.
- **Copy to review at the table**: all 178 new cards are unplayed; `docs/CARD_REVIEW.md` lists them. Ones most likely to fall flat: Who Hurt You, Ghost Protocol, Dirty Pint (mixes drinks).

**Next task (owner's call):** play the three packs at a table. Possible follow-ups: a HUD mark for an infected player (Outbreak shows no state between the virus and its cure), Last Call closers for the new packs, and Layover / Friendsgiving / Who Would Win from the 2026-11-24 proposal.
