import sharp from "sharp";
import { keyed, opaqueBox, type Save } from "./image.ts";

const SCREEN = 466;
// Stored at three quarters of the 466x155 strip it fills; it only ever slides past.
const CUT_WIDTH = 350, CUT_HEIGHT = 116;
export const colors = ["#5cffcf", "#ff4d6d"];
const gold = "#ffd98a";
const HEAVY = "Avenir Next Condensed";
const SERIF = "Optima";

function esc(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll("'", "&#39;");
}

function svg(body: string, width = SCREEN, height = SCREEN) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
}

// A banner's resource decode and its buffer both scale with its pixels, so keep only the lettering and its glow.
async function trimmed(image: Buffer) {
  const {data, info} = await sharp(image).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const box = opaqueBox(data, info.width, info.height)!;
  return sharp(data, {raw: info}).extract(box);
}

type Style = {size: number; fill?: [string, string]; stroke?: string; glow?: string; spacing?: number;
  family?: string; italic?: boolean; weight?: number; anchor?: "middle" | "start" | "end"};

async function inkWidth(family: string) {
  const text = `<text x="450" y="100" text-anchor="middle" font-family="${family}" font-weight="900" font-style="italic" font-size="76">POLARITY</text>`;
  const {data, info} = await sharp(svg(text, 900, 200)).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  return opaqueBox(data, info.width, info.height)!.width;
}

// Only macOS has HEAVY. Another system draws a wider font in its place, which runs off the round screen.
const HEAVY_SQUEEZE = await inkWidth(HEAVY) === await inkWidth("No Such Font") ? 0.79 : 1;

let gradients = 0;
// Heavy fighting-game type: a vertical gradient fill, a dark stroke, an outer glow.
export function title(text: string, x: number, y: number, s: Style) {
  const id = "t" + gradients++;
  const [top, bottom] = s.fill ?? ["#ffffff", gold];
  const font = `font-family="${s.family ?? HEAVY}" font-weight="${s.weight ?? 900}" font-size="${s.size}"
    font-style="${s.italic === false ? "normal" : "italic"}" text-anchor="${s.anchor ?? "middle"}"
    letter-spacing="${s.spacing ?? 0}" x="${x}" y="${y}"`;
  const glow = s.glow ? `<filter id="${id}g" x="-30%" y="-60%" width="160%" height="220%">
      <feGaussianBlur stdDeviation="${s.size / 9}"/></filter>
    <text ${font} fill="${s.glow}" stroke="${s.glow}" stroke-width="${s.size / 8}" filter="url(#${id}g)">${esc(text)}</text>` : "";
  const squeeze = s.family ? 1 : HEAVY_SQUEEZE;
  const lettering = `<linearGradient id="${id}" x1="0" y1="${y - s.size * 0.8}" x2="0" y2="${y}" gradientUnits="userSpaceOnUse">
      <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>${glow}
    <text ${font} fill="none" stroke="${s.stroke ?? "#0a0716"}" stroke-width="${s.size / 7}" stroke-linejoin="round">${esc(text)}</text>
    <text ${font} fill="url(#${id})">${esc(text)}</text>`;
  return squeeze === 1 ? lettering : `<g transform="translate(${x * (1 - squeeze)}) scale(${squeeze} 1)">${lettering}</g>`;
}

function band(y: number, height: number, opacity = 0.82, fade = 26) {
  return `<linearGradient id="b${y}" x1="0" y1="${y}" x2="0" y2="${y + height}" gradientUnits="userSpaceOnUse">
    <stop stop-color="#05040f" stop-opacity="0"/><stop offset="${fade / height}" stop-color="#05040f" stop-opacity="${opacity}"/>
    <stop offset="${1 - fade / height}" stop-color="#05040f" stop-opacity="${opacity}"/><stop offset="1" stop-color="#05040f" stop-opacity="0"/>
    </linearGradient><rect y="${y}" width="${SCREEN}" height="${height}" fill="url(#b${y})"/>`;
}

