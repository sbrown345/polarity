# Polarity Audio Listening Review

## Audio Input Verification

I can directly listen to audio and video files. As a concrete check:
- In [sfx-menu.wav](../out/audio/sfx-menu.wav) (~1.74 s total), I hear four distinct cues followed by silent air: a dry mechanical tick at `0:00.00–0:00.08` ([tick.wav](../audio/sfx/tick.wav)), a quick high pip at `0:00.08–0:00.16` ([menu_move.wav](../audio/sfx/menu_move.wav)), a bright three-note ascending chime at `0:00.16–0:00.38` ([menu_select.wav](../audio/sfx/menu_select.wav)), a soft two-note descending chime at `0:00.38–0:00.54` ([menu_back.wav](../audio/sfx/menu_back.wav)), and quiet output keepalive through `0:01.74`.
- In [intro.mp4](../media/intro.mp4) (41 s), I hear the steel-hatch knocks and sparse minor electric-piano/bell groove from `0:00–0:29` under eight calm baritone voice lines (*"We greet you at the close of a cycle."* at `0:01–0:03` through *"We have kept the sound of that hour."* at `0:25–0:27`), followed by the brass/drum surge at `0:29` and *"Hear it again."* (`0:33–0:34`) / *"The harvest is upon you."* (`0:38–0:40`).

---

## Executive Summary

- **Music (`6–7/10` across tracks):** Compositionally ambitious and structurally strong — every battle track has real themes, contrasting sections, and character storytelling, and **none of the tracks suffer from droning, detuned "wowow" saw pads or clipping**. What holds the soundtrack back from sounding like a true arcade fighter is **GeneralUser GS SoundFont stiffness and robotic synthesized drums**: uniform note velocities, boxy GM brass/overdrive guitars, and a flat noise-burst snare keep the fast tracks feeling more like clean, well-arranged MIDI than punchy live/arcade production.
- **SFX (`6–8/10` across groups):** Surprisingly strong for pure code synthesis — **hits do not sound like beeps**, Hana and Kaiden have unmistakable sonic identities, and the super finishers ([logos_bloom.wav](../audio/sfx/logos_bloom.wav), [crown.wav](../audio/sfx/crown.wav), [ko_boom.wav](../audio/sfx/ko_boom.wav)) land with real anime weight. The weaker spots are a hollow/toy-like [block.wav](../audio/sfx/block.wav), a muffled [land.wav](../audio/sfx/land.wav), a clattery [iron_will.wav](../audio/sfx/iron_will.wav), and an overly "menu-chime" [heart_cast.wav](../audio/sfx/heart_cast.wav) / [super_charge.wav](../audio/sfx/super_charge.wav).
- **Announcer (`6/10`) & Intro Narration (`6/10`):** Dignified and intelligible rather than silly, avoiding cheap robotic vocoder clichés, but unmistakably TTS-paced. The combat announcer ([sfx-voice.wav](../out/audio/sfx-voice.wav)) sounds too polite on *"K.O.!"* and slightly throaty from raw sample-rate down-pitching; the intro narrator ([intro.mp4](../media/intro.mp4)) loses intelligibility at `0:33` and `0:38` when the brass slams in, and breaks a single two-part question across an artificial downward cadence at `0:11–0:17`.

---

## 1. Soundtrack Review

### [title.mp3](../media/music/title.mp3) — *The Hall of the Harvest* (132 BPM, 1:56) — **6/10**

