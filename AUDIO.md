# Polarity audio

## Watch bank

Every launch starts muted. Tapping the speaker enables audio for that session. A second tap stops playback. The speaker tap never doubles as a skip or a menu choice. The SOUND row in Settings and pause saves the mode in `Application.Storage`. Existing OFF settings stay off. New installs and the old ON setting use ALL.

| SOUND | After you tap the speaker |
| --- | --- |
| OFF | Silent. Choose another mode to enable the speaker. |
| EFFECTS | Menu cues, film knocks, combat effects and announcer |
| MUSIC | The narrated film mix and the score, without separate cues |
| ALL | The narrated film mix, the score, supers, knockouts and announcer. Ordinary moves are vibration only |

### Music on the watch

`bun tools/build.ts` uses FFmpeg with libopus to encode six mono resources from the files in `media/`. It needs no voice model or SoundFont. [The generator](tools/soundtrack.ts) decodes each output to count samples for `MUSIC_MS`. The six files total **3,784,838 bytes**.

| Screen | Source | Encoding | Seconds | Bytes |
| --- | --- | --- | ---: | ---: |
| Opening film and WATCH INTRO | intro-watch.mp4 | Opus, 32 kbps | 41.364 | 168,844 |
| Title, Home, How to Play, Settings and fighter select | title.mp3 | Opus, 32 kbps | 116.364 | 474,619 |
| Hana, chapters 1 to 5 | hana.mp3 | PCM16 WAV, 12 kHz | 35.556 | 853,378 |
| Kaiden, chapters 1 to 5 | kaiden.mp3 | PCM16 WAV, 12 kHz | 41.739 | 1,001,784 |
| Both fighters, chapter 6 | final.mp3 | PCM16 WAV, 12 kHz | 33.488 | 803,764 |
| Epilogue, credits and coda | ending.mp3 | Opus, 32 kbps | 118.286 | 482,449 |

The intro uses the film's complete mix, including the narrator and knocks. Its ten paintings follow the 91 beats of the video. The eighth painting stays on screen through the video's extra cut-ins. Skipping the intro stops the mix. The title loops across menus without menu sounds cutting in. The ending plays once.

Each chapter theme runs from VS through the dialogue, rounds and result. Pausing keeps the chapter theme, including while you read How to Play. The loops use 24 bars, starting at bar 9 for Hana and Kaiden and bar 57 for The Inner Light. The short fades at each boundary reduce clicks.

The fenix 9 Pro plays one app clip at a time. An effect replaces the score. The watch reports zero for playback position, so `Feedback` keeps time through the effect and seeks into the WAV when the audible part ends. Music keeps the output warm between effects. The WAV loops avoid the extra work of Opus playback during combat. In ALL, only supers, knockouts, round stings and calls stop the fight music, plus the knocks in the epilogue. Hits, blocks, specials, movement, the meter chime and countdown ticks stay silent, and every contact vibrates. In EFFECTS all of them play, and the meter chime yields to a higher-priority sound already playing.

### Effects and announcer

The 39 source WAVs in `audio/sfx/` contain mono 16 kHz, 16-bit signed PCM. They total **603,092 bytes** including their headers. [The audio build](tools/audio.ts) adds 120 ms of silence to each clip except `air.wav` and writes the padded lengths to `SOUND_MS`. The packaged effects total **749,012 bytes**. The next play can start during that padding without cutting off the cue. EFFECTS uses quiet air between cues to keep the output warm. Muting stops even the air clip.

The hits combine a short noise crack, a falling pitch and a saturated second harmonic. Hana's bells rise by fifths over filtered air. A choral chord opens behind the second impact of Logos Bloom. Kaiden's bass falls through metallic sidebands as the noise swells inward. His super answers with descending bell strikes. The menus use quieter fragments of the same intervals.

