// bun tools/spam.ts [prg] [--bar CHAPTER] [--offsets N]
// Plays full matches in which the player repeats one input every N ticks (N from 1 to 40, at one or more offsets),
// for both heroes, every input and every chapter, stepping the release build's Match directly. Exits 1 if any such
// match is won from chapter --bar on (default 2): the CPU has to answer a repeated move, whatever its cadence.
import { resolve } from "node:path";

const mj = resolve(process.env.MJ ?? resolve(import.meta.dir, "../../monkeyjump"), "src");
const {Session} = await import(mj + "/session.ts");
const {resolvePath} = await import(mj + "/sim/debug.ts");

// Match.mc's move enum, and the phase that follows a decided match.
export const INPUTS: Record<string, number> = {JAB: 0, KICK: 1, HEAVY: 2, SPECIAL: 3, ANTIAIR: 4, DOWN: 5, DASH: 11, HOP: 12};
const RESULT = 4;
const LIMIT = 9000;

export interface Spam { hero: string, chapter: number, input: string, every: number, offset: number, wins: [number, number] }

export function sweep(prg: string, offsets = 1, chapters = [1, 2, 3, 4, 5, 6]) {
  const s = new Session(prg) as unknown as {start(): void, run(script: string): unknown, step(step: string): unknown, sim: unknown};
  s.start();
  const read = (path: string) => resolvePath(s.sim, path) as number;
  const results: Spam[] = [];
  for (const chapter of chapters) for (const hero of ["hana", "kaiden"]) for (const [input, id] of Object.entries(INPUTS)) {
    for (let every = 1; every <= 40; every++) for (let k = 0; k < offsets; k++) {
      const offset = Math.floor(every * k / offsets);
      s.run(`set view.hero ${hero === "hana" ? 0 : 1}; set view.chapter ${chapter - 1}; call view.startChapter 0; call view.fight.begin`);
      for (let n = 0; n < LIMIT && read("view.fight.phase") !== RESULT; n++) {
        if (n % every === offset) s.step(`call view.fight.queue ${id}`);
        s.step("call view.fight.step");
      }
      results.push({hero, chapter, input, every, offset, wins: [read("view.fight.player.wins"), read("view.fight.cpu.wins")]});
    }
  }
  return results;
}

export function report(results: Spam[], bar: number) {
  const won = results.filter(r => r.wins[0] === 2);
  for (const chapter of [...new Set(results.map(r => r.chapter))]) {
    const all = results.filter(r => r.chapter === chapter);
    console.log(`chapter ${chapter}: the spam won ${won.filter(r => r.chapter === chapter).length} of ${all.length} matches`);
  }
  for (const r of won) console.log(`  won: chapter ${r.chapter}, ${r.hero}, ${r.input} every ${r.every} ticks from tick ${r.offset}, ${r.wins.join("-")}`);
  return won.filter(r => r.chapter >= bar);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const option = (name: string, fallback: number) => {
    const at = args.indexOf(name);
    return at < 0 ? fallback : Number(args.splice(at, 2)[1]);
  };
  const bar = option("--bar", 2);
  const offsets = option("--offsets", 1);
  const prg = resolve(args[0] ?? resolve(import.meta.dir, "../bin/release/Polarity.prg"));
  const over = report(sweep(prg, offsets), bar);
  if (over.length) {
    console.error(`${over.length} single-input matches won from chapter ${bar} on`);
    process.exit(1);
  }
}
