import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;

// Indexed by Fighter state, JAB through HOP.
const MOVE_LABELS = [
    ["Jab", "Kick", "Heavy", "Heart Ray", "Rising Lotus", "Logos Bloom", "Harvest Dawn", "", "Walk", "Step back", "Guard", "Veil Step", "Hop"],
    ["Jab", "Kick", "Iron Will", "Orion Lance", "Gravity Sigil", "Crown of Separation", "Maldek's Fall", "", "Walk", "Step back", "Guard", "Abyss Step", "Hop"]
];

function moveLabel(hero, move) {
    return MOVE_LABELS[hero][move];
}

enum { CARD_BUTTONS, CARD_TOUCH, CARD_SWIPES, CARD_METER, CARD_PAUSE }
const CARDS = 5;
const CARD_TITLES = ["BUTTONS", "TOUCH", "SWIPES", "METER", "PAUSE"];
const BUTTON_ACTIONS = ["Jab", "Walk", "Guard", "Pause"];
const WATCH_Y = 246;
const WATCH_R = 58;
// The touch card's face, scaled from the fight's tap zones in PolarityDelegate.onTap.
const ZONE_R = 118;
const ZONE_Y = 246;
const TAP_SPLIT_X = 194;
const TAP_SPLIT_Y = 290;

class Guide {
    var page = 0;
    var slide = 0;
    var card = null;
    var old = null;
    var drawn = -1;
    var since = 0;
    var art = null;

    function initialize(title, now) {
        art = title;
        since = now;
    }

    // False when the turn leaves the cards.
    function turn(delta, now) {
        var next = page + delta;
        if (next < 0 || next >= CARDS) { return false; }
        page = next;
        slide = delta > 0 ? 466 : -466;
        since = now;
        return true;
    }

    function draw(dc as Graphics.Dc, now) {
        if (drawn != page) {
            old = slide != 0 ? card : null;
            card = null;
            // A paused fight keeps its bitmaps and leaves no room for the title menu's sliding card buffers.
            if (art != null) { card = render(page); }
            drawn = page;
        }
        if (card == null) {
            slide = 0;
            old = null;
            paint(dc, page);
            animate(dc, page, 233, now - since);
            return;
        }
        if (slide != 0) {
            slide = slide * 3 / 5;
            if (slide.abs() < 6) {
                slide = 0;
                old = null;
            }
        }
        if (old != null) { dc.drawBitmap(slide - (slide > 0 ? 466 : -466), 0, old); }
        dc.drawBitmap(slide, 0, card);
        animate(dc, page, 233 + slide, now - since);
    }

