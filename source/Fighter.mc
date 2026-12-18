import Toybox.Lang;

const HZ = 30;
const LIFE = 1000;
const FULL = 100;
const DESPERATE = 300;
const LANCE_HAND = 62;

enum { HANA, KAIDEN }
enum { JAB, KICK, HEAVY, SPECIAL, ANTIAIR, SUPER, ULTIMATE,
       IDLE, ADVANCE, RETREAT, GUARD, DASH, HOP, HIT, BLOCKSTUN, DOWNED, RISE, KO, WIN }
enum { CALL, LIVE, CUT_IN, ROUND_END, RESULT, TALK }

class Move {
    var startup, activeEnd, duration;
    var reach, low, high, hurtRadius;
    var damage, chip, knockback, stop, gain;

    function initialize(start, active, recovery, box as Array<Number>, hurt, hp, guard, push, freeze, meter) {
        startup = start;
        activeEnd = start + active;
        duration = activeEnd + recovery;
        reach = box[0];
        low = box[1];
        high = box[2];
        hurtRadius = hurt;
        damage = hp;
        chip = guard;
        knockback = push;
        stop = freeze;
        gain = meter;
    }
}

function moveTable(kind) as Array<Move> {
    return [
        new Move(2, 3,  5, [ 81, 80, 115], 27,  60,  0, 10, 2, 14),
        new Move(4, 4,  8, [120, 35,  79], 32, 100,  5, 19, 3, 19),
        new Move(7, 4, 12, [105, 60, 130], 36, 170, 12, 43, 5, 26),
        new Move(9, 5, 15, [295, 70, 104], 30, 125, 22, 30, 4, 20),
        kind == HANA ? new Move(3, 6, 14, [ 87, 60, 189], 21, 135, 7, 36, 4, 23)
                     : new Move(5, 6, 14, [150, 40, 220], 24, 110, 7, 34, 4, 23),
        new Move(4, 8, 17, [320,  0, 215], 24, 320, 60, 65, 8,  0),
        new Move(6, 10, 22, [360, 0, 260], 24, 460, 90, 72, 12, 0)
    ];
}

class Fighter {
    var kind, facing, x;
    var moves as Array<Move>;
    var height = 0;
    var state = IDLE;
    var previous = IDLE;
    var entered = 0;
    var missed = false;
    var age = 0;
    var struck = false;
    var push = 0;
    var life = LIFE;
    var meter = 0;
    var wins = 0;

    function initialize(id, direction) {
        kind = id;
        facing = direction;
        x = -direction * 96;
        moves = moveTable(id);
    }

    function enter(next) {
        missed = state < IDLE && !struck;
        previous = state;
        entered++;
        state = next;
        age = 0;
        struck = false;
        height = 0;
    }

    function ready() {
        return state >= IDLE && state <= GUARD;
    }

    // Orion Lance's tip, in world units ahead of the hand. Effects.mc draws the lance there.
    function lanceTravel() {
        var t = (age - moves[SPECIAL].startup + 1) * 80;
        return t > 340 ? 340 : t;
    }

    function armoured() {
        return kind == KAIDEN && state == HEAVY && age < moves[HEAVY].startup;
    }

    function advance(intent) {
        var s = state;
        age++;
        if (s < IDLE) {
            var chain = struck && ((s == JAB && (intent == KICK || intent == HEAVY)) ||
                (s == KICK && intent == SPECIAL) || (intent == SUPER && meter == FULL));
            if (!chain && age < moves[s].duration) {
                if (s == ANTIAIR && kind == HANA && age <= 14) { height = age * (14 - age); }
                return;
            }
        } else if (s == DASH && age < 7) {
            x += 13 * facing;
            return;
        } else if (s == HOP && age < 18) {
            height = age * (18 - age);
            x += 3 * facing;
            return;
        } else if (s == HIT || s == BLOCKSTUN || s == DOWNED) {
            if (push != 0) {
                var delta = (push + (push > 0 ? 2 : -2)) / 3;
                x -= delta * facing;
                push -= delta;
            }
            if (s == DOWNED) {
                if (age >= 16) { enter(RISE); }
                return;
            }
            if (age < (s == HIT ? 8 : 5)) { return; }
        } else if (s == RISE && age < 8) {
            return;
        } else if (s == WIN || s == KO) {
            return;
        }
        if (intent == SUPER) {
            if (meter == FULL) {
                meter = 0;
                if (life <= DESPERATE) { intent = ULTIMATE; }
            } else { intent = SPECIAL; }
        }
        if (s != intent || s < IDLE || s > GUARD) { enter(intent); }
        if (intent == ADVANCE) { x += 5 * facing; }
        if (intent == RETREAT) { x -= 3 * facing; }
    }

    function connects(other as Fighter, distance) {
        var s = state;
        if (s >= IDLE || struck) { return false; }
        var m = moves[s];
        var a = age;
        if (a < m.startup || a >= m.activeEnd) { return false; }
        var os = other.state;
        if (os == DOWNED || os == RISE) { return false; }
        if ((os == SUPER || os == ULTIMATE) && other.age < other.moves[os].startup) { return false; }
        var radius = os < IDLE ? other.moves[os].hurtRadius : 25;
        var reach = m.reach;
        if (kind == KAIDEN && s == SPECIAL) {
            var lt = LANCE_HAND + lanceTravel();
            if (lt < reach) { reach = lt; }
        }
        var h = height;
        var oh = other.height;
        return distance <= reach + radius && h + m.high >= oh && h + m.low <= oh + 150;
    }
}
