import { existsSync } from "node:fs";
import sharp from "sharp";
import { keyed, opaqueBox, type Save } from "./image.ts";

export const stages = [
  {dir: "giza", title: "GIZA", place: "THE HOUR OF HARVEST"},
  {dir: "atlantis", title: "POSEIDIA", place: "ATLANTIS", painting: "intro/shot_03.png"},
  {dir: "maldek", title: "MALDEK", place: "THE RUIN", painting: "intro/shot_08.png", dim: 0.68},
  {dir: "tokyo", title: "NEO-TOKYO", place: "DROWNED", painting: "intro/shot_05.png"},
  {dir: "orion", title: "THE ORION HALL", place: "THRONE OF GEOMETRY"},
  {dir: "inner", title: "THE INNER LIGHT", place: "BEYOND THE DOOR"},
];
export const layers = ["sky", "far", "mid", "near", "fore"];
// Fractions of the camera's travel; Arena.mc scrolls by the same table.
export const travel = [0, 1 / 8, 1 / 3, 2 / 3, 9 / 10];
// Stored resolution of each layer against its display size. The sky is soft
// and fixed; the floor and rubble sit next to the fighters.
const quality = [0.5, 0.6, 0.72, 0.8, 0.8];
const generated = 0.45;
// Match.mc's STAGE_EDGE less half the closest gap, plus the widest shake.
const CAMERA_REACH = 310 - 32 + 12;
// Rounding at draw time can leave an edge column uncovered.
const EDGE = 3;
const SCREEN = 466;

const palettes = [
  ["#311850", "#ff947b", "#261331", "#ffe794"],
  ["#093962", "#11b3ad", "#051834", "#7fffee"],
  ["#1d0c22", "#ff6a2b", "#120610", "#ffb36b"],
  ["#0d1a3d", "#c13cff", "#050b1c", "#5af2ff"],
  ["#390e39", "#cb3e62", "#160826", "#ffa7b8"],
  ["#1b1440", "#ffe9a8", "#0b0820", "#fff6d6"],
];

