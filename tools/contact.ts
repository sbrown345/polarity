import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const groups = {
  design: ["raw/design/*", 1, 540, 270],
  posters: ["{posters/*,raw/screens/title}", 2, 440, 420],
  portraits: ["raw/screens/{p_*,cutin_*}", 2, 440, 270],
  giza: ["raw/stages/giza/*", 1, 700, 235],
  atlantis: ["raw/stages/atlantis/*", 1, 700, 235],
  maldek: ["raw/stages/maldek/*", 1, 700, 235],
  tokyo: ["raw/stages/tokyo/*", 1, 700, 235],
  orion: ["raw/stages/orion/*", 1, 700, 235],
  inner: ["raw/stages/inner/*", 1, 700, 235],
  fx: ["raw/fx/*", 5, 196, 154],
  hana: ["raw/sprites/hana/*", 5, 220, 150],
  kaiden: ["raw/sprites/kaiden/*", 5, 220, 150],
  intro: ["raw/intro/*", 3, 384, 216],
} as const;

for (const [name, [pattern, columns, width, height]] of Object.entries(groups)) {
  const glob = new Bun.Glob(`art/${pattern}.png`);
  const paths = Array.from(new Bun.Glob("art/**/*.png").scanSync({ cwd: root })).filter(path => glob.match(path)).sort();
  if (!paths.length) continue;
  const sheet = new PNG({
    width: (width + 8) * columns,
    height: (height + 8) * Math.ceil(paths.length / columns),
  });
  sheet.data.fill(0);
  for (let i = 3; i < sheet.data.length; i += 4) sheet.data[i] = 255;
  for (const [index, path] of paths.entries()) {
    const img = PNG.sync.read(readFileSync(resolve(root, path)));
    const scale = Math.min(width / img.width, height / img.height);
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const x = index % columns * (width + 8) + 4 + Math.floor((width - w) / 2);
    const y = Math.floor(index / columns) * (height + 8) + 4 + height - h;
    const thumb = await new Bun.Image(resolve(root, path)).resize(w, h).png().toBuffer();
    PNG.bitblt(PNG.sync.read(thumb), sheet, 0, 0, w, h, x, y);
    console.log(path, img.width, img.height);
  }
  await Bun.write(resolve(root, "out/contact", name + ".png"), PNG.sync.write(sheet));
}
