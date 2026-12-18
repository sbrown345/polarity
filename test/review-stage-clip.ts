import { PNG } from "pngjs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { scenarios } from "../perf.json";
import { fail, read, session, type Run, type Screen } from "./harness.ts";

// Arena.mc clips the sky and parallax layers behind each layer's solid rows. Every frame is compared with a session
// of the same build whose layers have no solid rows, so it draws the whole stage. Both sessions price nothing but the
// frame floor, so they stay in step frame for frame although the clipped one runs less code and paints fewer pixels.
// The only pixels allowed to differ lie under the solid layers' soft bottom edges, where the clipped stage repaints
// the sky but not the far layers' edges.
type Sim = {clock: number, opWeight: Float64Array, profile: {costs: Record<string, unknown>}, screenDc: {r: {setClip(...a: number[]): void}}};
// Arena.indexLayers: each parallax layer's fields, and where its solid rows are kept.
const LAYER_FIELDS = 9;
const SOLID_FIELD = 7;
const root = resolve(import.meta.dir, "..");
const out = resolve(root, "out/review-stage-clip");
const FRAME_MS = 21.7;
const SOFT_EDGE = 2;
const num = (v: unknown) => typeof v === "number" ? v : (v as {v: number}).v;

const split = (script: string) => script.split(";").map(s => s.trim()).filter(Boolean);
const neutral = scenarios.find(s => s.name === "neutral")!;
const chapterStages = readFileSync(resolve(root, "source/PolarityView.mc"), "utf8").match(/const CHAPTER_STAGES = \[([^\]]*)\]/)![1]!.split(",");
const cases: Record<string, string[]> = {};
for (const [chapter] of chapterStages.entries()) {
  const steps = split(neutral.script + "; " + neutral.measure + "; swipe left; frames 30; press up; frames 30");
  steps.splice(steps.findIndex(s => s.startsWith("until view.mode == 4")), 0, `set view.chapter ${chapter}`);
  cases["chapter" + (chapter + 1)] = steps;
}
for (const s of scenarios.filter(s => ["exchange", "super", "ultimate", "ko", "counter"].includes(s.name))) {
  cases[s.name] = split(s.script + "; " + s.measure);
}

// Per stage, the solid layers as [world y of the bottom edge less the floor, travel].
const solids = readFileSync(resolve(root, "gen/source/Stages.mc"), "utf8").split("\n").filter(l => l.includes("Rez.Drawables")).map(line =>
  [...line.matchAll(/\[Rez\.Drawables\.\w+, -?\d+, (-?\d+), \d+, (\d+), ([\d.]+), (-?\d+)\]/g)]
    .filter(m => Number(m[4]) >= 0).map(m => [Number(m[1]) + Number(m[2]) - 370, Number(m[3])] as const));

function floorEdge(s: Run) {
  const z = num(read(s, "view.arena.zoom")), fy = num(read(s, "view.arena.floorY")), shake = num(read(s, "view.arena.shakeY"));
  let edge = Infinity;
  for (const [bottom, travel] of solids[read(s, "view.arena.stage") as number] ?? []) edge = Math.min(edge, fy + bottom * z + shake * travel);
  return Math.floor(edge) - SOFT_EDGE;
}

function save(name: string, shot: Screen) {
  const png = new PNG({width: shot.w, height: shot.h});
  for (let i = 0; i < shot.px.length; i++) png.data.writeUInt32BE(((shot.px[i]! << 8) | 0xff) >>> 0, i * 4);
  mkdirSync(out, {recursive: true});
  writeFileSync(`${out}/${name}.png`, PNG.sync.write(png));
}

function check(name: string, steps: string[]) {
  const runs = [session(), session()] as const;
  for (const s of runs) {
    const sim = s.sim as unknown as Sim;
    for (const key of Object.keys(sim.profile.costs)) if (key !== "frameMin") delete sim.profile.costs[key];
    sim.opWeight.fill(0);
  }
  const clipped = (runs[0].sim as unknown as Sim).screenDc.r;
  const setClip = clipped.setClip.bind(clipped);
  let clips = 0;
  clipped.setClip = (...a: number[]) => { clips++; setClip(...a); };
  const whole = () => {
    if (read(runs[1], "view.mode") !== 4 || read(runs[1], "view.arena") == null) return;
    const n = read(runs[1], "view.arena.bgN") as number;
    for (let j = 0; j < n; j += LAYER_FIELDS) runs[1].step(`set view.arena.bgLayers[${j + SOLID_FIELD}] null`);
  };
  let frames = 0, below = 0;

  const compare = (label: string) => {
    if ((runs[0].sim as unknown as Sim).clock !== (runs[1].sim as unknown as Sim).clock) fail(`${label}: the sessions drifted apart`);
    const x = runs[0].sim.screenshot(), y = runs[1].sim.screenshot();
    const edge = read(runs[0], "view.mode") === 4 && read(runs[0], "view.arena") != null ? floorEdge(runs[0]) : x.h;
    let n = 0, x0 = x.w, y0 = x.h, x1 = -1, y1 = -1;
    for (let i = 0; i < x.px.length; i++) {
      if (x.px[i] === y.px[i]) continue;
      const px = i % x.w, py = (i - px) / x.w;
      if (py >= edge) { below++; continue; }
      n++;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    frames++;
    if (n) {
      save(name + "-clipped", x);
      save(name + "-whole", y);
      fail(`${label}: ${n} pixels above the floor's edge (y ${edge}) differ from the unclipped stage, in x ${x0}-${x1}, y ${y0}-${y1} (out/review-stage-clip)`);
    }
  };

  for (const step of steps) {
    const [verb, arg] = step.split(/\s+/);
    if (verb === "expect") continue;
    const count = verb === "frames" ? Number(arg) : verb === "wait" ? Math.ceil(parseFloat(arg!) * (arg!.endsWith("ms") ? 1 : 1000) / FRAME_MS) : 0;
    if (!count) {
      for (const s of runs) s.step(step);
      compare(`${name} after "${step}"`);
      whole();
    }
    for (let i = 0; i < count; i++) {
      for (const s of runs) s.step("frames 1");
      compare(`${name} at "${step}" frame ${i + 1}`);
      whole();
    }
  }
  if (!clips) fail(`${name}: the stage was never clipped, so the check compared nothing`);
  console.log(`${name}: ${frames} frames match the unclipped stage (${below} pixels below the floor's edge differ)`);
}

const only = process.argv[3];
if (only) check(only, cases[only]!);
else {
  const queue = Object.keys(cases);
  const failed: string[] = [];
  await Promise.all(Array.from({length: 4}, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const child = Bun.spawn(["bun", import.meta.path, process.argv[2] ?? resolve(root, "bin"), name], {stdout: "pipe", stderr: "pipe"});
      const text = (await new Response(child.stdout).text() + await new Response(child.stderr).text()).trim();
      console.log(text);
      if (await child.exited) failed.push(name);
    }
  }));
  if (failed.length) fail("the clipped stage differs in " + failed.join(", "));
}
