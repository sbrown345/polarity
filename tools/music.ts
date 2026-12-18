import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { asset, catalog, evidence, ffmpeg, measure, root, run, waveform, work } from "./audio-render.ts";
import { compose, tracks, type Part } from "./score.ts";

const sf = asset("GeneralUser-GS.sf2",
  "https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/684543d5e5efaef08d02be50dcda8d552478fa60/GeneralUser-GS.sf2",
  "9575028c7a1f589f5770fccc8cff2734566af40cd26ed836944e9a5152688cfe");
const dir = join(root, "media/music");
mkdirSync(dir, { recursive: true });

const rate = 44100;
const tau = 2 * Math.PI;
function layers({ score, seconds, steps, drops }: ReturnType<typeof compose>, frames: number) {
  const id = score.track.id;
  const step = seconds / steps;
  const pcm = new Float32Array(frames * 2);
  let seed = 124;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  function add(at: number, seconds: number, sample: (t: number, u: number) => number) {
    const start = Math.round(at * step * rate);
    const len = Math.round(seconds * rate);
    for (let i = 0; i < len; i++) {
      const index = (start + i) % frames * 2;
      const x = sample(i / rate, i / len) * Math.min(1, i / 24, (len - i) / 150);
      pcm[index] += x;
      pcm[index + 1] += x;
    }
  }
  for (const { at, key, velocity, duration, part } of score.notes) {
    const gain = (velocity / 120) ** 2;
    const f = 440 * 2 ** ((key - 69) / 12);
    if (id === "hana" && part === "solo") {
      const length = Math.round(duration * step * rate);
      const start = Math.round(at * step * rate);
      for (let i = 0; i < length; i++) {
        const p = tau * f * i / rate;
        const env = gain * 0.038 * Math.min(1, i / 350, (length - i) / 860);
        const index = (start + i) % frames * 2;
        for (let side = 0; side < 2; side++) {
          const phase = p + (side ? 1 : -1) * 0.53 * Math.sin(tau * 0.86 * (start + i) / rate);
          pcm[index + side] += env * (Math.sin(phase) + 0.38 * Math.sin(2 * phase) + 0.16 * Math.sin(3 * phase));
        }
      }
    }
    if (id === "kaiden" && part === "bass" && duration < 2) {
      const sub = f > 166 ? f / 4 : f / 2;
      add(at, duration * step, (t, u) => gain * 0.09 * Math.sin(tau * sub * t) * Math.min(1, u * 14, (1 - u) * 6));
    }
    if (id === "kaiden" && (part === "guitar" || part === "solo") && at >= 16 * 16) {
      let low = 0, high = 0;
      add(at, duration * step, (t, u) => {
        const p = tau * f * t;
        const amp = Math.tanh(3.6 * (Math.sin(p) + 0.56 * Math.sin(2.007 * p) + 0.35 * Math.sin(3 * p)));
        low += 0.108 * (amp - low);
        high += 0.30 * (amp - high);
        return gain * (0.022 * low + 0.117 * (high - low)) * Math.min(1, u * 24, (1 - u) * 9);
      });
    }
    if (id === "kaiden" && part === "muted") {
      add(at, 0.107, t => gain * 0.073 * Math.exp(-35 * t)
        * Math.tanh(2.3 * Math.sin(tau * (f * t + 0.21 * (1 - Math.exp(-146 * t))))));
    }
    if (part !== "drums") continue;
    if (key === 36) {
      add(at, 0.21, t => {
        const phase = tau * ((id === "hana" ? 71 : 52) * t + 3.8 * (1 - Math.exp(-54 * t)));
        return gain * (id === "hana" ? 0.172 : 0.136) * Math.tanh(1.7 * Math.sin(phase)) * Math.exp(-19 * t);
      });
      if (id === "hana") add(at, 0.016, t => gain * 0.055 * Math.sin(tau * 3000 * t) * Math.exp(-280 * t));
    } else if (key === 38) {
      let last = 0;
      add(at, 0.192, t => {
        const n = noise();
        last += 0.57 * (n - last);
        const shell = Math.sin(tau * (191 * t + 0.44 * (1 - Math.exp(-103 * t))));
        const stick = (n - last + 0.4 * Math.sin(tau * 1730 * t)) * Math.exp(-215 * t);
        return gain * (0.122 * shell * Math.exp(-37 * t) + 0.16 * stick + 0.094 * last * Math.exp(-21 * t));
      });
      if (id === "kaiden" || (id === "title" && at >= 48 * 16)) {
        let room = 0;
        add(at + 0.27, 0.23, (_, u) => {
          room += 0.21 * (noise() - room);
          return gain * 0.064 * room * Math.min(1, u * 12, (1 - u) * 8) * Math.exp(-1.8 * u);
        });
      }
    } else if ([42, 46, 49, 51, 57].includes(key)) {
      const length = key === 42 ? 0.075 : key === 46 ? 0.25 : key === 51 ? 0.36 : 1.1;
      let prev = 0;
      add(at, length, (t, u) => {
        const n = noise();
        const metal = Math.sin(tau * 6623 * t) * Math.sin(tau * 2571 * t);
        const x = n - prev + 0.4 * metal;
        prev = n;
        return gain * 0.021 * x * Math.exp(-5 * u);
      });
    }
  }
  if (id === "kaiden") {
    let last = 0;
    add(47 * 16, 16 * step, (t, u) => {
      const n = noise();
      const wash = n - last + 0.42 * Math.sin(tau * 6623 * t) * Math.sin(tau * 2571 * t);
      last = n;
      return 0.055 * wash * u ** 3;
    });
  }
  for (const at of drops) {
    let lp = 0;
    const rise = id === "hana" && at === 56 * 16 ? 32 : 8;
    add(at - rise, step * rise, (_, u) => {
      lp += (0.03 + 0.55 * u) * (noise() - lp);
      return lp * 0.069 * u ** 3;
    });
    add(at, 0.94, t => 0.094 * Math.sin(tau * (39 * t + 8 * (1 - Math.exp(-10 * t)))) * Math.exp(-4.6 * t));
  }
  return pcm;
}

