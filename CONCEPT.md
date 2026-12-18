# POLARITY — concept

A one-on-one fighting game for the Garmin fenix 9 Pro (466x466 round AMOLED, touch plus five buttons). King of Fighters energy: big anime fighters, loud specials, screen-filling supers, parallax stages. The story and mood come from the Ra Contact (the Law of One sessions, 1981-84).

This file is the director's brief. STORY.md, ART.md and AUDIO.md grow out of it.

## Pillars

1. **Every hit lands.** Hit-stop, screen shake, flashes, sparks, a vibration pulse shaped to the move, and a sound that cracks. A light jab and a super must feel worlds apart.
2. **Anime spectacle.** Painted anime key art, cut-ins before supers, speed lines, afterimages, light that blooms off the AMOLED black.
3. **No judgement.** Two paths, both whole, both chosen. Neither fighter is the villain. The game never tells the player which path is right.
4. **Playable on a wrist.** One thumb per side. Specials come from simple gestures, not quarter-circles.

## The world (Law of One frame)

- The Creator knows Itself through every being. Each being chooses, in third density (the density of choice), how it will seek: **service to others** (radiating, the open hand) or **service to self** (magnetic, the closed fist). Both are paths to harvest. Ra calls the negative path "the path of that which is not", and still never condemns it.
- The **harvest** comes at the close of a 75,000-year master cycle. To graduate to fourth density a being must be polarized: at least 51% service to others, or at least 95% service to self. Most of humanity is "sinkholes of indifference" and repeats the cycle.
- The **veil of forgetting** keeps third-density beings from remembering they are the Creator, so their choices are real. Catalyst (pain, love, loss) is what polarizes.
- **Wanderers** are higher-density beings who incarnated here to help, forgot themselves behind the veil, and risk getting lost.
- Two great families serve the two paths: the **Confederation of Planets in the Service of the Infinite Creator** and the **Orion group**. Neither may break the Law of Confusion (free will). The Orion group may only answer a call.
- Mid-sixth density the negative path meets a wall: wisdom without love cannot go on, and those who walked it must turn. The paths join. The octave ends where it began.
- Places with weight: the Great Pyramid (built as an instrument of healing and initiation), Atlantis and its crystal temples, Maldek (the planet its people destroyed; the asteroid belt), Mars, the Orion Hall (our invention), the time/space inner planes.

Use these ideas with care and accuracy. Quote the sessions sparingly (a line or two, attributed), paraphrase the rest.

## The two fighters

Both are human, about 24, from Earth, at the moment of harvest. Names and details below are a start; STORY.md may refine them.

### HANA SOLENNE — "The Open Hand" (service to others)

- A Wanderer from sixth density who forgot. Grew up in Kyoto, trained in a flowing open-palm art. She never closes her fist.
- Look: white and pale gold fighting gi with a long flowing sash, bare forearms with faint green-ray light lines, dark hair with a single gold streak, a green ray pendant with a softly glowing oval emerald in a thin gold bezel. Aura: green heart-ray deepening to indigo and violet. Light geometry: hexagonal wings, mandala shields, petals of light.
- Feeling: calm, warm, ferocious when she protects. Her power grows the more she gives it away.
- Moves (draft): Heart Ray (green palm projectile), Rising Lotus (anti-air spin), Veil Step (light teleport), Mandala Guard (parry), super **Logos Bloom** (a pyramid of light unfolds), ultimate **Harvest Dawn** (sun rises behind her, the whole screen goes white-gold).

### KAIDEN VORR — "The Closed Fist" (service to self)

- Born into hard catalyst (a flooded coastal city, an orphanage, a gang). He chose to master rather than be mastered and has polarized past 95%: disciplined, utterly honest about what he wants, never cruel for fun. He believes separation is the truer path and that love is a leash.
- Look: long obsidian coat with crimson inner lining and sharp collar, black fingerless gauntlets with red sigils, white hair swept back, one eye that glows crimson, a thin crown of floating black geometry when powered up. Aura: deep red and black with violet-white sparks.
- Feeling: still, precise, magnetic. He pulls power and people toward himself.
- Moves (draft): Orion Lance (crimson spear projectile), Gravity Sigil (pull the opponent in), Abyss Step (shadow dash through), Iron Will (armoured strike), super **Crown of Separation**, ultimate **Maldek's Fall** (a planet cracks across the sky).

### The voice

A sixth-density social memory complex narrates the intro, story and endings in calm, formal speech, close to Ra's cadence ("We greet you in the love and in the light of the One Infinite Creator"), without claiming to be Ra.

## Story spine

The master cycle closes. Over every city the sky turns violet. The veil thins and the most polarized beings on Earth begin to remember. The Guardians open a place outside space/time, the Hall of the Harvest, and call the two most polarized seekers of each path to meet. Not to destroy each other: each is the other's catalyst, the one thing that can carry them past the threshold.

Hana and Kaiden fight across echoes of Earth's memory (Giza, Atlantis, the ruin of Maldek, a drowned Neo-Tokyo, the Orion Hall) and finally in the inner light. Each story mode ends with harvest for both. In the coda, beyond sixth density, they turn out to be two halves of one seeker, and the screen shows a single figure, half light, half shadow.

## Stages (parallax, at least 3 layers each)

1. **Giza, the hour of harvest**: the Great Pyramid with a capstone of light, violet aurora, desert dunes in front.
2. **Poseidia, Atlantis**: a sunken crystal temple, god-rays through water, broken columns.
3. **Maldek's ruin**: fighters on a floating rock in the asteroid belt, a shattered planet glowing behind.
4. **Drowned Neo-Tokyo**: a flooded rooftop in rain, neon, a column of light descending.
5. **The Orion Hall**: obsidian void, red stars, a throne of geometry (Kaiden's home stage).
6. **The Inner Light**: an endless mandala (final).

Ship at least 3 for now; the rest follow.

## Screens and media

- Title screen, character select (big portraits), VS screen, round call ("ROUND 1 / UNITY" style), super cut-ins, KO, win quotes, story panels, endings, credits.
- Posters: one per fighter and one versus key art, full resolution in `art/`.
- Intro video: about 30-45 s, anime style, built from painted keyframes with camera moves and effects; an MP4 in `media/` and an in-game version on the watch.
- Music: separate MP3 files (title, each fighter's theme, final battle, ending). The watch plays sound effects in game; music lives as MP3s.

## On the watch

- 466x466 round screen: keep the fight inside the circle. The camera follows the fighters; the stage scrolls in parallax.
- Input (draft, the engine prototype settles it): left buttons move, right buttons attack, touch gestures for specials and dashes. There is always a way to pause and to exit. Never rely on holding LIGHT (on the fenix 9 Pro a long hold starts an SOS).
- Vibration is part of the feel: short taps for light hits, heavy pulses for supers, a pattern for KO.
- Frame budget: aim for 30 fps on watch costs in mj (release build), never under 20 during a super.
