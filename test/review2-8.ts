import { fail, read, session } from "./harness.ts";

// At maximum separation, for both heroes: every opaque pixel that Cast.paint or Cast.paintAt draws lands inside the round screen,
// through the round call, standing, walking, every move, being hit, and a free CPU. mj's overdraw hook tells which
// draw painted each pixel, outside the circle too. Frames with screen shake are left out: the shake moves the whole
// scene by a few pixels on purpose. And no fight frame leaves a pixel of the round screen unpainted: the camera zooms out
// below 1x for wide moves, where the backdrop has to stretch over what the stage layers no longer cover.
type Canvas = {w: number, h: number, owner?: Uint32Array, paints?: Uint16Array, drawNo: number, blended: boolean};
type Frame = {fn: {name: string, owner: {name?: string} | null}};
const R = 233;
const num = (v: unknown) => typeof v === "number" ? v : (v as {v: number}).v;
const ring: number[] = [], disc: number[] = [];
for (let y = 0; y < 466; y++) for (let x = 0; x < 466; x++) ((x + 0.5 - R) ** 2 + (y + 0.5 - R) ** 2 > R * R ? ring : disc).push(y * 466 + x);

for (const hero of [0, 1]) {
  const s = session();
  const sim = s.sim as unknown as {screen: Canvas, overdraw: unknown, vm: {frames: Frame[]}};
  let outside = 0, frames = 0, fought = 0, worst = "", bare = 0, bareWorst = "";
  let shaking = false;
  sim.overdraw = {
    begin(cv: Canvas) {
      cv.owner = new Uint32Array(cv.w * cv.h);
      cv.paints = new Uint16Array(cv.w * cv.h);
      cv.drawNo = 1;
      shaking = read(s, "view.arena.shakeX") !== 0 || read(s, "view.arena.shakeY") !== 0;
    },
    draw(cv: Canvas) {
      if (cv !== sim.screen || !cv.owner) return;
      const top = sim.vm.frames.at(-1)?.fn;
      if (!shaking && read(s, "view.mode") === 4 && (top?.name === "paint" || top?.name === "paintAt") && top.owner?.name === "Cast") {
        fought++;
        let n = 0;
        for (const i of ring) if (cv.owner[i] === cv.drawNo) n++;
        if (n > 0) {
          outside += n;
          worst = `${n} px at gap ${(read(s, "view.fight.cpu.x") as number) - (read(s, "view.fight.player.x") as number)}, zoom ${num(read(s, "view.arena.zoom")).toFixed(3)}, ` +
            `states ${read(s, "view.fight.player.state")}/${read(s, "view.fight.cpu.state")}, phase ${read(s, "view.fight.phase")}`;
        }
      }
      cv.drawNo++;
      cv.blended = false;
    },
    finish(cv: Canvas) {
      if (cv === sim.screen) frames++;
      if (cv === sim.screen && cv.owner && read(s, "view.mode") === 4) {
        let n = 0;
        for (const i of disc) if (cv.owner[i] === 0) n++;
        if (n > 0) {
          bare++;
          bareWorst = `${n} px at zoom ${num(read(s, "view.arena.zoom")).toFixed(3)}, cam ${num(read(s, "view.arena.cam")).toFixed(0)}`;
        }
      }
      cv.owner = cv.paints = undefined;
    },
  };
  const apart = "set view.fight.player.x -999; set view.fight.cpu.x 999; wait 700ms";
  s.run(`press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; ${hero ? "press down; wait 300ms; " : ""}press enter; until view.mode == 4 8s; press back; until view.fight.phase == 1 6s`);
  if (read(s, "view.fight.phase") !== 1 || read(s, "view.hero") !== hero) fail(`hero ${hero}: the fight never started`);
  s.run(`set view.fight.held true; ${apart}; wait 1s; press down; wait 700ms; hold up 600ms; ${apart}`);
  for (const move of ["swipe left; wait 1200ms", "swipe up; wait 1000ms", "press enter; wait 500ms", "tap 330 200; wait 900ms",
                      "tap 330 400; wait 700ms", "tap 100 200; wait 1000ms", "swipe right; wait 700ms"]) s.run(`${move}; ${apart}`);
  s.run(`set view.fight.held false; ${apart}; press down; wait 600ms; press down; wait 600ms; press down; wait 600ms; press down; wait 600ms; wait 3s`);
  if (s.sim.crash) fail("crashed: " + JSON.stringify(s.sim.crash));
  const gap = (read(s, "view.fight.cpu.x") as number) - (read(s, "view.fight.player.x") as number);
  console.log(`hero ${hero}: ${frames} frames, ${fought} pose draws checked, ${outside} fighter pixels outside the round screen${worst ? "; worst frame " + worst : ""}`);
  if (fought === 0) fail(`hero ${hero}: no fighter draw was checked`);
  if (outside > 0) fail(`hero ${hero}: fighters left the round screen (${worst})`);
  if (bare > 0) fail(`hero ${hero}: ${bare} fight frames left part of the round screen unpainted (${bareWorst})`);
  if (gap < 150) console.log(`  (the free CPU closed in to ${gap})`);
}
