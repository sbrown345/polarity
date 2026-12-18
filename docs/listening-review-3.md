# Polarity Audio Listening Review 3 (Announcer Audition & Round-3 Rescore)

## Audio Input Verification

I can listen to the audio and video files directly. Concrete verification on the round-3 renders:
- In [announcer-chatter.wav](../out/audio/announcer-chatter.wav) (`14.33s`), I hear a truncated `"Fuh-"` missing its final `-t` (`0.00–0.52s`), an energetic `"Round one!"` (`1.52–2.32s`), a literal letter-by-letter `"Round T-W-O"` (`3.32–4.14s`), a heavily time-stretched `"Final round"` (`5.14–5.94s`), hallucinated gibberish (`"Hi, Zeke-ee-oh!"`) where `"K.O."` should be (`6.94–8.10s`), an explosive anime-style `"PERFECT!"` (`9.10–9.88s`), a dramatic `"Hana... WINS!"` (`10.92–12.18s`), and `"Koaden/Kyew-den wins"` (`13.20–14.30s`).
- In [kaiden.mp3](../media/music/kaiden.mp3) (`1:51`), I hear the velocity-varied staccato piano intro (`0:00–0:27`), the gritty saturated synth doubling the sustained riff over sub-bass (`0:27–0:55`), the bowed string breakdown (`0:55–1:19`), the new reverse-cymbal and low-tom turnaround (`1:19–1:22`), and the heavy riff dropping back in (`1:22–1:51`).
- In [intro.mp4](../media/intro.mp4) (`0:41`), the eased music ducking holds the backing level smoothly under the opening lines (`0:01–0:28`) and keeps the brass/drums full underneath `"Hear it again."` (`0:33–0:34`) and `"The harvest is upon you."` (`0:38–0:40`) without the pumping hole from review 2.

---

## Executive Scorecard (Target: 8+ Everywhere)

| Item | Review 2 | Review 3 | Hits 8+? | Notes |
| --- | ---: | ---: | --- | --- |
| [title.mp3](../media/music/title.mp3) — *The Hall of the Harvest* | 7 | **8** | **Yes** | Brass CC11 swells, cleaner `0:58–1:27` flute/chords, heavier `1:27–1:54` turn |
| [hana.mp3](../media/music/hana.mp3) — *The Open Hand* | 8 | **8** | **Yes** | Spot-checked; no regression |
| [kaiden.mp3](../media/music/kaiden.mp3) — *Keys to an Empty Building* | 7 | **8** | **Yes** | Saturated synth hook fixes boxy GM guitar; `1:19–1:22` turnaround hits cleanly |
| [final.mp3](../media/music/final.mp3) — *The Inner Light* | 8 | **8** | **Yes** | Spot-checked; no regression |
| [ending.mp3](../media/music/ending.mp3) — *The Other Side of the Door* | 8 | **8** | **Yes** | Spot-checked; no regression |
| Combat SFX ([sfx-combat.wav](../out/audio/sfx-combat.wav)) | 8 | **8** | **Yes** | Unchanged since review 2 |
| Motion SFX ([sfx-motion.wav](../out/audio/sfx-motion.wav)) | 7 | **8** | **Yes** | Broad `whiff_heavy` air sweep; grounded `land` low-end body |
| Hana SFX ([sfx-hana.wav](../out/audio/sfx-hana.wav)) | 8 | **8** | **Yes** | Unchanged since review 2 |
| Kaiden SFX ([sfx-kaiden.wav](../out/audio/sfx-kaiden.wav)) | 8 | **8** | **Yes** | Unchanged since review 2 |
| Super SFX ([sfx-super.wav](../out/audio/sfx-super.wav)) | 9 | **9** | **Yes** | Unchanged since review 2 |
| Round SFX ([sfx-round.wav](../out/audio/sfx-round.wav)) | 8 | **8** | **Yes** | Unchanged since review 2 |
| Menu SFX ([sfx-menu.wav](../out/audio/sfx-menu.wav)) | 8 | **8** | **Yes** | Unchanged since review 2 |
| Intro Narration ([intro.mp4](../media/intro.mp4)) | 7 | **8** | **Yes** | `0:33–0:40` ducking pumping resolved; brass climax stays weighty |
| Announcer ([sfx-voice.wav](../out/audio/sfx-voice.wav) / Auditions) | 5 | **7** *(best safe reel: `joe`)* / **4** *(`chatter` reel as-is)* | **No** | Every non-vocal item now clears `8+`; the announcer is the sole remaining blocker below `8` |

