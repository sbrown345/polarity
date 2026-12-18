import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ffmpeg, measure, piper, root, run } from "./audio-render.ts";
import {
  affine, blit, blur, Canvas, dilate, dot, glow, hash, paintMask, radialLines, sideLines, sprite, stamp, streak, vignette,
  type Cam, type Img, type Mask, type RGB, type Sprite,
} from "./video/paint.ts";

const out = join(root, "out/video");
mkdirSync(join(out, "vo"), { recursive: true });
mkdirSync(join(out, "text"), { recursive: true });
mkdirSync(join(root, "media"), { recursive: true });

const FPS = 30;
const BEAT = 60 / 132;
const at = (beats: number) => beats * BEAT;
const END = at(91);
const VOICE = 209;
const knock = [0, 0.5, 1.5].map(b => b * BEAT);
const LOGO_AT = at(80) + knock[2];

type Ease = (u: number) => number;
const smooth: Ease = u => u * u * (3 - 2 * u);
const accelerate: Ease = u => u * u * u;
const settle: Ease = u => 1 - (1 - u) ** 3;
const snap: Ease = u => 1 - (1 - u) ** 6;
const clamp01 = (u: number) => Math.min(1, Math.max(0, u));

type Enter = "black" | "leak" | "dissolve" | "cut" | "flash" | "slam" | "whipL" | "whipR" | "whipD";
type Look = { rain?: number; motes?: number; bubbles?: number; embers?: number; violet?: number };
type Shot = {
  art: string; watchArt?: string; beats: number; enter: Enter; ease?: Ease;
  wide: [Cam, Cam]; watch: [Cam, Cam]; look?: Look;
  cutin?: { side: 1 | -1; tint: RGB };
};

const intro = (n: number) => `art/raw/intro/shot_${String(n).padStart(2, "0")}.png`;
const shots: Shot[] = [
  { art: intro(1), beats: 9, enter: "black", look: { violet: 0.16, motes: 0.4 },
    wide: [{ z: 1.35, x: 0.5, y: 0.25 }, { z: 1.18, x: 0.45, y: 0.62 }],
    watch: [{ z: 1.3, x: 0.45, y: 0.28 }, { z: 1.25, x: 0.38, y: 0.64 }] },
  { art: intro(2), beats: 7, enter: "leak", look: { motes: 1 },
    wide: [{ z: 1.0, x: 0.5, y: 0.62 }, { z: 1.6, x: 0.5, y: 0.2 }],
    watch: [{ z: 1.05, x: 0.5, y: 0.56 }, { z: 1.8, x: 0.5, y: 0.2 }] },
  { art: intro(3), beats: 7, enter: "dissolve", look: { bubbles: 1 },
    wide: [{ z: 1.12, x: 0.5, y: 0.2 }, { z: 1.55, x: 0.52, y: 0.38 }],
    watch: [{ z: 1.1, x: 0.5, y: 0.28 }, { z: 1.7, x: 0.52, y: 0.37 }] },
  { art: intro(4), beats: 9, enter: "whipD", ease: accelerate, look: { rain: 1 },
    wide: [{ z: 1.0, x: 0.5, y: 0.45, r: -3 }, { z: 1.95, x: 0.55, y: 0.4, r: 2 }],
    watch: [{ z: 1.0, x: 0.52, y: 0.45, r: -3 }, { z: 2.1, x: 0.55, y: 0.39, r: 2 }] },
  { art: intro(5), beats: 7, enter: "cut", look: { rain: 0.8 },
    wide: [{ z: 1.05, x: 0.5, y: 0.5 }, { z: 1.4, x: 0.6, y: 0.45 }],
    watch: [{ z: 1.1, x: 0.6, y: 0.46 }, { z: 1.5, x: 0.62, y: 0.43 }] },
  { art: intro(6), beats: 8, enter: "whipL", look: { rain: 1 },
    wide: [{ z: 1.45, x: 0.85, y: 0.38 }, { z: 1.3, x: 0.38, y: 0.38 }],
    watch: [{ z: 1.5, x: 0.88, y: 0.4 }, { z: 1.45, x: 0.36, y: 0.36 }] },
  { art: intro(7), beats: 8, enter: "whipR", ease: settle, look: { rain: 1 },
    wide: [{ z: 1.45, x: 0.18, y: 0.45 }, { z: 1.55, x: 0.64, y: 0.36 }],
    watch: [{ z: 1.5, x: 0.2, y: 0.45 }, { z: 1.6, x: 0.8, y: 0.32 }] },
  { art: intro(8), beats: 9, enter: "flash", ease: settle, look: { embers: 1 },
    wide: [{ z: 1.7, x: 0.6, y: 0.42, r: 3 }, { z: 1.05, x: 0.55, y: 0.48, r: -1 }],
    watch: [{ z: 1.9, x: 0.62, y: 0.42, r: 3 }, { z: 1.15, x: 0.55, y: 0.47, r: -1 }] },
  { art: "art/raw/screens/cutin_hana.png", beats: 2, enter: "slam", cutin: { side: -1, tint: [0.35, 1, 0.55] },
    wide: [{ z: 1, x: 0.5, y: 0.5 }, { z: 1, x: 0.5, y: 0.5 }], watch: [{ z: 1, x: 0.5, y: 0.5 }, { z: 1, x: 0.5, y: 0.5 }] },
  { art: "art/raw/screens/cutin_kaiden.png", beats: 2, enter: "slam", cutin: { side: 1, tint: [1, 0.12, 0.2] },
    wide: [{ z: 1, x: 0.5, y: 0.5 }, { z: 1, x: 0.5, y: 0.5 }], watch: [{ z: 1, x: 0.5, y: 0.5 }, { z: 1, x: 0.5, y: 0.5 }] },
  { art: "art/posters/poster_versus.png", beats: 4, enter: "flash", ease: settle,
    wide: [{ z: 1.05, x: 0.5, y: 0.45 }, { z: 1.4, x: 0.5, y: 0.42 }],
    watch: [{ z: 1.2, x: 0.5, y: 0.43 }, { z: 1.6, x: 0.5, y: 0.42 }] },
  { art: intro(9), beats: 6, enter: "cut", ease: snap,
    wide: [{ z: 1.0, x: 0.45, y: 0.5 }, { z: 1.65, x: 0.5, y: 0.45 }],
    watch: [{ z: 1.0, x: 0.45, y: 0.5 }, { z: 1.8, x: 0.5, y: 0.45 }] },
  { art: intro(10), watchArt: "art/raw/screens/title.png", beats: 13, enter: "flash", ease: settle, look: { motes: 0.7 },
    wide: [{ z: 1.25, x: 0.5, y: 0.55 }, { z: 1.0, x: 0.5, y: 0.5 }],
    watch: [{ z: 1.2, x: 0.5, y: 0.56 }, { z: 1.0, x: 0.5, y: 0.5 }] },
];
const starts = shots.reduce<number[]>((acc, s, i) => [...acc, (acc[i] ?? 0) + s.beats], [0]).map(at);
if (Math.abs(starts[shots.length] - END) > 1e-9) throw Error("Shot beats must sum to the film length");

