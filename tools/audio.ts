import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { asset, catalog, ffmpeg, piper, root, waveform, work } from "./audio-render.ts";

const bank = join(root, "audio/sfx");
const hz = 16000;
const tau = 2 * Math.PI;
const frame = (ms: number) => Math.round(ms * hz / 1000);
const midiHz = (n: number) => 440 * 2 ** ((n - 69) / 12);

function wav(samples: Float32Array) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(hz, 24);
  b.writeUInt32LE(hz * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  samples.forEach((s, i) => b.writeInt16LE(Math.round(s * 32767), 44 + i * 2));
  return b;
}

class Sound {
  x: Float32Array;
  seed = 89;

  constructor(ms: number) {
    this.x = new Float32Array(frame(ms));
  }

  noise() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2147483648 - 1;
  }

  layer(at: number, ms: number, sample: (sec: number, u: number) => number) {
    const start = frame(at);
    const len = Math.min(frame(ms), this.x.length - start);
    for (let i = 0; i < len; i++) {
      this.x[start + i] += sample(i / hz, i / len) * Math.min(1, i / 6, (len - i) / 80);
    }
  }

  drop(at: number, ms: number, from: number, to: number, gain: number, drive = 1) {
    const k = 8000 / ms;
    this.layer(at, ms, (t, u) => {
      const p = tau * (to * t + (from - to) * (1 - Math.exp(-k * t)) / k);
      return gain * Math.exp(-3.8 * u) * Math.tanh(drive * (Math.sin(p) + 0.32 * Math.sin(2 * p)));
    });
  }

  air(at: number, ms: number, startHz: number, endHz: number, gain: number, crest = 0) {
    let low = 0, mid = 0;
    this.layer(at, ms, (_, u) => {
      const f = startHz * (endHz / startHz) ** u;
      const c = 2 * Math.sin(Math.PI * f / hz);
      low += c * mid;
      mid += c * (this.noise() - low - 0.67 * mid);
      return gain * mid * (u < crest ? (u / crest) ** 1.7 : Math.exp(-5 * (u - crest) / (1 - crest)));
    });
  }

  bell(at: number, ms: number, note: number, gain: number, metal = false) {
    const f = midiHz(note);
    const partials = metal ? [1, 1.47, 2.71, 3.82, 5.16] : [1, 2, 3, 4.17, 6.04];
    partials.forEach((ratio, i) => {
      if (ratio * f < 7200) {
        this.layer(at, ms, (t, u) => gain * Math.sin(tau * f * ratio * t) * Math.exp(-(3 + i) * u) / (1 + i));
      }
    });
  }

  shimmer(at: number, gap: number, notes: number[], gain = 0.32) {
    notes.forEach((n, i) => this.bell(at + gap * i, 380, n, gain * 0.9 ** i));
  }

  snap(at: number, ms: number, low: number, high: number, gain: number) {
    let prev = 0, band = 0;
    const center = Math.sqrt(low * high);
    const alpha = Math.sin(tau * center / hz) * (high - low) / (2 * center);
    const b = 2 * Math.cos(tau * center / hz);
    let x1 = 0, x2 = 0;
    this.layer(at, ms, (_, u) => {
      const x = this.noise();
      const sample = (alpha * (x - x2) + b * band - (1 - alpha) * prev) / (1 + alpha);
      prev = band;
      band = sample;
      x2 = x1;
      x1 = x;
      return gain * band * (1 - u) ** 2;
    });
  }

  strike(at: number, weight: number) {
    this.air(at, 47, 2890, 660, 1.3);
    this.drop(at, 39, 1590, 310, 0.84, 1.6);
    this.drop(at + 4, 90 + weight * 34, 410, 174 - weight * 31, 0.84, 1.9);
    this.drop(at + 8, 90 + weight * 61, 155, 82 - weight * 12, 0.83, 1.45);
    this.air(at + 6, 78 + 78 * weight, 810, 136, 1.3);
    for (let i = 1; i < weight * 3; i++) {
      this.air(at + i * 8 + this.noise() * 2, 20 + i * 6, 1840 + this.noise() * 900, 300, 0.54 / Math.sqrt(i));
    }
  }

  gravity(at: number, ms: number, gain: number) {
    this.air(at, ms, 240, 1750, gain, 0.8);
    this.layer(at, ms, (t, u) => {
      const p = tau * (190 * t - 71000 * t * t / ms);
      const growl = Math.sin(p + 1.47 * Math.sin(p * 2.51)) + 0.36 * Math.sin(p * 4);
      return gain * Math.sin(Math.PI * u ** 2) * Math.tanh(2.4 * growl);
    });
  }

  finish(peak: number, hall: number) {
    const dry = this.x.slice();
    for (const delay of [29, 37, 43, 59, 71, 83]) {
      const lag = frame(delay);
      let smooth = 0;
      const line = new Float32Array(lag);
      for (let i = 0; i < dry.length; i++) {
        const pos = i % lag;
        smooth += 0.57 * (line[pos] - smooth);
        this.x[i] += hall * smooth / 6;
        line[pos] = dry[i] + 0.64 * smooth;
      }
    }
    let max = 0, dc = 0;
    for (const [i, sample] of this.x.entries()) {
      dc += 0.01 * (sample - dc);
      this.x[i] = Math.tanh(1.23 * (sample - dc)) * Math.min(1, (this.x.length - 1 - i) / 400);
      max = Math.max(max, Math.abs(this.x[i]));
    }
    if (!(max > 0)) throw Error("Empty or invalid effect");
    return this.x.map(v => v * peak / max);
  }
}

