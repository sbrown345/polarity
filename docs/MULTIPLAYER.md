# Two-watch multiplayer over ANT

Status: design. Nothing here is measured yet. The radio numbers are Garmin's channel maths, not fenix 9 Pro measurements.

## Why it fits

- **The fight is deterministic.** `Match` and `Fighter` step at a fixed 30 Hz on integers only. There is no `Math.rand`, no clock read and no float in the fight logic. Two watches fed the same inputs compute the same fight.
- **An input is tiny.** `Match.queue` takes one action per tick, an enum under 16, so a tick's input fits in 4 bits.
- **The sim has no side effects.** Sounds, vibration and effects come from the view reading state (`impactAge` and the like), not from `Match` or `Fighter`. Re-simulating ticks therefore can't double-fire them, as long as the view only reads the latest state.
- **The radio is enough for inputs.** `Toybox.Ant.GenericChannel` (listed for every fenix 9 Pro) sends 8-byte payloads each channel period. A period of 1092 gives 32768 / 1092 ≈ 30.0 Hz, one packet per logic tick. On an ANT channel the slave can answer in the master's slot, so one channel carries both directions.

## Packet (8 bytes, both directions)

| Byte | Content |
|---|---|
| 0 | tick number, low 8 bits |
| 1–6 | inputs for the last 12 ticks, 4 bits each, newest first |
| 7 | rolling 8-bit hash of the confirmed state at tick − 12, for desync detection |

Each packet repeats the last 12 ticks, about 400 ms. A lost packet costs nothing unless 12 in a row go missing. No acknowledged messages or bursts are needed during a fight. Bursts are used only for the pre-fight handshake (build id, fighter picks, stage, seed for the round order).

## Netcode, in two steps

1. **Lockstep with input delay.** Each watch applies an input `D` ticks after it is pressed, and steps tick `t` only once it holds both players' inputs for `t`. D starts at 3 (100 ms) and adapts to the measured round trip. This is the simplest correct version, and it shows whether the radio is steady enough.
2. **Rollback, if lockstep feels sluggish.** The watch steps on immediately with a predicted remote input (the remote's last input repeated). When the real input arrives and differs, it restores the snapshot from that tick and re-steps to now. That needs:
   - snapshot and restore of `Match` plus both `Fighter`s (about 100 integers) into a ring of 12 preallocated arrays, with no per-tick allocation;
   - a measured `Match.step` cost on the watch. A 6-tick rollback must fit in a frame's spare time, about 3 ms at 40 fps.

The view keeps the "every hit lands" feel either way. Hitstop already freezes the sim for a few ticks, which hides small corrections.

## Engine changes

- **Symmetric match.** `Match` has `player` and `cpu`. It needs two input sources instead, with `cpuIntent` as one source among local, remote and replay.
- **Fixed tick order.** Both watches must apply both inputs in the same order each tick, with the host as side 0. The local watch still sees its own fighter on its own side; the view mirrors for the guest.
- **State hash.** A cheap integer hash of `Match` and `Fighter` state, used for byte 7 and for tests.
- **Disconnect.** If no packet arrives for 2 s, pause the fight with a "link lost" card. After 10 s, return to the title screen.
- **Lobby.** HOST and JOIN appear on the select screen. Pairing uses ANT proximity search (`searchThreshold`), so the nearest watch joins and no device id has to be typed. Story mode stays single-player.

## mj changes (monkeyjump)

mj has no `Toybox.Ant` today. It needs:

- `Ant.GenericChannel`, `Ant.DeviceConfig`, `Ant.Message`, `sendBroadcast` and `onMessage`, emulated between **two sim instances in one process**, so one script drives both watches;
- per-link latency, jitter and loss settings, plus a packet log, so lag cases can be replayed;
- a determinism check: run the same two-watch script and fail if the two state hashes ever differ.

## Plan

| Step | Where | Done when |
|---|---|---|
| 1. ANT in mj, two linked sims | monkeyjump | A two-watch script exchanges packets with set latency and loss |
| 2. Radio probe on real hardware | `mj lab` experiment | Round trip, loss and gap tables at 30 Hz, both directions, during a full-load fight render |
| 3. Symmetric `Match`, state hash, replay check | polarity | The same input log gives identical hashes in two runs |
| 4. Lockstep netplay plus lobby | polarity | A full match between two sims at 100 ms delay with 5% loss, with no desync |
| 5. Two-watch playtest | hardware | Feel judged by hand. Then decide whether rollback is needed |
| 6. Rollback (only if needed) | polarity | Re-step cost measured on the watch; rollback of 6 ticks or less inside the frame budget |

Step 2 needs a second ANT device: a second Garmin watch, or an ANT USB stick on the Mac acting as the other side.

## Open questions

- Does `onMessage` arrive steadily between frames when `onUpdate` chains `requestUpdate`? Step 2 measures it.
- Is a GenericChannel refused while an ANT heart-rate strap is paired? Test with and without one.
- What does the radio cost in battery and frame time at 30 Hz? Measure both in step 2.
