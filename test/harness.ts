import { resolve } from "node:path";

const mj = resolve(process.env.MJ ?? resolve(import.meta.dir, "../../monkeyjump"), "src");
const {Session} = await import(mj + "/session.ts");
const {resolvePath} = await import(mj + "/sim/debug.ts");

export interface Screen { w: number, h: number, px: Uint32Array }
interface Sim { crash: unknown, screenshot(): Screen }
export interface Run { sim: Sim, run(script: string): unknown, step(step: string): unknown, start(): void }

// A build folder from tools/reviews.ts: Polarity.prg is the debug build, release/Polarity.prg the release one.
export function session(release = false) {
  const build = resolve(process.argv[2] ?? resolve(import.meta.dir, "../bin"));
  const s = new Session(build + (release ? "/release" : "") + "/Polarity.prg") as unknown as Run;
  s.start();
  return s;
}

export function read(s: Run, path: string): unknown {
  try { return resolvePath(s.sim, path); } catch { return undefined; }
}

export function fail(message: string): never {
  console.error("FAIL " + message);
  process.exit(1);
}

// While the returned switch is on, every new bitmap throws Graphics.OutOfGraphicsMemoryException, as a full graphics
// pool does on the watch (mj itself only warns).
export function poolSwitch(s: Run) {
  const sim = s.sim as unknown as {chargeGraphicsPool(b: object, n: number): boolean, vm: {throwException(path: string, msg: string): never}};
  const state = {full: false, refused: 0};
  const charge = sim.chargeGraphicsPool.bind(sim);
  sim.chargeGraphicsPool = (bitmap, bytes) => {
    if (state.full) {
      state.refused++;
      sim.vm.throwException("Toybox.Graphics.OutOfGraphicsMemoryException", "graphics pool full (test)");
    }
    return charge(bitmap, bytes);
  };
  return state;
}

export function changed(a: Uint32Array, b: Uint32Array, width: number, fromY = 0) {
  let n = 0;
  for (let k = fromY * width; k < a.length; k++) {
    const p = a[k]!, q = b[k]!;
    if (Math.max(Math.abs(((p >> 16) & 255) - ((q >> 16) & 255)), Math.abs(((p >> 8) & 255) - ((q >> 8) & 255)), Math.abs((p & 255) - (q & 255))) > 40) n++;
  }
  return n;
}