type Caption = { at: number; text: string; watch: string[]; underLogo?: boolean };
type Line = Caption & { next?: Caption };
const lines: Line[] = [
  { at: 1.1, text: "We greet you at the close of a cycle.", watch: ["We greet you", "at the close of a cycle."] },
  { at: 4.5, text: "Once, you knew us.", watch: ["Once, you knew us."] },
  { at: 7.75, text: "You asked to forget.", watch: ["You asked to forget."] },
  { at: at(32) - 1.78, text: "How else could you hear a stranger knock,", watch: ["How else could you", "hear a stranger knock,"],
    next: { at: at(32), text: "and wonder whether to answer?", watch: ["and wonder", "whether to answer?"] } },
  { at: 18.15, text: "One of you opened the door.", watch: ["One of you", "opened the door."] },
  { at: 21.8, text: "One of you named the price.", watch: ["One of you", "named the price."] },
  { at: 25.45, text: "We have kept the sound of that hour.", watch: ["We have kept the sound", "of that hour."] },
  { at: at(72) + 0.46, text: "Hear it again.", watch: ["Hear it again."] },
  { at: LOGO_AT + 0.85, text: "The harvest is upon you.", watch: ["The harvest is upon you."], underLogo: true },
];

const captions = lines.flatMap((line, index) => (line.next ? [line, line.next] : [line]).map(c => ({ ...c, index })));
const speech = (l: Line) => l.next ? l.text + " " + l.next.text : l.text;

type Hit = { at: number; sfx: string; gain: number; lowpass?: number; reverse?: boolean };
const SFX_GAIN = 0.3;
const hits: Hit[] = [
  ...[0, 0.5, 1.5].map(b => ({ at: at(32 + b), sfx: "hit_medium", gain: 0.55, lowpass: 1400 })),
  { at: at(23) - 0.12, sfx: "whiff_heavy", gain: 0.7 },
  { at: at(39) - 0.12, sfx: "whiff_heavy", gain: 0.7 },
  { at: at(47) - 0.12, sfx: "whiff_heavy", gain: 0.7 },
  { at: at(55), sfx: "ko_boom", gain: 0.6, lowpass: 700 },
  { at: at(64) - 0.6, sfx: "super_charge", gain: 0.55 },
  { at: at(64), sfx: "cut_in", gain: 0.9 },
  { at: at(64), sfx: "hit_heavy", gain: 0.6 },
  { at: at(66), sfx: "cut_in", gain: 0.9 },
  { at: at(66), sfx: "lance_cast", gain: 0.5 },
  { at: at(68), sfx: "logos_bloom", gain: 0.8 },
  { at: at(68), sfx: "crown", gain: 0.8 },
  { at: at(68), sfx: "hit_heavy", gain: 0.8 },
  { at: at(72), sfx: "dash", gain: 0.7 },
  { at: at(75), sfx: "hit_heavy", gain: 1 },
  { at: at(75), sfx: "block", gain: 0.6 },
  { at: at(75), sfx: "lance_impact", gain: 0.5 },
  { at: at(78) - 0.9, sfx: "ko_boom", gain: 0.5, reverse: true },
  { at: at(78), sfx: "round_open", gain: 0.6 },
  { at: LOGO_AT, sfx: "ko_boom", gain: 0.9 },
  { at: LOGO_AT, sfx: "hit_heavy", gain: 0.7 },
  { at: LOGO_AT + 0.4, sfx: "meter_full", gain: 0.45 },
];