- **Listening notes:** Opens cleanly (`0:00–0:29`) with the steel-hatch knocks, dry pulse, and electric-piano/bell figure — atmospheric and restrained, with no detuned pad beating. Brass enters at `0:29` with clear dramatic intent, followed by Hana's leaping fifth flute motif (`0:58`) and Kaiden's darker low-string descent (`1:27`). However, the GM brass patch at `0:29` sounds nasal and synthetic, the synthesized noise snare sits stiffly on top of the arrangement like a separate metronome layer, and the loop seam (`1:56 -> 0:00`) drops abruptly from full ensemble back to bare knocks.
- **Mix check:** Clean headroom, no clipping, no muddy sub buildup, no "wowow" beating. Slightly 2D/boxy in the upper-mid brass and guitar (`1.5–3 kHz`) and lacking high-end cymbal air.
- **Top 3 Concrete Fixes:**
  1. **Thicken and humanize the GM brass (`0:29–0:58`, `1:42–1:56`):** Layer a warm octave-lower synth horn/saw underneath the GM brass, automate CC11 expression swells into held notes, and cut ~2–3 dB around `1.8–2.4 kHz` to remove the flat SoundFont honk.
  2. **Give the synthesized drums real kit punch (`0:29–1:56`):** Add a tight `180–210 Hz` body transient and crisp stick snap to the noise snare, add subtle 16th-note ghost velocity variation, and bring up metallic hi-hat/ride shimmer so the 132 BPM rhythm locks into the bassline.
  3. **Bridge section and loop seams (`0:28`, `0:57`, `1:54–1:56`):** Add a 1-bar snare/tom pickup into `0:29` and `0:58`, and let a resonant chime/reverb tail ring across `1:54–1:56` into `0:00` so the loop reset doesn't feel like a sudden cut.

### [hana.mp3](../media/music/hana.mp3) — *The Open Hand* (162 BPM, 1:58) — **7/10**

- **Listening notes:** Genuinely bright, energetic, and faithful to Hana's radiant anime fighting vibe. The opening flute/piano sprint (`0:00–0:24`) and catchy main hook (`0:24–0:59`) have real KOF/arcade momentum, and the drumless breakdown at `0:59–1:11` creates genuine breathing room before the climax (`1:23–1:58`). No detuned pad beating. Its main weakness is **thin, plasticky GM overdrive guitar and crowded upper-mids**: between the bright lead, fast piano arps, and noisy snare at 162 BPM, the mix feels light in the chest and slightly sharp around `3–5 kHz`.
- **Mix check:** No clipping or mud; leans thin below `150 Hz` and slightly fatiguing in `2.5–5 kHz` during dense choruses (`0:24–0:59`, `1:23–1:58`).
- **Top 3 Concrete Fixes:**
  1. **Add low-end punch and groove pump (`0:12–0:59`, `1:23–1:58`):** Boost kick weight around `65–90 Hz` + beater click at `3 kHz`, and apply light kick-triggered ducking (`~1.5–2 dB`) on the fast eighth-note bass so the 162 BPM drive punches instead of blurring.
  2. **De-harsh the lead/arp stack (`0:24–0:59`, `1:23–1:58`):** Dip ~2 dB around `3.5 kHz` on the piano/arp accompaniment and double/replace the thin GM overdrive guitar lead with a warmer, slightly chorus-widened synth lead so the melody cuts cleanly without piercing.
  3. **Heighten the breakdown re-entry (`1:10–1:23`):** The drop at `0:59` works great, but the return feels quantized; add a rising tom/snare fill and crash swell across the two bars before `1:23` for an explosive second-wind climax.

### [kaiden.mp3](../media/music/kaiden.mp3) — *Keys to an Empty Building* (138 BPM, 1:51) — **6/10**

