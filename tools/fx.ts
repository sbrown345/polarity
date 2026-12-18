import { existsSync, readdirSync } from "node:fs";
import sharp, { type OutputInfo } from "sharp";
import { keyed, opaqueBox, type Save } from "./image.ts";

// Each effect is a row of frames the watch cuts into buffers when the effect is needed. Painted frames
// (art/raw/fx/<name>_<n>.png on magenta, registered as art/SPEC.md's Effects table says) replace the baked
// ones. w x h is the box a frame is stored at; design is the baked art's own size, and frames its count.
// anchor is the point that stays put across frames: the centre, a projectile's leading edge, the base
// of a rising effect, or a beam's axis. resident: kept all fight; the rest load when a move that uses them starts.
type Anchor = "center" | "lead" | "base" | "band";
type Effect = {name: string; w: number; h: number; frames: number; resident: boolean; anchor: Anchor; design: [number, number]};
export const effects: Effect[] = [
  {name: "heart_ray", w: 96, h: 64, frames: 4, resident: true, anchor: "lead", design: [64, 64]},
  {name: "orion_lance", w: 128, h: 40, frames: 4, resident: true, anchor: "lead", design: [128, 32]},
  {name: "beam_light", w: 128, h: 32, frames: 4, resident: false, anchor: "band", design: [64, 32]},
  {name: "beam_dark", w: 128, h: 32, frames: 4, resident: false, anchor: "band", design: [64, 32]},
  {name: "lotus", w: 96, h: 96, frames: 4, resident: false, anchor: "base", design: [80, 80]},
  {name: "sigil", w: 96, h: 96, frames: 4, resident: false, anchor: "center", design: [80, 80]},
  {name: "crown", w: 112, h: 80, frames: 4, resident: false, anchor: "center", design: [96, 64]},
  {name: "sun", w: 96, h: 96, frames: 4, resident: false, anchor: "center", design: [80, 80]},
  {name: "planet", w: 80, h: 80, frames: 2, resident: false, anchor: "center", design: [96, 96]},
  {name: "spark_light", w: 72, h: 72, frames: 4, resident: true, anchor: "center", design: [64, 64]},
  {name: "spark_dark", w: 72, h: 72, frames: 4, resident: true, anchor: "center", design: [64, 64]},
  {name: "shock", w: 64, h: 64, frames: 2, resident: true, anchor: "center", design: [80, 80]},
  {name: "guard", w: 64, h: 64, frames: 2, resident: true, anchor: "center", design: [64, 64]},
  {name: "veil", w: 72, h: 72, frames: 3, resident: false, anchor: "center", design: [48, 96]},
  {name: "abyss", w: 72, h: 72, frames: 3, resident: false, anchor: "center", design: [48, 96]},
];

