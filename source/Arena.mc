import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;

const FLOOR = 370;
const ZOOM_NEAR = 1.32;
const CALLS = [Rez.Drawables.CallRound1, Rez.Drawables.CallRound2, Rez.Drawables.CallRound3,
               Rez.Drawables.CallFight, Rez.Drawables.CallKO, Rez.Drawables.CallTime, Rez.Drawables.CallPerfect];
enum { CALL_ROUND, CALL_FIGHT = 3, CALL_KO, CALL_TIME, CALL_PERFECT }
const HUD_X = 63;
const HUD_Y = 42;
const BARS_STEP_MS = 3;
// The trail covers a hit's lost life until the new bars are in, so a redraw can wait out the hit's busy frames.
const BARS_WAITS = 12;
const SHADOW_W = 144;
const SHADOW_H = 24;
const CLOCK_COST_MS = 2;
const POSE_COST_MS = 6;
const MOVE_NAMES = [[Rez.Drawables.Move00, Rez.Drawables.Move01], [Rez.Drawables.Move10, Rez.Drawables.Move11]];
// About half a second between tries at a pose the graphics pool refused.
const RETRY_FRAMES = 15;

class Cast {
    var frames as Array;
    var source as Array<Array>;
    var dxs as Array;
    var dys as Array;
    var clips as Array<Array<Number>>;
    var trails as Array<Array>;
    var trailBmps as Array = [null, null];
    var trailNeed = 0;
    var idle0 as Number;
    var refs as Array;
    var wanted as Array;
    var queue as Array<Number> = [];
    var prefetch = -1;
    var missing as Array<Number> = [];
    var hasMissing = false;
    var retryIn = 0;
    // The first idle pose, held for the whole fight: any pose the pool can't hold draws as this one.
    var fallback = null;
    var fit as Array<Array<Number>>;
    var clipFit as Array<Array<Number>>;
    var playing = 0;
    var shown = 0;
    var lastEntered = -1;
    var nextAge = 0;
    var curLunge = 0;
    var curBmp = null;
    var curDx = 0;
    var curDy = 0;
    var curClipFit as Array<Number> or Null = null;
    var curPoseFit as Array<Number> or Null = null;
    var clipZoom = ZOOM_NEAR;
    var poseZoom = ZOOM_NEAR;

    function initialize(id) {
        source = CASTS[id][0];
        clips = CASTS[id][1];
        trails = TRAILS[id];
        fit = CAMERA_FIT[id];
        clipFit = CLIP_FIT[id];
        var n = source.size();
        frames = new [n];
        dxs = new [n];
        dys = new [n];
        refs = new [n];
        for (var i = 0; i < n; i++) {
            dxs[i] = source[i][1];
            dys[i] = source[i][2];
            refs[i] = 0;
        }
        idle0 = clips[POSE_IDLE][0];
        wanted = new [clips.size()];
        for (var c = 0; c < clips.size(); c++) { wanted[c] = false; }
        need(POSE_IDLE, true, true);
        for (var c = 0; c < clips.size(); c++) { need(c, c != POSE_SUPER && c != POSE_WIN, false); }
    }

    function posesLoaded() {
        return queue.size() == 0;
    }

    function loaded() {
        return queue.size() == 0 && trailNeed == 0;
    }

    // Soft super/ultimate afterimage trails live in the pool only during LIVE super/ultimate frames,
    // never during cut-ins, so cut-in and counter-ultimate peaks stay untouched.
    function needTrail(on) {
        if (on) {
            if (trailNeed == 0 && trailBmps[0] == null && trailBmps[1] == null) { trailNeed = 3; }
        } else {
            trailNeed = 0;
            trailBmps[0] = null;
            trailBmps[1] = null;
        }
    }

    // Holds a clip's poses in the graphics pool while it can show; the first pose loads at once when asked to.
    function need(clip, on, now) {
        if (wanted[clip] == on) { return; }
        wanted[clip] = on;
        var list = clips[clip];
        for (var n = 0; n < list.size(); n++) {
            var i = list[n];
            refs[i] += on ? 1 : -1;
            if (refs[i] == 0) {
                frames[i] = null;
                queue.remove(i);
                if (i == shown) {
                    curBmp = null;
                    curDx = dxs[idle0];
                    curDy = dys[idle0];
                    curPoseFit = fit[idle0];
                    lastEntered = -1;
                }
            } else if (on && frames[i] == null) {
                if (now && n == 0) { load(i); }
                else if (queue.indexOf(i) < 0) { queue.add(i); }
            }
        }
    }

    // Pins one pose (used to prefetch a counter-ultimate's active pose during the slide-out) without keeping the whole clip.
    function pin(idx) {
        if (prefetch == idx) { return; }
        if (prefetch >= 0) {
            var old = prefetch;
            prefetch = -1;
            refs[old]--;
            if (refs[old] == 0) {
                frames[old] = null;
                queue.remove(old);
                if (old == shown) {
                    curBmp = null;
                    curDx = dxs[idle0];
                    curDy = dys[idle0];
                    curPoseFit = fit[idle0];
                    lastEntered = -1;
                }
            }
        }
        if (idx >= 0) {
            prefetch = idx;
            refs[idx]++;
            if (frames[idx] == null && queue.indexOf(idx) < 0) { queue.add(idx); }
        }
    }

    function load(i) {
        var bmp = warmBitmap(source[i][0]);
        if (bmp == null) {
            if (missing.indexOf(i) < 0) { missing.add(i); }
            hasMissing = true;
            retryIn = RETRY_FRAMES;
            return;
        }
        frames[i] = bmp;
        if (i == idle0) { fallback = bmp; }
        if (i == shown) {
            curBmp = bmp;
            curDx = dxs[i];
            curDy = dys[i];
            curPoseFit = fit[i];
        }
    }

    // Puts the poses the pool refused, or that went missing, back in the queue once the wait is over.
    function retry() {
        retryIn--;
        if (retryIn > 0) { return false; }
        var queued = false;
        for (var n = 0; n < missing.size(); n++) {
            var i = missing[n];
            if (refs[i] > 0 && frames[i] == null && queue.indexOf(i) < 0) {
                queue.add(i);
                queued = true;
            }
        }
        missing = [];
        hasMissing = false;
        return queued;
    }

    function loadPose() {
        if (frames[shown] == null && queue.indexOf(shown) >= 0) {
            queue.remove(shown);
            if (refs[shown] > 0) {
                load(shown);
                return;
            }
        }
        while (queue.size() > 0) {
            var i = queue[0];
            queue.remove(i);
            if (refs[i] > 0 && frames[i] == null) {
                load(i);
                return;
            }
        }
    }

