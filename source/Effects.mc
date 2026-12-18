import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;

const PARTICLES = 12;
const RINGS = 5;
const DIRS_X = [1.0, 0.92, 0.71, 0.38, 0.0, -0.38, -0.71, -0.92, -1.0, -0.92, -0.71, -0.38, 0.0, 0.38, 0.71, 0.92];
const DIRS_Y = [0.0, 0.38, 0.71, 0.92, 1.0, 0.92, 0.71, 0.38, 0.0, -0.38, -0.71, -0.92, -1.0, -0.92, -0.71, -0.38];
const MINT = 0xff50ffcb;
const CRIMSON = 0xffff3657;
const GOLD = 0xffffd36b;
const VIOLET = 0xffb04cff;
const KO_TICKS = 30;
const CUT_COST_MS = 5;
const HIT_SOUNDS = [
    [SFX_HIT_LIGHT, SFX_HIT_MEDIUM, SFX_HIT_HEAVY, SFX_HEART_IMPACT, SFX_HIT_HEAVY, SFX_LOGOS_BLOOM, SFX_LOGOS_BLOOM],
    [SFX_HIT_LIGHT, SFX_HIT_MEDIUM, SFX_HIT_HEAVY, SFX_LANCE_IMPACT, SFX_HIT_HEAVY, SFX_CROWN, SFX_CROWN]];
const HIT_VIBES = [
    [VIBE_JAB, VIBE_KICK, VIBE_HEAVY, VIBE_HEART, VIBE_LOTUS, VIBE_BLOOM, VIBE_DAWN],
    [VIBE_JAB, VIBE_KICK, VIBE_HEAVY, VIBE_LANCE, VIBE_SIGIL, VIBE_CROWN, VIBE_MALDEK]];
const HIT_SHAKES = [2, 4, 8, 6, 7, 14, 22];
const BURST_SIZES = [1.1, 1.4, 2.0, 2.2, 2.0, 3.4, 4.2];
enum { SPARK, DEBRIS, PULL }
enum { STK_WHITE, STK_MINT, STK_HANA_ALT, STK_CRIMSON, STK_KAIDEN_ALT, STK_GOLD, STK_VIOLET, STK_ABYSS, STK_SPEED_HANA, STK_SPEED_KAIDEN, STK_BLACK }

function solidShade(argb) {
    try {
        var b = Graphics.createBufferedBitmap({:width => 4, :height => 4}).get();
        var d = b.getDc();
        d.setFill(argb);
        d.fillRectangle(0, 0, 4, 4);
        return b;
    } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
        return null;
    }
}

function tintCopy(src, w, h, color) {
    if (src == null) { return null; }
    try {
        var b = Graphics.createBufferedBitmap({:width => w, :height => h}).get();
        b.getDc().drawBitmap2(0, 0, src, {:tintColor => color});
        return b;
    } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
        return null;
    }
}

class Effects {
    var feedback as Feedback;
    var strips as Array;
    var pivots as Array = new [FX.size() * 2];
    var fxCounts as Array = new [FX.size()];
    var fxInvW as Array = new [FX.size()];
    var fxInvH as Array = new [FX.size()];
    var residentMask = 0;
    var dirsX as Array = DIRS_X;
    var dirsY as Array = DIRS_Y;
    var sparkOx as Array = new [16];
    var sparkOy as Array = new [16];
    var cutting as Array = [];
    var loading as Array = [];
    var busy = false;
    var deferred = 0;
    var pending as Array or Null = null;
    var glow;
    var hot;
    var streak;
    var rays;
    var beams as Array;
    var streaks as Array;
    var shadeDark;
    var shadeGold;
    var shadeBand;
    var shadeBlack;
    var xf = new Graphics.AffineTransform();
    var point as Dictionary;
    var stretch as Dictionary;
    var tinted as Dictionary;
    var dot as Dictionary = {:tintColor => 0xffffff};
    var seen0 = 0;
    var seen1 = 0;
    var pMeter = 0;
    var impacts = 0;
    var phase = -1;
    var cueKey = -1;
    var cued = 0;
    var second = 99;
    var shake = 0.0;
    var shakeX = 0;
    var shakeY = 0;
    var flash = 0;
    var flashColor = 0xffffff;
    var impactFrames = 0;
    var spin = 0;
    var pMeta as Array = new [PARTICLES];
    var pX as Array = new [PARTICLES];
    var pY as Array = new [PARTICLES];
    var pVx as Array = new [PARTICLES];
    var pVy as Array = new [PARTICLES];
    var pCol as Array = new [PARTICLES];
    var pBmp as Array = new [PARTICLES];
    var pAng as Array = new [PARTICLES];
    var pOx as Array = new [PARTICLES];
    var pOy as Array = new [PARTICLES];
    var next = 0;
    var pUsed = 0;
    var partsUntil = 0;
    var ringsUntil = 0;
    var needs = -1;
    var staged = 0;
    var hex as Array = [[[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]]];
    var hexKey = -1;
    var ringX as Array = new [RINGS];
    var ringY as Array = new [RINGS];
    var ringBorn as Array = new [RINGS];
    var ringLife as Array = new [RINGS];
    var ringSize as Array = new [RINGS];
    var ringTint as Array = new [RINGS];
    var ringFlat as Array = new [RINGS];
    var ringNext = 0;
    var trails as Array<Array> = [[], []];
    var hasTrail = false;
    var seed = 7;

    function initialize(fb as Feedback) {
        feedback = fb;
        glow = warmBitmap(Rez.Drawables.FxGlow);
        hot = warmBitmap(Rez.Drawables.FxHot);
        streak = warmBitmap(Rez.Drawables.FxStreak);
        rays = warmBitmap(Rez.Drawables.FxRays);
        beams = [warmBitmap(Rez.Drawables.BeamMint), warmBitmap(Rez.Drawables.BeamGold),
                 warmBitmap(Rez.Drawables.BeamRuby), warmBitmap(Rez.Drawables.BeamVoid)];
        streaks = [streak,
            tintCopy(streak, 32, 8, MINT), tintCopy(streak, 32, 8, 0xfffff090),
            tintCopy(streak, 32, 8, CRIMSON), tintCopy(streak, 32, 8, 0xffffa850),
            tintCopy(streak, 32, 8, GOLD), tintCopy(streak, 32, 8, VIOLET),
            tintCopy(streak, 32, 8, 0xff9b4dff), tintCopy(streak, 32, 8, 0xfffff0c0),
            tintCopy(streak, 32, 8, 0xffff5a78), tintCopy(streak, 32, 8, 0xff000000)];
        shadeDark = solidShade(0x50000000);
        shadeGold = solidShade(0x30ffe7a0);
        shadeBand = solidShade(0xc0000000);
        shadeBlack = solidShade(0xff000000);
        point = {:transform => xf};
        stretch = {:transform => xf, :filterMode => Graphics.FILTER_MODE_BILINEAR};
        tinted = {:transform => xf, :filterMode => Graphics.FILTER_MODE_BILINEAR, :tintColor => 0xffffff};
        for (var d = 0; d < 16; d++) {
            var a = d * 0.3927;
            var ca = Math.cos(a);
            var sa = Math.sin(a);
            sparkOx[d] = -16.0 * ca + 3.6 * sa;
            sparkOy[d] = -16.0 * sa - 3.6 * ca;
        }
        strips = new [FX.size()];
        for (var i = 0; i < FX.size(); i++) {
            var row = FX[i];
            pivots[i * 2] = -row[5];
            pivots[i * 2 + 1] = -row[6];
            fxCounts[i] = row[3];
            fxInvW[i] = 1.0 / row[1];
            fxInvH[i] = 2.0 / row[2];
            if (row[4]) {
                residentMask |= 1 << i;
                load(i);
            }
        }
        while (cutting.size() > 0) { cutNext(false); }
        for (var i = 0; i < PARTICLES; i++) {
            pMeta[i] = 0;
            pX[i] = 0.0;
            pY[i] = 0.0;
            pVx[i] = 0.0;
            pVy[i] = 0.0;
            pCol[i] = 0;
            pBmp[i] = null;
            pAng[i] = 0.0;
            pOx[i] = 0.0;
            pOy[i] = 0.0;
        }
        for (var i = 0; i < RINGS; i++) {
            ringLife[i] = 0;
            ringBorn[i] = 0;
        }
    }

