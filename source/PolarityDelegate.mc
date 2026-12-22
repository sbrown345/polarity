import Toybox.WatchUi;

class PolarityDelegate extends WatchUi.InputDelegate {
    var view as PolarityView;

    function initialize(v) {
        InputDelegate.initialize();
        view = v;
    }

    function fighting() {
        return view.mode == BATTLE && !view.paused && view.fight.phase != TALK;
    }

    function menu() {
        return view.mode == HOME || view.mode == SETTINGS;
    }

    function onKeyPressed(event) {
        var key = event.getKey();
        if (key == WatchUi.KEY_ESC) { view.back(); }
        else if (view.guide != null) {
            if (key == WatchUi.KEY_ENTER || key == WatchUi.KEY_DOWN) { view.turnGuide(1); }
            else if (key == WatchUi.KEY_UP) { view.turnGuide(-1); }
        }
        else if (view.paused && view.movesPage >= 0) {
            if (key == WatchUi.KEY_ENTER || key == WatchUi.KEY_DOWN) { view.turnMoves(1); }
            else if (key == WatchUi.KEY_UP) { view.turnMoves(-1); }
        } else if (view.paused || menu()) {
            if (key == WatchUi.KEY_ENTER) {
                if (view.paused) { view.choose(view.row); }
                else { view.press(view.mode == HOME ? view.homeRow : view.setRow); }
            }
            else if (key == WatchUi.KEY_UP) { view.selectRow(-1); }
            else if (key == WatchUi.KEY_DOWN) { view.selectRow(1); }
        } else if (!fighting()) {
            if (view.mode == SELECT && (key == WatchUi.KEY_UP || key == WatchUi.KEY_DOWN)) {
                view.selectHero(1 - view.hero);
            } else if (key == WatchUi.KEY_ENTER || view.mode == INTRO || view.mode == EPILOGUE) {
                view.confirm();
            }
        } else if (key == WatchUi.KEY_ENTER) {
            view.fight.queue(view.fight.direction == ADVANCE ? KICK : JAB);
        } else if ((key == WatchUi.KEY_UP || key == WatchUi.KEY_DOWN) && view.fight.takesInput()) {
            // UP walks until it is released. A long DOWN opens the watch's DOWN shortcut, so a tap backs off for a
            // whole stride. A keyboard has no shortcut, so there it backs off for as long as it is held.
            view.fight.backing = key == WatchUi.KEY_DOWN;
            view.fight.direction = key == WatchUi.KEY_UP ? ADVANCE : RETREAT;
            view.fight.stride = key == WatchUi.KEY_UP ? 0 : 18;
        }
        return true;
    }

    function onKeyReleased(event) {
        var key = event.getKey();
        if (key == WatchUi.KEY_DOWN) { view.fight.backing = false; }
        else if ((key == WatchUi.KEY_UP || key == WatchUi.KEY_MENU) && view.fight.direction == ADVANCE) { view.fight.direction = IDLE; }
        return true;
    }

    function onKey(event) {
        return true;
    }

    function onTap(event) {
        var xy = event.getCoordinates();
        if (view.tapSpeaker(xy[0], xy[1])) { return true; }
        if (view.guide != null) {
            view.turnGuide(1);
        } else if (view.paused && view.movesPage >= 0) {
            view.turnMoves(1);
        } else if (view.paused) {
            var i = rowAt(xy[0], xy[1], PAUSE_TOP, PAUSE_STEP, MENU.size(), 466);
            if (i >= 0) { view.choose(i); }
        } else if (menu()) {
            view.tapRow(xy[0], xy[1]);
        } else if (view.mode == SELECT && xy[1] < 330) {
            view.selectHero(xy[0] < 233 ? HANA : KAIDEN);
        } else if (!fighting()) {
            view.confirm();
        } else {
            view.tips.tapped = xy[0] >= 194;
            view.fight.queue(xy[0] < 194 ? HOP : (xy[1] > 290 ? KICK : HEAVY));
        }
        return true;
    }

    function onSwipe(event) {
        var d = event.getDirection();
        var forward = d == WatchUi.SWIPE_LEFT || d == WatchUi.SWIPE_UP;
        if (view.guide != null) {
            view.turnGuide(forward ? 1 : -1);
        } else if (view.paused && view.movesPage >= 0) {
            view.turnMoves(forward ? 1 : -1);
        } else if (view.paused || menu()) {
            view.selectRow(d == WatchUi.SWIPE_UP ? -1 : 1);
        } else if (view.mode == SELECT) {
            view.selectHero(d == WatchUi.SWIPE_LEFT ? KAIDEN : HANA);
        } else if (fighting()) {
            view.fight.queue(d == WatchUi.SWIPE_RIGHT ? DASH :
                (d == WatchUi.SWIPE_UP ? ANTIAIR : (d == WatchUi.SWIPE_LEFT ? SPECIAL : SUPER)));
        } else {
            view.confirm();
        }
        return true;
    }
}
