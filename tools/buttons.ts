import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const LABELS: Record<string, string> = {enter: "START", up: "UP", down: "DOWN", esc: "BACK"};

type Box = {x: number, y: number, width: number, height: number};

// Where each button sits around the round screen, read from the device files mj loads for the watch's profile
// (simulator.json, the same file Garmin's simulator draws the watch from): a unit vector from the screen's centre.
export async function buttonsSource(manifest: string) {
  const device = /<iq:product id="([^"]+)"/.exec(readFileSync(manifest, "utf8"))?.[1];
  if (!device) throw Error("no <iq:product> in " + manifest);
  const mj = resolve(process.env.MJ ?? resolve(import.meta.dir, "../../monkeyjump"), "src");
  const {ciqHome} = await import(mj + "/sim/profile.ts") as {ciqHome(): string};
  const file = join(ciqHome(), "Devices", device, "simulator.json");
  const sim = JSON.parse(readFileSync(file, "utf8")) as {display: {location: Box}, keys: {id: string, isHold?: boolean, location: Box}[]};
  const d = sim.display.location;
  const cx = d.x + d.width / 2, cy = d.y + d.height / 2;
  const rows = Object.entries(LABELS).map(([id, label]) => {
    const key = sim.keys.find(k => k.id === id && !k.isHold);
    if (!key) throw Error(`${file} has no "${id}" key`);
    const dx = key.location.x + key.location.width / 2 - cx, dy = key.location.y + key.location.height / 2 - cy;
    const r = Math.hypot(dx, dy);
    return `[${JSON.stringify(label)}, ${(dx / r).toFixed(3)}, ${(dy / r).toFixed(3)}]`;
  });
  return `const BUTTONS = [${rows.join(", ")}];\nenum { BUTTON_START, BUTTON_UP, BUTTON_DOWN, BUTTON_BACK }\n`;
}

if (import.meta.main) console.log(await buttonsSource(resolve(import.meta.dir, "../manifest.xml")));
