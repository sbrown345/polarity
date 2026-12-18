# Polarity Audio Listening Review 2 (A/B Comparison)

## Audio Input Verification

I can listen to the audio and video files directly. As a concrete verification on the updated renders:
- In [title.mp3](../media/music/title.mp3) (`1:56`), I hear the steel-hatch knocks and sparse electric-piano/bell figure (`0:00–0:27`), a new snare/tom pickup roll (`0:28–0:29`), the thickened octave-doubled brass motif with fuller kick/snare body and hi-hat shimmer (`0:29–0:57`), a second drum turnaround (`0:57–0:58`), Hana's fifth-leaping flute and bright synth/guitar over fast eighth-note bass (`0:58–1:27`), Kaiden's descending minor guitar and low strings over half-time snare (`1:27–1:54`), and the full ensemble dropping out at `1:54–1:56` to leave ringing bells and harp across the loop tail.
- In [intro.mp4](../media/intro.mp4) (`0:41`), I hear the opening three lines (`0:01–0:09`), the widened rest (`0:09–0:12`), *"How else could you hear a stranger knock, and wonder whether to answer?"* delivered as a single continuous question across the `0:14–0:15` visual cut (`0:12–0:16`), and the brass/drum surge at `0:29` ducking sharply under *"Hear it again."* (`0:33–0:34`) and *"The harvest is upon you."* (`0:38–0:40`).

---

## Executive Scorecard (Target: 8+ Everywhere)

| Item | Old | New | Status | Hits 8+? |
| --- | ---: | ---: | --- | --- |
| [title.mp3](../media/music/title.mp3) — *The Hall of the Harvest* | 6 | **7** | Improved | No |
| [hana.mp3](../media/music/hana.mp3) — *The Open Hand* | 7 | **8** | Improved | **Yes** |
| [kaiden.mp3](../media/music/kaiden.mp3) — *Keys to an Empty Building* | 6 | **7** | Improved | No |
| [final.mp3](../media/music/final.mp3) — *The Inner Light* | 7 | **8** | Improved | **Yes** |
| [ending.mp3](../media/music/ending.mp3) — *The Other Side of the Door* | 7 | **8** | Improved | **Yes** |
| Combat SFX ([sfx-combat.wav](../out/audio/sfx-combat.wav)) | 7 | **8** | Improved | **Yes** |
| Motion SFX ([sfx-motion.wav](../out/audio/sfx-motion.wav)) | 6 | **7** | Improved | No |
| Hana SFX ([sfx-hana.wav](../out/audio/sfx-hana.wav)) | 7 | **8** | Improved | **Yes** |
| Kaiden SFX ([sfx-kaiden.wav](../out/audio/sfx-kaiden.wav)) | 7 | **8** | Improved | **Yes** |
| Super SFX ([sfx-super.wav](../out/audio/sfx-super.wav)) | 8 | **9** | Improved | **Yes** |
| Round SFX ([sfx-round.wav](../out/audio/sfx-round.wav)) | 7 | **8** | Improved | **Yes** |
| Menu SFX ([sfx-menu.wav](../out/audio/sfx-menu.wav)) | 8 | **8** | Slightly improved | **Yes** |
| Announcer ([sfx-voice.wav](../out/audio/sfx-voice.wav)) | 6 | **5** | **Got worse overall** | No |
| Intro Narration ([intro.mp4](../media/intro.mp4)) | 6 | **7** | Improved | No |

**Bottom line:** Every non-vocal SFX group except Motion (`7`) now clears `8+`, and three of the five music tracks (`hana`, `final`, `ending`) now hit `8`. The remaining blockers are the **combat announcer** (`5/10` — speaker 64 lost baritone authority, `call_ko.wav` has an awkward splice, and `call_kaiden_wins.wav` clips `"Kaiden"` into *"Kiddn"*), **over-aggressive ducking on `intro.mp4`** (`7/10`), and lingering **GeneralUser GS stiffness** in `title.mp3` and `kaiden.mp3` (`7/10`).

---