type Pulse = { at: number; peak: number; decay: number; rgb?: RGB };
const flashes: Pulse[] = [
  { at: at(55), peak: 0.85, decay: 0.25, rgb: [1, 0.62, 0.3] },
  { at: at(64), peak: 0.9, decay: 0.07 },
  { at: at(66), peak: 0.9, decay: 0.07 },
  { at: at(68), peak: 1, decay: 0.12 },
  { at: at(72), peak: 0.5, decay: 0.06 },
  { at: at(75) + 2 / FPS, peak: 1, decay: 0.16 },
  { at: at(78), peak: 1, decay: 0.45 },
  { at: LOGO_AT, peak: 0.9, decay: 0.18 },
];
const shakes: Pulse[] = [
  ...[0, 0.5, 1.5].map(b => ({ at: at(32 + b), peak: 3, decay: 0.07 })),
  { at: at(55), peak: 10, decay: 0.4 },
  { at: at(64), peak: 8, decay: 0.15 },
  { at: at(66), peak: 8, decay: 0.15 },
  { at: at(68), peak: 16, decay: 0.3 },
  { at: at(75), peak: 22, decay: 0.35 },
  { at: LOGO_AT, peak: 12, decay: 0.3 },
];
const inverts = [at(75)];
const leaks = [{ at: at(9), rgb: [1, 0.72, 0.32] as RGB }];
const pulses = [at(80), at(80) + knock[1]];

function pulse(list: Pulse[], t: number) {
  let v = 0;
  for (const p of list) if (t >= p.at) v = Math.max(v, p.peak * Math.exp(-(t - p.at) / p.decay));
  return v;
}

function probe(path: string) {
  const [w, h] = run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", path])
    .stdout.toString().trim().split(",").map(Number);
  return { w: w!, h: h! };
}

