"""A turntable as wide as a railway one, beside a wall of weight stacks and a loaded barbell."""
from kit import *
import kit
CX, CZ = .2, .4
def column(i): return -5.3 + i * 1.1
def build():
    al = metal('#b9bec1', .3); ss = metal('#9aa0a4', .22); d = plain('#121518', .5); fr = paint('#35525f', .42, .45); rub = plain('#0e1012', .8); wal = scanned('walnut_veneer', .16, '#8d7a6a', .8, bumpy=.2); M = column(3)
    board('#101c2b', [(CX, CZ, 4.7, 4.7), (M, -4.25, 4.3, .8), (4.8, 3.3, 1, 1)]); track(posts=False)
    # Walnut plinth and the well that the record turns in.
    lathe(wal, [(4.18, .2), (4.62, .2), (4.7, .16), (4.72, .0), (4.18, 0)], (CX, 0, CZ), seg=120); lathe(al, [(4.16, .12), (4.16, .225), (4.24, .235), (4.26, .2)], (CX, 0, CZ), seg=120); lathe(d, [(0, .02), (4.2, .02)], (CX, 0, CZ), seg=80)
    for i in range(24): a = i * math.tau / 24 + .1; screw((CX + math.cos(a) * 4.46, .2, CZ + math.sin(a) * 4.46), .055)
    # Strobe lamp and the speed switch.
    x, z = -5.1, -1.3; lathe(fr, [(0, 0), (.42, 0), (.42, .42), (.38, .46), (0, .46)], (x, 0, z), seg=36); lathe(al, [(0, .46), (.26, .46), (.28, .49), (.28, .62), (.25, .66), (0, .66)], (x, 0, z), seg=36); box(plain('#e9ece9', .5), (.03, .01, .16), (x, .665, z - .14), r=0)
    # Tonearm base.
    bx, bz = 4.8, 3.3; lathe(fr, [(0, 0), (.82, 0), (.84, .03), (.84, .26), (.8, .3), (0, .3)], (bx, 0, bz), seg=60); lathe(al, [(0, .3), (.56, .3), (.58, .33), (.58, .72), (.54, .77), (0, .77)], (bx, 0, bz), seg=48); [ring(d, .583, .008, (bx, .4 + i * .07, bz), seg=48, sides=5) for i in range(5)]; lathe(ss, [(0, .77), (.24, .77), (.24, 1.12), (.2, 1.15), (0, 1.15)], (bx, 0, bz), seg=32); rod(ss, .05, 1.0, (bx + .62, .5, bz - .6), seg=16); lathe(al, [(0, 0), (.16, 0), (.16, .1), (0, .1)], (bx + .62, 1.0, bz - .6), seg=22); tube(rub, [(bx + .3, .1, bz + .7), (bx + .9, .05, bz + .4), (5.9, .05, 1.2), (6.1, .05, -1.5)], .05, 8, 6)
    # The machine that holds the weight stacks.
    Z = -4.25; box(fr, (8.5, .26, 1.5), (M, .13, Z), r=.03); box(rub, (8.2, .06, 1.2), (M, .29, Z), r=.02)
    for x in (M - 4.05, M + 4.05): box(fr, (.3, 4.25, .3), (x, 2.3, Z - .3), r=.03); box(fr, (.3, 4.25, .3), (x, 2.3, Z + .35), r=.03); [box(fr, (.12, .12, .6), (x, y, Z), r=.01) for y in (.9, 2.3, 3.6)]; [lathe(d, [(0, .0), (.03, 0)], (x, .7 + i * .22, Z + .502), (math.pi / 2, 0, 0), 10) for i in range(16)]
    for z in (-.3, .35): box(fr, (8.5, .3, .26), (M, 4.4, Z + z), r=.03)
    box(paint('#3a4a54', .5, .2), (7.9, 3.9, .05), (M, 2.3, Z - .42), r=0)
    for i in range(7):
        x = column(i); [rod(ss, .045, 3.75, (x + q * .3, 2.35, Z), seg=14) for q in (-1, 1)]; [box(rub, (.2, .16, .2), (x + q * .3, .4, Z), r=.03) for q in (-1, 1)]; lathe(ss, [(0, -.05), (.2, -.05), (.23, -.03), (.2, 0), (.23, .03), (.2, .05), (0, .05)], (x, 4.28, Z), (math.pi / 2, 0, 0), 28); box(fr, (.4, .1, .4), (x, 4.52, Z), r=.02)
    # Dumbbells on a rack beside the record.
    old = kit.PART
    kit.PART = 'plate'; PIVOT['plate'] = (M, .74, Z)
    with made() as g: box(metal('#8e979c', .36, None, .35), (.92, .185, .62), (0, 0, 0), r=.025); box(plain('#e2e5e1', .5), (.34, .1, .012), (0, 0, .312), r=.004, seg=1); [box(d, (.012, .05, .004), (-.15 + i * .1, 0, .32), r=0) for i in range(4)]; lathe(d, [(0, 0), (.05, 0)], (.33, 0, .314), (math.pi / 2, 0, 0), 14)
    group(g.objs, PIVOT['plate'])
    kit.PART = 'weights'; PIVOT['weights'] = (M, 5.35, Z); kn = metal('#aeb3b6', .32, None, .15)
    with made() as g:
        rod(kn, .06, 9.9, (0, 0, 0), (0, 0, math.pi / 2), 24)
        for q in (-1, 1):
            rod(ss, .1, 1.4, (q * 4.35, 0, 0), (0, 0, math.pi / 2), 24); lathe(ss, [(0, 0), (.17, 0), (.17, .1), (0, .1)], (q * 3.62, 0, 0), (0, 0, -q * math.pi / 2), 24)
            for k, (r, c, t) in enumerate(((.98, '#17191c', .2), (.98, '#2c5b6e', .17), (.7, '#17191c', .14), (.5, '#7b8387', .1))):
                xx = 3.86 + sum((.22, .19, .16, .12)[:k]); lathe(plain(c, .6), [(.1, t / 2 - .02), (.2, t / 2 - .01), (.24, t / 2 - .05), (r * .62, t / 2 - .06), (r * .74, t / 2 - .01), (r - .05, t / 2), (r, t / 2 - .04), (r, -t / 2 + .04), (r - .05, -t / 2), (.1, -t / 2)], (q * xx, 0, 0), (0, 0, -q * math.pi / 2), 64); lathe(ss, [(.1, t / 2 - .0), (.19, t / 2 - .0), (.19, -t / 2)], (q * xx, 0, 0), (0, 0, -q * math.pi / 2), 32)
            lathe(d, [(.1, -.08), (.2, -.08), (.2, .08), (.1, .08)], (q * 4.66, 0, 0), (0, 0, math.pi / 2), 24); box(ss, (.05, .26, .05), (q * 4.66, .24, 0), r=.01)
            rod(ss, .075, 1.9, (q * 2.4, -1.05, 0), seg=20); box(fr, (.3, .1, .34), (q * 2.4, -.12, 0), r=.02); [box(fr, (.3, .22, .08), (q * 2.4, .0, z), r=.02) for z in (-.13, .13)]
    group(g.objs, PIVOT['weights'])
    kit.PART = 'arm'; PIVOT['arm'] = (bx, 1.3, bz)
    with made() as g:
        tube(ss, [(0, 0, 0), (0, 0, .8), (.02, .0, 1.6), (.12, 0, 2.2), (.0, 0, 2.85)], .085, 12, 12); lathe(d, [(0, -.32), (.36, -.32), (.38, -.28), (.38, .2), (.34, .26), (.12, .3), (.1, .5)], (0, 0, -.72), (math.pi / 2, 0, 0), 44); [ring(al, .385, .01, (0, 0, -.9 + i * .1), (math.pi / 2, 0, 0), 44, 5) for i in range(3)]
        lathe(ss, [(0, -.22), (.2, -.22), (.23, -.18), (.23, .18), (.2, .22), (0, .22)], (0, 0, 0), (0, 0, 0), 32); rod(ss, .05, .7, (0, 0, 0), (0, 0, math.pi / 2), 16); [box(al, (.06, .44, .26), (q * .33, -.06, 0), r=.02) for q in (-1, 1)]
        slab(d, [(-.22, 0), (.22, 0), (.27, .8), (.2, .98), (-.2, .98), (-.27, .8)], .08, (0, .04, 2.72), (math.pi / 2, 0, 0), r=.015); box(plain('#2c5b6e', .35), (.34, .24, .5), (0, -.12, 3.34), r=.04); tube(ss, [(.2, .06, 3.3), (.42, .1, 3.4), (.5, .16, 3.62)], .022, 6, 6); box(ss, (.04, .14, .04), (0, -.27, 3.5), (.4, 0, 0), r=.005)
        for i, c in enumerate(('#8c2f2a', '#d9dcd9', '#2c5b6e', '#4f8f6a')): tube(plain(c, .5), [(-.12 + i * .08, 0, 2.78), (-.12 + i * .08, .03, 2.98), (-.1 + i * .07, -.04, 3.1)], .012, 4, 4)
    group(g.objs, PIVOT['arm']); kit.PART = old
    model('boombox', (-5.5, 0, 2.9), (0, .55, 0), size=1.6, keep=.3); model('portable_cassette_player', (5.7, 0, -1.6), (0, -.6, 0), size=1.1, keep=.5) if False else None
    studio(1.05, 1, 1.3, sky=.05); area((M, 4.1, Z + .1), (M, 1, Z + .8), 7, 620, '#a9e4f5', True, .08); area((M, 5.2, Z + 3.4), (M, 2.2, Z), 7, 420, '#dff1f8', True, .2); spot((4.4, 5, 4.2), (CX, 0, CZ), 950, '#ffe6c0', 80, .7, .3, True)
