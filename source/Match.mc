import Toybox.Lang;
import Toybox.System;

const ROUND_TICKS = 60 * HZ;
const STAGE_EDGE = 310;
const MAX_GAP = 220;
// A round's call follows the opening sting at CALL_AT, "Fight!" follows the call and control follows "Fight!", each
// once the clip before it has played; a perfect round waits for its call before the next round's sting.
const CALL_AT = 10;
const PERFECT_AT = 40;
const CUT_TICKS = 22;

class Match {
    var player as Fighter, cpu as Fighter;
    var phase = TALK;
    var ticks = 0;
    var remaining = ROUND_TICKS;
    var round = 1;
    var freeze = 0;
    var impact = null;
    var impactX = 0;
    var impactAge = 99;
    var impacts = 0;
    var impactMove = JAB;
    var blocked = false;
    var lead as Fighter or Null = null;
    var direction = IDLE;
    var stride = 0;
    var backing = false;
    var action = IDLE;
    var buffer = 0;
    var decision = 0;
    var tactic = IDLE;
    var sequence = 0;
    var level = 0;
    var held = false;
    var answered = 0;
    var last = IDLE;
    var repeats = 0;
    var read = false;

    function initialize(hero) {
        player = new Fighter(hero, 1);
        cpu = new Fighter(1 - hero, -1);
    }

    // From "Fight!" on, an input waits for control.
    function takesInput() {
        return phase == LIVE || (phase == CALL && ticks >= fightAt());
    }

    function queue(input) {
        if (takesInput()) {
            action = input;
            buffer = 7;
        }
    }

    function begin() {
        phase = CALL;
        ticks = 0;
    }

    function cpuIntent(gap) {
        if (held || !cpu.ready()) { return IDLE; }
        var p = player;
        var s = p.state;
        if (s < IDLE && p.entered != answered) {
            answered = p.entered;
            repeats = s == last ? repeats + 1 : 0;
            last = s;
            sequence = (sequence + 7) % 19;
            // A move the player keeps repeating gets read; otherwise a special or a super is, by chance, more often in
            // later chapters. A read move is blocked, and its recovery punished.
            read = repeats >= (level == 0 ? 3 : 2) || ((s == SPECIAL || s >= SUPER) && sequence < 9 + 2 * level);
        }
        if (s < IDLE) {
            var m = p.moves[s];
            if (p.age < m.activeEnd) {
                if (read && gap <= m.reach + 35) { return GUARD; }
            } else if (read || decision == 0 && (level > 1 || gap <= 143)) {
                var answer = strike(gap, m.duration - p.age - 1, read ? level > 0 : level > 2, read && repeats > 0);
                if (answer != IDLE) {
                    decision = 0;
                    return answer;
                }
                // Nothing safe reaches a move the player keeps throwing from afar: close in on the next one.
                if (read && repeats > 0 && gap > 140) { return DASH; }
            }
        }
        if (decision > 0) {
            decision--;
            return tactic;
        }
        sequence = (sequence + 7) % 19;
        tactic = IDLE;
        decision = 5 + sequence % 5;
        if (s < IDLE && sequence < 13 && gap <= p.moves[s].reach + 35) {
            tactic = GUARD;
        } else if (cpu.meter == FULL && sequence >= 5) {
            return SUPER;
        } else if (gap > 139) {
            if (sequence < 5) { return SPECIAL; }
            if (sequence == 11) { return DASH; }
            tactic = ADVANCE;
        } else if (sequence < 4) {
            tactic = RETREAT;
        } else if (sequence < 7) {
            tactic = GUARD;
        } else if (p.height > 0) {
            return ANTIAIR;
        } else if (sequence < 10) {
            return SPECIAL;
        } else if (gap > 103) {
            return KICK;
        } else {
            return sequence < 15 ? HEAVY : JAB;
        }
        return tactic;
    }

    // The CPU's strongest move (or its quickest) that lands in fewer than window ticks. A safe one also recovers
    // before the move the player keeps repeating could hit back.
    function strike(gap, window, strongest, safe) {
        var p = player;
        var radius = p.state < IDLE ? p.moves[p.state].hurtRadius : 25;
        var best = IDLE;
        var score = 0;
        for (var i = JAB; i <= SUPER; i++) {
            var id = i;
            if (i == SUPER) {
                if (cpu.meter != FULL) { continue; }
                if (cpu.life <= DESPERATE) { id = ULTIMATE; }
            }
            var m = cpu.moves[id];
            var lands = m.startup;
            if (cpu.kind == KAIDEN && id == SPECIAL && gap - radius > LANCE_HAND + 80) {
                lands += (gap - radius - LANCE_HAND - 1) / 80;
            }
            if (gap > m.reach + radius || lands >= window || lands >= m.activeEnd || m.high < p.height) { continue; }
            if (safe && m.duration - lands >= (m.knockback >= 36 ? 24 : 8) + p.moves[p.state].startup) { continue; }
            var value = strongest ? m.damage : 100 - lands;
            if (value > score) {
                score = value;
                best = i;
            }
        }
        return best;
    }