const groups = new Map<string, string[]>();
const rows: string[] = [];
function cue(group: string, name: string, use: string, ms: number, mix: (s: Sound) => void, peak = 0.89, hall = 0.36) {
  const sound = new Sound(ms);
  mix(sound);
  const bytes = wav(sound.finish(peak, hall));
  writeFileSync(join(bank, name + ".wav"), bytes);
  rows.push(`| ${name}.wav | ${ms} | ${bytes.length} | ${use} |`);
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group)!.push(name);
}

function combat() {
  cue("combat", "hit_light", "Tap, jab", 137, s => s.strike(0, 0), 0.74);
  cue("combat", "hit_medium", "Thud, kick", 213, s => {
    s.strike(0, 1.5);
    s.drop(0, 90, 130, 55, 0.75, 1.45);
    s.snap(15, 26, 950, 3800, 1.2);
  });
  cue("combat", "hit_heavy", "Crack, heavy strike", 339, s => {
    s.strike(0, 3);
    s.air(32, 220, 1660, 210, 1.65);
    s.drop(28, 230, 290, 89, 0.72, 2.4);
  }, 0.96, 0.56);
  cue("combat", "block", "Clang, guarded strike", 222, s => {
    s.snap(0, 25, 2500, 6000, 1.7);
    s.bell(0, 110, 83, 0.65, true);
    s.bell(7, 83, 71, 0.47, true);
    s.drop(0, 55, 420, 210, 0.9);
  }, 0.77, 0.18);
  cue("motion", "whiff_light", "Missed jab", 106, s => s.air(0, 104, 3130, 580, 1, 0.25), 0.49);
  cue("motion", "whiff_heavy", "Missed heavy", 236, s => {
    let low = 0, band = 0;
    s.layer(0, 218, (_, u) => {
      const f = u < 0.4 ? 350 * 4 ** (u / 0.4) : 1400 * 0.2 ** ((u - 0.4) / 0.6);
      const c = 2 * Math.sin(Math.PI * f / hz);
      low += c * band;
      band += c * (s.noise() - low - 0.94 * band);
      return band * Math.sin(Math.PI * u);
    });
    s.air(6, 209, 490, 255, 0.64);
  }, 0.68);
  cue("motion", "dash", "Dash or backstep", 187, s => {
    s.air(0, 90, 2430, 540, 1.1, 0.08);
    s.air(18, 164, 260, 2850, 1.47, 0.43);
    s.air(76, 103, 1450, 240, 0.65, 0.37);
  }, 0.64);
  cue("motion", "jump", "Leave the ground", 169, s => {
    s.drop(0, 88, 204, 84, 0.36);
    s.air(0, 160, 450, 2990, 0.94, 0.39);
  }, 0.54);
  cue("motion", "land", "Touch down", 152, s => {
    s.snap(0, 16, 1200, 3500, 1.5);
    s.air(0, 69, 1180, 670, 0.7);
    s.drop(2, 75, 264, 77, 0.53, 2);
    s.drop(15, 105, 120, 84, 0.36);
    s.air(35, 94, 2760, 935, 0.4);
  }, 0.59);
}

