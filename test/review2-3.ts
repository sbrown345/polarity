import { resolve } from "node:path";
import { report, sweep } from "../tools/spam.ts";
import { fail, read, session } from "./harness.ts";

// Every hero, chapter and single input repeated every 1 to 40 ticks: none may win a match from chapter 2 on.
const build = resolve(process.argv[2] ?? resolve(import.meta.dir, "../bin"));
const over = report(sweep(build + "/release/Polarity.prg"), 2);
if (over.length) fail(`${over.length} single-input matches won from chapter 2 on`);

// The reviewer's swipes: DOWN every 80 ms through the watch's own input, against chapter 1.
const s = session(true);
s.run("press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; press enter; until view.mode == 4 8s; press back; until view.fight.phase == 1 6s");
for (let n = 0; n < 400 && read(s, "view.mode") === 4 && !s.sim.crash; n++) s.run("swipe down; wait 80ms");
if (s.sim.crash) fail("crashed: " + JSON.stringify(s.sim.crash));
const wins = [read(s, "view.fight.player.wins"), read(s, "view.fight.cpu.wins")];
console.log("DOWN swipes 80 ms apart against chapter 1:", wins.join("-"));
if (wins[0] === 2) fail("the DOWN swipes won the match");