const svg = (w: number, h: number, body: string) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
const blur = (id: string, d: number) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
const radial = (id: string, stops: [number, string, number][]) =>
  `<radialGradient id="${id}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
const range = (n: number) => Array.from({length: n}, (_, i) => i);
const polar = (cx: number, cy: number, r: number, deg: number) =>
  [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)].map(v => v.toFixed(1)).join(" ");

function star(cx: number, cy: number, points: number, outer: (i: number) => number, inner: number, turn: number) {
  return "M" + range(points * 2).map(i => polar(cx, cy, i % 2 ? inner : outer(i / 2), turn + i * 180 / points)).join("L") + "Z";
}

function burst(k: number, hot: string, mid: string, edge: string, core: string) {
  const reach = [30, 31, 26, 20][k]!, inner = [9, 5, 3, 2][k]!, a = [1, 1, 0.75, 0.4][k]!;
  return blur("b", 2.5) + radial("g", [[0, "#fff", a], [0.3, hot, 0.85 * a], [0.7, mid, 0.35 * a], [1, edge, 0]]) +
    `<circle cx="32" cy="32" r="${[24, 30, 31, 31][k]}" fill="url(#g)"/>` +
    `<path filter="url(#b)" fill="${mid}" opacity="${a}" d="${star(32, 32, 8, i => reach * (i % 2 ? 0.55 : 1), inner + 2, k * 9)}"/>` +
    `<path fill="${core}" opacity="${a}" d="${star(32, 32, 4, () => reach - 2, inner, 45 + k * 9)}"/>` +
    (k >= 2 ? range(7).map(i => `<circle cx="${polar(32, 32, 18 + k * 4 + (i * 5) % 7, i * 53).replace(" ", `" cy="`)}" r="${3 - k * 0.6}" fill="${hot}" opacity="${a}"/>`).join("") : "");
}

function beam(k: number, edge: string, mid: string, core: string, streak: string) {
  return `<linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${edge}" stop-opacity="0"/>
    <stop offset=".2" stop-color="${edge}" stop-opacity=".55"/><stop offset=".36" stop-color="${mid}" stop-opacity=".95"/>
    <stop offset=".46" stop-color="${core}"/><stop offset=".54" stop-color="${core}"/><stop offset=".64" stop-color="${mid}" stop-opacity=".95"/>
    <stop offset=".8" stop-color="${edge}" stop-opacity=".55"/><stop offset="1" stop-color="${edge}" stop-opacity="0"/></linearGradient>` +
    blur("b", 1.2) + `<rect width="64" height="32" fill="url(#g)"/>` +
    range(6).map(i => {
      const x = (i * 23 + k * 16) % 80 - 12, y = 8 + (i * 7) % 17;
      return `<ellipse filter="url(#b)" cx="${x}" cy="${y}" rx="${9 + i % 3 * 4}" ry="1.4" fill="${streak}" opacity=".8"/>`;
    }).join("");
}

// Baked stand-ins, one SVG per frame k of each effect.
const baked: Record<string, (k: number) => string> = {
  heart_ray: k => blur("b", 3) + radial("o", [[0, "#fff", 1], [0.22, "#f2fffb", 1], [0.48, "#5cffcf", 0.85], [1, "#14c98f", 0]]) +
    `<circle cx="32" cy="32" r="31" fill="url(#o)"/>` +
    `<path filter="url(#b)" fill="#9dffe4" d="${star(32, 32, 8, i => i % 2 ? 22 : 31, 5, k * 11)}"/>` +
    `<path fill="#fff" d="${star(32, 32, 4, () => 26 - k % 2 * 4, 3.5, 45 + k * 11)}"/>`,
  orion_lance: k => blur("b", 2.6) + `<linearGradient id="g"><stop offset="0" stop-color="#7a1fff" stop-opacity="0"/>
    <stop offset=".45" stop-color="#ff2b4e" stop-opacity=".8"/><stop offset=".88" stop-color="#ffd0d8"/><stop offset="1" stop-color="#fff"/></linearGradient>` +
    `<path filter="url(#b)" fill="#ff2b4e" d="M2 16L96 ${8 - k % 2}L126 16L96 ${24 + k % 2}Z"/>` +
    `<path fill="url(#g)" d="M6 16L100 12L124 16L100 20Z"/>` +
    `<path fill="#fff" d="${star(110, 16, 4, i => i % 2 ? 7 : 14 + k * 1.5, 2.2, k * 20)}"/>`,
  beam_light: k => beam(k, "#ff9d2e", "#ffe9a0", "#ffffff", "#ffffff"),
  beam_dark: k => beam(k, "#7a1fff", "#ff2b4e", "#05000a", "#ff6a8a"),
  lotus: k => {
    const open = [0.15, 0.45, 0.75, 1][k]!;
    const petal = (deg: number, len: number, fill: string) =>
      `<path transform="rotate(${deg} 40 58)" fill="${fill}" d="M40 58Q${40 - 9 - open * 5} ${58 - len * 0.5} 40 ${58 - len}Q${40 + 9 + open * 5} ${58 - len * 0.5} 40 58Z"/>`;
    return blur("b", 3) + `<linearGradient id="p" x2="0" y2="1"><stop stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd36b"/><stop offset="1" stop-color="#3fe0b0"/></linearGradient>` +
      `<g filter="url(#b)" opacity=".8">${range(7).map(i => petal((i - 3) * 26 * open, 44, "#ffd36b")).join("")}</g>` +
      range(7).map(i => petal((i - 3) * 24 * open, 40 - Math.abs(i - 3) * 3, "url(#p)")).join("") +
      `<ellipse cx="40" cy="58" rx="${10 + open * 8}" ry="5" fill="#fff" opacity=".9"/>`;
  },
  sigil: k => {
    const ring = (r: number, w: number, c: string) => `<circle cx="40" cy="40" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    const lines = `${ring(35, 2.5, "#ff3a5c")}${ring(27, 1.2, "#b04cff")}
      <path fill="none" stroke="#ff3a5c" stroke-width="2" d="M${range(4).map(i => polar(40, 40, 27, 45 + i * 90 + k * 22.5)).join("L")}Z"/>
      <path fill="none" stroke="#ff8aa0" stroke-width="1.5" d="M${polar(40, 40, 27, -90 - k * 30)}L${polar(40, 40, 27, 30 - k * 30)}L${polar(40, 40, 27, 150 - k * 30)}Z"/>` +
      range(24).map(i => `<path stroke="#ff3a5c" stroke-width="1.5" d="M${polar(40, 40, 36.5, i * 15 + k * 4)}L${polar(40, 40, i % 3 ? 39 : 40, i * 15 + k * 4)}"/>`).join("");
    return blur("b", 2.5) + `<g filter="url(#b)" opacity=".9">${lines}</g>${lines}<circle cx="40" cy="40" r="${7 + k}" fill="#05000a" stroke="#ff3a5c"/>`;
  },
  crown: k => {
    const d = "M10 52L14 24L28 38L36 10L48 32L60 10L68 38L82 24L86 52Z";
    return blur("b", 3.5) + `<linearGradient id="g" x2="0" y2="1"><stop stop-color="#2a0614"/><stop offset="1" stop-color="#05000a"/></linearGradient>` +
      `<path filter="url(#b)" fill="none" stroke="${k % 2 ? "#ff3a5c" : "#b04cff"}" stroke-width="${5 + k}" d="${d}"/>` +
      `<path fill="url(#g)" stroke="#ff3a5c" stroke-width="2" stroke-linejoin="round" d="${d}"/>` +
      `<path fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1" d="M14 50H82"/>` +
      `<path fill="#ff3a5c" d="${star(48, 44, 4, () => 6, 2, 45)}"/>` +
      range(5).map(i => `<circle cx="${[14, 36, 48, 60, 82][i]}" cy="${[24, 10, 32, 10, 24][i]! - 2 - (k + i) % 3}" r="1.8" fill="#fff"/>`).join("");
  },
  sun: k => blur("b", 3) + radial("c", [[0, "#fff", 1], [0.35, "#fff6d6", 1], [0.7, "#ffd36b", 1], [1, "#ff9d2e", 1]]) +
    radial("h", [[0, "#ffd36b", 0.9], [0.5, "#ff9d2e", 0.45], [1, "#ff9d2e", 0]]) +
    `<circle cx="40" cy="40" r="39" fill="url(#h)"/>` +
    `<path filter="url(#b)" fill="#fff0b8" d="${star(40, 40, 12, i => i % 2 ? 30 : 38, 19, k * 7.5)}"/>` +
    `<circle cx="40" cy="40" r="20" fill="url(#c)"/>`,
  planet: k => {
    const crack = "M48 6L42 30L54 46L40 64L52 80L46 92";
    const half = (keep: string, dx: number) => `<g transform="translate(${dx} ${Math.abs(dx) / 2})"><clipPath id="c${dx}"><path d="${keep}"/></clipPath>
      <g clip-path="url(#c${dx})"><circle cx="48" cy="48" r="44" fill="url(#g)" stroke="#ff7a1f" stroke-width="3"/>
      <path d="M16 36Q40 44 44 16M66 72Q60 52 86 48M22 70Q40 62 44 80" stroke="#ffb03a" stroke-width="2.5" fill="none"/></g></g>`;
    return blur("b", 4) + radial("g", [[0, "#f08a4a", 1], [0.55, "#8a3020", 1], [1, "#2a0e0c", 1]]) +
      (k === 0
        ? half("M0 0H96V96H0Z", 0) + `<path filter="url(#b)" d="${crack}" stroke="#ffd27a" stroke-width="7" fill="none"/><path d="${crack}" stroke="#fff4c8" stroke-width="2.5" fill="none"/>`
        : `<path filter="url(#b)" d="${crack}" stroke="#ff7a1f" stroke-width="16" fill="none"/>` +
          half(`M0 0H48L42 30 54 46 40 64 52 80 46 96H0Z`, -6) + half(`M48 0H96V96H46L52 80 40 64 54 46 42 30Z`, 6));
  },
  spark_light: k => burst(k, "#fff6d2", "#5cffcf", "#14c98f", "#ffffff"),
  spark_dark: k => burst(k, "#ffd0d8", "#ff2b4e", "#7a1fff", "#fff0f4"),
  shock: k => blur("b", k ? 1.5 : 3.5) +
    `<circle filter="url(#b)" cx="40" cy="40" r="${k ? 36 : 33}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="${k ? 4 : 9}"/>` +
    `<circle cx="40" cy="40" r="${k ? 36 : 33}" fill="none" stroke="#fff" stroke-width="${k ? 1.5 : 3}"/>`,
  guard: k => {
    const hex = "M" + range(6).map(i => polar(32, 32, 27, i * 60 + 30)).join("L") + "Z";
    return blur("b", 2.5) + `<path d="${hex}" fill="#fff" fill-opacity="${k ? 0.08 : 0.22}"/>` +
      `<path filter="url(#b)" d="${hex}" fill="none" stroke="#fff" stroke-width="6" opacity="${k ? 0.5 : 1}"/>` +
      `<path d="${hex}" fill="none" stroke="#fff" stroke-width="2" ${k ? 'stroke-dasharray="14 6"' : ""}/>`;
  },
  veil: k => blur("b", 3) + `<linearGradient id="g" x2="0" y2="1"><stop stop-color="#e8fff8" stop-opacity=".95"/><stop offset=".6" stop-color="#5cffcf" stop-opacity=".6"/><stop offset="1" stop-color="#14c98f" stop-opacity="0"/></linearGradient>` +
    range(3).map(i => {
      const p = k * 1.1 + i * 2.1, x = 24 + Math.sin(p) * 8;
      return `<path filter="url(#b)" fill="none" stroke="url(#g)" stroke-width="${7 - i * 2}" stroke-linecap="round"
        d="M${x} 6C${x + 14} 30 ${x - 16} 58 ${24 + Math.sin(p + 2) * 10} 90"/>`;
    }).join("") + `<path fill="none" stroke="#fff" stroke-width="1.5" d="M${24 + Math.sin(k * 1.1) * 8} 8C38 32 10 58 ${24 + Math.sin(k * 1.1 + 2) * 10} 88"/>`,
  abyss: k => blur("b", 3.5) + range(5).map(i => {
    const y = 14 + i * 17, x = 24 + Math.sin(k * 1.3 + i * 1.7) * 9, r = 13 - Math.abs(i - 2) * 2;
    return `<circle filter="url(#b)" cx="${x}" cy="${y}" r="${r + 3}" fill="#ff2b4e" opacity=".55"/><circle cx="${x}" cy="${y}" r="${r}" fill="#0a0010" opacity=".85"/>`;
  }).join("") + range(4).map(i => `<circle cx="${12 + i * 8 + k * 3}" cy="${20 + i * 19}" r="1.5" fill="#ff8aa0"/>`).join(""),
};

