import { readFileSync } from "node:fs";
import { fail, read, session } from "./harness.ts";

const game = session();
type Clip = {kind: "clip", sym: number, fromMs: number, atUs: number};
function output() {
  return game.sim as unknown as {
    sounds: (Clip | {kind: "halt"})[];
    res: {audioFile(id: number): Uint8Array};
    audio: {playing: object | null};
  };
}
function run(script: string) {
  game.run(script);
  if (game.sim.crash) fail(JSON.stringify(game.sim.crash));
}
function clips() {
  return output().sounds.filter(s => s.kind === "clip");
}
function expectClip(name: string, count?: number) {
  const events = clips();
  const last = events.at(-1);
  if (!last) fail("Missing " + name);
  if (count !== undefined && events.length !== count) fail(`Expected ${count} plays through ${name}, got ${events.length}`);
  const file = readFileSync(import.meta.dir + "/../gen/resources/audio/" + name);
  if (!file.equals(output().res.audioFile(last.sym))) fail("Expected " + name);
  return last;
}

run("wait 3s");
if (clips().length) fail("Played before the speaker tap");
run("tap 233 39; wait 200ms");
const intro = expectClip("music_intro.ogg", 1);
if (read(game, "view.mode") !== 0 || Math.abs(intro.fromMs - 3000) > 200) fail("Intro did not join at 3s");
run("tap 233 39; wait 500ms");
if (output().audio.playing || clips().length !== 1) fail("Second tap did not mute");
run("tap 233 39; wait 100ms");
const resumed = expectClip("music_intro.ogg", 2);
const drift = (resumed.atUs - intro.atUs) / 1000 - (resumed.fromMs - intro.fromMs);
if (Math.abs(drift) > 80) fail(`Intro drifted by ${drift} ms`);
run("tap 233 233; wait 300ms; press enter; press down; wait 500ms");
expectClip("music_title.ogg", 3);

run("relaunch; wait 3s; tap 233 233; press enter; press down; wait 3s");
if (read(game, "view.mode") !== 7 || clips().length) fail("Ordinary taps or menu keys enabled sound after relaunch");
run("tap 233 39; wait 300ms");
expectClip("music_title.ogg", 1);
run("tap 233 356; tap 233 216; tap 54 216; wait 1s");
if (output().audio.playing || clips().length !== 1) fail("OFF allowed sound");
run("tap 233 216; wait 100ms");
expectClip("menu_select.wav", 2);
run("tap 233 216; wait 100ms; press back; wait 300ms");
expectClip("music_title.ogg", 3);
run("relaunch; wait 500ms");
if (clips().length) fail("MUSIC launched unmuted");
run("tap 233 39; wait 250ms");
expectClip("music_intro.ogg", 1);

run("press enter; wait 300ms; press enter; wait 300ms; press enter; wait 400ms");
expectClip("music_title.ogg", 2);
run("tap 66 136; wait 300ms; tap 246 39; wait 300ms");
if (output().audio.playing || read(game, "view.hero") !== 1) fail("Speaker and Kaiden selection overlap");
run("tap 66 136; wait 200ms");
expectClip("music_title.ogg", 3);
run("press enter; until view.mode == 4 8s; press back; until view.fight.phase == 1 6s; set view.fight.held true");
const kaiden = expectClip("music_kaiden.wav", 4);
run("press back; tap 233 298; wait 300ms; tap 233 114; wait 300ms");
const before = clips().length;
run("set view.fight.player.x -40; set view.fight.cpu.x 40; swipe left; wait 1600ms");
if ((read(game, "view.fight.cpu.life") as number) >= 1000) fail("The special missed");
if (clips().length !== before) fail("An ordinary hit interrupted Kaiden's theme in ALL");
run("set view.fight.player.meter 100; swipe down; wait 4s");
const after = clips().slice(before);
const score = expectClip("music_kaiden.wav");
if (!after.some(e => e.sym !== kaiden.sym) || score.fromMs < 1000) fail("A super did not interrupt and resume Kaiden's theme in ALL");
run("press back; tap 54 298; wait 300ms");
if (output().audio.playing || !read(game, "view.paused")) fail("Pause speaker failed to mute in place");
console.log("Silent launches, speaker toggle, film sync, Home, saved MUSIC and combat resume in ALL passed");
