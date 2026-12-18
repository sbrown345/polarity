import { poses, type Row } from "./poses.ts";

// The free camera's vertical framing and the zoom limits that keep every fighter pixel on the round screen.
// Arena.mc places the floor at floorY(zoom): as high as the stage's floor art allows (its layers end GROUND world
// units under the floor and must reach the screen's bottom), and low enough that a standing head stays under the HUD.
export const FLOOR = 370;
const SCREEN = 466;
const GROUND = 466 - FLOOR;
const HUD_BOTTOM = 122;
const HEADROOM = 175;
const RADIUS = SCREEN / 2 - 2;
// Distances from the camera's centre line, in world units, at which each pose's zoom limit is tabled.
export const STEP = 10;
const STEPS = 18;
// Fighter.mc's highest hop (age * (18 - age)) and Rising Lotus (age * (14 - age)), Arena.mc's drop of a downed
// fighter, and how far behind a dash Effects.mc draws its afterimage: the last frame's x, up to three 13-unit ticks
// back, less 10.
const HOP_PEAK = 81;
const LOTUS_PEAK = 49;
const DOWNED_DROP = 18;
const DASH_TRAIL = 3 * 13 + 10;

export const floorY = (zoom: number) => Math.max(SCREEN - GROUND * zoom, HUD_BOTTOM + HEADROOM * zoom);

function inside(rows: Row[], d: number, zoom: number) {
  const base = floorY(zoom) - SCREEN / 2;
  return rows.every(([h, behind, ahead]) => {
    const y = base - h * zoom;
    const x = Math.max(d + behind, ahead - d) * zoom;
    return x * x + y * y <= RADIUS * RADIUS;
  });
}

function widest(rows: Row[], d: number) {
  let lo = 0.5, hi = 2.5;
  if (!inside(rows, d, lo)) return lo;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inside(rows, d, mid)) lo = mid; else hi = mid;
  }
  return lo;
}

// Per frame of one hero: the widest zoom, in thousandths, at distance 0, STEP, 2 * STEP, ... from the centre line.
export function cameraFit(hero: number, rows: Row[][], clips: number[][]) {
  const names = Object.keys(poses);
  const lifts = rows.map(() => [0]);
  const trails = rows.map(() => 0);
  for (const [clip, frames] of clips.entries()) {
    const name = names[clip];
    const lift = name === "dash" ? [0, HOP_PEAK] : name === "antiair" && hero === 0 ? [0, LOTUS_PEAK] : name === "knockdown" ? [-DOWNED_DROP] : [];
    for (const i of frames) {
      if (lift.length) lifts[i] = lift;
      if (name === "dash") trails[i] = DASH_TRAIL;
    }
  }
  return rows.map((frame, i) => {
    const lifted = lifts[i]!.flatMap(up => frame.map(([h, behind, ahead]) => [h + up, behind + trails[i]!, ahead] as Row));
    return Array.from({length: STEPS}, (_, k) => Math.floor(widest(lifted, k * STEP) * 1000));
  });
}

export const cameraSource = `const CAMERA_STEP = ${STEP};\nconst CAMERA_LAST = ${STEPS - 1};\nconst FLOOR_GROUND = ${GROUND};\nconst FLOOR_HUD = ${HUD_BOTTOM};\nconst FLOOR_HEADROOM = ${HEADROOM};\n`;