## 1. Soundtrack A/B Review

### [title.mp3](../media/music/title.mp3) — *The Hall of the Harvest* — **7/10** (was **6/10**)
- **What improved:**
  - The octave-lower horn doubling and `2.1 kHz` midrange cut (`0:29–0:57`, `1:42–1:54`) gave the brass real chest weight and took away the boxy nasal honk from v1.
  - The snare body (`191 Hz`), hi-hat/ride overtones, and 1-bar snare/tom pickups into `0:29` (`0:28–0:29`) and `0:58` (`0:57–0:58`) glue the kit to the arrangement instead of sounding like a flat metronome layer.
  - Dropping the ensemble in the last bar (`1:54–1:56`) so bells and harp sustain across the loop point cleanly solved the abrupt `1:56 -> 0:00` cliff.
- **What got worse:** Nothing.
- **Remaining fixes (with timestamps):**
  1. **`0:58–1:27` (Hana section):** The GM flute and guitar/synth counter-line still feel slightly quantized and stiff; dip ~`2 dB` around `2.5–3.5 kHz` on the chord backing and add subtle stereo/expression phrasing on the flute (`0:58–1:12`).
  2. **`0:29–0:57` & `1:42–1:54`:** Push CC11 swells harder into the 4-bar brass peaks (`0:35`, `0:42`, `0:49`, `1:48`) so sustained brass chords breathe dynamically rather than holding flat.
  3. **`1:27–1:54` (Kaiden section):** Give the low strings/guitar a bit more sub weight (`50–80 Hz`) and snare room depth so the dark turn feels heavier after Hana's bright section.

### [hana.mp3](../media/music/hana.mp3) — *The Open Hand* — **8/10** (was **7/10**)
- **What improved:**
  - The `71 Hz` kick + `3 kHz` beater click and kick-triggered bass ducking (`0:12–0:59`, `1:23–1:58`) gave the 162 BPM rhythm genuine low-end chest punch.
  - Doubling the quieter GM overdrive guitar with a stereo phase-modulated synth lead and dipping `3.5 kHz` on piano/harp (`0:24–0:59`, `1:23–1:58`) removed the plasticky glare and widened the chorus cleanly.
  - The 2-bar rising drum build and noise swell (`1:11–1:23`) into the `1:23` crash makes the second-wind return hit properly.
- **What got worse:** Nothing.
- **Remaining fixes (optional polish above 8):**
  1. **`0:00–0:24`:** Add a touch more hall bloom on the solo opening flute (`0:00–0:12`) so the bare GM flute sample sounds less dry before the beat enters.
  2. **`1:20–1:23`:** Ramp velocity slightly harder on the final-bar snare/tom fill into the `1:23` crash.

### [kaiden.mp3](../media/music/kaiden.mp3) — *Keys to an Empty Building* — **7/10** (was **6/10**)
- **What improved:**
  - The `120 Hz` high-pass and `2.8 dB` cut at `300 Hz` cleared the low-mid mud, and the `49–82 Hz` sub-sine under the bass (`0:27–0:55`, `1:22–1:51`) finally gives Kaiden real magnetic gravity.
  - Double-kick 4-bar turnarounds (`0:33`, `0:40`, `0:47`, `1:28`, `1:35`, `1:42`) and the `230 ms` snare room tail break up the stiff drum march from v1.
  - CC11 bow swells on the held breakdown strings (`0:55–1:22`) replace the flat keyboard-pad feel with real phrasing.
- **What got worse:** Nothing.
- **Remaining fixes (with timestamps):**
  1. **`0:27–0:55` & `1:22–1:51`:** While the muted attacks got sharper, the **held GM distorted guitar riff still sounds unmistakably like a boxy SoundFont guitar**. Double or replace the sustained riff notes with a darker saturated synth/amp-modeled layer (`800 Hz–2.5 kHz` grit) so the main hook hits as hard as the sub-bass.
  2. **`1:19–1:22`:** Add a 1-bar reverse-cymbal / low-tom turnaround into `1:22` so the heavy riff doesn't drop back in abruptly after the quiet breakdown.
  3. **`0:00–0:27`:** Lightly vary the staccato piano velocities in the intro so the opening pulse breathes a bit more before `0:27`.

