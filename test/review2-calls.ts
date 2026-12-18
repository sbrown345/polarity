import { fail, read, session } from "./harness.ts";

// A whole match with the merged announcer: every round reaches control within 2.2 s of its start, no call is cut by
// the sound after it, and an input made during "Fight!" (a press, or UP held) carries into control.
const gen = await Bun.file(import.meta.dir + "/../gen/source/Sounds.mc").text();
const names = gen.match(/enum \{([^}]*)\}/)![1]!.split(",").map(n => n.trim());
const lengths = JSON.parse(gen.match(/SOUND_MS = (\[[^\]]*\])/)![1]!) as number[];
const pad = Number(gen.match(/SOUND_PAD_MS = (\d+)/)?.[1] ?? 0);
const sfx = (name: string) => names.indexOf("SFX_" + name);
const CALLS = ["CALL_ROUND_ONE", "CALL_ROUND_TWO", "CALL_FINAL_ROUND", "CALL_FIGHT", "CALL_KO", "CALL_PERFECT"].map(sfx);
const [CALL, LIVE, JAB, RESULT_SCREEN] = [0, 1, 0, 5];

const s = session();
const sim = s.sim as unknown as {nowMs(): number, pressKey(key: string, ms: number): void, swipe(direction: string): void};
const plays: {id: number, at: number}[] = [];
let counts = (read(s, "view.feedback.counts") as number[]).slice();
const phase = () => read(s, "view.fight.phase") as number;
function frame() {
  s.run("frames 1");
  if (s.sim.crash) fail("crashed: " + JSON.stringify(s.sim.crash));
  const now = read(s, "view.feedback.counts") as number[];
  for (let i = 0; i < now.length; i++) if (now[i]! > counts[i]!) plays.push({id: i, at: sim.nowMs()});
  counts = now.slice();
}
function until(done: () => boolean, label: string, limit = 400) {
  for (let n = 0; n < limit && !done(); n++) frame();
  if (!done()) fail("never reached " + label);
}

function roundStart(round: number) {
  until(() => phase() === CALL, `round ${round}'s call`);
  const start = sim.nowMs();
  until(() => plays.some(p => p.id === sfx("CALL_FIGHT") && p.at >= start), `round ${round}'s "Fight!"`);
  return start;
}
function control(round: number, start: number) {
  until(() => phase() === LIVE, `round ${round}'s control`);
  const ms = sim.nowMs() - start;
  console.log(`round ${round}: control ${ms.toFixed(0)} ms after the round's start`);
  if (ms > 2200) fail(`round ${round} took ${ms.toFixed(0)} ms to reach control`);
}
function perfectKo(round: number) {
  s.run("set view.fight.held true; set view.fight.cpu.life 1; set view.fight.player.life 1000");
  sim.swipe("left");
  until(() => phase() >= 3, `round ${round}'s KO`, 200);
}

s.run("tap 233 39; press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; press enter; until view.mode == 4 8s; press back");
let start = roundStart(1);
control(1, start);
perfectKo(1);

start = roundStart(2);
sim.pressKey("enter", 100);
control(2, start);
const live = read(s, "view.fight.ticks") as number;
until(() => (read(s, "view.fight.ticks") as number) > live, "control's first tick", 5);
if (read(s, "view.fight.player.state") !== JAB) fail("the jab pressed during \"Fight!\" was lost");
console.log("a jab pressed during \"Fight!\" came out at control");
until(() => read(s, "view.fight.player.state") !== JAB, "the jab's end", 30);
perfectKo(2);
s.run("set view.fight.player.wins 1; set view.fight.cpu.wins 1");

start = roundStart(3);
const x = read(s, "view.fight.player.x") as number;
sim.pressKey("up", 1200);
control(3, start);
for (let n = 0; n < 6; n++) frame();
if ((read(s, "view.fight.player.x") as number) <= x) fail("UP held from \"Fight!\" didn't walk at control");
console.log("UP held from \"Fight!\" walks at control");
until(() => read(s, "view.fight.direction") !== 8, "UP's release", 60);
perfectKo(3);
until(() => read(s, "view.mode") === RESULT_SCREEN, "the result", 400);
for (let n = 0; n < 60; n++) frame();

// A call is cut when a sound other than the air starts before the call's own sound has ended.
const air = sfx("AIR");
const audible = (id: number) => lengths[id]! - pad;
let cuts = 0;
for (const [k, p] of plays.entries()) {
  if (!CALLS.includes(p.id)) continue;
  const next = plays.slice(k + 1).find(q => q.id !== air);
  const gap = next ? next.at - p.at : Infinity;
  console.log(`${names[p.id]} (${audible(p.id)} ms): next sound ${next ? `${names[next.id]} ${gap.toFixed(0)} ms later` : "none"}`);
  if (gap < audible(p.id)) cuts++;
}
if (cuts) fail(`${cuts} calls cut off by the next sound`);
