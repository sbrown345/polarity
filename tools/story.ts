import { readFileSync } from "node:fs";

// Speakers follow the HANA and KAIDEN enum, then the shared voice and scene text.
const speakers: Record<string, number> = {H: 0, K: 1, W: 2};
const SCENE = 3;
// Prose sentences that direct the screen rather than narrate.
const directions = /^(Let |Wait |Use |On the title|Two quick knocks|Rotate |Save |Keep |Break )/;
const CAPTION = 48;

type Line = [number, string];

function sections(markdown: string) {
  const out = new Map<string, string>();
  const parts = markdown.split(/^#{2,3} /m);
  for (const part of parts.slice(1)) {
    const newline = part.indexOf("\n");
    out.set(part.slice(0, newline).trim(), part.slice(newline + 1));
  }
  return out;
}

function sentences(prose: string) {
  return prose.replace(/\s+/g, " ").trim().split(/(?<=[.?!])\s+(?=[A-Z])/).filter(s => s && !directions.test(s)).flatMap(pieces);
}

// A sentence too long for the caption band breaks at the comma, or else the space, nearest its middle.
function pieces(sentence: string): string[] {
  if (sentence.length <= CAPTION) return [sentence];
  const breaks = [...sentence.matchAll(/, | /g)].map(m => ({at: m.index!, comma: m[0] == ", "}));
  const middle = sentence.length / 2;
  const score = (b: {at: number, comma: boolean}) => Math.abs(b.at - middle) - (b.comma ? 12 : 0);
  const best = breaks.reduce((a, b) => score(b) < score(a) ? b : a);
  const cut = best.at + (best.comma ? 1 : 0);
  return [...pieces(sentence.slice(0, cut).trim()), ...pieces(sentence.slice(cut).trim())];
}

// Quoted rows become captions; prose becomes scene captions of short sentences.
function lines(body: string): Line[] {
  const out: Line[] = [];
  for (const block of body.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text || text.startsWith("|")) continue;
    if (text.startsWith(">")) {
      for (const row of text.split("\n")) {
        const m = /^>\s*([HKW])\s+(.*?)\\?$/.exec(row.trim());
        if (m) out.push([speakers[m[1]!]!, m[2]!.trim()]);
      }
      continue;
    }
    if (/^(Hana's|Kaiden's) route$/.test(text)) continue;
    let caption = "";
    for (const sentence of sentences(text)) {
      if (caption && caption.length + sentence.length + 1 > CAPTION) {
        out.push([SCENE, caption]);
        caption = sentence;
      } else caption = caption ? caption + " " + sentence : sentence;
    }
    if (caption) out.push([SCENE, caption]);
  }
  return out;
}

function routes(body: string): [Line[], Line[]] {
  const [scene, rest] = body.split(/^Hana's route$/m);
  const [hana, kaiden] = rest!.split(/^Kaiden's route$/m);
  const opening = lines(scene!);
  return [[...opening, ...lines(hana!)], [...opening, ...lines(kaiden!)]];
}

// The painting behind each epilogue caption: a scene sentence that starts with a
// key cuts to that intro shot, and later captions stay on it.
const backdrops: [string, number][] = [
  ["Kaiden falls beside the hatch", 5], ["The hatch opens", 6], ["Two currents of light", 2],
  ["Hana sits down hard", 7], ["The roof fills with boats", 4], ["He crosses into negative", 1],
  ["In a distant sixth density", 7], ["He chooses the turn", 9], ["Beyond sixth density", 5], ["A single figure", 10],
];

function scenes(rows: Line[]) {
  let shot = 0;
  return rows.map(([who, text]) => {
    const cut = backdrops.find(([start]) => text.startsWith(start));
    if (cut) shot = cut[1] - 1;
    return `[${who}, ${mc(text)}, ${shot}]`;
  });
}

const mc = (s: string) => JSON.stringify(s);
const table = (rows: Line[]) => "[" + rows.map(([who, text]) => `[${who}, ${mc(text)}]`).join(", ") + "]";

export function story(path: string) {
  const s = sections(readFileSync(path, "utf8"));
  const chapters = [...s.keys()].filter(k => /^\d\. /.test(k));
  if (chapters.length !== 6) throw Error("STORY.md should have six numbered chapters, found " + chapters.length);
  const exchanges: [Line[][], Line[][]] = [[], []];
  for (const title of chapters) {
    const [hana, kaiden] = routes(s.get(title)!);
    exchanges[0].push(hana);
    exchanges[1].push(kaiden);
  }
  const quotes = lines(s.get("Win quotes")!).filter(([who]) => who < 2);
  const prologue = lines(s.get("Prologue")!).filter(([who]) => who === speakers.W);
  if (prologue.length !== 10) throw Error("The prologue should have ten captions for the ten intro shots");
  return [
    `const PROLOGUE = [${prologue.map(([, t]) => mc(t)).join(", ")}];`,
    `const EXCHANGES = [\n  [${exchanges[0].map(table).join(",\n   ")}],\n  [${exchanges[1].map(table).join(",\n   ")}]\n];`,
    `const WIN_QUOTES = [[${quotes.filter(([w]) => w === 0).map(([, t]) => mc(t)).join(", ")}],\n  [${quotes.filter(([w]) => w === 1).map(([, t]) => mc(t)).join(", ")}]];`,
    `const ENDINGS = [[${scenes(lines(s.get("Hana's ending")!)).join(", ")}],\n  [${scenes(lines(s.get("Kaiden's ending")!)).join(", ")}]];`,
    `const CODA = [${scenes(lines(s.get("Shared coda")!)).join(", ")}];`,
  ].join("\n") + "\n";
}