function fighters() {
  cue("hana", "heart_cast", "Heart Ray launch", 277, s => {
    s.air(0, 266, 415, 3100, 1.85, 0.33);
    s.shimmer(0, 20, [74, 81, 86, 88]);
    s.layer(68, 139, (t, u) => 0.55 * Math.sin(Math.PI * u ** 0.6)
      * Math.tanh(1.8 * Math.sin(tau * t * (587 + 590 * u))));
  });
  cue("hana", "heart_impact", "Ray, Heart Ray contact", 386, s => {
    s.strike(0, 2);
    s.shimmer(7, 18, [74, 81, 88, 90], 0.47);
    s.air(25, 347, 880, 2400, 0.96, 0.16);
  }, 0.92, 0.75);
  cue("hana", "rising_lotus", "Lift, Rising Lotus", 409, s => {
    s.strike(0, 1);
    s.air(0, 384, 320, 2700, 1.6, 0.32);
    s.shimmer(22, 49, [62, 69, 74, 78, 81, 86], 0.46);
  });
  cue("hana", "veil_step", "Veil Step disappearance and return", 291, s => {
    s.air(0, 118, 2940, 222, 0.96, 0.25);
    s.air(104, 164, 455, 2600, 1.12, 0.4);
    s.layer(104, 164, (t, u) => {
      const p = tau * t * (740 + 138 * u);
      return 0.16 * Math.sin(Math.PI * u) * (Math.sin(2 * p) + 0.7 * Math.sin(3 * p) + 0.4 * Math.sin(4 * p));
    });
    s.snap(170, 10, 2100, 5600, 1.35);
  }, 0.72);
  cue("kaiden", "lance_cast", "Orion Lance launch", 282, s => {
    s.gravity(0, 153, 0.66);
    s.drop(111, 159, 1570, 92, 0.72, 2);
    s.air(109, 154, 2700, 952, 1.3);
  });
  cue("kaiden", "lance_impact", "Orion Lance contact", 391, s => {
    s.strike(0, 2.7);
    s.bell(4, 324, 61, 0.66, true);
    s.gravity(18, 285, 0.35);
    s.drop(226, 149, 341, 66, 0.68, 2.5);
  }, 0.94);
  cue("kaiden", "gravity_sigil", "Gravity Sigil pull", 462, s => {
    let low = 0, band = 0, phase = 0;
    s.air(0, 342, 240, 1750, 0.51, 0.89);
    s.layer(0, 335, (_, u) => {
      phase += tau * (216 - 157 * u ** 1.7) / hz;
      const fm = Math.sin(phase + 1.9 * Math.sin(phase * 2.51));
      const c = 2 * Math.sin(Math.PI * (180 + 770 * u ** 2) / hz);
      low += c * band;
      band += c * (fm - low - 0.59 * band);
      return 0.71 * Math.tanh(1.8 * low) * Math.sin(Math.PI * u ** 3);
    });
    s.bell(0, 251, 57, 0.29, true);
    s.drop(316, 145, 318, 57, 0.76, 3.2);
    s.air(312, 80, 2480, 263, 1);
  });
  cue("kaiden", "abyss_step", "Abyss Step crossover", 238, s => {
    s.gravity(0, 127, 0.51);
    s.air(134, 96, 1710, 312, 1.8);
    s.drop(131, 103, 840, 70, 0.63, 1.9);
  }, 0.76);
  cue("kaiden", "iron_will", "Iron Will armour", 297, s => {
    for (const [i, key] of [57, 50].entries()) {
      s.bell(65 * i, 175, key, 0.53, true);
      s.air(65 * i, 39, 1860, 720, 1);
    }
    s.drop(65, 215, 120, 52, 0.9, 2.8);
  });
}

