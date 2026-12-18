import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fail, read, session } from "./harness.ts";

// During a KO (ROUND_END), every opaque pixel in both the winner's and loser's head boxes must stay inside the 466x466
// round screen. Checked for both heroes winning, at max separation (220), close range (65), and CPU wins.
const root = resolve(import.meta.dir, "..");
const posesMc = readFileSync(resolve(root, "gen/source/Poses.mc"), "utf8");
const INV_POSE_SCALE = Number(posesMc.match(/INV_POSE_SCALE = ([0-9.]+)/)![1]);
const R = 233;
const num = (v: unknown) => typeof v === "number" ? v : (v as {v: number}).v;

const headPtsCache = new Map<string, [number, number][]>();

function headPoints(name: string): [number, number][] {
  let pts = headPtsCache.get(name);
  if (pts) return pts;
  const { width: w, height: h, data } = PNG.sync.read(readFileSync(resolve(root, `gen/resources/drawables/${name}.png`)));
  const isDown = name.includes("knockdown");
  pts = [];
  // Upright poses: top 22% of sprite height is the head/face; knocked-down poses: outer 22% of width is the head/face.
  for (let y = 0; y < (isDown ? h : Math.ceil(h * 0.22)); y++) {
    let l = -1, r = -1;
    for (let x = 0; x < (isDown ? Math.ceil(w * 0.22) : w); x++) {
      if (data[(y * w + x) * 4 + 3]! >= 12) {
        if (l < 0) l = x;
        r = x;
      }
    }
    if (l >= 0) pts.push([l, y], [r + 1, y], [l, y + 1], [r + 1, y + 1]);
  }
  headPtsCache.set(name, pts);
  return pts;
}

// Parse each hero's [drawableName, dx, dy] table from CASTS in gen/source/Poses.mc.
const castsSection = posesMc.split("const TRAILS")[0]!;
const castBlocks = [...castsSection.matchAll(/Rez\.Drawables\.(\w+),\s*(-?\d+),\s*(-?\d+)/g)]
  .map(m => ({ name: m[1]!, dx: Number(m[2]), dy: Number(m[3]) }));
const half = castBlocks.length / 2;
const castsMeta = [castBlocks.slice(0, half), castBlocks.slice(half)];

function maxHeadRadius(s: ReturnType<typeof session>, slot: 0 | 1) {
  const who = slot === 0 ? "player" : "cpu";
  const hero = read(s, `view.fight.${who}.kind`) as number;
  const state = read(s, `view.fight.${who}.state`) as number;
  const age = read(s, `view.fight.${who}.age`) as number;
  const facing = read(s, `view.fight.${who}.facing`) as number;
  const fx = read(s, `view.fight.${who}.x`) as number;
  const height = read(s, `view.fight.${who}.height`) as number;
  const shown = read(s, `view.arena.casts[${slot}].shown`) as number;
  const idle0 = read(s, `view.arena.casts[${slot}].idle0`) as number;
  const loaded = read(s, `view.arena.casts[${slot}].frames[${shown}]`) != null;
  const idx = loaded ? shown : idle0;
  const meta = castsMeta[hero]![idx]!;
  const pts = headPoints(meta.name);
  const z = num(read(s, "view.arena.zoom"));
  const ox = num(read(s, "view.arena.ox")) - (read(s, "view.arena.shakeX") as number);
  const oy = num(read(s, "view.arena.oy")) - (read(s, "view.arena.shakeY") as number);
  const x = ox + fx * z;
  let y = oy + (370 - height) * z;
  if (state === 15 || state === 17) y += z * Math.min(age, 6) * 3;
  const drawX = Math.trunc(x + meta.dx * facing * z);
  const drawY = Math.trunc(y + meta.dy * z);
  const sz = z * INV_POSE_SCALE;
  let worst = 0;
  for (const [px, py] of pts) {
    const sx = drawX + facing * px * sz;
    const sy = drawY + py * sz;
    const r = Math.hypot(sx - R, sy - R);
    if (r > worst) worst = r;
  }
  return { worst, name: meta.name, z };
}

function checkKo(label: string, hero: 0 | 1, gap: number, winnerSlot: 0 | 1) {
  const s = session();
  s.run(`press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms; ${hero ? "press down; wait 300ms; " : ""}press enter; until view.mode == 4 8s; press back; until view.fight.phase == 1 6s; set view.fight.held true`);
  const left = -Math.floor(gap / 2);
  const right = left + gap;
  s.run(`set view.fight.player.x ${left}; set view.fight.cpu.x ${right}; set view.fight.player.wins 1; set view.fight.cpu.wins 1; wait 400ms`);
  if (winnerSlot === 0) {
    s.run("set view.fight.cpu.life 1; swipe left; until view.fight.phase == 3 3s");
  } else {
    s.run("set view.fight.player.life 1; set view.fight.held false; set view.fight.decision 0; set view.fight.sequence 0; until view.fight.phase == 3 6s");
  }
  if (s.sim.crash) fail(`${label}: crashed: ${JSON.stringify(s.sim.crash)}`);
  if (read(s, "view.fight.phase") !== 3) fail(`${label}: never reached ROUND_END`);

  let frames = 0;
  let maxR = 0;
  let worstInfo = "";
  for (let i = 0; i < 160 && read(s, "view.mode") === 4 && read(s, "view.fight.phase") === 3; i++) {
    if ((read(s, "view.effects.impactFrames") as number) === 0) {
      frames++;
      for (const slot of [0, 1] as const) {
        const res = maxHeadRadius(s, slot);
        if (res.worst > maxR) {
          maxR = res.worst;
          const tk = read(s, "view.fight.ticks");
          const curGap = (read(s, "view.fight.cpu.x") as number) - (read(s, "view.fight.player.x") as number);
          worstInfo = `slot ${slot} (${res.name}) r=${res.worst.toFixed(1)} > ${R} at tick ${tk}, gap ${curGap}, zoom ${res.z.toFixed(3)}`;
        }
      }
    }
    s.run("frames 1");
    if (s.sim.crash) fail(`${label}: crashed: ${JSON.stringify(s.sim.crash)}`);
  }
  if (frames === 0) fail(`${label}: no KO frames observed`);
  console.log(`${label}: ${frames} KO frames checked, max head radius ${maxR.toFixed(1)} / ${R}`);
  if (maxR > R) fail(`${label}: fighter head box left the round screen (${worstInfo})`);
}

checkKo("Hana KO at max gap", 0, 220, 0);
checkKo("Kaiden KO at max gap", 1, 220, 0);
checkKo("Hana KO close", 0, 65, 0);
checkKo("CPU KO at max gap", 0, 220, 1);