function load(path: string, half = false): Img {
  let { w, h } = probe(join(root, path));
  if (half) { w = Math.round(w / 2); h = Math.round(h / 2); }
  const px = ffmpeg("-v", "error", "-i", join(root, path), "-vf", `scale=${w}:${h}:flags=lanczos`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-").stdout;
  if (px.length !== w * h * 3) throw Error("Short decode of " + path);
  return { w, h, px: new Uint8Array(px.buffer, px.byteOffset, px.length) };
}

const images = new Map<string, { full: Img; half: Img }>();
function art(path: string) {
  let entry = images.get(path);
  if (!entry) images.set(path, entry = { full: load(path), half: load(path, true) });
  return entry;
}

type TextSpec = { id: string; text: string; font: string; size: number; tracking?: number; skew?: number; pad?: number };
function rasterize(specs: TextSpec[]) {
  const files = specs.map(s => join(out, "text", s.id + ".a"));
  run(["swift", join(root, "tools/video/text.swift")], JSON.stringify(specs.map((s, i) => ({
    out: files[i], text: s.text, font: s.font, size: s.size, tracking: s.tracking ?? 0, skew: s.skew ?? 0, pad: s.pad ?? 12,
  }))));
  return new Map(specs.map((s, i): [string, Mask] => {
    const raw = readFileSync(files[i]!);
    const w = raw.readUInt32LE(0), h = raw.readUInt32LE(4);
    const a = new Float32Array(w * h);
    for (let p = 0; p < w * h; p++) a[p] = raw[8 + p]! / 255;
    return [s.id, { w, h, a }];
  }));
}

const lerp3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ramp(stops: [number, RGB][]) {
  return (u: number): RGB => {
    for (let i = 1; i < stops.length; i++) {
      const [u1, c1] = stops[i]!, [u0, c0] = stops[i - 1]!;
      if (u <= u1) return lerp3(c0, c1, clamp01((u - u0) / (u1 - u0)));
    }
    return stops[stops.length - 1]![1];
  };
}

function framed(masks: Map<string, Mask>, id: string, layers: (m: Mask) => [Mask, (x: number, y: number) => RGB, number][]) {
  const m = masks.get(id)!;
  const s = sprite(m.w, m.h);
  for (const [mask, color, alpha] of layers(m)) paintMask(s, mask, 0, 0, color, alpha);
  return s;
}

type View = {
  name: string; w: number; h: number; watch: boolean; canvas: Canvas; spare: Canvas; shade: Float32Array;
  captions: Sprite[][]; logo: Sprite; sub: Sprite; k: number;
};

function makeView(name: string, w: number, h: number, watch: boolean): View {
  const k = watch ? 0.29 : 1;
  const cap = watch ? 21 : 46;
  const specs: TextSpec[] = [
    { id: `${name}-logo`, text: "POLARITY", font: "Futura-CondensedExtraBold", size: 250 * k, tracking: 10 * k, skew: 12, pad: Math.round(44 * k) },
    { id: `${name}-sub`, text: "THE HARVEST", font: "Optima-Bold", size: 58 * k, tracking: 30 * k, pad: Math.round(20 * k) },
    ...captions.flatMap((l, i) => (watch ? l.watch : [l.text]).map((text, j) => ({
      id: `${name}-line${i}-${j}`, text, font: "Optima-Italic", size: cap, tracking: 0.5, pad: Math.round(cap * 0.4),
    }))),
  ];
  const masks = rasterize(specs);
  const r = (v: number) => Math.max(1, Math.round(v * k));
  const polarity = ramp([[0.3, [0.35, 1, 0.6]], [0.5, [1, 0.95, 0.75]], [0.7, [1, 0.15, 0.25]]]);
  const metal = ramp([[0.22, [1, 1, 0.94]], [0.47, [1, 0.84, 0.42]], [0.53, [0.78, 0.42, 0.1]], [0.78, [1, 0.8, 0.45]]]);
  const logo = framed(masks, `${name}-logo`, m => [
    [blur(dilate(m, r(4)), r(18)), x => polarity(x), 1],
    [dilate(m, r(9)), () => [0.05, 0.02, 0.09], 1],
    [dilate(m, r(4)), x => polarity(x), 1],
    [m, (_, y) => metal(y), 1],
  ]);
  const sub = framed(masks, `${name}-sub`, m => [
    [blur(dilate(m, r(3)), r(12)), () => [1, 0.7, 0.3], 0.8],
    [dilate(m, r(3)), () => [0.05, 0.02, 0.09], 1],
    [m, () => [1, 0.93, 0.75], 1],
  ]);
  const sprites = captions.map((l, i) => (watch ? l.watch : [l.text]).map((_, j) => framed(masks, `${name}-line${i}-${j}`, m => [
    [blur(dilate(m, watch ? 2 : 3), watch ? 3 : 6), () => [0, 0, 0], 0.85],
    [m, () => [1, 0.96, 0.88], 1],
  ])));
  return { name, w, h, watch, canvas: new Canvas(w, h), spare: new Canvas(w, h), shade: vignette(w, h, watch ? 0.35 : 0.6, watch), captions: sprites, logo, sub, k };
}

function shotAt(t: number) {
  let i = 0;
  while (i < shots.length - 1 && t >= starts[i + 1]!) i++;
  return i;
}

const WHIP = 0.2;
const whipDir: Partial<Record<Enter, [number, number]>> = { whipL: [-1, 0], whipR: [1, 0], whipD: [0, 1] };

function drawShot(v: View, c: Canvas, i: number, t: number) {
  const shot = shots[i]!;
  const start = starts[i]!, dur = starts[i + 1]! - start, u = t - start;
  if (shot.cutin) return drawCutin(v, c, shot, u, dur);
  const [a, b] = v.watch ? shot.watch : shot.wide;
  const e = (shot.ease ?? smooth)(clamp01(u / dur));
  const cam: Cam = { z: a.z + (b.z - a.z) * e, x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, r: (a.r ?? 0) + ((b.r ?? 0) - (a.r ?? 0)) * e };
  const shift: [number, number] = [0, 0], vel: [number, number] = [0, 0];
  const dist = v.w * 0.7;
  const into = whipDir[shot.enter], away = whipDir[shots[i + 1]?.enter ?? "cut"];
  if (into && u < WHIP) {
    const k = 1 - u / WHIP;
    shift[0] -= into[0] * dist * k * k; shift[1] -= into[1] * dist * k * k;
    vel[0] += into[0] * dist * 2 * k / WHIP / FPS; vel[1] += into[1] * dist * 2 * k / WHIP / FPS;
  }
  if (away && u > dur - WHIP) {
    const k = (u - dur + WHIP) / WHIP;
    shift[0] += away[0] * dist * k * k; shift[1] += away[1] * dist * k * k;
    vel[0] += away[0] * dist * 2 * k / WHIP / FPS; vel[1] += away[1] * dist * 2 * k / WHIP / FPS;
  }
  const amp = pulse(shakes, t) * v.h / 1080;
  const f = Math.floor(t * FPS);
  shift[0] += amp * (hash(f * 2) * 2 - 1); shift[1] += amp * (hash(f * 2 + 1) * 2 - 1);
  const pic = art(v.watch && shot.watchArt ? shot.watchArt : shot.art);
  let { m, s } = affine(cam, pic.full.w, pic.full.h, v.w, v.h, shift);
  let img = pic.full;
  if (s > 1.6) { ({ m, s } = affine(cam, pic.half.w, pic.half.h, v.w, v.h, shift)); img = pic.half; }
  blit(c, img, m, { blur: [vel[0] * s, vel[1] * s] });
  if (shot.look) weather(v, c, shot.look, t, u);
  if (i === shots.length - 1) {
    const apex = v.watch ? [0.5, 0.6] : [0.48, 0.665];
    const x = (apex[0]! * img.w - m[2]) / m[0], y = (apex[1]! * img.h - m[5]) / m[4];
    glow(c, pulses.map(p => ({ x, y, r: v.h * 0.05, rgb: [1, 0.75, 0.35] as RGB, a: t >= p ? 1.2 * Math.exp(-(t - p) / 0.25) : 0 })));
  }
}

function drawCutin(v: View, c: Canvas, shot: Shot, u: number, dur: number) {
  const { side, tint } = shot.cutin!;
  const f = Math.floor(u * FPS / 2);
  c.fill([tint[0] * 0.1, tint[1] * 0.1, tint[2] * 0.1]);
  sideLines(c, 0.55, f + 1, tint, -side);
  const pic = art(shot.art).full;
  const bandH = v.h * (v.watch ? 0.4 : 0.56);
  const s = pic.h / bandH;
  const th = side * -7 * Math.PI / 180;
  const slide = 1 - settle(clamp01(u / 0.14));
  const cx = v.w / 2 + side * v.w * 1.3 * slide - side * v.w * 0.03 * (u / dur);
  const cy = v.h / 2;
  const cs = Math.cos(th) * s, sn = Math.sin(th) * s;
  const m: [number, number, number, number, number, number] = [cs, sn, pic.w / 2 - cs * cx - sn * cy, -sn, cs, pic.h / 2 + sn * cx - cs * cy];
  const speed = u < 0.14 ? side * v.w * 1.3 * 3 * (1 - u / 0.14) ** 2 / 0.14 / FPS : 0;
  blit(c, pic, m, { band: 7 * s, blur: [-speed * s, 0] });
  sideLines(c, 0.25, f + 9, [1, 1, 1], -side);
}

function weather(v: View, c: Canvas, look: Look, t: number, u: number) {
  const { w, h } = v;
  const area = (w * h) / (1920 * 1080);
  const unit = h / 1080;
  if (look.rain) {
    const n = Math.round(320 * look.rain * Math.max(area, 0.25));
    for (let i = 0; i < n; i++) {
      const speed = h * (1.6 + hash(i * 3) * 1.4), len = h * (0.04 + 0.05 * hash(i * 5));
      const y = ((hash(i * 7) * (h + len) + t * speed) % (h + len)) - len;
      const x = hash(i * 11) * w * 1.2 - w * 0.1 + y * 0.18;
      streak(c, x, y, x - len * 0.18, y - len, [0.75, 0.8, 1], 0.12 + 0.18 * hash(i * 13));
    }
  }
  if (look.motes) {
    const n = Math.round(90 * look.motes * Math.max(area, 0.3));
    for (let i = 0; i < n; i++) {
      const y = h - ((hash(i * 3 + 1) * h + t * h * (0.03 + 0.05 * hash(i))) % h);
      const x = hash(i * 7 + 2) * w + Math.sin(t * 0.8 + i) * 12 * unit;
      const tw = 0.5 + 0.5 * Math.sin(t * (2 + 3 * hash(i * 5)) + i);
      dot(c, x, y, (1 + 2.2 * hash(i * 9)) * unit * (v.watch ? 2 : 1), [1, 0.78, 0.4], 0.25 + 0.55 * tw);
    }
  }
  if (look.bubbles) {
    const n = Math.round(60 * look.bubbles * Math.max(area, 0.3));
    for (let i = 0; i < n; i++) {
      const y = h - ((hash(i * 3 + 5) * h + t * h * (0.08 + 0.1 * hash(i + 3))) % h);
      const x = hash(i * 7 + 9) * w + Math.sin(t * 2 + i) * 8 * unit;
      dot(c, x, y, (2 + 3 * hash(i * 9 + 1)) * unit * (v.watch ? 2 : 1), [0.55, 0.95, 1], 0.22);
    }
  }
  if (look.embers) {
    const n = Math.round(160 * look.embers * Math.max(area, 0.3));
    for (let i = 0; i < n; i++) {
      const ang = hash(i * 3 + 7) * Math.PI * 2;
      const r0 = hash(i * 5 + 1);
      const r = ((r0 + u * (0.25 + 0.35 * hash(i))) % 1) * Math.hypot(w, h) * 0.6;
      const x = w * 0.55 + Math.cos(ang) * r, y = h * 0.5 + Math.sin(ang) * r;
      const len = (8 + 30 * (r / h)) * unit;
      streak(c, x, y, x - Math.cos(ang) * len, y - Math.sin(ang) * len, [1, 0.5, 0.15], 0.5);
    }
  }
  if (look.violet) {
    glow(c, [
      { x: w * (0.2 + 0.1 * Math.sin(t * 0.4)), y: h * 0.15, r: h * 0.5, rgb: [0.55, 0.25, 1], a: look.violet },
      { x: w * (0.85 - 0.05 * t / 4), y: h * 0.05, r: h * 0.35, rgb: [0.8, 0.35, 1], a: look.violet * 0.7 },
    ]);
  }
}

function render(v: View, t: number) {
  const c = v.canvas;
  const i = shotAt(t);
  drawShot(v, c, i, t);
  const cut = starts[i]!, next = starts[i + 1]!;
  const fadeLen = 0.6;
  const blend = (j: number, center: number) => {
    const w = smooth(clamp01((t - (center - fadeLen / 2)) / fadeLen));
    drawShot(v, v.spare, j, t);
    return w;
  };
  if (["dissolve", "leak"].includes(shots[i]!.enter) && t < cut + fadeLen / 2) {
    const w = blend(i - 1, cut);
    v.spare.mix(c, w); c.c.set(v.spare.c);
  } else if (["dissolve", "leak"].includes(shots[i + 1]?.enter ?? "") && t > next - fadeLen / 2) {
    c.mix(v.spare, blend(i + 1, next));
  }
  for (const l of leaks) {
    const a = 1.6 * Math.exp(-(((t - l.at) / 0.28) ** 2));
    glow(c, [{ x: v.w * 0.7, y: v.h * 0.2, r: v.h * 0.7, rgb: l.rgb, a }, { x: v.w * 0.15, y: v.h * 0.9, r: v.h * 0.4, rgb: [1, 0.4, 0.5], a: a * 0.6 }]);
  }
  const f = Math.floor(t * FPS);
  if (i === 10) radialLines(c, v.w / 2, v.h * 0.45, 0.55, f >> 1);
  if (i === 11) radialLines(c, v.w / 2, v.h / 2, Math.max(0.7 * (1 - (t - cut) / 0.35), 0.8 * Math.exp(-(t - at(75)) / 0.45) * (t >= at(75) ? 1 : 0)), f >> 1);
  if (inverts.some(x => t >= x && t < x + 2 / FPS)) c.invert(1);
  for (const p of flashes) if (t >= p.at && t < p.at + p.decay * 5) c.toward(p.rgb ?? [1, 1, 1], p.peak * Math.exp(-(t - p.at) / p.decay));
  if (shots[i]!.enter === "black") c.toward([0, 0, 0], 1 - smooth(clamp01((t - cut) / 1.4)));
  c.fringe(pulse(shakes, t) * 0.5 * v.w / 1920);
  c.multiply(v.shade);
  titles(v, t);
  c.toward([0, 0, 0], smooth(clamp01((t - (END - 1.1)) / 1.1)));
}

const voLengths: number[] = [];
function titles(v: View, t: number) {
  const c = v.canvas;
  const tl = t - LOGO_AT;
  const logoY = v.watch ? v.h * 0.3 : v.h * 0.24;
  const subY = v.watch ? v.h * 0.395 : v.h * 0.375;
  if (tl >= 0) {
    const scale = (1 + 0.6 * (1 - settle(clamp01(tl / 0.14)))) * (1 + 0.03 * tl / 4);
    const sweep = (tl - 0.55) / 0.8 * 1.6 - 0.3;
    stamp(c, v.logo, v.w / 2, logoY, scale, clamp01(tl / 0.05), (x, y) => 0.9 * Math.max(0, 1 - Math.abs(x + 0.25 * y - sweep) / 0.05));
    const s = clamp01((tl - 0.35) / 0.5);
    stamp(c, v.sub, v.w / 2, subY + (1 - settle(s)) * 12 * v.k, 1.06 - 0.06 * settle(s), smooth(s));
  }
  captions.forEach((l, i) => {
    const end = Math.min(lines[l.index].at + voLengths[l.index] + 0.45, (captions[i + 1]?.at ?? END) - 0.04);
    const a = Math.min(clamp01((t - l.at + 0.1) / 0.18), clamp01((end - t) / 0.25));
    if (a <= 0) return;
    const rows = v.captions[i]!;
    const rowH = (v.watch ? 25 : 0);
    const base = l.underLogo ? (v.watch ? v.h * 0.47 : v.h * 0.46) : (v.watch ? v.h * 0.79 - (rows.length - 1) * rowH : v.h * 0.885);
    rows.forEach((s, j) => stamp(c, s, v.w / 2, base + j * rowH, 1, a));
  });
}

function narrate() {
  const raw = (i: number) => join(out, "vo", `raw${i}.wav`);
  piper()(VOICE, 1.28, lines.map((l, i) => ({ text: speech(l), output_file: raw(i) })));
  const trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02";
  const chain = [trim, "areverse", trim, "areverse", "aresample=48000", "highpass=f=75", "equalizer=f=350:t=q:w=1:g=-2.6",
    "equalizer=f=3000:t=q:w=1.2:g=3", "deesser=i=0.3", "highshelf=f=5000:g=3", "acompressor=threshold=-22dB:ratio=3:attack=6:release=140:makeup=2",
    "aecho=0.85:0.5:19|31:0.1|0.06", "loudnorm=I=-17:TP=-3:LRA=6:linear=true"].join(",");
  lines.forEach((_, i) => {
    const file = join(out, "vo", `line${i}.wav`);
    ffmpeg("-i", raw(i), "-af", chain, "-ar", "48000", "-ac", "1", file);
    voLengths[i] = Number(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).stdout.toString());
  });
  const shotEnd = (t: number) => starts[shotAt(t) + 1]!;
  lines.forEach((l, i) => {
    const end = l.at + voLengths[i]!;
    const next = lines[i + 1]?.at ?? END;
    console.log(`vo ${i} ${l.at.toFixed(2)}-${end.toFixed(2)} s (shot ends ${shotEnd(l.next?.at ?? l.at).toFixed(2)}) ${speech(l)}`);
    if (end > next - 0.3 || end > shotEnd(l.next?.at ?? l.at) + 0.35) throw Error(`Narration line ${i} overruns its shot`);
  });
}

