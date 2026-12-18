import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp, { type Sharp } from "sharp";
import { audio } from "./audio.ts";
import { soundtrack } from "./soundtrack.ts";
import { buttonsSource } from "./buttons.ts";
import type { Save } from "./image.ts";
import { bakeIntro } from "./intro.ts";
import { bakeEffects, bakeKit } from "./fx.ts";
import { cameraFit, cameraSource } from "./camera.ts";
import { bakeFighter, bakeSuperTrails, fighters, poses, residentPixels, silhouette, TRAIL_SCALE } from "./poses.ts";
import { bakeScreens } from "./screens.ts";
import { bakeStage, stages } from "./stages.ts";
import { story } from "./story.ts";

// libvips has deadlocked in a thread-pool wait under Bun 1.4 on this Mac, intermittently and under load.
sharp.concurrency(1);
sharp.cache(false);
setTimeout(() => {
  console.error("build stalled for 3 minutes (libvips deadlock?); rerun it");
  process.exit(3);
}, 180_000).unref();

const art = resolve(import.meta.dir, "../art");
const raw = art + "/raw";
const gen = resolve(import.meta.dir, "../gen");
const dir = gen + "/resources/drawables";
rmSync(gen, {recursive: true, force: true});
for (const path of [dir, gen + "/resources/audio", gen + "/source"]) mkdirSync(path, {recursive: true});
const placeholders = new Set<string>();
const drawables: string[] = [];
const pixels: Record<string, number> = {};

const save: Save = async (id, img: Sharp, packing) => {
  const info = await (packing && packing !== "alpha" ? img.png({palette: true, quality: 100, dither: 0.6, effort: 10}) : img.png()).toFile(dir + "/" + id + ".png");
  pixels[id] = info.width * info.height;
  const format = packing ? ` packingFormat="${packing === "alpha" ? "png" : packing}"` : "";
  drawables.push(`<bitmap id="${id}" filename="${id}.png" automaticPalette="false"${format}/>`);
};

audio(gen + "/resources/audio", gen + "/source");
soundtrack(gen + "/resources/audio", gen + "/source");

for (const [id, core, mid, edge] of [["BeamMint", "#ffffff", "#7dffd9", "#14c98f"], ["BeamGold", "#ffffff", "#ffe9a0", "#ff9d2e"],
                                     ["BeamRuby", "#fff0f4", "#ff4d6d", "#b0103a"], ["BeamVoid", "#05000a", "#ff2b4e", "#7a1fff"]]) {
  await save(id, sharp(Buffer.from(`<svg width="8" height="128" xmlns="http://www.w3.org/2000/svg">
    <linearGradient id="g" x2="0" y2="1">
    <stop offset="0" stop-color="${edge}" stop-opacity="0"/><stop offset=".1" stop-color="${edge}" stop-opacity=".03"/>
    <stop offset=".2" stop-color="${edge}" stop-opacity=".13"/><stop offset=".3" stop-color="${edge}" stop-opacity=".42"/>
    <stop offset=".38" stop-color="${mid}" stop-opacity=".88"/><stop offset=".46" stop-color="${core}"/>
    <stop offset=".54" stop-color="${core}"/><stop offset=".62" stop-color="${mid}" stop-opacity=".88"/>
    <stop offset=".7" stop-color="${edge}" stop-opacity=".42"/><stop offset=".8" stop-color="${edge}" stop-opacity=".13"/>
    <stop offset=".9" stop-color="${edge}" stop-opacity=".03"/><stop offset="1" stop-color="${edge}" stop-opacity="0"/>
    </linearGradient><rect width="8" height="128" fill="url(#g)"/></svg>`)), "alpha");
}
await bakeKit(save);
const fxSource = await bakeEffects(raw, save, path => placeholders.add(path));

