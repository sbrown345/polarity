import { existsSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { keyed, type Save } from "./image.ts";

export const fighters = ["hana", "kaiden"];
export const poses = {
  jab: 3, kick: 3, heavy: 3, special: 3, antiair: 3, super: 3,
  idle: 3, walk: 3, block: 1, dash: 2, hit: 2, knockdown: 2, win: 2, intro: 2,
};

// ART.md: an upright figure is about 665 source pixels tall on the 1120x800
// canvas, with its origin at x 520 just below the feet.
const UPRIGHT = 665;
const ROOT_X = 520 / 1120;
export const FIGHTER_HEIGHT = 170;
// Soft super/ultimate afterimage trails are baked at half pose density with 8-bit alpha blur.
export const TRAIL_SCALE = 0.35;
// Clips the watch loads only while they show (Arena.mc streams them); the rest stay in the graphics pool all fight.
export const streamed = ["super", "intro", "win"];

type Part = { id: string; dx: number; dy: number; w: number; h: number };
// One opaque row of a pose in world units: height above the floor, reach behind the root and reach ahead of it.
export type Row = [number, number, number];

// Rows of a keyed RGBA image as [first, last] opaque columns, or null.
function rowSpans(data: Buffer, width: number, height: number) {
  const rows: ([number, number] | null)[] = [];
  for (let y = 0; y < height; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! < 12) continue;
      if (l < 0) l = x;
      r = x;
    }
    rows.push(l < 0 ? null : [l, r]);
  }
  return rows;
}

// scale: stored pixels per world unit. Offsets come back in world units, so the watch draws every pose at zoom / scale.
export async function bakeFighter(hero: number, raw: string, save: Save, stand: (pose: string, frame: number) => Buffer, scale: number) {
  const name = fighters[hero]!;
  const folder = raw + "/sprites/" + name;
  const files = existsSync(folder) ? readdirSync(folder) : [];
  const unique = new Map<string, number>();
  const frames: Part[] = [];
  const rows: Row[][] = [];
  const clips: number[][] = [];
  for (const [anim, count] of Object.entries(poses)) {
    const paths = files.filter(file => file.startsWith(anim + "_") && /^\w+_\d+\.png$/.test(file))
      .sort((a, b) => a.localeCompare(b, "en", {numeric: true}));
    const clip: number[] = [];
    for (let n = 0; n < count; n++) {
      const file = paths[n] ?? paths.at(-1);
      const key = file ?? anim + "_" + n;
      if (!unique.has(key)) {
        unique.set(key, frames.length);
        const pose = await bakePose(name + "_" + key.replace(/\.png$/, ""), file ? folder + "/" + file : stand(anim, n), save, scale);
        frames.push(pose.part);
        rows.push(pose.rows);
      }
      clip.push(unique.get(key)!);
    }
    clips.push(clip);
  }
  return {frames, rows, clips};
}

export function residentPixels(frames: Part[], clips: number[][]) {
  const resident = new Set(clips.flatMap((clip, i) => streamed.includes(Object.keys(poses)[i]!) ? [] : clip));
  return [...resident].reduce((sum, i) => sum + frames[i]!.w * frames[i]!.h, 0);
}

// One trimmed bitmap per pose avoids a second drawBitmap2 per fighter each frame and removes bilinear seams.
async function bakePose(id: string, input: string | Buffer, save: Save, stored: number): Promise<{part: Part, rows: Row[]}> {
  const generated = typeof input !== "string";
  const {data, info} = await keyed(input);
  const scale = stored * (generated ? 0.86 * FIGHTER_HEIGHT / 164 : FIGHTER_HEIGHT / UPRIGHT);
  const width = Math.round(info.width * scale), height = Math.round(info.height * scale);
  const rootX = (generated ? 112 / 260 : ROOT_X) * width;
  const baseline = generated ? height : Math.round(779.5 * scale);
  const small = await sharp(data, {raw: info}).resize(width, height, {kernel: "lanczos3"}).raw()
    .toBuffer({resolveWithObject: true});
  const rows = rowSpans(small.data, width, height);
  let left = Infinity, right = -1, top = Infinity, bottom = -1;
  for (let y = 0; y < height; y++) {
    const row = rows[y];
    if (!row) continue;
    if (row[0] < left) left = row[0];
    if (row[1] > right) right = row[1];
    if (y < top) top = y;
    bottom = y;
  }
  const box = {left, top, width: right - left + 1, height: bottom - top + 1};
  await save(id, sharp(small.data, {raw: small.info}).extract(box));
  const part: Part = {id, dx: Math.round((box.left - rootX) / stored), dy: Math.round((box.top - baseline) / stored), w: box.width, h: box.height};
  const world: Row[] = rows.flatMap((row, y) => row ? [[(baseline - y) / stored, (rootX - row[0]) / stored, (row[1] + 1 - rootX) / stored] as Row] : []);
  return {part, rows: world};
}

