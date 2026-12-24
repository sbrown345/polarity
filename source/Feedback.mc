import Toybox.Application;
import Toybox.Attention;
import Toybox.Audio;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;

enum { SOUND_OFF, SOUND_EFFECTS, SOUND_MUSIC, SOUND_ALL }
const SOUND_NAMES = ["OFF", "EFFECTS", "MUSIC", "ALL"];
const MUSIC_PLAYING = -2;
const NEVER = 0x7fffffff;
const PLAY_TAIL_MS = 60;
// A frame's onUpdate work that still lands at 40 fps on the fenix 9 Pro: its frame floor less framePresent, with a
// margin for the work after the check. Work that can wait a frame (the air clip, cutting an effect strip, redrawing
// the HUD's cached bars) runs only while the frame has room for its cost, and at the latest after its wait limit, one
// such job a frame.
const FRAME_WORK_MS = 16;
const FRAME_WAITS = 2;
const PLAY_COST_MS = 3;
// Stay within the silent padding so the next play gets Audio.play.cutIn on the fenix 9 Pro.
const AIR_LEAD_MS = 100;

var jobIn = -1;

function frameTakes(start, cost, waited, limit) {
    if (System.getTimer() - start + cost <= FRAME_WORK_MS || (waited >= limit && jobIn != start)) {
        jobIn = start;
        return true;
    }
    return false;
}

// A copy in a buffer draws about 4.5x faster than the resource. Null when the graphics pool is full, and callers skip the drawing.
function warmBitmap(id) {
    try {
        var bitmap = Application.loadResource(id);
        var copy = Graphics.createBufferedBitmap({:width => bitmap.getWidth(), :height => bitmap.getHeight()}).get();
        copy.getDc().drawBitmap(0, 0, bitmap);
        return copy;
    } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
        return null;
    }
}

enum { VIBE_JAB, VIBE_KICK, VIBE_HEAVY, VIBE_BLOCK, VIBE_HEART, VIBE_LOTUS, VIBE_VEIL, VIBE_LANCE,
       VIBE_SIGIL, VIBE_ABYSS, VIBE_IRON, VIBE_CHARGE, VIBE_BLOOM, VIBE_CROWN, VIBE_DAWN, VIBE_MALDEK,
       VIBE_KO, VIBE_ROUND, VIBE_FIGHT, VIBE_METER, VIBE_MENU, VIBE_KNOCK }

// [strength %, ms] pairs; a strength of 0 is a rest.
const VIBES = [
    [35, 30], [60, 45], [100, 90], [25, 40],
    [45, 45, 0, 40, 90, 70],
    [30, 35, 55, 35, 80, 35, 100, 70],
    [20, 20, 0, 30, 20, 20],
    [100, 35, 0, 25, 60, 60],
    [40, 50, 0, 30, 70, 50, 0, 25, 100, 60],
    [60, 25, 0, 70, 30, 25],
    [80, 60],
    [20, 60, 40, 60, 60, 60, 80, 60],
    [70, 70, 0, 40, 100, 90, 0, 40, 100, 260],
    [100, 60, 0, 30, 100, 60, 0, 30, 100, 60, 0, 80, 100, 300],
    [40, 120, 70, 120, 100, 500],
    [100, 140, 0, 50, 100, 140, 0, 50, 100, 600],
    [100, 220, 0, 120, 100, 500],
    [50, 50], [100, 80], [30, 30, 0, 40, 30, 30], [20, 20], [70, 40]
];

// Most important first: one update plays one sound and one vibration, so a KO isn't replaced by the meter chime it fills.
// In ALL, only the sounds down to SFX_CROWN stop the fight music, and in the epilogue the knocks, which use SFX_BLOCK.
const SOUND_ORDER = [SFX_KO_BOOM, SFX_CALL_KO, SFX_CALL_PERFECT, SFX_CALL_HANA_WINS, SFX_CALL_KAIDEN_WINS, SFX_CUT_IN,
    SFX_SUPER_CHARGE, SFX_CALL_FINAL_ROUND, SFX_CALL_ROUND_TWO, SFX_CALL_ROUND_ONE, SFX_CALL_FIGHT, SFX_ROUND_FIGHT,
    SFX_ROUND_OPEN, SFX_LOGOS_BLOOM, SFX_CROWN, SFX_HEART_IMPACT, SFX_LANCE_IMPACT, SFX_HIT_HEAVY, SFX_HIT_MEDIUM,
    SFX_HIT_LIGHT, SFX_BLOCK, SFX_METER_FULL, SFX_HEART_CAST, SFX_LANCE_CAST, SFX_RISING_LOTUS, SFX_GRAVITY_SIGIL,
    SFX_IRON_WILL, SFX_VEIL_STEP, SFX_ABYSS_STEP, SFX_WHIFF_HEAVY, SFX_WHIFF_LIGHT, SFX_TICK, SFX_DASH, SFX_JUMP,
    SFX_LAND, SFX_MENU_SELECT, SFX_MENU_BACK, SFX_MENU_MOVE, SFX_AIR];
const VIBE_ORDER = [VIBE_KO, VIBE_MALDEK, VIBE_DAWN, VIBE_CROWN, VIBE_BLOOM, VIBE_CHARGE, VIBE_ROUND, VIBE_FIGHT,
    VIBE_HEAVY, VIBE_LANCE, VIBE_HEART, VIBE_SIGIL, VIBE_LOTUS, VIBE_IRON, VIBE_KICK, VIBE_BLOCK, VIBE_JAB,
    VIBE_METER, VIBE_ABYSS, VIBE_VEIL, VIBE_KNOCK, VIBE_MENU];

