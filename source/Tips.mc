import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;

enum { TIP_RAY, TIP_WALK, TIP_JAB, TIP_HEAVY, TIP_GUARD, TIP_SUPER, TIP_ULTIMATE }
const TIPS_ALL = 127;
// A badge is an arrow (a swipe) or the button's name.
const TIP_BADGES = [ARROW_LEFT, "HOLD UP", "START", "TAP RIGHT", "DOWN", ARROW_DOWN, ARROW_DOWN];
const TIP_MOVES = [SPECIAL, ADVANCE, JAB, HEAVY, GUARD, SUPER, ULTIMATE];
// Below the fighters' feet, where the round screen is still wide enough for "Crown of Separation!".
const TIP_X = 98;
const TIP_Y = 392;
const TIP_W = 270;
const TIP_H = 34;
const TIP_RANGE = 150;
const TIP_HOLD_MS = 1500;
const TIP_SLIDE_MS = 250;
// A plate is drawn in four steps (the buffer, the plate and text widths, the badge, the name), each in a frame with room
// for it, so a prompt never adds its whole cost to a fight frame.
const TIP_STEPS = 4;
const TIP_STEP_MS = 5;
const TIP_WAITS = 30;
const TIP_PICK_MS = 100;

// Prompts for a new player's first round: each names the move its moment calls for, until the player has done it once.
class Tips {
    var done = 0;
    var saved = 0;
    var tip = -1;
    var shownAt = 0;
    var live = false;
    var leaving = false;
    var leftAt = 0;
    var bmp = null;
    var readyBmp = null;
    var drawn = -1;
    var step = 0;
    var waited = 0;
    var seen = -1;
    var tapped = false;
    var canvas = null;
    var pen = null;
    var nextPick = 0;
    var name = "";
    var badgeX = 0;
    var nameX = 0;

    function initialize() {
        var stored = Application.Storage.getValue("tips");
        done = stored instanceof Number ? stored : 0;
        saved = done;
    }

    // Storage.setValue stalls a frame on the watch, so a fight only marks moves and the menus and screen changes save.
    function save() {
        if (done != saved) {
            Application.Storage.setValue("tips", done);
            saved = done;
        }
    }

    function reset() {
        done = 0;
        saved = 0;
        Application.Storage.setValue("tips", 0);
    }

    function pending(id) {
        return (done & (1 << id)) == 0;
    }

    function clear() {
        tip = -1;
        leaving = false;
        live = false;
        bmp = null;
        readyBmp = null;
        canvas = null;
        pen = null;
        drawn = -1;
    }

    function learned(s) {
        if (s == SPECIAL) { return 1 << TIP_RAY; }
        if (s == ADVANCE) { return 1 << TIP_WALK; }
        if (s == JAB) { return 1 << TIP_JAB; }
        if (s == KICK) { return 1 << (tapped ? TIP_HEAVY : TIP_JAB); }
        if (s == HEAVY) { return 1 << TIP_HEAVY; }
        if (s == RETREAT || s == GUARD) { return 1 << TIP_GUARD; }
        if (s == SUPER) { return 1 << TIP_SUPER; }
        if (s == ULTIMATE) { return (1 << TIP_SUPER) | (1 << TIP_ULTIMATE); }
        return 0;
    }

    function pick(m as Match) {
        var p = m.player;
        var c = m.cpu;
        if (p.meter == FULL) {
            if (p.life <= DESPERATE && pending(TIP_ULTIMATE)) { return TIP_ULTIMATE; }
            if (pending(TIP_SUPER)) { return TIP_SUPER; }
        }
        var gap = c.x - p.x;
        if (c.state < IDLE && gap <= 220 && pending(TIP_GUARD)) { return TIP_GUARD; }
        if (gap > TIP_RANGE) {
            if (pending(TIP_RAY)) { return TIP_RAY; }
            if (pending(TIP_WALK)) { return TIP_WALK; }
        } else {
            if (pending(TIP_JAB)) { return TIP_JAB; }
            if (pending(TIP_HEAVY)) { return TIP_HEAVY; }
        }
        return -1;
    }