### [final.mp3](../media/music/final.mp3) — *The Inner Light* — **8/10** (was **7/10**)
- **What improved:**
  - Panning Hana's violin/flute/synth 19% left and Kaiden's horn/cello/brass 19% right (`0:33–1:40`) plus dipping `2.15 kHz` in the accompaniment immediately separated the dueling melodies.
  - Cutting `4 kHz` and adding hall send on the solo violin (`0:33–0:56`) smoothed out its wiry edge.
  - Section crashes (`0:33`, `0:56`, `1:18`), the tom run into `1:40`, and backing off compressor/limiter drive during the D-major climax (`1:40–2:03`) let the modulation open up and soar dynamically.
- **What got worse:** Nothing.
- **Remaining fixes (optional polish above 8):**
  1. **`0:00–0:33` & `1:18–1:40`:** Slightly soften hi-hat offbeat velocity uniformity so the 172 BPM top-end feels less machine-gun crisp over two minutes.
  2. **`0:56–1:18`:** Give Kaiden's right-channel cello slightly more low-mid bow bite (`250–400 Hz`) to match the clarity of Hana's left-channel flute.

### [ending.mp3](../media/music/ending.mp3) — *The Other Side of the Door* — **8/10** (was **7/10**)
- **What improved:**
  - The `16 ms` phrase rubato curve, softer inner chord notes, and overlapping sustain pedal (`0:00–0:46`) noticeably humanized the solo piano.
  - CC11 bow swells on the cello (`0:23–0:46`) and violin/cello (`1:09–1:48`) softened the rigid GM bow attacks.
  - Extending the closing harp chord into a warm 4-second hall tail (`1:48–1:58`) gives the ending genuine closure.
- **What got worse:** Nothing.
- **Remaining fixes (optional polish above 8):**
  1. **`0:46–1:09` & `1:09–1:48`:** Taper expression slightly on long held flute (`0:55`, `1:03`) and violin (`1:18`, `1:32`) notes so the fixed GeneralUser vibrato doesn't linger stiffly.

---

## 2. Sound Effects A/B Review

### Combat — [sfx-combat.wav](../out/audio/sfx-combat.wav) — **8/10** (was **7/10**)
- **What improved:**
  - [block.wav](../audio/sfx/block.wav) was completely transformed: shortening the bell (`218 -> 110 ms`), tightening the pitch drop (`420 -> 210 Hz` in `55 ms`), and adding the `2.5–6 kHz` metallic scrape eliminated the hollow "tin lid" clunk. It now snaps like an anime guard spark.
  - [hit_medium.wav](../audio/sfx/hit_medium.wav) gained real body from the `130 -> 55 Hz` chest thump and `15 ms` slap transient; it bridges `hit_light` and `hit_heavy` convincingly.
- **What got worse:** Nothing.
- **Remaining fixes:** None required for `8` (optional: shave ~15 ms off the tail of [block.wav](../audio/sfx/block.wav) at `0:00.08–0:00.12` if an even drier guard parry is desired).

### Motion — [sfx-motion.wav](../out/audio/sfx-motion.wav) — **7/10** (was **6/10**)
- **What improved:**
  - [land.wav](../audio/sfx/land.wav) is far sharper and cleaner — the `16 ms` boot tap (`1.2–3.5 kHz`) at `t=0` and trimmed tail cured the muffled cardboard-box thud.
  - [whiff_heavy.wav](../audio/sfx/whiff_heavy.wav) dropped its misleading pitched impact thud and now reads purely as air movement.