function supers() {
  cue("super", "super_charge", "Power gathering", 576, s => {
    s.gravity(0, 512, 0.48);
    s.air(0, 557, 310, 3190, 0.9, 0.81);
    s.layer(0, 490, (t, u) => {
      const p = tau * t * (220 + 324 * u * u);
      return 0.32 * u ** 1.6 * Math.min(1, (1 - u) * 12)
        * (Math.sin(p) + 0.58 * Math.sin(1.5 * p) + 0.38 * Math.sin(2 * p));
    });
    s.snap(480, 20, 1900, 5500, 1.25);
  });
  cue("super", "cut_in", "Super portrait flash", 410, s => {
    s.air(0, 222, 3140, 350, 1.45);
    s.drop(4, 295, 748, 86, 0.94, 2.5);
    s.bell(7, 377, 78, 0.49, true);
    s.bell(63, 343, 85, 0.36);
  }, 0.94, 0.73);
  cue("super", "logos_bloom", "Bloom, Hana super impact", 864, s => {
    s.strike(0, 2);
    s.air(0, 242, 380, 3000, 1.24, 0.58);
    s.strike(148, 3.3);
    s.drop(158, 598, 245, 45, 1.17, 2);
    s.shimmer(158, 48, [62, 69, 74, 76, 81, 86, 90], 0.54);
    for (const n of [62, 66, 69, 76]) {
      s.layer(172, 680, (t, u) => {
        const p = tau * midiHz(n) * t;
        return 0.105 * Math.sin(Math.PI * u) * (Math.sin(p) + 0.42 * Math.sin(3 * p) + 0.14 * Math.sin(5 * p));
      });
    }
  }, 0.96, 0.9);
  cue("super", "crown", "Crown of Separation, Kaiden super impact", 901, s => {
    s.strike(0, 2.1);
    s.gravity(12, 247, 0.76);
    s.strike(218, 3.4);
    s.drop(224, 660, 222, 37, 1.24, 3);
    s.air(230, 625, 1360, 350, 1.4);
    [69, 65, 62, 57].forEach((n, i) => s.bell(225 + 82 * i, 374, n, 0.38, true));
  }, 0.96, 0.86);
  cue("super", "ko_boom", "Finish, knockout freeze", 896, s => {
    s.strike(0, 3.2);
    s.bell(0, 341, 73, 0.32, true);
    s.air(48, 780, 3150, 147, 1.25);
    s.drop(55, 822, 188, 38, 1.06, 2.8);
    s.drop(115, 588, 452, 86, 0.51);
    s.air(106, 664, 593, 124, 1.37);
  }, 0.97, 0.85);
}

function interfaceSounds() {
  cue("round", "meter_full", "Super available", 350, s => {
    s.snap(0, 60, 2200, 5900, 0.82);
    s.shimmer(14, 28, [74, 81, 88, 93]);
  }, 0.63);
  cue("round", "round_open", "Round number appears", 432, s => {
    s.drop(0, 312, 276, 84, 0.8);
    s.air(0, 216, 540, 2660, 1.5, 0.39);
    s.snap(84, 42, 1800, 5100, 1.6);
    s.shimmer(84, 43, [62, 69, 74], 0.46);
  });
  cue("round", "round_fight", "Fight banner clears", 314, s => {
    s.air(0, 192, 675, 2650, 1.5, 0.28);
    s.strike(66, 2);
    s.bell(68, 240, 81, 0.51, true);
  });
  cue("menu", "tick", "Last seconds", 78, s => {
    s.drop(0, 56, 2230, 920, 0.4);
    s.air(0, 27, 2180, 1580, 0.37);
  }, 0.44);
  cue("menu", "menu_move", "Change focus", 86, s => {
    s.bell(0, 81, 86, 0.38);
    s.drop(0, 37, 650, 334, 0.45);
  }, 0.43);
  cue("menu", "menu_select", "Confirm", 214, s => {
    s.drop(0, 45, 180, 90, 0.17);
    s.shimmer(0, 47, [74, 81, 86]);
  }, 0.54);
  cue("menu", "menu_back", "Cancel", 157, s => {
    s.bell(0, 104, 81, 0.39);
    s.snap(0, 25, 1100, 4300, 0.13);
    s.bell(53, 70, 69, 0.47);
  }, 0.45);
}

const auditions = ["original", "joe", "ryan", "chatter"] as const;
type Voice = "chatter2" | "64" | typeof auditions[number];
const selectedVoice: Voice = "chatter2";