- **Listening notes:** Strongly differentiated from Hana — opens (`0:00–0:27`) with a brooding minor cello/staccato-piano motif that feels hollow, cold, and architectural. The heavy riff drops at `0:27` and pulls back nicely to piano + sustained strings at `0:55–1:22` before returning (`1:22–1:51`). Still no "wowow" beating pad, thankfully. However, for a fighting-game stage theme it feels **too stiff and boxy**: the 138 BPM drum groove marches mechanically, the GM distorted guitar lacks menacing low-end weight, and the held strings at `0:55–1:22` sit flat like a keyboard pad.
- **Mix check:** Mild low-mid congestion (`200–400 Hz`) where piano left hand, low strings, and overdrive guitar stack up (`0:27–0:55`, `1:22–1:51`), combined with a lack of deep sub-bass weight (`45–75 Hz`).
- **Top 3 Concrete Fixes:**
  1. **Clear low-mid boxiness and add sub gravity (`0:27–0:55`, `1:22–1:51`):** High-pass the rhythm guitar and piano around `120 Hz`, carve `2.5–3 dB` around `260–340 Hz`, and layer a clean sub-bass octave underneath the bass (`45–80 Hz`) so Kaiden sounds heavy and magnetic rather than boxy.
  2. **Tighten the GM overdrive guitar & shape the strings (`0:27–0:55`, `0:55–1:22`):** Layer a tight palm-muted synth chug under the GM guitar attacks for bite, and add CC11 bow/expression swells to the sustained strings (`0:55–1:22`) so they breathe dynamically.
  3. **Add syncopation and hall space to the drums (`0:27–0:55`, `1:22–1:51`):** Break up the straight snare pulse with ghost hits, syncopated double-kicks at 4-bar turnarounds, and a darker gated/room tail on the snare to fit the empty-building atmosphere.

### [final.mp3](../media/music/final.mp3) — *The Inner Light* (172 BPM, 2:03) — **7/10**

- **Listening notes:** Compositionally the highlight of the score. Launches at a furious 172 BPM (`0:00–0:33`), pits Hana's violin directly against Kaiden's horn (`0:33–0:56`), contrasts flute over low cello (`0:56–1:18`), escalates through synth vs. brass (`1:18–1:40`), and modulates triumphantly to D major (`1:40–2:03`). No detuned pad drone. What costs it points is **midrange crowding and drum fatigue**: at 172 BPM with both character themes and full ensemble blasting simultaneously, the center `1.5–4 kHz` pocket turns dense and slightly harsh, the GM solo violin (`0:33`) sounds wiry, and the constant quantized snare wears on the ear.
- **Mix check:** No hard clipping, no sub mud, but visibly/audibly dense in the upper-mids (`1:18–2:03`) and heavily flattened by limiting in the D-major climax (`1:40–2:03`).
- **Top 3 Concrete Fixes:**
  1. **Separate the dueling voices in stereo and EQ (`0:33–0:56`, `1:18–1:40`):** Pan Hana's violin/flute ~15–20% left and Kaiden's horn/cello ~15–20% right, and dip background chord stabs by `2–3 dB` in `1.5–3 kHz` so both countermelodies stay clear without clashing.
  2. **Break up the 172 BPM drum grid (`0:00–0:33`, `1:18–2:03`):** Vary snare/hat velocities, add crash accents on every 8-bar section boundary (`0:33`, `0:56`, `1:18`, `1:40`), and build a driving tom fill into `1:40` so the D-major modulation truly detonates.
  3. **Smooth the solo violin (`0:33–0:56`) and ease climax limiting (`1:40–2:03`):** Gently notch the wiry `3.5–4.5 kHz` edge on the GM violin with a touch more hall tail, and back off bus compression/limiting by ~1.5 dB during `1:40–2:03` so the triumphant lift opens up dynamically.

### [ending.mp3](../media/music/ending.mp3) — *The Other Side of the Door* (84 BPM, 1:56) — **7/10**

- **Listening notes:** Warm, sincere, and well-paced. Dropping drums altogether immediately removes the soundtrack's most synthetic element: solo piano (`0:00–0:23`), piano + cello (`0:23–0:46`), flute (`0:46–1:09`), violin + cello resolving in major (`1:09–1:48`), and the closing harp chord (`1:50–1:56`) feel genuinely tender and resolved. The limitation is subtle **sequencer regularity and exposed GM string bow attacks** when everything is quiet and bare.
- **Mix check:** Very clean, balanced, no harshness, no mud, no beating pads.
- **Top 3 Concrete Fixes:**
  1. **Humanize timing and pedaling on the solo piano (`0:00–0:46`):** Introduce subtle rubato (`±10–20 ms` phrase breathing), slightly softer inner-chord note velocities, and overlapping sustain pedal resonance so the opening doesn't read as strictly gridded.
  2. **Shape bow swells on the solo strings (`0:23–0:46`, `1:09–1:48`):** Ramp CC11 expression smoothly into phrase peaks and taper note tails to soften the fixed GM SoundFont bow attack.
  3. **Extend the final harp decay (`1:48–1:56`):** Let the closing harp chord bloom into a longer, warmer hall tail (`3–4 s`) instead of fading out relatively dryly.