- **What got worse:** Nothing got worse, though [whiff_heavy.wav](../audio/sfx/whiff_heavy.wav) has a slightly narrow, whistle-like bandpass resonance around its `1400 Hz` peak (`0:00.05–0:00.15`), and [land.wav](../audio/sfx/land.wav) leans slightly light/clicky in isolation.
- **Remaining fixes:**
  1. **`0:00.05–0:00.15` in [whiff_heavy.wav](../audio/sfx/whiff_heavy.wav):** Widen the bandpass filter Q and blend a touch more low-mid air (`250–500 Hz`) so it sounds like a broad heavy swing rather than a resonant filter sweep.
  2. **`0:00.02–0:00.10` in [land.wav](../audio/sfx/land.wav):** Add a slight boost to the `80–120 Hz` body behind the `16 ms` boot tap so landing feels grounded rather than just a heel click.

### Hana — [sfx-hana.wav](../out/audio/sfx-hana.wav) — **8/10** (was **7/10**)
- **What improved:**
  - [heart_cast.wav](../audio/sfx/heart_cast.wav) no longer sounds like a menu confirm chime attached to a whoosh: compressing the bell spacing (`41 -> 20 ms`) and adding the `587 Hz` saturated rising pulse fuses it into a cohesive beam launch.
  - [veil_step.wav](../audio/sfx/veil_step.wav) integrates its harmonic shimmer directly into the `104–268 ms` return sweep with a crisp `10 ms` crest snap, eliminating the detached trailing bells.
- **What got worse:** Nothing.
- **Remaining fixes:** Optional polish — raise the rising beam pulse ~`1.5 dB` relative to the opening sparkle in [heart_cast.wav](../audio/sfx/heart_cast.wav) (`0:00.00–0:00.10`) for extra projectile force.

### Kaiden — [sfx-kaiden.wav](../out/audio/sfx-kaiden.wav) — **8/10** (was **7/10**)
- **What improved:**
  - [iron_will.wav](../audio/sfx/iron_will.wav) improved dramatically: replacing the 3-note cookware/xylophone rattle with two low magnetic locks (`MIDI 57, 50` at `0` and `65 ms`) plus the `120 -> 52 Hz` saturated drop makes it sound like heavy dark armor engaging.
  - [gravity_sigil.wav](../audio/sfx/gravity_sigil.wav) now tightens physically into the `316 ms` slam thanks to the falling FM pitch and `180 -> 950 Hz` resonant low-pass sweep.
- **What got worse:** Nothing.
- **Remaining fixes:** None required to hold `8`.

### Super — [sfx-super.wav](../out/audio/sfx-super.wav) — **9/10** (was **8/10**)
- **What improved:**
  - [super_charge.wav](../audio/sfx/super_charge.wav) is a huge upgrade: replacing the 9 goofy discrete coin-like bell steps with a continuous rising fifth/octave sweep and sharp `20 ms` lock-in click makes the super startup feel genuinely intense.
  - [logos_bloom.wav](../audio/sfx/logos_bloom.wav) sounds cleaner and more luminous in its choral bloom after cutting the 5th harmonic (`0.32 -> 0.14`).
- **What got worse:** Nothing.
- **Remaining fixes:** None.

### Round — [sfx-round.wav](../out/audio/sfx-round.wav) — **8/10** (was **7/10**)
- **What improved:**
  - [meter_full.wav](../audio/sfx/meter_full.wav) now clearly signals "super gauge ignited" thanks to the `60 ms` electric spark transient at `t=0` and tighter `28 ms` chime spacing.
  - [round_open.wav](../audio/sfx/round_open.wav) gained sharp anime steel clash impact at `84 ms`.
- **What got worse:** Nothing.
- **Remaining fixes:** None required for `8`.

### Menu — [sfx-menu.wav](../out/audio/sfx-menu.wav) — **8/10** (was **8/10**)
- **What improved:**
  - [menu_select.wav](../audio/sfx/menu_select.wav) gained subtle tactile weight from the `45 ms` `180 -> 90 Hz` low-mid thump, and [menu_back.wav](../audio/sfx/menu_back.wav) feels crisper with its `25 ms` air brush and shortened `70 ms` second note.
- **What got worse:** Nothing.
- **Remaining fixes:** None required for `8`.

---

## 3. Voice / Announcer A/B Review

