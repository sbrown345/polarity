# Performance Pass (`wt/perf`)

The commits and branches named here are from before this repo was published, so they aren't in it.

All timings and graphics-pool figures come from `mj` on the simulated fenix 9 Pro (`fenix9pro51mm`) against the release build (`bin/release/Polarity.prg`), starting from `8089329`. Every budget holds with all three previously cut effects restored (normal-hit bloom/flash/sparks, super/ultimate afterimages, and the far stage parallax plane).

## Frame times (before vs after)

`bun tools/evidence.ts perf`, last 60 frames of each `perf.json` scenario. Normal fighting budgets p95 ≤ 25 ms (40 fps; watch floor is 21.70 ms / 46.1 fps); cinematic windows budget p95 ≤ 40 ms and max ≤ 50 ms.

| Scenario | Window | Before fps | After fps | Before p50 | After p50 | Before p95 | After p95 | Before max | After max | Budget |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `neutral` | normal | 45.13 | **45.62** | 21.70 | **21.70** | 24.08 | **22.95** | 32.34 | **30.54** | p95 ≤ 25 |
| `exchange` | normal | 45.05 | **45.57** | 21.70 | **21.70** | 24.51 | **23.43** | 33.01 | **31.20** | p95 ≤ 25 |
| `specials` | normal | 45.05 | **45.72** | 21.70 | **21.70** | 23.87 | **22.20** | 30.79 | **27.80** | p95 ≤ 25 |
| `recover` | normal | 46.03 | **46.08** | 21.70 | **21.70** | 21.70 | **21.70** | 23.17 | **21.70** | p95 ≤ 25 |
| `cutin` | cinematic | 34.83 | **39.95** | 24.84 | **21.70** | 39.23 | **35.07** | 41.05 | **35.56** | p95 ≤ 40, max ≤ 50 |
| `super` | cinematic | 38.45 | **41.81** | 23.88 | **21.70** | 35.51 | **31.48** | 35.94 | **32.32** | p95 ≤ 40, max ≤ 50 |
| `ultimate` | cinematic | 33.97 | **37.43** | 26.77 | **23.95** | 39.23 | **35.07** | 41.05 | **35.56** | p95 ≤ 40, max ≤ 50 |
| `ko` | cinematic | 42.22 | **45.10** | 22.34 | **21.70** | 29.83 | **24.19** | 29.99 | **31.39** | p95 ≤ 40, max ≤ 50 |
| `counter` | cinematic | 33.23 | **42.67** | 31.08 | **21.70** | 44.75 | **33.34** | 72.18 | **38.00** | p95 ≤ 40, max ≤ 50 |