function mixAudio() {
  const music = join(root, "media/music/title.mp3");
  const inputs = [music, ...lines.map((_, i) => join(out, "vo", `line${i}.wav`)), ...hits.map(h => join(root, "audio/sfx", h.sfx + ".wav"))];
  const ms = (t: number) => Math.round(t * 1000);
  const ending = at(80);
  const duck = (depth: number) => {
    const envelope = lines.reduce((e, l, i) => {
      const start = (l.at - 0.30).toFixed(3);
      const end = (l.at + voLengths[i] + 0.50).toFixed(3);
      const w = `${depth}*clip(min((t-${start})/0.3,(${end}-t)/0.5),0,1)`;
      return i ? `max(${e},${w})` : w;
    }, "");
    return `volume=eval=frame:volume='pow(10,-0.05*${envelope})'`;
  };
  const g: string[] = [
    `[0:a]aresample=48000,asplit=2[m1][m2]`,
    `[m1]atrim=0:${at(78) + 0.03},asetpts=PTS-STARTPTS,afade=t=out:st=${at(78) - 0.02}:d=0.05[ma]`,
    `[m2]atrim=0:${END - ending},asetpts=PTS-STARTPTS,afade=t=out:st=${END - ending - 1.8}:d=1.8,adelay=${ms(ending)}:all=1[mb]`,
    `[ma][mb]amix=inputs=2:normalize=0[music]`,
    ...lines.map((l, i) => `[${i + 1}:a]pan=stereo|c0=c0|c1=c0,adelay=${ms(l.at)}:all=1[v${i}]`),
    `${lines.map((_, i) => `[v${i}]`).join("")}amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${END},asplit=2[vo][vostem]`,
    `[music]${duck(4)},acrossover=split='400 2500':order=4th[low][mid][high]`,
    `[mid]${duck(3.5)}[speechBand]`,
    `[low][speechBand][high]amix=inputs=3:normalize=0[duck]`,
    ...hits.map((h, k) => {
      const src = lines.length + 1 + k;
      const fx = [`aresample=48000`, `pan=stereo|c0=c0|c1=c0`, h.reverse ? "areverse" : "", h.lowpass ? `lowpass=f=${h.lowpass}` : "", `volume=${(h.gain * SFX_GAIN).toFixed(3)}`, `adelay=${ms(h.at)}:all=1`];
      return `[${src}:a]${fx.filter(Boolean).join(",")}[h${k}]`;
    }),
    `${hits.map((_, k) => `[h${k}]`).join("")}amix=inputs=${hits.length}:normalize=0,apad=whole_dur=${END}[sfx]`,
    `[duck]asplit=2[duckmix][duckstem]`,
    `[sfx]asplit=2[sfxmix][sfxstem]`,
    `[duckmix][sfxmix]amix=inputs=2:normalize=0[bed]`,
    `[bed]asplit=2[bedmix][bedstem]`,
    `[bedmix][vo]amix=inputs=2:normalize=0,atrim=0:${END},alimiter=limit=0.7:level=disabled:attack=3:release=60:latency=1[mix]`,
  ];
  const pre = join(out, "mix-pre.wav");
  const args = inputs.flatMap(f => ["-i", f]);
  ffmpeg(...args, "-filter_complex", g.join(";"),
    "-map", "[mix]", "-c:a", "pcm_f32le", pre,
    "-map", "[vostem]", "-c:a", "pcm_f32le", join(out, "stem-vo.wav"),
    "-map", "[bedstem]", "-c:a", "pcm_f32le", join(out, "stem-bed.wav"),
    "-map", "[duckstem]", "-c:a", "pcm_f32le", join(out, "stem-music.wav"),
    "-map", "[sfxstem]", "-c:a", "pcm_f32le", join(out, "stem-sfx.wav"));
  const gain = -14 - measure(pre).lufs;
  ffmpeg("-i", pre, "-af", `volume=${gain.toFixed(2)}dB,alimiter=limit=0.75:level=disabled:attack=2:release=50:latency=1`, "-c:a", "pcm_f32le", join(out, "mix.wav"));
}

