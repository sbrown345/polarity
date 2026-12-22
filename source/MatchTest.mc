import Toybox.Test;

(:test)
function blockAndPunish(logger) {
    var m = new Match(HANA);
    m.phase = LIVE;
    m.player.x = -40;
    m.cpu.x = 40;
    m.direction = RETREAT;
    m.cpu.enter(KICK);
    m.step();
    for (var i = 0; i < 4; i++) { m.step(); }
    Test.assertEqual(LIFE - 5, m.player.life);
    Test.assertEqual(BLOCKSTUN, m.player.state);
    Test.assertEqual(7, m.player.meter);
    m.cpu.enter(IDLE);
    m.player.enter(HEAVY);
    m.player.age = 12;
    Test.assertEqual(JAB, m.cpuIntent(87));
    return true;
}

(:test)
function rounds(logger) {
    var m = new Match(HANA);
    m.begin();
    for (var i = 0; i < 3; i++) {
        Test.assertEqual(i + 1, m.round);
        for (var j = 0; j < m.liveAt(); j++) { m.step(); }
        Test.assertEqual(LIVE, m.phase);
        m.remaining = 1;
        if (i == 1) { m.cpu.life--; }
        else { m.player.life--; }
        for (var k = 0; k < 82; k++) { m.step(); }
    }
    Test.assertEqual(RESULT, m.phase);
    Test.assertEqual(2, m.cpu.wins);
    Test.assertEqual(1, m.player.wins);
    return true;
}

(:test)
function cancelAndPull(logger) {
    var m = new Match(KAIDEN);
    m.phase = LIVE;
    m.player.x = -44;
    m.cpu.x = 44;
    m.decision = 25;
    m.queue(JAB);
    m.step();
    m.step();
    m.step();
    Test.assertEqual(LIFE - 60, m.cpu.life);
    m.queue(KICK);
    m.step();
    m.step();
    Test.assertEqual(JAB, m.player.state);
    m.step();
    Test.assertEqual(KICK, m.player.state);
    m.player.enter(ANTIAIR);
    m.player.age = 4;
    var before = m.cpu.x;
    for (var i = 0; i < 6; i++) { m.step(); }
    Test.assert(m.cpu.x < before);
    return true;
}

(:test)
function ironWillArmour(logger) {
    var m = new Match(HANA);
    m.phase = LIVE;
    m.player.x = -40;
    m.cpu.x = 40;
    m.decision = 25;
    m.cpu.enter(HEAVY);
    m.queue(JAB);
    for (var i = 0; i < 3; i++) { m.step(); }
    Test.assertEqual(LIFE - 60, m.cpu.life);
    Test.assertEqual(HEAVY, m.cpu.state);
    return true;
}

(:test)
function guardLastsWhileHeld(logger) {
    var m = new Match(HANA);
    m.phase = LIVE;
    m.direction = RETREAT;
    m.stride = 18;
    m.backing = true;
    for (var i = 0; i < 40; i++) { m.step(); }
    Test.assertEqual(RETREAT, m.direction);
    m.backing = false;
    m.step();
    Test.assertEqual(IDLE, m.direction);
    m.direction = RETREAT;
    m.stride = 18;
    for (var j = 0; j < 17; j++) { m.step(); }
    Test.assertEqual(RETREAT, m.direction);
    m.step();
    Test.assertEqual(IDLE, m.direction);
    return true;
}