### [sfx-voice.wav](../out/audio/sfx-voice.wav) — **5/10** (was **6/10**)
- **What improved:**
  - Consonants are noticeably cleaner and less muffled/throaty across the board (`-1.5` semitones + `+3 dB` at `5 kHz` vs. the old raw `19300 -> 16000` sample-rate pitch-down).
  - Removing the stamped `t=0` `s.drop` thud from round/win/perfect calls cleaned up [call_round_one.wav](../audio/sfx/call_round_one.wav), [call_round_two.wav](../audio/sfx/call_round_two.wav), [call_final_round.wav](../audio/sfx/call_final_round.wav), [call_perfect.wav](../audio/sfx/call_perfect.wav), [call_hana_wins.wav](../audio/sfx/call_hana_wins.wav), and [call_kaiden_wins.wav](../audio/sfx/call_kaiden_wins.wav).
  - [call_fight.wav](../audio/sfx/call_fight.wav) is punchier and crisper than v1.
- **What got worse (candid assessment):**
  - **Loss of vocal authority:** Picking LibriTTS-R speaker 64 by `80 Hz–1.2 kHz` RMS traded away the old speaker's deep baritone weight for a **lighter, polite, conversational reader voice**. On [call_round_one.wav](../audio/sfx/call_round_one.wav) and [call_round_two.wav](../audio/sfx/call_round_two.wav), the light upward/conversational cadence sounds more like a pleasant GPS/audiobook voice than a fighting-game referee.
  - **[call_ko.wav](../audio/sfx/call_ko.wav) sounds disjointed:** Stitching two separate takes (*"Kay"* at `0:00–0:26`, gap, then a flat drawn-out *"Oh"* at `0:30–0:85`) created an audible splice break, and the second syllable still sounds calm and neutral rather than shouted — it actually reads more awkwardly than v1's single flat *"K.O."*
  - **[call_kaiden_wins.wav](../audio/sfx/call_kaiden_wins.wav) mispronounces `"Kaiden"`:** Even with `"Kayden wins!"`, speaker 64 clips the first syllable into **"Kiddn wins"** (`0:00–0:35`), which is worse than v1's slower `"Kay-den wins"`.
  - [call_perfect.wav](../audio/sfx/call_perfect.wav) (`0:00–0:55`) and [call_hana_wins.wav](../audio/sfx/call_hana_wins.wav) remain completely calm/matter-of-fact with zero victory hype.
- **Remaining fixes (with timestamps):**
  1. **Replace speaker 64 (listen by ear, not RMS):** Audition genuinely deep, resonant baritone voices — or return to the v1 speaker with formant-preserving pitch/EQ (`-1.5` to `-2` semitones + `5 kHz` presence) so consonants stay clean without losing weight.
  2. **Fix [call_ko.wav](../audio/sfx/call_ko.wav) (`0:00–0:85`):** Stop stitching two mismatched clips across a dead gap. Generate `"K.O.!"` as one phrase (or tightly crossfade at `~0:22` with matching pitch/timbre) and test takes specifically for shouted intensity.
  3. **Fix [call_kaiden_wins.wav](../audio/sfx/call_kaiden_wins.wav) (`0:00–0:35`):** Force clean `"KAY-den"` pronunciation (Piper phoneme input or phonetic spelling tested by ear) so it never collapses to *"Kiddn"*.
  4. **Reality check on `8+`:** LibriTTS-R is an audiobook dataset of neutral speech. Even with the best speaker and clean splicing, neutral audiobook TTS rarely exceeds ~`6.5–7/10` for *"K.O.!"* and *"FIGHT!"* in an anime fighter; reaching a true `8+` likely requires an expressive voice model or real human/acted announcer takes.

---

## 4. Intro Narration A/B Review

