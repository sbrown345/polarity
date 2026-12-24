import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.WatchUi;

enum { INTRO, TITLE, SELECT, VERSUS, BATTLE, RESULT_SCREEN, EPILOGUE, HOME, GUIDE, SETTINGS }
const CHAPTERS = 6;
const CHAPTER_STAGES = [0, 1, 2, 3, 4, 5];
const ATTRACT_MS = 25000;
const INTRO_BAND_BOTTOM = 404;
const INTRO_PAD = 6;
const VERSUS_MS = 1800;
const CREDITS = [[SCENE, "POLARITY", 2], [SCENE, "A fighting game for the fenix 9 Pro", 2],
    [SCENE, "Story after the Ra Contact sessions, 1981 to 1984, paraphrased", 2],
    [SCENE, "Announcer: Chatterbox by Resemble AI, MIT licence", 2]];
const MENU = ["RESUME", "MOVES", "HOW TO PLAY", "VIBRATION", "SOUND", "TITLE", "EXIT"];
const PAUSE_TOP = 114;
const PAUSE_STEP = 46;
const PAUSE_W = 250;
const HOME_ROWS = ["STORY", "HOW TO PLAY", "SETTINGS", "WATCH INTRO"];
const HOME_TOP = 268;
const HOME_STEP = 44;
const HOME_W = 236;
const SETTINGS_ROWS = 4;
const SETTINGS_TOP = 160;
const SETTINGS_STEP = 56;
const SETTINGS_W = 280;
const SPEAKER_TOP = [233, 39];
const SPEAKER_SELECT = [66, 136];
const SPEAKER_SETTINGS = [54, SETTINGS_TOP + SETTINGS_STEP];
const SPEAKER_PAUSE = [54, PAUSE_TOP + 4 * PAUSE_STEP];

class PolarityView extends WatchUi.View {
    var feedback as Feedback = new Feedback();
    var mode = INTRO;
    var hero = HANA;
    var chapter = 0;
    var quotes as Array<Number> = [0, 0];
    var fight as Match = new Match(HANA);
    var arena as Arena or Null = null;
    var effects as Effects or Null = null;
    var screen = null;
    var other = null;
    var since = 0;
    var previous = null;
    var elapsed = 0.0;
    var paused = false;
    var frameLog = new FrameLog();
    var pausedAt = 0;
    var row = 0;
    var captions as Captions or Null = null;
    var shot = -1;
    var introReturn = TITLE;
    var backdrop = null;
    var slide = 0;
    var won = false;
    var winner = HANA;
    var quote = "";
    var quoteLines = null;
    var prologue = "";
    var bandHeight = 0;
    var knocks = 0;
    var knockAt = 0;
    var cue = 0;
    var homeRow = 0;
    var setRow = 0;
    var movesPage = -1;
    var guide as Guide or Null = null;
    var tips as Tips = new Tips();
    var tipping = false;

    function initialize() {
        View.initialize();
    }

    function onShow() {
        previous = null;
        if (mode == INTRO && shot < 0) { startIntro(System.getTimer(), TITLE); }
    }

    function onHide() {
        if (mode == BATTLE && !paused) { pause(); }
        feedback.silence();
    }

    function go(next, now) {
        mode = next;
        if (next == INTRO) { feedback.selectMusic(MUSIC_INTRO, now); }
        else if (next == TITLE || next == HOME) { feedback.selectMusic(MUSIC_TITLE, now); }
        else if (next == VERSUS) {
            feedback.selectMusic(chapter == CHAPTERS - 1 ? MUSIC_FINAL : (hero == HANA ? MUSIC_HANA : MUSIC_KAIDEN), now);
        } else if (next == EPILOGUE) { feedback.selectMusic(MUSIC_ENDING, now); }
        since = now;
        screen = null;
        other = null;
        backdrop = null;
        captions = null;
        WatchUi.requestUpdate();
    }