// The anchor's place in the stored box, where the watch pins the sprite.
function pivot(fx: Effect, isPainted: boolean): [number, number] {
  if (!isPainted || fx.anchor === "center") return [fx.w / 2, fx.h / 2];
  return fx.anchor === "lead" ? [fx.w, fx.h / 2] : fx.anchor === "base" ? [fx.w / 2, fx.h] : [0, fx.h / 2];
}

// Fits painted frames into the effect's box with one crop and scale for every frame, cut so the anchor
// lands on the box's pivot.
async function painted(paths: string[], fx: Effect) {
  const images = await Promise.all(paths.map(path => keyed(path)));
  const boxes = images.map(({data, info}) => opaqueBox(data, info.width, info.height)).filter(b => b !== null);
  if (!boxes.length) return null;
  const {width: W, height: H} = images[0]!.info;
  const l = Math.min(...boxes.map(b => b.left)), t = Math.min(...boxes.map(b => b.top));
  const r = Math.max(...boxes.map(b => b.left + b.width)), b = Math.max(...boxes.map(b => b.top + b.height));
  const ax = fx.anchor === "lead" ? Math.round(W * 500 / 512) : W / 2;
  const ay = fx.anchor === "base" ? b : H / 2;
  const hw = Math.ceil(Math.max(ax - l, r - ax)), hh = Math.ceil(Math.max(ay - t, b - ay));
  const crop = fx.anchor === "lead" ? {left: l, top: ay - hh, right: ax, bottom: ay + hh}
    : fx.anchor === "base" ? {left: ax - hw, top: t, right: ax + hw, bottom: b}
    : fx.anchor === "band" ? {left: 0, top: ay - hh, right: W, bottom: ay + hh}
    : {left: ax - hw, top: ay - hh, right: ax + hw, bottom: ay + hh};
  const left = Math.max(0, Math.floor(crop.left)), top = Math.max(0, Math.floor(crop.top));
  const width = Math.min(W, Math.ceil(crop.right)) - left, height = Math.min(H, Math.ceil(crop.bottom)) - top;
  const position = fx.anchor === "lead" ? "right" : fx.anchor === "base" ? "bottom" : "centre";
  return Promise.all(images.map(async ({data, info}) => feather(await sharp(data, {raw: info}).extract({left, top, width, height})
    .resize(fx.w, fx.h, {fit: fx.anchor === "band" ? "fill" : "contain", position, background: {r: 0, g: 0, b: 0, alpha: 0}, kernel: "lanczos3"})
    .ensureAlpha().raw().toBuffer({resolveWithObject: true}), fx.anchor !== "band")));
}

