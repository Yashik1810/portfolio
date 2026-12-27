"""The last stop: a small station roof over a pneumatic post desk, a call box, and a dock for the data disk."""
from kit import *
import kit
def payphone(at, yaw):
    """A public telephone: pressed-steel case, handset on its cradle, twelve keys, and a coin return."""
    teal = paint('#1f5a63', .38, .35); st = metal('#b9bfc2', .24); dk = plain('#14181b', .5); key = paint('#d9d6cb', .4, .2); rub = plain('#0d0f11', .6)
    with made() as g:
        slab(teal, rounded(.78, 1.42, .1), .36, (0, .74, 0), r=.03); slab(st, rounded(.66, 1.3, .06), .03, (0, .74, .195), r=.01)
        box(dk, (.84, .06, .44), (0, .03, 0), r=.015)
        # Header with the display, then coin slot and volume key.
        box(dk, (.54, .17, .03), (0, 1.25, .218), r=.012); box(glowing('#9fe3c8', 1.6), (.46, .1, .008), (0, 1.25, .236), r=0); text(dk, 'LIFT HANDSET', .042, (0, 1.25, .241), depth=.001)
        box(dk, (.13, .035, .02), (.2, 1.09, .216), r=.008); box(st, (.09, .012, .03), (.2, 1.09, .224), r=.003); box(st, (.1, .05, .03), (.04, 1.09, .22), r=.01)
        # Keypad.
        box(dk, (.34, .44, .02), (.13, .8, .213), r=.014)
        for i, c in enumerate('123456789*0#'):
            kx, ky = .03 + i % 3 * .1, .95 - i // 3 * .1; box(key, (.078, .074, .035), (kx, ky, .232), r=.014, seg=3); text(dk, c, .05, (kx, ky, .2508), depth=.001)
        # Handset down the left side, resting in two cups, with its armoured cord.
        hx = -.21; lathe(dk, [(0, 0), (.1, 0), (.11, .03), (.1, .07), (.085, .05), (0, .05)], (hx, 1.06, .2), (math.pi / 2, 0, 0), 32); lathe(dk, [(0, 0), (.1, 0), (.11, .03), (.1, .07), (.085, .05), (0, .05)], (hx, .62, .2), (math.pi / 2, 0, 0), 32)
        tube(rub, [(hx, 1.08, .33), (hx, 1.03, .4), (hx, .84, .42), (hx, .65, .4), (hx, .6, .33)], .048, 10, 12)
        for y in (1.06, .62): lathe(rub, [(0, 0), (.088, 0), (.1, .02), (.1, .06), (.06, .1), (0, .1)], (hx, y, .25), (math.pi / 2, 0, 0), 32)
        tube(st, [(hx, .56, .3), (hx - .02, .4, .34), (-.4, .22, .34), (-.5, .3, .24), (-.44, .42, .12), (-.38, .44, .06)], .018, 12, 8)
        # Coin return, instruction card and lock.
        box(dk, (.2, .15, .02), (.18, .32, .213), r=.012); box(st, (.16, .1, .012), (.18, .315, .226), (-.25, 0, 0), r=.004); box(plain('#e9e4d4', .8), (.26, .17, .006), (-.12, .34, .213), r=0); [box(dk, (.2 - .05 * (k % 2), .008, .003), (-.13, .39 - k * .026, .217), r=0) for k in range(5)]
        lathe(st, [(0, 0), (.035, 0), (.035, .02), (0, .02)], (.18, .16, .21), (math.pi / 2, 0, 0), 24); [screw((a * .28, b, .212), .022, rot=(math.pi / 2, 0, 0)) for a in (-1, 1) for b in (.14, 1.35)]
        box(paint('#c9a24a', .4, .2), (.5, .05, .01), (0, 1.375, .214), r=.004)
    return group(g.objs, at, (0, yaw, 0))
FL = (math.pi / 2, 0, 0); DOCK = (0, 7.1, -1.95)
def pipe(pts):
    from mathutils.geometry import interpolate_bezier
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2): out += [tuple(v) for v in interpolate_bezier(P[i], P[i] + (P[i + 1] - P[i - 1]) / 6, P[i + 1] - (P[i + 2] - P[i]) / 6, P[i + 1], 14)][:-1]
    return out + [tuple(P[-2])]