    // Runs after the match steps and before the arena draws, so a cut-in's strip never shares the pool with the plate.
    // The round's call picks and draws the first prompt, which shows once the fight is live. False once round 1 is over.
    function update(m as Match, now, phase, p as Fighter) {
        if (p.entered != seen) {
            seen = p.entered;
            var bits = learned(p.state);
            if (p.state < IDLE) { tapped = false; }
            if ((bits & ~done) != 0) {
                done |= bits;
                if (tip >= 0 && (bits & (1 << tip)) != 0) {
                    leaving = live && drawn == tip && bmp != null;
                    leftAt = now;
                    tip = -1;
                    readyBmp = null;
                }
            }
        }
        if (m.round != 1 || (phase != LIVE && phase != CALL)) {
            if (tip >= 0 || bmp != null || canvas != null) { clear(); }
            return m.round == 1;
        }
        if (now < nextPick) { return true; }
        nextPick = now + TIP_PICK_MS;
        if (phase == LIVE && !live) {
            live = true;
            shownAt = now;
        }
        if (done == TIPS_ALL) { return bmp != null; }
        var want = pick(m);
        if (want != tip && (tip < 0 || want == TIP_SUPER || want == TIP_ULTIMATE || now - shownAt >= TIP_HOLD_MS)) {
            tip = want;
            shownAt = now;
            readyBmp = null;
        }
        return true;
    }

    function draw(dc as Graphics.Dc, hero, now, start) {
        var rb = readyBmp;
        if (rb != null) {
            dc.drawBitmap(TIP_X, TIP_Y, rb);
            return;
        }
        if (leaving) {
            var age = now - leftAt;
            if (age < TIP_SLIDE_MS && bmp != null) {
                dc.drawBitmap(TIP_X, TIP_Y + age * 60 / TIP_SLIDE_MS, bmp);
                return;
            }
            leaving = false;
        }
        if (tip != drawn) {
            bmp = null;
            readyBmp = null;
            canvas = null;
            pen = null;
            drawn = tip;
            step = 0;
            waited = 0;
        }
        if (tip < 0) { return; }
        if (step < TIP_STEPS) {
            if (!frameTakes(start, TIP_STEP_MS, waited, TIP_WAITS)) {
                waited++;
                return;
            }
            render(hero);
            if (step < TIP_STEPS) { return; }
            shownAt = now;
        }
        if (bmp == null || !live) { return; }
        var age = now - shownAt;
        if (age < TIP_SLIDE_MS) {
            dc.drawBitmap(TIP_X, TIP_Y + (TIP_SLIDE_MS - age) * 40 / TIP_SLIDE_MS, bmp);
        } else {
            readyBmp = bmp;
            dc.drawBitmap(TIP_X, TIP_Y, bmp);
        }
    }

    function render(hero) {
        var badge = TIP_BADGES[tip];
        var cy = TIP_H / 2;
        var d = pen;
        if (step == 0) {
            try {
                canvas = Graphics.createBufferedBitmap({:width => TIP_W, :height => TIP_H}).get();
            } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
                step = TIP_STEPS;
                return;
            }
        } else if (step == 1) {
            d = canvas.getDc();
            pen = d;
            plate(d, 0, 0, TIP_W, TIP_H, 0xff0c091d, GOLD_EDGE);
            name = moveLabel(hero, TIP_MOVES[tip]) + (tip >= TIP_SUPER ? "!" : "");
            var badgeW = badge instanceof String ? d.getTextWidthInPixels(badge, uiFont(TEXT_XS)) + 14 : 26;
            badgeX = (TIP_W - badgeW - 8 - d.getTextWidthInPixels(name, uiFont(TEXT_S))) / 2;
            nameX = badgeX + badgeW + 8;
        } else if (step == 2) {
            var badgeW = nameX - 8 - badgeX;
            d.setFill(0xffffd98a);
            if (badge instanceof String) {
                d.fillRoundedRectangle(badgeX, cy - 11, badgeW, 22, 6);
                d.setColor(0x1a1030, -1);
                d.drawText(badgeX + badgeW / 2, cy, uiFont(TEXT_XS), badge, Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
            } else {
                d.fillCircle(badgeX + 13, cy, 13);
                d.setFill(0xff1a1030);
                arrow(d, badgeX + 13, cy, badge, 16, 4);
            }
        } else {
            d.setColor(HERO_TEXT[hero], -1);
            d.drawText(nameX, cy, uiFont(TEXT_S), name, Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);
            bmp = canvas;
            canvas = null;
            pen = null;
        }
        step++;
    }
}