class Feedback {
    var clips as Array = [];
    var patterns as Array = [];
    var soundRank as Array = new [SOUNDS.size()];
    var vibeRank as Array = new [VIBES.size()];
    var sound as Number = SOUND_ALL;
    var enabled = false;
    var track as Number = -1;
    var music as Audio.AudioResource or Null;
    var musicAt as Number = 0;
    var vibration = true;
    var last = -1;
    var until = 0;
    var wakeAt = NEVER;
    var asked = -1;
    var buzzing = -1;
    var pending = false;
    var waited = 0;
    var ready = false;
    var counts as Array = new [SOUNDS.size()];

    function initialize() {
        for (var i = 0; i < counts.size(); i++) { counts[i] = 0; }
        for (var i = 0; i < SOUND_ORDER.size(); i++) { soundRank[SOUND_ORDER[i]] = i; }
        for (var i = 0; i < VIBE_ORDER.size(); i++) { vibeRank[VIBE_ORDER[i]] = i; }
        var saved = Application.Storage.getValue("sound");
        if (saved == false) { sound = SOUND_OFF; }
        else if (saved instanceof Number && saved >= SOUND_OFF && saved <= SOUND_ALL) { sound = saved; }
        vibration = Application.Storage.getValue("vibration") != false;
        for (var i = 0; i < VIBES.size(); i++) {
            var steps = VIBES[i];
            var pattern = [];
            for (var j = 0; j < steps.size(); j += 2) { pattern.add(new Attention.VibeProfile(steps[j], steps[j + 1])); }
            patterns.add(pattern);
        }
    }

    function loadNext() {
        clips.add(Application.loadResource(SOUNDS[clips.size()]));
        ready = clips.size() == SOUNDS.size();
    }

    function selectMusic(id as Number, now as Number) as Void {
        if (id == track) { return; }
        if ((sound & SOUND_MUSIC) != 0) { silence(); }
        track = id;
        music = null;
        musicAt = id == MUSIC_INTRO ? now : -1;
    }

    function play(id, now) {
        if (!enabled || (sound & SOUND_EFFECTS) == 0 || id >= clips.size()) { return; }
        if (sound == SOUND_ALL && (track == MUSIC_INTRO || track == MUSIC_TITLE ||
            (soundRank[id] > soundRank[SFX_CROWN] && (id != SFX_BLOCK || track != MUSIC_ENDING)))) { return; }
        if (id == SFX_METER_FULL && last >= 0 && now < until - SOUND_PAD_MS && soundRank[last] < soundRank[id]) { return; }
        if (asked < 0 || soundRank[id] < soundRank[asked]) {
            asked = id;
            pending = true;
        }
    }

    function flush(now as Number, start as Number) as Void {
        if (buzzing >= 0) {
            if (vibration) { Attention.vibrate(patterns[buzzing]); }
            buzzing = -1;
        }
        pending = false;
        var id = asked;
        if (id < 0) {
            if (now < wakeAt || !enabled || sound == SOUND_OFF) { return; }
            if (last >= 0 && !frameTakes(start, PLAY_COST_MS, waited, FRAME_WAITS)) {
                waited++;
                return;
            }
            waited = 0;
            wakeAt = NEVER;
            if ((sound & SOUND_MUSIC) != 0 && playMusic()) { return; }
            if ((sound & SOUND_EFFECTS) == 0) { return; }
            id = SFX_AIR;
        }
        asked = -1;
        waited = 0;
        // A replay stops the current clip on the fenix 9 Pro (facts.audioReplayStops).
        if (last == id && now < until + PLAY_TAIL_MS) { Audio.Output.stop(); }
        Audio.Output.play(clips[id], 0);
        counts[id]++;
        if (DIAGNOSTICS && counts[id] <= 2 && id != SFX_AIR) {
            var st = -1;
            try { st = Audio.Output.getState(); } catch (e) { st = -2; }
            System.println("#S id=" + id + " t=" + now + " ast=" + st);
        }
        last = id;
        until = System.getTimer() + SOUND_MS[id];
        wakeAt = until - AIR_LEAD_MS;
    }

    // getPosition() reads zero on the fenix 9 Pro. Keep the beat running through effects.
    function playMusic() as Boolean {
        if (music == null) { music = Application.loadResource(MUSIC[track]) as Audio.AudioResource; }
        var duration = MUSIC_MS[track];
        var offset = musicAt < 0 ? 0 : System.getTimer() - musicAt;
        if (offset >= duration) {
            if (track == MUSIC_INTRO || track == MUSIC_ENDING) { return false; }
            offset %= duration;
        }
        if (last == MUSIC_PLAYING && offset == 0) { Audio.Output.stop(); }
        Audio.Output.play(music, offset);
        musicAt = System.getTimer() - offset;
        last = MUSIC_PLAYING;
        wakeAt = musicAt + duration;
        return true;
    }

    function silence() {
        if (last != -1) { Audio.Output.stop(); }
        last = -1;
        asked = -1;
        pending = buzzing >= 0;
        wakeAt = enabled && sound != SOUND_OFF ? 0 : NEVER;
    }

    function speaker() as Void {
        if (sound == SOUND_OFF) { return; }
        enabled = !enabled;
        silence();
    }

    function buzz(id) {
        if (buzzing < 0 || vibeRank[id] < vibeRank[buzzing]) {
            buzzing = id;
            pending = true;
        }
    }

    function toggle(audio as Boolean) {
        if (audio) {
            sound = (sound + 1) % SOUND_NAMES.size();
            Application.Storage.setValue("sound", sound);
            silence();
        } else {
            vibration = !vibration;
            Application.Storage.setValue("vibration", vibration);
        }
    }
}