for (const [hero, name] of fighters.entries()) {
  const left = name.toUpperCase(), right = fighters[1 - hero]!.toUpperCase();
  await save(name + "_hud", sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="340" height="86">
    <path fill="#0c091d" stroke="#dbb995" stroke-width="2" d="M2 32H338L332 62H8Z"/>
    <path fill="#403349" d="M11 37H138V51H11ZM202 37H329V51H202Z"/>
    <path fill="#2a2236" stroke="#8d7a5c" d="M11 54H138V60H11ZM202 54H329V60H202Z"/>
    <path fill="#110f27" stroke="#f9db96" stroke-width="2" d="M170 7L203 27V58L170 79 137 58V27Z"/>
    <g fill="white" font-family="Avenir Next Condensed" font-style="italic" font-weight="900" font-size="20">
      <text x="130" y="25" text-anchor="end">${left}</text><text x="210" y="25">${right}</text></g></svg>`)));
}

// Both fighters' resident poses share this many stored pixels (2 bytes each in the graphics pool); the storage scale shrinks to fit.
const FIGHTER_POOL_PIXELS = 500_000;
const stand = (hero: number) => (pose: string, n: number) => {
  placeholders.add(`sprites/${fighters[hero]}/${pose}_${n}.png`);
  return silhouette(hero === 0, pose, n);
};
let nominal = 0;
for (const hero of fighters.keys()) {
  const {frames, clips} = await bakeFighter(hero, raw, async () => {}, stand(hero), 1);
  nominal += residentPixels(frames, clips);
}
const poseScale = Math.min(1, Math.sqrt(FIGHTER_POOL_PIXELS / nominal) * 0.995);
const casts = [];
const trails = [];
const fits = [];
const clipFits = [];
const table = (rows: number[][]) => "[" + rows.map(f => "[" + f.join(", ") + "]").join(",\n  ") + "]";
let resident = 0;
for (const hero of fighters.keys()) {
  const {frames, rows, clips} = await bakeFighter(hero, raw, save, stand(hero), poseScale);
  resident += residentPixels(frames, clips);
  const fit = cameraFit(hero, rows, clips);
  fits.push(table(fit));
  clipFits.push(table(clips.map(clip => fit[0]!.map((_, k) => Math.min(...clip.map(i => fit[i]![k]!))))));
  const parts = frames.map(p => `[Rez.Drawables.${p.id}, ${p.dx}, ${p.dy}]`);
  casts.push(`[\n  [${parts.join(",\n   ")}],\n  [${clips.map(c => "[" + c.join(", ") + "]").join(", ")}]\n]`);
  const t = await bakeSuperTrails(hero, raw, save, stand(hero));
  trails.push("[" + t.map(p => `[Rez.Drawables.${p.id}, ${p.dx}, ${p.dy}]`).join(", ") + "]");
}
const clipIds = Object.keys(poses).map(name => "POSE_" + name.toUpperCase());
if (resident > FIGHTER_POOL_PIXELS) throw Error(`resident poses take ${resident} pixels, over ${FIGHTER_POOL_PIXELS}`);
console.log(`poses stored at ${poseScale.toFixed(3)} px per world unit, ${resident} resident pixels`);
writeFileSync(gen + "/source/Poses.mc", `enum { ${clipIds.join(", ")} }\nconst POSE_SCALE = ${poseScale.toFixed(4)};\nconst INV_POSE_SCALE = ${(1 / poseScale).toFixed(4)};\nconst TRAIL_INV_SCALE = ${(1 / TRAIL_SCALE).toFixed(4)};\nconst CASTS = [\n${casts.join(",\n")}\n];\n` +
  `const TRAILS = [\n  ${trails.join(",\n  ")}\n];\n` +
  `const CAMERA_FIT = [\n${fits.join(",\n")}\n];\nconst CLIP_FIT = [\n${clipFits.join(",\n")}\n];\n` + cameraSource);

const stageRows = [];
for (const index of stages.keys()) stageRows.push(await bakeStage(index, raw, save, path => placeholders.add(path)));
writeFileSync(gen + "/source/Stages.mc", "const STAGES = [\n    " + stageRows.join(",\n    ") + "\n];\n" +
  `const STAGE_NAMES = [${stages.map(s => JSON.stringify(s.title)).join(", ")}];\n` +
  `const STAGE_PLACES = [${stages.map(s => JSON.stringify(s.place)).join(", ")}];\n`);

writeFileSync(gen + "/source/Screens.mc", await bakeScreens(art, save));
writeFileSync(gen + "/source/Story.mc", story(resolve(import.meta.dir, "../STORY.md")) + await bakeIntro(raw, save));

writeFileSync(gen + "/source/Fx.mc", fxSource);
writeFileSync(gen + "/source/Buttons.mc", await buttonsSource(resolve(import.meta.dir, "../manifest.xml")));
writeFileSync(gen + "/placeholders.txt", [...placeholders].join("\n") + "\n");
writeFileSync(dir + "/bitmaps.xml", "<drawables>\n" + drawables.join("\n") + "\n</drawables>\n");
writeFileSync(gen + "/pixels.json", JSON.stringify(pixels, null, 1));
