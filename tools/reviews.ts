import { readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const mj = resolve(process.env.MJ ?? resolve(root, "../monkeyjump"), "src/cli.ts");
const args = process.argv.slice(2);
const at = args.indexOf("--build");
const build = resolve(root, at >= 0 ? args.splice(at, 2)[1]! : "bin");
const only = args;
const files = readdirSync(resolve(root, "test")).filter(f => /^review.*\.(mj|ts)$/.test(f) && (!only.length || only.some(o => f.includes(o)))).sort();

async function check(file: string) {
  const path = resolve(root, "test", file);
  const command = file.endsWith(".ts") ? ["bun", path, build] :
    ["bun", mj, "run", build + "/Polarity.prg", (await Bun.file(path).text()).trim().split("\n").join("; ")];
  const child = Bun.spawn(["perl", "-e", "alarm 600; exec @ARGV", ...command], {cwd: root, stdout: "pipe", stderr: "pipe"});
  const text = await new Response(child.stdout).text() + await new Response(child.stderr).text();
  return {file, ok: (await child.exited) === 0, text};
}

const failed: string[] = [];
const queue = [...files];
await Promise.all(Array.from({length: 4}, async () => {
  for (let file = queue.shift(); file; file = queue.shift()) {
    const r = await check(file);
    const last = r.text.trim().split("\n").filter(l => l.startsWith("mj:") || l.includes("FAIL") || l.includes("failed")).at(-1) ?? r.text.trim().split("\n").at(-1);
    console.log(r.ok ? "pass" : "FAIL", r.file.padEnd(22), r.ok ? "" : last);
    if (!r.ok) failed.push(r.file);
  }
}));
console.log(`${files.length - failed.length} of ${files.length} pass against ${build}`);
if (failed.length) process.exit(1);