---

## 1. Announcer Audition (Main Decision)

Reference baseline: shipped [sfx-voice.wav](../out/audio/sfx-voice.wav) (LibriTTS-R speaker 64, scored **5/10** in review 2 — thin conversational tone, spliced two-take `K.O.`, `"Kiddn wins"`).

Reel call order across all four auditions (`1 s` gaps): `Fight` → `Round one` → `Round two` → `Final round` → `K.O.` → `Perfect` → `Hana wins` → `Kaiden wins`.

### Candidate Reviews

#### A. [announcer-original.wav](../out/audio/announcer-original.wav) (LibriTTS-R speaker 2) — **6.5 / 10** (rounds to **7/10**)
- **Authority, hype, watch clarity:** Warm, deep baritone that restores the chest weight speaker 64 lost, with cleaner consonants than review 1. Still clearly a composed audiobook narrator rather than an arena MC: `Fight` (`0.00–0.68s`) relies on its underlying `t=0` impact thump for punch, while `Perfect` (`8.94–9.66s`) and `Hana wins` (`10.74–11.74s`) sound polite and unexcited.
- **K.O. one continuous shout?** **Continuous phrase, not a shout** (`7.14–7.92s`). No internal splice or dead gap, which fixes speaker 64's biggest failure, but the vocal inflection is calm spoken `"K.O."` rather than an explosive knockout call.
- **"Kaiden" pronounced `KAY-den`?** **Yes** (`12.76–13.86s` — clean `"KAY-den wins"`).
- **Artefacts (timestamps):** `Final round` (`5.34–6.12s`) sounds slightly hurried/clipped at the `-d` from `atempo` squeezing to `510 ms`; faint tail tick around `9.68–9.70s` after `Perfect`.

#### B. [announcer-joe.wav](../out/audio/announcer-joe.wav) (Piper `en_US-joe-medium`) — **7 / 10**
- **Authority, hype, watch clarity:** Cleanest, most consistent voice of the four reels. Smooth lower-mid baritone with crisp articulation that reads effortlessly on a tiny watch speaker (`Fight` `0.00–0.62s`, `Round one` `1.64–2.42s`, `Round two` `3.44–4.24s`, `Final round` `5.26–6.06s`, `Hana wins` `10.46–11.44s`). Still lacks genuine arcade shouting intensity on `Fight`, `K.O.`, and `Perfect` (`8.72–9.40s`) — it sounds like a serious broadcast narrator rather than a hyped KOF referee.
- **K.O. one continuous shout?** **Continuous firm call, not a true shout** (`7.06–7.70s`). Smooth, unbroken `"K.O."` with zero splice, firmer than `original`, though still controlled rather than screamed.
- **"Kaiden" pronounced `KAY-den`?** **Yes** (`12.44–13.52s` — clean, well-spaced `"KAY-den wins"` via explicit IPA).
- **Artefacts (timestamps):** Almost none. Minor synthetic Piper upper-mid sheen on `+3 dB @ 5 kHz` sibilants (`Perfect` `9.15–9.30s`, `Hana wins` `11.10–11.35s`, `Kaiden wins` `13.20–13.45s`), and `Fight` (`0.00–0.62s`) ends slightly abruptly. Commercial-safe (**CC0**).

#### C. [announcer-ryan.wav](../out/audio/announcer-ryan.wav) (Piper `en_US-ryan-high`) — **7 / 10** *(raw voice quality 7.5, docked for two misspoken calls + NC license)*
- **Authority, hype, watch clarity:** Highest clarity and sharpest consonant bite of the Piper voices. `Fight` (`0.00–0.54s`), `Round one` (`1.56–2.34s`), `Final round` (`5.16–5.96s`), `Hana wins` (`10.62–11.58s`), and `Kaiden wins` (`12.60–13.82s`) sound commanding and will cut through best on a small watch speaker. Still restrained on `Perfect` and `K.O.` compared to an acted voice.
- **K.O. one continuous shout?** **Continuous stern call, moderate shout** (`6.96–7.78s`). Unbroken `"K.O."` with more forward urgency than `original` and `joe`, though still short of real anime-fighter overdrive.
- **"Kaiden" pronounced `KAY-den`?** **Yes** (`12.60–13.82s` — crispest `"KAY-den wins"` in the audition).
- **Artefacts (timestamps) & licensing:**
  - **`3.36–4.14s` (`Round two`):** Distinct extra `-s` on `"Round"` — literally says **"Rounds two"** (present in [ryan-round_two-dry.wav](../out/audio/ryan-round_two-dry.wav)).
  - **`8.78–9.56s` (`Perfect`):** Stray trailing `-s` after `t` — sounds like **"Perfects"** (present in [ryan-perfect-dry.wav](../out/audio/ryan-perfect-dry.wav)).
  - **`5.16–5.96s` (`Final round`):** Slight `atempo` hurry on `"final"`.
  - **License caveat:** `ryan-high` is **CC BY-NC-SA 4.0 (noncommercial)** per [AUDIO.md](../AUDIO.md).

