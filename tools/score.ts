const channels = {
  piano:   [0, 0, 95, 56, 47],
  harp:    [1, 46, 86, 88, 48],
  bell:    [2, 9, 70, 72, 54],
  bass:    [3, 34, 106, 64, 2],
  guitar:  [4, 30, 83, 27, 9],
  muted:   [5, 28, 90, 101, 12],
  strings: [6, 48, 83, 47, 42],
  choir:   [7, 52, 71, 78, 57],
  brass:   [8, 61, 98, 72, 32],
  drums:   [9, 0, 116, 64, 17],
  flute:   [10, 73, 105, 73, 48],
  lead:    [11, 81, 88, 57, 32],
  solo:    [12, 29, 102, 76, 29],
  cello:   [13, 42, 103, 42, 38],
  violin:  [14, 40, 104, 71, 39],
  horn:    [15, 60, 105, 54, 37],
} as const;

export type Part = keyof typeof channels;
type Event = { tick: number; bytes: number[] };
const ppq = 480;
function variableLength(value: number) {
  const result = [value & 127];
  while ((value >>= 7)) result.unshift(128 | (value & 127));
  return result;
}

function pitch(name: string) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw Error("Bad pitch " + name);
  return (Number(m[3]) + 1) * 12 + [9, 11, 0, 2, 4, 5, 7][m[1].charCodeAt(0) - 65]
    + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
}

class Score {
  events: Event[] = [];
  notes: { part: Part; at: number; key: number; duration: number; velocity: number }[] = [];
  seed = 328;

  constructor(readonly track: Track) {
    const us = Math.round(60000000 / track.bpm);
    this.events.push({ tick: 0, bytes: [255, 81, 3, us >> 16, (us >> 8) & 255, us & 255] });
    for (const part of Object.keys(channels) as Part[]) {
      const [channel, patch, volume, position, room] = channels[part];
      let pan: number = position, reverb: number = room;
      if (track.id === "final") {
        if (["violin", "flute", "lead"].includes(part)) pan = 52;
        if (["horn", "cello", "brass"].includes(part)) pan = 76;
        if (part === "violin") reverb = 56;
      }
      if (track.id === "ending" && part === "harp") reverb = 78;
      this.events.push({ tick: 0, bytes: [192 + channel, patch] });
      for (const [cc, value] of [[7, volume], [10, pan], [91, reverb]]) {
        this.events.push({ tick: 0, bytes: [176 + channel, cc, value] });
      }
    }
  }

  control(part: Part, at: number, cc: number, value: number) {
    this.events.push({ tick: Math.round(at * ppq / 4), bytes: [176 + channels[part][0], cc, Math.round(value)] });
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2147483648 - 1;
  }

  note(part: Part, at: number, key: number, duration: number, velocity: number, shape = true) {
    const channel = channels[part][0];
    const quiet = this.track.id === "ending";
    const ms = quiet ? 16 * Math.sin(at * Math.PI / 16) + 3 * this.random()
      : (part === "bass" || part === "drums" && key === 36 ? 2.5 : 6) * this.random();
    const tick = Math.max(0, Math.round((at / 4 + ms * this.track.bpm / 60000) * ppq));
    const end = tick + Math.round(duration * ppq / 4);
    const arc = Math.sin(Math.PI * (at % 64) / 64);
    velocity = Math.min(127, Math.round(velocity + (part === "drums" ? 9 : 5) * this.random() + 7 * arc - 4));
    if (tick < 0 || !(key >= 0 && key < 128 && end > tick && velocity > 0 && velocity < 128)) {
      throw Error(`Invalid MIDI ${part} ${at} ${key} ${duration} ${velocity}`);
    }
    this.notes.push({ part, at: tick * 4 / ppq, key, duration, velocity });
    if (shape && ["strings", "brass", "violin", "cello", "horn", "flute"].includes(part)) {
      const held = duration > 2.5;
      const count = held ? Math.ceil(duration * 3) : 1;
      for (let i = 0; i <= count; i++) {
        const u = i / count;
        let level = held ? 96 + 30 * Math.sin(Math.PI * u) - 9 * u : 118 - 5 * u;
        if (this.track.id === "title") {
          const bar = (at + duration * u) / 16;
          if ((part === "horn" || part === "brass") && bar >= 16) {
            const peak = Math.max(...[19.25, 23.1, 27, 59.4].map(b => Math.max(0, 1 - Math.abs(bar - b) / 1.65)));
            level = Math.min(127, level * (0.79 + 0.36 * peak));
          }
          if (part === "flute") level *= 0.81 + 0.19 * Math.sin(Math.PI * (bar % 2) / 2);
        }
        this.control(part, tick * 4 / ppq + duration * u, 11, level);
      }
    }
    if (part === "solo" && duration > 3 && at % 8 === 0) {
      for (const [i, bend] of [4550, 6070, 7420, 8310, 8192].entries()) {
        this.events.push({ tick: tick + i * 20, bytes: [224 + channel, bend & 127, bend >> 7] });
      }
    }
    this.events.push({ tick, bytes: [144 + channel, key, Math.round(velocity)] });
    this.events.push({ tick: end, bytes: [128 + channel, key, 0] });
  }

