import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";
import { fail, read, session } from "../test/harness.ts";

const out = resolve(import.meta.dir, "../out/evidence/captions");
mkdirSync(out, {recursive: true});
const game = session();

async function capture(name: string, top: number, height: number) {
  const file = `${out}/${name}.png`;
  game.run("shot " + file);
  const frame = PNG.sync.read(readFileSync(file));
  const crop = new PNG({width: frame.width, height});
  PNG.bitblt(frame, crop, 0, top, frame.width, height, 0, 0);
  await new Bun.Image(PNG.sync.write(crop)).resize(frame.width * 2, height * 2).png().write(`${out}/${name}-crop.png`);
}

for (let i = 0; i < 10; i++) {
  game.run(`until view.shot == ${i} 6s; wait 1300ms`);
  if (read(game, "view.shot") !== i) fail("Missed shot " + i);
  await capture("intro-" + String(i + 1).padStart(2, "0"), 268, 198);
}
console.log("10 intro captions");
for (const [hero, name] of ["hana", "kaiden"].entries()) {
  game.run(`set view.hero ${hero}`);
  for (let chapter = 0; chapter < 6; chapter++) {
    game.run(`set view.chapter ${chapter}; call view.startChapter 0; until view.mode == 4 10s; wait 350ms`);
    const lines = read(game, "view.captions.lines") as unknown[];
    for (let i = 0; i < lines.length; i++) {
      if (i > 0) game.run("press enter; wait 220ms");
      if (read(game, "view.fight.phase") !== 5 || read(game, "view.captions.index") !== i) {
        fail(`Missed ${name} chapter ${chapter + 1} line ${i + 1}`);
      }
      await capture(`${name}-${chapter + 1}-${String(i + 1).padStart(2, "0")}`, 62, 190);
    }
    console.log(name, chapter + 1, lines.length, "captions");
  }
}
if (game.sim.crash) fail(JSON.stringify(game.sim.crash));
