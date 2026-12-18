# Polarity Audio Listening Review 4 (Chatterbox Second Audition)

## Audio Input Verification

I can listen to the `.wav` files directly. Concrete timestamped verification from this batch:
- In [announcer-chatter2.wav](../out/audio/announcer-chatter2.wav) (`14.537 s`), I hear an energetic `"Fight!"` ending on a crisp `-t` over the `t=0` impact thump (`0.000–0.764 s`), `"Round ONE!"` (`1.764–2.743 s`), a normal spoken-shouted `"Round two!"` (`3.743–4.570 s`), `"FINAL ROUN-"` missing its trailing `-d` (`5.570–6.694 s`), one continuous shouted `"K.O.!"` (`7.694–8.577 s`), an explosive `"PERFECT!"` (`9.577–10.236 s`), `"Hana... WINS!"` (`11.236–12.453 s`), and `"KYE-dan wins!"` mispronouncing the first syllable as `/kaɪ/` (`13.453–14.537 s`).
- In [takes-kaiden_wins.wav](../out/audio/takes-kaiden_wins.wav) (`7.539 s`), I hear `"KYE-dan wins!"` (`0.000–1.084 s`, `kaiden_wins-2`), `"KYE-dan wins!"` (`2.084–3.227 s`, `kaiden_wins-9`), clean `"KAY-den wins!"` (`4.227–5.396 s`, `kaiden_wins-8`), and `"KAY-tn wins!"` with a swallowed `-d-` (`6.396–7.539 s`, `kaiden_wins-3`).

---

## Whole-Set Verdict

