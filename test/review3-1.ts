import { fail, read, session } from "./harness.ts";

// Counter-ultimate pose streaming: after a counter cut-in releases, neither fighter may draw a fallback or idle pose
// on any LIVE frame while its move is active (startup, beam or recovery). Checked both ways: Hana countering Kaiden
// on Inner Light (the original repro) and Kaiden countering Hana on Orion Hall.
const [LIVE, CUT_IN, IDLE] = [1, 2, 7];

function checkCounter(label: string, heroDown: boolean, chapter: number) {
  const s = session(true);
  const run = (steps: string) => {
    s.run(steps);
    if (s.sim.crash) fail(`${label}: crashed: ${JSON.stringify(s.sim.crash)}`);
  };
  run(`press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; ${heroDown ? "press down; wait 300ms; " : ""}press enter; set view.chapter ${chapter}; until view.mode == 4 8s`);
  run("press back; until view.fight.phase == 1 6s");
  run("set view.fight.cpu.meter 100; set view.fight.cpu.life 250; set view.fight.player.life 250; set view.fight.decision 0; set view.fight.sequence 0");
  run("until view.fight.phase == 2 2s; set view.fight.player.meter 100; until view.fight.phase == 1 2s");
  run("swipe down; until view.fight.phase == 2 1s");
  if (read(s, "view.fight.phase") !== CUT_IN) fail(`${label}: counter cut-in never started`);

  run("until view.fight.phase == 1 2s");
  if (read(s, "view.fight.phase") !== LIVE) fail(`${label}: counter cut-in never returned to LIVE`);

  let liveFrames = 0;
  let cpuBeamFrames = 0;
  let checkedFirst = false;
  for (let i = 0; i < 30; i++) {
    const phase = read(s, "view.fight.phase") as number;
    if (phase === LIVE) {
      liveFrames++;
      for (const [k, who] of ["player", "cpu"].entries()) {
        const state = read(s, `view.fight.${who}.state`) as number;
        if (state < IDLE) {
          const cast = `view.arena.casts[${k}]`;
          const shown = read(s, `${cast}.shown`) as number;
          const idle0 = read(s, `${cast}.idle0`) as number;
          const loaded = read(s, `${cast}.frames[${shown}]`) != null;
          if (!loaded || shown === idle0) {
            const age = read(s, `view.fight.${who}.age`) as number;
            fail(`${label}: LIVE frame ${liveFrames}: ${who} state=${state} age=${age} drew ${!loaded ? "fallback (unloaded pose " + shown + ")" : "idle pose"}`);
          }
          if (who === "cpu" && state === 6 && (read(s, "view.fight.cpu.age") as number) >= 6) cpuBeamFrames++;
        }
      }
      checkedFirst = true;
    } else if (checkedFirst) {
      break;
    }
    run("frames 1");
  }
  if (liveFrames === 0) fail(`${label}: no LIVE frames observed after counter cut-in`);
  if (cpuBeamFrames === 0) fail(`${label}: CPU ultimate never reached beam frames (age >= 6)`);
  console.log(`${label}: ${liveFrames} LIVE frames (${cpuBeamFrames} CPU beam frames), zero fallback or idle poses`);
}

checkCounter("Inner Light (Hana counters Kaiden)", false, 5);
checkCounter("Orion Hall (Kaiden counters Hana)", true, 4);
