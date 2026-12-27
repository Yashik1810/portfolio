from kit import *
import kit
def build():
    fr = paint('#c0c6c4', .4, .5); blue = paint('#29404d', .42, .5); d = plain('#121518', .55); al = metal('#b2b7ba', .28); ss = metal('#8f9599', .24); conc = scanned('brushed_concrete', .22, '#aeb2b1', 1, bumpy=.5); rub = plain('#0c0e10', .85)
    px = ROUTE['stations']['queue']['at'][0]; w, dp = ROUTE['stations']['queue']['size']
    board('#0f2a35', [(-4.2, 1.7, 3.2, 1.2), (0, -2.6, 5.5, 2), (1.7, -5.2, 2.6, 1.6), (-5.6, 3.9, .9, .9), (4.6, 2.2, .8, .8), (5.7, 1.4, .7, .7)]); track(posts=True)
    def curve(P, n=90):
        from mathutils.geometry import interpolate_bezier
        P = [Vector(p) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
        for i in range(1, len(P) - 2): out += interpolate_bezier(P[i], P[i] + (P[i + 1] - P[i - 1]) / 6, P[i + 1] - (P[i + 2] - P[i]) / 6, P[i + 1], 60)[:-1]
        out.append(P[-2]); L = [0]; [L.append(L[-1] + (b - a).length) for a, b in zip(out, out[1:])]; N = int(L[-1] / .1371); r = []; k = 0
        for i in range(N + 1):
            t = L[-1] * i / N
            while k < len(L) - 2 and L[k + 1] < t: k += 1
            r.append(tuple(out[k].lerp(out[k + 1], (t - L[k]) / max(L[k + 1] - L[k], 1e-6))))
        return r
    wall = -40 - px; siding = curve([(wall - 1, 1.6, 1.7), (-14, 1.6, 1.7), (-6, 1.6, 1.7), (-2.7, 1.6, 1.7), (-.8, 1.6, .9), (0, 1.6, -.8), (0, 1.6, -2.6)]); finish_ = curve([[0, 1.6, -2.6], [0.15, 1.575, -4], [0.32, 1.48, -5.06], [0.9, 1.29, -5.95], [1.75, 1.19, -6.4], [2.9, 1.34, -5.85], [3.4, 1.53, -4.5], [3.4, 1.6, -2.6]])
    on = [p for p in siding if p[0] > -w / 2]; off = [p for p in siding if p[0] <= -w / 2]
    line(on, .62, False); line(off, -5.2, True); line([p for p in finish_ if p[2] < -.9], 0, True); line([(3.4, 1.6, -2.6 + i * .137) for i in range(13)], .8, False); line([(-3.4, 1.6, -4.1 + i * .137) for i in range(23)], .8, False)
    # Loading dock and bays.
    box(conc, (5.5, .62, 1.9), (-3.95, .31, 1.7), r=.05); box(conc, (10.7, .74, 3.3), (0, .37, -2.6), r=.06); box(ss, (10.75, .08, .12), (0, .72, -.94), r=.02)
    for i in range(11): box(rub, (.3, .3, .1), (-4.9 + i * .98, .42, -.92), r=.03)
    for x in (-5.15, -1.72, 1.72, 5.15):
        for z in (-1.3, -3.9):
            box(blue, (.3, 3.6, .3), (x, 2.5, z), r=.035); box(blue, (.52, .08, .52), (x, .79, z), r=.02); [screw((x + a * .18, .85, z + b * .18), .045) for a in (-1, 1) for b in (-1, 1)]
        box(blue, (.26, .3, 3), (x, 4.32, -2.6), r=.03); 
        for i in range(9): box(fr, (.05, .26, 2.35), (x, 1.05 + i * .3, -2.6), r=.012, seg=1) if x not in (-5.15, 5.15) or True else None
    for z in (-1.15, -4.05): box(blue, (10.7, .36, .22), (0, 4.34, z), r=.03)
    ribs = metal('#8b9296', .38)
    for i in range(36): box(ribs, (.2, .05, 3.35), (-5.2 + i * .297, 4.6 + .035 * (i % 2), -2.6), r=.015, seg=1)
    box(ribs, (10.6, .03, 3.3), (0, 4.57, -2.6), r=0)
    # Each bay has a lamp housing, a reader and a hanging work light.
    for x in (-3.4, 0, 3.4):
        box(d, (.72, .62, .16), (x, 4.34, -1.05), r=.03); lathe(al, [(.18, 0), (.24, .02), (.25, 0), (.25, -.03)], (x, 4.34, -.95), (math.pi / 2, 0, 0), 30) if x < 3 else None
        box(fr, (2.5, .12, .24), (x, 4.12, -2.5), r=.03); box(glowing('#dff3fb', 9), (2.3, .03, .14), (x, 4.05, -2.5), r=.006, seg=1)
    # Back wall of the first bay: a powered slot with its bus connector.
    box(blue, (3.1, 3.4, .14), (-3.42, 2.5, -4.2), r=.03); box(d, (2.5, 2.4, .06), (-3.42, 2.6, -4.1), r=.02); pc = pcb('#10343c', size=7); box(pc, (2.3, 2.2, .05), (-3.42, 2.6, -4.05), r=.004)
    for i in range(7): box(metal('#d9a94e', .25), (.12, .34, .06), (-3.95 + i * .18, 1.4, -3.98), r=.01, seg=1)
    for i, (x, y) in enumerate(((-4.0, 3.2), (-3.1, 3.2), (-3.5, 2.3))):
        with made() as g: chip(0, 0, 1.3, 1.3, .2, words=['BUS', 'JOB', 'LOG'][i], legs=9)
        group(g.objs, (x, y, -4.02), (math.pi / 2, 0, 0), .48)
    # The tick over the finished bay sits in a steel frame.
    box(al, (1.3, 1.3, .12), (3.4, 4.95, -1.0), r=.05); box(d, (1.16, 1.16, .05), (3.4, 4.95, -.95), r=.02); box(al, (.12, .5, .12), (3.4, 4.45, -1.1), r=.02)
    # Where the waiting line leaves the hall's wall.
    box(d, (.5, 4.6, 3.4), (wall + .1, 2.6, 1.7), r=0); box(fr, (.8, .4, 4.2), (wall + .3, 5, 1.7), r=.05); [box(fr, (.8, 4.8, .4), (wall + .3, 2.6, 1.7 + q * 1.9), r=.05) for q in (-1, 1)]
    model('cardboard_box_01', (4.6, 0, 2.2), (0, .4, 0), size=1.3, keep=.4); model('cardboard_box_01', (5.7, 0, 1.4), (0, -.3, 0), size=1.1, keep=.4); model('plastic_crate_01', (-5.6, 0, 3.9), (0, .2, 0), size=1.25, keep=.4)
    for o in LAST: o.data.materials.clear(); o.data.materials.append(plain('#3b5866', .5))
    studio(1, 1, 1.1, sky=.05); [area((x, 4.0, -2.5), (x, 0, -2.4), 2, 60, '#d9f0fb', True, .2) for x in (-3.4, 0, 3.4)]; bulb((3.4, 4.9, -.3), 14, '#8df0c0', .3, True)
