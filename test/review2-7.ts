import { fail, read, session } from "./harness.ts";

// Every epilogue caption, for both heroes, drawn by two sessions: one draws the caption, the other the same frame with
// its text blanked. Where the frames differ is the text, and there the blank frame must show the dark panel, not the
// painting. The painting pans with System.getTimer(), and the blank session's clock runs a fraction of a millisecond
// apart, so its pan is shifted to match and retried 1 ms either way; a misaligned pan only adds differences, so the
// smallest count is the text.
const shown = session(), blank = session();
const clock = (s: typeof shown) => (s.sim as unknown as {nowMs(): number}).nowMs();
const change = (a: number, b: number) => Math.max(...[16, 8, 0].map(shift => Math.abs(((a >> shift) & 255) - ((b >> shift) & 255))));
const max = (p: number) => Math.max((p >> 16) & 255, (p >> 8) & 255, p & 255);
for (const hero of [0, 1]) {
  for (const s of [shown, blank]) s.run(`wait 1s; set view.hero ${hero}; call view.startEpilogue 0; set view.captions.hold 999999; wait 200ms`);
  const count = (read(shown, "view.captions.lines") as unknown[]).length;
  for (let i = 0; i < count; i++) {
    for (const s of [shown, blank]) s.run(`set view.captions.index ${i}; set view.captions.wrapped null; frames 1`);
    const at = clock(shown), since = read(shown, "view.since") as number;
    shown.run(`frames 1`);
    const a = shown.sim.screenshot().px;
    blank.run(`set view.captions.wrapped " "`);
    let off = Infinity;
    for (const shift of [0, -1, 1]) {
      blank.run(`set view.since ${since + Math.round(clock(blank) - at) + shift}; frames 1`);
      const b = blank.sim.screenshot().px;
      let n = 0;
      for (let k = 0; k < a.length; k++) if (change(a[k]!, b[k]!) > 60 && max(b[k]!) > 70) n++;
      off = Math.min(off, n);
      if (off === 0) break;
    }
    if (off > 0) fail(`hero ${hero} caption ${i}: ${off} text pixels lie on the painting, outside the panel`);
  }
  console.log(`hero ${hero}: ${count} captions, every text pixel on the panel`);
}
for (const s of [shown, blank]) if (s.sim.crash) fail("crashed: " + JSON.stringify(s.sim.crash));
