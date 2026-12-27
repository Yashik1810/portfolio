from kit import *
import kit
def build():
    st = metal('#b2b7ba', .36, None, .1); ss = metal('#8f9599', .32, None, .1); d = plain('#101316', .55); blue = paint('#273f4c', .42, .45); al = metal('#c3c7c9', .28); rub = plain('#0c0e10', .85); X0, Z0 = 0, -1.9
    board('#101a22', [(0, -1.9, 3.9, 3.7), (0, 1.2, 1.9, 1.6), (-3.9, 1.7, .7, .7), (3.9, 1.7, .7, .7)]); track()
    lathe(blue, [(0, 0), (3.65, 0), (3.68, .04), (3.68, .34), (3.6, .42), (0, .42)], (X0, 0, Z0), seg=80)
    # Three tiers of drives around a steel core.
    for i, y in enumerate((1.12, 2.6, 4.08)):
        lathe(st, [(3.36, y - .64), (3.42, y - .6), (3.42, y - .53), (3.3, y - .5), (3.05, y - .48), (3.05, y + .48), (3.3, y + .5), (3.42, y + .53), (3.42, y + .62), (3.36, y + .66)], (X0, 0, Z0), seg=96)
        n = 30
        for k in range(n):
            a = -.42 + k / (n - 1) * (math.pi + .84)
            if i == 1 and abs(a - math.pi / 2) < .5: continue
            with made() as g:
                box(plain('#20272c', .5, .3), (.27, .9, .34), (0, 0, 0), r=.018); box(d, (.2, .46, .02), (0, -.13, .175), r=.008, seg=1); [box(plain('#050607', .8), (.15, .02, .01), (0, -.28 + j * .055, .188), r=0) for j in range(6)]
                box(al, (.17, .05, .07), (0, .3, .2), r=.014); box(al, (.035, .13, .04), (.0, .24, .19), r=.01, seg=1); box(glowing('#8fdcf5' if rnd.random() > .15 else '#e9d79a', 9), (.045, .045, .012), (-.075, .4, .173), r=0)
            group(g.objs, (X0 + math.cos(a) * 3.12, y, Z0 + math.sin(a) * 3.12), (0, -a + math.pi / 2, 0))
    lathe(st, [(3.38, 4.72), (3.46, 4.78), (3.46, 4.98), (3.36, 5.08), (2.6, 5.12), (2.5, 5.22), (1.3, 5.3), (0, 5.32)], (X0, 0, Z0), seg=96)
    for i in range(20): a = i * math.tau / 20; screw((X0 + math.cos(a) * 3.02, 5.13, Z0 + math.sin(a) * 3.02), .08)
    lathe(blue, [(0, 5.3), (.62, 5.3), (.64, 5.34), (.64, 5.75), (.56, 5.84), (0, 5.86)], (X0, 0, Z0), seg=44)
    for q in (-1, 1): tube(rub, [(q * .5, 5.55, Z0), (q * 1.4, 5.8, Z0 - .3), (q * 2.3, 5.5, Z0 - 1.4), (q * 2.75, 4.6, Z0 - 2.6), (q * 2.9, .3, Z0 - 2.9)], .11, 10, 8)
    # The drawer housing, built like a safe.
    box(blue, (2.95, 2.5, 1.5), (0, 2.6, .78), r=.07, seg=3); 
    for x, y, w, h in ((0, 3.62, 2.7, .32), (0, 1.58, 2.7, .32), (-1.19, 2.6, .32, 1.8), (1.19, 2.6, .32, 1.8)): box(st, (w, h, .2), (x, y, 1.52), r=.03)
    box(d, (2.1, 1.76, .1), (0, 2.6, .9), r=0)
    for x in (-1.19, 1.19):
        for y in (1.58, 2.25, 2.95, 3.62): screw((x, y, 1.64), .075, rot=(math.pi / 2, 0, 0))
    box(ss, (2.3, .1, .6), (0, 1.36, 1.6), r=.02)
    # Power and cooling cabinets on both sides.
    for q in (-1, 1):
        X = q * 3.95; box(blue, (.95, 2.55, 1), (X, 1.32, 1.65), r=.05); box(d, (.62, 1.85, .05), (X, 1.4, 2.15), r=.03); [screw((X + a * .39, y, 2.16), .035, rot=(math.pi / 2, 0, 0)) for a in (-1, 1) for y in (.3, 2.4)]
        for i in range(5): lathe(al, [(.085, .0), (.11, .01), (.12, 0), (.12, -.03)], (X, .85 + i * .28, 2.18), (math.pi / 2, 0, 0), 24)
        tube(rub, [(X, 2.4, 1.5), (X, 2.9, 1.3), (X * .9, 3.0, .6), (X * .8, 2.8, .1)], .075, 10, 7)
    def part(n, pv):
        kit.PART = n; PIVOT[n] = pv
    old = kit.PART
    part('tray', (0, 2.62, .1))
    with made() as g: box(ss, (1.75, .06, 2.9), (0, -.78, -.3), r=.015); [box(al, (.05, .36, 2.9), (q * .85, -.62, -.3), r=.012) for q in (-1, 1)]; [box(d, (.12, .1, 2.9), (q * .96, -.7, -.3), r=.02) for q in (-1, 1)]; box(rub, (1.3, .05, 1.2), (0, -.74, .4), r=.02)
    group(g.objs, PIVOT['tray'])
    for q, n in ((-1, 'shutter-l'), (1, 'shutter-r')):
        part(n, (q * .5, 2.55, 1.76))
        with made() as g:
            box(st, (.98, 1.8, .13), (0, 0, 0), r=.025); box(blue, (.72, 1.44, .05), (-q * -.06, 0, .075), r=.02); [box(ss, (.6, .055, .05), (q * .06, -.56 + i * .16, .11), r=.018, seg=2) for i in range(8)]; [screw((q * .06 + a * .3, b * .64, .1), .035, rot=(math.pi / 2, 0, 0)) for a in (-1, 1) for b in (-1, 1)]
        group(g.objs, PIVOT[n])
    part('wheel', (0, 2.55, 2.02))
    with made() as g:
        ring(st, .56, .062, (0, 0, .05), (math.pi / 2, 0, 0), 56, 12); lathe(st, [(0, .2), (.12, .2), (.2, .16), (.26, .08), (.27, -.12), (0, -.12)], (0, 0, 0), (math.pi / 2, 0, 0), 40)
        for i in range(5):
            with made() as s: lathe(st, [(.045, .18), (.04, .36), (.045, .55)], seg=16); lathe(d, [(0, .56), (.075, .57), (.095, .64), (.085, .74), (0, .78)], seg=20)
            group(s.objs, (0, 0, .05), (0, 0, i * math.tau / 5))
    group(g.objs, PIVOT['wheel']); kit.PART = old
    studio(1, 1, 1.2, sky=.05); area((0, 3.2, 4.2), (0, 2.4, 0), 1.6, 90, '#ffd6b0', True); area((-3, 7, 1), (0, 5, -2), 2, 170, '#8fdcf5', True)