function vignette(strength = 0.9) {
  return `<radialGradient id="v" cx="233" cy="233" r="233" gradientUnits="userSpaceOnUse">
    <stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${strength}"/>
    </radialGradient><rect width="${SCREEN}" height="${SCREEN}" fill="url(#v)"/>`;
}

async function square(path: string, left: number, top: number, size: number, out = SCREEN) {
  return sharp(path).extract({left, top, width: size, height: size}).resize(out, out, {kernel: "lanczos3"}).toBuffer();
}

async function compose(base: Buffer, overlay: string) {
  return sharp(base).composite([{input: svg(overlay)}]).removeAlpha();
}

const names = [["HANA", "SOLENNE", "THE OPEN HAND", "SERVICE TO OTHERS"],
               ["KAIDEN", "VORR", "THE CLOSED FIST", "SERVICE TO SELF"]];
export const moveNames = [["LOGOS BLOOM", "HARVEST DAWN"], ["CROWN OF SEPARATION", "MALDEK'S FALL"]];

export async function bakeScreens(art: string, save: Save) {
  const raw = art + "/raw";
  const titleArt = await square(raw + "/screens/title.png", 176, 368, 886);
  await save("Title", await compose(titleArt, band(0, 190, 0.55, 60) +
    title("POLARITY", 233, 132, {size: 76, fill: ["#fffdf2", "#ffc55c"], glow: "#ff9d2e", spacing: 2}) +
    title("THE HARVEST IS UPON YOU", 233, 160, {size: 15, family: SERIF, weight: 600, italic: false,
      fill: ["#fff3cf", "#ffd98a"], spacing: 3.2}) + vignette(0.6)), "png");

  for (const [hero, name] of ["hana", "kaiden"].entries()) {
    const color = colors[hero]!;
    const [first, last, epithet, path] = names[hero]!;
    const {data, info} = await keyed(raw + "/screens/p_" + name + ".png");
    const bust = await sharp(data, {raw: info}).extract({left: 120, top: 0, width: 1060, height: 1060})
      .resize(430, 430, {kernel: "lanczos3"}).png().toBuffer();
    const sigil = hero === 0
      ? `<g fill="none" stroke="${color}" stroke-opacity=".38" stroke-width="2"><path d="M233 40L400 330H66Z"/><path d="M233 426L400 136H66Z"/>
         <circle cx="233" cy="233" r="200"/><circle cx="233" cy="233" r="186" stroke-dasharray="3 9"/></g>`
      : `<g fill="none" stroke="${color}" stroke-opacity=".42" stroke-width="3"><path d="M233 30L436 233 233 436 30 233Z"/>
         <path d="M233 92L374 233 233 374 92 233Z" stroke-width="1.5"/><circle cx="233" cy="233" r="200" stroke-dasharray="2 12"/></g>`;
    const bg = svg(`<radialGradient id="r" cx="233" cy="190" r="300" gradientUnits="userSpaceOnUse">
        <stop stop-color="${hero ? "#5a0f22" : "#0b5546"}"/><stop offset=".65" stop-color="${hero ? "#1d0710" : "#071a1f"}"/>
        <stop offset="1" stop-color="#030208"/></radialGradient><rect width="466" height="466" fill="url(#r)"/>${sigil}`);
    const select = await sharp(bg).composite([{input: bust, left: 18, top: 36},
      {input: svg(band(300, 166, 0.9, 30) + band(0, 92, 0.75, 30) +
        title("CHOOSE YOUR PATH", 233, 66, {size: 17, family: SERIF, weight: 600, italic: false, spacing: 3, fill: ["#ffffff", gold]}) +
        title(first + " " + last, 233, 365, {size: 40, fill: ["#ffffff", color], glow: color}) +
        title(epithet + "  ·  " + path, 233, 392, {size: 13, family: SERIF, weight: 600, italic: false, spacing: 1.6, fill: [gold, gold]}) +
        `<g fill="${color}"><path d="M44 233l18 -16v32Z"/><path d="M422 233l-18 -16v32Z"/></g>` + vignette(0.7))}])
      .removeAlpha().toBuffer();
    await save("Select" + first[0] + first.slice(1).toLowerCase(), sharp(select), "png");

    // Kaiden's face sits high in his poster: crop from its top so the title clears his eyes.
    const poster = await square(art + "/posters/poster_" + name + ".png", 0, hero ? 0 : 40, 1024);
    await save("Win" + first[0] + first.slice(1).toLowerCase(), await compose(poster,
      band(0, 120, 0.6, 50) + title(first + " WINS", 233, hero ? 84 : 96, {size: 50, fill: ["#ffffff", color], glow: color}) +
      band(286, 180, 0.88, 40) + vignette(0.5)), "png");

    const eyes = await sharp(raw + "/screens/cutin_" + name + ".png").resize(CUT_WIDTH, CUT_HEIGHT, {kernel: "lanczos3"}).toBuffer();
    await save("Cut" + first[0] + first.slice(1).toLowerCase(), sharp(eyes).composite([{input: svg(
      `<path d="M0 1.5H${CUT_WIDTH}M0 ${CUT_HEIGHT - 1.5}H${CUT_WIDTH}" stroke="${color}" stroke-width="3"/>`, CUT_WIDTH, CUT_HEIGHT)}]).removeAlpha());
    for (const [tier, move] of moveNames[hero]!.entries()) {
      const width = 420, height = 70;
      await save(`Move${hero}${tier}`, await trimmed(svg(title(move, width / 2, 52, {size: move.length > 14 ? 34 : 42,
        fill: ["#ffffff", tier ? "#ffe9a3" : color], glow: tier ? "#ffb347" : color, spacing: 1}), width, height)));
    }
  }

  const versus = await square(art + "/posters/poster_versus.png", 366, 0, 941);
  await save("Versus", await compose(versus, band(0, 100, 0.7, 40) + band(318, 148, 0.86, 40) +
    title("VS", 233, 262, {size: 96, fill: ["#ffffff", "#ffcf6b"], glow: "#ff8a1f"}) +
    title("HANA", 128, 352, {size: 30, fill: ["#ffffff", colors[0]!], glow: colors[0]}) +
    title("KAIDEN", 338, 352, {size: 30, fill: ["#ffffff", colors[1]!], glow: colors[1]}) + vignette(0.5)), "png");

  const calls: [string, string, number, [string, string], string][] = [
    ["CallRound1", "ROUND 1", 64, ["#ffffff", gold], "#ff9a3c"],
    ["CallRound2", "ROUND 2", 64, ["#ffffff", gold], "#ff9a3c"],
    ["CallRound3", "FINAL ROUND", 54, ["#ffffff", "#ffb36b"], "#ff5a2e"],
    ["CallFight", "FIGHT!", 86, ["#fffbe8", "#ffcf4a"], "#ff6a1a"],
    ["CallKO", "K.O.", 104, ["#ffffff", "#ff6a6a"], "#ff1f3d"],
    ["CallTime", "TIME", 80, ["#ffffff", "#9ad8ff"], "#3c8dff"],
    ["CallPerfect", "PERFECT", 66, ["#ffffff", "#fff09a"], "#ffd23c"],
  ];
  for (const [id, text, size, fill, glow] of calls) {
    await save(id, await trimmed(svg(title(text, 200, size * 0.92 + 8, {size, fill, glow, spacing: 2}), 400, Math.round(size * 1.25))));
  }
  return `const CALL_TEXTS = ${JSON.stringify(calls.map(c => c[1]))};\nconst MOVE_TEXTS = ${JSON.stringify(moveNames)};\n`;
}