async function renderVideo(only?: number[]) {
  const views = [makeView("wide", 1920, 1080, false), makeView("watch", 466, 466, true)];
  if (only !== undefined) {
    for (const v of views) for (const t of only) {
      render(v, t);
      const raw = join(out, `still-${v.name}.rgb`);
      writeFileSync(raw, v.canvas.bytes(new Uint8Array(v.w * v.h * 3)));
      ffmpeg("-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${v.w}x${v.h}`, "-i", raw, join(out, `still-${v.name}-${t.toFixed(2)}.png`));
    }
    return;
  }
  const encoder = Bun.which("ffmpeg") ?? "/opt/homebrew/bin/ffmpeg";
  const encoders = views.map(v => Bun.spawn([encoder, "-nostdin", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
    "-s", `${v.w}x${v.h}`, "-r", String(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", v.watch ? "16" : "19", "-tune", "animation", "-x264-params", "threads=8",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-flags", "+bitexact", "-fflags", "+bitexact",
    join(out, `${v.name}.mp4`)], { stdin: "pipe", stderr: "inherit" }));
  const buffers = views.map(v => new Uint8Array(v.w * v.h * 3));
  const frames = Math.round(END * FPS);
  const clock = performance.now();
  for (let f = 0; f < frames; f++) {
    const t = f / FPS;
    for (const [k, v] of views.entries()) {
      render(v, t);
      encoders[k]!.stdin.write(v.canvas.bytes(buffers[k]!));
      await encoders[k]!.stdin.flush();
    }
    if (f % 150 === 0) console.log(`frame ${f}/${frames} ${((performance.now() - clock) / 1000).toFixed(0)} s`);
  }
  for (const e of encoders) { e.stdin.end(); if (await e.exited) throw Error("Encoder failed"); }
}

function mux() {
  for (const [video, file] of [["wide", "intro.mp4"], ["watch", "intro-watch.mp4"]] as const) {
    const picture = join(out, video + ".mp4");
    if (!Bun.file(picture).size) ffmpeg("-i", join(root, "media", file), "-an", "-c:v", "copy", picture);
    ffmpeg("-i", picture, "-i", join(out, "mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-map_metadata", "-1",
      "-flags", "+bitexact", "-fflags", "+bitexact", join(root, "media", file));
  }
}

function check() {
  const media = join(root, "media");
  ffmpeg("-i", join(media, "intro.mp4"), "-vf", "fps=1,scale=384:216,tile=6x7:padding=4", "-frames:v", "1", "-update", "1", join(out, "contact.png"));
  ffmpeg("-i", join(media, "intro-watch.mp4"), "-vf", "fps=1,scale=200:200,tile=7x6:padding=4", "-frames:v", "1", "-update", "1", join(out, "contact-watch.png"));
  const rows = ["intro.mp4", "intro-watch.mp4"].map(file => {
    const path = join(media, file);
    const frames = Number(run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
      "stream=nb_frames", "-of", "csv=p=0", path]).stdout.toString());
    if (frames !== Math.round(END * FPS)) throw Error(`${file} has ${frames} frames. Run bun tools/video.ts to rebuild the picture.`);
    const { lufs, peak, range } = measure(path);
    const row = `${file} ${frames} frames  I ${lufs} LUFS  LRA ${range} LU  true peak ${peak} dBTP`;
    if (peak > -1 || Math.abs(lufs + 14) > 0.7) throw Error(row);
    return row;
  });
  lines.forEach((l, i) => {
    const vo = measure(join(out, "stem-vo.wav"), l.at, l.at + voLengths[i]!).lufs;
    const bed = measure(join(out, "stem-bed.wav"), l.at, l.at + voLengths[i]!).lufs;
    rows.push(`line ${i} voice ${vo} LUFS, music+sfx ${bed} LUFS, margin ${(vo - bed).toFixed(1)} LU  ${speech(l)}`);
  });
  writeFileSync(join(out, "report.txt"), rows.join("\n") + "\n");
  console.log(rows.join("\n"));
}

const [command, arg] = process.argv.slice(2);
narrate();
if (command === "still") {
  await renderVideo(arg!.split(",").map(Number));
} else {
  mixAudio();
  if (command !== "audio") await renderVideo();
  mux();
  check();
}
