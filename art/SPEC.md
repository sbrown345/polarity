# Watch art contract

Run `bun tools/build.ts` after you change the originals in `art/raw` or `art/posters`. The build writes bitmaps, resource XML and Monkey C tables under `gen`. `gen/placeholders.txt` lists generated stand-ins, and `gen/pixels.json` the stored pixels of every bitmap. The build draws all lettering. Keep text out of the paintings.

## Fighter poses

Use `art/raw/sprites/<fighter>/<anim>_<n>.png`. Fighters are `hana` and `kaiden`. Number the PNGs in playback order, starting at 0 or 1. Numeric order matters. Short clips hold the last supplied frame, and a file used by two clips is stored once. An absent animation uses the generated fighter.

Paint on a 1120 by 800 canvas on flat #FF00FF, facing right. Put the root at x = 520 and the feet at y = 780, with a standing figure about 665 pixels tall. Use the same camera and scale for every pose. Leave room in front of kicks and behind cloth. Exclude shadows, particles, projectiles and glow, because the renderer draws these.

| Animation | Poses | Order |
| --- | ---: | --- |
| idle, walk | 3 each | Loop |
| jab, kick, heavy, special, antiair, super | 3 each | Windup, contact, recovery |
| block | 1 | Held |
| dash, hit, win, intro | 2 each | First, second |
| knockdown | 2 | Falling, grounded |

The build keys magenta, then scales every pose by the same factor, so a standing fighter is 170 world units tall and heads match across poses. Poses are stored at the density that fits the fighters' share of the graphics pool (`FIGHTER_POOL_PIXELS` in `tools/build.ts`; the build prints it, 0.805 px per world unit now), and the watch scales them up by the camera zoom: a standing fighter is about 224 px tall while the fighters are within reach and 178 px at full separation, more in the super and KO close-ups. Only the right-facing pose ships. The left-facing fighter is the same bitmap drawn mirrored with `drawBitmap2`. A pose whose opaque area fills less than 7/8 of its box is split into two bands to cut transparent pixels. The super, intro and win clips load only while they show. The rest, 496,052 stored pixels (992,104 bytes) for both fighters, load behind the VS screen and stay all fight.

## Stages

Chapters run in this order, one stage each.

| Chapter | Directory | Name |
| --- | --- | --- |
| 1 | giza | Giza, the hour of harvest |
| 2 | atlantis | Poseidia, Atlantis |
| 3 | maldek | Maldek, the ruin |
| 4 | tokyo | Neo-Tokyo, drowned |
| 5 | orion | The Orion Hall, throne of geometry |
| 6 | inner | The Inner Light, beyond the door |

Use `art/raw/stages/<stage>/<layer>.png`, five registered canvases of the same size. The build scales each layer uniformly to 466 pixels tall. At rest, the screen shows the middle 466 pixels of that width. Put the floor at 79% of the height, where the fighters' feet land (y = 370 of 466), and keep the centre clear for the fighters.

| Layer | Backdrop | Camera travel | Stored at |
| --- | --- | --- | ---: |
| sky | Opaque, edge to edge | Fixed | 50% |
| far | Magenta | 1/8 | 60% |
| mid | Magenta | 1/3 | 72% |
| near | Magenta, includes the floor | 2/3 | 80% |
| fore | Magenta, low silhouettes | 9/10 | 80% |

Each layer is cropped to what the camera can reach at its travel, plus the widest shake, and to its opaque area. The watch scales it back up when drawing. A stage's five layers share 180,000 stored pixels (`STAGE_POOL_PIXELS` in `tools/stages.ts`, 360,000 bytes at two bytes a pixel); their quality drops together to fit.

All six stages use five registered 2172 by 724 layers. Only the current stage lives in graphics memory. The [watch captures](../docs/evidence/art2/) show the five new stages with the camera at rest.

## Effects

Use `art/raw/fx/<effect>_<n>.png`. Read frames in numerical order starting at 0. Key exact #FF00FF before resizing. Keep the same canvas and origin throughout a clip. If you trim a frame, preserve its offset. The bright strokes and dark outlines are opaque.

| Effect | Frames | Canvas | Registration and playback |
| --- | ---: | --- | --- |
| `heart_ray`, `orion_lance` | 3 each | 512 by 384 | The leading edge stays at x = 500 on the y = 192 axis. Mirror for leftward travel. |
| `beam_light`, `beam_dark` | 2 each | 512 by 128 | Centre on y = 64. Repeat the full width along x. Alternate frames across the whole beam together. |
| `lotus` | 3 | 512 by 512 | Keep the bottom centre fixed as the sweep rises and the petals disperse. |
| `sigil`, `crown`, `sun`, `guard` | 2 each | 512 by 512 | Centre at (256, 256). The second frame flashes. |
| `planet` | 3 | 512 by 512 | Centre the sphere, split and debris on (256, 256). |
| `spark_light`, `spark_dark`, `shock` | 3 each | 512 by 512 | Keep (256, 256) at the impact as the burst expands. |
| `veil`, `abyss` | 2 each | 512 by 512 | Centre the burst at (256, 256), then scatter the petals or shards. |

## Screens

| Source | Use |
| --- | --- |
| `raw/screens/title.png` | Title, square crop at (176, 368), 886 pixels |
| `raw/screens/p_hana.png`, `p_kaiden.png` | Select busts, keyed on magenta |
| `raw/screens/cutin_hana.png`, `cutin_kaiden.png` | Super cut-ins, stored at 350 by 116, drawn at 466 by 155 |
| `posters/poster_versus.png` | VS screen, square crop at (366, 0), 941 pixels |
| `posters/poster_hana.png`, `poster_kaiden.png` | Win screens |
| `raw/intro/shot_01.png` … `shot_10.png` | Attract intro and ending backdrops, 1664 by 936 |

Full-screen paintings, the win posters and the intro shots are palette PNGs with `packingFormat="png"`, loaded only on their own screen. Each intro shot is a 16:9 painting the watch pans across through a moving square window. `tools/intro.ts` sets each shot's start and end window and duration. The round calls and move names are trimmed to their lettering. FIGHT and K.O. stay in graphics memory during a fight so a KO doesn't decode a resource. The others load when shown.

The whole game stays under 2,000,000 bytes of graphics pool on every screen, below the 2.1 MB the watch has proven. `bun tools/evidence.ts memory` fails the run if a screen goes over (`POOL_LIMIT` in `tools/memory.ts`). The release build's peak, through both fighters' story and move scripts, is 1,892,948 bytes on the battle cut-in. The other fight screens peak at 1,801,212 (live), 1,792,738 (versus), 1,728,158 (round call) and 1,719,772 (round end). The per-screen numbers are in [`docs/evidence/memory.json`](../docs/evidence/memory.json).