---

## 2. Sound Effects Review

### Combat — [sfx-combat.wav](../out/audio/sfx-combat.wav) — **7/10**
- **Character:** Hits genuinely read as punches/impacts, **not beeps**. [hit_light.wav](../audio/sfx/hit_light.wav) is crisp and snappy; [hit_medium.wav](../audio/sfx/hit_medium.wav) has solid mid thud; [hit_heavy.wav](../audio/sfx/hit_heavy.wav) packs a satisfying crack, multi-transient scatter, and heavy low drop.
- **Weakest individual sound:** **[block.wav](../audio/sfx/block.wav)** — the long inharmonic bell partials (`218 ms`) plus low pitch drop (`338 -> 162 Hz`) sound hollow and slightly toy-like ("clunking tin lid") rather than a tight anime guard spark.
  - **Fixes:** Shorten the bell decay from `218 ms` to `~110 ms`, raise and tighten the pitch drop (`420 -> 210 Hz` in `55 ms`), and layer a crisp `0–25 ms` high-passed metallic scrape (`2.5–6 kHz`) at impact.
- **Secondary polish:** **[hit_medium.wav](../audio/sfx/hit_medium.wav)** is a bit dry/boxy between light and heavy — add a tight `130 -> 55 Hz` (`~90 ms`) chest thump and a `15 ms` delayed cloth/skin slap transient.

### Motion — [sfx-motion.wav](../out/audio/sfx-motion.wav) — **6/10**
- **Character:** [dash.wav](../audio/sfx/dash.wav) is sharp and urgent, and [whiff_light.wav](../audio/sfx/whiff_light.wav) / [jump.wav](../audio/sfx/jump.wav) do their job cleanly without cluttering the watch speaker.
- **Weakest individual sound:** **[land.wav](../audio/sfx/land.wav)** — sounds like a muffled cardboard box thump + puff of noise rather than boots hitting the stage.
  - **Fixes:** Add a sharp `12–18 ms` mid-high boot-tap transient (`1.2–3.5 kHz`) at `t=0`, shorten the pitched body drop (`137 -> 75 ms`), and trim the muddy `300–500 Hz` noise tail.
- **Secondary polish:** **[whiff_heavy.wav](../audio/sfx/whiff_heavy.wav)** has a subtle pitched thud (`288 -> 93 Hz` at `76 ms`) inside a missed swing; replace it with a tighter, resonant bandpass air sweep (`350 -> 1400 -> 280 Hz`) so a whiff never sounds like contact.

### Hana — [sfx-hana.wav](../out/audio/sfx-hana.wav) — **7/10**
- **Character & Distinction:** Completely distinct from Kaiden — bright, radiant fifths and upward air sweeps. [heart_impact.wav](../audio/sfx/heart_impact.wav) and [rising_lotus.wav](../audio/sfx/rising_lotus.wav) sell her luminous open-palm energy well.
- **Weakest individual sound:** **[heart_cast.wav](../audio/sfx/heart_cast.wav)** — the 4 spaced bell notes (`41 ms` apart) over air read slightly like a **menu confirm chime attached to a whoosh** rather than launching an energy ray.
  - **Fixes:** Compress the shimmer spacing (`41 ms -> 18–22 ms`) so it fuses into a single radiant burst, and add a saturated upward beam pulse (`~587 Hz` sweeping bright) at release.
- **Secondary polish:** **[veil_step.wav](../audio/sfx/veil_step.wav)** ends with three faint trailing bells (`141 ms`) that feel detached from the teleport swoosh — blend a tighter high-harmonic shimmer directly into the reappearance sweep (`104–268 ms`) with a crisp `10 ms` materialization snap.

