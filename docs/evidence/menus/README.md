# Menus and captions

[Compare both menus and all ten intro captions](contact.png). The [original](before/) and [updated](after/) screenshots are 466 × 466 pixels. Shots 4 and 8 previously put their third line below the band. Shots 2, 3 and 9 left extra space below one line.

Run `bun tools/captions.ts` after a debug build to recreate the full frames and 2× crops in `out/evidence/captions/`. I inspected every crop. The 48 pre-fight frames for Hana and 50 for Kaiden matched the original pixels. A release replay played all seven cues, returned to WATCH INTRO and restarted at the first shot.

## Simulator checks

The shared Monkeyjump checkout changed during verification. Both versions ran the same debug and release builds for the simulated fenix 9 Pro. To reproduce a run, set `MJ` to a Monkeyjump checkout at the corresponding commit. The table reports one run per version.

| Check | Original simulator `9337c21` | Updated simulator `3d9640f` |
| --- | ---: | ---: |
| `bun tools/reviews.ts` | 20/20 | 19/20 |
| `bun tools/evidence.ts onboard` | 90/90 | 90/90 |
| `bun tools/evidence.ts perf` | 9/9 | 1/9 |
| `bun tools/evidence.ts memory` peak, limit 2,000,000 B | 1,959,684 B | 3,932,400 B |
| Pause and paused How to Play in onboarding, each | 1,794,208 B | 3,858,272 B |
| Pause and paused How to Play during overlapping ultimates, each | 1,886,218 B | 3,705,008 B |

The updated simulator charges for drawing buffered images to the screen and counts default full-alpha buffers at 32 bits per pixel with aligned rows. I rebuilt the original game at `22184f7` and checked it with `3d9640f`. It missed the same eight timing budgets, reached the same 3,932,400 B in `test/moves-hana.mj` and failed the same `review3-3.ts` check. That test expects loading the result portrait to trigger an allocation refusal. The updated simulator accounts for image pixels at draw time.

These figures are simulator estimates. The physical watch was not tested.