  phrase(part: Part, at: number, bar: string, velocity: number, shift = 0) {
    let pos = 0;
    for (const token of bar.split(" ")) {
      const [name, beats] = token.split(":");
      const length = Number(beats ?? 2);
      if (name !== "-") {
        const accent = pos % 4 === 0 ? 4 : pos % 2 === 0 ? 0 : -5;
        this.note(part, at + pos, pitch(name) + shift, length * (length > 2 ? 0.96 : 0.85), velocity + accent);
      }
      pos += length;
    }
    if (pos !== 16) throw Error(`Bar totals ${pos} sixteenths in ${bar}`);
  }

  midi(include: (part: Part) => boolean = () => true) {
    const enabled = new Set<number>();
    for (const part of Object.keys(channels) as Part[]) if (include(part)) enabled.add(channels[part][0]);
    const body: number[] = [];
    let prev = 0;
    this.events.sort((a, b) => a.tick - b.tick);
    for (const { tick, bytes } of this.events) {
      if (bytes[0] !== 255 && !enabled.has(bytes[0] & 15)) continue;
      body.push(...variableLength(tick - prev), ...bytes);
      prev = tick;
    }
    body.push(...variableLength(this.events.at(-1)!.tick - prev), 255, 47, 0);
    const header = Buffer.alloc(22);
    header.write("MThd");
    header.writeUInt32BE(6, 4);
    header.writeUInt16BE(1, 10);
    header.writeUInt16BE(ppq, 12);
    header.write("MTrk", 14);
    header.writeUInt32BE(body.length, 18);
    return Buffer.concat([header, Buffer.from(body)]);
  }
}

const voicings = {
  Dm: "D2 A3 D4 F4 A4", D: "D2 A3 D4 F#4 A4", D9: "D2 A3 D4 E4 F#4",
  C: "C2 G3 C4 E4 G4", Bb: "Bb1 A3 D4 F4 Bb4",
  A: "A1 A3 C#4 E4 G4", Asus: "A1 A3 D4 E4 G4",
  Gm: "G1 Bb3 D4 G4 A4", G: "G1 B3 D4 G4 A4", Em: "E2 B3 D4 E4 G4",
  Eb: "Eb2 Bb3 D4 Eb4 G4", Bm: "B1 B3 D4 F#4 A4", Fs: "F#2 A3 C#4 F#4 A4",
  Fsd: "F#2 A#3 C#4 E4 F#4",
};
type Chord = keyof typeof voicings;