// Bakes a soft, translucent three-echo spectral trail for each active super pose (startup and firing)
// with true 8-bit alpha blur so super/ultimate afterimages read as a fading energy wake instead of opaque cutouts.
export async function bakeSuperTrails(hero: number, raw: string, save: Save, stand: (pose: string, frame: number) => Buffer) {
  const name = fighters[hero]!;
  const folder = raw + "/sprites/" + name;
  const files = existsSync(folder) ? readdirSync(folder) : [];
  const paths = files.filter(file => file.startsWith("super_") && /^\w+_\d+\.png$/.test(file))
    .sort((a, b) => a.localeCompare(b, "en", {numeric: true}));
  const palette: [number, number, number][] = hero === 0
    ? [[20, 195, 175], [45, 235, 195], [95, 255, 220]]
    : [[150, 35, 235], [230, 38, 120], [255, 72, 118]];
  const echoes: {shift: number, sigma: number, alpha: number, rgb: [number, number, number]}[] = [
    {shift: -48, sigma: 3.4, alpha: 0.28, rgb: palette[0]!},
    {shift: -32, sigma: 2.0, alpha: 0.46, rgb: palette[1]!},
    {shift: -16, sigma: 1.1, alpha: 0.64, rgb: palette[2]!},
  ];
  const out: Part[] = [];
  for (let n = 0; n < 2; n++) {
    const file = paths[n] ?? paths.at(-1);
    const input = file ? folder + "/" + file : stand("super", n);
    const generated = typeof input !== "string";
    const {data, info} = await keyed(input);
    const scale = TRAIL_SCALE * (generated ? 0.86 * FIGHTER_HEIGHT / 164 : FIGHTER_HEIGHT / UPRIGHT);
    const width = Math.round(info.width * scale), height = Math.round(info.height * scale);
    const rootX = (generated ? 112 / 260 : ROOT_X) * width;
    const baseline = generated ? height : Math.round(779.5 * scale);
    const small = await sharp(data, {raw: info}).resize(width, height, {kernel: "lanczos3"}).raw()
      .toBuffer({resolveWithObject: true});
    const padL = Math.ceil(54 * TRAIL_SCALE) + 12, padR = 10, padY = 10;
    const cw = width + padL + padR, ch = height + padY * 2;
    const layers: Buffer[] = [];
    for (const echo of echoes) {
      const buf = Buffer.alloc(cw * ch * 4);
      const ox = padL + Math.round(echo.shift * TRAIL_SCALE);
      const [er, eg, eb] = echo.rgb;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const si = (y * width + x) * 4;
          const a = small.data[si + 3]!;
          if (a < 12) continue;
          const dx = x + ox, dy = y + padY;
          if (dx < 0 || dx >= cw || dy < 0 || dy >= ch) continue;
          const lum = (0.299 * small.data[si]! + 0.587 * small.data[si + 1]! + 0.114 * small.data[si + 2]!) / 255;
          const shade = 0.55 + 0.45 * lum;
          const di = (dy * cw + dx) * 4;
          buf[di] = Math.min(255, Math.round(er * shade));
          buf[di + 1] = Math.min(255, Math.round(eg * shade));
          buf[di + 2] = Math.min(255, Math.round(eb * shade));
          buf[di + 3] = Math.round(a * echo.alpha);
        }
      }
      layers.push(await sharp(buf, {raw: {width: cw, height: ch, channels: 4}}).blur(echo.sigma).png().toBuffer());
    }
    const merged = await sharp({create: {width: cw, height: ch, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}})
      .composite(layers.map(input => ({input})))
      .raw().toBuffer({resolveWithObject: true});
    let left = Infinity, right = -1, top = Infinity, bottom = -1;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (merged.data[(y * cw + x) * 4 + 3]! < 6) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
    const box = right < 0 ? {left: padL, top: padY, width: 1, height: 1} : {left, top, width: right - left + 1, height: bottom - top + 1};
    const id = `${name}_trail_${n}`;
    await save(id, sharp(merged.data, {raw: merged.info}).extract(box), "alpha");
    out.push({id, dx: Math.round((box.left - (padL + rootX)) / TRAIL_SCALE), dy: Math.round((box.top - (padY + baseline)) / TRAIL_SCALE), w: box.width, h: box.height});
  }
  return out;
}