    function loadTrail() {
        if ((trailNeed & 1) != 0) {
            trailNeed &= ~1;
            trailBmps[0] = warmBitmap(trails[0][0]);
        } else if ((trailNeed & 2) != 0) {
            trailNeed &= ~2;
            trailBmps[1] = warmBitmap(trails[1][0]);
        }
    }

    function loadNext() {
        if (queue.size() > 0) { loadPose(); }
        else { loadTrail(); }
    }

    // Arena.aim calls this before anything paints; every paint in the frame then draws the pose it picks.
    function choose(f as Fighter, m as Match, ph, state, age) {
        var k = POSE_KNOCKDOWN;
        var n = 0;
        var lunge = 0;
        if (ph == TALK || ph == CALL) {
            lastEntered = -1;
            nextAge = 0;
            k = POSE_INTRO;
            if (ph == CALL && m.ticks > 14) { n = 1; }
        } else {
            lastEntered = f.entered;
            if (state == IDLE) {
                k = POSE_IDLE;
                var q = age / 6;
                n = q % 3;
                nextAge = (q + 1) * 6;
            } else if (state < IDLE) {
                k = state == ULTIMATE ? POSE_SUPER : state;
                var move = f.moves[state];
                if (age < move.startup) {
                    nextAge = move.startup;
                } else if (age < move.activeEnd) {
                    n = 1;
                    lunge = 8;
                    nextAge = move.activeEnd;
                } else {
                    n = 2;
                    nextAge = 0x7fffffff;
                }
            } else if (state == ADVANCE || state == RETREAT) {
                k = POSE_WALK;
                var q = age / 3;
                n = q % 3;
                if (state == RETREAT) { n = 2 - n; }
                nextAge = (q + 1) * 3;
            } else if (state == GUARD || state == BLOCKSTUN) {
                k = POSE_BLOCK;
                nextAge = 0x7fffffff;
            } else if (state == DASH || state == HOP) {
                k = POSE_DASH;
                var q = age / 3;
                n = q % 2;
                nextAge = (q + 1) * 3;
            } else if (state == HIT) {
                k = POSE_HIT;
                if (age < 4) { nextAge = 4; }
                else { n = 1; nextAge = 0x7fffffff; }
            } else if (state == WIN) {
                k = POSE_WIN;
                if (age < 9) { nextAge = 9; }
                else { n = 1; nextAge = 0x7fffffff; }
            } else if (state == RISE) {
                if (age < 3) { nextAge = 3; }
                else { n = 1; nextAge = 0x7fffffff; }
            } else {
                nextAge = 0x7fffffff;
            }
        }
        curLunge = lunge;
        var s = clips[k][n];
        if (k != playing || curClipFit == null) {
            playing = k;
            curClipFit = clipFit[k];
        }
        if (s != shown || curPoseFit == null) {
            shown = s;
            var bmp = frames[s];
            if (bmp != null) {
                curBmp = bmp;
                curDx = dxs[s];
                curDy = dys[s];
                curPoseFit = fit[s];
            } else {
                curBmp = null;
                curDx = dxs[idle0];
                curDy = dys[idle0];
                curPoseFit = fit[idle0];
            }
        }
    }

    function paintAt(dc as Graphics.Dc, f as Fighter, x, oy, z, sz, xfm as Graphics.AffineTransform, opts as Dictionary, state, age) {
        var bmp = curBmp;
        if (bmp == null) {
            var idx = shown;
            bmp = frames[idx];
            if (bmp != null) {
                curBmp = bmp;
                curDx = dxs[idx];
                curDy = dys[idx];
                curPoseFit = fit[idx];
            } else {
                if (refs[idx] > 0 && missing.indexOf(idx) < 0 && queue.indexOf(idx) < 0) {
                    missing.add(idx);
                    hasMissing = true;
                }
                bmp = fallback;
                if (bmp == null) { return; }
            }
        }
        var facing = f.facing;
        if (state < IDLE && curLunge != 0) { x += 8 * facing * z; }
        var y = oy + (370 - f.height) * z;
        if (state == DOWNED || state == KO) {
            y += z * (age < 6 ? age : 6) * 3;
        }
        xfm.setToScale(facing * sz, sz);
        dc.drawBitmap2((x + curDx * facing * z).toNumber(), (y + curDy * z).toNumber(), bmp, opts);
    }

    function paint(dc as Graphics.Dc, f as Fighter, ox, oy, z, sz, xfm as Graphics.AffineTransform, opts as Dictionary) {
        paintAt(dc, f, ox + f.x * z, oy, z, sz, xfm, opts, f.state, f.age);
    }
}

class Arena {
    var casts as Array<Cast>;
    var castA as Cast;
    var castB as Cast;
    var total = 1;
    var primes as Array = [];
    var scratch;
    var shadow;
    var scenery as Array<Array or Null> = [];
    var skyBmp = null;
    var skyX0 = 0.0;
    var skyY0 = 0.0;
    var skySx = 1.0;
    var skySy = 1.0;
    var skyW = 472.0;
    var skyH = 466.0;
    var skyInvW = 1.0;
    var skyInvH = 1.0;
    var skyT = 0.0;
    var bgLayers as Array = [];
    var bgN = 0;
    var bgCuts as Array = [];
    var foreBmp = null;
    var foreX0 = 0.0;
    var foreY0 = 0.0;
    var foreSx = 1.0;
    var foreSy = 1.0;
    var foreT = 0.0;
    var stage = -1;
    var stageMissing = 0;
    var stageQueue = 0;
    var stageRetryIn = 0;
    var names;
    var hudDc = null;
    var kind0 = HANA;
    var kind1 = KAIDEN;
    var cut = null;
    var streamed = -1;
    var banner = null;
    var bannerId = -1;
    var moveName = null;
    var cutKey = -1;
    var streaming = false;
    var poseWaited = 0;
    var xf = new Graphics.AffineTransform();
    var smooth as Dictionary, tinted as Dictionary;
    var cam = 0.0;
    var zoom = ZOOM_NEAR;
    var floorY = frameFloor(ZOOM_NEAR);
    var framed = 0;
    var ox = 233.0;
    var oy = floorY - 370.0 * ZOOM_NEAR;
    var shakeX = 0;
    var shakeY = 0;
    var shown0 = LIFE;
    var shown1 = LIFE;
    var clockKey = 0;
    var clockWaited = 0;
    var lastRem = -1;
    var barKey0 = -1;
    var barKey1 = -1;
    var barLife0 = -1;
    var barLife1 = -1;
    var barLen0 = -1;
    var barLen1 = -1;
    var barFull0 = false;
    var barFull1 = false;
    var barChg0 = -1;
    var barChg1 = -1;
    var winsDrawn0 = 0;
    var winsDrawn1 = 0;
    var barsWaited = 0;