const bloom = [
  "D5:3 A5:3 E5 F#5:4 E5 D5",
  "B4:4 D5 E5 F#5:3 A5:1 F#5 E5",
  "D5:3 G5:1 B5:4 A5:3 G5:1 D5 B4",
  "C#5:6 E5 A4:4 - C#5",
  "D5 A5:4 E5 F#5:3 A5:1 B5 A5",
  "G5:4 F#5 E5 D5:4 B4 D5",
  "E5:3 F#5:1 G5 B5 A5:3 G5:1 F#5 E5",
  "C#5:4 E5:4 A5:6 -",
];
const bloomMinor = bloom.map(line => line.replaceAll("F#", "F").replaceAll("B", "Bb"));
const crown = [
  "A4:3 F4:1 D4:4 - A3 D4 F4",
  "G4:4 E4 C4 G3:3 C4:1 E4 G4",
  "F4:3 D4:1 Bb3:4 - F3 Bb3 D4",
  "E4:6 C#4 A3:4 C#4 E4",
  "A4 F4 D4:3 A3:1 D4:4 F4 A4",
  "Bb4:3 A4:1 G4 D4 Bb3:4 D4 F4",
  "G4:4 F4 Eb4 D4:3 Eb4:1 G4 Bb4",
  "A4:6 E4 C#4:6 -",
];
const overture = [
  "D5 D5 - A5:6 G5 F5",
  "E5:6 C5 G4:4 C5 E5",
  "F5:3 D5:1 Bb4 D5 F5:4 G5 A5",
  "G5:4 E5:4 -:4 A4 C#5",
  "D5:6 A4 C5 D5 F5 A5",
  "Bb5:4 A5 G5 F5:4 D5 F5",
  "G5 A5 Bb5:4 A5:4 G5 F5",
  "E5:8 C#5:4 A4:4",
];
const flight = [
  "B4 D5 F#5 A5 B5:3 A5:1 F#5 D5",
  "A4:3 D5:1 F#5 A5 E5:4 C#5 A4",
  "B4:4 G5:4 F#5:3 E5:1 D5 B4",
  "A4 C#5 E5:3 F#5:1 A5:6 -",
  "D5:4 F#5:4 B5:3 A5:1 F#5 E5",
  "C#5:3 A4:1 C#5 E5 F#5:4 A5:4",
  "G5:3 B5:1 D6:4 B5:3 A5:1 G5 D5",
  "E5:4 F#5 E5 C#5:6 -",
];
const undertow = [
  "D4:3 Eb4:1 D4 A3 D4:3 F4:1 Eb4 D4",
  "Bb3:4 Eb4 G4 F4:3 Eb4:1 Bb3:4",
  "D4:4 F4 G4 A4:3 F4:1 D4 C4",
  "C#4:3 E4:1 A4:4 -:4 A3 C#4",
  "D4:4 A3:4 - D4:3 F4:1 A4",
  "Bb4:3 G4:1 D4 G4 F4:4 D4:4",
  "Eb4:3 D4:1 Bb3:4 G3 Bb3 D4 Eb4",
  "E4:6 C#4 A3:4 -:4",
];
const answer = [
  "-:4 A4 D5 F5:3 E5:1 D5 A4",
  "C5:4 G4:4 E4 G4 C5:4",
  "- F4 Bb4 D5 F5:4 D5 C5",
  "C#5:3 E5:1 A5:4 G5:4 E5:4",
  "- D5 A4 F4 D4:4 A4:4",
  "D5:3 Bb4:1 G4:4 - D4 G4 Bb4",
  "C5:6 G4 E4:4 C4 E4",
  "A4:4 G4 E4 C#4:4 -:4",
];

const hand: Chord[] = ["D", "Bm", "G", "A", "D", "G", "Em", "A"];
const fist: Chord[] = ["Dm", "C", "Bb", "A", "Dm", "Gm", "Eb", "A"];
const hall: Chord[] = ["Dm", "C", "Bb", "A", "Dm", "Bb", "Gm", "A"];
const sky: Chord[] = ["Bm", "Fs", "G", "A", "Bm", "Fs", "G", "A"];
const undertone: Chord[] = ["Dm", "Eb", "Dm", "A", "Dm", "Gm", "Eb", "A"];
const clash: Chord[] = ["Dm", "Bb", "Gm", "A", "Dm", "Gm", "C", "A"];
const counter = [crown[0], crown[2], crown[5], crown[3], crown[4], crown[5], crown[1], crown[7]];