const picks: Record<string, string> = {
  fight: "fight-14",
  round_one: "round_one",
  round_two: "round_two-8",
  final_round: "final_round-8",
  ko: "ko3",
  perfect: "perfect",
  hana_wins: "hana_wins",
  kaiden_wins: "kaiden_wins-8",
};

function writeReel(name: string, clips: Buffer[]) {
  const parts: Buffer[] = [];
  for (const clip of clips) {
    if (parts.length) parts.push(Buffer.alloc(hz * 2));
    parts.push(clip.subarray(44));
  }
  const data = Buffer.concat(parts);
  const header = wav(new Float32Array(data.length / 2)).subarray(0, 44);
  writeFileSync(join(work, name + ".wav"), Buffer.concat([header, data]));
}

function announcer(candidate: Voice = selectedVoice, audition = false) {
  const revised = candidate === "chatter2";
  const takes: Record<string, { name: string }[]> = revised && audition
    ? JSON.parse(readFileSync(join(work, "takes.json"), "utf8")) : {};
  const calls: [string, string, string, number?][] = [
    ["round_one", "Round one!", "Round one", 0.83],
    ["round_two", "Round two!", "Round two", 0.83],
    ["final_round", "Final round!", "Final round", 0.83],
    ["fight", "Fight!", "Fight"],
    ["ko", "Kay!", "K.O.", 0.83],
    ["perfect", "Perfect!", "Perfect"],
    ["hana_wins", "Hahna wins!", "Hana wins"],
    ["kaiden_wins", "Kayden wins!", "Kaiden wins"],
  ];
  const legacy = candidate === "64";
  const take = (name: string) => join(work, (legacy ? "" : candidate + "-") + name + ".wav");
  if (!legacy) {
    calls[4][1] = "KAY OH!";
    calls[7][1] = candidate === "original" ? "Kay den wins!" : "Kay-den wins!";
    calls.unshift(...calls.splice(3, 1));
  }
  if (!revised && candidate !== "chatter") {
    const speak = piper();
    let model: string | undefined;
    if (candidate === "joe" || candidate === "ryan") {
      const [quality, weights, config] = candidate === "joe"
        ? ["medium", "abf4b998e34045cbd00eaf050de2de620f81ded6eb8b85a24b022a1c2b3f08d2", "9b91a652090ffa8a49e36569afa9acc8ead2b3a22a950e8e6ca11914f3e85d56"]
        : ["high", "b3990d7606e183ec8dbfba70a4607074f162de1a0c412e0180d1ff60bb154eca", "c6d3b98f08315cb4bebf0d49d50fc4ff491b503c64b940cd3d5ca28543b48011"];
      const file = `en_US-${candidate}-${quality}.onnx`;
      const url = `https://huggingface.co/rhasspy/piper-voices/resolve/787e2bde51f316fdd6727dbe37b765f37c766413/en/en_US/${candidate}/${quality}/${file}`;
      model = asset(file, url, weights);
      asset(file + ".json", url + ".json", config);
    }
    let config: string | undefined;
    const clusters = ["aɪ", "aʊ", "ɔɪ", "eɪ", "oʊ"];
    const joePhones: Record<string, string> = {
      "Fight!": "fˈaɪt!", "Round one!": "ɹˈaʊnd wˈʌn!", "Round two!": "ɹˈaʊnd tˈuː!",
      "Final round!": "fˈaɪnəl ɹˈaʊnd!", "KAY OH!": "kˈeɪ ˈoʊ!", "KAY-OH!": "kˈeɪˈoʊ!", "K.O.!": "kˈeɪ. ˈoʊ!",
      "Perfect!": "pˈɜːfɛkt!", "Hahna wins!": "hˈɑːnə wˈɪnz!", "Kay-den wins!": "kˈeɪdɛn wˈɪnz!",
    };
    if (candidate === "joe") {
      // Piper 2023 requires one code point per symbol. Joe groups five diphthongs.
      const data = JSON.parse(readFileSync(model + ".json", "utf8"));
      data.phoneme_type = "text";
      for (const [i, pair] of clusters.entries()) {
        data.phoneme_id_map[i + 1] = data.phoneme_id_map[pair];
        delete data.phoneme_id_map[pair];
      }
      config = join(work, "joe-phones.json");
      writeFileSync(config, JSON.stringify(data));
    }
    for (const length of [0.83, 1]) {
      const group = calls.filter(([, , , scale = 1]) => scale === length);
      const lines = group.map(([name, text]) => ({ text, output_file: take(name) }));
      if (!legacy && length === 0.83) lines.push({ text: "KAY-OH!", output_file: take("ko2") }, { text: "K.O.!", output_file: take("ko3") });
      if (candidate === "joe") {
        for (const line of lines) {
          line.text = clusters.reduce((text, pair, i) => text.replaceAll(pair, String(i + 1)), joePhones[line.text]);
        }
      }
      speak(legacy ? 64 : candidate === "original" ? 2 : 0, length, lines, model, config);
    }
    if (legacy) speak(64, 1.23, [{ text: "OH!", output_file: take("oh") }]);
  }

  const reel: Buffer[] = [];
  const rubber = !legacy && ffmpeg("-filters").stdout.toString().includes("rubberband");
  function render(name: string, id: string) {
    const input = revised ? join(work, "screen-" + id + ".wav") : take(name);
    const trim = "silenceremove=start_periods=1:start_duration=0.006:start_threshold=-47dB:start_silence=0.012";
    let tempo = name.includes("round") ? 1.35 : name === "ko" ? 1.24 : 1;
    const pitch = revised ? [] : rubber ? ["rubberband=pitch=0.917:formant=preserved"] : ["aresample=22050", "asetrate=20220"];
    const front = [trim, "areverse", trim, "areverse", ...pitch, "aresample=16000"];
    if (!legacy) {
      const limit = revised ? (name.includes("round") ? 890 : name === "fight" ? 550 : name === "ko" ? 800 : 1050)
        : name.includes("round") ? 510 : name === "fight" ? 525 : name === "ko" ? 850 : name === "perfect" ? 570 : 960;
      const dry = ffmpeg("-i", input, "-af", front.join(","), "-f", "f32le", "-").stdout;
      tempo = Math.min(1.35, Math.max(1, dry.length / Float32Array.BYTES_PER_ELEMENT / frame(limit)));
      if (tempo > 1) front.push("atempo=" + tempo);
      ffmpeg("-i", input, "-af", front.join(","), take((revised ? id : name) + "-dry"));
    } else if (tempo !== 1) front.push("atempo=" + tempo);
    const filters = revised ? [...front,
      "highpass=f=130", "equalizer=f=3150:t=q:w=1:g=3.5", "lowpass=f=6500:p=1",
      "acompressor=threshold=0.05:ratio=5:attack=2:release=55:makeup=4",
      "asoftclip=type=tanh:param=1.8", "aecho=0.93:0.87:46|81|137:0.16|0.10|0.05",
    ] : [...front,
      "highpass=f=88", "equalizer=f=2300:t=q:w=1.1:g=3", "equalizer=f=5000:t=q:w=0.7:g=3",
      "acompressor=threshold=0.07:ratio=4:attack=3:release=72:makeup=3",
      "asoftclip=type=tanh:param=1.5", "aecho=0.93:0.87:46|81|137|211:0.22|0.15|0.09|0.06"];
    const raw = ffmpeg("-i", input, "-af", filters.join(","), "-f", "f32le", "-").stdout;
    return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  }

  function clip(name: string, label: string, id: string) {
    const voice = render(name, id);
    const oh = legacy && name === "ko" ? render("oh", "oh") : undefined;
    const second = Math.ceil(voice.length / 16) - 211 + 69;
    const end = oh ? second + Math.ceil(oh.length / 16) : Math.ceil(voice.length / 16);
    const mix = (s: Sound) => {
      s.x.set(voice);
      for (let i = 0; i < 32; i++) s.x[i] *= i / 32;
      if (name === "fight" || name === "ko") {
        s.drop(0, 184, 232, 67, 0.17, 1.8);
        s.air(0, 169, 2480, 481, 0.07);
      }
      if (oh) {
        for (let i = 0; i < oh.length; i++) s.x[frame(second) + i] += 1.2 * oh[i];
        s.drop(second, 294, 185, 48, 0.46, 2.3);
        s.snap(second, 26, 1400, 3900, 0.28);
      }
    };
    const hall = revised ? 0.45 : 0.72;
    if (!audition) {
      cue("voice", "call_" + name, label, end + 78, mix, 0.89, hall);
      return;
    }
    const sound = new Sound(end + 78);
    mix(sound);
    return wav(sound.finish(0.89, hall));
  }

  for (const [name, , label] of calls) {
    if (revised && audition) {
      const ids = takes[name].map(t => t.name);
      const clips = ids.map(id => clip(name, label, id)!);
      writeReel("takes-" + name, clips);
      const pick = ids.indexOf(picks[name]);
      if (pick < 0) throw Error("Missing take for " + name);
      reel.push(clips[pick]);
      console.log(name, ids.map((id, i) => id + "=" + (clips[i].length - 44) / 32).join(" "));
    } else {
      const bytes = clip(name, label, picks[name]);
      if (bytes) reel.push(bytes);
    }
  }
  if (audition) writeReel("announcer-" + candidate, reel);
  if (revised && audition) {
    const effects = readdirSync(bank).filter(f => f.endsWith(".wav") && !f.startsWith("call_"));
    const size = effects.reduce((n, f) => n + readFileSync(join(bank, f)).length, 0)
      + reel.reduce((n, clip) => n + clip.length, 0);
    console.log("Projected bank bytes", size);
    if (size >= 640000) throw Error("SFX bank exceeds budget");
  }
}