- **Winning Set Score (on a small watch speaker):** **8 / 10**
- **Reaches 8+?** **Yes** — once `picks` in [tools/audio.ts](../tools/audio.ts#L357-L366) swaps `final_round` → `final_round-8` and `kaiden_wins-2` → `kaiden_wins-8`. (The worker's automatic reel [announcer-chatter2.wav](../out/audio/announcer-chatter2.wav) does **not** reach 8 as-is because of those two broken auto-picks, scoring **6.5 / 10**.)
- **Do the calls sound like one person?** **Yes.** All eight winning takes share the same gritty male arena-MC timbre. The four `exaggeration=0.95` peak takes (`round_one`, `ko3`, `perfect`, `hana_wins`) push harder into stadium rasp than the four `0.75` takes (`fight-14`, `round_two-8`, `final_round-8`, `kaiden_wins-8`), which reads naturally as one announcer leaning into the climaxes rather than two different voices (unlike mixing `joe` and `chatter` in [listening-review-3.md](../docs/listening-review-3.md)).
- **Watch-speaker clarity:** The review-4 processing chain (`130 Hz` high-pass, `+3.5 dB` at `3.15 kHz`, `6.5 kHz` roll-off, tighter compression/tanh drive, `0.45` hall, `0.16/0.10/0.05` echo, and `atempo <= 1.35x`) cleanly fixes review 3's hall wash, `atempo` garble, and Piper `5 kHz` sibilance.

---

## Per-Call Decisions

Reference comparison: [announcer-joe.wav](../out/audio/announcer-joe.wav) (`13.542 s`) remains clean and consistent (`7 / 10`), with accurate `"KAY-den wins"` (`12.454–13.542 s`), but every call sounds like a calm studio narrator rather than a KOF referee (`Fight` `0.000–0.639 s`, `K.O.` `7.075–7.717 s`, `Perfect` `8.717–9.462 s`). Every winning Chatterbox take below beats `joe` on arena energy without sacrificing intelligibility.

| Call | Winner | Score | Required Check | Notes on Reel & Runners-up |
| --- | --- | ---: | --- | --- |
| `fight` | **`fight-14`** | **8.5 / 10** | **"Fight" ends on a `t`?** **Yes** | [takes-fight.wav](../out/audio/takes-fight.wav): `fight-14` (`0.000–0.764 s`) delivers a bold, dramatic `"Fiiight!"` with a crisp `-t` release. `fight-15` (`1.764–2.385 s`) also ends on `-t` but feels clipped (`375 ms` speech); `fight-4` (`3.385–4.042 s`) has lower energy (`exag=0.6`) and a softer onset. |
| `round_one` | **`round_one`** | **8.5 / 10** | — | [takes-round_one.wav](../out/audio/takes-round_one.wav) (`0.000–0.979 s`): Big, punchy `"Round ONE!"`. Lifting the review-3 `510 ms` squash lets the `755 ms` speech breathe cleanly with zero `atempo` rush. |
| `round_two` | **`round_two-8`** | **8 / 10** | **"Round two" said normally?** **Yes** | [takes-round_two.wav](../out/audio/takes-round_two.wav): `round_two-8` (`0.000–0.827 s`) is crisp, weighty, and completely natural `"Round two!"`, matching `round_one`'s voice. `round_two-9` (`3.628–4.397 s`) is also normal but slightly thinner/faster; `round_two-2` (`1.827–2.628 s`) mangles `"Round"` (`"uh-hoo"`); `round_two-6` (`5.397–6.566 s`) stretches `"two"` into a warped rising contour. |
| `final_round` | **`final_round-8`** | **8 / 10** | — | [takes-final_round.wav](../out/audio/takes-final_round.wav): `final_round-8` (`2.124–3.147 s`) delivers a deep, authoritative `"Final round!"` with a clean final `-d` and no `atempo` compression (`785 ms` speech). **Auto-pick `final_round` (`0.000–1.124 s`, `5.570–6.694 s` in `announcer-chatter2.wav`) fails:** it drops the `-d` (`"FINAL ROUN-"`) and hits `atempo` squeezing. `final_round-2` (`4.147–5.025 s`) is clean but lighter; `final_round-7` (`6.025–7.131 s`) is too calm (`exag=0.6`). |
| `ko` | **`ko3`** | **8.5 / 10** | **K.O. is one shout?** **Yes** | [takes-ko.wav](../out/audio/takes-ko.wav): `ko3` (`0.000–0.883 s`) lands as one continuous, ferocious anime shout (`"K.O.!"`) with the `5 ms` crossfade closing the old raw pause cleanly. `ko-2` (`1.883–2.832 s`) splits into two dips with a weak `-40.7 dBFS` tail; `ko-9` (`3.832–4.748 s`) has a soft/breathy `K` onset behind the impact; `ko-6` (`5.748–6.689 s`) hallucinates an extra syllable (`"Kay-yo-go"`). |
| `perfect` | **`perfect`** | **9 / 10** | — | [takes-perfect.wav](../out/audio/takes-perfect.wav) (`0.000–0.659 s`): Explosive, razor-sharp `"PERFECT!"`. The shortened `45 ms` gap and tighter `0.45` hall keep it tight and vivid. |
| `hana_wins` | **`hana_wins`** | **8.5 / 10** | — | [takes-hana_wins.wav](../out/audio/takes-hana_wins.wav) (`0.000–1.217 s`): Clean `"HAH-nuh"` followed by a booming `"WINS!"`. The `45 ms` trimmed pause keeps the dramatic beat without dead air. |
| `kaiden_wins` | **`kaiden_wins-8`** | **8 / 10** | **Kaiden is `KAY-den`?** **Yes** | [takes-kaiden_wins.wav](../out/audio/takes-kaiden_wins.wav): `kaiden_wins-8` (`4.227–5.396 s`) clearly pronounces **`"KAY-den wins!"`** (`/keɪdən/`), matching `round_two-8` and `final_round-8` (all seed `83`, `exag=0.75`). **Auto-pick `kaiden_wins-2` (`0.000–1.084 s`, `13.453–14.537 s` in `announcer-chatter2.wav`) and `kaiden_wins-9` (`2.084–3.227 s`) fail:** both say **`"KYE-dan wins!"`** (`/kaɪdən/`), fooling the F2 midpoint heuristic. `kaiden_wins-3` (`6.396–7.539 s`) glottalizes the `d` into `"KAY-tn wins!"`. |

---

## Required Selection Changes & Processing Notes (With Timestamps)

### 1. Required Pick Swaps (Before Shipping `chatter2`)
In [tools/audio.ts](../tools/audio.ts#L357-L366), update `picks`:
- **`final_round` → `final_round-8`:** Fixes the truncated `-d` in [announcer-chatter2.wav](../out/audio/announcer-chatter2.wav) at `6.35–6.55 s` (`"FINAL ROUN-"`). Also trims clip length from `1,124 ms` to `1,023 ms`.
- **`kaiden_wins-2` → `kaiden_wins-8`:** Fixes the `"KYE-dan"` mispronunciation in [announcer-chatter2.wav](../out/audio/announcer-chatter2.wav) at `13.45–13.95 s`. Note that `kaiden_wins-8` is `1,169 ms` (`85 ms` longer than `kaiden_wins-2` at `1,084 ms`), and combined with `final_round-8` being `101 ms` shorter, the projected bank size drops by `512` bytes from `603,604` bytes.

### 2. Processing Fixes Still Needed?
**No blocking processing fixes are required** to clear `8 / 10`. Two minor, optional polish items observed by ear:
- **`t=0` impact overlap on `fight-14` (`0.000–0.184 s` in [takes-fight.wav](../out/audio/takes-fight.wav)) and `ko3` (`0.000–0.184 s` in [takes-ko.wav](../out/audio/takes-ko.wav), `7.694–7.878 s` in [announcer-chatter2.wav](../out/audio/announcer-chatter2.wav)):** The `184 ms` opening `232 → 67 Hz` drop (`gain 0.17`) slightly masks the initial `F-` and `K-` consonants compared to the dry/screened clips (`screen-fight-14.wav`, `screen-ko3.wav`) and puts low-mid weight onto the watch speaker's limiter right at syllable onset. Optional tweak: trim the `drop` gain slightly (`0.17 → ~0.11`) or high-pass the impact layer around `110 Hz` so the `F-` and `K-` attacks pop even more cleanly.
- **No splice/trim glitches on crossfaded takes:** `ko3` (`0.18–0.32 s` in [takes-ko.wav](../out/audio/takes-ko.wav)) and `hana_wins` (`0.42–0.50 s` in [takes-hana_wins.wav](../out/audio/takes-hana_wins.wav)) join cleanly with no audible click or cut.