The announcer uses Chatterbox takes picked by ear in docs/listening-review-4.md (the set scored 8/10). Piper joe (7/10) is the fallback. The earlier banks used [Piper](https://github.com/rhasspy/piper/releases/tag/2023.11.14-2) with [LibriTTS-R medium](https://huggingface.co/rhasspy/piper-voices/blob/787e2bde51f316fdd6727dbe37b765f37c766413/en/en_US/libritts_r/medium/MODEL_CARD), speaker 64. The model card credits Yuma Koizumi et al., [LibriTTS-R](https://www.openslr.org/141/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The render fixes both noise settings at zero. FFmpeg lowers the pitch, adds presence and compression, soft-clips peaks and adds early reflections. Six damped delays carry the hall tail. The two macOS voice auditions stayed out of the bank.

| File in `audio/sfx/` | ms | Bytes | Engine ID or use |
| --- | ---: | ---: | --- |
| hit_light.wav | 137 | 4428 | Tap, jab |
| hit_medium.wav | 213 | 6860 | Thud, kick |
| hit_heavy.wav | 339 | 10892 | Crack, heavy strike |
| block.wav | 222 | 7148 | Clang, guarded strike |
| whiff_light.wav | 106 | 3436 | Missed jab |
| whiff_heavy.wav | 236 | 7596 | Missed heavy |
| dash.wav | 187 | 6028 | Dash or backstep |
| jump.wav | 169 | 5452 | Leave the ground |
| land.wav | 152 | 4908 | Touch down |
| heart_cast.wav | 277 | 8908 | Heart Ray launch |
| heart_impact.wav | 386 | 12396 | Ray, Heart Ray contact |
| rising_lotus.wav | 409 | 13132 | Lift, Rising Lotus |
| veil_step.wav | 291 | 9356 | Veil Step disappearance and return |
| lance_cast.wav | 282 | 9068 | Orion Lance launch |
| lance_impact.wav | 391 | 12556 | Orion Lance contact |
| gravity_sigil.wav | 462 | 14828 | Gravity Sigil pull |
| abyss_step.wav | 238 | 7660 | Abyss Step crossover |
| iron_will.wav | 297 | 9548 | Iron Will armour |
| super_charge.wav | 576 | 18476 | Power gathering |
| cut_in.wav | 410 | 13164 | Super portrait flash |
| logos_bloom.wav | 864 | 27692 | Bloom, Hana super impact |
| crown.wav | 901 | 28876 | Crown of Separation, Kaiden super impact |
| ko_boom.wav | 896 | 28716 | Finish, knockout freeze |
| meter_full.wav | 350 | 11244 | Super available |
| round_open.wav | 432 | 13868 | Round number appears |
| round_fight.wav | 314 | 10092 | Fight banner clears |
| tick.wav | 78 | 2540 | Last seconds |
| menu_move.wav | 86 | 2796 | Change focus |
| menu_select.wav | 214 | 6892 | Confirm |
| menu_back.wav | 157 | 5068 | Cancel |
| air.wav | 1200 | 38444 | Air, quiet output keepalive |
| call_round_one.wav | 735 | 23564 | Round one |
| call_round_two.wav | 793 | 25420 | Round two |
| call_final_round.wav | 800 | 25644 | Final round |
| call_fight.wav | 713 | 22860 | Fight |
| call_ko.wav | 1140 | 36524 | K.O. |
| call_perfect.wav | 840 | 26924 | Perfect |
| call_hana_wins.wav | 1102 | 35308 | Hana wins |
| call_kaiden_wins.wav | 1181 | 37836 | Kaiden wins |

### Listening review 1, watch cues

All 14 effect edits below are in the generator. The bank shrank by 11,296 bytes from 607,444. The other 17 nonverbal effects are byte-identical. The eight calls use the new voice.

| Cue | Change |
| --- | --- |
| block | 110 ms bell, 420 to 210 Hz drop over 55 ms, 25 ms scrape in the 2.5 to 6 kHz band. |
| hit_medium | 90 ms chest thump at 130 to 55 Hz, then a slap 15 ms into the hit. |
| land | 16 ms boot tap at 1.2 to 3.5 kHz, 75 ms body plus a 120 to 84 Hz layer starting 15 ms in. |
| whiff_heavy | A broad sweep through 350, 1400 and 280 Hz overlaps a second air layer falling from 490 to 255 Hz. |
| heart_cast | Bells spaced 20 ms apart, with a saturated rising pulse that starts at 587 Hz. |
| veil_step | Harmonics follow the return sweep at 104 to 268 ms. A 10 ms snap marks its crest. |
| iron_will | Two locks on MIDI notes 57 and 50 at 0 and 65 ms. The second adds a saturated 120 to 52 Hz drop. |
| gravity_sigil | FM pitch falls as a resonant low-pass opens from 180 to 950 Hz into the slam at 316 ms. |
| super_charge | Continuous rise in fifths and octaves up to the noise crest, then a 20 ms click. |
| logos_bloom | Reduced the choir's fifth harmonic from 0.32 to 0.14. |
| meter_full | 60 ms spark, with chimes 28 ms apart. |
| round_open | Metallic clash on the chime at 84 ms. |
| menu_select | Quiet 45 ms thump at 180 to 90 Hz. |
| menu_back | 25 ms air brush and a 70 ms second bell. |

The audition compared 15 Piper speakers on Fight, Kay, Oh and both win calls at length scale 1. Speaker 64 had the highest active-frame RMS on Fight and Kay after filtering to 80 Hz through 1.2 kHz. The energy measure cannot judge acting quality. The win calls use one phrase each, including the spelling "Kayden wins!" to keep the name together. The pitch shift is now about −1.5 semitones, with a 3 dB boost at 5 kHz before clipping.

Only Fight and K.O. keep the opening impact. K.O. has a separate, longer "OH!" take with a second 185 to 48 Hz slam. At 30 ticks per second, the game allows 533 ms before Fight and 867 ms before Perfect. Round speech lasts at most 511 ms and K.O. speech lasts 851 ms, excluding the 211 ms echo and 78 ms tail.

### Announcer auditions

The third listening review (docs/listening-review-3.md) scored joe 7, original speaker 2 6.5, ryan 7 with two misspoken calls, and the Chatterbox reel 4 as rendered, so the bank used joe until the fourth review picked a Chatterbox take per call (`picks` in tools/audio.ts). The reels in `out/audio/` play Fight, Round one, Round two, Final round, K.O., Perfect, Hana wins and Kaiden wins with one second of digital silence between clips.

- `announcer-original.wav` uses the first review’s LibriTTS-R speaker 2 with the current presence boost and pitch shift. Same CC BY 4.0 credit as speaker 64.
- `announcer-joe.wav` uses [US Joe medium](https://huggingface.co/rhasspy/piper-voices/blob/787e2bde51f316fdd6727dbe37b765f37c766413/en/en_US/joe/medium/MODEL_CARD), a single male speaker trained on CC0 data.
- `announcer-ryan.wav` uses [US Ryan high](https://huggingface.co/rhasspy/piper-voices/blob/787e2bde51f316fdd6727dbe37b765f37c766413/en/en_US/ryan/high/MODEL_CARD), a single male speaker trained on RyanSpeech. **CC BY-NC-SA 4.0, noncommercial**. Exclude from commercial releases.
- `announcer-chatter.wav` uses [Resemble AI Chatterbox](https://huggingface.co/ResembleAI/chatterbox/tree/5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18), MIT, built-in English voice at exaggeration 0.95 and guidance 0.3.

With Python 3.11, run `python3 -m venv out/voice`, then `out/voice/bin/pip install chatterbox-tts==0.1.6 praat-parselmouth==0.4.7 'setuptools<81'` and `out/voice/bin/python tools/announcer.py`. Run `bun tools/audio.ts audition` to render all four reels. To install a choice, change `selectedVoice` in `tools/audio.ts` (now `"chatter2"`) to `"64"`, `"original"`, `"joe"`, `"ryan"`, `"chatter"` or `"chatter2"` and run `bun tools/audio.ts`. Keep the generated Chatterbox takes available for that choice. The audition chain uses Rubber Band with preserved formants when present. This FFmpeg build lacks it, so these reels use sample-rate conversion for the −1.5 semitone shift and a 3 dB lift at 5 kHz.

Each candidate says K.O. in one take. The selected spelling is “Kay oh!” with emphatic capitals for Piper. We also tried “KAY-OH!” and “K.O.!” The latter left a 60 ms break in Chatterbox’s raw take. Joe uses explicit /kˈeɪ ˈoʊ/ and /kˈeɪdɛn/. Speaker 2 uses “Kay den” because the hyphen left a long pause. Ryan and Chatterbox use “Kay-den”.

Run `out/voice/bin/python tools/announcer-check.py` after rendering. The gap is the longest internal run of 5 ms frames at or below −40 dBFS RMS in dry K.O., before impact, EQ and echo. First-syllable lengths are estimates from the trimmed start to the energy trough or formant transition into /d/ or /oʊ/. The two numbers after each duration are median F1 and F2 in Hz across 30 ms centred on the syllable midpoint (Praat Burg, 5 kHz ceiling). These acoustic checks leave pronunciation and intensity for the listener.

| Candidate | K.O. gap | Kay in K.O. | Kay in Kaiden |
| --- | ---: | ---: | ---: |
| Original | 0 ms | 160 ms · 467 / 1648 | 160 ms · 412 / 1851 |
| Joe | 5 ms | 130 ms · 464 / 1751 | 150 ms · 429 / 1798 |
| Ryan | 0 ms | 210 ms · 529 / 1770 | 210 ms · 449 / 1979 |
| Chatterbox | 0 ms | 400 ms · 611 / 1620 | 200 ms · 455 / 1487 |

### Chatterbox second audition

These takes are now in the bank. To redo them, use the cached Chatterbox weights and the original raw calls from the first audition. Run these commands from the project root.

```sh
HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 out/voice/bin/python tools/announcer.py --takes
out/voice/bin/python tools/announcer-screen.py
bun tools/audio.ts chatter2
```

The generator reuses numbered WAVs in `out/audio/`. Remove the corresponding raw file before changing a prompt or seed. The screen writes all results to `screen.json` and the shortlist to `takes.json`. Play `takes-<call>.wav` in table order. The first take of each reel forms `announcer-chatter2.wav` in the same order as review 3. Each separator is one second of digital silence. To change one choice, copy its ID into `picks` in `tools/audio.ts` and rerun the third command. `bun tools/audio.ts` installs the picks while `selectedVoice` is `"chatter2"`.

Screening uses the first 2.5 seconds of raw audio. Speech spans the first to last active 5 ms frame above −40 dBFS RMS. Minimum lengths are 300 ms for Fight, 350 for K.O. and Perfect, 500 for Round one and Round two, 600 for Final round and 650 for wins. New takes with gaps over 60 ms are rejected. To keep the reviewed performances, a 5 ms crossfade closes ko3’s break and shortens the original Perfect and Hana wins pauses to 45 ms. The raw files stay intact.

For Fight, Perfect and Final round, the final 40 ms of speech must reach −36 dBFS RMS. Fight also needs at least −15 dB of energy above 2.5 kHz relative to total tail energy. These screens can miss a mispronunciation or a missing consonant. Kaiden uses the Praat method above on trimmed speech, estimating the first syllable’s end from the first energy trough below 12% of peak power between 125 and 400 ms, with a 200 ms fallback. Rank by distance from 2,100 Hz. Otherwise prefer reviewed takes, exaggeration near 0.75, shorter gaps and durations near 1.5 times the minimum. Temperature is 0.75 throughout.

The mix keeps pitch unchanged, high-passes at 130 Hz, adds 3.5 dB at 3.15 kHz and rolls off above 6.5 kHz. Compression uses threshold 0.05, ratio 5, 2 ms attack, 55 ms release and 4× makeup. Tanh drive is 1.8, echo gains are 0.16/0.10/0.05 and hall is 0.45. Tempo tops out at 1.35×. The clip column includes the processed tail. Speech, gap, tail level and F2 are pre-mix measurements.

| Call | Take | ID | Text | Seed | Exag. | CFG | Reel start (s) | Clip (ms) | Speech (ms) | Gap (ms) | Tail (dBFS) | F2 (Hz) |
|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| fight | 1 | fight-14 | Fight! | 19 | 0.75 | 0.3 | 0.000 | 764 | 525 | 55 | -29.2 | — |
| fight | 2 | fight-15 | Fight. | 19 | 0.9 | 0.4 | 1.764 | 621 | 375 | 5 | -28.0 | — |
| fight | 3 | fight-4 | Fight! | 51 | 0.6 | 0.4 | 3.385 | 657 | 425 | 35 | -27.3 | — |
| round_one | 1 | round_one | Round ONE! | 37 | 0.95 | 0.3 | 0.000 | 979 | 755 | 5 | -33.7 | — |
| round_two | 1 | round_two-8 | Round two! | 83 | 0.75 | 0.3 | 0.000 | 827 | 605 | 15 | -28.7 | — |
| round_two | 2 | round_two-2 | Round two! | 23 | 0.75 | 0.4 | 1.827 | 801 | 555 | 15 | -31.8 | — |
| round_two | 3 | round_two-9 | Round two! | 83 | 0.9 | 0.4 | 3.628 | 769 | 535 | 0 | -31.1 | — |
| round_two | 4 | round_two-6 | Round two! | 51 | 0.9 | 0.3 | 5.397 | 1169 | 1275 | 20 | -23.0 | — |
| final_round | 1 | final_round | FINAL ROUND! | 37 | 0.95 | 0.3 | 0.000 | 1124 | 1180 | 10 | -34.4 | — |
| final_round | 2 | final_round-8 | Final round! | 83 | 0.75 | 0.3 | 2.124 | 1023 | 785 | 0 | -32.3 | — |
| final_round | 3 | final_round-2 | Final round! | 23 | 0.75 | 0.4 | 4.147 | 878 | 635 | 25 | -31.1 | — |
| final_round | 4 | final_round-7 | Final round! | 83 | 0.6 | 0.5 | 6.025 | 1106 | 875 | 0 | -29.4 | — |
| ko | 1 | ko3 | K.O.! | 37 | 0.95 | 0.3 | 0.000 | 883 | 650 | 5 | -34.4 | — |
| ko | 2 | ko-2 | Kay-oh! | 23 | 0.75 | 0.4 | 1.883 | 949 | 715 | 35 | -40.7 | — |
| ko | 3 | ko-9 | K.O.! | 83 | 0.9 | 0.4 | 3.832 | 916 | 670 | 0 | -28.5 | — |
| ko | 4 | ko-6 | K.O.! | 51 | 0.9 | 0.3 | 5.748 | 941 | 715 | 0 | -29.9 | — |
| perfect | 1 | perfect | PERFECT! | 37 | 0.95 | 0.3 | 0.000 | 659 | 430 | 45 | -21.3 | — |
| hana_wins | 1 | hana_wins | Hahna WINS! | 37 | 0.95 | 0.3 | 0.000 | 1217 | 980 | 45 | -28.0 | — |
| kaiden_wins | 1 | kaiden_wins-2 | Kaidan wins! | 23 | 0.75 | 0.4 | 0.000 | 1084 | 850 | 0 | -34.2 | 2131 |
| kaiden_wins | 2 | kaiden_wins-9 | Kaidan wins! | 83 | 0.9 | 0.4 | 2.084 | 1143 | 920 | 0 | -27.7 | 2152 |
| kaiden_wins | 3 | kaiden_wins-8 | Kay-den wins! | 83 | 0.75 | 0.3 | 4.227 | 1169 | 935 | 5 | -29.0 | 2186 |
| kaiden_wins | 4 | kaiden_wins-3 | Cayden wins! | 23 | 0.9 | 0.5 | 6.396 | 1143 | 910 | 35 | -31.0 | 2011 |

The listener's picks (final_round-8 and kaiden_wins-8 replace the automatic final_round and kaiden_wins-2, which drop the final d and say KYE-dan) total 603,092 bytes for 39 WAVs. The engine generates `SOUND_MS` from their headers. It uses those durations for replay and keepalive, while cue spacing comes from phase ticks.

The engine times the calls from these lengths, so a new pick needs no engine edit. `tools/audio.ts` writes `SOUND_MS` and the silence it pads each clip with (`SOUND_PAD_MS`), and Match.mc starts each cue once the clip before it has ended: the round's call at tick 10, "Fight!" after the call, control after "Fight!", and the next round after a perfect round's Perfect. With these picks, round one reaches control at tick 63 (2.1 s), round two at 58 and the final round at 64. Input from "Fight!" on waits for control. `test/review2-calls.ts` plays a match and checks that no call is cut off by the sound after it.

## Soundtrack

Run `bun tools/music.ts` with FluidSynth, FFmpeg with libmp3lame, and curl. The script writes the MIDI scores to `out/audio/` and the stereo 44.1 kHz, 256 kbps MP3s to `media/music/`. The reference renders used Bun 1.4.5, FluidSynth 2.6.3 and FFmpeg 9.1 on Apple silicon.

The script downloads S. Christian Collins's [GeneralUser GS 2.0.3](https://github.com/mrbumpy409/GeneralUser-GS/tree/684543d5e5efaef08d02be50dcda8d552478fa60) into the ignored cache and checks its SHA-256. The [GeneralUser GS licence v2.0](https://github.com/mrbumpy409/GeneralUser-GS/blob/684543d5e5efaef08d02be50dcda8d552478fa60/documentation/LICENSE.txt) allows commercial music production. Collins notes uncertainty about the origin of some samples. The repository contains the recordings and excludes the SoundFont.

| File in `media/music/` | Title | BPM | Seconds | Bytes | LUFS-I | dBTP |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| title.mp3 | The Hall of the Harvest | 132 | 116.364 | 3725800 | -14.2 | -1.6 |
| hana.mp3 | The Open Hand | 162 | 118.518 | 3795171 | -13.8 | -1.6 |
| kaiden.mp3 | Keys to an Empty Building | 138 | 111.304 | 3563634 | -13.9 | -2.0 |
| final.mp3 | The Inner Light | 172 | 122.791 | 3931428 | -14 | -1.6 |
| ending.mp3 | The Other Side of the Door | 84 | 118.286 | 3787661 | -14 | -2.5 |

The title starts with the signal at the steel hatch. Two close knocks and a delayed third land on the rim, tom and bells. The brass enters at 29 seconds. Hana's flute jumps up a fifth, then the guitar and synth take the phrase over fast eighth-note bass. Kaiden's guitar descends through a minor chord. Low strings, a flat second and half-time snare answer it.

In the final battle, listen at 33.49 seconds for Hana's violin over Kaiden's horn, then at 55.81 for flute and low cello, and at 78.14 for synth and brass. Both melodies turn to D major at 100.47. The ending leaves the drums out. The violin and cello share the major version before the last harp chord.

The first four tracks loop on bar boundaries in a gapless player. The mixer folds the reverb tail into the first four seconds. The ending plays once. The score uses a single tuning with FluidSynth chorus off. The synthesized kit follows the same note times as the MIDI drums. FFmpeg limits at 176.4 kHz before converting back to 44.1 kHz for the MP3 encoder.

The script decodes each MP3, checks the frame count, measures integrated loudness and true peak with FFmpeg's EBU R128 filter, and checks every eight-bar section for signal. See `out/evidence/loudness.txt` for section starts and levels and `out/evidence/music-*.png` for the stereo waveforms.

### Listening review 1, score

The render uses a fixed seed. Four-bar velocity curves vary the accents. Timing varies by up to 2.5 ms for bass and kick and 6 ms for other parts before MIDI rounding. The ending has its own rubato. CC11 swells and tapers shape held brass, woodwind and string notes. The kit adds a 191 Hz snare body, a short stick attack, ghost sixteenths and metallic hat and ride overtones.

| Track | Changes in the render |
| --- | --- |
| Title | An octave-lower horn doubles both brass passages. Brass and horn expression crests at 35, 42, 49 and 108 seconds. Two-bar flute phrases ride over chords cut 2 dB at 3 kHz. The dark section gains 3 dB at 64 Hz and a snare room tail. The brass stem loses 2.6 dB at 2.1 kHz. A bar of snare and toms leads into 0:29 and 0:58. In the last bar, the ensemble gives way to bells and harp that sustain across the loop. |
| Hana | A 71 Hz kick with a 3 kHz beater triggers a bass expression dip from 127 to 115, about 1.7 dB. The piano and harp lose 2 dB at 3.5 kHz. A stereo synth with slow opposing phase modulation doubles the quieter guitar lead. Two bars of rising drums and a noise swell lead to the crash at 1:23. |
| Kaiden | Piano and rhythm guitars have a 120 Hz high-pass and a 2.8 dB cut at 300 Hz. The opening piano varies by up to eight velocity units. A saturated oscillator with an 800 Hz to 2.5 kHz grit band doubles the riff from bar 17. A reverse cymbal and low toms fill bar 48. A clean sine under the raised bass covers about 49 to 82 Hz. The muted guitar triggers a short saturated attack. CC11 shapes the bowed chords from 0:56. Four-bar turnarounds add double kicks and the snare has a filtered 230 ms room tail. |
| Final battle | CC10 puts violin, flute and synth 19% left and horn, cello and brass 19% right. The accompaniment loses 2.7 dB at 2.15 kHz. The violin loses 2.4 dB at 4 kHz and sends more to the hall. Crashes mark every eight bars. A tom run leads to D major at 1:40.47. The compressor and limiter each receive 1.5 dB less drive there. The compressor restores unity gain and the limiter restores 0.65 dB to leave peak headroom. |
| Ending | A 16 ms phrase curve with up to 3 ms of variation moves the piano against the grid. Inner notes are softer. Sustain overlaps each new downbeat. CC11 shapes cello and violin entrances and releases. The final harp sends more to a larger hall with four seconds after the last bar. |

## Intro narration

[The video build](README.md#video) uses nine Piper utterances and ten captions. The question begins at 12.77 s and ends at 16.08 s. It stays in one take across the cut at 14.55 s. The caption changes in the comma pause. The rest after "You asked to forget" grew from 2.28 to 3.80 s. "Hear it again" moved 260 ms later, to 33.19 s.

The narrator loses 2.6 dB at 350 Hz and gains a 3 dB shelf at 5 kHz. Each line ducks the music 4 dB across the spectrum and a further 3.5 dB from 400 Hz to 2.5 kHz. The attack takes 300 ms and the release takes 500 ms. The voice leads the music and effects by 3.2 LU on “Hear it again” and 11.9 LU on “The harvest is upon you”, previously 11.0 and 20.3 LU. Each margin compares integrated loudness over that line before mastering.

FFmpeg EBU R128 short-term loudness of the stereo music stem, in LUFS over the three seconds ending at each timestamp. The previous render is the one heard in listening review 2. Both the score and the ducking changed.

| Render | 0:33 | 0:34 | 0:35 | 0:36 | 0:37 | 0:38 | 0:39 | 0:40 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous | −13.0 | −14.7 | −15.5 | −16.9 | −16.5 | −18.6 | −22.6 | −25.1 |
| Current | −13.6 | −14.5 | −14.7 | −15.5 | −16.1 | −18.3 | −22.0 | −23.7 |

## Listening review 1, measurements

Run `bun tools/audio-render.ts 26c1582` after rebuilding. It reads the original files from Git and compares them with the files on disk. It checks the WAV headers and the bank's 10% growth limit. The script writes `out/evidence/comparison/levels.tsv` and the following pairs, with the original on top.

- `*.wav.png` shows peak waveforms for all 22 changed cues on a common time axis per pair. Silence pads the shorter clip for display only.
- `*.mp3.png` and `*.mp4.png` show full-length spectrograms with logarithmic frequency and a 90 dB display range. The ending runs two seconds longer in the new render.

FFmpeg's EBU R128 filter measured the decoded MP3 and AAC streams. Each cell gives the original and new values. These measurements cover the rendered files. A listening score and watch speaker response remain unverified.

| File | Integrated LUFS, before → after | LRA in LU, before → after | True peak in dBTP, before → after |
| --- | ---: | ---: | ---: |
| title.mp3 | −13.9 → −14.2 | 7.8 → 7.0 | −1.5 → −1.6 |
| hana.mp3 | −13.7 → −13.8 | 5.1 → 6.0 | −1.7 → −1.6 |
| kaiden.mp3 | −13.9 → −13.9 | 7.8 → 10.5 | −1.5 → −2.0 |
| final.mp3 | −13.7 → −14.0 | 4.0 → 4.8 | −1.6 → −1.6 |
| ending.mp3 | −13.7 → −14.0 | 7.9 → 6.8 | −2.1 → −2.5 |
| intro.mp4 | −14.1 → −14.1 | 4.8 → 4.1 | −1.5 → −1.6 |
| intro-watch.mp4 | −14.1 → −14.1 | 4.8 → 4.1 | −1.5 → −1.6 |