    function render(index) {
        var b;
        try {
            b = Graphics.createBufferedBitmap({:width => 466, :height => 466}).get();
        } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
            return null;
        }
        paint(b.getDc(), index);
        return b;
    }

    function paint(d as Graphics.Dc, index) {
        d.setColor(0xffffff, INK);
        d.clear();
        if (art != null) {
            d.drawBitmap(0, 0, art);
            d.setFill(0xe6050414);
            d.fillRectangle(0, 0, 466, 466);
        }
        d.setPenWidth(2);
        d.setColor(0x6a5d45, -1);
        d.drawCircle(233, 233, 229);
        centered(d, 233, 58, TEXT_L, MENU_GOLD, CARD_TITLES[index]);
        for (var i = 0; i < CARDS; i++) {
            d.setFill(i == index ? 0xffffd98a : 0xff4a4258);
            d.fillCircle(233 + (i - 2) * 18, 438, i == index ? 5 : 4);
        }
        if (index == CARD_BUTTONS) { buttonsCard(d); }
        else if (index == CARD_TOUCH) { touchCard(d); }
        else if (index == CARD_SWIPES) { swipesCard(d); }
        else if (index == CARD_METER) { meterCard(d); }
        else { pauseCard(d); }
        d.setPenWidth(1);
    }

    function watch(d as Graphics.Dc, lit) {
        d.setFill(0xff141030);
        d.fillCircle(233, WATCH_Y, WATCH_R);
        d.setPenWidth(5);
        d.setColor(0x8d7a5c, -1);
        d.drawCircle(233, WATCH_Y, WATCH_R);
        d.setFill(0xff6a5d45);
        d.fillPolygon([[233, WATCH_Y - 24], [259, WATCH_Y + 18], [207, WATCH_Y + 18]]);
        d.setFill(0xffffd98a);
        d.fillPolygon([[233, WATCH_Y - 24], [241, WATCH_Y + 18], [225, WATCH_Y + 18]]);
        d.setPenWidth(2);
        for (var i = 0; i < BUTTONS.size(); i++) {
            var b = BUTTONS[i];
            d.setFill(lit < 0 || i == lit ? 0xffffd98a : 0xff6a5d45);
            d.fillCircle(233 + b[1] * (WATCH_R + 7), WATCH_Y + b[2] * (WATCH_R + 7), 7);
        }
    }

    // Each button's label sits on the ray from the screen's centre to where that button is on the case.
    function buttonsCard(d as Graphics.Dc) {
        watch(d, -1);
        for (var i = 0; i < BUTTONS.size(); i++) {
            var b = BUTTONS[i];
            var ux = b[1];
            var uy = b[2];
            d.setColor(0x8d7a5c, -1);
            d.drawLine(233 + ux * (WATCH_R + 16), WATCH_Y + uy * (WATCH_R + 16), 233 + ux * 118, 233 + uy * 118);
            d.setFill(0xffffd98a);
            d.fillCircle(233 + ux * 233, 233 + uy * 233, 12);
            var lx = 233 + ux * 160;
            var ly = 233 + uy * 160;
            centered(d, lx, ly - 15, TEXT_S, MENU_GOLD, b[0]);
            centered(d, lx, ly + 14, TEXT_S, 0xffffff, BUTTON_ACTIONS[i]);
        }
        centered(d, 233, 376, TEXT_XS, 0xbfb6c8, "Hold UP to keep walking");
        centered(d, 233, 402, TEXT_XS, 0xbfb6c8, "START while walking: Kick");
    }

    function touchCard(d as Graphics.Dc) {
        var k = ZONE_R / 233.0;
        var sx = (233 + (TAP_SPLIT_X - 233) * k).toNumber();
        var sy = (ZONE_Y + (TAP_SPLIT_Y - 233) * k).toNumber();
        var top = ZONE_Y - ZONE_R;
        d.setClip(0, 0, sx, 466);
        d.setFill(0xff12403c);
        d.fillCircle(233, ZONE_Y, ZONE_R);
        d.setClip(sx, 0, 466 - sx, sy);
        d.setFill(0xff40241c);
        d.fillCircle(233, ZONE_Y, ZONE_R);
        d.setClip(sx, sy, 466 - sx, 466 - sy);
        d.setFill(0xff3a1a2c);
        d.fillCircle(233, ZONE_Y, ZONE_R);
        d.clearClip();
        d.setFill(GOLD_EDGE);
        var dy = Math.sqrt(ZONE_R * ZONE_R - (sx - 233) * (sx - 233)).toNumber();
        d.fillRectangle(sx - 1, ZONE_Y - dy, 3, 2 * dy);
        var dx = Math.sqrt(ZONE_R * ZONE_R - (sy - ZONE_Y) * (sy - ZONE_Y)).toNumber();
        d.fillRectangle(sx, sy - 1, 233 + dx - sx, 3);
        d.setPenWidth(3);
        d.setColor(0x8d7a5c, -1);
        d.drawCircle(233, ZONE_Y, ZONE_R);
        centered(d, (233 - ZONE_R + sx) / 2 + 4, ZONE_Y - 14, TEXT_M, 0x51ffce, "HOP");
        centered(d, (233 - ZONE_R + sx) / 2 + 4, ZONE_Y + 16, TEXT_XS, 0xffffff, "over lows");
        centered(d, (sx + 233 + ZONE_R) / 2, (top + sy) / 2 + 22, TEXT_M, 0xffffb36b, "HEAVY");
        centered(d, (sx + 233 + ZONE_R) / 2, (sy + ZONE_Y + ZONE_R) / 2 - 12, TEXT_M, 0xffff6f8a, "KICK");
        centered(d, 233, 394, TEXT_XS, 0xbfb6c8, "Tap left or right");
    }

    function swipesCard(d as Graphics.Dc) {
        d.setColor(0x51ffce, -1);
        d.drawText(225, 94, uiFont(TEXT_XS), "HANA", Graphics.TEXT_JUSTIFY_RIGHT | Graphics.TEXT_JUSTIFY_VCENTER);
        d.setColor(0xff6f8a, -1);
        d.drawText(241, 94, uiFont(TEXT_XS), "KAIDEN", Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);
        d.setFill(0xff8d7a5c);
        d.fillCircle(233, 246, 9);
        names(d, 233, 142, ANTIAIR);
        names(d, 96, 246, SPECIAL);
        names(d, 370, 246, DASH);
        centered(d, 233, 332, TEXT_XS, MENU_GOLD, "FULL METER");
        names(d, 233, 372, SUPER);
    }

    function names(d as Graphics.Dc, x, y, move) {
        centered(d, x, y - 14, TEXT_S, HERO_TEXT[HANA], moveLabel(HANA, move));
        centered(d, x, y + 14, TEXT_S, HERO_TEXT[KAIDEN], moveLabel(KAIDEN, move));
    }

    function meterCard(d as Graphics.Dc) {
        centered(d, 233, 106, TEXT_XS, 0xbfb6c8, "Hits and blocks charge it");
        d.setFill(0xff403349);
        d.fillRectangle(113, 132, 240, 16);
        d.setFill(0xff2a2236);
        d.fillRectangle(113, 154, 240, 7);
        centered(d, 233, 200, TEXT_L, MENU_GOLD, "SUPER");
        centered(d, 233, 234, TEXT_S, 0xffffff, "Full meter, swipe down");
        centered(d, 233, 288, TEXT_L, 0xffffb347, "ULTIMATE");
        centered(d, 233, 322, TEXT_S, 0xffffff, "Same, at 30% life or less");
        d.setColor(0x51ffce, -1);
        d.drawText(225, 362, uiFont(TEXT_XS), moveLabel(HANA, ULTIMATE), Graphics.TEXT_JUSTIFY_RIGHT | Graphics.TEXT_JUSTIFY_VCENTER);
        d.setColor(0xff6f8a, -1);
        d.drawText(241, 362, uiFont(TEXT_XS), moveLabel(KAIDEN, ULTIMATE), Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);
        centered(d, 233, 394, TEXT_XS, 0xbfb6c8, "Your life flashes when it's ready");
    }

    function pauseCard(d as Graphics.Dc) {
        watch(d, BUTTON_BACK);
        var b = BUTTONS[BUTTON_BACK];
        d.setFill(0xffffd98a);
        d.fillCircle(233 + b[1] * 233, 233 + b[2] * 233, 12);
        centered(d, 233, 118, TEXT_S, 0xffffff, "BACK pauses, even mid-super");
        centered(d, 233, 150, TEXT_XS, 0xbfb6c8, "MOVES there lists your fighter's moves");
        centered(d, 233, 346, TEXT_S, 0xffffff, "Win two rounds per chapter");
        centered(d, 233, 394, TEXT_XS, MENU_GOLD, "START to finish");
    }

    function animate(dc as Graphics.Dc, index, cx, t) {
        var dx = cx - 233;
        if (index == CARD_BUTTONS) {
            var b = BUTTONS[(t / 900) % BUTTONS.size()];
            ring(dc, cx + b[1] * 226, 233 + b[2] * 226, t % 900);
        } else if (index == CARD_TOUCH) {
            var zone = (t / 1100) % 3;
            var k = ZONE_R / 233.0;
            var sx = 233 + (TAP_SPLIT_X - 233) * k;
            var sy = ZONE_Y + (TAP_SPLIT_Y - 233) * k;
            var x = zone == 0 ? (233 - ZONE_R + sx) / 2 + 4 : (sx + 233 + ZONE_R) / 2;
            var y = zone == 0 ? ZONE_Y + 56 : (zone == 1 ? ZONE_Y - ZONE_R + 44 : (sy + ZONE_Y + ZONE_R) / 2 + 20);
            tap(dc, dx + x, y, t % 1100);
        } else if (index == CARD_SWIPES) {
            var u = (t % 1000) * 20 / 1000;
            dc.setFill(0xffffd98a);
            arrow(dc, cx, 212 - u, ARROW_UP, 30, 6);
            arrow(dc, cx - 38 - u, 246, ARROW_LEFT, 30, 6);
            arrow(dc, cx + 38 + u, 246, ARROW_RIGHT, 30, 6);
            arrow(dc, cx, 278 + u, ARROW_DOWN, 30, 6);
        } else if (index == CARD_METER) {
            // The meter fills and flashes (super ready), then life drops to 30% and blinks (ultimate ready).
            var cycle = t % 5000;
            var fill = cycle < 1800 ? cycle * 240 / 1800 : 240;
            var low = cycle >= 3200;
            dc.setFill(low && (cycle / 200) % 2 == 0 ? 0xfffefefe : 0xff51ffce);
            dc.fillRectangle(cx - 120, 132, low ? 72 : 240, 16);
            dc.setFill(cycle >= 1800 ? ((cycle / 120) % 2 == 0 ? 0xfffefefe : 0xffffd65c) : 0xff51ffce);
            dc.fillRectangle(cx - 120, 154, fill, 7);
            if (cycle >= 1800) {
                dc.setFill(low ? 0xffffb347 : 0xffffd98a);
                dc.fillRectangle(cx - 80, low ? 305 : 217, 160, 3);
            }
        } else {
            var b = BUTTONS[BUTTON_BACK];
            ring(dc, cx + b[1] * 226, 233 + b[2] * 226, t % 900);
        }
    }

    function tap(dc as Graphics.Dc, x, y, age) {
        dc.setFill(0xffffd98a);
        dc.fillCircle(x, y, 6);
        if (age < 600) {
            dc.setPenWidth(2);
            dc.setColor(0xffe3a6, -1);
            dc.drawCircle(x, y, 8 + age / 40);
            dc.setPenWidth(1);
        }
    }

    function ring(dc as Graphics.Dc, x, y, age) {
        dc.setPenWidth(3);
        dc.setColor(age < 450 ? 0xffe3a6 : 0x8d7a5c, -1);
        dc.drawCircle(x, y, 14 + age / 30);
        dc.setPenWidth(1);
    }
}