export function silhouette(light: boolean, pose: string, frame: number) {
  const color = light ? "#55ffcb" : "#fe365c";
  const gold = light ? "#ffce65" : "#d7345c";
  const gi = light ? "#ffffea" : "#292540";
  const shade = light ? "#a7bed8" : "#0b0b20";
  const hair = light ? "#261d42" : "#ebf0ff";
  const skin = light ? "#ffdbb9" : "#edaf92";
  const strike = frame === 1;
  const down = pose === "knockdown";
  const step = pose === "walk" ? (frame - 1) * 19 : 0;
  const lean = pose === "dash" ? 38 : pose === "hit" || down ? -22 : strike && pose !== "idle" ? 12 : 0;
  const hand = pose === "block" ? "146 57" : pose === "win" ? "153 25" :
    strike && pose === "antiair" ? "164 16" :
    strike && ["jab", "heavy", "super", "special"].includes(pose) ? "209 95" : "155 87";
  const kick = pose === "kick" && strike;
  const sway = 4 * frame;
  const arm = (d: string, fill: string, w: number) =>
    `<path d="${d}" fill="none" stroke="#150e2b" stroke-width="${w+5}"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="220" viewBox="0 0 260 220">
    <g stroke-linejoin="round" stroke-linecap="round" transform="${down && strike ? "translate(0 85) rotate(-89 112 110)" : ""}">
    <path fill="${gold}" stroke="#231a36" stroke-width="3" d="M113 95Q67 ${130+sway} 5 ${108+sway}L22 128 2 135Q58 151 102 136Z"/>
    ${arm(`M112 123L${77+step} 159 ${58+step} 199h-9`, shade, 23)}
    ${arm(kick ? "M114 125L178 132 223 117l10 -8" : `M118 123L${153-step} 157 ${160-step} 199h13`, gi, 22)}
    <path d="M${147-step} 189l29 -2 12 21h-40Z" fill="${shade}" opacity="${kick ? 0 : 1}"/>
    <g transform="translate(0 ${pose === "idle" ? sway : 0}) skewX(${-lean}) translate(${lean*2} 0)">
    ${arm("M121 78L144 102 162 78", shade, 14)}
    <path fill="${gi}" stroke="#110d25" stroke-width="4" d="M98 62L126 57 146 78 130 105 148 140 73 ${light ? 137 : 175} 94 104 79 78Z"/>
    <path fill="${shade}" d="M94 66L124 103 102 113 80 76Z"/>
    <path fill="none" stroke="${gold}" stroke-width="5" d="M130 67L105 109M90 113L132 107"/>
    <path fill="${skin}" stroke="#140e28" stroke-width="3" d="M99 46L113 29 133 37 134 49 140 53 132 55 129 66 111 63Z"/>
    <path fill="${hair}" stroke="#17102a" stroke-width="3" d="M101 68L82 57 91 57 75 43 91 41 81 23 101 30 95 16 127 28 142 43 125 38 121 52 114 42Z"/>
    <path stroke="${color}" stroke-width="3" d="M124 48h9M94 31l17 7"/>
    ${light ? `<path fill="${hair}" d="M96 35Q57 41 64 77L29 ${87+sway}Q84 90 87 57Z"/>` : ""}
    ${arm(`M97 78L${strike && hand.startsWith("209") ? "151 87" : "111 105"} ${hand}`, light ? skin : shade, 16)}
    <path fill="${color}" d="M${hand}l14 -10 -4 17 -15 4Z"/>
    <path fill="none" stroke="${color}" stroke-width="3" d="M97 78l13 21 -8 -1"/>
    </g></g></svg>`;
  return Buffer.from(svg);
}