    function loadArt(id) {
        try {
            return Application.loadResource(id);
        } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
            return null;
        } catch (e) {
            return null;
        }
    }

    function startIntro(now, destination) {
        go(INTRO, now);
        introReturn = destination;
        shot = 0;
        cue = 0;
    }

    function finishIntro(now) {
        if (introReturn == HOME) { startHome(now, homeRow); }
        else { startTitle(now); }
    }

    function startTitle(now) {
        go(TITLE, now);
        shot = -1;
        screen = loadArt(Rez.Drawables.Title);
    }

    // The title menu and the screens it opens keep the title's art behind them.
    function startHome(now, at) {
        var art = screen;
        go(HOME, now);
        screen = art != null ? art : loadArt(Rez.Drawables.Title);
        homeRow = at;
    }

    function startGuide(now) {
        if (!paused) { mode = GUIDE; }
        guide = new Guide(paused ? null : screen, now);
    }

    function closeGuide(now, finished) {
        guide = null;
        feedback.play(finished ? SFX_MENU_SELECT : SFX_MENU_BACK, now);
        if (!paused) { startHome(now, finished ? 0 : 1); }
        WatchUi.requestUpdate();
    }

    function startSettings(now) {
        var art = screen;
        go(SETTINGS, now);
        screen = art;
        setRow = 0;
    }

    // START or a tap on a row of the title menu or settings.
    function press(index) {
        var now = System.getTimer();
        if (mode == HOME) {
            homeRow = index;
            feedback.play(SFX_MENU_SELECT, now);
            if (index == 0) {
                feedback.buzz(VIBE_MENU);
                startSelect(now);
            } else if (index == 1) {
                startGuide(now);
            } else if (index == 2) {
                startSettings(now);
            } else {
                startIntro(now, HOME);
            }
        } else {
            setRow = index;
            if (index < 2) {
                feedback.toggle(index == 1);
                feedback.play(SFX_MENU_SELECT, now);
            } else if (index == 2) {
                tips.reset();
                feedback.play(SFX_MENU_SELECT, now);
            } else {
                feedback.play(SFX_MENU_BACK, now);
                startHome(now, 2);
            }
        }
        WatchUi.requestUpdate();
    }

    function tapRow(x, y) {
        var i = mode == HOME ? rowAt(x, y, HOME_TOP, HOME_STEP, HOME_ROWS.size(), HOME_W) :
            rowAt(x, y, SETTINGS_TOP, SETTINGS_STEP, SETTINGS_ROWS, SETTINGS_W);
        if (i >= 0) { press(i); }
    }

    function turnGuide(delta) {
        var now = System.getTimer();
        if (guide.turn(delta, now)) {
            feedback.play(SFX_MENU_MOVE, now);
            WatchUi.requestUpdate();
        } else {
            closeGuide(now, delta > 0);
        }
    }

    function turnMoves(delta) {
        var next = movesPage + delta;
        movesPage = next >= 0 && next < MOVE_PAGES.size() ? next : -1;
        feedback.play(movesPage < 0 ? SFX_MENU_BACK : SFX_MENU_MOVE, System.getTimer());
        WatchUi.requestUpdate();
    }

    function startSelect(now) {
        go(SELECT, now);
        screen = loadArt(hero == HANA ? Rez.Drawables.SelectHana : Rez.Drawables.SelectKaiden);
        other = loadArt(hero == HANA ? Rez.Drawables.SelectKaiden : Rez.Drawables.SelectHana);
        slide = 0;
    }

    function startChapter(now) {
        arena = null;
        effects = null;
        fight = new Match(hero);
        fight.level = chapter;
        tipping = chapter == 0 && tips.done != TIPS_ALL;
        if (tipping) {
            uiFont(TEXT_XS);
            uiFont(TEXT_S);
        }
        go(VERSUS, now);
        screen = loadArt(Rez.Drawables.Versus);
    }

    function startResult(now) {
        tips.clear();
        tips.save();
        won = fight.lead == fight.player;
        winner = fight.lead.kind;
        feedback.silence();
        arena = null;
        effects = null;
        go(RESULT_SCREEN, now);
        screen = loadArt(winner == HANA ? Rez.Drawables.WinHana : Rez.Drawables.WinKaiden);
        feedback.play(winner == HANA ? SFX_CALL_HANA_WINS : SFX_CALL_KAIDEN_WINS, now);
        quote = won && chapter == CHAPTERS - 1 ? "" : WIN_QUOTES[winner][quotes[winner] % 3];
        quoteLines = null;
        quotes[winner]++;
    }

    function startEpilogue(now) {
        go(EPILOGUE, now);
        var lines = [];
        lines.addAll(ENDINGS[hero]);
        lines.addAll(CREDITS);
        lines.addAll(CODA);
        captions = new Captions(lines, now, 2600);
        captions.bottom = 412;
        knocks = 0;
    }

    // START, a tap or any button outside the fight's own controls.
    function confirm() {
        var now = System.getTimer();
        if (mode == INTRO) {
            feedback.play(SFX_MENU_SELECT, now);
            finishIntro(now);
        } else if (mode == TITLE) {
            feedback.play(SFX_MENU_SELECT, now);
            startHome(now, 0);
        } else if (mode == SELECT) {
            feedback.play(SFX_MENU_SELECT, now);
            feedback.buzz(VIBE_MENU);
            chapter = 0;
            startChapter(now);
        } else if (mode == VERSUS) {
            since = now - VERSUS_MS;
        } else if (mode == BATTLE && fight.phase == TALK && captions != null) {
            captions.advance(now);
        } else if (mode == RESULT_SCREEN && now - since > 600) {
            feedback.play(SFX_MENU_SELECT, now);
            if (!won) { startChapter(now); }
            else if (chapter == CHAPTERS - 1) { startEpilogue(now); }
            else {
                chapter++;
                startChapter(now);
            }
        } else if (mode == EPILOGUE) {
            if (!captions.done()) { captions.advance(now); }
            else if (knocks == 2) {
                feedback.play(SFX_BLOCK, now);
                feedback.buzz(VIBE_KNOCK);
                knocks = 3;
                since = now;
                knockAt = now;
            }
        }
        WatchUi.requestUpdate();
    }

    function back() {
        var now = System.getTimer();
        if (guide != null) { closeGuide(now, false); }
        else if (paused && movesPage >= 0) { turnMoves(-MOVE_PAGES.size()); }
        else if (paused) { pause(); }
        else if (mode == INTRO) { confirm(); }
        else if (mode == HOME) {
            feedback.play(SFX_MENU_BACK, now);
            startTitle(now);
        } else if (mode == SETTINGS) {
            feedback.play(SFX_MENU_BACK, now);
            startHome(now, 2);
        }
        else if (mode == BATTLE && fight.phase == TALK && captions != null) {
            feedback.play(SFX_MENU_BACK, now);
            captions.index = captions.lines.size();
        } else if (mode == RESULT_SCREEN && !won) {
            feedback.play(SFX_MENU_BACK, now);
            startTitle(now);
        } else { pause(); }
    }

    function selectHero(id) {
        if (mode != SELECT || id == hero || slide != 0) { return; }
        hero = id;
        var swap = screen;
        screen = other;
        other = swap;
        slide = id == KAIDEN ? 466 : -466;
        feedback.play(SFX_MENU_MOVE, System.getTimer());
        WatchUi.requestUpdate();
    }

    function pause() {
        paused = !paused;
        var now = System.getTimer();
        if (paused) {
            pausedAt = now;
            tips.save();
        } else {
            since += now - pausedAt;
            if (captions != null) { captions.start += now - pausedAt; }
        }
        feedback.play(paused ? SFX_MENU_BACK : SFX_MENU_SELECT, now);
        row = 0;
        movesPage = -1;
        previous = null;
        fight.direction = IDLE;
        fight.buffer = 0;
        WatchUi.requestUpdate();
    }

    function selectRow(delta) {
        var now = System.getTimer();
        if (paused) { row = (row + delta + MENU.size()) % MENU.size(); }
        else if (mode == HOME) {
            homeRow = (homeRow + delta + HOME_ROWS.size()) % HOME_ROWS.size();
            since = now;
        } else { setRow = (setRow + delta + SETTINGS_ROWS) % SETTINGS_ROWS; }
        feedback.play(SFX_MENU_MOVE, now);
        WatchUi.requestUpdate();
    }

    function choose(index) {
        row = index;
        var now = System.getTimer();
        if (row == 0) { pause(); }
        else if (row == 1) {
            movesPage = 0;
            feedback.play(SFX_MENU_SELECT, now);
        } else if (row == 2) {
            startGuide(now);
            feedback.play(SFX_MENU_SELECT, now);
        } else if (row == 3 || row == 4) {
            feedback.toggle(row == 4);
            feedback.play(SFX_MENU_SELECT, now);
        } else if (row == 5) {
            paused = false;
            tips.clear();
            arena = null;
            effects = null;
            startTitle(now);
        } else { System.exit(); }
        WatchUi.requestUpdate();
    }

    function drawMenu(dc as Graphics.Dc) {
        if (movesPage >= 0) {
            drawMoves(dc, hero, movesPage);
            return;
        }
        dc.setColor(0xffffff, INK);
        dc.clear();
        centered(dc, 233, 58, TEXT_L, MENU_GOLD, "PAUSED");
        drawRows(dc, [MENU[0], MENU[1], MENU[2], MENU[3] + (feedback.vibration ? " ON" : " OFF"),
            MENU[4] + " " + SOUND_NAMES[feedback.sound], MENU[5], MENU[6]], row, PAUSE_TOP, PAUSE_STEP, PAUSE_W);
    }

    function drawHome(dc as Graphics.Dc, now) {
        drawTitleArt(dc);
        drawRows(dc, HOME_ROWS, homeRow, HOME_TOP, HOME_STEP, HOME_W);
        if (now - since > ATTRACT_MS) { startIntro(now, TITLE); }
    }

    function drawSettings(dc as Graphics.Dc) {
        drawTitleArt(dc);
        dc.setFill(0xc0050414);
        dc.fillRectangle(0, 0, 466, 466);
        centered(dc, 233, 78, TEXT_L, MENU_GOLD, "SETTINGS");
        drawRows(dc, [feedback.vibration ? "VIBRATION ON" : "VIBRATION OFF", "SOUND " + SOUND_NAMES[feedback.sound],
            tips.done == 0 ? "TIPS RESET" : "RESET TIPS", "BACK"], setRow, SETTINGS_TOP, SETTINGS_STEP, SETTINGS_W);
        centered(dc, 233, 396, TEXT_XS, 0xbfb6c8, tips.done == 0 ? "Fight tips show in chapter 1" : "Show the fight tips again");
    }

    function drawTitleArt(dc as Graphics.Dc) {
        if (screen != null) {
            dc.drawBitmap(0, 0, screen);
        } else {
            dc.setColor(0xffffe3a6, INK);
            dc.clear();
            dc.drawText(233, 190, Graphics.FONT_LARGE, "POLARITY", Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
        }
    }

    function speakerPosition() as Array<Number> or Null {
        if (guide != null || movesPage >= 0) { return null; }
        if (paused) { return SPEAKER_PAUSE; }
        if (mode == SETTINGS) { return SPEAKER_SETTINGS; }
        if (mode == INTRO || mode == TITLE || mode == HOME) { return SPEAKER_TOP; }
        if (mode == SELECT) { return SPEAKER_SELECT; }
        return null;
    }

    function tapSpeaker(x as Number, y as Number) as Boolean {
        var pos = speakerPosition();
        if (pos == null || (pos[0] - x).abs() > 32 || (pos[1] - y).abs() > 32) { return false; }
        feedback.speaker();
        WatchUi.requestUpdate();
        return true;
    }

    function drawSpeaker(dc as Graphics.Dc) as Void {
        var pos = speakerPosition();
        if (pos == null) { return; }
        var x = pos[0];
        var y = pos[1];
        var on = feedback.enabled && feedback.sound != SOUND_OFF;
        var color = on ? TEAL : MENU_GOLD;
        dc.setAntiAlias(true);
        dc.setFill(0xe0090924);
        dc.fillCircle(x, y, 25);
        dc.setPenWidth(2);
        dc.setStroke(on ? 0xbe51ffe1 : 0x99ffdb91);
        dc.drawCircle(x, y, 25);
        dc.setColor(color, -1);
        dc.fillPolygon([[x - 15, y - 5], [x - 9, y - 5], [x - 1, y - 12], [x - 1, y + 12],
            [x - 9, y + 5], [x - 15, y + 5]]);
        dc.setPenWidth(3);
        if (on) {
            dc.drawArc(x - 1, y, 9, Graphics.ARC_COUNTER_CLOCKWISE, 318, 42);
            dc.drawArc(x - 1, y, 16, Graphics.ARC_COUNTER_CLOCKWISE, 318, 42);
        } else {
            dc.drawLine(x + 5, y - 5, x + 15, y + 5);
            dc.drawLine(x + 5, y + 5, x + 15, y - 5);
        }
        dc.setAntiAlias(false);
    }

    function onUpdate(dc) {
        var now = System.getTimer();
        var fb = feedback;
        if (DIAGNOSTICS) { frameLog.tick(now, mode, paused, fb.enabled ? fb.sound : -1); }
        if (!fb.ready) {
            fb.loadNext();
            if (!fb.ready) { fb.loadNext(); }
        }
        if (paused) {
            if (guide != null) {
                guide.draw(dc, now);
                WatchUi.requestUpdate();
            } else { drawMenu(dc); }
            drawSpeaker(dc);
            if (fb.pending || now >= fb.wakeAt) { fb.flush(System.getTimer(), now); }
            if (fb.wakeAt != NEVER) { WatchUi.requestUpdate(); }
            return;
        }
        var m = mode;
        if (m == BATTLE) {
            var fm = fight;
            var ph = fm.phase;
            if (ph == TALK) {
                captions.tick(now);
                if (captions.done()) {
                    fb.play(SFX_ROUND_FIGHT, now);
                    fm.begin();
                    ph = fm.phase;
                }
            }
            var prev = previous;
            if (prev != null) {
                var delta = now - prev;
                if (delta > 100) { delta = 100; }
                var el = elapsed + delta * HZ * (ph == ROUND_END && fm.ticks < KO_TICKS ? (fm.decided() ? 0.3 : 0.4) : 1.0);
                while (el >= 1000) {
                    fm.step();
                    el -= 1000;
                }
                elapsed = el;
                ph = fm.phase;
            }
            previous = now;
            if (ph == RESULT) {
                startResult(now);
                drawResult(dc, now);
            } else {
                var ar = arena;
                var fx = effects;
                var p = fm.player;
                var c = fm.cpu;
                var lead = fm.lead;
                var ps = p.state;
                var cs = c.state;
                var tp = tipping;
                if (tp && !tips.update(fm, now, ph, p)) {
                    tipping = false;
                    tp = false;
                }
                fx.step(fm, now, ph, p, c, ps, cs, lead);
                ar.draw(dc, fm, fx, now, now, ph, p, c, ps, cs, lead);
                if (ph == TALK) { captions.draw(dc, 92, 340, now); }
                if (tp) { tips.draw(dc, hero, now, now); }
                if (ar.streaming) {
                    if (!ar.loadStep(now) && fx.busy) { fx.loadStep(now); }
                } else if (fx.busy) {
                    fx.loadStep(now);
                }
            }
            if (fb.pending || now >= fb.wakeAt) { fb.flush(System.getTimer(), now); }
            WatchUi.requestUpdate();
            return;
        }
        if (m == INTRO) { drawIntro(dc, now); }
        else if (m == TITLE) { drawTitle(dc, now); }
        else if (m == SELECT) { drawSelect(dc, now); }
        else if (m == VERSUS) { drawVersus(dc, now); }
        else if (m == RESULT_SCREEN) { drawResult(dc, now); }
        else if (m == HOME) { drawHome(dc, now); }
        else if (m == GUIDE) { guide.draw(dc, now); }
        else if (m == SETTINGS) { drawSettings(dc); }
        else { drawEpilogue(dc, now); }
        drawSpeaker(dc);
        if (fb.pending || now >= fb.wakeAt) { fb.flush(System.getTimer(), now); }
        WatchUi.requestUpdate();
    }

    function shotWindow(dc as Graphics.Dc, row as Array, u) {
        if (backdrop == null) { return; }
        var e = u * u * (3 - 2 * u);
        var cx = row[1] + (row[4] - row[1]) * e;
        var cy = row[2] + (row[5] - row[2]) * e;
        var side = row[3] + (row[6] - row[3]) * e;
        var k = 466.0 / side;
        var xf = new Graphics.AffineTransform();
        xf.setToScale(k, k);
        dc.drawBitmap2((233 - cx * k).toNumber(), (233 - cy * k).toNumber(), backdrop,
            {:transform => xf, :filterMode => Graphics.FILTER_MODE_BILINEAR});
    }

    function fadeEdges(dc as Graphics.Dc, t, length) {
        var edge = t < 300 ? 300 - t : (t > length - 300 ? t - (length - 300) : 0);
        if (edge > 0) {
            dc.setFill(((edge * 255 / 300) << 24) | 0x000000);
            dc.fillRectangle(0, 0, 466, 466);
        }
    }

    function drawIntro(dc as Graphics.Dc, now) {
        var elapsedMs = now - feedback.musicAt;
        while (cue < INTRO_CUES.size() && elapsedMs >= INTRO_CUES[cue][0]) {
            if (feedback.sound == SOUND_EFFECTS) { feedback.play(INTRO_CUES[cue][1], now); }
            feedback.buzz(VIBE_KNOCK);
            cue++;
        }
        while (elapsedMs >= SHOTS[shot][7]) {
            shot++;
            backdrop = null;
            if (shot >= SHOTS.size()) {
                finishIntro(now);
                if (mode == HOME) { drawHome(dc, now); }
                else { drawTitle(dc, now); }
                return;
            }
        }
        var row = SHOTS[shot];
        var from = shot == 0 ? 0 : SHOTS[shot - 1][7];
        var t = elapsedMs - from;
        var length = row[7] - from;
        if (backdrop == null) {
            backdrop = loadArt(row[0]);
            var dy = INTRO_BAND_BOTTOM - 233;
            var halfWidth = Math.sqrt(233 * 233 - dy * dy).toNumber();
            prologue = wrapText(dc, PROLOGUE[shot], Graphics.FONT_XTINY, 2 * (halfWidth - INTRO_PAD));
            bandHeight = dc.getTextDimensions(prologue, Graphics.FONT_XTINY)[1] + 2 * INTRO_PAD;
        }
        dc.setColor(0xffffff, 0x000000);
        dc.clear();
        shotWindow(dc, row, t.toFloat() / length);
        fadeEdges(dc, t, length);
        if (t > 350) {
            var top = INTRO_BAND_BOTTOM - bandHeight;
            dc.setFill(0xc0000000);
            dc.fillRectangle(0, top, 466, bandHeight);
            dc.setColor(0xffffe3a6, -1);
            dc.drawText(233, top + INTRO_PAD, Graphics.FONT_XTINY, prologue, Graphics.TEXT_JUSTIFY_CENTER);
        }
        dc.setFill(0xc0000000);
        dc.fillRoundedRectangle(173, 412, 120, 28, 14);
        centered(dc, 233, 426, TEXT_XS, MENU_GOLD, "START: SKIP");
    }

    function drawTitle(dc as Graphics.Dc, now) {
        if (screen != null) {
            dc.drawBitmap(0, 0, screen);
        } else {
            dc.setColor(0xffffe3a6, 0x090924);
            dc.clear();
            dc.drawText(233, 190, Graphics.FONT_LARGE, "POLARITY", Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
        }
        if ((now - since) % 1200 < 800) {
            dc.setColor(0xffffdf9a, -1);
            dc.drawText(233, 388, Graphics.FONT_XTINY, "PRESS START", Graphics.TEXT_JUSTIFY_CENTER);
        }
        if (now - since > ATTRACT_MS) { startIntro(now, TITLE); }
    }

    function drawSelect(dc as Graphics.Dc, now) {
        if (slide != 0) {
            slide = slide * 3 / 5;
            if (slide.abs() < 6) { slide = 0; }
            if (other != null) { dc.drawBitmap(slide - (slide > 0 ? 466 : -466), 0, other); }
        }
        if (screen != null) {
            dc.drawBitmap(slide, 0, screen);
        } else {
            dc.setColor(hero == HANA ? 0x51ffe1 : 0xffff6f8a, 0x090924);
            dc.clear();
            dc.drawText(233, 210, Graphics.FONT_LARGE, hero == HANA ? "HANA" : "KAIDEN",
                Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
        }
        dc.setColor(0xffffe3a6, -1);
        dc.drawText(233, 418, Graphics.FONT_XTINY, "START", Graphics.TEXT_JUSTIFY_CENTER);
    }

    function drawVersus(dc as Graphics.Dc, now) {
        if (screen != null) {
            dc.drawBitmap(0, 0, screen);
        } else {
            dc.setColor(0xffffe3a6, 0x090924);
            dc.clear();
        }
        dc.setColor(0xffffe3a6, -1);
        dc.drawText(233, 30, Graphics.FONT_XTINY, "CHAPTER " + (chapter + 1), Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(0xffffd98a, -1);
        dc.drawText(233, 376, Graphics.FONT_TINY, STAGE_NAMES[CHAPTER_STAGES[chapter]], Graphics.TEXT_JUSTIFY_CENTER);
        if (effects == null) {
            effects = new Effects(feedback);
        } else if (arena == null) {
            arena = new Arena(hero);
        } else if (!arena.loaded()) {
            arena.loadNext();
            arena.loadNext();
        } else if (now - since >= VERSUS_MS) {
            screen = null;
            arena.loadStage(CHAPTER_STAGES[chapter]);
            captions = new Captions(EXCHANGES[hero][chapter], now, 900);
            captions.title = STAGE_PLACES[CHAPTER_STAGES[chapter]];
            mode = BATTLE;
            since = now;
            previous = null;
            elapsed = 0.0;
            return;
        }
        dc.setFill(0xffffda84);
        if (arena != null) {
            dc.fillRectangle(153, 434, 160 * (arena.total - arena.casts[0].queue.size() - arena.casts[1].queue.size() - arena.primes.size()) / arena.total, 3);
        }
    }

    function drawResult(dc as Graphics.Dc, now) {
        if (screen != null) {
            dc.drawBitmap(0, 0, screen);
        } else {
            dc.setColor(winner == HANA ? 0x51ffe1 : 0xffff6f8a, 0x090924);
            dc.clear();
            dc.drawText(233, 165, Graphics.FONT_LARGE, (winner == HANA ? "HANA" : "KAIDEN") + " WINS",
                Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
        }
        var t = now - since;
        dc.setColor(0xffffff, -1);
        if (quote.length() > 0) {
            if (quoteLines == null) { quoteLines = wrapText(dc, quote, Graphics.FONT_XTINY, 330); }
            dc.drawText(233, 300, Graphics.FONT_XTINY, quoteLines, Graphics.TEXT_JUSTIFY_CENTER);
        }
        if (!won) {
            var left = 9 - t / 1000;
            if (left < 0) {
                startTitle(now);
                return;
            }
            dc.setColor(0xffff6f8a, -1);
            dc.drawText(233, 380, Graphics.FONT_TINY, "CONTINUE? " + left, Graphics.TEXT_JUSTIFY_CENTER);
        } else if (t % 1200 < 800) {
            dc.setColor(0xffffdf9a, -1);
            dc.drawText(233, 388, Graphics.FONT_XTINY, chapter == CHAPTERS - 1 ? "START" : "NEXT  " + (chapter + 2) + " / " + CHAPTERS,
                Graphics.TEXT_JUSTIFY_CENTER);
        }
    }

    function drawEpilogue(dc as Graphics.Dc, now) {
        dc.setColor(0xffffff, 0x000000);
        dc.clear();
        captions.tick(now);
        if (!captions.done()) {
            var row = captions.lines[captions.index];
            var next = row[2];
            if (next != shot || backdrop == null) {
                shot = next;
                backdrop = null;
                backdrop = loadArt(SHOTS[shot][0]);
            }
            var u = ((now - since) % 12000) / 12000.0;
            shotWindow(dc, SHOTS[shot], 0.5 + (u < 0.5 ? u : 1 - u) * 0.4);
            captions.draw(dc, 290, 310, now);
            return;
        }
        if (backdrop != null) {
            backdrop = null;
            since = now;
        }
        var t = now - since;
        if (knocks < 2) {
            if (knocks == 0 && t > 900) {
                feedback.play(SFX_BLOCK, now);
                knocks = 1;
                knockAt = now;
            } else if (knocks == 1 && t > 1250) {
                feedback.play(SFX_BLOCK, now);
                feedback.buzz(VIBE_KNOCK);
                knocks = 2;
                knockAt = now;
            }
        } else if (knocks == 3 && t > 2200) {
            startTitle(now);
            return;
        }
        // Each knock also shows as a ring, so the coda reads with sound and vibration off; a long wait gets a prompt.
        var age = now - knockAt;
        if (knocks > 0 && age < 600) {
            dc.setPenWidth(3);
            dc.setStroke(((600 - age) * 160 / 600) << 24 | 0xffe3a6);
            dc.drawCircle(233, 233, 40 + age / 5);
            dc.setPenWidth(1);
        }
        if (knocks == 2 && t > 4000) {
            dc.setColor((t / 900) % 2 == 0 ? 0x8a7a5a : 0x6a5d45, -1);
            dc.drawText(233, 300, Graphics.FONT_XTINY, "Knock back", Graphics.TEXT_JUSTIFY_CENTER);
        }
        if (knocks == 3) {
            dc.setColor(0xffffe3a6, -1);
            dc.drawText(233, 215, Graphics.FONT_SMALL, "POLARITY", Graphics.TEXT_JUSTIFY_CENTER);
        }
    }
}
