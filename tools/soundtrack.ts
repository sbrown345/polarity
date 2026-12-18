import { statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ffmpeg, root } from "./audio-render.ts";
import { tracks } from "./score.ts";

const music = [
  { id: "intro" },
  { id: "title" },
  { id: "hana", startBar: 8 },
  { id: "kaiden", startBar: 8 },
  { id: "final", startBar: 56 },
  { id: "ending" },
] as const;

export function soundtrack(dir: string, sourceDir: string) {
  const resources: string[] = [];
  const durations: number[] = [];
  for (const track of music) {
    const id = track.id;
    const input = join(root, "media", id === "intro" ? "intro-watch.mp4" : `music/${id}.mp3`);
    const file = `music_${id}.${"startBar" in track ? "wav" : "ogg"}`;
    const path = join(dir, file);
    const flags = ["-i", input, "-vn", "-map_metadata", "-1", "-bitexact", "-ac", "1"];
    if ("startBar" in track) {
      const bar = 240 / tracks.find(t => t.id === id)!.bpm;
      const seconds = 24 * bar;
      ffmpeg("-ss", String(track.startBar * bar), ...flags, "-t", String(seconds),
        "-af", `volume=-1dB,afade=t=in:d=0.003,afade=t=out:st=${seconds - 0.008}:d=0.008`,
        "-ar", "12000", "-c:a", "pcm_s16le", path);
    } else {
      ffmpeg(...flags, "-af", "volume=-5dB", "-c:a", "libopus", "-b:a", "32k", "-vbr", "off", path);
    }
    const samples = ffmpeg("-i", path, "-ar", "48000", "-f", "s16le", "-").stdout.length / 2;
    durations.push(Math.round(samples / 48));
    resources.push(`<audio id="music_${id}" filename="${file}"/>`);
    console.log(file, durations.at(-1), "ms", statSync(path).size, "bytes");
  }
  writeFileSync(join(dir, "music.xml"), "<resources><audios>\n" + resources.join("\n") + "\n</audios></resources>\n");
  writeFileSync(join(sourceDir, "Music.mc"),
    `enum { ${music.map(t => "MUSIC_" + t.id.toUpperCase()).join(", ")} }\n` +
    `const MUSIC = [${music.map(t => "Rez.Audios.music_" + t.id).join(", ")}];\n` +
    `const MUSIC_MS = [${durations.join(", ")}];\n`);
}