    // An effect's frames come as one strip resource; each frame is cut into its own buffer, one per frame,
    // and the resource goes when the last is cut.
    function load(id) {
        var row = FX[id];
        var res = null;
        try {
            res = Application.loadResource(row[0]);
        } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
            return;
        }
        var list = new [row[3]];
        strips[id] = list;
        for (var k = 0; k < row[3]; k++) { cutting.add([id, list, res, k, null]); }
        busy = true;
    }

    // A frame that had to take the job creates the buffer and leaves the draw into it to the next step: each
    // half costs about what a hit's sound and buzz do, where the whole cut would be the frame's worst spike.
    function cutNext(half) {
        while (cutting.size() > 0) {
            var c = cutting[0] as Array;
            if (strips[c[0]] != c[1]) {
                cutting.remove(c);
                continue;
            }
            var row = FX[c[0]] as Array;
            try {
                if (c[4] == null) {
                    c[4] = Graphics.createBufferedBitmap({:width => row[1], :height => row[2]}).get();
                    if (half) { return; }
                }
                (c[4] as Graphics.BufferedBitmap).getDc().drawBitmap(-c[3] * row[1], 0, c[2]);
                var list = c[1] as Array;
                list[c[3]] = c[4];
            } catch (e instanceof Graphics.OutOfGraphicsMemoryException) {
            if (DIAGNOSTICS) { $.gRefused++; }
            }
            cutting.remove(c);
            busy = loading.size() > 0 || cutting.size() > 0;
            return;
        }
        busy = loading.size() > 0;
    }

    function want(id, on) {
        if ((residentMask & (1 << id)) != 0) { return; }
        if (on == 1) {
            if (strips[id] == null && loading.indexOf(id) < 0) {
                loading.add(id);
                busy = true;
            }
        } else {
            strips[id] = null;
            loading.remove(id);
            for (var k = cutting.size() - 1; k >= 0; k--) {
                if ((cutting[k] as Array)[0] == id) { cutting.remove(cutting[k]); }
            }
            busy = loading.size() > 0 || cutting.size() > 0;
        }
    }

    // One cut or one load a frame, at the end of the frame and only while it has room; finishes cutting the
    // loaded strip before loading the next so at most one uncut strip resource lives in the pool at once.
    function loadStep(start) {
        if (!busy) { return; }
        var forced = System.getTimer() - start + CUT_COST_MS > FRAME_WORK_MS;
        if (!frameTakes(start, CUT_COST_MS, deferred, FRAME_WAITS)) {
            deferred++;
            return;
        }
        deferred = 0;
        if (cutting.size() > 0) {
            cutNext(forced);
        } else if (loading.size() > 0) {
            var id = loading[0];
            loading.remove(id);
            load(id);
            busy = loading.size() > 0 || cutting.size() > 0;
        } else {
            busy = false;
        }
    }

    // The move effects live in the graphics pool only while a fighter is in a move that draws them.
    // During a cut-in only the lead fighter's effects stay staged so counter-ultimates stay under pool budget.
    function stage(m as Match, key, lead, p as Fighter, c as Fighter, ps, cs) {
        needs = key;
        var mask = 0;
        for (var i = 0; i < 2; i++) {
            var f = i == 0 ? p : c;
            if (lead != 0 && f != m.lead) { continue; }
            var s = i == 0 ? ps : cs;
            var hana = f.kind == HANA;
            if (s == SPECIAL) { mask |= 1 << (hana ? FX_HEART_RAY : FX_ORION_LANCE); }
            else if (s == ANTIAIR) { mask |= 1 << (hana ? FX_LOTUS : FX_SIGIL); }
            else if (s == DASH) { mask |= 1 << (hana ? FX_VEIL : FX_ABYSS); }
            else if (s == SUPER || s == ULTIMATE) {
                mask |= 1 << (hana ? FX_BEAM_LIGHT : FX_BEAM_DARK);
                if (hana) { mask |= 1 << (s == ULTIMATE ? FX_SUN : FX_LOTUS); }
                else { mask |= (1 << FX_CROWN) | (s == ULTIMATE ? 1 << FX_PLANET : 0); }
            }
        }
        var changed = mask ^ staged;
        staged = mask;
        for (var id = 0; changed != 0; id++) {
            if (changed & 1) { want(id, (mask >> id) & 1); }
            changed = changed >> 1;
        }
    }

    function rand(n) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return (seed >> 8) % n;
    }

    function spawn(x, y, speedX, speedY, frames, color, bmp, sort) {
        var now = spin;
        var i = next;
        var used = pUsed;
        if (now >= partsUntil) {
            i = 0;
            used = 0;
        }
        var end = now + frames;
        pMeta[i] = (end << 12) | (16 << 7) | (frames << 2) | sort;
        pX[i] = x.toFloat();
        pY[i] = y.toFloat();
        pVx[i] = speedX.toFloat();
        pVy[i] = speedY.toFloat();
        pCol[i] = color;
        pBmp[i] = bmp;
        if (sort == SPARK) {
            var a = Math.atan2(speedY.toFloat(), speedX.toFloat());
            var ca = Math.cos(a);
            var sa = Math.sin(a);
            pAng[i] = a;
            pOx[i] = -16.0 * ca + 3.6 * sa;
            pOy[i] = -16.0 * sa - 3.6 * ca;
        }
        next = (i + 1) % PARTICLES;
        if (used < PARTICLES) { pUsed = used + 1; } else { pUsed = PARTICLES; }
        if (end > partsUntil) { partsUntil = end; }
    }

    function burstAt(x, y, n, color, stkIdx, speed) {
        var now = spin;
        var i = next;
        var used = pUsed;
        var maxEnd = partsUntil;
        if (now >= maxEnd) {
            i = 0;
            used = 0;
        }
        var dx = dirsX;
        var dy = dirsY;
        var k = rand(16);
        var fx = x.toFloat();
        var fy = y.toFloat();
        var alt = color == MINT ? 0xfffff090 : (color == CRIMSON ? 0xffffa850 : color);
        var bmp0 = streaks[stkIdx];
        var bmp1 = streaks[color == MINT ? STK_HANA_ALT : (color == CRIMSON ? STK_KAIDEN_ALT : stkIdx)];
        for (var j = 0; j < n; j++) {
            var d = (k + j * 3) % 16;
            var ddx = dx[d];
            var ddy = dy[d];
            var r0 = 12 + (j % 3) * 5;
            var v = speed * (0.5 + (j % 4) * 0.18);
            var life = 6 + (j % 5);
            var end = now + life;
            pMeta[i] = (end << 12) | (d << 7) | (life << 2);
            pX[i] = fx + ddx * r0;
            pY[i] = fy + ddy * r0;
            pVx[i] = ddx * v;
            pVy[i] = ddy * v - 1.0;
            var even = (j & 1) == 0;
            pCol[i] = even ? color : alt;
            pBmp[i] = even ? bmp0 : bmp1;
            if (end > maxEnd) { maxEnd = end; }
            i = (i + 1) % PARTICLES;
            if (used < PARTICLES) { used++; }
        }
        next = i;
        pUsed = used;
        partsUntil = maxEnd;
    }

    function debrisAt(x, y, n, color) {
        var now = spin;
        var i = next;
        var used = pUsed;
        var maxEnd = partsUntil;
        if (now >= maxEnd) {
            i = 0;
            used = 0;
        }
        var fx = x.toFloat();
        var fy = y.toFloat();
        var sd = seed;
        for (var j = 0; j < n; j++) {
            sd = (sd * 1103515245 + 12345) & 0x7fffffff;
            var vx = ((sd >> 8) % 17 - 8).toFloat();
            sd = (sd * 1103515245 + 12345) & 0x7fffffff;
            var vy = (-4 - (sd >> 8) % 8).toFloat();
            sd = (sd * 1103515245 + 12345) & 0x7fffffff;
            var life = 14 + (sd >> 8) % 8;
            var end = now + life;
            pMeta[i] = (end << 12) | (life << 2) | 1;
            pX[i] = fx;
            pY[i] = fy;
            pVx[i] = vx;
            pVy[i] = vy;
            pCol[i] = color;
            pBmp[i] = null;
            if (end > maxEnd) { maxEnd = end; }
            i = (i + 1) % PARTICLES;
            if (used < PARTICLES) { used++; }
        }
        seed = sd;
        next = i;
        pUsed = used;
        partsUntil = maxEnd;
    }

    // Particles that fall into a point, for charges and the Gravity Sigil.
    function pull(x, y, radius, color) {
        var d = rand(16);
        var ox = dirsX[d] * radius;
        var oy = dirsY[d] * radius * 0.8;
        spawn(x + ox, y + oy, -ox / 6, -oy / 6, 6, color, null, PULL);
    }

    function ring(x, y, frames, size, tint, flat) {
        var i = ringNext;
        var now = spin;
        ringX[i] = x;
        ringY[i] = y;
        ringBorn[i] = now;
        ringLife[i] = frames;
        ringSize[i] = size;
        ringTint[i] = tint;
        ringFlat[i] = flat;
        ringNext = (i + 1) % RINGS;
        if (now + frames > ringsUntil) { ringsUntil = now + frames; }
    }

    function kick(amount, color, alpha) {
        if (amount > shake) { shake = amount.toFloat(); }
        if (alpha > flash) {
            flash = alpha;
            flashColor = color;
        }
    }

    function timeScale(m as Match) {
        return m.phase == ROUND_END && m.ticks < KO_TICKS ? (m.decided() ? 0.3 : 0.4) : 1.0;
    }

    function lens(m as Match) as Array<Float or Number> or Null {
        if (m.phase == CUT_IN) { return [m.lead.x + m.lead.facing * 30, m.lead.state == ULTIMATE ? 1.78 : 1.62]; }
        if (m.phase == ROUND_END && m.ticks < KO_TICKS) {
            var loser = m.lead == m.player ? m.cpu : m.player;
            return [(loser.x * 2 + m.lead.x) / 3.0, 1.6];
        }
        var f = m.lead;
        if (f != null && (f.state == SUPER || f.state == ULTIMATE) && f.age < f.moves[f.state].activeEnd + 6) {
            return [f.x + f.facing * 110, 1.08];
        }
        return null;
    }

    function step(m as Match, now, mp, p as Fighter, c as Fighter, ps, cs, mLead as Fighter or Null) {
        var queued = pending;
        if (queued != null) {
            pending = null;
            burstAt(queued[0], queued[1], queued[2], queued[3], queued[4], queued[5]);
            if (queued[6] != null) { burstAt(queued[0], queued[1], 3, queued[6], queued[7], 22); }
        }
        // A cut-in is keyed by its fighter and move entry: one update can step CUT_IN, LIVE and a second CUT_IN.
        var key = mp == CUT_IN ? (mLead.entered * 2 + (mLead == p ? 0 : 1)) * 8 + CUT_IN : mp;
        if (key != cueKey) {
            cueKey = key;
            phase = mp;
            cued = 0;
            var fb = feedback;
            if (mp == CUT_IN) {
                fb.play(SFX_CUT_IN, now);
                fb.buzz(VIBE_CHARGE);
                kick(4, 0xffffff, 150);
            } else if (mp == ROUND_END) {
                fb.play(SFX_KO_BOOM, now);
                fb.buzz(VIBE_KO);
                var loser = mLead == p ? c : p;
                kick(18, 0xffffff, 0);
                impactFrames = 2;
                var hanaLead = mLead.kind == HANA;
                burstAt(loser.x, FLOOR - 100, 8, hanaLead ? MINT : CRIMSON, hanaLead ? STK_MINT : STK_CRIMSON, 14);
                debrisAt(loser.x, FLOOR - 60, 4, 0xffc9a27e);
                ring(loser.x, FLOOR - 100, 12, 190, hanaLead ? GOLD : CRIMSON, false);
                ring(loser.x, FLOOR, 16, 220, hanaLead ? 0xffffe9a8 : 0xffff5a78, true);
            } else if (mp == CALL) {
                fb.play(SFX_ROUND_OPEN, now);
                fb.buzz(VIBE_ROUND);
            }
        }
        if (mp == LIVE) {
            var rem = m.remaining;
            if (rem <= 180) {
                var secs = (rem + 29) / 30;
                if (secs < second && secs <= 5 && secs > 0) { feedback.play(SFX_TICK, now); }
                second = secs;
            } else {
                second = 99;
            }
        } else if (mp == CALL) {
            var t = m.ticks;
            if (cued == 0 && t >= CALL_AT) {
                feedback.play(m.roundCall(), now);
                cued = 1;
            } else if (cued == 1 && t >= m.fightAt()) {
                var fb = feedback;
                fb.play(SFX_CALL_FIGHT, now);
                fb.buzz(VIBE_FIGHT);
                kick(5, 0xffffff, 90);
                cued = 2;
            }
        } else if (mp == CUT_IN) {
            if (cued == 0 && m.ticks >= 12) {
                feedback.play(SFX_SUPER_CHARGE, now);
                cued = 1;
            }
        } else if (mp == ROUND_END) {
            var t = m.ticks;
            if (cued == 0 && t >= 14) {
                if (m.remaining > 0) { feedback.play(SFX_CALL_KO, now); }
                cued = 1;
            } else if (cued == 1 && t >= PERFECT_AT && mLead.life == LIFE) {
                feedback.play(SFX_CALL_PERFECT, now);
                cued = 2;
            }
        }
        var pe = p.entered;
        if (pe != seen0) {
            seen0 = pe;
            entered(p, true, now);
        }
        var pm = p.meter;
        if (pm != pMeter) {
            if (pm == FULL && pMeter < FULL) {
                var fb = feedback;
                fb.play(SFX_METER_FULL, now);
                fb.buzz(VIBE_METER);
            }
            pMeter = pm;
        }
        var ce = c.entered;
        if (ce != seen1) {
            seen1 = ce;
            entered(c, false, now);
        }
        var mi = m.impacts;
        if (mi != impacts) {
            impacts = mi;
            struck(m, now);
        }
        var pSt = (ps >= SPECIAL && ps <= ULTIMATE) || ps == DASH ? ps : 0;
        var cSt = (cs >= SPECIAL && cs <= ULTIMATE) || cs == DASH ? cs : 0;
        var lead = mp == CUT_IN && mLead != null ? (mLead == p ? 1 : 2) : 0;
        var sKey = (lead * 16 + pSt) * 16 + cSt;
        if (sKey != needs) { stage(m, sKey, lead, p, c, ps, cs); }
        spin++;
        var sh = shake;
        if (sh > 0.0) {
            sh *= 0.78;
            if (sh < 0.6) {
                shake = 0.0;
                shakeX = 0;
                shakeY = 0;
            } else {
                shake = sh;
                var s = sh.toNumber();
                var span = 2 * s + 1;
                var sd = (seed * 1103515245 + 12345) & 0x7fffffff;
                shakeX = (sd >> 8) % span - s;
                sd = (sd * 1103515245 + 12345) & 0x7fffffff;
                shakeY = ((sd >> 8) % span - s) / 2;
                seed = sd;
            }
        }
        var fl = flash;
        if (fl > 0) {
            fl = fl / 2 - 6;
            flash = fl < 12 ? 0 : fl;
        }
    }

    function entered(f as Fighter, mine, now) {
        var fb = feedback;
        var s = f.state;
        var hana = f.kind == HANA;
        if (f.missed && f.previous != SUPER && f.previous != ULTIMATE) {
            fb.play(f.previous <= KICK ? SFX_WHIFF_LIGHT : SFX_WHIFF_HEAVY, now);
        }
        if (f.previous == HOP) { fb.play(SFX_LAND, now); }
        if (s == SPECIAL) {
            fb.play(hana ? SFX_HEART_CAST : SFX_LANCE_CAST, now);
            if (mine) { fb.buzz(VIBE_JAB); }
        } else if (s == ANTIAIR) {
            fb.play(hana ? SFX_RISING_LOTUS : SFX_GRAVITY_SIGIL, now);
            if (mine) { fb.buzz(hana ? VIBE_LOTUS : VIBE_SIGIL); }
        } else if (s == DASH) {
            fb.play(hana ? SFX_VEIL_STEP : SFX_ABYSS_STEP, now);
            if (mine) { fb.buzz(hana ? VIBE_VEIL : VIBE_ABYSS); }
            trails[mine ? 0 : 1] = [];
        } else if (s == HOP) {
            fb.play(SFX_JUMP, now);
        } else if (s == RETREAT && f.previous != RETREAT && f.previous != GUARD) {
            fb.play(SFX_DASH, now);
        } else if (s == HEAVY && !hana) {
            fb.play(SFX_IRON_WILL, now);
            if (mine) { fb.buzz(VIBE_IRON); }
        }
    }

    function struck(m as Match, now) {
        var fb = feedback;
        var a = m.lead;
        var hana = a.kind == HANA;
        var move = m.impactMove;
        var x = m.impactX;
        var y = FLOOR - 105;
        var color = hana ? MINT : CRIMSON;
        if (m.blocked) {
            fb.play(SFX_BLOCK, now);
            fb.buzz(VIBE_BLOCK);
            kick(2, 0xffffff, 0);
            return;
        }
        if (m.phase == ROUND_END) { return; }
        if (move >= HEAVY) { ring(x, y, move >= SUPER ? 10 : 8, move >= SUPER ? 160 : 110, hana ? 0xffffe9a8 : 0xffff5a78, false); }
        if (move >= SUPER) {
            impactFrames = 2;
            ring(x, FLOOR, 14, 190, hana ? 0xffffe9a8 : 0xffff5a78, true);
            debrisAt(x, FLOOR - 40, 5, hana ? 0xffe0b04a : 0xffd0405a);
        }
        fb.play(HIT_SOUNDS[a.kind][move], now);
        fb.buzz(HIT_VIBES[a.kind][move]);
        var big = move >= SUPER;
        kick(HIT_SHAKES[move], 0xffffff, big ? 0 : (move == HEAVY || move == SPECIAL ? 60 : 28));
        pending = [x, y, big ? 8 : (move >= HEAVY ? 6 : 5), color, hana ? STK_MINT : STK_CRIMSON, big ? 16 : 11,
            big ? (hana ? GOLD : 0xffb04cff) : null, hana ? STK_GOLD : STK_VIOLET];
    }

    function sprite(dc as Graphics.Dc, id, k, x, y, sx, sy, rot, tint) {
        var list = strips[id] as Array or Null;
        if (list == null) { return; }
        var n = fxCounts[id];
        var bmp = list[k < n ? k : n - 1];
        if (bmp == null) { bmp = list[0]; }
        if (bmp == null) { return; }
        var t = xf;
        var h = pivots;
        var p = id * 2;
        var dx;
        var dy;
        if (rot == 0) {
            t.setToScale(sx, sy);
            dx = (x + h[p] * sx).toNumber();
            dy = (y + h[p + 1] * sy).toNumber();
        } else {
            t.setToRotation(rot);
            t.scale(sx, sy);
            t.translate(h[p], h[p + 1]);
            dx = x.toNumber();
            dy = y.toNumber();
        }
        if (tint == null || tint == 0xffffffff) { dc.drawBitmap2(dx, dy, bmp, stretch); }
        else {
            var opts = tinted;
            opts[:tintColor] = tint;
            dc.drawBitmap2(dx, dy, bmp, opts);
        }
    }

    // Frame k of an effect that cycles; sprite() holds a sequence on its last frame instead.
    function loop(id, k) {
        return k % fxCounts[id];
    }

    function bloom(dc as Graphics.Dc, x, y, radius, tint) {
        if (radius < 2) { return; }
        var t = xf;
        var sc = radius * 0.0625;
        t.setToScale(sc, sc);
        var bmp = glow;
        if (bmp == null) { return; }
        var opts = tinted;
        opts[:tintColor] = tint;
        dc.drawBitmap2((x - radius).toNumber(), (y - radius).toNumber(), bmp, opts);
    }

    // Additive white: the one effect drawn with a blend mode, which this watch applies to drawBitmap only.
    function hotAt(dc as Graphics.Dc, x, y) {
        var bmp = hot;
        if (bmp == null) { return; }
        dc.setBlendMode(Graphics.BLEND_MODE_ADDITIVE);
        dc.drawBitmap(x.toNumber() - 48, y.toNumber() - 48, bmp);
        dc.setBlendMode(Graphics.BLEND_MODE_DEFAULT);
    }

    function beam(dc as Graphics.Dc, tex, x0, x1, y, half) {
        var bmp = beams[tex];
        var left = x0 < x1 ? x0 : x1;
        var len = x1 - x0;
        if (len < 0) { len = -len; }
        if (bmp == null || len < 2 || half < 1) { return; }
        xf.setToScale(len * 0.125, half * 0.015625);
        dc.drawBitmap2(left.toNumber(), (y - half).toNumber(), bmp, stretch);
    }

    // A beam body from an effect strip, stretched from x0 to x1; its streaks flow away from x0.
    function band(dc as Graphics.Dc, id, k, x0, x1, y, half) {
        var list = strips[id] as Array or Null;
        if (list == null) { return; }
        var bmp = list[k % fxCounts[id]];
        if (bmp == null) { bmp = list[0]; }
        if (bmp == null) { return; }
        xf.setToScale((x1 - x0) * fxInvW[id], half * fxInvH[id]);
        dc.drawBitmap2(x0.toNumber(), (y - half).toNumber(), bmp, stretch);
    }

    // Lines that rush in from the rim, on a circle pulled halfway toward the point, in fresh directions every frame.
    function speedLines(dc as Graphics.Dc, fx, fy, stkIdx, color, n) {
        var bmp = streaks[stkIdx];
        var opts = stretch;
        if (bmp == null) {
            bmp = streak;
            if (bmp == null) { return; }
            opts = tinted;
            opts[:tintColor] = color;
        }
        var t = xf;
        var dx = dirsX;
        var dy = dirsY;
        var cx = (fx + 233) * 0.5;
        var cy = (fy + 233) * 0.5;
        var sd = (seed * 1103515245 + 12345) & 0x7fffffff;
        var d = (sd >> 8) % 16;
        sd = (sd * 1103515245 + 12345) & 0x7fffffff;
        var len = 70 + (sd >> 8) % 120;
        seed = sd;
        for (var i = 0; i < n; i++) {
            d = (d + 7) % 16;
            len = 70 + (len * 7 + 53) % 120;
            var inner = 260 - len;
            t.setToRotation(d * 0.3927);
            t.scale(len * 0.03125, (2 + i % 3) * 0.25);
            dc.drawBitmap2((cx + dx[d] * inner).toNumber(), (cy + dy[d] * inner).toNumber(), bmp, opts);
        }
    }

    function drawSky(dc as Graphics.Dc, a as Arena, m as Match) {
        var cut = m.phase == CUT_IN;
        var z = a.zoom;
        var ox = a.ox;
        var oy = a.oy;
        for (var i = 0; i < 2; i++) {
            var f = i == 0 ? m.player : m.cpu;
            if (f.state != ULTIMATE || f.kind != KAIDEN || (cut && f != m.lead)) { continue; }
            var age = cut ? 0 : f.age;
            var cx = ox + (f.x + f.facing * 170) * z;
            var cy = oy + (70 + age * 9) * z;
            var s = (1.6 + age * 0.05) * z;
            bloom(dc, cx, cy, 80 * s, 0xffff7a1f);
            var mv = f.moves[ULTIMATE];
            sprite(dc, FX_PLANET, age < mv.startup ? 0 : (age < mv.activeEnd ? 1 : 2), cx, cy, s * 1.2, s * 1.2, age * 0.03, null);
            if (age >= 8 && spin % 2 == 0) { debrisAt(f.x + f.facing * 170, 70 + age * 9, 1, 0xffff7a1f); }
        }
    }

    function drawBehind(dc as Graphics.Dc, a as Arena, m as Match) {
        var cut = m.phase == CUT_IN;
        for (var i = 0; i < 2; i++) {
            var f = i == 0 ? m.player : m.cpu;
            if (cut && f != m.lead) { continue; }
            var s = f.state;
            if (s == SUPER || s == ULTIMATE) {
                var age = cut ? 0 : f.age;
                if (f.kind == KAIDEN) { crown(dc, a, f, age); }
                else if (s == ULTIMATE) { dawn(dc, a, f, age); }
                else { mandala(dc, a, f, age); }
            } else if (s == ANTIAIR && f.kind == KAIDEN) {
                sigil(dc, a, f);
            }
        }
    }

    function mandala(dc as Graphics.Dc, a as Arena, f as Fighter, age) {
        var z = a.zoom;
        var x = a.ox + f.x * z;
        var y = a.oy + 275 * z;
        var r = (age < 6 ? (age + 1) / 7.0 : 1.0) * 150 * z;
        bloom(dc, x, y, r * 1.4, 0xffffb238);
        var sp = spin;
        var key = (sp / 2) * 4096 + x.toNumber() * 4 + (r / 8).toNumber();
        var hx = hex;
        if (key != hexKey) {
            hexKey = key;
            var turn = sp * 0.04 - 1.5708;
            var c0 = Math.cos(turn) * r;
            var s0 = Math.sin(turn) * r;
            var c1 = -0.5 * c0 - 0.8660254 * s0;
            var s1 = 0.8660254 * c0 - 0.5 * s0;
            var c2 = -c0 - c1;
            var s2 = -s0 - s1;
            var p0 = hx[0] as Array;
            var v0 = p0[0] as Array; v0[0] = (x + c0).toNumber(); v0[1] = (y + s0).toNumber();
            var v1 = p0[1] as Array; v1[0] = (x + c1).toNumber(); v1[1] = (y + s1).toNumber();
            var v2 = p0[2] as Array; v2[0] = (x + c2).toNumber(); v2[1] = (y + s2).toNumber();
            var p1 = hx[1] as Array;
            var w0 = p1[0] as Array; w0[0] = (x + c1).toNumber(); w0[1] = (y - s1).toNumber();
            var w1 = p1[1] as Array; w1[0] = (x + c0).toNumber(); w1[1] = (y - s0).toNumber();
            var w2 = p1[2] as Array; w2[0] = (x + c2).toNumber(); w2[1] = (y - s2).toNumber();
        }
        // Anti-aliased polygons are ~2.5x faster than non-AA on the fenix 9 Pro (Dc.fillPolygon.aa).
        dc.setAntiAlias(true);
        dc.setFill(0x48ffe9a0);
        dc.fillPolygon(hx[0]);
        dc.setFill(0x3cffd36b);
        dc.fillPolygon(hx[1]);
        dc.setAntiAlias(false);
        sprite(dc, FX_LOTUS, 0, x, a.oy + 376 * z, 2.4 * z, 2.0 * z, 0, null);
    }

    function dawn(dc as Graphics.Dc, a as Arena, f as Fighter, age) {
        var z = a.zoom;
        var rise = age < 10 ? age : 10;
        var sx = a.ox + (f.x + f.facing * 40) * z;
        var sy = a.oy + (300 - rise * 15) * z;
        var s = (1.2 + rise * 0.14) * z;
        bloom(dc, sx, sy, 120 * s, 0xffffb238);
        var rb = rays;
        if (rb != null) {
            var t = xf;
            t.setToRotation(spin * 0.04);
            t.scale(10.5 * z, 10.5 * z);
            t.translate(-32, -32);
            dc.drawBitmap2(sx.toNumber(), sy.toNumber(), rb, stretch);
        }
        sprite(dc, FX_SUN, (spin / 2) % fxCounts[FX_SUN], sx, sy, s * 0.83, s * 0.83, 0, null);
        hotAt(dc, sx, sy);
    }

    function crown(dc as Graphics.Dc, a as Arena, f as Fighter, age) {
        var z = a.zoom;
        var tx = a.ox + (f.x + f.facing * 150) * z;
        var oy = a.oy;
        var ty = oy + 270 * z;
        var sp = spin;
        if (age >= 2) {
            var s = (age - 1) * 0.3;
            if (s > 1.8) { s = 1.8; }
            bloom(dc, tx, ty, 70 * s * z, 0xffff2b4e);
            sprite(dc, FX_SHOCK, sp % 2, tx, ty, s * z, s * z, 0, sp % 2 == 0 ? 0xff7a1fff : 0xffff3a5c);
            dc.setFill(0xff000000);
            dc.fillCircle(tx.toNumber(), ty.toNumber(), (s * 20 * z).toNumber());
            if (sp % 2 == 1) { pull(f.x + f.facing * 150, FLOOR - 100, 110, 0xffff6a8a); }
        }
        var c = age < 4 ? (age + 1) * 0.25 : 1.0;
        var cy = oy + (155 - (sp % 8 < 4 ? sp % 4 : 4 - sp % 4) * 2) * z;
        bloom(dc, tx, cy, 90 * c * z, 0xffb04cff);
        sprite(dc, FX_CROWN, (sp / 3) % fxCounts[FX_CROWN], tx, cy, 1.7 * c * z, 1.7 * c * z, 0, null);
    }

    function sigil(dc as Graphics.Dc, a as Arena, f as Fighter) {
        var age = f.age;
        var mv = f.moves[ANTIAIR];
        if (age > mv.activeEnd + 4) { return; }
        var z = a.zoom;
        var cx = a.ox + (f.x + f.facing * 125) * z;
        var cy = a.oy + (FLOOR - 95) * z;
        var s = (age < mv.startup ? 0.5 + age * 0.22 : 1.6 - (age - mv.startup) * 0.06) * z;
        bloom(dc, cx, cy, 60 * s, 0xffff2b4e);
        sprite(dc, FX_SIGIL, loop(FX_SIGIL, age), cx, cy, s * 0.83, s * 0.83, age * 0.2 * f.facing, null);
        dc.setFill(0xff000000);
        dc.fillCircle(cx.toNumber(), cy.toNumber(), ((6 + age) * z).toNumber());
        if (spin % 2 == 0) { pull(f.x + f.facing * 125, FLOOR - 95, 95, 0xffff6a8a); }
    }

    function drawTrail(dc as Graphics.Dc, a as Arena, cast as Cast, f as Fighter, m as Match) {
        var i = f == m.player ? 0 : 1;
        var trail = trails[i];
        var s = f.state;
        var isSuper = (s == SUPER || s == ULTIMATE) && f.age < f.moves[s].activeEnd && m.phase == LIVE;
        if (s != DASH && !isSuper) {
            if (trail.size() > 0) { trails[i] = []; }
            hasTrail = trails[0].size() > 0 || trails[1].size() > 0;
            return;
        }
        var x = f.x;
        var hana = f.kind == HANA;
        var z = a.zoom;
        var sz = z * INV_POSE_SCALE;
        var opts = a.tinted;
        if (isSuper) {
            var k = f.age < f.moves[s].startup ? 0 : 1;
            var bmp = cast.trailBmps[k];
            if (bmp != null) {
                var row = cast.trails[k];
                var facing = f.facing;
                var pulse = spin % 4;
                var stretchX = 1.0 + pulse * 0.025;
                var sx = z * TRAIL_INV_SCALE * stretchX;
                var sy = z * TRAIL_INV_SCALE;
                var tx = a.ox + (f.x - facing * (pulse * 2)) * z;
                if (k == 1) { tx += 8 * facing * z; }
                var ty = a.oy + (370 - f.height) * z;
                a.xf.setToScale(facing * sx, sy);
                dc.drawBitmap2((tx + row[1] * facing * z * stretchX).toNumber(), (ty + row[2] * z).toNumber(), bmp, a.smooth);
            }
            return;
        }
        for (var k = 0; k < trail.size(); k++) {
            f.x = trail[k];
            opts[:tintColor] = hana ? (k == 0 ? 0x2fb89a : 0x8affe0) : (k == 0 ? 0x3a0a20 : 0x9a2050);
            cast.paint(dc, f, a.ox, a.oy, z, sz, a.xf, opts);
        }
        f.x = x;
        if (trail.size() >= 1) { trail.remove(trail[0]); }
        trail.add(x - f.facing * 10);
        hasTrail = true;
        sprite(dc, hana ? FX_VEIL : FX_ABYSS, f.age / 4, a.ox + (x - f.facing * 80) * z, a.oy + 280 * z, f.facing * 1.5 * z, 1.5 * z, 0, null);
        if (spin % 3 == 0) { spawn(x - f.facing * 30, FLOOR - 40 - rand(120), -f.facing * (3 + rand(4)), -1, 8, hana ? GOLD : 0xff9b4dff, streaks[hana ? STK_GOLD : STK_ABYSS], SPARK); }
    }

    function drawFront(dc as Graphics.Dc, a as Arena, m as Match, ph, p as Fighter, ps, c as Fighter, cs, lead as Fighter or Null, z, ox, oy) {
        if (ps >= SPECIAL && ps <= ULTIMATE) {
            if (ps == SPECIAL) {
                if (p.kind == HANA) { heartRay(dc, a, p); } else { orionLance(dc, a, p); }
            } else if (ps == ANTIAIR) {
                if (p.kind == HANA) { lotus(dc, a, p); }
            } else if (ph == LIVE) {
                superBeam(dc, a, p, ps == ULTIMATE);
            }
        }
        if (cs >= SPECIAL && cs <= ULTIMATE) {
            if (cs == SPECIAL) {
                if (c.kind == HANA) { heartRay(dc, a, c); } else { orionLance(dc, a, c); }
            } else if (cs == ANTIAIR) {
                if (c.kind == HANA) { lotus(dc, a, c); }
            } else if (ph == LIVE) {
                superBeam(dc, a, c, cs == ULTIMATE);
            }
        }
        if (m.impactAge < 11) { burst(dc, a, m); }
        var now = spin;
        if (now < ringsUntil) {
            for (var i = 0; i < RINGS; i++) {
                var age = now - ringBorn[i];
                if (age < ringLife[i]) {
                    var t = age.toFloat() / ringLife[i];
                    var r = ringSize[i] * t * (2 - t) * z / 36.0;
                    sprite(dc, FX_SHOCK, (t * 3).toNumber(), ox + ringX[i] * z, oy + ringY[i] * z, r, ringFlat[i] ? r * 0.28 : r, 0, ringTint[i]);
                }
            }
        }
        if (now < partsUntil) { particles(dc, z, ox, oy, now); }
        if (lead != null && ph == LIVE) {
            var ls = lead.state;
            if ((ls == SUPER || ls == ULTIMATE) && lead.age >= lead.moves[ls].startup && lead.age < lead.moves[ls].activeEnd) {
                var hana = lead.kind == HANA;
                if (!hana || ls == ULTIMATE) {
                    var sb = hana ? shadeGold : shadeDark;
                    if (sb != null) {
                        xf.setToScale(116.5, 116.5);
                        dc.drawBitmap2(0, 0, sb, point);
                    } else {
                        dc.setFill(hana ? 0x30ffe7a0 : 0x50000000);
                        dc.fillRectangle(0, 0, 466, 466);
                    }
                }
                speedLines(dc, ox + (lead.x + lead.facing * 60) * z, oy + 260 * z,
                    hana ? STK_SPEED_HANA : STK_SPEED_KAIDEN, hana ? 0xfffff0c0 : 0xffff5a78, 6);
            }
        } else if (ph == ROUND_END && m.ticks < 16) {
            var loser = lead == p ? c : p;
            speedLines(dc, ox + loser.x * z, oy + 270 * z, STK_WHITE, 0xffffffff, 8);
        }
        var fl = flash;
        if (fl > 0) {
            dc.setFill((fl << 24) | flashColor);
            dc.fillRectangle(0, 0, 466, 466);
        }
    }

    // Each particle moves from where it spawned by its age: sparks slow and fall, debris falls hard, pulled light drifts straight.
    function particles(dc as Graphics.Dc, z, ox, oy, now) {
        var lim = pUsed;
        var meta = pMeta;
        var px = pX;
        var py = pY;
        var pvx = pVx;
        var pvy = pVy;
        var pb = pBmp;
        var sox = sparkOx;
        var soy = sparkOy;
        var sOpts = stretch;
        var tXf = xf;
        var fill = 0;
        var lastTint = -1;
        var lastSparkTint = -1;
        for (var i = 0; i < lim; i++) {
            var m = meta[i];
            var end = m >> 12;
            if (end <= now) { continue; }
            var rem = end - now;
            var t = ((m >> 2) & 31) - rem;
            var k = m & 3;
            var sx = pvx[i];
            var sy = pvy[i];
            var x = px[i] + sx * t;
            var y = py[i] + sy * t;
            if (k == 0) {
                var t2 = t * t;
                x -= sx * t2 * 0.03;
                y += 0.3 * t2;
                var sb = pb[i];
                var d = (m >> 7) & 31;
                if (sb != null) {
                    var sc = (0.58 + (rem > 8 ? 8 : rem) * 0.05) * z;
                    if (d < 16) {
                        tXf.setToRotation(d * 0.3927);
                        tXf.scale(sc, sc * 0.9);
                        dc.drawBitmap2((ox + x * z + sox[d] * sc).toNumber(), (oy + y * z + soy[d] * sc).toNumber(), sb, sOpts);
                    } else {
                        tXf.setToRotation(pAng[i]);
                        tXf.scale(sc, sc * 0.9);
                        dc.drawBitmap2((ox + x * z + pOx[i] * sc).toNumber(), (oy + y * z + pOy[i] * sc).toNumber(), sb, sOpts);
                    }
                    continue;
                }
                var bmpStreak = streak;
                if (bmpStreak != null) {
                    var c = pCol[i];
                    var sc = (0.58 + (rem > 8 ? 8 : rem) * 0.05) * z;
                    var dxo;
                    var dyo;
                    if (d < 16) {
                        tXf.setToRotation(d * 0.3927);
                        dxo = sox[d];
                        dyo = soy[d];
                    } else {
                        tXf.setToRotation(pAng[i]);
                        dxo = pOx[i];
                        dyo = pOy[i];
                    }
                    tXf.scale(sc, sc * 0.9);
                    var tOpts = tinted;
                    if (c != lastSparkTint) {
                        tOpts[:tintColor] = c;
                        lastSparkTint = c;
                    }
                    dc.drawBitmap2((ox + x * z + dxo * sc).toNumber(), (oy + y * z + dyo * sc).toNumber(), bmpStreak, tOpts);
                    continue;
                }
                sy += 0.6 * t;
                var asx = sx < 0 ? -sx : sx;
                var asy = sy < 0 ? -sy : sy;
                var w = 3 + (asx * 0.45).toNumber();
                var h = 3 + (asy * 0.45).toNumber();
                if (w > 9) { w = 9; }
                if (h > 9) { h = 9; }
                var c = pCol[i];
                if (c != fill) {
                    dc.setFill(c);
                    fill = c;
                }
                dc.fillRectangle((ox + x * z - w / 2).toNumber(), (oy + y * z - h / 2).toNumber(), w, h);
                continue;
            }
            if (k == 2) {
                var gb = pb[i];
                if (gb != null) {
                    dc.drawBitmap((ox + x * z).toNumber() - 16, (oy + y * z).toNumber() - 16, gb);
                    continue;
                }
                var bmpGlow = glow;
                if (bmpGlow != null) {
                    var c = pCol[i];
                    var opts = dot;
                    if (c != lastTint) {
                        opts[:tintColor] = c;
                        lastTint = c;
                    }
                    dc.drawBitmap2((ox + x * z).toNumber() - 16, (oy + y * z).toNumber() - 16, bmpGlow, opts);
                    continue;
                }
            } else {
                y += 0.55 * t * t;
            }
            var c = pCol[i];
            if (c != fill) {
                dc.setFill(c);
                fill = c;
            }
            dc.fillRectangle((ox + x * z - 2).toNumber(), (oy + y * z - 2).toNumber(), 4, 4);
        }
    }

    // The frame after a super or a KO connects: black silhouettes on white, then the attacker's colour on black.
    function drawImpactFrame(dc as Graphics.Dc, a as Arena, m as Match) {
        var white = impactFrames == 2;
        var hana = m.lead.kind == HANA;
        if (!white && shadeBlack != null) {
            xf.setToScale(116.5, 116.5);
            dc.drawBitmap2(0, 0, shadeBlack, point);
        } else {
            dc.setColor(white ? 0xffffff : 0x000000, white ? 0xffffff : 0x000000);
            dc.clear();
        }
        var z = a.zoom;
        var x = a.ox + m.impactX * z;
        var y = a.oy + 265 * z;
        sprite(dc, hana ? FX_SPARK_LIGHT : FX_SPARK_DARK, 1, x, y, 5.8 * z, 5.8 * z, impacts * 0.7, white ? 0xff000000 : (hana ? 0xffffd36b : 0xffff2b4e));
        var tint = white ? 0x000000 : (hana ? 0xffe0a0 : 0xff5a78);
        var opts = a.tinted;
        opts[:tintColor] = tint;
        var sz = z * INV_POSE_SCALE;
        a.castA.paint(dc, m.player, a.ox, a.oy, z, sz, a.xf, opts);
        a.castB.paint(dc, m.cpu, a.ox, a.oy, z, sz, a.xf, opts);
        speedLines(dc, x, y, white ? STK_BLACK : STK_WHITE, white ? 0xff000000 : 0xffffffff, 8);
    }

    function heartRay(dc as Graphics.Dc, a as Arena, f as Fighter) {
        var mv = f.moves[SPECIAL];
        var age = f.age;
        var z = a.zoom;
        var ox = a.ox;
        var hx = f.x + f.facing * 58;
        var x = ox + hx * z;
        var y = a.oy + 258 * z;
        if (age < mv.startup) {
            var s = (0.4 + age * 0.1) * z;
            bloom(dc, x, y, (40 + age * 7) * z, MINT);
            sprite(dc, FX_HEART_RAY, age * 2 / mv.startup, x, y, f.facing * s, s, 0, null);
            if (spin % 2 == 0) { pull(hx, FLOOR - 112, 80, MINT); }
            return;
        }
        var fade = age - mv.activeEnd;
        var half = (fade < 0 ? 24 + (age % 2) * 5 : 24 - fade * 6) * z;
        if (half <= 0) { return; }
        var x1 = ox + (hx + f.facing * 380) * z;
        beam(dc, 0, x, x1, y, half * 1.6);
        beam(dc, 0, x, x1, y, half * 0.75);
        // The stretched beam starts in a straight cut at her hand; a flare over it keeps the ray from reading as a box.
        bloom(dc, x, y, half * 1.9, MINT);
        if (fade < 0) {
            var reach = (age - mv.startup + 1) * 95;
            sprite(dc, FX_HEART_RAY, 2, ox + (hx + f.facing * (reach > 380 ? 380 : reach)) * z, y, f.facing * 1.3 * z, 1.3 * z, 0, null);
            if (age < mv.startup + 2) { hotAt(dc, x, y); }
            if (spin % 4 == 0) { spawn(hx + f.facing * rand(300), FLOOR - 112 + rand(30) - 15, f.facing * 14, 0, 5, 0xffc8fff0, null, PULL); }
        }
    }

    function orionLance(dc as Graphics.Dc, a as Arena, f as Fighter) {
        var mv = f.moves[SPECIAL];
        var age = f.age;
        var z = a.zoom;
        var ox = a.ox;
        var hx = f.x + f.facing * LANCE_HAND;
        var y = a.oy + 252 * z;
        if (age < mv.startup) {
            var x = ox + hx * z;
            bloom(dc, x, y, (36 + age * 6) * z, CRIMSON);
            sprite(dc, FX_SPARK_DARK, age % 2, x, y, (0.35 + age * 0.05) * z, (0.35 + age * 0.05) * z, age * 0.3, null);
            if (spin % 2 == 0) { pull(hx, FLOOR - 118, 70, 0xffff6a8a); }
            return;
        }
        var travel = f.lanceTravel();
        var fade = age - mv.activeEnd;
        var tail = fade < 0 ? 0 : fade * 70;
        if (tail >= travel) { return; }
        var tip = hx + f.facing * travel;
        var back = hx + f.facing * tail;
        beam(dc, 2, ox + back * z, ox + (tip - f.facing * 30) * z, y, (11 + (age % 2) * 3) * z);
        var s = 1.3 * z;
        sprite(dc, FX_ORION_LANCE, age % fxCounts[FX_ORION_LANCE], ox + tip * z, y, f.facing * s, s, 0, null);
        if (fade < 0 && spin % 4 == 0) { spawn(tip, FLOOR - 118 + rand(20) - 10, -f.facing * 3, rand(5) - 2, 6, VIOLET, streaks[STK_VIOLET], SPARK); }
    }

    // Rising Lotus: the lotus opens at her feet, spirals up around her and scatters its petals.
    function lotus(dc as Graphics.Dc, a as Arena, f as Fighter) {
        var age = f.age;
        var mv = f.moves[ANTIAIR];
        if (age > mv.activeEnd + 8) { return; }
        var z = a.zoom;
        var oy = a.oy;
        var x = a.ox + f.x * z;
        var s = (age < mv.startup ? 2.0 + age * 0.2 : 2.7) * z;
        bloom(dc, x, oy + 350 * z, 70 * z, GOLD);
        sprite(dc, FX_LOTUS, age < mv.startup ? 0 : (age < mv.activeEnd ? 1 : 2), x, oy + 376 * z, f.facing * s, s, 0, null);
        if (age >= mv.startup && age < mv.activeEnd + 1) { hotAt(dc, x, oy + (310 - f.height) * z); }
        if (age == mv.startup) { ring(f.x, FLOOR, 10, 150, 0xffffe9a8, true); }
        if (spin % 2 == 0) {
            var gold = age % 4 == 0;
            spawn(f.x + rand(70) - 35, FLOOR - rand(40), 0, -7 - rand(5), 8, gold ? GOLD : MINT, null, PULL);
        }
    }

    function superBeam(dc as Graphics.Dc, a as Arena, f as Fighter, ultimate) {
        var mv = f.moves[f.state];
        var age = f.age;
        if (age < mv.startup || age > mv.activeEnd + 3) { return; }
        var z = a.zoom;
        var ox = a.ox;
        var hana = f.kind == HANA;
        var hx = f.x + f.facing * 60;
        var x = ox + hx * z;
        var y = a.oy + 260 * z;
        var half = (age < mv.activeEnd ? 30 + (age % 2) * 6 : 30 - (age - mv.activeEnd) * 9) * (ultimate ? 1.5 : 1.15) * z;
        if (half <= 0) { return; }
        var edge = f.facing > 0 ? 480 : -14;
        beam(dc, hana ? 1 : 3, x, edge, y, half * 1.8);
        band(dc, hana ? FX_BEAM_LIGHT : FX_BEAM_DARK, spin, x, edge, y, half);
        var d = ((age - mv.startup) * 70) % 420;
        var r = half * 1.4 / 36.0;
        sprite(dc, FX_SHOCK, 1, ox + (hx + f.facing * d) * z, y, r * 0.32, r, 0, hana ? 0xffffe9a8 : 0xffff3a5c);
        if (age < mv.activeEnd) {
            var s = half / 26.0;
            bloom(dc, x, y, half * 2.2, hana ? GOLD : CRIMSON);
            if (hana) { bloom(dc, x, y, half * 1.1, 0xffffffff); }
            else { sprite(dc, FX_SPARK_DARK, spin % 2, x, y, s, s, spin * 0.4, null); }
            hotAt(dc, x, y);
            if (spin % 2 == 0) {
                spawn(hx + f.facing * rand(320), FLOOR - 110 + rand(60) - 30, f.facing * 16, rand(5) - 2, 6,
                    hana ? GOLD : CRIMSON, null, PULL);
            }
        }
    }

    function burst(dc as Graphics.Dc, a as Arena, m as Match) {
        var age = m.impactAge;
        var z = a.zoom;
        var x = a.ox + m.impactX * z;
        var y = a.oy + 265 * z;
        var hana = m.lead.kind == HANA;
        if (m.blocked) {
            if (age < 6) {
                var g = (1.3 + age * 0.1) * z;
                sprite(dc, FX_GUARD, age < 3 ? 0 : 1, x, y, g, g, 0, hana ? 0xffff8aa0 : 0xff8affe0);
            }
            return;
        }
        var move = m.impactMove;
        var strength = BURST_SIZES[move];
        if (age < 5) { bloom(dc, x, y, 46 * strength * z * (6 - age) / 6, hana ? MINT : CRIMSON); }
        if (age < 8) {
            var s = strength * z;
            sprite(dc, hana ? FX_SPARK_LIGHT : FX_SPARK_DARK, age / 2, x, y, s, s, (impacts % 4) * 0.4, null);
        }
        if (age < (move >= HEAVY ? 3 : 2)) { hotAt(dc, x, y); }
    }
}