Before restoring the three cut effects (`7146bd8`), all four normal-fighting scenarios held p95 **21.70 ms** (the watch's physical floor) with `neutral` `onUpdate` work at **9.29 ms/frame** (down from 13.31 ms/frame), and `counter` ran at p95 **30.31 ms** / max **34.83 ms**.

### Profiler work per frame (`mj prof --by fn`)

| Scenario | Before work ms/frame (bytecode / native) | Peak-opt `7146bd8` (bytecode / native) | Final with restored FX (bytecode / native) |
| --- | ---: | ---: | ---: |
| `neutral` | 13.31 (9.39 / 3.92) | 9.29 (6.06 / 3.23) | **10.29** (6.58 / 3.71) |
| `ultimate` | 22.71 (14.64 / 8.08) | 18.45 (11.23 / 7.23) | **20.09** (12.18 / 7.91) |
| `counter` | 27.18 (15.15 / 12.02) | 15.28 (7.97 / 7.30) | **16.68** (8.83 / 7.85) |

## Graphics pool memory (before vs after)

`bun tools/evidence.ts memory` across `story-hana`, `story-kaiden`, `moves-hana`, `moves-kaiden`, and `counter-ultimate` (Stage 5, Inner Light). Budget: `POOL_LIMIT = 2,000,000 B`.

| Screen | Before (`8089329`) | After (`59d9b1e`) | Delta |
| --- | ---: | ---: | ---: |
| `title` | 434,312 | 434,312 | 0 |
| `select` | 868,624 | 868,624 | 0 |
| `versus` | 1,792,738 | 1,809,384 | +16,646 |
| `battle call` | 1,728,158 | 1,712,670 | -15,488 |
| `battle live` | 1,984,716\* | 1,859,954 | -124,762 |
| `battle cut-in` | 1,892,948 | 1,954,436 | +61,488 |
| `battle counter cut-in` | **2,094,156**\* (OVER) | **1,917,834** | **-176,322** |
| `battle round end` | 1,890,688\* | 1,719,698 | -170,990 |
| `result` | 634,248 | 642,440 | +8,192 |
| `intro` | 431,660 | 431,660 | 0 |
| `epilogue` | 799,800 | 799,800 | 0 |

\* Baseline counter-ultimate figures from `out/r2-stage5.mj` on `8089329`.

### Counter-ultimate peak across all six stages (`out/r2-dual.mj`, `out/r2-stage1..5.mj`)

| Stage | Before (`8089329`) | After (`59d9b1e`, with `far` restored) | Delta |
| --- | ---: | ---: | ---: |
| 0 — Giza | 2,034,366 | **1,919,404** | -114,962 |
| 1 — Poseidia (Atlantis) | 2,059,076 | **1,916,574** | -142,502 |
| 2 — Maldek | 2,054,164 | **1,918,662** | -135,502 |
| 3 — Neo-Tokyo | 2,033,742 | **1,917,046** | -116,696 |
| 4 — The Orion Hall | 2,070,766 | **1,918,504** | -152,262 |
| 5 — The Inner Light | 2,094,156 | **1,917,834** | -176,322 |

Every stage is 80–83 KB under 2,000,000 B during overlapping ultimates. Normal `battle cut-in` peaks at 1,954,436 B (45.6 KB under budget) during Hana's normal super (`FX_LOTUS` 27,648 px strip cutting while `CutHana` and all 5 parallax layers are resident).

## Optimisations & Restorations by Commit

1. **`f1bf4d7` — Keep counter-ultimates under pool and cinematic frame budgets**
   - Released the obscured fighter's `POSE_SUPER` and move effects during `CUT_IN`, cut loaded effect strips before loading the next, purged cancelled strips from `cutting`, coordinated pose loading with strip cuts and cut-in resource loads via `frameTakes` / `jobIn`, removed duplicate KO spawns in `struck`, and removed synchronous `POSE_INTRO`/`POSE_WIN` loads on KO.
   - Added `test/counter-ultimate.mj` (`battle counter cut-in` screen in `tools/memory.ts` / `tools/evidence.ts`) and `"counter"` scenario to `perf.json`.
   - **Gain:** counter-ultimate pool 2,094,156 → 1,899,274 B (-194,882 B); `counter` p95 44.75 → 39.25 ms (-5.50 ms), max 72.18 → 41.66 ms (-30.52 ms); `cutin`/`ultimate` p95 39.23 → 38.55 ms.
2. **`ebe545e` — Bake single-band fighter poses and flatten `Cast` storage**
   - Removed the two-band pose split in `tools/poses.ts` so every fighter draws in one `drawBitmap2` call instead of two, stored bitmaps and offsets in flat arrays on `Cast`, and multiplied by `INV_POSE_SCALE`. Eliminated the horizontal bilinear seam across fighters' waists.
   - **Gain:** `neutral` work 13.31 → 12.89 ms/frame (-0.42 ms; `Cast.paint` 1.67 → 1.39 ms); `specials` p95 24.61 → 23.45 ms (-1.16 ms); `counter` p50 28.47 → 26.35 ms; `versus` load 2,242 → 1,878 ms (-364 ms).
3. **`18806e0` — Inline stage layers, camera locals, and untransformed shadows**
   - Precomputed camera `ox`/`oy` in `Arena.aim`, flattened stage layers into precomputed arrays and inlined drawing into `Arena.draw` (skipping off-screen layers), passed camera locals into `Cast.paintAt` with `pose` inlined, replaced zoomed `drawBitmap2` shadows with fixed 144×24 `drawBitmap`, and gated inactive `Effects` draw passes.
   - **Gain:** `neutral` work 12.89 → 10.83 ms/frame (-2.06 ms/frame; `Arena.draw + layer` 3.83 → 2.84 ms, `toX/toY` 0.35 → 0 ms); `neutral` p95 24.12 → 21.70 ms (-2.42 ms); `exchange` p95 24.12 → 22.16 ms; `cutin`/`ultimate` p95 39.06 → 37.05 ms; `super` p95 35.82 → 33.56 ms; `counter` p95 39.14 → 37.11 ms.
4. **`d1ff500` — Merge HUD frame, bars, and clock into one cached buffer**
   - Repainted changed fighter bars, win pips, and round clock in place inside the 340×86 `names` buffer so normal frames pay one `drawBitmap` instead of three, dropped `bars`, `back`, and `clock` buffers (-53 KB pool), and skipped live HUD calls when no trail, low life, or full meter is active.
   - **Gain:** `neutral` work 10.83 → 9.91 ms/frame (-0.92 ms/frame; `Arena.hud + live bars` 1.88 → 0.89 ms); `exchange` p95 22.16 → 21.70 ms; `cutin`/`ultimate` p95 37.05 → 35.10 ms (max 35.24 ms); `counter` pool 1,922,802 → 1,869,370 B (-53,432 B).
5. **`7146bd8` — Pre-bake Dawn rays, enable AA mandala polygons, and streamline `Effects`**
   - Replaced `Effects.dawn`'s 8-ray trig/`drawBitmap2` loop with a single rotated 64×64 `FxRays` starburst, enabled anti-aliasing on `mandala`'s large triangles (2.5× faster on fenix 9 Pro), skipped hidden backdrop fill under non-sliding cut-ins, tracked exact particle/ring expiry, hoisted `FX` tables off module scope, inlined camera `ox`/`oy` and LCG, and fixed `0xffffffff` (`-1` / `COLOR_TRANSPARENT`) in `setFill` for white bar blinks and hot sparks.
   - **Gain:** `neutral` work 9.91 → 9.29 ms/frame (-0.62 ms/frame; all 4 normal scenarios at 21.70 ms floor); `Effects.dawn` 3.24 → 0.47 ms/frame (-2.77 ms); `counter` work 19.58 → 15.28 ms/frame (-4.30 ms), p95 36.02 → 30.31 ms (-5.71 ms); `super` p95 32.27 → 29.18 ms; `ultimate` p95 35.10 → 32.55 ms; `ko` p95 25.66 → 23.68 ms.
6. **`b0b8129` — Restore normal-hit sparks, bloom, and hit flash**
   - Re-enabled normal-hit spark bursts, impact bloom, additive hot flash (3 frames on heavy hits), and white impact screen flash (with sub-5% `< 12` alpha flash tail trimmed).
   - **Cost:** `neutral` p95 21.70 → 23.04 ms; `exchange` p95 21.70 → 22.55 ms.
7. **`31b7aea` — Restore super and ultimate afterimages**
   - Drew two pulsing fighter-tinted afterimage silhouettes behind active super and ultimate poses via `Cast.paintAt`.
   - **Cost:** `super` p95 29.23 → 31.10 ms; `ultimate`/`cutin` p95 32.60 → 34.69 ms; `counter` p95 30.31 → 33.34 ms.
8. **`59d9b1e` — Restore the far stage parallax plane**
   - Removed `Arena.compose()` so each stage's `far` layer stays live in `bgLayers` at 1/8 camera travel (and draws after `drawSky`, letting Maldek descend behind distant landmarks).
   - **Cost:** `neutral` p95 22.66 → 22.95 ms; `exchange` p95 22.57 → 23.43 ms; `specials` p95 21.70 → 22.20 ms; `ultimate` p95 34.69 → 35.07 ms; counter-ultimate pool 1,895,994 → 1,917,834 B (all 6 stages 1,916–1,919 KB).

## Restored Effects — Before and After

### 1. Normal-hit bloom, additive flash, and sparks

![Normal hit before and after](perf-pass/normal-hit-before-after.png)

### 2. Super and ultimate afterimages

![Super afterimages before and after](perf-pass/super-before-after.png)

### 3. Far stage parallax plane

![Far parallax plane before and after](perf-pass/parallax-before-after.png)

## Trade-offs

- **Single-band pose storage density:** removing the two-band split kept the 500,000-pixel resident pose pool budget unchanged by reducing stored density from `0.805` to `0.722` px/world unit (~10% lower stored linear resolution), in exchange for halving fighter `drawBitmap2` calls, halving pose streaming loads, and removing the horizontal waist seam.
- **Fixed-size ground shadows:** shadows draw untransformed at 144×24 (`dc.drawBitmap`) instead of scaling with camera zoom (`dc.drawBitmap2`), saving ~0.65 ms/frame.
- **`FxRays` starburst:** adds one 64×64 resident bitmap (8,192 B pool) to replace 8 trig-rotated streak draws in Hana's ultimate (-2.77 ms/frame).
- **Speed lines:** reduced from 8/10/12 streaks to 6/8/8 (super/KO/impact frame) and dropped the 4 px perpendicular translate, saving ~0.4 ms/frame during cinematics with similar visual density.
- **Obscured fighter during counter-ultimate cut-in:** releasing the non-lead fighter's `POSE_SUPER` and super effects during `CUT_IN` means they reload one step per frame when `LIVE` resumes; until loaded, the fighter uses its resident idle pose (already the existing streaming fallback).
- **`battle cut-in` pool headroom:** restoring the `far` parallax layer raises normal `battle cut-in` (Hana's `FX_LOTUS` super) to 1,954,436 B (45.6 KB below `POOL_LIMIT = 2,000,000 B`), while every counter-ultimate stage sits at 1,916–1,919 KB (~81 KB below limit).

## Merged Result (`wt/engine2`)

`b96ba6c` merged `wt/perf` (`d4234cb`) into `wt/engine2` (`90766ad`), combining the performance pass with review 2's fitted free camera and backdrop stretch, full-pool pose fallback/retry and guarded overlays, per-fighter/move cut-in cue keys, auto-sized caption panels, CPU anti-spam, pause-adjusted caption clock, and the Chatterbox announcer (plus a 1-tick phase-jitter margin on `fightAt()` and `roundEnd()`'s Perfect wait so 46 fps frames don't clip the trailing edge of a call).

Two visual and tooling follow-ups landed on top of the merge:
- **`4bd3394`**: `bun tools/evidence.ts memory` now runs two scripts at a time under a 600 s alarm (instead of five at once under 280 s) and explicitly reports timeouts when `SIGALRM` kills a run.
- **`cc038dc`**: replaced the two opaque tinted super afterimage draws with a single baked 3-echo Gaussian-blurred 8-bit-alpha trail bitmap (`TRAIL_SCALE = 0.35`, ~6–9 KB each, streamed only during `LIVE` super/ultimate frames so cut-ins add 0 B, saving ~2 ms on `counter`), and upgraded hit sparks from tiny 4×4 rectangles to rotated tapered `FxStreak` darts starting just outside the impact core so normal-hit sparks read clearly in still frames.

### Final merged frame times (`bun tools/evidence.ts perf`, `cc038dc`)

| Scenario | Window | fps | p50 ms | p95 ms | max ms | Budget |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `neutral` | normal | **45.33** | 21.70 | **23.52** | 31.89 | p95 ≤ 25 |
| `exchange` | normal | **45.58** | 21.70 | **23.39** | 29.26 | p95 ≤ 25 |
| `specials` | normal | **45.71** | 21.70 | **22.26** | 28.71 | p95 ≤ 25 |
| `recover` | normal | **46.08** | 21.70 | **21.70** | 21.70 | p95 ≤ 25 |
| `cutin` | cinematic | **39.45** | 21.82 | **36.35** | **38.36** | p95 ≤ 40, max ≤ 50 |
| `super` | cinematic | **41.96** | 21.70 | **32.45** | **33.03** | p95 ≤ 40, max ≤ 50 |
| `ultimate` | cinematic | **36.83** | 24.98 | **36.35** | **38.36** | p95 ≤ 40, max ≤ 50 |
| `ko` | cinematic | **44.96** | 21.70 | **26.17** | **33.16** | p95 ≤ 40, max ≤ 50 |
| `counter` | cinematic | **42.74** | 21.73 | **34.02** | **35.79** | p95 ≤ 40, max ≤ 50 |

### Final merged graphics pool (`bun tools/evidence.ts memory`, `cc038dc`)

| Screen | Peak bytes | Margin under 2,000,000 B |
| --- | ---: | ---: |
| `intro` | 431,660 | 1,568,340 |
| `title` | 434,312 | 1,565,688 |
| `select` | 868,624 | 1,131,376 |
| `versus` | 1,809,384 | 190,616 |
| `battle call` | 1,712,670 | 287,330 |
| `battle live` | 1,849,774 | 150,226 |
| `battle cut-in` | 1,954,436 | 45,564 |
| `battle counter cut-in` | 1,917,834 | 82,166 |
| `battle round end` | 1,719,698 | 280,302 |
| `result` | 642,440 | 1,357,560 |
| `epilogue` | 799,800 | 1,200,200 |
