"""A product photographer's set: one client's object on a turntable, a paper sweep, softboxes, and a tethered monitor."""
from kit import *
import kit
def build():
    al = metal('#b2b7ba', .3); ss = metal('#9aa0a4', .24); d = plain('#121518', .5); blk = paint('#1c2126', .45, .3); rub = plain('#0c0e10', .85); wal = scanned('walnut_veneer', .2, '#c8a888', .85, bumpy=.2); X, Z = .5, -1.95
    board('#101a24', [(X, -2.2, 4.6, 2.9), (-5.2, .2, 1.4, 1.5), (5.9, -.6, .9, 1.4), (4.6, 1.3, 1.1, .8)]); track()
    # A low platform of plywood, with a paper sweep rolling down onto it.
    ply = scanned('plywood', .25, '#d8c4a2', 1); box(blk, (9.2, .22, 5.5), (X, .11, -2.15), r=.02); box(ply, (9.3, .09, 5.6), (X, .265, -2.15), r=.012); [box(d, (.03, .012, 5.55), (X + x, .312, -2.15), r=0) for x in (-1.55, 1.55)]
    paper = plain('#9fa1a0', .95); P = [(.62, .33), (-3.1, .33)] + [(-3.1 - 1.35 * math.sin(a), 1.68 - 1.35 * math.cos(a)) for a in [i / 14 * math.pi / 2 for i in range(1, 15)]] + [(-4.45, 7.1)]
    bm = bmesh.new(); rows = [[bm.verts.new(S((X + x, y, z))) for x in (-3.9, -1.3, 1.3, 3.9)] for z, y in P]
    for a, b in zip(rows, rows[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])) for i in range(3)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = finish(obj(bm), paper)
    if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    rod(plain('#c9c4b6', .8), .2, 8.1, (X, 7.25, -4.5), (0, 0, math.pi / 2), 32); rod(ss, .05, 9.4, (X, 7.25, -4.5), (0, 0, math.pi / 2), 16)
    for q in (-1, 1):
        x = X + q * 4.45; rod(ss, .07, 7.2, (x, 3.75, -4.55), seg=18); rod(ss, .09, 3.6, (x, 2.0, -4.55), seg=20); lathe(d, [(0, -.12), (.15, -.12), (.15, .12), (0, .12)], (x, 3.8, -4.55), seg=20); box(d, (.24, .3, .24), (x, 7.25, -4.5), r=.04); box(rub, (.36, .3, .36), (x + q * .02, .46, -4.5), r=.06)
        for a in (0, 2.09, 4.19): box(ss, (.8, .05, .05), (x + math.cos(a) * .38, .36, -4.55 + math.sin(a) * .3), (0, -a, 0), r=.01)
        lathe(d, [(0, 0), (.13, 0), (.15, .07), (.08, .12), (.0, .13)], (x + q * .16, 7.25, -4.5), (0, 0, -q * math.pi / 2), 24)
    # The turntable.
    lathe(blk, [(0, .0), (2.05, 0), (2.08, .03), (2.08, .17), (2.0, .21), (0, .21)], (X, .33, Z), seg=80); lathe(ss, [(1.9, .21), (2.18, .21), (2.2, .235), (2.2, .29), (2.17, .315), (0, .315)], (X, .33, Z), seg=96)
    for i in range(60): a = i * math.tau / 60; box(d, (.1 if i % 5 == 0 else .05, .004, .014), (X + math.cos(a) * 2.08, .648, Z + math.sin(a) * 2.08), (0, -a, 0), r=0)
    box(blk, (1.1, .22, .5), (X, .46, Z + 2.18), r=.04); [lathe(ss, [(0, .06), (.07, .05), (.08, 0)], (X - .3 + i * .3, .47, Z + 2.43), (math.pi / 2, 0, 0), 20) for i in range(3)]
    # Two softboxes on stands.
    def softbox(at, to, w, h, foot):
        with made() as g:
            fab = plain('#14171a', .8); bm = bmesh.new(); f = [bm.verts.new((x * w / 2, 0, y * h / 2)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b = [bm.verts.new((x * .22, .95, y * .22)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            for i in range(4): bm.faces.new((f[i], f[(i + 1) % 4], b[(i + 1) % 4], b[i]))
            bm.faces.new(b); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); finish(obj(bm), fab, smooth=False)
            for x, y, ww, hh in ((0, h / 2, w + .1, .1), (0, -h / 2, w + .1, .1), (w / 2, 0, .1, h), (-w / 2, 0, .1, h)): box(fab, (ww, hh, .22), (x, y, .06), r=.02)
            box(glowing('#fff7ea', 5), (w - .08, h - .08, .02), (0, 0, -.02), r=0); rod(blk, .24, .9, (0, 0, -1.3), (math.pi / 2, 0, 0), 32); [ring(blk, .245, .018, (0, 0, -1.0 - i * .1), (math.pi / 2, 0, 0), 32, 6) for i in range(7)]; box(d, (.12, .5, .16), (0, -.3, -1.2), r=.02)
        v = Vector(to) - Vector(at); yaw = math.atan2(v.x, v.z); pit = -math.atan2(v.y, math.hypot(v.x, v.z)); R = Euler((pit, yaw, 0), 'YXZ'); m = Matrix.Rotation(yaw, 3, 'Y') @ Matrix.Rotation(pit, 3, 'X')
        for o in g.objs: o.data.transform((FLIP @ m @ FLIP.transposed()).to_4x4()); o.data.transform(Matrix.Translation(S(at)))
        back = Vector(at) + m @ Vector((0, -.5, -1.2)); y = back.y; rod(ss, .06, y - .4, (back.x, .2 + y / 2, back.z), seg=16); rod(ss, .08, y * .5, (back.x, y * .3, back.z), seg=16); lathe(d, [(0, -.1), (.13, -.1), (.13, .1), (0, .1)], (back.x, y * .55, back.z), seg=18)
        for a in (.5, 2.6, 4.7): tube(ss, [(back.x, .95, back.z), (back.x + math.cos(a) * .95, .05, back.z + math.sin(a) * .95)], .04, 1, 6, smooth=False); rod(rub, .06, .08, (back.x + math.cos(a) * .95, .04, back.z + math.sin(a) * .95), seg=12)
        n = m @ Vector((0, 0, 1)); return Vector(at) + n * .12
    a1 = softbox((-4.1, 5.7, -.1), (X, 1.9, Z), 2.1, 2.9, 0); a2 = softbox((5.2, 4.7, -.9), (X, 1.9, Z), 1.6, 2.6, 0)
    # The camera on its tripod.
    cx, cz = -4.55, 1.15; T = 3.0; model('Camera_01', (cx, T, cz), (0, math.pi * .84, 0), size=1.6, keep=.6); box(d, (.5, .1, .5), (cx, T - .05, cz), (0, .5, 0), r=.03); rod(ss, .09, .7, (cx, T - .4, cz), seg=20); lathe(d, [(0, -.12), (.2, -.12), (.22, 0), (.2, .12), (0, .12)], (cx, T - .72, cz), seg=28); tube(d, [(cx, T - .15, cz), (cx - .2, T - .3, cz + .5), (cx - .3, T - .34, cz + .95)], .035, 6, 6)
    for a in (.4, 2.5, 4.6):
        top = Vector((cx + math.cos(a) * .15, T - .72, cz + math.sin(a) * .15)); bot = Vector((cx + math.cos(a) * 1.0, .04, cz + math.sin(a) * 1.0)); mid = top.lerp(bot, .55); tube(d, [tuple(top), tuple(mid)], .075, 1, 8, smooth=False); tube(ss, [tuple(mid), tuple(bot)], .05, 1, 8, smooth=False); rod(rub, .08, .08, tuple(bot), seg=14); lathe(d, [(0, -.06), (.1, -.06), (.1, .06), (0, .06)], tuple(mid), seg=16)
    # A monitor on a cart shows the picture.
    mx, mz = 4.6, 1.4
    with made() as g:
        box(d, (2.64, 1.62, .12), (0, 0, 0), r=.04, seg=3); box(blk, (1.5, .9, .14), (0, -.05, -.1), r=.05); screen('shot', 2.5, 1.41, (0, .04, .064), mat=glowing('#7f97a6', .8)); box(plain('#d7e8ee', .4), (.05, .02, .01), (1.14, -.74, .062), r=0)
    group(g.objs, (mx, 3.0, mz - .1), (-.05, -.25, 0)); rod(ss, .08, 2.0, (mx + .04, 2.1, mz - .2), seg=18)
    with made() as g:
        for y in (1.3, .55): box(blk, (1.9, .09, 1.2), (0, y, 0), r=.02)
        for x in (-.85, .85):
            for z in (-.5, .5): box(ss, (.07, 1.3, .07), (x, .75, z), r=.01); rod(rub, .12, .08, (x, .12, z), (0, 0, math.pi / 2), 18)
        box(d, (1.1, .05, .4), (-.2, 1.37, .28), r=.015); [box(plain('#2a3036', .5), (.08, .03, .07), (-.66 + i * .1, 1.4, .16 + r * .09), r=.006, seg=1) for i in range(10) for r in range(4)]; box(blk, (1.2, .5, .9), (-.1, .85, 0), r=.04); [box(glowing('#8fdcf5', 5), (.04, .04, .01), (.3 + i * .08, .95, .455), r=0) for i in range(2)]
    group(g.objs, (mx, 0, mz - .15), (0, -.25, 0)); tube(rub, [(cx + .2, T + .15, cz - .1), (cx + .9, .9, cz - .3), (-3, .06, .75), (0, .06, 1.0), (3.5, .06, .9), (mx - .5, .06, mz - .3), (mx - .3, .8, mz - .5)], .03, 12, 6)
    # Marks on the floor for each of the six, and tape.
    studio(.55, .7, .8, sky=.05); area(tuple(a1), (X, 1.7, Z), 2.4, 430, '#ffffff', True, 1.3); area(tuple(a2), (X, 1.7, Z), 2.0, 230, '#ffffff', True, 1.4); area((X, .9, -3.7), (X, 4, -4.6), 4, 170, '#ffffff', True, .2)
