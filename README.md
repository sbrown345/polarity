# Polarity

A one-on-one fighter for the fenix 9 Pro. Hana Solenne and Kaiden Vorr fight through six chapters of the Harvest, from Giza to the Inner Light. Each chapter opens with a short exchange and ends with a win quote. After the sixth win comes the fighter's ending, then a coda for both. Win two 60-second rounds to clear a chapter. A tie at the bell goes to the next hit that changes the score.

<p align="center">
  <a href="media/fight.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/fight.png">
    <img src="media/fight-preview.png" width="300" alt="Hana fires a beam across the arena at Kaiden.">
  </picture></a>
</p>

**[Watch Hana fight Kaiden (MP4)](media/fight.mp4)** · [Opening film](media/intro.mp4) · [Watch cut](media/intro-watch.mp4)

I locked the zoom and switched off camera shake in [monkeyjump](https://github.com/sbrown345/monkeyjump) so you can follow the fighters through the beam attack.

The intro plays at launch and again after 25 seconds on the title or its menu. The film shows START: SKIP throughout. Any button skips it, and so does a tap outside the speaker. START on the title opens the menu. Pick STORY, HOW TO PLAY, SETTINGS or WATCH INTRO. WATCH INTRO replays the film and returns to the menu when you skip it or it ends.

Every launch starts muted. Tap the crossed-out speaker at the top of the intro, title or Home screen to hear the game. On fighter select it sits at the upper left, above the arrow. Tap it again to mute. During the film, the soundtrack joins at the current scene.

SETTINGS and the pause menu put the speaker beside SOUND. Tap the speaker to mute or unmute this session. Select the SOUND row to cycle through OFF, EFFECTS, MUSIC and ALL. The game remembers that choice and defaults to ALL. In ALL the fight music plays on through ordinary moves, and you feel the hits and blocks as vibration. Supers, knockouts and the announcer cut in, then the music carries on in time. OFF disables the speaker until you choose another mode.

UP and DOWN move, START picks, BACK goes back, and a tap picks a row. The menu opens on STORY, so START twice from the title reaches the select screen. On the select screen, UP or DOWN switches fighter and START picks. START skips the VS screen and advances the pre-fight exchange. BACK skips the whole exchange.

HOW TO PLAY opens five cards covering the buttons, touch, both fighters' swipes, meter and pause. START, DOWN, a tap or a left swipe turns the page. UP or a right swipe goes back. BACK closes the cards. Finishing the last card returns you to STORY on the title menu. If you opened HOW TO PLAY during a fight, both exits return to the pause menu. Pick RESUME to continue the fight. SETTINGS also lets you toggle vibration and reset the fight tips.

## Fight controls

| Input | Hana | Kaiden |
| --- | --- | --- |
| UP | Walk forward until release. Tap again for another step. | Same |
| DOWN | Step back and guard for 0.6 seconds. Tap again to extend. A long press can open a watch shortcut. On the web page, hold the key to keep guarding. | Same |
| START | Jab. Press while moving forward for a kick. | Same |
| Tap the left side | Hop forward over low attacks. | Same |
| Tap the right side | Heavy strike above the waist, kick below. | Iron Will heavy, which shrugs off a hit during its windup |
| Swipe right | Veil Step dash | Abyss Step dash |
| Swipe left | Heart Ray | Orion Lance |
| Swipe up | Rising Lotus, a leaping anti-air | Gravity Sigil, which pulls the opponent in |
| Swipe down, full meter | Logos Bloom | Crown of Separation |
| Swipe down, full meter, life at 30% or less | Harvest Dawn | Maldek's Fall |
| Swipe down, less meter | Heart Ray | Orion Lance |
| BACK | Pause or resume, including during a super | Same |

The thin bars under the life bars show meter. Hits and blocks build charge. Meter carries into the next round. Life flashes when you are low enough for the ultimate. Press UP or DOWN to choose a pause option, then START to confirm. You can also tap a row. MOVES lists your fighter's moves on two pages. Exit closes the app.

In the first round of chapter 1, a new player sees a prompt under the fighters naming the move the moment calls for: Heart Ray or Orion Lance at range, walking in, a jab and a heavy up close, a guard when the CPU attacks, the super when the meter fills, and the ultimate when it fills at low life. Each prompt stays until you have done that move once. The game keeps that in storage, so a returning player sees none, and Reset tips in SETTINGS brings them back.

After a loss, START retries the chapter within ten seconds. BACK returns to the title.

## Building

You need Bun, FFmpeg with the libopus encoder, the Connect IQ SDK with the fenix 9 Pro, and [monkeyjump](https://github.com/sbrown345/monkeyjump) (`mj`). Set `MJ` to your monkeyjump checkout if it isn't in `../monkeyjump`.

```sh
bun install
bun tools/build.ts          # bake the art, sound and story into gen/
mj build . --release        # release: bin/release/Polarity.prg
mj build .                  # debug: bin/Polarity.prg
```

To see how the game works while you play it in a browser, run `mj web . out/polarity.html --build --debug`, open the page and press **DevTools**. The **Fight** tab shows what each move can hit and when it leaves you open, **Opponent** shows how the CPU picks its next move, and **Frame** shows the layers of the picture pulled apart.

The logo and banners use Avenir Next Condensed, which comes with macOS. On other systems the build draws them in the default font, squeezed to the same width.

The build uses the checked-in music, film and effects. `art/SPEC.md` covers the art the build expects, `AUDIO.md` the sound bank, and [CREDITS.md](CREDITS.md) the art, voice and SoundFont credits. The build also writes where each button sits around the screen, from the watch's `simulator.json` in the Connect IQ device files (`tools/buttons.ts`), for How to Play's buttons card. `bun tools/evidence.ts [story|moves|onboard|perf|record|memory]` replays the scripted runs in `test/` and writes screenshots, perf reports, recordings and graphics-memory figures to `out/evidence/`. `test/onboard.mj` walks the menu, every How to Play card, settings and a first fight in which every prompt appears and clears.

After a debug build, run `bun tools/captions.ts` to capture every intro and pre-fight caption on both story routes. Each frame in `out/evidence/captions/` has a matching crop at twice the size. See the [menu and intro comparison](docs/evidence/menus/contact.png).

## Video

`bun tools/video.ts` renders the opening film from the painted art: `media/intro.mp4` (1920x1080, 30 fps, H.264 and AAC) and `media/intro-watch.mp4` (466x466, the same cut reframed for the round face, masked to the circle). It needs Bun, FFmpeg and Swift on macOS. The first run downloads the Piper voice into `out/audio/`, like `tools/audio.ts`.

The script follows the shot list in [STORY.md](STORY.md#opening-film). Every cut sits on the 132 BPM grid of `media/music/title.mp3`: the ten paintings run over the first 64 beats, the brass enters with the two super cut-ins, and the title lands on the third knock of the hatch signal. A Bun compositor draws each frame (camera moves, whip pans with motion blur, rain, flashes, speed lines, captions and the logo) and pipes raw RGB into FFmpeg. CoreText rasterises the logo and captions through `tools/video/text.swift`, so the logo is drawn by the script, not painted.

The narrator is Piper's LibriTTS-R medium voice, speaker 209, with both noise settings at zero so the render is repeatable. The narrator speaks the question in one take across the cut at 14.55 seconds. The music drops under each line, with an extra 5 dB cut between 300 Hz and 3 kHz. That cut deepens to 7 dB for the final two lines. [AUDIO.md](AUDIO.md#intro-narration) lists the measured voice margins.

| Command | Result |
| --- | --- |
| `bun tools/video.ts` | Full build: narration, mix, both videos, contact sheets and `out/video/report.txt` |
| `bun tools/video.ts audio` | Remix over the last rendered picture or the committed films if the cache is empty. Rebuild in full when captions or timings change. |
| `bun tools/video.ts still 12.5,30.4` | Single frames in `out/video/still-*.png` for both framings |

The report lists the film's loudness and, for each narration line, how far the voice sits above the music and effects. `out/video/contact.png` and `out/video/contact-watch.png` hold one frame per second.
