# Polarity

A Garmin Connect IQ watch app, built and checked with mj (monkeyjump), a headless watch simulator. Before changing it, read the monkeyjump skill: `skills/monkeyjump/SKILL.md` in the folder `mj version` prints.

- Debug build: `mj build .`. Release build: `mj build . --release` (uses `release.jungle`, writes `bin/release/Polarity.prg`).
- Run and look: `mj run . "wait 1s; press enter; wait 500ms; shot out/after.png; expect view.mPresses == 1"`.
- Time it: `mj perf bin/release/Polarity.prg "wait 1s; press enter; wait 1s" --budget 33.3`. Keep a gain with `mj perf-suite perf.json --write`.
- Diagnostics (`println`, counters) go inside `if (DIAGNOSTICS)`, which the release build compiles out.

## This repo

- Set `MJ` to your [monkeyjump](https://github.com/sbrown345/monkeyjump) checkout (default `../monkeyjump`), or put `mj` on PATH. Read its skill (`skills/monkeyjump/SKILL.md`) and `WATCH-PERF.md` before writing Monkey C.
- CONCEPT.md is the director's brief. STORY.md, ART.md and AUDIO.md hold the details.
- Use Bun, not Node. Node isn't installed.
- Commit each verified unit. Land finished work on `main`.
- Generated art: raw images in `art/raw/` (committed), built assets in `resources/` or `gen/` from a script in `tools/`. Big media (video, MP3s) go in `media/`.
- Never tell anyone to hold LIGHT on the watch: on the fenix 9 Pro a long hold starts an SOS.
