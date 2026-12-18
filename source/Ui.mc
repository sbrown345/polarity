import Toybox.Graphics;
import Toybox.Lang;

const MENU_GOLD = 0xffdb91;
const GOLD_EDGE = 0xffdbb995;
const TEAL = 0x51ffe1;
const INK = 0x090924;
const HERO_TEXT = [0x51ffce, 0xff6f8a];
const HERO_NAMES = ["HANA", "KAIDEN"];

// The same condensed bold face the HUD's names are lettered in; system Roboto if the watch has no vector fonts.
enum { TEXT_XS, TEXT_S, TEXT_M, TEXT_L }
const TEXT_SIZES = [20, 26, 32, 38];
const TEXT_FALLBACK = [Graphics.FONT_XTINY, Graphics.FONT_XTINY, Graphics.FONT_TINY, Graphics.FONT_SMALL];
var uiFonts as Array = [null, null, null, null];

function uiFont(size) {
    var f = uiFonts[size];
    if (f == null) {
        if (Graphics has :getVectorFont) {
            f = Graphics.getVectorFont({:face => ["RobotoCondensedBold", "RobotoCondensedRegular"], :size => TEXT_SIZES[size]});
        }
        if (f == null) { f = TEXT_FALLBACK[size]; }
        uiFonts[size] = f;
    }
    return f;
}

function centered(dc as Graphics.Dc, x, y, size, color, text) {
    dc.setColor(color, -1);
    dc.drawText(x, y, uiFont(size), text, Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
}

// The HUD frame's shape: a band whose bottom edge is inset on both sides.
function plate(dc as Graphics.Dc, x, y, w, h, fill, edge) {
    var inset = h / 4;
    dc.setFill(fill);
    dc.fillPolygon([[x, y], [x + w, y], [x + w - inset, y + h], [x + inset, y + h]]);
    if (edge != null) {
        dc.setFill(edge);
        dc.fillRectangle(x, y, w, 2);
        dc.fillRectangle(x + inset, y + h - 2, w - 2 * inset, 2);
    }
}

enum { ARROW_RIGHT, ARROW_UP, ARROW_LEFT, ARROW_DOWN }

// The watch's fonts have no arrow glyphs.
function arrow(dc as Graphics.Dc, x, y, dir, length, thick) {
    var h = length / 2;
    var t = thick / 2;
    var head = thick * 2;
    var shape = [[-h, -t], [h - head, -t], [h - head, -head], [h, 0], [h - head, head], [h - head, t], [-h, t]];
    var points = [];
    for (var i = 0; i < shape.size(); i++) {
        var a = shape[i][0];
        var b = shape[i][1];
        points.add(dir == ARROW_RIGHT ? [x + a, y + b] : (dir == ARROW_LEFT ? [x - a, y + b] :
            (dir == ARROW_UP ? [x + b, y - a] : [x + b, y + a])));
    }
    dc.fillPolygon(points);
}

const ROW_H = 38;

function drawRows(dc as Graphics.Dc, labels as Array, selected, top, step, width) {
    for (var i = 0; i < labels.size(); i++) {
        var y = top + step * i;
        var on = i == selected;
        plate(dc, 233 - width / 2, y - ROW_H / 2, width, ROW_H, on ? 0xf0141030 : 0xb0090924, on ? GOLD_EDGE : null);
        if (on) {
            dc.setFill(GOLD_EDGE);
            dc.fillPolygon([[233 - width / 2 - 16, y], [233 - width / 2 - 9, y - 7], [233 - width / 2 - 2, y], [233 - width / 2 - 9, y + 7]]);
            dc.fillPolygon([[233 + width / 2 + 2, y], [233 + width / 2 + 9, y - 7], [233 + width / 2 + 16, y], [233 + width / 2 + 9, y + 7]]);
        }
        centered(dc, 233, y, TEXT_M, on ? TEAL : 0xe8e4f0, labels[i]);
    }
}

// The row under a tap, or -1.
function rowAt(x, y, top, step, count, width) {
    var first = top - step / 2;
    if (y < first || y >= first + step * count || (x - 233).abs() > width / 2 + 20) { return -1; }
    return (y - first) / step;
}