const united = counter.map(s => s.replaceAll("Bb", "B").replaceAll("F", "F#").replaceAll(/C(\d)/g, "C#$1"));

type Line = [part: Part, phrase: string[], shift?: number];
type Groove = "knock" | "air" | "rise" | "drive" | "rush" | "half" | "break" | "piano" | "resolve";
type Section = [name: string, groove: Groove, chords: Chord[], melody?: Line, reply?: Line];
type Track = { id: string; title: string; bpm: number; sections: Section[] };

export const tracks: Track[] = [
  { id: "title", title: "The Hall of the Harvest", bpm: 132, sections: [
    ["Hatch", "knock", hall, ["piano", overture]],
    ["Violet sky", "rise", hall, ["horn", overture, -12]],
    ["The hall", "drive", hall, ["brass", overture]],
    ["Two paths", "half", fist, ["solo", crown], ["bell", answer, 12]],
    ["The question", "air", clash, ["flute", bloomMinor]],
    ["The answer", "rise", clash, ["cello", counter, -12], ["violin", answer]],
    ["Harvest", "rush", hall, ["lead", overture], ["horn", overture, -12]],
    ["Threshold", "drive", clash, ["violin", bloomMinor], ["brass", counter]],
  ] },
  { id: "hana", title: "The Open Hand", bpm: 162, sections: [
    ["Laundry in the wind", "air", hand, ["flute", bloom]],
    ["Bell tap", "drive", sky, ["lead", flight]],
    ["Veil Step", "drive", hand, ["solo", bloom]],
    ["Lotus", "rush", sky, ["violin", flight], ["horn", flight, -12]],
    ["Heart Ray", "rush", hand, ["lead", bloom], ["bell", bloom]],
    ["Remembering", "piano", ["Bm", "Fs", "G", "A", "Bm", "Fs", "G", "Fsd"], ["piano", flight]],
    ["Wind returns", "rise", sky, ["flute", flight]],
    ["Wings", "drive", hand, ["violin", bloom], ["solo", bloom, -12]],
    ["Harvest Dawn", "rush", sky, ["lead", flight], ["brass", flight, -12]],
    ["Open palm", "rush", hand, ["solo", bloom], ["flute", bloom]],
  ] },
  { id: "kaiden", title: "Keys to an Empty Building", bpm: 138, sections: [
    ["Steel hatch", "knock", undertone, ["cello", undertow, -12]],
    ["First claim", "half", fist, ["solo", crown], ["horn", crown, -12]],
    ["Toll", "drive", undertone, ["solo", undertow]],
    ["Iron Will", "half", fist, ["horn", crown], ["solo", crown, 12]],
    ["Orion answers", "break", undertone, ["cello", undertow]],
    ["Gravity", "rise", fist, ["piano", crown], ["horn", crown, -12]],
    ["The crown", "rush", undertone, ["solo", undertow, 12], ["brass", undertow]],
    ["Closed gate", "half", fist, ["lead", crown, 12], ["cello", crown, -12]],
  ] },
  { id: "final", title: "The Inner Light", bpm: 172, sections: [
    ["Signal", "rise", hall, ["brass", overture]],
    ["Advance", "rush", clash, ["lead", bloomMinor]],
    ["Reply", "half", fist, ["solo", crown, 12]],
    ["First crossing", "drive", clash, ["violin", bloomMinor], ["horn", counter]],
    ["Reversal", "rush", undertone, ["solo", undertow, 12], ["brass", undertow]],
    ["Still point", "break", clash, ["flute", bloomMinor], ["cello", counter, -12]],
    ["A hand through steel", "rise", clash, ["violin", answer], ["cello", counter, -12]],
    ["Second crossing", "rush", clash, ["lead", bloomMinor], ["brass", counter]],
    ["Beyond the veil", "drive", sky, ["solo", flight]],
    ["One seeker", "rush", hand, ["lead", bloom], ["horn", united]],
    ["The choice", "rush", clash, ["violin", bloomMinor], ["solo", counter]],
  ] },
  { id: "ending", title: "The Other Side of the Door", bpm: 84, sections: [
    ["Forty people", "piano", hall, ["piano", overture, -12]],
    ["Keys laid down", "air", fist, ["cello", crown]],
    ["The answer", "piano", hand, ["flute", bloom]],
    ["Together", "air", hand, ["violin", bloom], ["cello", united]],
    ["Octave", "resolve", ["Bm", "Fs", "G", "A", "G", "Asus", "D9", "D"], ["piano", [
      "B4 D5 - F#5:6 E5 D5", "C#5:6 A4 F#4:6 -", "G4 B4 D5:4 G5:4 D5:4", "C#5:8 A4:8",
      "B4 D5 - G5:6 F#5 E5", "D5:6 A4 E5:4 C#5:4", "D5:4 A4:4 E4:8", "D4:12 -:4",
    ]]],
  ] },
];

