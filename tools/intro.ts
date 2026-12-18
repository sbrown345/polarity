import sharp from "sharp";
import { tracks } from "./score.ts";
import type { Save } from "./image.ts";

const SCREEN = 466;
// Camera windows in source pixels of the 1664x936 paintings: [centre x, centre y, side].
// End beats in the mix from tools/video.ts. Shot 8 holds across the three extra cut-ins.
const beatMs = 60000 / tracks.find(t => t.id === "title")!.bpm;
type Window = [number, number, number];
const shots: [Window, Window, number][] = [
  [[832, 320, 620], [832, 616, 620], 9],
  [[832, 470, 700], [845, 290, 480], 16],
  [[832, 350, 700], [832, 405, 500], 23],
  [[832, 450, 760], [820, 390, 470], 32],
  [[860, 520, 780], [900, 450, 540], 39],
  [[1290, 420, 620], [720, 360, 620], 47],
  [[430, 430, 660], [1150, 330, 600], 55],
  [[1010, 300, 520], [832, 468, 820], 72],
  [[800, 420, 700], [795, 360, 460], 78],
  [[832, 470, 600], [832, 468, 936], 91],
];
const QUALITY = 0.82;

// Each row: [Rez id, x0, y0, side0, x1, y1, side1, endMs] in stored pixels.
export async function bakeIntro(raw: string, save: Save) {
  const rows: string[] = [];
  for (const [i, [from, to, beat]] of shots.entries()) {
    const id = "Shot" + String(i + 1).padStart(2, "0");
    const left = Math.max(0, Math.min(from[0] - from[2] / 2, to[0] - to[2] / 2));
    const top = Math.max(0, Math.min(from[1] - from[2] / 2, to[1] - to[2] / 2));
    const right = Math.min(1664, Math.max(from[0] + from[2] / 2, to[0] + to[2] / 2));
    const bottom = Math.min(936, Math.max(from[1] + from[2] / 2, to[1] + to[2] / 2));
    const scale = SCREEN / Math.min(from[2], to[2]) * QUALITY;
    const box = {left: Math.round(left), top: Math.round(top), width: Math.round(right - left), height: Math.round(bottom - top)};
    await save(id, sharp(raw + "/intro/shot_" + String(i + 1).padStart(2, "0") + ".png").extract(box)
      .resize(Math.round(box.width * scale), Math.round(box.height * scale), {kernel: "lanczos3"}), "png");
    const local = ([x, y, side]: Window) => [Math.round((x - box.left) * scale), Math.round((y - box.top) * scale), Math.round(side * scale)];
    rows.push(`[Rez.Drawables.${id}, ${[...local(from), ...local(to), Math.round(beat * beatMs)].join(", ")}]`);
  }
  const cues = [32, 32.5, 33.5, 75, 80, 80.5, 81.5].map(beat =>
    `[${Math.round(beat * beatMs)}, ${beat === 75 ? "SFX_HIT_HEAVY" : "SFX_BLOCK"}]`);
  return "const INTRO_CUES = [" + cues.join(", ") + "];\nconst SHOTS = [\n    " + rows.join(",\n    ") + "\n];\n";
}
