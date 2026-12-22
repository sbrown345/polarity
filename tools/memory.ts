import { resolve } from "node:path";

// The watch has proven about 2.1 MB of graphics pool (MJ Probe's twenty 233x233 buffers), so the game keeps under 2,000,000 bytes.
export const POOL_LIMIT = 2_000_000;

const MODES = ["intro", "title", "select", "versus", "battle", "result", "epilogue", "menu", "how to play", "settings"];
const PHASES = ["call", "live", "cut-in", "round end", "result", "talk"];

type Value = unknown;
interface Sim {
  crash: unknown;
  chargeGraphicsPool(bitmap: object, bytes: number): boolean;
  graphicsPoolLive(): number;
  walk(by: undefined, extraRoots: object[]): {pool: number};
}

// Graphics-pool peak per screen over one script: every load is attributed to the screen showing when it happened.
export async function screenPeaks(prg: string, script: string) {
  const mj = resolve(process.env.MJ ?? resolve(import.meta.dir, "../../monkeyjump"), "src");
  const {Session} = await import(mj + "/session.ts");
  const {resolvePath} = await import(mj + "/sim/debug.ts");
  const s = new Session(prg);
  const peaks: Record<string, number> = {};
  const pauseLabel = (sim: Sim) => resolvePath(sim, "view.guide") == null ? "pause" : "pause how to play";
  const watch = (sim: Sim) => {
    const read = (path: string) => { try { return resolvePath(sim, path) as Value; } catch { return null; } };
    const charge = sim.chargeGraphicsPool.bind(sim);
    sim.chargeGraphicsPool = (bitmap, bytes) => {
      const fits = charge(bitmap, bytes);
      const mode = read("view.mode");
      const phase = mode === 4 ? read("view.fight.phase") as number : -1;
      const pState = mode === 4 ? read("view.fight.player.state") as number : -1;
      const cState = mode === 4 ? read("view.fight.cpu.state") as number : -1;
      const dual = (pState === 5 || pState === 6) && (cState === 5 || cState === 6);
      const label = read("view.paused") === true ? pauseLabel(sim) :
        mode === 4 ? (dual && phase === 2 ? "battle counter cut-in" : "battle " + PHASES[phase]) : MODES[mode as number] ?? "start";
      const live = sim.walk(undefined, [bitmap]).pool;
      if (live > (peaks[label] ?? 0)) peaks[label] = live;
      return fits;
    };
  };
  watch(s.sim as unknown as Sim);
  // A relaunch step starts a fresh simulator through Session's private newSim.
  const session = s as unknown as {newSim(): Sim};
  const fresh = session.newSim.bind(s);
  session.newSim = () => { const sim = fresh(); watch(sim); return sim; };
  s.start();
  for (const step of script.split(";").map(step => step.trim())) {
    if (!step || step.startsWith("shot ")) continue;
    s.run(step);
    if (s.sim.crash) break;
    // Paused cards draw directly and can retain a whole fight without triggering a bitmap load.
    if (resolvePath(s.sim, "view.paused") === true) {
      const label = pauseLabel(s.sim);
      peaks[label] = Math.max(peaks[label] ?? 0, s.sim.graphicsPoolLive());
    }
  }
  const crash = (s.sim as unknown as Sim).crash;
  if (crash) throw Error("crashed: " + JSON.stringify(crash));
  return peaks;
}

if (import.meta.main) {
  const [prg, file] = process.argv.slice(2);
  if (!prg || !file) throw Error("usage: bun tools/memory.ts <prg> <script.mj>");
  const script = (await Bun.file(file).text()).trim().split("\n").join("; ");
  console.log(JSON.stringify(await screenPeaks(resolve(prg), script)));
}