function percussion(s: Score, at: number, groove: Groove, bar: number, dark: boolean) {
  function drum(t: number, key: number, v: number) {
    s.note("drums", at + t, key, 0.8, v);
  }
  const titlePickup = s.track.id === "title" && (at === 15 * 16 || at === 31 * 16);
  const modulation = s.track.id === "final" && at === 71 * 16;
  const wings = s.track.id === "hana" && (at === 54 * 16 || at === 55 * 16);
  if (titlePickup || modulation || wings) {
    const fill = wings && bar === 6 ? [45, 0, 38, 0, 47, 0, 38, 38]
      : modulation ? [50, 38, 48, 47, 45, 43, 41, 41] : [38, 38, 50, 38, 47, 45, 43, 41];
    drum(0, 36, 114);
    drum(6, 36, 95);
    for (const t of [0, 3, 4, 6, 7]) drum(t, 38, (wings && bar === 6 ? 42 : 64) + t * 4);
    for (const [i, key] of fill.entries()) if (key) drum(8 + i, key, (wings && bar === 6 ? 66 : 87) + i * 5);
    return;
  }
  if (s.track.id === "title" && at === 63 * 16) {
    drum(0, 36, 111);
    drum(4, 38, 102);
    return;
  }
  if (bar === 0 && s.track.id === "final" && ["break", "rise"].includes(groove)) drum(0, 49, 99);
  if (groove === "resolve" || groove === "piano") return;
  if (groove === "knock" || groove === "break" || groove === "air" || groove === "rise") {
    if (bar % 2 === 0) {
      for (const t of [0, 2, 6]) {
        drum(t, 37, t === 2 ? 74 : 101);
        drum(t, dark ? 41 : 45, t === 2 ? 70 : 90);
      }
    }
    if (groove !== "rise") return;
    drum(0, 36, 110);
    if (bar > 2) drum(8, 36, 108);
    const step = bar < 4 ? 4 : bar < 7 ? 2 : 1;
    for (let t = 0; t < (bar === 7 ? 14 : 16); t += step) drum(t, 38, 42 + bar * 7 + t + (t % 4 ? 0 : 11));
    return;
  }
  const half = groove === "half";
  const rush = groove === "rush";
  const rolls = [[38, 38, 50, 47, 45, 41], [38, 0, 38, 49], [47, 45, 41, 0, 36, 36, 38, 0], [38, 38, 38, 38, 57, 0]];
  const roll = bar === 7 ? rolls[Math.floor(at / 128 + (dark ? 3 : half ? 1 : rush ? 2 : 0)) % rolls.length]
    : bar === 3 ? (half ? [45, 0, 41] : [38, 38, 50]) : [];
  const fill = 16 - roll.length;
  const kicks = half ? [0, 3, 6, 10, 11, 14] : rush ? [0, 2, 3, 6, 8, 9, 10, 14] : [0, 3, 6, 8, 10, 14];
  for (const t of kicks) if (t < fill) drum(t, 36, t % 4 === 0 ? 118 : t % 2 ? 92 : 105);
  for (const t of half ? [8] : [4, 12]) {
    if (t >= fill) continue;
    drum(t + 0.04, 38, 119);
    drum(t + 0.09, half ? 39 : 40, half ? 91 : 72);
  }
  if (fill > 7) drum(bar % 2 ? 7 : 3, 38, 43 + bar % 3 * 6);
  if (bar % 2 && fill === 16) drum(15, 38, 52);
  if (dark && bar % 4 === 3 && !roll.includes(36)) {
    drum(11.75, 36, 97);
    drum(12.75, 36, 111);
  }
  if (bar % 4 === 0) drum(0, bar ? 57 : 49, 103);
  for (let t = 0; t < fill; t += 2) {
    const key = t === 14 || t === 6 && bar % 2 ? 46 : rush && bar >= 4 ? 51 : 42;
    drum(t, key, (t % 4 ? 71 : 93) + bar % 3 * 3);
    if (half && (t === 2 || t === 12)) drum(t + 1, 42, 52);
  }
  for (const [i, key] of roll.entries()) if (key) drum(fill + i, key, i % 2 ? 91 : 115);
}

