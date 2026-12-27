from kit import *
import kit
def build():
    st = paint('#39444b', .42, .5); al = metal('#a9aeb2', .3); rub = plain('#0d0f11', .85); d = plain('#121518', .55)
    board('#14191d', [(0, 2.3, 1.2, .5), (2.1, -1.9, .45, .45)])
    first = Vector(local(ROUTE['points'][0])); ahead = (Vector(local(ROUTE['points'][4])) - first).normalized(); gap = (Vector(ROUTE['points'][1]) - Vector(ROUTE['points'][0])).length
    pts = [tuple(first - ahead * gap * i) for i in range(int(1.9 / gap), 0, -1)] + [local(p) for p in ROUTE['points'][:200]]; pts = [p for p in pts if abs(p[2]) < 2.8 and abs(p[0]) < 2.7]; line(pts)
    # Buffer stop behind the cart.
    z = 2.35
    for q in (-GAUGE, GAUGE): box(st, (.14, 1.15, .14), (q, .62, z), r=.02); box(st, (.12, 1.3, .12), (q, .52, z + .22), (.42, 0, 0), r=.02); lathe(al, [(0, -.06), (.06, -.06), (.06, .16), (0, .16)], (q, .92, z - .1), (-math.pi / 2, 0, 0), 20); lathe(rub, [(0, .16), (.17, .16), (.19, .19), (.17, .25), (0, .26)], (q, .92, z - .1), (-math.pi / 2, 0, 0), 28)
    box(st, (1.75, .3, .16), (0, .92, z), r=.03); [screw((x, .92, z - .09), .05, rot=(-math.pi / 2, 0, 0)) for x in (-.8, -.4, .4, .8)]
    # A lamp post by the line.
    x, zz = 2.1, -1.9; lathe(st, [(0, 0), (.3, 0), (.3, .05), (.13, .12), (.07, .3), (.055, 3.9), (0, 3.9)], (x, 0, zz), seg=28); [screw((x + math.cos(a) * .22, .07, zz + math.sin(a) * .22), .04) for a in (0, 1.57, 3.14, 4.71)]
    tube(st, [(x, 3.8, zz), (x, 4.35, zz), (x - .35, 4.55, zz + .25), (x - .75, 4.42, zz + .55)], .05, 10, 8); lathe(d, [(0, .3), (.09, .3), (.12, .2), (.42, .02), (.43, -.03), (.39, -.02), (.1, .14)], (x - .8, 4.22, zz + .58), (.12, 0, .12), 44); lathe(glowing('#ffe6b8', 18), [(0, -.07), (.1, -.05), (.14, .02), (.1, .1), (0, .12)], (x - .8, 4.24, zz + .58), seg=24)
    capacitor(1.95, 1.0, 1.25, .36); capacitor(2.05, .15, .8, .27)
    studio(.95, 1, 1.2, sky=.05); spot((x - .8, 4.1, zz + .58), (-.2, .6, .4), 330, '#ffd9a0', 88, .6, .2, True)
