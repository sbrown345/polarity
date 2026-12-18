import { changed, fail, poolSwitch, read, session } from "./harness.ts";

// A fight with a graphics pool that refuses every new bitmap: poses go missing, the banners, the cut-in art and its
// move name can't load, and a new arena can't make its scratch buffer. Nothing may crash, both fighters stay drawn,
// and the missing poses come back once the pool has room.
const s = session();
const pool = poolSwitch(s);
const crashed = () => { if (s.sim.crash) fail("crashed: " + JSON.stringify(s.sim.crash)); };
// Poking age and frames skips Fighter.enter and Cast.need, which clear the cast's cached pose; clear it here too.
const idle = () => s.run("set view.fight.player.age 0; set view.fight.cpu.age 0; set view.arena.casts[0].lastEntered -1; set view.arena.casts[1].lastEntered -1; frames 1");
const screen = () => s.sim.screenshot().px.slice();

s.run("press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; press enter; until view.mode == 4 8s; press back; until view.fight.phase == 1 6s; set view.fight.held true; wait 500ms");
idle();
const before = screen();
const poses = (await Bun.file(import.meta.dir + "/../gen/source/Poses.mc").text()).match(/enum \{([^}]*)\}/)![1]!.split(",").map(p => p.trim());
const idleFrames = read(s, `view.arena.casts[0].clips[${poses.indexOf("POSE_IDLE")}]`) as number[];
pool.full = true;
s.run("set view.arena.casts[0].frames[*] null; set view.arena.casts[0].curBmp null; frames 3");
idle();
crashed();
const lost = changed(before, screen(), 466, 130);
console.log("Hana's poses gone with a full pool:", lost, "pixels changed below the HUD");
if (lost > 400) fail(`Hana vanished: ${lost} pixels changed when her poses went missing`);

pool.full = false;
s.run("frames 40");
crashed();
const back = idleFrames.filter(i => read(s, `view.arena.casts[0].frames[${i}]`) != null).length;
console.log("idle poses back after the pool had room:", back, "of", idleFrames.length);
if (!idleFrames.length || back < idleFrames.length) fail("the missing idle poses never came back");

pool.full = true;
s.run("set view.arena.banner null; set view.arena.bannerId -1; call view.fight.begin; frames 12; shot out/evidence/review2-5-call.png; frames 18");
crashed();
s.run("until view.fight.phase == 1 3s; set view.fight.player.meter 100; swipe down; until view.fight.phase == 2 2s; frames 10; shot out/evidence/review2-5-cutin.png");
crashed();
if (read(s, "view.fight.phase") !== 2) fail("no cut-in under a full pool");
s.run("until view.fight.phase == 1 3s; frames 30");
crashed();
console.log("round call and cut-in under a full pool: no crash,", pool.refused, "bitmaps refused");

pool.full = false;
s.run("call view.startChapter 0; frames 1");
pool.full = true;
s.run("until view.mode == 4 8s; frames 5");
crashed();
if (read(s, "view.mode") !== 4) fail("the chapter never started with a full pool");
pool.full = false;
s.run("press back; until view.fight.phase == 1 6s; frames 60");
crashed();
for (const i of [0, 1]) if (read(s, `view.arena.casts[${i}].fallback`) == null) fail(`fighter ${i} has no pose after the pool cleared`);
if (read(s, "view.arena.skyBmp") == null) fail("stage sky never recovered after the pool cleared");
for (let i = 0; i < 5; i++) if (read(s, `view.arena.scenery[${i}]`) == null) fail(`stage layer ${i} never recovered after the pool cleared`);
console.log("new arena under a full pool: no crash; fighters and all 5 stage layers drawn once the pool had room");