// The pause menu's move list for one fighter, on two pages.
const MOVE_PAGES = [
    [["UP", -1, ADVANCE], ["DOWN", -1, GUARD], ["START", -1, JAB], ["UP + START", -1, KICK], ["TAP LEFT", -1, HOP], ["TAP RIGHT", -1, HEAVY]],
    [["SWIPE", ARROW_RIGHT, DASH], ["SWIPE", ARROW_LEFT, SPECIAL], ["SWIPE", ARROW_UP, ANTIAIR], ["FULL METER", ARROW_DOWN, SUPER],
     ["+ LOW LIFE", ARROW_DOWN, ULTIMATE]]
];

function drawMoves(dc as Graphics.Dc, hero, page) {
    dc.setColor(0xffffff, INK);
    dc.clear();
    centered(dc, 233, 56, TEXT_M, HERO_TEXT[hero], HERO_NAMES[hero] + " MOVES  " + (page + 1) + "/" + MOVE_PAGES.size());
    var rows = MOVE_PAGES[page] as Array<Array>;
    var top = rows.size() > 5 ? 112 : 124;
    for (var i = 0; i < rows.size(); i++) {
        var row = rows[i];
        var y = top + 48 * i;
        var right = 206;
        if (row[1] >= 0) {
            dc.setFill(0xffffd98a);
            arrow(dc, 194, y, row[1], 22, 4);
            right = 178;
        }
        dc.setColor(MENU_GOLD, -1);
        dc.drawText(right, y, uiFont(TEXT_S), row[0], Graphics.TEXT_JUSTIFY_RIGHT | Graphics.TEXT_JUSTIFY_VCENTER);
        dc.setColor(row[2] == SUPER || row[2] == ULTIMATE ? HERO_TEXT[hero] : 0xffffff, -1);
        dc.drawText(222, y, uiFont(TEXT_S), moveLabel(hero, row[2]), Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);
    }
    var note = page == 0 ? "Hold UP to keep walking" : "Low life: 30% or less";
    centered(dc, 233, 400, TEXT_XS, 0xbfb6c8, note);
    centered(dc, 233, 428, TEXT_XS, 0x8a7f96, page == 0 ? "START  more" : "BACK  menu");
}