// Silence after every clip but air: Feedback starts the air clip inside it (AIR_LEAD_MS), so the output keeps
// playing and the next sound cuts in, without clipping the sound's own tail.
const PAD_MS = 120;

// Every clip in the bank, in the order of the SFX enum. Durations come from the
// WAV headers so the engine knows when the output falls silent.
export function audio(dir: string, sourceDir: string) {
  mkdirSync(dir, { recursive: true });
  const names = readdirSync(bank).filter(f => f.endsWith(".wav")).map(f => f.slice(0, -4)).sort();
  const ms = names.map(name => {
    const raw = readFileSync(join(bank, name + ".wav"));
    const pad = name === "air" ? 0 : PAD_MS * hz / 1000 * 2;
    const clip = Buffer.concat([raw, Buffer.alloc(pad)]);
    clip.writeUInt32LE(raw.readUInt32LE(4) + pad, 4);
    clip.writeUInt32LE(raw.readUInt32LE(40) + pad, 40);
    writeFileSync(join(dir, name + ".wav"), clip);
    return Math.round(clip.readUInt32LE(40) / (hz * 2 / 1000));
  });
  writeFileSync(join(dir, "audio.xml"), "<resources><audios>\n" +
    names.map(n => `<audio id="${n}" filename="${n}.wav"/>`).join("\n") + "\n</audios></resources>\n");
  writeFileSync(join(sourceDir, "Sounds.mc"), `enum { ${names.map(n => "SFX_" + n.toUpperCase()).join(", ")} }\n` +
    `const SOUNDS = [${names.map(n => "Rez.Audios." + n).join(", ")}];\n` +
    `const SOUND_MS = [${ms.join(", ")}];\nconst SOUND_PAD_MS = ${PAD_MS};\n`);
}

if (import.meta.main) {
  if (process.argv[2] === "chatter2") {
    announcer("chatter2", true);
    process.exit(0);
  }
  if (process.argv[2] === "audition") {
    for (const voice of auditions) {
      console.log("Rendering " + voice);
      announcer(voice, true);
    }
    process.exit(0);
  }
  mkdirSync(bank, { recursive: true });
  combat();
  fighters();
  supers();
  interfaceSounds();
  cue("menu", "air", "Air, quiet output keepalive", 1200, s => s.air(0, 1200, 560, 420, 1, 0.48), 0.001, 0);
  announcer();
  for (const [group, names] of groups) {
    const list = join(work, group + ".txt");
    writeFileSync(list, names.map(n => "file '" + join(bank, n + ".wav") + "'").join("\n"));
    const file = join(work, "sfx-" + group + ".wav");
    ffmpeg("-f", "concat", "-safe", "0", "-i", list, file);
    waveform(file, "sfx-" + group);
  }
  catalog("sfx", rows);
}
