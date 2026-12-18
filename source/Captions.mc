import Toybox.Graphics;
import Toybox.Lang;

enum { VOICE = 2, SCENE }
const SPEAKERS = ["HANA", "KAIDEN"];
const INKS = [0xff7dffd9, 0xffff6f8a, 0xffffdc8f, 0xffd8d0ff];

// Words a line shouldn't end on, padded so a search for " word " matches whole words.
const STOP_WORDS = " a an the of to and or but nor in on at by for from with as into than that my your his her its our their is was be i we you he she it ";
const PHRASE_ENDS = ",;:.!?";

// Wraps into the fewest lines that fit, as even as they will go: the narrowest width that still needs no more
// lines wins. A line breaks after phrase punctuation once it is three quarters full, and never ends on a short
// function word.
function wrapText(dc as Graphics.Dc, text as String, font, width) as String {
    var words = [] as Array<String>;
    var rest = text;
    while (rest.length() > 0) {
        var space = rest.find(" ");
        var word = space == null ? rest : rest.substring(0, space);
        rest = space == null ? "" : rest.substring(space + 1, rest.length());
        if (word.length() > 0) { words.add(word); }
    }
    var n = words.size();
    if (n == 0) { return ""; }
    var widths = new [n];
    var kinds = new [n];
    var total = 0;
    for (var i = 0; i < n; i++) {
        var w = words[i];
        widths[i] = dc.getTextWidthInPixels(w, font);
        total += widths[i];
        var tail = w.substring(w.length() - 1, w.length());
        kinds[i] = PHRASE_ENDS.find(tail) != null ? 1 : (STOP_WORDS.find(" " + w.toLower() + " ") != null ? 2 : 0);
    }
    var gap = dc.getTextWidthInPixels(" ", font);
    total += gap * (n - 1);
    if (total <= width) { return text; }
    var lines = wrapLines(widths, kinds, gap, width, null);
    var lo = total / lines;
    var hi = width;
    while (hi - lo > 3) {
        var mid = (lo + hi) / 2;
        if (wrapLines(widths, kinds, gap, mid, null) <= lines) { hi = mid; } else { lo = mid; }
    }
    var breaks = new [n];
    wrapLines(widths, kinds, gap, hi, breaks);
    var out = words[0];
    for (var i = 1; i < n; i++) { out += (breaks[i] == true ? "\n" : " ") + words[i]; }
    return out;
}

// Line count at this width; marks breaks[i] when word i starts a line.
function wrapLines(widths as Array, kinds as Array, gap, width, breaks as Array or Null) {
    var n = widths.size();
    var count = 1;
    var line = widths[0];
    var first = 0;
    for (var i = 1; i < n; i++) {
        var w = widths[i];
        var brk = line + gap + w > width || (kinds[i - 1] == 1 && line * 4 >= width * 3);
        if (brk && kinds[i - 1] == 2 && i - 1 > first && line + gap + w > width) {
            i--;
            w = widths[i];
        }
        if (brk) {
            count++;
            first = i;
            line = w;
            if (breaks != null) { breaks[i] = true; }
        } else {
            line += gap + w;
        }
    }
    return count;
}

// One caption at a time from a list of [speaker, text] rows. Each row waits for a
// press or for its reading time, whichever comes first.
class Captions {
    var lines as Array<Array>;
    var index = 0;
    var start = 0;
    var wrapped = null;
    var textHeight = 0;
    var hold;
    var title = null;
    var bottom = 466;

    function initialize(list as Array, now, holdMs) {
        lines = list;
        start = now;
        hold = holdMs;
    }

    function done() {
        return index >= lines.size();
    }

    function speaker() {
        return done() ? VOICE : lines[index][0];
    }

    function advance(now) {
        index++;
        start = now;
        wrapped = null;
    }

    function tick(now) {
        if (!done() && now - start > hold + (lines[index][1] as String).length() * 48) { advance(now); }
    }

    function draw(dc as Graphics.Dc, y, width, now) {
        if (done()) { return; }
        var who = lines[index][0];
        if (wrapped == null) {
            wrapped = wrapText(dc, lines[index][1], Graphics.FONT_XTINY, width);
            textHeight = dc.getTextDimensions(wrapped, Graphics.FONT_XTINY)[1];
        }
        var head = who < 2 || title != null ? 22 : 8;
        var height = head + 14 + textHeight;
        if (y - 10 + height > bottom) { y = bottom - height + 10; }
        dc.setFill(0xd0040310);
        dc.fillRectangle(0, y - 10, 466, height);
        dc.setFill(who < 2 ? INKS[who] : 0x60ffdc8f);
        dc.fillRectangle(233 - width / 2, y - 10, width, 2);
        if (who < 2) {
            dc.setColor(INKS[who], -1);
            dc.drawText(who == HANA ? 233 - width / 2 : 233 + width / 2, y - 6, Graphics.FONT_XTINY, SPEAKERS[who],
                who == HANA ? Graphics.TEXT_JUSTIFY_LEFT : Graphics.TEXT_JUSTIFY_RIGHT);
        } else if (title != null) {
            dc.setColor(INKS[SCENE], -1);
            dc.drawText(233, y - 6, Graphics.FONT_XTINY, title, Graphics.TEXT_JUSTIFY_CENTER);
        }
        dc.setColor(now - start < 90 ? 0x808080 : (who < 2 ? 0xffffff : INKS[who]), -1);
        dc.drawText(233, y + head, Graphics.FONT_XTINY, wrapped, Graphics.TEXT_JUSTIFY_CENTER);
    }
}