#### D. [announcer-chatter.wav](../out/audio/announcer-chatter.wav) (Chatterbox, `exaggeration=0.95`) — **4 / 10 as the whole reel** *(8.5–9/10 on the takes that didn't break)*
- **Authority, hype, watch clarity:** The **only** model that genuinely delivers King-of-Fighters / anime-fighter adrenaline. `Perfect` (`9.10–9.88s`), `Hana wins` (`10.92–12.18s`), and `Round one` (`1.52–2.32s`) sound like a real hype fighting-game announcer (`8.5–9/10` individually). Unfortunately, `exaggeration=0.95`, all-caps prompt quirks, and `atempo` clamping wrecked half the reel.
- **K.O. one continuous shout?** **Broken in the reel** (`6.94–8.10s`): feeding `"Kay oh!"` caused Chatterbox to hallucinate gibberish (**`"Hi, Zeke-ee-oh!"`**). *Checking the unused alternate raw takes in `out/audio/`: [chatter-ko2.wav](../out/audio/chatter-ko2.wav) (`"KAY-OH!"`) is also gibberish, whereas [chatter-ko3.wav](../out/audio/chatter-ko3.wav) (`"K.O.!"`) actually shouts `"K-O!"` with real hype, albeit with a ~60 ms break between `K` and `O`.*
- **"Kaiden" pronounced `KAY-den`?** **No** (`13.20–14.30s`): sounds like **`"Koaden / Kyew-den wins"`** (matches the low `1487 Hz` F2 measured in [AUDIO.md](../AUDIO.md)).
- **Artefacts (timestamps):**
  - **`0.00–0.52s` (`Fight`):** Final `-t` is cut off completely in both raw [chatter-fight.wav](../out/audio/chatter-fight.wav) and the reel — sounds like an abrupt **`"Fuh-"`**. Unusable.
  - **`3.32–4.14s` (`Round two`):** All-caps `"TWO"` made Chatterbox spell out **`"Round T-W-O"`** (*"tee-double-u-oh"*).
  - **`5.14–5.94s` (`Final round`):** Raw [chatter-final_round.wav](../out/audio/chatter-final_round.wav) (`~1.44s`) is well-acted, but squeezing it to `510 ms` via `atempo` (~2.5×+) turns it into robotic/watery garble (**`"Fwinal rwound"`**).
  - **`10.92–12.18s` (`Hana wins`):** Dramatic pause (`~11.35–11.55s`) between `"Hana"` and `"WINS!"` (actually lands well).

---

### Announcer Verdict & Decision

**Honest state:** None of the four reels clears **8/10 across all eight calls as-is**. Here is the exact decision depending on whether you want a single guaranteed-clean voice today or an `8+` Chatterbox pass:

1. **Best single-voice pick from today's reels (guaranteed clean, 7/10, CC0): `joe` (`selectedVoice = "joe"` in [audio.ts](../tools/audio.ts#L355)).**
   - Install `joe` immediately over speaker `64` (`5 -> 7/10`). It eliminates the spliced `K.O.`, eliminates `"Kiddn"`, has zero mispronounced words (unlike `ryan`'s `"Rounds two"` and `"Perfects"`), works cleanly on a small watch speaker, and is CC0.
2. **Per-call mix from today's verified files (hits ~7.5–8/10, but mixes two distinct vocal timbres):**
   - If you want maximum hype strictly from already-audited takes without generating anything new:
     - `fight`: **`joe`** (`0.00–0.62s`) *(or `ryan` `0.00–0.54s` if noncommercial)*
     - `round_one`: **`chatter`** (`1.52–2.32s`) *(high energy)* — or `joe` (`1.64–2.42s`) for round consistency
     - `round_two`: **`joe`** (`3.44–4.24s`)
     - `final_round`: **raw [chatter-final_round.wav](../out/audio/chatter-final_round.wav)** rendered without `atempo > 1.35` *(or `joe` `5.26–6.06s`)*
     - `ko`: **raw [chatter-ko3.wav](../out/audio/chatter-ko3.wav)** with its ~60 ms internal break tightly crossfaded out *(or `joe` `7.06–7.70s`)*
     - `perfect`: **`chatter`** (`9.10–9.88s` — easily `9/10`)
     - `hana_wins`: **`chatter`** (`10.92–12.18s` — `8.5/10`)
     - `kaiden_wins`: **`joe`** (`12.44–13.52s`) *(or `ryan` `12.60–13.82s` if noncommercial)*
   - **Candid caveat:** `joe` (smooth studio narrator) and `chatter` (raspy stadium shouter) do not sound like the same person back-to-back (`Round two` → `Perfect` → `Kaiden wins`).
3. **Recommended route to a true `8+` single-voice bank (one targeted Chatterbox fix):**
   - **Keep Chatterbox as the single announcer voice**: keep the working takes we already verified (`round_one`, un-squashed `final_round`, tightened `ko3`, `perfect`, `hana_wins`) and regenerate **only the 3 broken texts** at `exaggeration=0.70–0.80`:
     - `round_two`: `"Round two!"` (not all-caps `"TWO!"`)
     - `fight`: `"Fight!"` / `"Fight."` (ensure final `-t` is preserved)
     - `kaiden_wins`: `"Kay-den wins!"` / `"Kaidan wins!"` (verify `"KAY-den"` by ear — because the worker can't hear, give those 3 takes one quick listening check before locking).

### Processing That Will Lift the Winner Further
1. **Stop over-squeezing takes with `atempo` ([audio.ts:427-435](../tools/audio.ts#L427-L435)):** Raise the `final_round` / round limit (or cap `atempo <= 1.35` and re-seed long takes) instead of cramming `1.44s` into `510 ms`. That alone fixes `chatter`'s `Final round` garble and `original`'s hurried tail.
2. **Watch-speaker presence & sibilance control ([audio.ts:437-440](../tools/audio.ts#L437-L440)):** Raise `highpass` from `88 Hz` to `130 Hz` (small watch drivers waste limiter headroom below `120 Hz`), shift the `2.3 kHz` + `5 kHz` boosts to a single focused `2.8–3.5 kHz` (`+3.5 dB`) presence bump plus a gentle roll-off above `6.5 kHz` to tame Piper's metallic `5 kHz` sibilance (`Perfect`, `wins`), and drop pitch shifting to `0` to `-0.5` semitones on `chatter` (and `-1.0` max without `rubberband` on `joe`).
3. **Tighter arcade hall ([audio.ts:440,468](../tools/audio.ts#L440)):** Reduce `hall` from `0.72` to `~0.42–0.48` and dial back `aecho` decay (`0.16|0.10|0.05`) so rapid round calls stay punchy on a watch speaker instead of washing out.
4. **Harder vocal glue:** Push `acompressor` slightly (`threshold=0.05:ratio=5:attack=2:release=55:makeup=4`) and `asoftclip=tanh:param=1.8` so shouted syllables and quiet consonants hit evenly against the combat SFX.

---

## 2. Rescore of Round-3 Fixes & Spot-Checks

### [intro.mp4](../media/intro.mp4) — **8 / 10** *(was 7/10; hits 8+)*
- **What improved:** Easing the music ducking to `-4 dB` broadband + `-3.5 dB` (`400 Hz–2.5 kHz`) with `300 ms` attack / `500 ms` release completely cured the `0:33–0:40` volume pumping. Under `"Hear it again."` (`0:33–0:34`), the brass/drums dip gently while staying huge underneath; under `"The harvest is upon you."` (`0:38–0:40`), the music fades naturally with the sting, and all nine lines remain crisp and intelligible.
- **Remaining notes (optional above 8):** Mild neutral-TTS uniformity on `"We greet you at the close of a cycle."` (`0:01–0:03`) and `"One of you opened the door."` (`0:18–0:20`).

### [kaiden.mp3](../media/music/kaiden.mp3) — **8 / 10** *(was 7/10; hits 8+)*
- **What improved:**
  - **`0:27–0:55` & `1:22–1:51`:** Layering the saturated oscillator (`800 Hz–2.5 kHz` grit) onto the sustained riff and palm-mute attacks transformed the boxy GeneralUser distorted guitar into a genuinely heavy, cohesive dark-fighter hook over the `49–82 Hz` sub-bass.
  - **`1:19–1:22`:** The reverse cymbal and low-tom turnaround into `1:22` gives the second drop real anticipation and punch.
  - **`0:00–0:27`:** Opening piano velocity variation breathes nicely before the beat enters.
- **Remaining notes (optional above 8):** The secondary counter-melody (`0:42–0:55`, `1:36–1:50`) still carries mild GM-synth cleanliness against the gritty main riff.

### [title.mp3](../media/music/title.mp3) — **8 / 10** *(was 7/10; hits 8+)*
- **What improved:**
  - **`0:29–0:57` & `1:42–1:54`:** Stronger CC11 brass/horn swells at `0:35`, `0:42`, `0:49`, and `1:48` give the held brass chords real dynamic lift instead of sitting flat.
  - **`0:58–1:27`:** Cutting `2 dB @ 3 kHz` on the chord backing and shaping two-bar flute phrases keeps Hana's melody clearer and less harsh over the fast bass.
  - **`1:27–1:54`:** The `+3 dB @ 64 Hz` weight and snare room tail give Kaiden's darker section better gravity before the final reprise and `1:54–1:56` bell/harp loop tail.
- **Remaining notes (optional above 8):** The `0:58–1:27` backing arpeggios/chords still sound slightly more quantized/MIDI-stiff than `hana.mp3`, keeping `title.mp3` at a solid `8` rather than `9`.

### Motion SFX — [sfx-motion.wav](../out/audio/sfx-motion.wav) — **8 / 10** *(was 7/10; hits 8+)*
- **What improved:**
  - **[whiff_heavy.wav](../audio/sfx/whiff_heavy.wav) (`0:00.11–0:00.34` in reel):** Widening the `350 → 1400 → 280 Hz` air sweep and blending the falling `490 → 255 Hz` low-mid air layer removed the narrow `1.4 kHz` whistle completely. It now sounds like a broad, heavy swing.
  - **[land.wav](../audio/sfx/land.wav) (`0:00.70–0:00.85` in reel):** Adding the `120 → 84 Hz` body `15 ms` behind the `16 ms` boot tap (`1.2–3.5 kHz`) grounds the landing with realistic weight.

### Spot-Check of Previous 8s ([hana.mp3](../media/music/hana.mp3), [final.mp3](../media/music/final.mp3), [ending.mp3](../media/music/ending.mp3))
- All three remain firmly at **8/10** with zero regressions: `hana.mp3` retains its `71 Hz` kick punch and wide stereo synth chorus; `final.mp3` keeps clean L/R melodic separation (`0:33–1:40`) and open D-major climax (`1:40–2:03`); `ending.mp3` keeps its humanized piano rubato (`0:00–0:46`) and 4-second closing harp hall tail (`1:48–1:58`).

---

## Ranked List: What Still Stops Polarity Audio Reaching 8+ Everywhere

1. **Combat Announcer Voice ([sfx-voice.wav](../out/audio/sfx-voice.wav) currently `5/10`; best clean reel `joe` `7/10`; `chatter` reel `4/10` due to 4 broken takes) — THE ONLY ITEM STILL BELOW 8:**
   - **If shipping a single verified voice immediately (`7/10`):** Swap `64` → `joe` to fix the `K.O.` splice and `"Kiddn"`, accepting calm TTS energy on `Fight`, `K.O.`, and `Perfect`.
   - **To hit `8+` with Chatterbox:** Keep Chatterbox's working `8–9/10` takes (`round_one` `1.52–2.32s`, un-squashed [chatter-final_round.wav](../out/audio/chatter-final_round.wav), crossfaded [chatter-ko3.wav](../out/audio/chatter-ko3.wav), `perfect` `9.10–9.88s`, `hana_wins` `10.92–12.18s`) and fix the 3 broken takes (`fight` cut-off `-t` at `0.00–0.52s`, `"Round T-W-O"` at `3.32–4.14s`, `"Koaden"` at `13.20–14.30s`) with corrected spelling (`"Round two!"`), moderate exaggeration (`0.70–0.80`), and an ear-check — or temporarily plug `joe` into those 3 slots if no extra ear-check is run.
2. *(Below-8 blockers cleared — optional `9/10` polish only):* Soften `0:58–1:27` accompaniment stiffness in [title.mp3](../media/music/title.mp3) and de-emphasize the neutral Piper cadence on `0:01–0:03` / `0:18–0:20` in [intro.mp4](../media/intro.mp4).