// Paint that runs past the box is cut straight at its edge, and the watch draws that edge scaled up as a
// line (Heart Ray's head read as a pale box). Fade alpha to zero over the outer eighth of each side; a band
// is stretched along its length, so only its top and bottom fade.
const FEATHER = 0.12;
async function feather({data, info}: {data: Buffer; info: OutputInfo}, sides: boolean) {
  const {width: w, height: h} = info;
  const ramp = (d: number, n: number) => d >= n ? 1 : (d / n) ** 2 * (3 - 2 * d / n);
  const nx = Math.max(2, w * FEATHER), ny = Math.max(2, h * FEATHER);
  for (let y = 0; y < h; y++) {
    const ky = ramp(Math.min(y + 0.5, h - y - 0.5), ny);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3;
      data[i] = Math.round(data[i]! * ky * (sides ? ramp(Math.min(x + 0.5, w - x - 0.5), nx) : 1));
    }
  }
  return sharp(data, {raw: {width: w, height: h, channels: 4}}).png().toBuffer();
}

export async function bakeEffects(raw: string, save: Save, missing: (path: string) => void) {
  const folder = raw + "/fx";
  const files = existsSync(folder) ? readdirSync(folder) : [];
  const rows: string[] = [];
  for (const fx of effects) {
    const paths = files.filter(file => new RegExp(`^${fx.name}_\\d+\\.png$`).test(file))
      .sort((a, b) => a.localeCompare(b, "en", {numeric: true})).map(file => folder + "/" + file);
    let frames = paths.length ? await painted(paths, fx) : null;
    const isPainted = frames !== null;
    if (!frames) {
      range(fx.frames).forEach(k => missing(`fx/${fx.name}_${k}.png`));
      const [dw, dh] = fx.design;
      frames = await Promise.all(range(fx.frames).map(k => sharp(svg(dw, dh, baked[fx.name]!(k)))
        .resize(fx.w, fx.h, {fit: "contain", background: {r: 0, g: 0, b: 0, alpha: 0}}).png().toBuffer()));
    }
    const id = "fx_" + fx.name;
    await save(id, sharp({create: {width: fx.w * frames.length, height: fx.h, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}})
      .composite(frames.map((input, k) => ({input, left: k * fx.w, top: 0}))), "alpha");
    const [px, py] = pivot(fx, isPainted);
    rows.push(`[Rez.Drawables.${id}, ${fx.w}, ${fx.h}, ${frames.length}, ${fx.resident}, ${px}, ${py}]`);
  }
  return `enum { ${effects.map(fx => "FX_" + fx.name.toUpperCase()).join(", ")} }\n` +
    `const FX = [\n    ${rows.join(",\n    ")}\n];\n`;
}

