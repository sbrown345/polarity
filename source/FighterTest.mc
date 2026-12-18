import Toybox.Test;

(:test)
function strikeWindow(logger) {
    var a = new Fighter(HANA, 1);
    var b = new Fighter(KAIDEN, -1);
    a.advance(JAB);
    for (var frame = 0; frame < 10; frame++) {
        Test.assertEqual(frame >= 2 && frame < 5, a.connects(b, 90));
        Test.assert(!a.connects(b, 120));
        a.advance(IDLE);
    }
    Test.assert(a.ready());
    a.advance(SUPER);
    Test.assertEqual(SPECIAL, a.state);
    b.meter = FULL;
    b.advance(SUPER);
    Test.assertEqual(SUPER, b.state);
    Test.assertEqual(0, b.meter);
    return true;
}

(:test)
function desperationUltimate(logger) {
    var f = new Fighter(KAIDEN, -1);
    f.meter = FULL;
    f.life = DESPERATE;
    f.advance(SUPER);
    Test.assertEqual(ULTIMATE, f.state);
    Test.assertEqual(0, f.meter);
    return true;
}