### [intro.mp4](../media/intro.mp4) — **7/10** (was **6/10**)
- **What improved:**
  - **The split question is completely fixed (`0:12–0:16`):** *"How else could you hear a stranger knock, and wonder whether to answer?"* now flows naturally across the `0:14–0:15` visual cut without dropping awkwardly after *"knock"*.
  - **Dramatic pacing improved:** Extending the rest after *"You asked to forget."* (`0:09–0:12`) and shifting *"Hear it again."* to `0:33` lets the visual transitions breathe properly.
  - **Intelligibility over the climax is solved (`0:33–0:40`):** Thanks to the `350 Hz` de-box, `5 kHz` air shelf, and music ducking, both *"Hear it again."* (`0:33–0:34`) and *"The harvest is upon you."* (`0:38–0:40`) are completely clear over the brass and drums.
- **What got worse:**
  - **Over-aggressive ducking creates obvious volume pumping (`0:01–0:40`, worst at `0:33–0:40`):** Applying `-8 dB` broadband + `-5 dB` mid cut (`-13 dB` total in `300 Hz–3 kHz`) during the quiet intro, and `-11 dB` broadband + `-7 dB` mid cut (`-18 dB` total in the mids!) during the final lines, noticeably **sucks the floor out of the music** at `0:33–0:35` and `0:37–0:40` and swells the brass awkwardly back up afterward.
- **Remaining fixes (with timestamps):**
  1. **`0:01–0:28` & `0:32–0:40`:** Back off the ducking roughly by half — around `-3.5 to -4 dB` broadband + `-3 to -4 dB` dynamic EQ cut (`400 Hz–2.5 kHz`) with a slightly gentler `300 ms` attack and `500 ms` release — so the voice stays crisp while `title.mp3`'s brass climax still feels huge underneath.
  2. **`0:01–0:27`:** The voice still carries mild audiobook-TTS uniformity on the declarative sentences (*"We greet you..."*, *"One of you opened the door."*), though its calm ceremonial tone fits the Law of One narration far better than speaker 64 fits combat calls.

---

## Ranked List: What Still Stops Polarity Audio Reaching 8+ Everywhere

1. **Combat Announcer Voice & Splicing ([sfx-voice.wav](../out/audio/sfx-voice.wav), `5/10`):** Biggest single gap and the only item that regressed. Speaker 64 sounds light/conversational rather than authoritative, [call_ko.wav](../audio/sfx/call_ko.wav) has an audible two-take splice with a flat *"OH!"*, and [call_kaiden_wins.wav](../audio/sfx/call_kaiden_wins.wav) clips `"Kaiden"` to *"Kiddn"*. Needs an ear-selected deep voice (or expressive/acted takes if `8+` hype is required), continuous `"K.O.!"` delivery, and fixed `"Kaiden"` phonemes.
2. **Intro Narration Music-Ducking Pumping ([intro.mp4](../media/intro.mp4), `7/10`):** Deep `-11 dB` + `-7 dB` cuts make the `0:33–0:40` title-card brass drop into a noticeable hole and pump back up. Halving the ducking depth with smoother release will push `intro.mp4` straight to `8`.
3. **Boxy GM Distortion Guitar & Missing Return Build in [kaiden.mp3](../media/music/kaiden.mp3) (`7/10`):** Sub-bass and room drums fixed the low end, but the sustained GM distorted guitar notes (`0:27–0:55`, `1:22–1:51`) still sound synthetic, and `1:22` needs a 1-bar turnaround pickup.
4. **GM Synth/Brass Expression & Stiff Phrasing in [title.mp3](../media/music/title.mp3) (`7/10`):** Needs softer/de-harshed backing in `0:58–1:27`, stronger CC11 swells on held brass (`0:29–0:57`, `1:42–1:54`), and slightly heavier low-end weight in Kaiden's `1:27–1:54` passage.
5. **Narrow Filter Sweep & Light Landing Weight in Motion SFX ([sfx-motion.wav](../out/audio/sfx-motion.wav), `7/10`):** Broaden the bandpass Q in [whiff_heavy.wav](../audio/sfx/whiff_heavy.wav) and add a touch more `80–120 Hz` weight behind [land.wav](../audio/sfx/land.wav)'s sharp `16 ms` boot tap.
