// bun tools/duel.ts <out.mj> <hana|kaiden> [phrase,phrase,...] [reps per round, e.g. 2,1]
// Writes a scripted duel against the live chapter-1 CPU. The script can't react, so it ends with the
// match decided either way; if a CPU change sends it to a third round, regenerate it.
const [file, hero, cycleArg, repsArg] = process.argv.slice(2);
const pause = (ms: number) => `until view.fight.phase >= 3 ${ms}ms`;
const phrases: Record<string, string> = {
  walk: "hold up 500ms",
  dash: `swipe right; ${pause(300)}`,
  combo: `press enter; ${pause(90)}; tap 300 330; ${pause(140)}; swipe left; ${pause(900)}`,
  jabs: `press enter; ${pause(120)}; press enter; ${pause(200)}`,
  kick: `tap 300 330; ${pause(450)}`,
  heavy: `tap 300 200; ${pause(700)}`,
  anti: `swipe up; ${pause(800)}`,
  hop: `tap 100 200; ${pause(650)}`,
  back: `press down; ${pause(500)}`,
  fire: `swipe left; ${pause(950)}`,
  super: `swipe down; ${pause(1100)}`,
};
const cycle = (cycleArg ?? "back,combo,hop,super,walk,jabs,back,heavy,fire,dash,kick,anti,super").split(",");
const reps = (repsArg ?? "1,1").split(",").map(Number);
const lines = [
  `tap 233 39; press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; ${hero === "kaiden" ? "swipe left; wait 300ms; " : ""}press enter`,
  "until view.mode == 3 6s; expect view.mode == 3; until view.mode == 4 8s; expect view.mode == 4",
  Array(8).fill("press enter").join("; wait 150ms; "),
];
for (const n of reps) {
  lines.push("until view.fight.phase == 1 8s; expect view.fight.phase == 1");
  for (let i = 0; i < n; i++) lines.push(cycle.map(k => phrases[k]).join("; "));
  lines.push("until view.fight.phase >= 3 30s; expect view.fight.phase >= 3");
}
lines.push(`until view.mode == 5 12s; expect view.mode == 5; expect view.fight.lead.wins == 2; expect no warning /pool/; shot out/evidence/duel-${hero}.png`);
await Bun.write(file!, lines.join("\n") + "\n");
export {};
