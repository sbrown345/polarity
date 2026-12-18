import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { prg, scenarios } from "../perf.json";
import { POOL_LIMIT } from "./memory.ts";

const root = resolve(import.meta.dir, "..");
const out = resolve(root, "out/evidence");
const mj = resolve(process.env.MJ ?? resolve(root, "../monkeyjump"), "src/cli.ts");
const debug = "bin/Polarity.prg";
for (const dir of ["", "/perf", "/story-hana", "/story-kaiden", "/onboard"]) mkdirSync(out + dir, {recursive: true});

function run(name: string, ...args: string[]) {
  const r = Bun.spawnSync(["bun", mj, ...args], {cwd: root, stderr: "pipe"});
  const result = r.stdout.toString() + r.stderr.toString();
  if (!r.success) throw Error(name + " failed:\n" + result);
  return result;
}

async function spawnBounded(name: string, timeoutS: number, cmd: string[]) {
  const child = Bun.spawn(["perl", "-e", `alarm ${timeoutS}; exec @ARGV`, ...cmd], {cwd: root, stderr: "pipe"});
  const [text, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (code) {
    const timedOut = child.signalCode === "SIGALRM" || code === 142;
    const detail = err.trim() ? `:\n${err.trim()}` : "";
    throw Error(timedOut
      ? `${name} timed out after ${timeoutS}s${detail}`
      : `${name} failed (exit ${code}${child.signalCode ? `, ${child.signalCode}` : ""})${detail}`);
  }
  return text;
}

const script = async (file: string) => (await Bun.file(resolve(root, file)).text()).trim().split("\n").join("; ");
const jobs = new Set(process.argv.slice(2));
const wanted = (job: string) => !jobs.size || jobs.has(job);

for (const job of ["story", "moves"]) {
  if (!wanted(job)) continue;
  await Promise.all(["hana", "kaiden"].map(async hero => {
    const steps = await script(`test/${job}-${hero}.mj`);
    const log = run(job + " " + hero, "run", debug, steps);
    await Bun.write(`${out}/${job}-${hero}.log`, steps + "\n" + log);
    console.log(job, hero, log.trim().split("\n").at(-1));
  }));
}

if (wanted("onboard")) {
  const steps = await script("test/onboard.mj");
  const log = run("onboard", "run", debug, steps);
  await Bun.write(`${out}/onboard.log`, steps + "\n" + log);
  console.log("onboard", log.trim().split("\n").at(-1));
}

// Normal fighting holds 40 fps (p95 <= 25 ms); a super, an ultimate and the KO slow-mo, where the player can't act,
// may drop to p95 <= 40 ms with no frame over 50. Each scenario in perf.json carries its budget.
type Budget = {p95: number, max?: number};
const perf: Record<string, {fps: number, frameMs: {p50: number, p95: number, max: number}, watchMs: number, frames: number, budget: Budget}> = {};
if (wanted("perf") || wanted("record")) {
  const reports = await Promise.all(scenarios.map(async s => {
    const text = await spawnBounded(s.name, 360, ["bun", mj, "perf", prg, s.script + "; " + s.measure, "--json"]);
    return [s, text] as const;
  }));
  const over: string[] = [];
  for (const [s, report] of reports) {
    await Bun.write(`${out}/perf/${s.name}.json`, report);
    const {perf: p, status} = JSON.parse(report);
    const budget = s.budget as Budget;
    perf[s.name] = {fps: p.fps, frameMs: p.frameMs, watchMs: status.watchMs, frames: p.frames, budget};
    const ok = p.frameMs.p95 <= budget.p95 && (budget.max === undefined || p.frameMs.max <= budget.max);
    console.log(s.name.padEnd(9), String(p.fps).padEnd(6), "fps  p50", p.frameMs.p50, " p95", p.frameMs.p95, " max", p.frameMs.max,
      ` budget p95 <= ${budget.p95}${budget.max === undefined ? "" : `, max <= ${budget.max}`}`, ok ? "ok" : "OVER");
    if (!ok) over.push(s.name);
  }
  await Bun.write(`${out}/perf/summary.json`, JSON.stringify({prg, perf}, null, 2));
  if (over.length) throw Error("Over its frame budget: " + over.join(", "));
}

if (wanted("record")) {
  for (const s of scenarios.filter(s => s.name !== "neutral")) {
    const {watchMs} = perf[s.name]!;
    const from = Math.max(0, Math.floor(watchMs - 3200));
    const clip = `out/evidence/${s.name}-motion.png`;
    const log = run(s.name, "record", prg, clip, s.script + "; " + s.measure + "; frames 30", "--from", from + "ms", "--audio");
    await Bun.write(`${out}/${s.name}-motion.log`, log);
    console.log("recorded", clip);
  }
}

if (wanted("memory")) {
  const runs = [...["story", "moves"].flatMap(job => ["hana", "kaiden"].map(hero => `test/${job}-${hero}.mj`)), "test/counter-ultimate.mj", "test/onboard.mj"];
  const memory: Record<string, Record<string, number>> = {};
  const queue = [...runs];
  await Promise.all(Array.from({length: 2}, async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const t0 = Date.now();
      const text = await spawnBounded(file, 600, ["bun", "tools/memory.ts", prg, file]);
      const runPeaks = JSON.parse(text) as Record<string, number>;
      memory[file] = runPeaks;
      console.log("memory", file.padEnd(26), Math.max(0, ...Object.values(runPeaks)), "B", `(${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  }));
  const peaks: Record<string, number> = {};
  for (const run of Object.values(memory)) for (const [screen, bytes] of Object.entries(run)) peaks[screen] = Math.max(peaks[screen] ?? 0, bytes);
  console.table(peaks);
  await Bun.write(`${out}/memory.json`, JSON.stringify({limit: POOL_LIMIT, peaks, runs: memory}, null, 2));
  const over = Object.entries(peaks).filter(([, bytes]) => bytes > POOL_LIMIT);
  if (over.length) throw Error("Graphics pool over " + POOL_LIMIT + " bytes: " + over.map(([screen, bytes]) => `${screen} ${bytes}`).join(", "));
}
