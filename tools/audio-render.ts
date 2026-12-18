import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const root = join(import.meta.dir, "..");
export const work = join(root, "out/audio");
export const evidence = join(root, "out/evidence");
for (const dir of [work, evidence]) mkdirSync(dir, { recursive: true });

export function run(cmd: string[], stdin?: string) {
  const result = Bun.spawnSync(cmd, {
    cwd: root,
    env: { ...process.env, PATH: process.env.PATH + ":/opt/homebrew/bin" },
    stdin: stdin === undefined ? "ignore" : Buffer.from(stdin),
    maxBuffer: 128 * 1024 * 1024,
  });
  if (!result.success) throw Error(cmd.join(" ") + "\n" + result.stderr.toString());
  return result;
}

export function asset(name: string, url: string, sha256: string) {
  const path = join(work, name);
  if (!Bun.file(path).size) run(["curl", "-fsSL", "--retry", "3", "-o", path, url]);
  if (new Bun.CryptoHasher("sha256").update(readFileSync(path)).digest("hex") !== sha256) {
    throw Error("Unexpected SHA-256. Check the download at " + path);
  }
  return path;
}

export function ffmpeg(...args: string[]) {
  return run(["ffmpeg", "-nostdin", "-hide_banner", "-y", ...args]);
}

export function waveform(file: string, name: string) {
  ffmpeg("-i", file, "-filter_complex", "showwavespic=s=1440x280:colors=0x69ffbe|0xb597ff:split_channels=1:scale=sqrt",
    "-frames:v", "1", "-update", "1", join(evidence, name + ".png"));
}

export function catalog(name: string, rows: string[]) {
  const table = rows.join("\n") + "\n";
  writeFileSync(join(work, name + ".md"), table);
  console.log(table);
}

export function piper() {
  const release = "https://github.com/rhasspy/";
  const archives = [
    asset("piper.tar.gz", release + "piper/releases/download/2023.11.14-2/piper_macos_aarch64.tar.gz",
      "6b1eb03b3735946cb35216e063e7eebcc33a6bbf5dd96ec0217959bf1cdcb0cc"),
    asset("phon.tar.gz", release + "piper-phonemize/releases/download/2023.11.14-4/piper-phonemize_macos_aarch64.tar.gz",
      "78a9c28b3c94baf6e9526b2e386ce547909abaec4f31aadd7e16b01fbfe5f322"),
  ];
  for (const archive of archives) run(["tar", "-xzf", archive, "-C", work]);
  const voice = "en_US-libritts_r-medium.onnx";
  const url = "https://huggingface.co/rhasspy/piper-voices/resolve/787e2bde51f316fdd6727dbe37b765f37c766413/en/en_US/libritts_r/medium/" + voice;
  const model = asset(voice, url, "10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195");
  asset(voice + ".json", url + ".json", "b471dc60d2d8335e819c393d196d6fbf792817f40051257b269878505bc9afb3");
  return (speaker: number, length: number, lines: { text: string; output_file: string }[], voiceModel = model, config = voiceModel + ".json") => {
    run(["env", "DYLD_LIBRARY_PATH=" + work + "/piper-phonemize/lib", work + "/piper/piper",
      "--model", voiceModel, "--config", config, "--espeak_data", work + "/piper/espeak-ng-data", "--json-input", "-s", String(speaker),
      "--noise_scale", "0", "--noise_w", "0", "--sentence_silence", "0", "--length_scale", String(length)],
      lines.map(l => JSON.stringify(l)).join("\n") + "\n");
  };
}

export function measure(file: string, from?: number, to?: number) {
  const trim = from === undefined ? [] : ["-ss", String(from), "-to", String(to)];
  const text = ffmpeg(...trim, "-i", file, "-vn", "-af", "ebur128=peak=true:framelog=verbose", "-f", "null", "-").stderr.toString();
  const lufs = Number(text.match(/I:\s+([-\d.]+) LUFS/)?.[1]);
  const peak = Number(text.match(/Peak:\s+([-\d.]+) dBFS/)?.[1]);
  const range = Number(text.match(/LRA:\s+([\d.]+) LU/)?.[1]);
  if (![lufs, peak, range].every(Number.isFinite)) throw Error(text);
  return { lufs, peak, range };
}

if (import.meta.main) {
  const revision = process.argv[2];
  if (!revision) throw Error("Pass the Git revision to compare against");
  const dir = join(evidence, "comparison");
  mkdirSync(dir, { recursive: true });
  function compare(file: string, filters: string[], bytes = run(["git", "show", revision + ":" + file]).stdout) {
    const name = file.split("/").pop()!;
    const before = join(dir, "before-" + name);
    writeFileSync(before, bytes);
    const graph = filters.map((filter, i) => `[${i}:a]${filter}[v${i}]`).join(";") + ";[v0][v1]vstack";
    ffmpeg("-i", before, "-i", file, "-filter_complex", graph, "-frames:v", "1", "-update", "1", join(dir, name + ".png"));
    return before;
  }
  let bytes = 0;
  for (const name of readdirSync(join(root, "audio/sfx")).filter(n => n.endsWith(".wav"))) {
    const file = "audio/sfx/" + name;
    const wav = readFileSync(join(root, file));
    if (wav.readUInt16LE(20) !== 1 || wav.readUInt16LE(22) !== 1 || wav.readUInt32LE(24) !== 16000 ||
        wav.readUInt16LE(34) !== 16 || wav.readUInt32LE(40) !== wav.length - 44) throw Error(file);
    bytes += wav.length;
    const old = run(["git", "show", revision + ":" + file]).stdout;
    if (wav.equals(old)) continue;
    const length = (Math.max(old.length, wav.length) - 44) / 2;
    compare(file, ["0xb597ff", "0x69ffbe"].map(c =>
      `apad=whole_len=${length},showwavespic=s=1024x180:colors=${c}:scale=lin:filter=peak`), old);
  }
  console.log("Bank bytes", bytes);
  if (bytes > 607444 * 1.1) throw Error("Watch bank exceeds budget");
  const report = ["File\tVersion\tLUFS-I\tLRA (LU)\tdBTP"];
  const music = readdirSync(join(root, "media/music")).filter(n => n.endsWith(".mp3")).map(n => "media/music/" + n);
  for (const file of [...music, "media/intro.mp4", "media/intro-watch.mp4"]) {
    const spectrum = "showspectrumpic=s=1280x360:color=magma:fscale=log:drange=90";
    const before = compare(file, [spectrum, spectrum]);
    for (const path of [before, file]) {
      const { lufs, range, peak } = measure(path);
      report.push([file, path === file ? "after" : "before", lufs, range, peak].join("\t"));
    }
  }
  writeFileSync(join(dir, "levels.tsv"), report.join("\n") + "\n");
  console.log(report.join("\n"));
}