    function initialize(hero) {
        kind0 = hero;
        kind1 = 1 - hero;
        names = warmBitmap(hero == HANA ? Rez.Drawables.hana_hud : Rez.Drawables.kaiden_hud);
        hudDc = names != null ? names.getDc() : null;
        castA = new Cast(hero);
        castB = new Cast(1 - hero);
        casts = [castA, castB];
        primes = [Rez.Drawables.CutHana, Rez.Drawables.CutKaiden];
        primes.addAll(CALLS);
        for (var i = 0; i < 2; i++) {
            primes.addAll(MOVE_NAMES[i]);
            var cast = casts[i];
            primes.add(cast.trails[0][0]);
            primes.add(cast.trails[1][0]);
            for (var n = 0; n < cast.frames.size(); n++) {
                if (cast.refs[n] == 0) { primes.add(cast.source[n][0]); }
            }
        }
        for (var i = 0; i < FX.size(); i++) {
            if (!FX[i][4]) { primes.add(FX[i][0]); }
        }
        try {
            scratch = Graphics.createBufferedBitmap({:width => 1, :height => 1}).get();
        } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
            scratch = null;
        }
        // One untransformed drawBitmap costs a fraction of a scaled drawBitmap2, and the stacked ellipses soften its edge.
        try {
            shadow = Graphics.createBufferedBitmap({:width => SHADOW_W, :height => SHADOW_H}).get();
            var sdc = shadow.getDc();
            sdc.setFill(0x4407051b);
            sdc.fillEllipse(SHADOW_W / 2, SHADOW_H / 2, 70, 10);
            sdc.setFill(0x4407051b);
            sdc.fillEllipse(SHADOW_W / 2, SHADOW_H / 2, 56, 7);
            sdc.setFill(0x5507051b);
            sdc.fillEllipse(SHADOW_W / 2, SHADOW_H / 2, 41, 5);
        } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
            shadow = null;
        }
        total = casts[0].queue.size() + casts[1].queue.size() + primes.size();
        smooth = {:transform => xf, :filterMode => Graphics.FILTER_MODE_BILINEAR};
        tinted = {:transform => xf, :filterMode => Graphics.FILTER_MODE_BILINEAR, :tintColor => 0xffffff};
    }

    function loaded() {
        return casts[0].loaded() && casts[1].loaded() && primes.size() == 0;
    }

    function loadNext() {
        for (var i = 0; i < 2; i++) {
            if (!casts[i].loaded()) {
                casts[i].loadNext();
                return;
            }
        }
        if (primes.size() > 0) { prime(); }
    }

    // A resource's first draw decodes it (about 0.6 us a pixel on the fenix 9 Pro); after that the watch keeps the
    // decoded pixels while the pool has room, and a reload costs about a twenty-fifth. So everything the fight streams
    // is drawn once here, behind the VS screen, and dropped.
    function prime() {
        var id = primes[primes.size() - 1];
        primes.remove(id);
        if (scratch == null) { return; }
        try {
            scratch.getDc().drawBitmap(0, 0, Application.loadResource(id));
        } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
        }
    }

    function loadStage(index) {
        stage = index;
        scenery = [];
        stageMissing = 0;
        stageQueue = 0;
        stageRetryIn = 0;
        for (var i = 0; i < 5; i++) {
            var item = STAGES[index][i] as Array or Null;
            var bmp = item == null ? null : warmBitmap(item[0]);
            if (bmp == null) {
                scenery.add(null);
                if (item != null) {
                    stageMissing |= 1 << i;
                    stageRetryIn = RETRY_FRAMES;
                }
                continue;
            }
            scenery.add([bmp, item[1], item[2], item[3].toFloat() / bmp.getWidth(), item[4].toFloat() / bmp.getHeight(), item[5]]);
        }
        indexLayers();
    }

    function loadStageLayer() {
        for (var i = 0; i < 5; i++) {
            var bit = 1 << i;
            if ((stageQueue & bit) != 0) {
                stageQueue &= ~bit;
                var item = STAGES[stage][i] as Array or Null;
                if (item == null || scenery[i] != null) { continue; }
                var bmp = warmBitmap(item[0]);
                if (bmp == null) {
                    stageMissing |= bit;
                    stageRetryIn = RETRY_FRAMES;
                    return;
                }
                scenery[i] = [bmp, item[1], item[2], item[3].toFloat() / bmp.getWidth(), item[4].toFloat() / bmp.getHeight(), item[5]];
                indexLayers();
                return;
            }
        }
    }

    function indexLayers() {
        var s0 = scenery[0];
        if (s0 != null) {
            var bmp = s0[0] as Graphics.BitmapType;
            skyBmp = bmp;
            skyX0 = s0[1] - 233.0;
            skyY0 = s0[2] - 370.0;
            skySx = s0[3] as Float;
            skySy = s0[4] as Float;
            skyW = bmp.getWidth() * skySx;
            skyH = bmp.getHeight() * skySy;
            skyInvW = 1.0 / bmp.getWidth();
            skyInvH = 1.0 / bmp.getHeight();
            skyT = (s0[5] as Float).toFloat();
        } else {
            skyBmp = null;
        }
        bgLayers = [];
        for (var i = 1; i < 4; i++) {
            var a = scenery[i];
            if (a != null) {
                var item = STAGES[stage][i] as Array;
                var top = a[2] - 370.0;
                bgLayers.add(a[0]);
                bgLayers.add(a[1] - 233.0);
                bgLayers.add(top);
                bgLayers.add(a[3] as Float);
                bgLayers.add(a[4] as Float);
                bgLayers.add((a[5] as Float).toFloat());
                bgLayers.add(item[3]);
                bgLayers.add(item[6] >= 0 ? top + item[6] : null);
                bgLayers.add(top + item[4]);
            }
        }
        bgN = bgLayers.size();
        bgCuts = new [bgN];
        var s4 = scenery[4];
        if (s4 != null) {
            foreBmp = s4[0];
            foreX0 = s4[1] - 233.0;
            foreY0 = s4[2] - 370.0;
            foreSx = s4[3] as Float;
            foreSy = s4[4] as Float;
            foreT = (s4[5] as Float).toFloat();
        } else {
            foreBmp = null;
        }
    }

    function call(id) {
        if (bannerId != id) {
            banner = null;
            bannerId = id;
            banner = overlay(CALLS[id]);
        }
        return banner;
    }

    // Null when the graphics pool can't hold it; the caller draws the overlay's words instead.
    function overlay(id) {
        try {
            return Application.loadResource(id);
        } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
            return null;
        }
    }

    function toX(wx) {
        return ox + wx * zoom;
    }

    function toY(y) {
        return oy + y * zoom;
    }

    // The floor's screen y at a zoom: as high as the stage's floor art still reaches the screen's bottom, and low
    // enough that a standing head stays under the HUD.
    function frameFloor(z) {
        var low = 466 - FLOOR_GROUND * z;
        var high = FLOOR_HUD + FLOOR_HEADROOM * z;
        return low > high ? low : high;
    }

    // The backdrop is the only opaque layer: keep it over every pixel whatever the shake and zoom.
    function drawBackdrop(dc as Graphics.Dc, z, cm, fy, skX, skY, xfm as Graphics.AffineTransform, opts as Dictionary) {
        if (skyT == 0.0 && z >= 1.01) {
            xfm.setToScale(skySx * z, skySy * z);
            dc.drawBitmap2((233.0 + skyX0 * z).toNumber(), (fy + skyY0 * z).toNumber(), skyBmp, opts);
            return;
        }
        var t = skyT;
        var dw = skyW * z;
        var dh = skyH * z;
        var x = 233.0 + (skyX0 - cm * t) * z + skX * t;
        var y = fy + skyY0 * z + skY * t;
        x = x > 0 ? 0.0 : (x < 466 - dw ? 466 - dw : x);
        y = y > 0 ? 0.0 : (y < 466 - dh ? 466 - dh : y);
        var left = x.toNumber();
        var top = y.toNumber();
        if (left > x) { left--; }
        if (top > y) { top--; }
        if (left + dw < 466) { dw = 466.0 - left; }
        if (top + dh < 466) { dh = 466.0 - top; }
        xfm.setToScale(dw * skyInvW, dh * skyInvH);
        dc.drawBitmap2(left, top, skyBmp, opts);
    }

    function retryStage() {
        stageRetryIn--;
        if (stageRetryIn <= 0) {
            stageQueue |= stageMissing;
            stageMissing = 0;
            streaming = true;
        }
    }

    function streamSlow(m as Match, key, ph, p as Fighter, c as Fighter, ps, cs, lead, slideOut) {
        streamed = key;
        // Streamed poses (super, win, next-round intro) load one part per frame via loadStep; during a cut-in
        // the obscured fighter drops its super clip until the slide-out, then prefetches its active pose so LIVE starts loaded.
        var needIntro = ph == TALK || ph == CALL || (ph == ROUND_END && !m.decided());
        var introNow = ph == TALK || ph == CALL;
        for (var i = 0; i < 2; i++) {
            var f = i == 0 ? p : c;
            var fs = i == 0 ? ps : cs;
            var cast = i == 0 ? castA : castB;
            var isSuper = fs == SUPER || fs == ULTIMATE;
            cast.need(POSE_WIN, fs == WIN, false);
            cast.need(POSE_INTRO, needIntro, introNow);
            cast.need(POSE_SUPER, isSuper && (ph != CUT_IN || f == lead), false);
            if (isSuper && slideOut && f != lead) {
                var mv = f.moves[fs];
                var n = f.age < mv.startup ? 0 : (f.age < mv.activeEnd ? 1 : 2);
                cast.pin(cast.clips[POSE_SUPER][n]);
            } else {
                cast.pin(-1);
            }
            cast.needTrail(ph == LIVE && isSuper);
        }
        streaming = !castA.loaded() || !castB.loaded() || stageQueue != 0;
        if (ph != CUT_IN) {
            cut = null;
            moveName = null;
            cutKey = -1;
        }
        if (ph == LIVE && banner != null) {
            banner = null;
            bannerId = -1;
        }
    }

    function loadStep(start) {
        if (!streaming) { return false; }
        if (!frameTakes(start, POSE_COST_MS, poseWaited, FRAME_WAITS)) {
            poseWaited++;
            return false;
        }
        poseWaited = 0;
        var c0 = castA;
        var c1 = castB;
        if (c0.fallback == null && !c0.posesLoaded()) { c0.loadPose(); }
        else if (c1.fallback == null && !c1.posesLoaded()) { c1.loadPose(); }
        else if (c0.frames[c0.shown] == null && c0.queue.indexOf(c0.shown) >= 0) { c0.loadPose(); }
        else if (c1.frames[c1.shown] == null && c1.queue.indexOf(c1.shown) >= 0) { c1.loadPose(); }
        else if (stageQueue != 0) { loadStageLayer(); }
        else if (!c0.posesLoaded()) { c0.loadPose(); }
        else if (!c1.posesLoaded()) { c1.loadPose(); }
        else if (c0.trailNeed != 0) { c0.loadTrail(); }
        else if (c1.trailNeed != 0) { c1.loadTrail(); }
        streaming = !c0.loaded() || !c1.loaded() || stageQueue != 0;
        return true;
    }

    function draw(dc as Graphics.Dc, m as Match, effects as Effects, now, start, ph, p as Fighter, c as Fighter, ps, cs, lead as Fighter or Null) {
        var cA = castA;
        var cB = castB;
        if (cA.hasMissing && cA.retry()) { streaming = true; }
        if (cB.hasMissing && cB.retry()) { streaming = true; }
        if (stageMissing != 0) { retryStage(); }
        var pTag = ps == WIN ? 1 : (ps == SUPER || ps == ULTIMATE ? 2 : 0);
        var cTag = cs == WIN ? 1 : (cs == SUPER || cs == ULTIMATE ? 2 : 0);
        var slideOut = ph == CUT_IN && m.ticks > 17;
        var lTag = ph == CUT_IN && lead != null ? (lead == p ? 1 : 2) + (slideOut ? 2 : 0) : 0;
        var sKey = ((lTag * 8 + ph) * 4 + pTag) * 4 + cTag;
        if (sKey != streamed) { streamSlow(m, sKey, ph, p, c, ps, cs, lead, slideOut); }
        var lens = (ph == CUT_IN || ph == ROUND_END || (lead != null && (lead.state == SUPER || lead.state == ULTIMATE))) ? effects.lens(m) : null;
        var px = p.x;
        var cx = c.x;
        var cm = cam;
        cm += ((lens != null ? lens[0] : (px + cx) * 0.5) - cm) * 0.35;
        cam = cm;
        var pa = p.age;
        if (ph == TALK || ph == CALL || p.entered != cA.lastEntered || pa >= cA.nextAge) { cA.choose(p, m, ph, ps, pa); }
        var ca = c.age;
        if (ph == TALK || ph == CALL || c.entered != cB.lastEntered || ca >= cB.nextAge) { cB.choose(c, m, ph, cs, ca); }
        var z = zoom;
        if (lens != null) {
            if (ph == ROUND_END) {
                var dp = px - cm;
                if (dp < 0) { dp = -dp; }
                var dcDist = cx - cm;
                if (dcDist < 0) { dcDist = -dcDist; }
                var op0 = cA.curPoseFit;
                var tp = dp / CAMERA_STEP;
                var np = tp.toNumber();
                var h0;
                if (np >= CAMERA_LAST) { h0 = op0[CAMERA_LAST] / 1000.0; }
                else {
                    var v0 = op0[np];
                    h0 = (v0 + (op0[np + 1] - v0) * (tp - np)) / 1000.0;
                }
                var op1 = cB.curPoseFit;
                var tc = dcDist / CAMERA_STEP;
                var nc = tc.toNumber();
                var h1;
                if (nc >= CAMERA_LAST) { h1 = op1[CAMERA_LAST] / 1000.0; }
                else {
                    var v1 = op1[nc];
                    h1 = (v1 + (op1[nc + 1] - v1) * (tc - nc)) / 1000.0;
                }
                var hard = h0 < h1 ? h0 : h1;
                var target = lens[1] < hard ? lens[1] : hard;
                z += (target - z) * 0.3;
                if (z > hard) { z = hard; }
            } else {
                z += (lens[1] - z) * 0.3;
            }
            framed = 0;
        } else {
            var dp = px - cm;
            if (dp < 0) { dp = -dp; }
            var dcDist = cx - cm;
            if (dcDist < 0) { dcDist = -dcDist; }
            var ac0 = cA.curClipFit;
            var tp = dp / CAMERA_STEP;
            var np = tp.toNumber();
            var s0z;
            if (np >= CAMERA_LAST) { s0z = ac0[CAMERA_LAST] / 1000.0; }
            else {
                var v0 = ac0[np];
                s0z = (v0 + (ac0[np + 1] - v0) * (tp - np)) / 1000.0;
            }
            var bc0 = cB.curClipFit;
            var tc = dcDist / CAMERA_STEP;
            var nc = tc.toNumber();
            var s1z;
            if (nc >= CAMERA_LAST) { s1z = bc0[CAMERA_LAST] / 1000.0; }
            else {
                var v1 = bc0[nc];
                s1z = (v1 + (bc0[nc + 1] - v1) * (tc - nc)) / 1000.0;
            }
            var soft = s0z < s1z ? s0z : s1z;
            if (soft > ZOOM_NEAR) { soft = ZOOM_NEAR; }
            z += (soft - z) * (soft < z ? 0.35 : 0.1);
            var fr = framed;
            if ((fr > 8 || ph == ROUND_END) && (z > soft || cA.curBmp == null || cB.curBmp == null)) {
                var op0 = cA.curPoseFit;
                var h0;
                if (np >= CAMERA_LAST) { h0 = op0[CAMERA_LAST] / 1000.0; }
                else {
                    var u0 = op0[np];
                    h0 = (u0 + (op0[np + 1] - u0) * (tp - np)) / 1000.0;
                }
                var op1 = cB.curPoseFit;
                var h1;
                if (nc >= CAMERA_LAST) { h1 = op1[CAMERA_LAST] / 1000.0; }
                else {
                    var u1 = op1[nc];
                    h1 = (u1 + (op1[nc + 1] - u1) * (tc - nc)) / 1000.0;
                }
                var hard = h0 < h1 ? h0 : h1;
                if (hard > ZOOM_NEAR) { hard = ZOOM_NEAR; }
                if (z > hard) { z = hard; }
            }
            framed = fr + 1;
        }
        zoom = z;
        var low = 466.0 - FLOOR_GROUND * z;
        var high = FLOOR_HUD + FLOOR_HEADROOM * z;
        var fy = low > high ? low : high;
        floorY = fy;
        var skX = effects.shakeX;
        var skY = effects.shakeY;
        shakeX = skX;
        shakeY = skY;
        var px0 = 233.0 - cm * z + skX;
        var py0 = fy - 370.0 * z + skY;
        ox = px0;
        oy = py0;
        if (streaming && ph == LIVE) {
            if (ps < IDLE && cA.curBmp == null && cA.queue.indexOf(cA.shown) >= 0) {
                cA.loadPose();
                jobIn = start;
                poseWaited = 0;
                streaming = !cA.loaded() || !cB.loaded() || stageQueue != 0;
            }
            if (cs < IDLE && cB.curBmp == null && cB.queue.indexOf(cB.shown) >= 0) {
                cB.loadPose();
                jobIn = start;
                poseWaited = 0;
                streaming = !cA.loaded() || !cB.loaded() || stageQueue != 0;
            }
        }
        if (effects.impactFrames > 0 && lead != null) {
            effects.drawImpactFrame(dc, self, m);
            effects.impactFrames--;
            hud(dc, m, p, c, now, start);
            return;
        }
        var xfm = xf;
        var opts = smooth;
        var bg = bgLayers;
        var n = bgN;
        // Each layer is clipped where the solid rows of a layer in front of it span the screen. Under the lowest of
        // those layers' soft bottom edges, which shake lifts off the screen, the sky is drawn again.
        var cuts = bgCuts;
        var cut = 466;
        var band = 466;
        for (var j = n - 9; j >= 0; j -= 9) {
            cuts[j] = cut;
            var solid = bg[j + 7];
            if (solid != null) {
                var t = bg[j + 5] as Float;
                var lx = 233.0 + (bg[j + 1] - cm * t) * z + skX * t;
                if (lx <= -2.0 && lx + bg[j + 6] * z >= 468.0) {
                    var dy = fy + skY * t;
                    var y = (dy + solid * z).toNumber() + 2;
                    if (y < cut) {
                        cut = y > 0 ? y : 1;
                        y = (dy + bg[j + 8] * z).toNumber() - 2;
                        if (y < band) { band = y; }
                    }
                }
            }
        }
        var clipY = 466;
        if (cut < 466) {
            clipY = cut;
            dc.setClip(0, 0, 466, cut);
        }
        if (skyBmp != null) { drawBackdrop(dc, z, cm, fy, skX, skY, xfm, opts); }
        if (ps == ULTIMATE || cs == ULTIMATE) { effects.drawSky(dc, self, m); }
        for (var j = 0; j < n; j += 9) {
            cut = cuts[j];
            if (cut != clipY) {
                clipY = cut;
                if (cut < 466) { dc.setClip(0, 0, 466, cut); }
                else {
                    if (band < 466 && skyBmp != null) {
                        dc.setClip(0, band, 466, 466 - band);
                        drawBackdrop(dc, z, cm, fy, skX, skY, xfm, opts);
                    }
                    dc.clearClip();
                }
            }
            var t = bg[j + 5] as Float;
            var ly = fy + bg[j + 2] * z + skY * t;
            if (ly >= 466.0) { continue; }
            xfm.setToScale(bg[j + 3] * z, bg[j + 4] * z);
            dc.drawBitmap2((233.0 + (bg[j + 1] - cm * t) * z + skX * t).toNumber(), ly.toNumber(), bg[j], opts);
        }
        if (ps == SUPER || ps == ULTIMATE || ps == ANTIAIR || cs == SUPER || cs == ULTIMATE || cs == ANTIAIR) {
            effects.drawBehind(dc, self, m);
        }
        var sh = shadow;
        var shY = (py0 + 371.0 * z).toNumber() - 12;
        var sz = z * INV_POSE_SCALE;
        var cFirst = lead == null || lead != c;
        var f0 = cFirst ? c : p;
        var f1 = cFirst ? p : c;
        var ca0 = cFirst ? cB : cA;
        var ca1 = cFirst ? cA : cB;
        var s0 = cFirst ? cs : ps;
        var s1 = cFirst ? ps : cs;
        var a0 = cFirst ? ca : pa;
        var a1 = cFirst ? pa : ca;
        var fx0 = px0 + (cFirst ? cx : px) * z;
        var fx1 = px0 + (cFirst ? px : cx) * z;
        var trail = effects.hasTrail;
        if (sh != null) { dc.drawBitmap(fx0.toNumber() - 72, shY, sh); }
        if (trail || s0 == DASH || ((s0 == SUPER || s0 == ULTIMATE) && ph == LIVE)) { effects.drawTrail(dc, self, ca0, f0, m); }
        ca0.paintAt(dc, f0, fx0, py0, z, sz, xfm, opts, s0, a0);
        if (sh != null) { dc.drawBitmap(fx1.toNumber() - 72, shY, sh); }
        if (trail || s1 == DASH || ((s1 == SUPER || s1 == ULTIMATE) && ph == LIVE)) { effects.drawTrail(dc, self, ca1, f1, m); }
        ca1.paintAt(dc, f1, fx1, py0, z, sz, xfm, opts, s1, a1);
        var fb = foreBmp;
        if (fb != null) {
            var ft = foreT;
            var foreY = fy + foreY0 * z + skY * ft;
            if (foreY < 466.0) {
                xfm.setToScale(foreSx * z, foreSy * z);
                dc.drawBitmap2((233.0 + (foreX0 - cm * ft) * z + skX * ft).toNumber(), foreY.toNumber(), fb, opts);
            }
        }
        effects.drawFront(dc, self, m, ph, p, ps, c, cs, lead, z, px0, py0);
        if (ph != TALK) { hud(dc, m, p, c, now, start); }
        if (ph == CUT_IN) { cutIn(dc, m, effects, start); }
        else if (ph == CALL) { roundCall(dc, m); }
        else if (ph == ROUND_END && m.ticks >= 8) { finishCall(dc, m); }
    }

    function stamp(dc as Graphics.Dc, id, y, age) {
        var bmp = call(id);
        if (bmp == null) {
            dc.setColor(0xffffe9b8, -1);
            dc.drawText(233, y, Graphics.FONT_LARGE, CALL_TEXTS[id], Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
            return;
        }
        var scale = age < 5 ? 2.2 - age * 0.24 : 1.0;
        var w = bmp.getWidth();
        var h = bmp.getHeight();
        xf.setToScale(scale, scale);
        dc.drawBitmap2((233 - w * scale / 2).toNumber(), (y - h * scale / 2).toNumber(), bmp, smooth);
    }

    function roundCall(dc as Graphics.Dc, m as Match) {
        var fight = m.fightAt();
        if (m.ticks < fight) {
            stamp(dc, m.round >= 3 ? 2 : m.round - 1, 214, m.ticks);
            dc.setColor(0xffe9b8, -1);
            dc.drawText(233, 252, Graphics.FONT_XTINY, STAGE_NAMES[stage], Graphics.TEXT_JUSTIFY_CENTER);
        } else {
            stamp(dc, CALL_FIGHT, 222, m.ticks - fight);
        }
    }

    function finishCall(dc as Graphics.Dc, m as Match) {
        var id = m.remaining == 0 ? CALL_TIME : CALL_KO;
        if (m.ticks >= PERFECT_AT && m.lead.life == LIFE) { id = CALL_PERFECT; }
        stamp(dc, id, 214, m.ticks - (id == CALL_PERFECT ? PERFECT_AT : 8));
    }

    function cutIn(dc as Graphics.Dc, m as Match, effects as Effects, start) {
        var kind = m.lead.kind;
        var tier = m.lead.state == ULTIMATE ? 1 : 0;
        var t = m.ticks;
        // Keyed by fighter and tier, not by phase: two cut-ins can follow with no LIVE frame drawn between them.
        if (cutKey != kind * 2 + tier) {
            cutKey = kind * 2 + tier;
            cut = null;
            moveName = null;
        }
        var slide = t < 6 ? (6 - t) * 80 : (t > 17 ? (t - 17) * -95 : 0);
        var onScreen = slide < 466 && slide > -466;
        if (cut == null && onScreen) {
            cut = overlay(kind == HANA ? Rez.Drawables.CutHana : Rez.Drawables.CutKaiden);
            if (cut == null) { cut = false; }
            else { jobIn = start; }
        }
        if (slide == 0 && cut != false && cut != null) {
            dc.setFill(0xc0000000);
            dc.fillRectangle(0, 150, 466, 5);
            dc.fillRectangle(0, 310, 466, 6);
        } else {
            var sb = effects.shadeBand;
            if (sb != null) {
                effects.xf.setToScale(116.5, 41.5);
                dc.drawBitmap2(0, 150, sb, effects.point);
            } else {
                dc.setFill(0xc0000000);
                dc.fillRectangle(0, 150, 466, 166);
            }
        }
        if (onScreen && cut != false && cut != null) {
            var strip = cut as Graphics.BitmapType;
            xf.setToScale(466.0 / strip.getWidth(), 155.0 / strip.getHeight());
            dc.drawBitmap2(kind == HANA ? slide : -slide, 155, strip, smooth);
        }
        if (moveName == null && t >= 4) {
            moveName = overlay(MOVE_NAMES[kind][tier]);
            if (moveName == null) { moveName = false; }
            else { jobIn = start; }
            if (DIAGNOSTICS) { System.println("cut-in name " + kind + " " + tier); }
        }
        if (t >= 4 && moveName != false && moveName != null) {
            dc.drawBitmap(233 - (moveName as Graphics.BitmapType).getWidth() / 2 - slide / 2, 302, moveName);
        } else if (t >= 4) {
            dc.setColor(0xffffff, -1);
            dc.drawText(233 - slide / 2, 302, Graphics.FONT_TINY, MOVE_TEXTS[kind][tier], Graphics.TEXT_JUSTIFY_CENTER);
        }
    }

    // The static HUD frame, bars and round clock live in one 340x86 buffer (`names`), so normal frames pay one
    // drawBitmap instead of three. Changed fighter bars and clock ticks repaint in place incrementally when the
    // frame has room; draining trails and white blink phases draw live on top.
    function hud(dc as Graphics.Dc, m as Match, p as Fighter, c as Fighter, now, start) {
        var pLife = p.life;
        var cLife = c.life;
        var s0 = shown0;
        if (s0 > pLife) {
            s0 -= (s0 - pLife + 15) / 16;
            shown0 = s0;
        } else if (s0 != pLife) {
            s0 = pLife;
            shown0 = s0;
        }
        var s1 = shown1;
        if (s1 > cLife) {
            s1 -= (s1 - cLife + 15) / 16;
            shown1 = s1;
        } else if (s1 != cLife) {
            s1 = cLife;
            shown1 = s1;
        }
        var pMeter = p.meter;
        var cMeter = c.meter;
        var hudBmp = names;
        if (hudBmp == null) {
            var secs = (m.remaining + 29) / HZ;
            drawLiveSide(dc, 0, kind0, now, pLife, pMeter, p.wins, s0, false);
            drawLiveSide(dc, 1, kind1, now, cLife, cMeter, c.wins, s1, false);
            dc.setColor(m.remaining < 10 * HZ ? 0xffff5a5a : 0xffffff, -1);
            dc.drawText(233, 60, Graphics.FONT_SMALL, secs.toString(), Graphics.TEXT_JUSTIFY_CENTER);
            return;
        }
        var pWins = p.wins;
        var cWins = c.wins;
        var k0 = ((pLife * 128 + pMeter) * 4) + pWins;
        var k1 = ((cLife * 128 + cMeter) * 4) + cWins;
        var dirty0 = k0 != barKey0;
        var dirty1 = k1 != barKey1;
        if (dirty0 || dirty1) {
            if (barKey0 < 0 || frameTakes(start, BARS_STEP_MS, barsWaited, BARS_WAITS)) {
                barsWaited = 0;
                var hdc = hudDc as Graphics.Dc;
                if (dirty0) {
                    paintHudSide(hdc, 0, kind0, pLife, pMeter, pWins);
                    barKey0 = k0;
                    barLife0 = pLife;
                    dirty0 = false;
                    if (barKey1 < 0) {
                        paintHudSide(hdc, 1, kind1, cLife, cMeter, cWins);
                        barKey1 = k1;
                        barLife1 = cLife;
                        dirty1 = false;
                    }
                } else {
                    paintHudSide(hdc, 1, kind1, cLife, cMeter, cWins);
                    barKey1 = k1;
                    barLife1 = cLife;
                    dirty1 = false;
                }
            } else {
                barsWaited++;
            }
        }
        var rem = m.remaining;
        if (rem != lastRem) {
            var secs = (rem + 29) / HZ;
            var cKey = rem < 10 * HZ ? -1 - secs : 1 + secs;
            if (cKey != clockKey) {
                if (clockKey == 0 || frameTakes(start, CLOCK_COST_MS, clockWaited, FRAME_WAITS)) {
                    clockKey = cKey;
                    lastRem = rem;
                    clockWaited = 0;
                    var cdc = hudDc as Graphics.Dc;
                    cdc.setFill(0xff110f27);
                    // Two-digit FONT_SMALL reaches x 148..193, y 30..60; these stay inside the hexagon's dark interior.
                    cdc.fillRectangle(143, 25, 54, 33);
                    cdc.fillRectangle(146, 58, 48, 4);
                    cdc.setColor(cKey < 0 ? 0xffff5a5a : 0xffffff, -1);
                    cdc.drawText(170, 18, Graphics.FONT_SMALL, secs.toString(), Graphics.TEXT_JUSTIFY_CENTER);
                } else {
                    clockWaited++;
                }
            } else {
                lastRem = rem;
            }
        }
        dc.drawBitmap(HUD_X, HUD_Y, hudBmp);
        var pFull = pMeter == FULL;
        if (s0 > pLife || (pLife <= DESPERATE && pLife > 0 && (now / 200) % 2 == 0) || (pFull && (now / 120) % 2 == 0) ||
            (dirty0 && (barLife0 != pLife || (pLife > 0 && barFull0 != pFull) || (pFull && barChg0 != 128) || (barChg0 == 128 && !pFull)))) {
            drawLiveSide(dc, 0, kind0, now, pLife, pMeter, pWins, s0, true);
        }
        var cFull = cMeter == FULL;
        if (s1 > cLife || (cLife <= DESPERATE && cLife > 0 && (now / 200) % 2 == 0) || (cFull && (now / 120) % 2 == 0) ||
            (dirty1 && (barLife1 != cLife || (cLife > 0 && barFull1 != cFull) || (cFull && barChg1 != 128) || (barChg1 == 128 && !cFull)))) {
            drawLiveSide(dc, 1, kind1, now, cLife, cMeter, cWins, s1, true);
        }
    }

    function paintHudSide(dc as Graphics.Dc, i, kind, life, meter, wins) {
        var color = kind == HANA ? 0xff51ffce : 0xffff3257;
        var full = meter == FULL;
        var len = life * 127 / LIFE;
        var oldLen = i == 0 ? barLen0 : barLen1;
        var oldFull = i == 0 ? barFull0 : barFull1;
        if (len != oldLen || (len > 0 && full != oldFull)) {
            if (oldLen < 0) {
                if (len < 127) {
                    dc.setFill(0xff403349);
                    dc.fillRectangle(i == 0 ? 11 : 202 + len, 37, 127 - len, 14);
                }
                if (len > 0) {
                    var lx = i == 0 ? 138 - len : 202;
                    dc.setFill(color);
                    dc.fillRectangle(lx, 37, len, 14);
                    dc.setFill(full ? 0xffffe690 : 0xfff0ffff);
                    dc.fillRectangle(lx, 37, len, 3);
                }
            } else if (len < oldLen) {
                dc.setFill(0xff403349);
                dc.fillRectangle(i == 0 ? 138 - oldLen : 202 + len, 37, oldLen - len, 14);
                if (len > 0 && full != oldFull) {
                    dc.setFill(full ? 0xffffe690 : 0xfff0ffff);
                    dc.fillRectangle(i == 0 ? 138 - len : 202, 37, len, 3);
                }
            } else if (len > oldLen) {
                var lx = i == 0 ? 138 - len : 202;
                dc.setFill(color);
                dc.fillRectangle(lx, 37, len, 14);
                dc.setFill(full ? 0xffffe690 : 0xfff0ffff);
                dc.fillRectangle(lx, 37, len, 3);
            } else {
                dc.setFill(full ? 0xffffe690 : 0xfff0ffff);
                dc.fillRectangle(i == 0 ? 138 - len : 202, 37, len, 3);
            }
            if (i == 0) {
                barLen0 = len;
                barFull0 = full;
            } else {
                barLen1 = len;
                barFull1 = full;
            }
        }
        var chg = full ? 128 : meter * 127 / FULL;
        var oldChg = i == 0 ? barChg0 : barChg1;
        if (chg != oldChg) {
            if (chg == 128) {
                dc.setFill(0xffffd65c);
                dc.fillRectangle(i == 0 ? 11 : 202, 55, 127, 4);
            } else if (oldChg < 0 || oldChg == 128 || chg < oldChg) {
                if (chg < 127) {
                    dc.setFill(0xff2a2236);
                    dc.fillRectangle(i == 0 ? 11 : 202 + chg, 55, 127 - chg, 4);
                }
                if (chg > 0) {
                    dc.setFill(color);
                    dc.fillRectangle(i == 0 ? 138 - chg : 202, 55, chg, 4);
                }
            } else {
                dc.setFill(color);
                dc.fillRectangle(i == 0 ? 138 - chg : 202 + oldChg, 55, chg - oldChg, 4);
            }
            if (i == 0) { barChg0 = chg; } else { barChg1 = chg; }
        }
        if (wins > (i == 0 ? winsDrawn0 : winsDrawn1)) {
            if (i == 0) { winsDrawn0 = wins; } else { winsDrawn1 = wins; }
            dc.setFill(0xffffe690);
            dc.fillCircle(i == 0 ? 120 : 220, 67, 6);
        }
    }

    function drawLiveSide(dc as Graphics.Dc, i, kind, now, life, meter, wins, shown, cachedOnly) {
        var full = meter == FULL;
        var color = kind == HANA ? 0xff51ffce : 0xffff3257;
        var len = life * 127 / LIFE;
        if (cachedOnly) {
            var cached = i == 0 ? barLife0 : barLife1;
            var bLen = i == 0 ? barLen0 : barLen1;
            var bFull = i == 0 ? barFull0 : barFull1;
            var bChg = i == 0 ? barChg0 : barChg1;
            if (cached < 0) { cached = 0; }
            if (cached < shown) { cached = shown; }
            var trail = cached * 127 / LIFE;
            if (trail > len) {
                dc.setFill(0xffff9b3d);
                dc.fillRectangle(i == 0 ? 201 - trail : 265 + len, 79, trail - len, 14);
            }
            if (len > 0) {
                var lx = i == 0 ? 201 - len : 265;
                if (life <= DESPERATE && (now / 200) % 2 == 0) {
                    // 0xffffffff equals COLOR_TRANSPARENT (-1) in Monkey C setFill; use 0xfffefefe for solid white.
                    dc.setFill(0xfffefefe);
                    dc.fillRectangle(lx, 79, len, 14);
                } else if (bLen < len) {
                    dc.setFill(color);
                    dc.fillRectangle(lx, 79, len, 14);
                    dc.setFill(full ? 0xffffe690 : 0xfff0ffff);
                    dc.fillRectangle(lx, 79, len, 3);
                } else if (bFull != full) {
                    dc.setFill(full ? 0xffffe690 : 0xfff0ffff);
                    dc.fillRectangle(lx, 79, len, 3);
                }
            }
            if (full) {
                var flashW = (now / 120) % 2 == 0;
                if (flashW || bChg != 128) {
                    dc.setFill(flashW ? 0xfffefefe : 0xffffd65c);
                    dc.fillRectangle(i == 0 ? 74 : 265, 97, 127, 4);
                }
            } else if (bChg == 128) {
                var chg = meter * 127 / FULL;
                if (chg < 127) {
                    dc.setFill(0xff2a2236);
                    dc.fillRectangle(i == 0 ? 74 : 265 + chg, 97, 127 - chg, 4);
                }
                if (chg > 0) {
                    dc.setFill(color);
                    dc.fillRectangle(i == 0 ? 201 - chg : 265, 97, chg, 4);
                }
            }
            return;
        }
        if (len > 0) {
            var lx = i == 0 ? 201 - len : 265;
            dc.setFill(color);
            dc.fillRectangle(lx, 79, len, 14);
            dc.setFill(full ? 0xffffe690 : 0xfff0ffff);
            dc.fillRectangle(lx, 79, len, 3);
        }
        var charge = meter * 127 / FULL;
        if (charge > 0) {
            dc.setFill(full ? ((now / 120) % 2 == 0 ? 0xfffefefe : 0xffffd65c) : color);
            dc.fillRectangle(i == 0 ? 201 - charge : 265, 97, charge, 4);
        }
        if (wins > 0) {
            dc.setFill(0xffffe690);
            dc.fillCircle(i == 0 ? 183 : 283, 109, 6);
        }
    }
}