export function compose(track: Track) {
  const s = new Score(track);
  const dark = track.id === "kaiden";
  const quiet = track.id === "ending";
  let bars = 0;
  const markers: string[] = [];
  const drops: number[] = [];
  for (const [section, groove, chords, melody, reply] of track.sections) {
    markers.push(`${(bars * 240 / track.bpm).toFixed(2)}s ${section}`);
    const loud = ["half", "drive", "rush"].includes(groove);
    if (loud) drops.push(bars * 16);
    for (const [bar, chord] of chords.entries()) {
      const at = bars++ * 16;
      const [bass, ...keys] = voicings[chord].split(" ").map(pitch);
      const inner = keys[1];
      const lift = section === "One seeker" || section === "The choice"
        ? [5, -7, -5, -3, 0, 2, 6, 8][bar] : bar >= 4 ? 5 : 0;
      if (quiet) {
        s.control("piano", at + 0.25, 64, 0);
        s.control("piano", at + 0.45, 64, 100);
      }
      if (track.id === "title" && bars === 64) {
        s.note("bass", at, bass, 5, 100);
        s.note("bell", at + 2, pitch("A5"), 17, 92);
        s.note("harp", at + 6, pitch("E5"), 12, 78);
        s.note("bell", at + 10, pitch("D5"), 14, 72);
        percussion(s, at, groove, bar, dark);
        continue;
      }
      if (track.id === "title") {
        const brass = [melody, reply].find(line => line?.[0] === "brass");
        if (section === "Two paths" && (bar === 2 || bar === 3)) s.phrase("horn", at, crown[bar], 91, -12);
        if (brass) s.phrase("horn", at, brass[1][bar], 86 + lift, -12);
      }
      if (melody) s.phrase(melody[0], at, melody[1][bar], (loud ? 109 : quiet ? 80 : 94) + lift, melody[2]);
      if (reply) s.phrase(reply[0], at, reply[1][bar], (loud ? 94 : 76) + lift, reply[2]);
      if (dark && bars === 48) {
        for (const [i, t] of [0, 6, 10, 12, 14, 15].entries()) s.note("drums", at + t, i < 3 ? 43 : 41, 1, 70 + 10 * i);
      }
      if (!quiet) percussion(s, at, groove, bar, dark);
      if (groove === "resolve" && bar === 7) {
        for (const [i, key] of [38, 45, 54, 57, 66, 69, 74].entries()) {
          s.note("harp", at + i * 0.37, key, 11, 69 - i * 4);
        }
        continue;
      }
      if (loud) {
        const accents = groove === "half" ? [0, 3, 6, 11, 14]
          : dark ? [0, 3, 6, 8, 11, 14] : bar % 2 ? [0, 6, 10, 14] : [0, 4, 7, 12];
        const low = bass < 31 ? bass + 12 : bass;
        for (const t of accents) {
          const length = groove === "half" ? 1.32 : t === 0 && !dark ? 3.75 : 1.8;
          s.note("guitar", at + t, low, length, t === 0 ? 111 : 99);
          s.note("guitar", at + t + 0.06, low + 7, length, 90);
          s.note("muted", at + t + 0.11, low + 12, length, 100);
        }
        for (let t = 0; t < 16; t += 2) {
          if (groove === "half" && [2, 8, 12].includes(t)) continue;
          const offset = t === 14 && bar % 2 ? 7 : t === 10 ? 12 : 0;
          s.note("bass", at + t, bass + offset + (dark ? 12 : 0), 1.78, t % 4 ? 96 : 110);
          if (!accents.includes(t) && groove === "rush") s.note("muted", at + t, low, 0.98, 83);
        }
      } else {
        const bottom: Part = groove === "knock" || groove === "break" ? "bass" : "piano";
        s.note(bottom, at, bass + (bottom === "piano" && bass < 32 ? 12 : 0), 10, 77 + lift);
        if (groove !== "knock") s.note("harp", at + 8, bass + 19, 7, 70);
      }

      if (!loud || bar % 4 >= 2) {
        const arp = dark ? [0, 2, 1, 3, 2, 1, 2, 0] : [0, 1, 2, 3, 1, 2, 3, 2];
        const gap = groove === "knock" || groove === "break" || quiet ? 4 : 2;
        for (let t = 0; t < 16; t += gap) {
          const part = quiet || melody?.[0] === "piano" || track.id === "hana" ? "harp" : "piano";
          const key = keys[arp[t / 2]] + (t >= 12 && bar % 2 === 0 ? 12 : 0);
          const accent = dark && bars <= 16 ? 8 * Math.cos(Math.PI * t / 8 + bar * 0.7) : 0;
          s.note(part, at + t + 0.08, key, gap * 0.94, (t % 4 ? 60 : 75) + accent + lift - (quiet && t > 0 ? 9 : 0));
        }
      }
      if (groove === "rush" || groove === "rise") {
        for (const t of [0, 2, 4, 6, 7, 8, 10, 12, 14, 15]) {
          const key = t % 8 === 7 ? keys[2] : t % 4 ? keys[0] : inner;
          s.note("strings", at + t, key, t % 2 ? 0.72 : 0.92, (t % 4 ? 76 : 94) + lift);
        }
      } else if (groove !== "knock" && groove !== "piano") {
        for (const [i, key] of keys.slice(0, 3).entries()) {
          s.note("strings", at, key, bar % 2 ? 12 : 14.8, (quiet ? i === 1 ? 49 : 56 : 71) + lift, i === 0);
        }
      }
      if ((bar >= 4 || groove === "half") && !["piano", "knock", "resolve"].includes(groove)) {
        for (const key of keys.slice(1)) s.note("choir", at + (bar % 2 ? 2 : 0), key, 11, (loud ? 85 : 64) + lift);
      }
      if (bar % 4 === 0 && reply?.[0] !== "bell") {
        for (const t of [0, 2, 6]) s.note("bell", at + t, (t === 6 ? keys[3] : inner) + 12, 1.94, t === 2 ? 49 : 71);
      }
    }
  }
  const seconds = bars * 4 * Math.round(60000000 / track.bpm) / 1000000;
  if (quiet) s.control("piano", bars * 16 - 1, 64, 0);
  if (track.id === "hana") {
    for (const n of s.notes) {
      if (n.part !== "drums" || n.key !== 36) continue;
      for (const [i, level] of [115, 116, 120, 124, 127].entries()) s.control("bass", n.at + i * 0.21, 11, level);
    }
  }
  return { score: s, seconds, markers, drops, steps: bars * 16 };
}
