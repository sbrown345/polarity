# Polarity art direction

## Shared prompt

Original modern anime fighting-game art. Confident tapered ink, broad clean cel shadows, sharp rim light, rich local colour, deep ink blacks. In scenes use painterly atmosphere, controlled bloom and directional speed strokes. Readable at wrist size. No text, letters, numbers, logos, watermark or signatures. No borrowed characters or franchise styling.

The [manifest](art/raw/MANIFEST.md) gives each shot its own prompt after this prefix. Use the original design sheets as image references for every appearance, including close shots. Never feed a later interpretation back as the model.

## Casting

Hana has a gold flame of hair over her right temple. Keep the cut short enough to show her neck when she turns. The dark teal belt separates white trousers and gi even at a distance. Two gold tails show which way she just moved. Her jade forearm lines run out toward the fingertips. Leave daylight between palm and cheek. She never closes a fist. Her gold chain holds a green ray stone over her heart. The smooth oval emerald cabochon glows softly from within a thin gold bezel. Leave the stone unmarked.

Kaiden's hair rises away from his brow. His right iris burns red. The other stays grey. A raised red collar cuts into the white of his hair in profile. Keep his arms bare above long gloves. A red hollow diamond marks each glove and a steel diamond closes his belt. Light catches the toes of his boots. His coat splits into two heavy black planes with red undersides. Save the floating crown for the moment he draws power.

Both are 24. Give them equal space, equal care in the eyes and the same warmth in their skin. Hana's light spreads. Kaiden pulls the dust in. At the point of contact, both colours burn to white.

## Numbered shots

1. Put the full turnarounds side by side for review. Read the bob against the spikes, the narrow gold streamers against the heavy black coat.
2. Make each solo poster tall. Put the shared poster's point of contact on the centre line. Leave a dark pocket of sky above the title faces for the engine's type.
3. Frame both selection portraits at the chest. For the cut-ins, drop the chin out of frame and drive the eye line across the long edge.
4. Build Giza in five passes. The sky carries the aurora. The far plane holds the capstone. Dunes cross its base. Stone paving carries the fighters. Fragments at the bottom skim past the camera.
5. Shoot the fights in profile. Every fighter looks right. Keep the soles at a common baseline and preserve head size through crouches, lunges and falls.
6. Paint the opening in widescreen. The numbered frames follow the prologue in STORY.md.

## Review

Run `bun tools/contact.ts` from the checkout. It prints dimensions in sheet order and writes a PNG for each populated section in `out/contact/`. The two fighter sheets use 150-pixel cells. Check the fingers and feet against the master before judging the silhouette at watch size.

## Assembly notes

The built-in image generator painted every master. The contact sheets and PNG preparation use Bun. The generator varies the green channel even on a requested flat key. The delivered cutouts use opaque, exact RGB `255, 0, 255` for all background pixels. Key before reducing the images. Otherwise the resize filter mixes pink into the outlines.

All sprite files use a 1120 by 800 canvas. Put the origin at x 520 and y 780, just below the feet. Mirror around that point for a left-facing actor. An upright figure occupies about 665 source pixels. Set that height to 170 pixels in the fight. The profile uses the visible eye for Kaiden's red glint on either side. Keep his own right eye red in head-on shots.

Read the frame suffixes upwards from zero. Idle settles back into guard. Walk goes from reach through the passing step to the next plant. Jab, kick, heavy, special and antiair go from windup through contact to recovery. The original heavy and antiair strikes now occupy frame 1. Knockdown starts on the ground, then rises onto one knee. Hold the first frame for a KO. Use the final super pose for the flash. Keep the projectile, crown and trails on separate engine layers.

| Animation | Hana frames | Kaiden frames |
| --- | ---: | ---: |
| idle | 3 | 3 |
| walk | 3 | 3 |
| dash | 1 | 1 |
| jab | 3 | 3 |
| kick | 3 | 3 |
| heavy | 3 | 3 |
| special | 3 | 3 |
| antiair | 3 | 3 |
| super | 3 | 3 |
| block | 1 | 1 |
| hit | 1 | 1 |
| knockdown | 2 | 2 |
| win | 1 | 1 |
| intro | 1 | 1 |

Every stage has five layers. They each measure 2172 by 724. Register their centres together. Draw sky, far, mid, near, fighters, then fore. At Giza the dunes and pyramid sit higher than in the first render so that the terrace leaves both in view. The top of the terrace is three quarters down the frame. Place the soles about four fifths down. Scroll the nearest rubble fastest. Keep the camera inside the painted edges.

The [chapter captures](docs/evidence/art2/) show the simulated watch at rest. Key the four moving layers before resizing. Keep the back edge of the floor above the soles at y = 370 and the foreground silhouettes below them.

Batch 2 supplies all five new stages, 37 [effect frames](art/SPEC.md#effects) and 17 new fighter poses. The [anatomy review](art/raw/ANATOMY.md) covers the replacement posters, screens, opening shots and new poses. The engine still needs to load the painted effects and bring the fight within the [graphics budget](art/SPEC.md#screens).

The title has room above the faces for the logo. Put the baseline of the logo in the upper third. Both selection busts look right. Flip the opposing slot for the versus screen.

## Opening frames

The [film script](STORY.md#opening-film) gives the timing, camera and voice for each painting. Each file is in `art/raw/intro/`.

| Shot | File | Focus |
| --- | --- | --- |
| 01 | `shot_01.png` | Earth's night rim under violet light |
| 02 | `shot_02.png` | The Great Pyramid's gold apex |
| 03 | `shot_03.png` | A crystal in the drowned temple |
| 04 | `shot_04.png` | A roof above the flood |
| 05 | `shot_05.png` | The steel hatch in the rain |
| 06 | `shot_06.png` | Hana hears the knock |
| 07 | `shot_07.png` | Kaiden sees the keys |
| 08 | `shot_08.png` | Maldek breaks apart |
| 09 | `shot_09.png` | The fist meets the palm |
| 10 | `shot_10.png` | Two faces above Giza |

## Rejected poses

Kaiden's first special put a streak of pink light through the key colour. A new three-frame strip gives the punch an empty background. The third cell of his first power-up strip opened both hands. Use the raised fist from his reaction strip for the final beat instead.

I discarded Hana jabs where the forearm met the belt or the strike stayed extended through recovery. I also discarded strips with extra gold tails and poses where the far elbow vanished behind the torso. In the final recovery she draws her lead hand back beside her face.