    function hit(a as Fighter, b as Fighter) {
        var m = a.moves[a.state];
        a.struck = true;
        blocked = b.state == GUARD || b.state == RETREAT || b.state == BLOCKSTUN;
        impact = m;
        impactMove = a.state;
        impactAge = 0;
        impacts++;
        lead = a;
        impactX = b.x - a.facing * 15;
        freeze = blocked ? 2 : m.stop;
        b.life -= blocked ? m.chip : m.damage;
        a.meter += blocked ? m.gain / 2 : m.gain;
        b.meter += blocked ? 7 : 12;
        if (a.meter > FULL) { a.meter = FULL; }
        if (b.meter > FULL) { b.meter = FULL; }
        if (b.life <= 0) {
            b.life = 0;
            finish(a, b);
            return;
        }
        if (b.armoured() && !blocked) { return; }
        b.push = blocked ? m.knockback / 2 : m.knockback;
        if (!blocked && a.kind == KAIDEN && a.state == ANTIAIR) { b.push = -m.knockback; }
        b.enter(blocked ? BLOCKSTUN : (m.knockback >= 36 ? DOWNED : HIT));
    }

    function finish(winner, loser) {
        if (DIAGNOSTICS) { System.println("round " + (winner == cpu ? "cpu" : "player") + " level " + level); }
        lead = winner;
        winner.wins++;
        winner.enter(WIN);
        loser.push = 0;
        loser.enter(KO);
        phase = ROUND_END;
        ticks = 0;
        buffer = 0;
    }

    function roundCall() {
        return round == 1 ? SFX_CALL_ROUND_ONE : (round == 2 ? SFX_CALL_ROUND_TWO : SFX_CALL_FINAL_ROUND);
    }

    // One extra tick covers frame-to-tick phase jitter so the following cue never cuts the call at 46 fps.
    function fightAt() {
        return CALL_AT + soundTicks(roundCall()) + 1;
    }

    function liveAt() {
        return fightAt() + soundTicks(SFX_CALL_FIGHT);
    }

    function roundEnd() {
        if (lead.wins == 2) { return 81; }
        var perfect = PERFECT_AT + soundTicks(SFX_CALL_PERFECT) + 1;
        return lead.life == LIFE && perfect > 55 ? perfect : 55;
    }

    function decided() {
        return phase >= ROUND_END && phase != TALK && lead.wins == 2;
    }

    function nextRound() {
        read = false;
        round++;
        for (var i = 0; i < 2; i++) {
            var f = i == 0 ? player : cpu;
            f.life = LIFE;
            f.x = -96 * f.facing;
            f.enter(IDLE);
        }
        phase = CALL;
        ticks = 0;
        remaining = ROUND_TICKS;
        decision = 0;
        direction = IDLE;
        stride = 0;
        buffer = 0;
        impact = null;
    }

    function step() {
        ticks++;
        impactAge++;
        if (freeze > 0) { freeze--; return; }
        if (phase != LIVE) {
            if (phase == CALL && ticks >= liveAt()) {
                phase = LIVE;
            } else if (phase == CUT_IN && ticks >= CUT_TICKS) {
                phase = LIVE;
            } else if (phase == ROUND_END) {
                player.age++;
                cpu.age++;
                if (ticks >= roundEnd()) {
                    if (lead.wins == 2) { phase = RESULT; }
                    else { nextRound(); }
                }
            }
            return;
        }
        remaining--;
        if (remaining <= 0 && player.life != cpu.life) {
            if (player.life > cpu.life) { finish(player, cpu); }
            else { finish(cpu, player); }
            return;
        }
        if (remaining < 0) { remaining = 0; }
        var p = player;
        var c = cpu;
        var bot = cpuIntent(c.x - p.x);
        var buf = buffer;
        var input = buf > 0 ? action : direction;
        var st = stride;
        if (st > 0) {
            st--;
            stride = st;
            if (st == 0) {
                if (backing) { stride = 1; }
                else { direction = IDLE; }
            }
        }
        p.advance(input);
        if (buf > 0) {
            buf--;
            if (p.age == 0 && p.state != RISE) { buf = 0; }
            buffer = buf;
        }
        var ps = p.state;
        var cut = (ps == SUPER || ps == ULTIMATE) && p.age == 0;
        c.advance(cut && bot == SUPER ? GUARD : bot);
        var l = p.x;
        var r = c.x;
        var gap = r - l;
        if (gap < 65 || gap > MAX_GAP) {
            var want = gap < 65 ? 65 : MAX_GAP;
            l = (l + r - want) / 2;
            r = l + want;
        }
        if (l < -STAGE_EDGE) {
            l = -STAGE_EDGE;
            if (r < l + 65) { r = l + 65; }
        }
        if (r > STAGE_EDGE) {
            r = STAGE_EDGE;
            if (l > r - 65) { l = r - 65; }
        }
        p.x = l;
        c.x = r;
        var cs = c.state;
        if (cut || ((cs == SUPER || cs == ULTIMATE) && c.age == 0)) {
            lead = cut ? p : c;
            phase = CUT_IN;
            ticks = 0;
            return;
        }
        gap = r - l;
        if (p.connects(c, gap)) { hit(p, c); }
        else if (c.connects(p, gap)) { hit(c, p); }
    }
}

// Ticks until a clip's sound ends, leaving out the silence the build adds after it.
function soundTicks(id) {
    return ((SOUND_MS[id] - SOUND_PAD_MS) * HZ + 999) / 1000;
}