type Stem = { parts: Part[]; filter: string };
const stems: Record<string, Stem[]> = {
  title: [
    { parts: ["brass"], filter: "equalizer=f=2100:t=q:w=1.2:g=-2.6" },
    { parts: ["piano", "strings", "choir", "guitar", "muted"], filter: "equalizer=f=3000:t=q:w=2:g=-2:enable='between(t,58,87.27)'" },
  ],
  hana: [
    { parts: ["piano", "harp"], filter: "equalizer=f=3500:t=q:w=1:g=-2" },
    { parts: ["solo"], filter: "volume=-3dB,equalizer=f=3700:t=q:w=1:g=-2" },
  ],
  kaiden: [
    { parts: ["solo"], filter: "volume=-3dB:enable='gte(t,27.82)'" },
    { parts: ["guitar", "muted", "piano"], filter: "highpass=f=120,equalizer=f=300:t=q:w=1.2:g=-2.8" }],
  final: [
    { parts: ["guitar", "muted", "piano", "strings", "choir"], filter: "equalizer=f=2150:t=q:w=1:g=-2.7" },
    { parts: ["violin"], filter: "equalizer=f=4000:t=q:w=1.7:g=-2.4" },
  ],
};

function renderScore({ score }: ReturnType<typeof compose>) {
  const id = score.track.id;
  const groups = stems[id] ?? [];
  const inputs: string[] = [], graph: string[] = [];
  writeFileSync(join(work, id + ".mid"), score.midi());
  const rest = (p: Part) => !groups.some(g => g.parts.includes(p));
  for (let i = 0; i <= groups.length; i++) {
    const group = groups[i];
    const base = join(work, id + "-" + i);
    writeFileSync(base + ".mid", score.midi(group ? p => group.parts.includes(p) : rest));
    run(["fluidsynth", "-niq", "-r", String(rate), "-g", "0.28", "-C", "0", "-R", "1",
      "-o", "synth.reverb.room-size=" + (id === "ending" ? 0.84 : 0.64),
      "-o", "synth.reverb.damp=0.41", "-o", "synth.reverb.level=0.49",
      "-O", "float", "-T", "wav", "-F", base + ".wav", sf, base + ".mid"]);
    inputs.push("-i", base + ".wav");
    graph.push(`[${i}:a]${group?.filter ?? "anull"}[part${i}]`);
  }
  const labels = graph.map((_, i) => `[part${i}]`).join("");
  graph.push(`${labels}amix=inputs=${graph.length}:normalize=0[raw]`);
  return { inputs, graph, next: groups.length + 1 };
}

