import { expect, test } from "bun:test";
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { bakeStage } from "./stages.ts";

const art = resolve(import.meta.dir, "../art/raw");
const raw = resolve(import.meta.dir, "../out/stage-check");
const ATLANTIS = 1;

async function bake(layerFiles: string[]) {
  rmSync(raw, {recursive: true, force: true});
  mkdirSync(raw + "/intro", {recursive: true});
  mkdirSync(raw + "/stages/atlantis", {recursive: true});
  copyFileSync(art + "/intro/shot_03.png", raw + "/intro/shot_03.png");
  for (const f of layerFiles) copyFileSync(art + "/stages/atlantis/" + f, raw + "/stages/atlantis/" + f);
  const saved: string[] = [], missing: string[] = [], warned: string[] = [];
  const warn = console.warn;
  console.warn = (...args: unknown[]) => { warned.push(args.join(" ")); };
  try {
    const row = await bakeStage(ATLANTIS, raw, async id => { saved.push(id); }, path => { missing.push(path); });
    return {row, saved, missing, warned};
  } finally {
    console.warn = warn;
  }
}

test("an empty stage folder falls back to the intro painting", async () => {
  const {row, saved, missing, warned} = await bake([]);
  expect(saved).toEqual(["atlantis_backdrop"]);
  expect(row).toStartWith("[[Rez.Drawables.atlantis_backdrop");
  expect(missing).toEqual(["stages/atlantis/ (backdrop from intro/shot_03.png)"]);
  expect(warned).toEqual([]);
}, 30000);

test("a partial layer set uses the painting and names the missing layers", async () => {
  const {saved, warned} = await bake(["sky.png", "mid.png"]);
  expect(saved).toEqual(["atlantis_backdrop"]);
  expect(warned).toEqual(["stage atlantis: 2 of 5 layers painted, missing far, near, fore"]);
}, 30000);
