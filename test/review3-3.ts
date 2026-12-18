import { fail, poolSwitch, read, session } from "./harness.ts";

// Refusing the result portrait at the end of a deciding KO (OutOfGraphicsMemoryException) must not crash:
// the game reaches RESULT_SCREEN with screen == null and draws a readable text result.
const s = session(true);
const pool = poolSwitch(s);
s.run("press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; press enter; until view.mode == 4 8s; press back; until view.fight.phase == 1 6s; set view.fight.held true; set view.fight.player.wins 1; set view.fight.cpu.life 1; swipe left; until view.fight.phase == 3 3s; until view.fight.ticks >= 79 8s");
if (s.sim.crash) fail("crashed before result: " + JSON.stringify(s.sim.crash));

pool.full = true;
s.run("frames 8");
if (s.sim.crash) fail("crashed on result load: " + JSON.stringify(s.sim.crash));
if (read(s, "view.mode") !== 5) fail(`expected RESULT_SCREEN (mode 5), got ${read(s, "view.mode")}`);
if (pool.refused === 0) fail("pool refusal did not trigger during result load");
if (read(s, "view.screen") != null) fail("expected null screen bitmap under full pool");

// Check the text result actually painted lit text pixels on top of the dark fallback background.
const px = s.sim.screenshot().px;
let lit = 0;
for (let i = 0; i < px.length; i++) {
  const c = px[i]!;
  if (((c >> 16) & 255) > 120 || ((c >> 8) & 255) > 120 || (c & 255) > 120) lit++;
}
if (lit < 1500) fail(`text fallback drew only ${lit} bright pixels`);

// Pressing enter after the 600 ms debounce under a full pool still transitions to the next chapter without crashing.
s.run("wait 700ms; press enter; frames 3");
if (s.sim.crash) fail("crashed advancing from fallback result: " + JSON.stringify(s.sim.crash));
console.log(`result portrait refused (${pool.refused} allocations): no crash, text fallback drew ${lit} lit pixels`);