const report = ["Decoded MP3s, FFmpeg EBU R128", "File\tLUFS-I\tdBTP\tLRA (LU)\tFrames\tBytes"];
const rows: string[] = [];
const sections: string[] = [];
for (const [index, track] of tracks.entries()) {
  const score = compose(track);
  const { id, title } = track;
  const drums = join(work, id + ".f32");
  const mix = join(work, id + "-mix.wav");
  const mp3 = join(dir, id + ".mp3");
  const ending = id === "ending";
  const frames = Math.round((score.seconds + (ending ? 4 : 0)) * rate);
  console.log("Rendering " + title);
  const { inputs, graph, next } = renderScore(score);
  writeFileSync(drums, layers(score, frames));
  const trim = ending
    ? `[raw]apad=whole_len=${frames},atrim=end_sample=${frames},afade=t=out:ss=${frames - rate}:ns=${rate}[score]`
    : `[raw]asplit[start][end];[start]atrim=end_sample=${frames}[body];` +
      `[end]atrim=start_sample=${frames}:end_sample=${frames + rate * 4},asetpts=PTS-STARTPTS,afade=t=out:st=2:d=2[tail];` +
      "[body][tail]amix=normalize=0:duration=first[score]";
  graph.push(trim);
  const lift = `clip((t-${72 * 240 / track.bpm - 0.25})/0.25,0,1)`;
  const relief = (db: number) => id === "final" ? `volume=eval=frame:volume='pow(10,${db / 20}*${lift})',` : "";
  graph.push(`[score][${next}:a]amix=normalize=0:duration=first,highpass=f=31,equalizer=f=340:t=q:w=1.05:g=-1.4,` +
    (id === "title" ? "equalizer=f=64:t=q:w=1.4:g=3:enable='between(t,87.27,114.55)'," : "") +
    relief(-1.5) + "acompressor=threshold=0.105:ratio=1.8:attack=18:release=114:knee=3," + relief(1.5) +
    `afade=t=in:ns=48,afade=t=out:ss=${frames - 48}:ns=48`);
  ffmpeg(...inputs, "-f", "f32le", "-ar", String(rate), "-ac", "2", "-i", drums,
    "-filter_complex", graph.join(";"), "-c:a", "pcm_f32le", mix);

  const gain = (ending ? -14 : -13.6) - measure(mix).lufs;
  const master = `volume=${gain}dB,` + relief(-1.5) +
    "aresample=176400,alimiter=limit=0.746:attack=4:release=65:level=0:latency=1," + relief(0.65) + "aresample=44100";
  ffmpeg("-i", mix, "-af", master,
    "-c:a", "libmp3lame", "-b:a", "256k", "-map_metadata", "-1",
    "-metadata", "title=" + title, "-metadata", "album=Polarity", "-metadata", "track=" + (index + 1), mp3);
  const { lufs, peak, range } = measure(mp3);
  const bytes = statSync(mp3).size;
  const pcm = ffmpeg("-i", mp3, "-ac", "1", "-f", "f32le", "-").stdout;
  const decoded = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
  if (decoded.length !== frames) throw Error(`${id} decoded ${decoded.length}, wanted ${frames} frames`);
  const line = [id + ".mp3", lufs, peak, range, frames, bytes].join("\t");
  report.push(line);
  console.log(line);
  if (Math.abs(lufs + 14) > 0.7 || peak > -1) throw Error("Check master of " + id);
  sections.push(id + " (start, section, mono RMS dBFS)");
  for (const [i, marker] of score.markers.entries()) {
    const start = Math.round(i * score.seconds * rate / score.markers.length);
    const end = Math.round((i + 1) * score.seconds * rate / score.markers.length);
    let sum = 0;
    for (let j = start; j < end; j++) sum += decoded[j] ** 2;
    const rms = 10 * Math.log10(sum / (end - start));
    if (!(rms > -45)) throw Error("Missing audio in " + marker);
    sections.push(marker + "\t" + rms.toFixed(1));
  }
  waveform(mp3, "music-" + id);
  rows.push(`| ${id}.mp3 | ${title} | ${track.bpm} | ${(frames / rate).toFixed(3)} | ${bytes} | ${lufs} | ${peak} |`);
}
writeFileSync(join(evidence, "loudness.txt"), [...report, "", ...sections].join("\n") + "\n");
catalog("music", rows);