### Kaiden — [sfx-kaiden.wav](../out/audio/sfx-kaiden.wav) — **7/10**
- **Character & Distinction:** Immediately dark, metallic, and magnetic — FM growls, sub collapses, and cold steel clangs leave zero confusion with Hana. [lance_impact.wav](../audio/sfx/lance_impact.wav) feels vicious and heavy, and [abyss_step.wav](../audio/sfx/abyss_step.wav) is a sharp dark crossover.
- **Weakest individual sound:** **[iron_will.wav](../audio/sfx/iron_will.wav)** — three staggered mid-high bells (`0, 43, 86 ms` at `MIDI 74, 69, 64`) sound slightly like clattering cookware/xylophone hits rather than heavy magnetic armor activating.
  - **Fixes:** Drop the metallic bells down an octave (`MIDI 57 / 50`), stack them as a single tight double-lock (`0 ms` + `65 ms`) instead of a 3-note rattle, and anchor with a deeper saturated sub lock (`120 -> 52 Hz`).
- **Secondary polish:** **[gravity_sigil.wav](../audio/sfx/gravity_sigil.wav)** has a static-sounding `387 ms` FM buzz before its awesome `316 ms` collapse slam — sweep a resonant low-pass filter (`180 -> 950 Hz`) and pitch-pull inward across the buildup so the pull physically tightens.

### Super — [sfx-super.wav](../out/audio/sfx-super.wav) — **8/10**
- **Character:** The strongest SFX group in the bank. [logos_bloom.wav](../audio/sfx/logos_bloom.wav) (setup hit -> massive second bloom + radiant major choral chord) and [crown.wav](../audio/sfx/crown.wav) (growl setup -> crushing impact + four descending dark judgment bells) are genuinely inspired fighting-game sound design, and [ko_boom.wav](../audio/sfx/ko_boom.wav) hits with real knockout weight.
- **Weakest individual sound:** **[super_charge.wav](../audio/sfx/super_charge.wav)** — the 9 discrete accelerating bells (`MIDI 57 + i*4`, a whole-tone/augmented climb) sound a bit goofy/arcade-coin-collect next to the serious gravity swell.
  - **Fixes:** Replace the 9 stepped bell notes with a continuous rising pitch-sweep / tight octave-fifth harmonic shimmer fused to the noise crest, ending in a sharp `20 ms` lock-in click.
- **Secondary polish:** In **[logos_bloom.wav](../audio/sfx/logos_bloom.wav)**, the choral chord's odd harmonics (`3p` at `0.42` + `5p` at `0.32`) sound slightly reedy/buzzy; trim the 5th harmonic (`0.32 -> 0.14`) for a purer luminous swell.

### Round — [sfx-round.wav](../out/audio/sfx-round.wav) — **7/10**
- **Character:** Clear, readable cues that cut cleanly through combat without muddying the mix. [round_fight.wav](../audio/sfx/round_fight.wav) has good urgency.
- **Weakest individual sound:** **[meter_full.wav](../audio/sfx/meter_full.wav)** — four bare chimes alone sound a bit too close to Hana's specials or a menu confirm.
  - **Fixes:** Prepend a brisk `60 ms` electric spark/air ignition transient at `t=0` and tighten the chime spacing (`42 -> 28 ms`) so it reads instantly as "super gauge charged."
- **Secondary polish:** **[round_open.wav](../audio/sfx/round_open.wav)** feels slightly gentle for an anime round banner — add a sharper metallic clash transient at `84 ms` as the chime enters.

### Menu — [sfx-menu.wav](../out/audio/sfx-menu.wav) — **8/10**
- **Character:** Clean, cohesive, pleasant, and completely free of harsh 8-bit beeping. Well-tailored to a watch UI while echoing the game's fifth-based bell language.
- **Weakest individual sound:** **[menu_select.wav](../audio/sfx/menu_select.wav)** — clean, but slightly delicate/weightless for locking in a fighter in an action game.
  - **Fixes:** Layer a subtle, tight low-mid thump (`180 -> 90 Hz`, `45 ms`, low gain) beneath the first chime note for tactile confirmation weight.