export async function bakeKit(save: Save) {
  await save("FxGlow", sharp(svg(32, 32, radial("g", [[0, "#fff", 1], [0.25, "#fff", 0.8], [0.6, "#fff", 0.28], [1, "#fff", 0]]) +
    `<rect width="32" height="32" fill="url(#g)"/>`)), "alpha");
  await save("FxHot", sharp(svg(96, 96, radial("g", [[0, "#fff", 1], [0.18, "#fff", 0.9], [0.45, "#fff", 0.3], [1, "#fff", 0]]) +
    `<rect width="96" height="96" fill="url(#g)"/>`)), "alpha");
  await save("FxStreak", sharp(svg(32, 8, `<linearGradient id="g"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff"/></linearGradient>` +
    blur("b", 0.8) + `<path filter="url(#b)" fill="url(#g)" d="M0 4L28 1.5Q32 4 28 6.5Z"/>`)), "alpha");
  const ray = (deg: number, r: number, w: number) =>
    `<path transform="rotate(${deg} 32 32)" fill="url(#r)" d="M32 ${32 - w}L${32 + r} 32L32 ${32 + w}Z"/>`;
  await save("FxRays", sharp(svg(64, 64, radial("r", [[0, "#fff8d8", 0.95], [0.45, "#fff0c0", 0.72], [0.82, "#ffe088", 0.25], [1, "#ffd36b", 0]]) +
    blur("b", 1.2) + `<g filter="url(#b)">${range(8).map(k => ray(k * 45, k % 2 === 0 ? 31 : 22, k % 2 === 0 ? 2.8 : 2.0)).join("")}</g>`)), "alpha");
}