def collar(m, at, ahead, prof, seg=32):
    o = lathe(m, prof, seg=seg); q = Vector((0, 1, 0)).rotation_difference(Vector(ahead).normalized()); o.data.transform((FLIP @ q.to_matrix() @ FLIP.transposed()).to_4x4()); o.data.transform(Matrix.Translation(S(at))); return o
def build():
    al = metal('#b9bec1', .32, None, .1); ss = metal('#9aa0a4', .24, None, .1); brass = metal('#c99b4e', .27, None, .2); d = plain('#121518', .5); fr = paint('#274552', .42, .45); rub = plain('#0c0e10', .85); wal = scanned('walnut_veneer', .22, '#a5937f', .85, bumpy=.2); conc = scanned('brushed_concrete', .3, '#b9bcba', 1, bumpy=.5); wh = plain('#d9dcd8', .5)
    board('#14191d', [(0, -2.6, 5.4, 1.7), (-3.7, .9, 1.1, 1.0), (3.7, .9, 1.1, 1.0), (0, -1, 1.2, .8)]); track()
    # Buffer stop.
    z = -1.2
    for q in (-GAUGE, GAUGE): box(fr, (.16, 1.3, .16), (q, .7, z), r=.02); box(fr, (.14, 1.5, .14), (q, .62, z - .3), (-.45, 0, 0), r=.02); lathe(ss, [(0, -.06), (.06, -.06), (.06, .2), (0, .2)], (q, 1.05, z + .1), FL, 20); lathe(rub, [(0, .2), (.19, .2), (.21, .23), (.19, .3), (0, .31)], (q, 1.05, z + .1), FL, 28)
    box(fr, (1.9, .34, .18), (0, 1.05, z), r=.03); [box(wh, (.16, .345, .01), (-.76 + i * .38, 1.05, z + .092), (0, 0, -.5), r=0) for i in range(5)]
    # Platform, columns and an arched steel roof.
    box(conc, (10.6, .4, 2.6), (0, .2, -3.1), r=.03); box(plain('#c9a13a', .8), (10.6, .006, .14), (0, .403, -1.95), r=0); [box(d, (.012, .008, 2.6), (-5.3 + i * 1.06, .4, -3.1), r=0) for i in range(1, 10)]
    R, base = 4.9, .9
    def arch(m, r, w, dp, zz, n=48):
        P = [(-r, .4, zz)] + [(-r * math.cos(math.pi * i / n), base + r * math.sin(math.pi * i / n), zz) for i in range(n + 1)] + [(r, .4, zz)]; sweep(m, P, [(-dp / 2, -w / 2), (dp / 2, -w / 2), (dp / 2, w / 2), (-dp / 2, w / 2)])
    for zz in (-2.15, -4.05): arch(fr, R, .08, .3, zz); arch(fr, R - .5, .08, .3, zz); arch(fr, R - .25, .42, .05, zz)
    for zz in (-2.15, -4.05):
        for i in range(25): a = math.pi * (i + .5) / 25; [screw((math.cos(a) * (R + o), base + math.sin(a) * (R + o), zz + .03), .035, rot=FL) for o in (-.08, -.42)]
    for i in range(13): a = math.pi * i / 12; box(fr, (.12, .12, 1.9), (math.cos(a) * (R - .02), base + math.sin(a) * (R - .02), -3.1), (0, 0, a), r=.01)
    fan = plain('#a9cdd6', .35)
    for i in range(12):
        a = math.pi * (i + .5) / 12
        for r0, r1 in ((1.35, 2.75), (2.85, 4.3)):
            da = math.pi / 24 - .06 / r0; k = 5; pts = [(math.cos(a - da + 2 * da * j / k) * r1, math.sin(a - da + 2 * da * j / k) * r1) for j in range(k + 1)] + [(math.cos(a + da - 2 * da * j / k) * r0, math.sin(a + da - 2 * da * j / k) * r0) for j in range(k + 1)]
            slab(glowing(['#ffe9b8', '#cfeaf0', '#8fd3e6', '#eaf4ef'][(i * 7 + (r0 > 2) * 2) % 4], .75), pts, .03, (0, base, -4.0), r=.003)
        b = math.pi * i / 12; box(fr, (3.05, .06, .1), (math.cos(b) * 2.8, base + math.sin(b) * 2.8, -3.98), (0, 0, b), r=.008, seg=1)
    for r in (1.3, 2.8): arch(fr, r, .07, .1, -3.98, 32)
    slab(fan, [(math.cos(math.pi * j / 20) * 1.24, math.sin(math.pi * j / 20) * 1.24) for j in range(21)], .03, (0, base, -4.0), r=.003); box(fr, (8.9, .12, .14), (0, base, -3.98), r=.01)
    for x in (-3.2, 3.2):
        box(wal, (1.7, .09, .52), (x * .72, .86, -3.2), r=.02); box(wal, (1.7, .5, .07), (x * .72, 1.22, -3.46), (-.16, 0, 0), r=.02); [box(ss, (.07, .46, .5), (x * .72 + q * .68, .63, -3.2), r=.02) for q in (-1, 1)]
    # The dock on top of the arch.
    x, y, zz = DOCK; lathe(fr, [(0, -.42), (1.5, -.42), (1.56, -.38), (1.56, -.1), (1.5, -.04), (0, -.04)], DOCK, FL, 72); lathe(al, [(1.16, -.06), (1.16, .02), (1.24, .05), (1.42, .05), (1.46, .02), (1.46, -.06)], DOCK, FL, 72); lathe(d, [(0, -.03), (1.17, -.03)], DOCK, FL, 60); [box(brass, (.07, .2, .05), (math.sin(i * math.pi / 16) * 1.04, y + math.cos(i * math.pi / 16) * 1.04, zz - .01), (0, 0, -i * math.pi / 16), r=.008, seg=1) for i in range(32)]; [screw((math.sin(a) * 1.34, y + math.cos(a) * 1.34, zz + .055), .05, rot=FL) for a in [i * math.pi / 5 for i in range(10)]]
    box(fr, (1.5, .7, .3), (0, 5.95, zz - .2), r=.03); [tube(rub, [(q * 1.4, y - .5, zz - .2), (q * 2.2, y - .7, zz - .3), (q * 2.9, 5.0, -2.2), (q * 3.45, 4.35, -2.3)], .06, 8, 7) for q in (-1, 1)]
    # The big glass tube takes the disk.
    for yy, w in ((3.95, .1), (4.62, .06), (5.3, .1)): lathe(brass, [(.86, -w), (.95, -w), (.97, -w + .02), (.97, w - .02), (.95, w), (.86, w)], (0, yy, 1.9), seg=60); [screw((math.cos(a) * .98, yy, 1.9 + math.sin(a) * .98), .03, rot=(0, -a, -math.pi / 2)) for a in [i * math.pi / 4 for i in range(8)]]
    lathe(brass, [(.88, 3.85), (.95, 3.84), (1.3, 3.42), (1.32, 3.38), (1.28, 3.38), (.88, 3.8)], (0, 0, 1.9), seg=60); [tube(fr, [(q * .95, 5.3, 1.8), (q * 1.7, 5.7, .2), (q * 2.3, 5.25, -2.1)], .07, 10, 8) for q in (-1, 1)]; [tube(fr, [(q * .95, 4.0, 1.8), (q * 2.6, 4.0, -.4), (q * 3.9, 3.9, -2.1)], .055, 10, 8) for q in (-1, 1)]
    lathe(kit.glass('#d8eef4', .02), [(.88, 3.95), (.88, 5.3)], (0, 0, 1.9), seg=60, part='~tube')
    # Post desk on the left, call box on the right. Each feeds a small tube.
    for q in (-1, 1):
        x = q * 3.7; lane = pipe([(x, 1.7, .75), (x, 3.4, .75), (x * .98, 4.5, .2), (x * .86, 5.3, -1.4), (x * .78, 5.6, -3.2), (x * .74, 5.7, -4.3)]); tube(kit.glass('#d8eef4', .02), lane, .31, 1, 16, part='~lane' + ('l' if q < 0 else 'r'), smooth=False)
        for i in (0, 10, 20, 34, 48, 62, len(lane) - 2): a, b = Vector(lane[i]), Vector(lane[i + 1]); collar(brass, lane[i], b - a, [(.32, -.06), (.38, -.06), (.39, -.04), (.39, .04), (.38, .06), (.32, .06)], 36)
        lathe(brass, [(.32, .0), (.5, 0), (.52, .03), (.52, .12), (.42, .2), (.33, .24)], (x, 1.62, .75), seg=40); lathe(d, [(0, .02), (.32, .02)], (x, 1.62, .75), seg=30)
        box(wal, (2.1, 1.35, 1.35), (x, .8, .85), r=.03, seg=3); box(fr, (2.16, .14, 1.42), (x, .07, .85), r=.02); box(al, (2.2, .1, 1.46), (x, 1.54, .85), r=.03); [box(brass, (.05, 1.2, .03), (x + a * .98, .82, 1.53), r=.008) for a in (-1, 1)]
    x = -3.7
    with made() as g: box(fr, (1.2, .92, .14), (0, 0, 0), r=.04, seg=3); screen('mail', 1.04, .78, (0, 0, .074), mat=picture(TEX + '/mail.png', .3, 1.4, name='mail'))
    group(g.objs, (x - .42, 2.1, 1.12), (-.12, .15, 0)); rod(ss, .06, .3, (x - .42, 1.66, 1.1), seg=16); box(d, (1.1, .05, .36), (x - .42, 1.62, 1.4), r=.01); [box(plain('#2b3238', .5), (.075, .03, .065), (x - .88 + i * .092, 1.65, 1.28 + r * .08), r=.006, seg=1) for i in range(11) for r in range(4)]
    box(d, (1.0, .1, .03), (x, .95, 1.53), r=.01); box(al, (1.2, .3, .02), (x, .95, 1.525), r=.02); photo('slots', .5, .25, (x, .52, 1.53), rough=.6); [box(plain(c, .85), (.62, .012, .4), (x + .62, 1.6 + i * .013, 1.25), (0, .1 * (i % 3 - 1), 0), r=0) for i, c in enumerate(('#efece2', '#d8e2e4', '#efece2', '#c8b48a', '#efece2'))]
    # A call box stands beside the desk.
    x = 3.7; payphone((x - .66, 1.59, 1.12), .12); box(d, (.9, .5, .03), (x, .85, 1.53), r=.01); [box(al, (.8, .03, .02), (x, .68 + i * .085, 1.55), (.5, 0, 0), r=0) for i in range(5)]
    # A station clock.
    tube(fr, [(4.95, .4, -1.5), (4.95, 3.2, -1.5)], .08, 1, 12, smooth=False); lathe(fr, [(0, 0), (.3, 0), (.3, .06), (.12, .2), (.1, .4), (0, .4)], (4.95, .0, -1.5), seg=28); lathe(fr, [(0, -.14), (.52, -.14), (.56, -.1), (.56, .1), (.52, .14), (0, .14)], (4.95, 3.7, -1.5), FL, 48); lathe(glowing('#f4f1e2', 1.4), [(0, .145), (.47, .145)], (4.95, 3.7, -1.5), FL, 48)
    for i in range(12): a = i * math.pi / 6; box(d, (.03 if i % 3 == 0 else .016, .09, .006), (4.95 + math.sin(a) * .39, 3.7 + math.cos(a) * .39, -1.35), (0, 0, -a), 0)
    old = kit.PART
    for n, w, l in (('hour', .035, .24), ('minute', .024, .36)): kit.PART = n; PIVOT[n] = (4.95, 3.7, -1.34 + (.012 if n == 'minute' else 0)); box(d, (w, l, .008), (4.95, 3.7 + l * .38, PIVOT[n][2]), r=0)
    kit.PART = old; model('potted_plant_04', (-4.95, .4, -2.6), (0, .3, 0), size=1.7, keep=.3)
    studio(1.05, 1.1, 1.2, sky=.055); area((0, 3, -3.6), (0, 1.8, 0), 4.5, 330, '#ffe4b4', True, .7); area((0, 6.8, -.9), (0, 7.1, -2), 1.2, 70, '#8fdcf5', True); [bulb((q * 3.7, 2.9, 2.0), 26, '#ffe2b0', .3, True) for q in (-1, 1)]