- **Secondary polish:** **[menu_back.wav](../audio/sfx/menu_back.wav)** rings slightly soft/long on its second note; shorten the second bell's decay (`100 -> 70 ms`) and add a faint `25 ms` air brush at `t=0`.

### Voice / Announcer — [sfx-voice.wav](../out/audio/sfx-voice.wav) — **6/10**
- **Epic or silly?** Neither silly nor campy — for local Piper TTS, the arena echo and baritone weight make it surprisingly dignified and completely intelligible. However, it lands closer to **"solemn ceremonial referee / calm TTS"** than **epic fighting-game hype**. The `asetrate=19300 -> 16000` sample-rate pitch-down darkens consonants into a mild throatiness, and every call shares an identical `t=0` low "bwoom" thud (`s.drop(0, 184, 232, 67)`).
- **Weakest individual sounds:**
  - **[call_ko.wav](../audio/sfx/call_ko.wav)** (weakest): Delivered with flat, matter-of-fact pacing (*"Kay oh."*) instead of explosive knockout drama.
    - **Fixes:** Re-generate with separated dramatic phrasing/emphasis (or higher energy take / slightly slower `length_scale` with wider pitch contour on *"OH!"*), and tune a heavier sub-slam transient specifically to the second syllable.
  - **[call_hana_wins.wav](../audio/sfx/call_hana_wins.wav) & [call_kaiden_wins.wav](../audio/sfx/call_kaiden_wins.wav):** Noticeably stiff two-word TTS sentence cadence (*"Hahna... wins."* / *"Kayden... wins."*) and slightly muffled consonants.
    - **Fixes:** Use formant-preserving pitch shifting (or lighter `-1.5` semitone shift) plus a `+3 dB` presence/air boost at `4–6 kHz` before soft-clipping so consonants stay crisp, and remove the stamped `t=0` `s.drop` thud from round/win calls (keep it only on `Fight!` and `K.O.!`).

---

## 3. Intro Narration Review ([intro.mp4](../media/intro.mp4)) — **6/10**

- **Calm, formal, or robotic?** The voice itself is genuinely **calm, formal, and far more natural** than the combat announcer — its warm baritone tone fits the mystical Law of One framing (*"We greet you at the close of a cycle."*). It avoids robotic vocoder artifacts, **but still betrays TTS cadence**: nearly every line ends on the same flat downward inflection, pauses between lines feel evenly metered, and at `0:11–0:17` (*"How else could you hear a stranger knock / and wonder whether to answer?"*) splitting the sentence breaks the natural rising suspense of a single question.
- **Intelligibility over music:** Clear during the quiet opening (`0:01–0:27`), though a bit boxy in the `300–500 Hz` pocket alongside the piano/knocks. Once the brass and drums slam in at `0:29`, **"Hear it again." (`0:33–0:34`) and "The harvest is upon you." (`0:38–0:40`) get partially masked** by the loud brass and title-card crash.
- **Concrete Fixes:**
  1. **Duck the music bus dynamically during narration (`-5 to -7 dB` around `300 Hz–3 kHz`), especially at `0:32–0:40`:** Without midrange sidechain ducking on the brass/synth surge, the payoff lines at `0:33` and `0:38` fight the track instead of commanding it.
  2. **Fix the split question inflection (`0:11–0:17`):** Generate *"How else could you hear a stranger knock, and wonder whether to answer?"* as one continuous TTS utterance (then place the video cut inside the natural breath/comma) so the intonation doesn't falsely drop after *"knock"*.
  3. **Add vocal air, clean low-mid boxiness, and vary dramatic pauses (`0:01–0:40`):** Cut `~2–3 dB` at `350 Hz`, add a gentle `+3 dB` presence/air shelf above `5 kHz`, and widen key dramatic rests (especially after *"You asked to forget."* at `0:09` and before *"Hear it again."* at `0:32`) so the delivery feels performed rather than evenly sequenced.