export function backdrop(stage: number, layer: number) {
  const [sky, sun, earth, gold] = palettes[stage]!;
  const repeat = (n: number, draw: (i: number) => string) => Array.from({length: n}, (_, i) => draw(i)).join("");
  const gradient = (a: string, b: string) =>
    `<linearGradient id="d" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  let part = "";
  if (layer === 0) {
    part = gradient("#04051e", sky!) +
      `<rect width="1024" height="466" fill="url(#d)"/>
      <radialGradient id="r"><stop stop-color="${sun}"/><stop offset="1" stop-color="${sky}" stop-opacity="0"/></radialGradient>
      <ellipse cx="512" cy="235" rx="400" ry="211" fill="url(#r)"/>` +
      repeat(190, i => `<circle cx="${(i*839)%1024}" cy="${(i*i*47)%287}" r="${i%4*0.4+0.5}" fill="${gold}"/>`);
  } else if (layer === 1) {
    part = `<circle cx="512" cy="209" r="76" fill="${gold}"/>` +
      repeat(3, i => `<circle cx="512" cy="209" r="${83+i*15}" fill="none" stroke="${gold}" stroke-width="1.6"/>`) +
      repeat(44, i => `<path fill="${sky}" d="M${i*25-54} 315l62 -${51+(i*47)%58} 76 110Z"/>`);
  } else if (layer === 2) {
    part = gradient(sun!, earth!);
    part += repeat(13, i => `<path fill="url(#d)" stroke="${gold}" stroke-width="2" d="M${i*85-16} 316v-138l18 -${stage % 2 ? 35 + i%3*18 : 58} 20 58v138Z"/>`);
    part += repeat(14, i => `<path fill="${earth}" d="M${i*80-60} 327l88 -${35+i*43%35} 215 43Z"/>`);
  } else if (layer === 3) {
    part = gradient(sky!, "#040514") +
      `<path fill="url(#d)" d="M0 307H1024V466H0Z"/><path stroke="${gold}" stroke-width="2" d="M0 307H1024"/>` +
      repeat(44, i => `<path stroke="${sun}" opacity=".45" stroke-width="1.5" d="M${i*25} 307l${(i-20)*50} 159"/>`) +
      repeat(6, i => `<path stroke="${sun}" opacity=".5" d="M0 ${310+i*i*6}h1024"/>`);
  } else {
    part = repeat(19, i => `<path fill="#050417" stroke="${sky}" stroke-width="2" d="M${i*60-30} 466l29 -${38+i*49%65} 90 122Z"/>`) +
      repeat(27, i => `<path fill="${gold}" d="M${i*39} ${360+i*79%84}l5 -9 -1 9 -5 4Z"/>`);
  }
  return Buffer.from(`<svg width="1024" height="466" xmlns="http://www.w3.org/2000/svg">${part}</svg>`);
}

// A stage without its own layers but with an intro painting of the place uses that
// painting alone, at the far layer's travel, until its layers are painted.
const BACKDROP_TRAVEL = 1 / 8;
const BACKDROP_QUALITY = 0.55;

// The first row from which every row to the bottom is fully opaque, or -1.
export function solidFrom(rgba: Buffer, width: number, height: number) {
  let from = -1;
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) if (rgba[(y * width + x) * 4 + 3]! < 255) return from;
    from = y;
  }
  return from;
}

// Each stage's layers share this many stored pixels (2 bytes each in the graphics pool); their quality drops to fit.
const STAGE_POOL_PIXELS = 180_000;

// Each row: [Rez id, screen x at camera 0, y, display width, display height, travel, solid], or null. Below `solid`
// display units from its top the layer hides whatever is behind it; -1 when Arena.mc clips nothing at it.
export async function bakeStage(index: number, raw: string, save: Save, missing: (path: string) => void) {
  const {dir, painting, dim} = stages[index]!;
  const paths = layers.map(label => raw + "/stages/" + dir + "/" + label + ".png");
  const painted = paths.filter(path => existsSync(path)).length;
  if (painted > 0 && painted < layers.length) {
    console.warn(`stage ${dir}: ${painted} of ${layers.length} layers painted, missing ${layers.filter((_, i) => !existsSync(paths[i]!)).join(", ")}`);
  }
  if (painting && painted < layers.length) {
    missing("stages/" + dir + "/ (backdrop from " + painting + ")");
    const {data, info} = await keyed(raw + "/" + painting, true);
    const scale = SCREEN / info.height;
    const rest = (info.width * scale - SCREEN) / 2;
    const reach = CAMERA_REACH * BACKDROP_TRAVEL + EDGE;
    const left = Math.max(0, Math.floor((rest - reach) / scale));
    const right = Math.min(info.width, Math.ceil((rest + SCREEN + reach) / scale));
    const w = Math.round((right - left) * scale);
    const id = dir + "_backdrop";
    await save(id, sharp(data, {raw: info}).extract({left, top: 0, width: right - left, height: info.height})
      .resize(Math.ceil(w * BACKDROP_QUALITY), Math.ceil(SCREEN * BACKDROP_QUALITY), {kernel: "lanczos3"})
      .modulate({brightness: dim ?? 1}));
    return `[[Rez.Drawables.${id}, ${Math.round(left * scale - rest)}, 0, ${w}, ${SCREEN}, ${BACKDROP_TRAVEL}], null, null, null, null]`;
  }
  type Cut = {data: Buffer; info: Awaited<ReturnType<typeof keyed>>["info"]; box: NonNullable<ReturnType<typeof opaqueBox>>; scale: number;
    rest: number; w: number; h: number; quality: number; label: string; layer: number};
  const cuts: Cut[] = [];
  for (const [layer, label] of layers.entries()) {
    const path = paths[layer]!;
    const real = existsSync(path);
    if (!real) missing("stages/" + dir + "/" + label + ".png");
    const {data, info} = await keyed(real ? path : backdrop(index, layer), layer === 0);
    const scale = SCREEN / info.height;
    const displayWidth = info.width * scale;
    const rest = (displayWidth - SCREEN) / 2;
    const reach = CAMERA_REACH * travel[layer]! + EDGE;
    const left = Math.max(0, Math.floor((rest - reach) / scale));
    const right = Math.min(info.width, Math.ceil((rest + SCREEN + reach) / scale));
    const box = opaqueBox(data, info.width, info.height, {left, top: 0, width: right - left, height: info.height});
    if (!box) throw Error("Empty stage layer: " + path);
    const w = Math.round(box.width * scale), h = Math.round(box.height * scale);
    cuts.push({data, info, box, scale, rest, w, h, quality: real ? quality[layer]! : generated, label, layer});
  }
  const pixels = (fit: number) => cuts.reduce((n, c) => n + Math.ceil(c.w * c.quality * fit) * Math.ceil(c.h * c.quality * fit), 0);
  let fit = Math.min(1, Math.sqrt(STAGE_POOL_PIXELS / pixels(1)));
  while (pixels(fit) > STAGE_POOL_PIXELS) fit *= 0.995;
  const rows: {id: string; x: number; y: number; c: Cut; solid: number}[] = [];
  for (const c of cuts) {
    const id = dir + "_" + c.label;
    const img = sharp(c.data, {raw: c.info}).extract(c.box)
      .resize(Math.ceil(c.w * c.quality * fit), Math.ceil(c.h * c.quality * fit), {kernel: "lanczos3"});
    const stored = await img.clone().ensureAlpha().raw().toBuffer({resolveWithObject: true});
    await save(id, img);
    const from = solidFrom(stored.data, stored.info.width, stored.info.height);
    // One stored row more, since smoothing blends the first solid row with the one above it.
    const solid = from < 0 ? -1 : Math.ceil((from + 1) * c.h / stored.info.height);
    rows.push({id, x: Math.round(c.box.left * c.scale - c.rest), y: Math.round(c.box.top * c.scale), c, solid});
  }
  // Arena.mc clips the sky and the parallax layers behind each parallax layer's solid rows. A layer whose solid rows
  // start below a nearer layer's hides nothing more, so it keeps -1 and costs no work per frame.
  let nearest = Infinity;
  for (const [layer, r] of [...rows.entries()].reverse()) {
    const line = r.y + r.solid;
    if (layer === 0 || layer === 4 || r.solid < 0 || line >= nearest) r.solid = -1;
    else nearest = line;
  }
  const row = rows.map(({id, x, y, c, solid}) => `[Rez.Drawables.${id}, ${x}, ${y}, ${c.w}, ${c.h}, ${travel[c.layer]}, ${solid}]`);
  return "[" + row.join(", ") + "]";
}
