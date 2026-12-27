from kit import *
import kit
def ringbolts(R, y, n, at, r=.075, m=None):
    for i in range(n): a = (i + .5) * math.tau / n; screw((at[0] + math.cos(a) * R, y, at[2] + math.sin(a) * R), r)
def build():
    ss = metal('#c3c7c9', .2, (1, 30, 1), .2); ss2 = metal('#a8adb0', .27); d = plain('#121518', .55); rub = plain('#0c0e10', .85); blue = paint('#2b4452', .42, .45); C0 = (0, 0, -.4)
    board('#101a22', [(0, -.4, 3.3, 3.3), (-3.95, 1.7, .95, .95), (3.7, 1.7, .9, .7), (0, -1.6, 4, .8)]); track(0, posts=False)
    # Base flanges of a bell-jar vacuum chamber.
    lathe(blue, [(0, 0), (3.1, 0), (3.12, .03), (3.12, .3), (3.05, .36), (0, .36)], C0, seg=72); lathe(ss, [(2.9, .36), (2.92, .4), (2.92, .62), (2.88, .66), (2.35, .66), (2.33, .72), (2.1, .72), (0, .72)], C0, seg=80); ring(rub, 2.2, .055, (0, .735, -.4), seg=72); ringbolts(2.72, .7, 20, C0)
    lathe(d, [(0, .728), (2.05, .728)], C0, seg=64); [lathe(ss2, [(r, .73), (r + .02, .745), (r + .05, .73)], C0, seg=64) for r in (1.5, 1.75)]
    for a in range(6):
        x, z = math.cos(a * 1.047 + .5) * 3.12, -.4 + math.sin(a * 1.047 + .5) * 3.12; box(ss2, (.34, .3, .34), (x, .15, z), (0, -a * 1.047 - .5, 0), r=.03)
    # Two ground columns, a crosshead, and lead screws that carry the bell.
    for q in (-1, 1):
        X = q * 3.3; lathe(ss2, [(0, 0), (.52, 0), (.52, .3), (.46, .36), (.26, .38), (.24, .7), (0, .7)], (X, 0, -1.6), seg=40); ringbolts(.38, .36, 6, (X, 0, -1.6), .05); rod(ss, .15, 8.6, (X, 4.7, -1.6), seg=32)
        with made() as g: tube(ss2, [(math.cos(i * .9) * .062, i * .03, math.sin(i * .9) * .062) for i in range(270)], .022, 1, 5, smooth=False)
        group(g.objs, (X, .6, -2.05)); rod(ss2, .055, 8.1, (X, 4.65, -2.05), seg=16); lathe(blue, [(0, 0), (.42, 0), (.44, .03), (.44, .5), (.4, .55), (0, .55)], (X, 8.7, -1.6), seg=36)
        box(d, (.5, .72, .5), (X, 9.55, -1.75), r=.05); [box(ss2, (.54, .02, .54), (X, 9.32 + i * .09, -1.75), r=0) for i in range(6)]
    box(blue, (7.5, .55, .75), (0, 9.0, -1.7), r=.06, seg=3); [screw((x, 9.0, -1.31), .07, rot=(math.pi / 2, 0, 0)) for x in (-2.6, -1.3, 0, 1.3, 2.6)]
    # Turbo pump, gauge and bellows.
    P0 = (-3.95, 0, 1.75); lathe(d, [(0, 0), (.62, 0), (.62, .1), (.5, .14), (.5, .3)], P0, seg=36); lathe(blue, [(0, .3), (.66, .3), (.68, .34), (.68, 1.1), (.62, 1.18), (0, 1.18)], P0, seg=48); [ring(ss2, .69, .028, (P0[0], .45 + i * .11, P0[2]), seg=44, sides=6) for i in range(6)]; lathe(ss, [(.5, 1.18), (.5, 1.3), (.82, 1.32), (.82, 1.46), (.5, 1.48), (.42, 1.6), (.42, 1.9), (.55, 1.92), (.55, 2.02), (0, 2.02)], P0, seg=48); ringbolts(.7, 1.48, 10, P0, .045)
    pts = [Vector((-3.95, 2.0, 1.75)), Vector((-3.95, 2.75, 1.7)), Vector((-3.6, 3.05, 1.2)), Vector((-3.2, 2.5, .5)), Vector((-2.95, 1.4, .2)), Vector((-2.75, .75, .15))]
    from mathutils.geometry import interpolate_bezier
    cu = []; 
    for i in range(1, len(pts) - 2): cu += [tuple(v) for v in interpolate_bezier(pts[i], pts[i] + (pts[i + 1] - pts[i - 1]) / 6, pts[i + 1] - (pts[i + 2] - pts[i]) / 6, pts[i + 1], 26)][:-1]
    cu = [tuple(pts[0].lerp(pts[1], i / 14)) for i in range(14)] + cu + [tuple(pts[-2].lerp(pts[-1], i / 12)) for i in range(13)]; tube(rub, cu, .16, 1, 10, smooth=False)
    for i in range(0, len(cu) - 1, 1):
        a, b = Vector(cu[i]), Vector(cu[i + 1]); e = (b - a).normalized(); o = lathe(ss, [(.15, -.022), (.2, 0), (.15, .022)], seg=20); q = Vector((0, 1, 0)).rotation_difference(e); o.data.transform((FLIP @ q.to_matrix() @ FLIP.transposed()).to_4x4()); o.data.transform(Matrix.Translation(S(a)))
    lathe(ss, [(0, 0), (.3, 0), (.3, .12), (0, .12)], (-2.72, .66, .12), seg=32)
    gx, gy, gz = -3.0, 1.55, 2.1; rod(ss, .05, 1.0, (gx - .35, 1.4, gz - .2), (0, 0, 1.2), 16); lathe(d, [(0, -.08), (.3, -.08), (.32, 0), (.32, .05), (.28, .06)], (gx, gy, gz), (math.pi / 2 - .3, .2, 0), 40); lathe(plain('#e6e8e4', .4), [(0, .04), (.28, .04)], (gx, gy, gz), (math.pi / 2 - .3, .2, 0), 40)
    with made() as g:
        for i in range(11): a = -2.2 + i * .44; box(d, (.012, .05, .004), (math.sin(a) * .23, math.cos(a) * .23, .05), (0, 0, -a), 0)
        box(plain('#8c2f2a', .4), (.014, .24, .006), (.04, .07, .055), (0, 0, -.6), 0)
    group(g.objs, (gx, gy, gz), (-.3, .2, 0))
    # Control console with a live log.
    X, Z = 3.75, 1.75; lathe(d, [(0, 0), (.5, 0), (.5, .06), (.14, .12), (.12, 1.3), (0, 1.3)], (X, 0, Z), seg=32); grey = paint('#c2c8c7', .42, .35)
    with made() as g:
        box(grey, (1.9, 1.35, .4), (0, 0, 0), r=.08, seg=3); box(d, (1.72, 1.17, .04), (0, 0, .2), r=.03); screen('log', 1.32, .84, (-.14, .08, .226), mat=picture(TEX + '/run.png', .3, 2.2))
        for i in range(3): lathe(plain(['#4b5358', '#4b5358', '#7d2622'][i], .4), [(0, .09), (.06, .085), (.07, .05), (.07, 0)], (.72, .34 - i * .22, .215), (math.pi / 2, 0, 0), 22)
        box(d, (1.2, .06, .05), (-.14, -.47, .22), r=.01)
    group(g.objs, (X, 1.9, Z), (-.25, -.35, 0)); tube(rub, [(X, .3, Z - .1), (X + .1, .1, Z - .8), (3, .08, .6), (2.8, .3, .2)], .05, 10, 7)
    # The bell: glass between two flanges, hung from a yoke.
    old = kit.PART; kit.PART = 'bell'; PIVOT['bell'] = PIVOT['~glass'] = (0, 4.05, -.4)
    with made() as g:
        lathe(ss, [(2.02, 0), (2.42, 0), (2.44, .03), (2.44, .2), (2.4, .24), (2.3, .24), (2.28, .3), (2.18, .3), (2.18, .22), (2.02, .2)], seg=80); lathe(ss, [(2.18, 4.18), (2.3, 4.18), (2.3, 4.26), (2.46, 4.28), (2.46, 4.46), (2.4, 4.52), (1.9, 4.54), (1.7, 4.7), (.9, 4.86), (0, 4.88)], seg=80)
        for i in range(16): a = (i + .5) * math.tau / 16; screw((math.cos(a) * 2.34, 4.55, math.sin(a) * 2.34), .065); screw((math.cos(a) * 2.38, .27, math.sin(a) * 2.38), .045)
        lathe(blue, [(0, 4.86), (.6, 4.86), (.6, 5.05), (.36, 5.1), (.34, 5.4), (0, 5.4)], seg=40); box(blue, (7.0, .4, .42), (0, 5.25, -1.2), r=.05, seg=3); box(blue, (.55, .36, 1.3), (0, 5.25, -.6), r=.05)
        for q in (-1, 1): lathe(ss2, [(.17, -.45), (.34, -.45), (.36, -.42), (.36, .42), (.34, .45), (.17, .45)], (q * 3.3, 5.25, -1.2), seg=36); lathe(ss2, [(0, 4.86), (.12, 4.86), (.12, 5.0), (.18, 5.0), (.18, 5.12), (0, 5.12)], (q * 1.3, -.08, .5), seg=24)
    for o in g.objs:
        for v in o.data.vertices: v.co.z -= .8 * (v.co.z > 2)
    # Raised, the bell clears the head of a robot that rolls in under it.
    group(g.objs, PIVOT['bell'])
    o = lathe(kit.glass('#d8eef4', .02), [(2.24, .28), (2.24, 3.4)], (0, 4.05, -.4), seg=72, part='~glass'); kit.PART = old
    model('metal_toolbox', (-1.9, 0, 3.7), (0, .35, 0), size=1.6, keep=.45) if False else None
    studio(.95, 1, 1.25, sky=.05); area((0, 7.4, -.4), (0, 1, -.4), 2.4, 420, '#8fe0f5', True); bulb((3.4, 2.1, 2.7), 12, '#7cd4ee', .3, True)
