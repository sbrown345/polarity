(:debug)
const DIAGNOSTICS = true;
(:release)
const DIAGNOSTICS = false;

var gRefused = 0;

// Debug-build log for the watch: frame times, refused bitmaps and the audio output, every 2 s.
class FrameLog {
    var last = 0;
    var at = 0;
    var n = 0;
    var sum = 0;
    var max = 0;

    function tick(now, mode, paused, sound) {
        if (last > 0) {
            var dt = now - last;
            n++;
            sum += dt;
            if (dt > max) { max = dt; }
        }
        last = now;
        if (now - at < 2000) { return; }
        at = now;
        var st = -1;
        try { st = Toybox.Audio.Output.getState(); } catch (e) { st = -2; }
        System.println("#F t=" + now + " m=" + mode + (paused ? "p" : "") + " n=" + n + " avg=" + (n > 0 ? sum / n : 0) + " max=" + max + " ref=" + $.gRefused + " ast=" + st + " snd=" + sound);
        n = 0;
        sum = 0;
        max = 0;
    }
}
