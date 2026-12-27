"""The guide robot and its rail cart. Sizes match the site's own rig: the cart at a gauge of 0.5, and the robot in its own units."""
from kit import *
import kit
WHITE = dict(color='#d9dcda', rough=.36, wear=.32, under='#7d8184', dirt=.32, coat=.35)
def shell(mat, size, at, r, seams=(), axis='z', seg=8, gap=.007, inner=True, rot=(0, 0, 0)):
    """A moulded cover cut along its seams, with a dark gasket showing in each gap."""
    out = []; ax = {'x': (1, 0, 0), 'y': (0, 0, 1), 'z': (0, -1, 0)}[axis]; cuts = [-9, *seams, 9]
    for a, b in zip(cuts, cuts[1:]):
        o = box(mat, size, r=r, seg=seg); bm = bmesh.new(); bm.from_mesh(o.data)
        for k, s in ((a + gap, 1), (b - gap, -1)):
            if abs(k) < 8: v = Vector(ax) * k; geo = bm.verts[:] + bm.edges[:] + bm.faces[:]; res = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=v, plane_no=Vector(ax) * s, clear_inner=True); e = [x for x in res['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]; bmesh.ops.holes_fill(bm, edges=e)
        bm.to_mesh(o.data); bm.free(); sharpen(o, .7); out.append(o)
    if inner and seams: out.append(box(plain('#0b0d0f', .8), tuple(v * .985 for v in size), r=r * .97, seg=5))
    return group(out, at, rot)
def tiny(at, r=.018, rot=(math.pi / 2, 0, 0)):
    m = metal('#8d9295', .3); rod(m, r, r * .8, at, rot, 14, r * .85); o = rod(plain('#08090a', .7), r * .45, r * .3, (0, r * .42, 0), seg=6, bev=0); group([o], at, rot)
def P(p): kit.PART = p
def robot():
    w = paint(**WHITE); g = paint('#3b454c', .5, .3, '#8d9396'); d = plain('#121518', .55); rub = plain('#0e1012', .85); al = metal('#b7bcbf', .28); st = metal('#8f9599', .22); gl = plain('#030405', .06, coat=1); fl = (math.pi / 2, 0, 0); sd = (0, 0, math.pi / 2)
    P('torso')
    shell(w, (.8, .62, .58), (0, -.17, 0), .2, (.03,)); box(g, (.56, .2, .42), (0, -.52, 0), r=.07, seg=5)
    for i in range(5): ring(rub, .13 - .004 * i, .022, (0, .125 + i * .026, 0), seg=32, sides=8)
    lathe(al, [(.15, .1), (.2, .1), (.205, .12), (.17, .15), (.15, .15)], (0, 0, 0), seg=36)
    shell(d, (.5, .33, .07), (0, -.13, .27), .06, seg=6); box(gl, (.43, .26, .03), (0, -.13, .305), r=.03, seg=5)
    for x in (-.31, .31):
        for y in (.01, -.36): tiny((x, y, .282 if y < 0 else .283))
    for i in range(6): box(d, (.028, .006, .05), (-.05 + i * .02, -.355, .27), r=0)
    text(plain('#51595e', .6), 'YG-01', .05, (.13, -.36, .275), (.41, 0, 0), .002)
    shell(g, (.54, .46, .2), (0, -.14, -.36), .07, seg=5); [box(al, (.02, .27, .09), (-.18 + i * .045, -.18, -.475), r=.006, seg=1) for i in range(9)]
    box(d, (.4, .05, .02), (0, .03, -.46), r=.008); [tiny((x, y, -.462), .016, (-math.pi / 2, 0, 0)) for x in (-.22, .22) for y in (-.32, .04)]
    for q in (-1, 1): tube(rub, [(q * .18, .06, -.42), (q * .22, .2, -.46), (q * .2, .3, -.36), (q * .12, .24, -.18)], .026, 8, 7)
    for q in (-1, 1):
        lathe(al, [(.15, -.04), (.155, .0), (.13, .035), (0, .035)], (q * .4, .02, 0), (0, 0, -q * math.pi / 2), 36); lathe(d, [(0, -.1), (.08, -.085), (.112, -.03), (.115, .02), (.09, .075), (0, .095)], (q * .47, .02, 0), seg=28)
        hip, knee, ankle = (q * .17, -.5, .12), (q * .215, -.4, .4), (q * .235, -.5, .63)
        def limb(a, b, r0, r1, m, trim=.05):
            v = Vector(b) - Vector(a); L = v.length; e = v.normalized(); p = math.asin(e.y); y = math.atan2(e.x, e.z); o = lathe(m, [(0, trim), (r0 * .8, trim), (r0, trim + .03), ((r0 + r1) / 2 * 1.04, L / 2), (r1, L - trim - .03), (r1 * .8, L - trim), (0, L - trim)], seg=28); o.data.transform((Matrix.Translation(S(a)) @ (FLIP @ (Euler((0, y, 0)).to_matrix() @ Euler((math.pi / 2 - p, 0, 0)).to_matrix()) @ FLIP.transposed()).to_4x4()))
        rod(st, .05, .3, ((hip[0] + knee[0]) / 2, -.45, .26), (math.pi / 2 - .34, 0, 0), 18); limb(hip, knee, .105, .092, w); limb(knee, ankle, .088, .075, g, .07)
        rod(al, .098, .13, knee, sd, 32, bev=.02); rod(d, .06, .15, knee, sd, 24); [tiny((knee[0] + e * .078, knee[1], knee[2]), .022, (0, 0, -e * math.pi / 2)) for e in (-1, 1)]
        with made() as b: shell(g, (.25, .38, .17), (0, 0, 0), .075, seg=6); box(rub, (.232, .36, .04), (0, 0, .087), r=.018, seg=3); [box(rub, (.19, .02, .02), (0, -.14 + i * .047, .112), r=.006, seg=1) for i in range(7)]
        group(b.objs, (q * .24, -.43, .7), (.2, 0, -q * .1))
    P('head'); hy = .42; o0 = (0, .2, 0)
    with made() as h:
        shell(w, (1.12, .76, .82), (0, hy, 0), .27, (.1,), seg=10); shell(d, (.98, .57, .13), (0, hy - .01, .345), .11, seg=8); box(gl, (.915, .5, .05), (0, hy - .01, .395), r=.024, seg=6)
        for q in (-1, 1):
            shell(w, (.1, .42, .36), (q * .585, hy, -.04), .045, seg=5); lathe(g, [(0, .045), (.1, .045), (.115, .035), (.12, 0)], (q * .62, hy, -.04), (0, 0, -q * math.pi / 2), 32); [box(d, (.006, .016, .13), (q * .667, hy - .045 + i * .03, -.04), r=0) for i in range(4)]
            [tiny((q * .632, hy + a * .17, -.04 + b * .13), .015, (0, 0, -q * math.pi / 2)) for a in (-1, 1) for b in (-1, 1)]
        for i in range(5): box(d, (.36, .018, .02), (0, hy - .14 + i * .048, -.405), r=.005, seg=1)
        for x in (-.42, .42): tiny((x, hy - .2, -.4), .018, (-math.pi / 2, 0, 0))
        lathe(al, [(0, 0), (.085, 0), (.085, .025), (.06, .045), (.03, .05), (.026, .09), (0, .09)], (.2, hy + .375, -.05), seg=28); tube(st, [(.2 + math.cos(i * .9) * .028, hy + .45 + i * .0042, -.05 + math.sin(i * .9) * .028) for i in range(30)], .008, 2, 5, smooth=False); rod(st, .012, .2, (.2, hy + .53, -.05), seg=12); lathe(al, [(.0, -.05), (.045, -.05), (.055, -.03), (.055, -.01), (0, -.01)], (.2, hy + .6, -.05), seg=24)
        text(plain('#7b8387', .6), 'GUIDE', .055, (-.15, hy + .348, .278), (-1.05, 0, 0), .002)
    group(h.objs, o0); PIVOT['head'] = o0
    for q, n in ((-1, 'l'), (1, 'r')):
        sh = (q * .47, .02, 0); P('upper-' + n); PIVOT[kit.PART] = sh
        with made() as a: shell(w, (.165, .25, .165), (0, -.155, 0), .07, (), seg=6); lathe(d, [(.05, -.31), (.062, -.3), (.062, -.02), (.05, -.01)], seg=24); rod(al, .03, .21, (0, -.1, 0), fl, 20); box(g, (.17, .03, .17), (0, -.235, 0), r=.014)
        group(a.objs, sh)
        el = (sh[0], sh[1] - .31, 0); P('fore-' + n); PIVOT[kit.PART] = el
        with made() as a:
            rod(al, .078, .15, (0, 0, 0), sd, 30, bev=.016); rod(d, .05, .17, (0, 0, 0), sd, 24); [tiny((e * .088, 0, 0), .02, (0, 0, -e * math.pi / 2)) for e in (-1, 1)]
            shell(w, (.16, .2, .16), (0, -.165, 0), .066, (), seg=6); lathe(al, [(.05, -.29), (.072, -.285), (.076, -.265), (.06, -.255)], seg=28); tube(rub, [(0, -.02, -.07), (0, -.12, -.12), (0, -.27, -.1), (0, -.32, -.03)], .014, 6, 6)
            box(d, (.17, .11, .11), (0, -.33, 0), r=.035, seg=5)
            for x in (-.058, 0, .058): box(d, (.046, .075, .062), (x, -.405, .004), r=.018, seg=4); rod(st, .017, .05, (x, -.445, .006), sd, 14); box(d, (.044, .07, .056), (x, -.482, .014), (-.22, 0, 0), r=.018, seg=4); box(rub, (.034, .045, .01), (x, -.486, .044), (-.22, 0, 0), r=.004)
            box(d, (.046, .1, .058), (.105 * -q, -.355, .03), (0, 0, -.6 * q), r=.018, seg=4); rod(st, .017, .05, (.125 * -q, -.39, .03), (0, 0, math.pi / 2), 14); box(d, (.042, .07, .052), (.135 * -q, -.42, .035), (0, 0, -.1 * q), r=.017, seg=4)
        group(a.objs, el)
A = -.72 + .055 + .28
def wheels(z):
    st = metal('#9a9fa2', .18); al = metal('#c3c7c9', .26); d = plain('#121518', .5); sd = (0, 0, math.pi / 2); rod(st, .05, 1.1, (0, A, z), sd, 20)
    for q in (-1, 1):
        with made() as w:
            lathe(st, [(.2, -.075), (.318, -.075), (.325, -.066), (.32, -.052), (.29, -.04), (.28, -.03), (.278, .05), (.268, .058), (.22, .058), (.21, .045), (.21, -.06), (.2, -.075)], seg=56)
            lathe(d, [(.21, -.04), (.21, .02), (.07, .03), (.07, -.05)], seg=40)
            for i in range(6):
                with made() as s: box(al, (.05, .05, .17), (0, .03, .14), r=.016, seg=2)
                group(s.objs, (0, 0, 0), (0, i * math.tau / 6, 0))
            lathe(al, [(0, .085), (.045, .085), (.06, .078), (.085, .06), (.09, .02)], seg=36)
            for i in range(6): rod(st, .012, .014, (math.cos(i * math.tau / 6 + .5) * .062, .077, math.sin(i * math.tau / 6 + .5) * .062), seg=6, bev=0)
        group(w.objs, (q * .5, A, z), (0, 0, -q * math.pi / 2))
def cart():
    w = paint('#d3d7d6', .34, .42, '#6d7275', .35, .4); g = paint('#2b3339', .5, .4, '#83898c'); d = plain('#101316', .6); al = metal('#b7bcbf', .28); st = metal('#8f9599', .22); rub = plain('#0d0f11', .88); sd = (0, 0, math.pi / 2); fl = (math.pi / 2, 0, 0)
    P('body')
    box(g, (.8, .2, 2.02), (0, -.2, 0), r=.03)
    for z in (-.58, .58):
        box(g, (.66, .24, .3), (0, A + .02, z), r=.04); [rod(al, .1, .05, (q * .36, A, z), sd, 28) for q in (-1, 1)]
        for q in (-1, 1): tube(st, [(q * .3 + math.cos(i * .8) * .045, -.36 + i * .0062, z + .2 + math.sin(i * .8) * .045) for i in range(36)], .011, 2, 5, smooth=False)
    arc = lambda z0, r=.335, n=14: [(z0 + math.cos(t) * r, A + math.sin(t) * r) for t in [math.acos(0) * 2 * i / n for i in range(n + 1)] if A + math.sin(t) * r > -.36]
    prof = [(-1.12, -.1), (-1.02, .1), (1.02, .1), (1.2, -.1), (1.13, -.36)] + arc(.58) + arc(-.58) + [(-1.07, -.36)]
    for q in (-1, 1):
        slab(w, [(z, y) for z, y in prof], .13, (q * .67, 0, 0), (0, -math.pi / 2, 0), r=.018)
        x = q * .737; box(d, (.012, .085, 1.8), (x, .025, .02), r=.004); box(d, (.014, .15, .46), (x, -.215, 0), r=.006)
        for i in range(10): box(al, (.045, .125, .012), (x + q * .012, -.215, -.198 + i * .044), r=.004, seg=1)
        for z in (-.98, -.33, .33, 1.02): tiny((x, -.06, z), .02, (0, 0, -q * math.pi / 2))
        text(plain('#3b4348', .6), 'RAIL SHUTTLE  01', .052, (q * .738, -.082, 0), (0, q * math.pi / 2, 0), .001)
        tube(al, [(q * .67, .1, -.95), (q * .67, .2, -.93), (q * .67, .2, -.5), (q * .67, .1, -.48)], .016, 6, 7)
    top = pcb('#0f2f37', size=5., shift=(.31, .22)); box(top, (1.21, .05, 2.04), (0, -.005, 0), r=.004); [box(w, (.055, .1, 2.04), (q * .605, .05, 0), r=.016) for q in (-1, 1)]
    for x, z, t in ((-.42, .52, 'MOT'), (.42, .52, 'NAV'), (-.42, -.42, 'PWR'), (.42, -.42, 'COM')):
        with made() as c: chip(0, 0, 1.3, 1.3, .22, words=t, legs=9)
        group(c.objs, (x, .02, z), (0, 0, 0), .19)
    for i, (x, z) in enumerate(((-.48, .02), (.48, .02), (-.48, .2), (.48, .2))):
        with made() as c: capacitor(0, 0, 1, .34)
        group(c.objs, (x, .02, z), (0, 0, 0), .17)
    with made() as c: heatsink(0, 0, 5.2, 1.5, .85, color='#23282c')
    group(c.objs, (0, .02, -.82), (0, 0, 0), .19)
    fz = .77; shell(g, (.42, .07, .42), (0, .05, fz), .03, seg=3); lathe(d, [(.17, .075), (.185, .09), (.19, .087), (.19, .06)], (0, 0, fz), seg=40); lathe(d, [(0, .07), (.17, .07)], (0, .012, fz), seg=36); lathe(al, [(.055, .08), (.055, .1), (.04, .108), (0, .108)], (0, 0, fz), seg=24)
    for i in range(7):
        with made() as c: box(plain('#1c2226', .4), (.075, .008, .12), (0, .092, .11), (0, 0, .5), r=.003, seg=1)
        group(c.objs, (0, 0, fz), (0, i * math.tau / 7, 0))
    for r in (.09, .14, .182): ring(st, r, .0045, (0, .112, fz), seg=40, sides=5)
    for a in (.4, 2, 3.5, 5): box(st, (.006, .006, .19), (math.sin(a) * .095, .112, fz + math.cos(a) * .095), (0, a, 0), r=0)
    nose = [(.98, -.34), (.98, .11), (1.05, .115), (1.21, -.1), (1.14, -.34)]; slab(w, nose, 1.22, (0, 0, 0), (0, -math.pi / 2, 0), r=.02); tail = [(-.98, -.34), (-1.08, -.34), (-1.13, -.1), (-1.04, .11), (-.98, .11)][::-1]; slab(w, tail, 1.22, (0, 0, 0), (0, -math.pi / 2, 0), r=.02)
    box(plain('#040506', .08, coat=1), (1.04, .18, .025), (0, .01, 1.137), (-.62, 0, 0), r=.01); box(rub, (1.16, .09, .08), (0, -.28, 1.17), r=.03, seg=3); box(rub, (1.1, .09, .07), (0, -.28, -1.11), r=.03, seg=3); box(d, (1.04, .13, .02), (0, .015, -1.09), (.42, 0, 0), r=.008)
    for x in (-.42, .42): lathe(al, [(.0, .012), (.055, .016), (.075, .03), (.085, .03), (.09, 0), (.06, -.03)], (x, -.17, 1.18), (math.pi / 2 + .24, 0, 0), 28)
    lathe(d, [(0, .11), (.05, .11), (.07, .1), (.075, .07), (.075, .02), (.085, 0)], (0, .11, 1.02), seg=30)
    lathe(g, [(.5, .02), (.5, .05), (.48, .065), (.4, .065), (.39, .05)], seg=56); lathe(d, [(.39, .055), (.0, .055)], seg=48); lathe(plain('#14181b', .75), [(0, .15), (.2, .15), (.27, .135), (.285, .11), (.27, .06)], (0, -.005, -.03), seg=44)
    for i in range(8): tiny((math.cos(i * .785 + .39) * .44, .07, math.sin(i * .785 + .39) * .44), .017, (0, 0, 0))
    tube(rub, [(-.2, .03, -.65), (-.25, .1, -.55), (-.3, .1, -.42), (-.33, .05, -.35)], .016, 6, 6)
    for n, z in (('front', .58), ('back', -.58)): P('wheels-' + n); PIVOT[kit.PART] = (0, A, z); wheels(z)
def disk():
    """The data disk: an anodised puck with a glass window over its glowing track."""
    w = metal('#c9cdcf', .26); d = plain('#0e1114', .45); g = metal('#7c8387', .3); fl = (math.pi / 2, 0, 0)
    P('disk'); lathe(w, [(.585, -.055), (.66, -.06), (.695, -.045), (.7, 0), (.695, .045), (.66, .06), (.585, .055), (.575, .035)], (0, 0, 0), fl, 72); lathe(d, [(0, -.03), (.585, -.035), (.585, .035), (0, .03)], (0, 0, 0), fl, 60)
    for q in (-1, 1): lathe(w, [(0, .062), (.09, .062), (.15, .055), (.16, .03)], (0, 0, 0), (q * math.pi / 2, 0, 0), 36); lathe(g, [(.27, .034), (.28, .045), (.3, .045), (.31, .034)], (0, 0, 0), (q * math.pi / 2, 0, 0), 48)
    for i in range(24):
        a = i * math.tau / 24
        with made() as c: box(d, (.03, .02, .124), (0, .697, 0), r=.004, seg=1)
        group(c.objs, (0, 0, 0), (0, 0, a))
    for i in range(6): [tiny((math.cos(i * 1.047) * .625, math.sin(i * 1.047) * .625, q * .062), .018, (q * math.pi / 2, 0, 0)) for q in (-1, 1)]
WHERE = {}
def build(show=True):
    """Everything in cart space, with the robot in its seat."""
    with made() as r: robot()
    group(r.objs, (0, .02 + .125 + .6 * .76, 0), (0, 0, 0), .76)
    for k in list(PIVOT):
        if not k.startswith('wheels'): p = PIVOT[k]; PIVOT[k] = (p[0] * .76, p[1] * .76 + .601, p[2] * .76)
    cart()
    with made() as r: disk()
    group(r.objs, (0, 0, 0), (0, 0, 0), .001 if False else 1); PIVOT['disk'] = (0, 0, 0)
    for o in r.objs: o['part'] = 'disk'; o.data.transform(Matrix.Translation(S((3, .5, 0))))
    PIVOT['disk'] = (3, .5, 0)
    box(plain('#23303a', .6), (30, .1, 30), (0, -.75, 0), r=0, part='~floor'); area((-4, 6, 6), (0, .5, 0), 3, 420, '#fff0dc'); area((5, 3, -5), (0, .5, 0), 3, 260, '#8fc4e6'); area((-6, 2, 3), (0, .5, 0), 4, 90)
    wd = D.worlds.new('w'); C.scene.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = srgb('#46606f'); wd.node_tree.nodes['Background'].inputs[1].default_value = .3
