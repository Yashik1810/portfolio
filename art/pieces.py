"""Things that turn or travel, so their light stays live: one object for each client, the record, and a letter capsule."""
from kit import *
import kit
FL = (math.pi / 2, 0, 0); SD = (0, 0, -math.pi / 2)
def build():
    al = metal('#b2b7ba', .3); ss = metal('#9aa0a4', .24); d = plain('#121518', .5); gold = metal('#d9a94e', .25); rub = plain('#0c0e10', .85); X = 0
    def start(n):
        nonlocal X
        kit.PART = n; X += 14; PIVOT[n] = (X, 0, 0)
    # Two cards on a small steel stand.
    start('piece0')
    with made() as g:
        for pic, x, y, z, lean, edge in (('card1', -.35, 2.55, -.1, .16, '#0c1228'), ('card2', .35, 1.3, .5, -.12, '#6f77bd')):
            with made() as c: slab(plain(edge, .35, coat=.5), rounded(3.7, 2.33, .2), .07, r=.012); photo(pic, 3.64, 2.27, (0, 0, .037), rough=.3, round_=.18); slab(gold, rounded(.56, .44, .07), .02, (-1.2, .32, .04), r=.004); [box(plain('#6b4f1f', .6), s, (-1.2 + a, .32 + b, .052), r=0) for s, a, b in (((.56, .012, .003), 0, .08), ((.56, .012, .003), 0, -.08), ((.012, .44, .003), -.1, 0), ((.012, .44, .003), .1, 0))]
            group(c.objs, (x, y, z), (-.12, 0, lean))
        lathe(al, [(0, 0), (1.15, 0), (1.17, .03), (1.17, .12), (1.12, .16), (0, .17)], (0, 0, .1), seg=56); rod(ss, .05, 2.6, (-.35, 1.4, -.28), (-.05, 0, 0), 14); rod(ss, .05, 1.1, (.35, .7, .3), seg=14); box(ss, (.5, .16, .08), (-.35, 2.5, -.2), r=.02); box(ss, (.5, .16, .08), (.35, 1.25, .4), r=.02)
    group(g.objs, (X, 0, 0))
    # A hydraulic gear pump with its fittings.
    start('piece1'); cast = metal('#8e9599', .42, None, .3); black = paint('#1b2024', .42, .35, coat=.2)
    with made() as g:
        def plate(m, w, h, t, z, r=.5):
            slab(m, rounded(w, h, r), t, (0, 0, z), r=.03)
        plate(cast, 2.3, 2.5, .42, 1.0, .62); plate(black, 1.95, 2.2, 1.7, -.05, .55); plate(cast, 1.98, 2.24, .3, -1.05, .5); plate(black, 1.95, 2.2, .7, -1.5, .5); plate(cast, 1.9, 2.1, .16, -1.93, .5)
        lathe(cast, [(0, 0), (.92, 0), (.92, .12), (.86, .15), (.5, .15), (.48, .1), (.3, .1)], (0, 0, 1.2), FL, 56); lathe(rub, [(.46, .12), (.44, .17), (.24, .17), (.22, .1)], (0, 0, 1.2), FL, 40); rod(ss, .2, .9, (0, 0, 1.75), FL, 30)
        for i in range(14): a = i * math.tau / 14; box(ss, (.055, .06, .62), (math.cos(a) * .2, math.sin(a) * .2, 1.92), (0, 0, a), r=.012, seg=1)
        for sx in (-1, 1):
            for sy in (-1, 1): lathe(d, [(.11, 0), (.17, 0), (.17, .012)], (sx * .86, sy * .96, 1.21), FL, 24); lathe(ss, [(0, -.1), (.13, -.1), (.13, .06), (.1, .08), (0, .08)], (sx * .68, sy * .86, -2.05), (-math.pi / 2, 0, 0), 6)
        lathe(cast, [(0, 0), (.56, 0), (.56, .14), (.5, .17), (.36, .17), (.34, .05), (0, .05)], (.97, .12, -.3), SD, 44); [lathe(d, [(.3 - i * .003, .1 - i * .02), (.33, .11 - i * .02), (.3, .12 - i * .02)], (.97, .12, -.3), SD, 36) for i in range(4)]
        photo('labels', .9, .15, (-.0, 1.106, -.2), (-math.pi / 2, 0, 0), rough=.4)
    group(g.objs, (X, 1.5, -.25), (0, .55, 0), 1.08); box(paint('#2b343b', .5, .4), (2.0, .3, 2.6), (X - .1, .17, -.3), (0, .55, 0), r=.04)
    def fitting(at, rot, s):
        with made() as f: lathe(ss, [(.16, 0), (.42, 0), (.44, .03), (.44, .34), (.42, .37), (.16, .37)], seg=6, sharp=.3); lathe(ss, [(.16, .37)] + [(r, .4 + i * .035) for i in range(12) for r in ((.31, .36)[i % 2],)] + [(.28, .82), (.17, .82), (.16, .4)], seg=32); lathe(d, [(0, .04), (.17, .04)], seg=20)
        group(f.objs, at, rot, s)
    fitting((X + 1.55, .36, 1.15), (0, .4, math.pi / 2 - .0), .8); fitting((X - 1.6, .02, 1.1), (0, .5, 0), .72)
    # A ward's clipboard, tablet and medical box.
    start('piece2'); model('medical_box', (X + .15, 0, -.75), (0, -.12, 0), size=2.6, keep=.4)
    with made() as g: box(plain('#5d4630', .6), (1.72, 2.4, .06), (0, 1.2, 0), r=.03); photo('form', 1.55, 2.07, (0, 1.1, .036), rough=.85); box(al, (.86, .16, .1), (0, 2.3, .06), r=.04, seg=3); rod(ss, .05, .8, (0, 2.38, .1), (0, 0, math.pi / 2), 14); [tube(ss, [(q * .3, 2.36, .1), (q * .3, 2.62, .16), (q * .12, 2.66, .16)], .025, 8, 6) for q in (-1, 1)]
    group(g.objs, (X - 1.05, .05, .45), (-.24, .3, 0))
    with made() as g: slab(metal('#aeb3b6', .35), rounded(2.1, 1.52, .14), .09, (0, .76, 0), r=.03); slab(plain('#050607', .12, coat=1), rounded(2.02, 1.44, .11), .02, (0, .76, .045), r=.006); photo('tablet', 1.84, 1.28, (0, .76, .058), rough=.2)
    group(g.objs, (X + 1.0, .06, .95), (-.34, -.28, 0)); 
    # A card terminal, its receipt, and a phone that shows the shop.
    start('piece3')
    with made() as g:
        slab(plain('#3a3f45', .42, coat=.15), [(-1.15, 0), (1.25, 0), (1.25, .24), (-.75, 1.12), (-1.15, 1.12), (-1.2, .9)], 1.75, (0, 0, 0), (0, math.pi / 2, 0), r=.07)
    group(g.objs, (0, 0, 0), (0, math.pi, 0)); a = math.atan2(.88, 2.0)
    with made() as h:
        slab(plain('#07080a', .1, coat=1), rounded(1.55, 1.98, .1), .03, (0, 0, .0), r=.008); photo('pay', 1.38, 1.76, (0, 0, .018), rough=.2)
    group(h.objs, (0, .7, .22), (-(math.pi / 2 - a), 0, 0)); 
    with made() as k:
        for i in range(12): 
            pass
    n = 16; bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); rows = [[bm.verts.new((q * .52, 1.15 + 1.05 * math.sin(i / n * 1.9) , 1.0 + 1.55 * (i / n) ** 2 * .75)) for q in (-1, 1)] for i in range(n + 1)]
    rows = rows; bm.free(); bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
    vs = [[bm.verts.new(S((q * .52, 1.08 + math.sin(i / n * 2.0) * .95, -.95 - (1 - math.cos(i / n * 2.0)) * .5))) for q in (-1, 1)] for i in range(n + 1)]
    for i in range(n):
        f = bm.faces.new((vs[i][0], vs[i][1], vs[i + 1][1], vs[i + 1][0]))
        for l, (u, v) in zip(f.loops, ((0, i), (1, i), (1, i + 1), (0, i + 1))): l[uv].uv = (u, v / n)
    r = finish(obj(bm), picture(TEX + '/receipt.png', .85, name='receipt'), smooth=True); m = r.modifiers.new('s', 'SOLIDIFY'); m.thickness = .012
    group([o for o in D.objects if o.get('part') == 'piece3'], (X - .75, .02, .1), (0, .35, 0), 1.12)
    with made() as g: slab(plain('#15171a', .3, coat=.4), rounded(1.26, 2.56, .2), .13, (0, 1.28, 0), r=.04); photo('phone', 1.14, 2.38, (0, 1.28, .068), rough=.18, round_=.15)
    group(g.objs, (X + 1.35, .32, .25), (-.2, -.3, 0)); lathe(al, [(0, 0), (.72, 0), (.74, .03), (.7, .09), (0, .1)], (X + 1.35, 0, .1), seg=44); box(al, (.5, 1.5, .07), (X + 1.38, .8, -.08), (-.2, -.3, 0), r=.03); box(al, (.9, .07, .34), (X + 1.31, .32, .32), (-.2, -.3, 0), r=.025)
    # A painted street front with a green arched door.
    start('piece4'); terra = scanned('brushed_concrete', .5, '#a24c3a', 1, bumpy=.7); ochre = scanned('brushed_concrete', .42, '#d99a35', 1, bumpy=.7); grn = paint('#2f7463', .55, .5, '#8a6a48', .4); lgrn = paint('#5a9a84', .55, .35, '#b9a27c'); stone = scanned('brushed_concrete', .4, '#c9b193', 1, bumpy=.8)
    with made() as g:
        box(stone, (4.1, .22, 1.7), (0, .11, .15), r=.03); [box(stone, (1.5 - i * .1, .14, .34), (.75, .29 + i * .14, .72 - i * .2), r=.02) for i in range(2)]
        box(terra, (1.55, 2.9, .5), (-1.2, 1.66, -.25), r=.02); box(ochre, (2.3, 2.9, .5), (.72, 1.66, -.25), r=.02); box(stone, (4.05, .16, .66), (0, 3.16, -.2), r=.03); box(terra, (4.0, .5, .42), (0, 3.45, -.28), r=.02); box(stone, (4.12, .12, .6), (0, 3.74, -.24), r=.02)
        for i in range(11): box(lgrn, (.05, .34, .05), (-1.85 + i * .37, 3.44, .0), r=.01, seg=1); lathe(terra, [(0, 0), (.09, .02), (.05, .12), (.1, .2), (.06, .34), (0, .36)], (-1.85 + i * .37, 3.79, -.2), seg=14) if i % 2 == 0 else None
        def arch(w, h, n=18): return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(math.pi * i / n), h + w / 2 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        slab(lgrn, arch(1.62, 1.55), .2, (.75, .5, .06), r=.02, holes=[arch(1.16, 1.5)]); slab(plain('#241b17', .8), arch(1.2, 1.5), .04, (.75, .5, -.05), r=.004)
        for q in (-1, 1):
            box(grn, (.52, 1.46, .07), (.75 + q * .275, 1.24, .02), r=.012); [box(grn, (.36, .3, .05), (.75 + q * .275, .74 + i * .42, .06), r=.03) for i in range(4)]; [lathe(gold, [(0, .05), (.022, .035), (.03, 0)], (.75 + q * .275 + a * .19, .53 + i * .42, .055), FL, 10) for i in range(4) for a in (-1, 1)]; ring(gold, .06, .013, (.75 + q * .09, 1.25, .1), FL, 20, 6)
            box(lgrn, (.13, 1.6, .16), (.75 + q * .74, 1.3, .14), r=.03); box(stone, (.22, .12, .24), (.75 + q * .74, 2.12, .14), r=.02)
        for i in range(7): a = math.pi * (i + .5) / 7; box(grn, (.03, .5, .04), (.75 + math.cos(a) * .3, 2.02 + math.sin(a) * .3, .02), (0, 0, a - math.pi / 2), r=.005, seg=1)
        for x in (-1.2,): box(grn, (.92, 1.4, .08), (x, 1.75, .02), r=.02); box(plain('#1a1512', .8), (.72, 1.18, .05), (x, 1.75, .045), r=0); [rod(grn, .018, 1.18, (x - .3 + i * .12, 1.75, .085), seg=8) for i in range(6)]; box(stone, (1.1, .1, .22), (x, 1.0, .08), r=.02); box(ochre, (1.15, .1, .3), (x, 2.56, .06), r=.02); [box(grn, (.4, 1.24, .05), (x + q * .68, 1.75, .06), (0, q * .3, 0), r=.015) for q in (-1, 1)]
        lathe(gold, [(0, .3), (.03, .28), (.1, .2), (.12, .1), (.08, 0), (0, -.03)], (.75, 1.98, .16), seg=18)
        lathe(plain('#a5543a', .8), [(0, 0), (.2, 0), (.27, .36), (.3, .38), (.29, .44), (.24, .44), (.22, .36), (0, .34)], (1.75, .22, .55), seg=28)
        lf = plain('#3f7a48', .5); fl = plain('#b23a63', .6)
        for i in range(70): a = rnd.random() * 6.28; rr = rnd.random() ** .5 * .42; y = .72 + rnd.random() * 1.1; box(fl if rnd.random() < .33 else lf, (.13, .012, .075), (1.75 + math.cos(a) * rr * (1.2 - .3 * y), y, .5 + math.sin(a) * rr * .7), (rnd.random() * 2, a, rnd.random() * 2), r=0)
        [tube(plain('#4e3a28', .8), [(1.75, .55, .55), (1.75 + math.cos(a) * .12, .95, .55 + math.sin(a) * .1), (1.75 + math.cos(a) * .3, 1.5, .5 + math.sin(a) * .2)], .014, 6, 5) for a in (0, 1.3, 2.6, 3.9, 5.2)]
    group(g.objs, (X, 0, 0), (0, 0, 0), 1.02)
    # A made bed.
    start('piece5'); wal = scanned('walnut_veneer', .5, '#a87a58', .9, bumpy=.2); lin = scanned('cotton_jersey', 1.2, '#e6dccb', 1, bumpy=.6); rust = scanned('cotton_jersey', 1.1, '#8c382e', 1, bumpy=.7); jute = scanned('fabric_pattern_07', 1.1, '#c9b592', 1, bumpy=.8); teal = scanned('cotton_jersey', 1.2, '#3d6f86', 1, bumpy=.7)
    def cloth(m, w, dp, h, at, sag, fold, seed, thick=.05, rot=(0, 0, 0)):
        nx, nz = 64, 48; from mathutils import noise as ns; bm = bmesh.new(); g = []
        for j in range(nz + 1):
            row = []
            for i in range(nx + 1):
                u, v = i / nx * 2 - 1, j / nz; x = u * w / 2; z = v * dp; over = max(0, abs(x) - w / 2 + sag); drop = over ** 1.0; wv = ns.fractal(Vector((x * 1.5 + seed, z * 2.2, seed)), 1, 2, 4) * fold * (1 + over * 2.2); endd = max(0, z - dp + sag * .8)
                X_ = math.copysign(w / 2 - sag + min(over, .16) * .8, x) if over > 0 else x; Z_ = z - max(0, endd - .16); row.append(bm.verts.new(S((X_ + wv * (.6 if over else 0), h - max(0, drop - .06) - max(0, endd - .06) + wv, Z_ + wv * (.5 if endd else 0)))))
            g.append(row)
        for j in range(nz):
            for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = finish(obj(bm), m, at, rot); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = thick; return o
    def pillow(m, w, h, t, at, rot):
        from mathutils import noise as ns; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=22, y_segments=16, size=1); top = bm.verts[:]; 
        geo = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:]); bot = [v for v in geo['geom'] if isinstance(v, bmesh.types.BMVert)]
        for vs_, q in ((top, 1), (bot, -1)):
            for v in vs_: x, y = v.co.x, v.co.y; b = max(0, (1 - x ** 4) * (1 - y ** 4)) ** .6; pin = 1 - .07 * (1 - abs(x)) * 0 - .06 * (x * x * (1 - y * y) * 0); v.co = (x * w / 2 * (1 - .08 * y * y * (1 - b)), y * h / 2 * (1 - .08 * x * x * (1 - b)), q * b * t / 2 + ns.fractal(Vector((x * 3 + at[0], y * 3, q)), 1, 2, 3) * .02 * b)
        for f in bm.faces:
            pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(bm); o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); return finish(o, m, at, rot)
    with made() as g:
        box(wal, (3.5, .26, 3.1), (0, .42, .1), r=.05, seg=3); [box(wal, (.24, .32, .24), (a * 1.45, .15, .1 + b * 1.3), r=.03) for a in (-1, 1) for b in (-1, 1)]; box(wal, (3.6, 1.7, .16), (0, .98, -1.5), r=.04, seg=3); [box(wal, (.03, 1.5, .02), (-1.5 + i * .6, 1.0, -1.415), r=0) for i in range(6)]
        box(lin, (3.3, .46, 2.95), (0, .77, .08), r=.13, seg=5); cloth(rust, 3.95, 2.45, 1.07, (0, 0, -.55), .55, .05, 3.1, .07); cloth(lin, 3.7, .55, 1.12, (0, 0, -.72), .4, .03, 8.2, .06); cloth(jute, 3.0, 1.0, 1.16, (.55, 0, .55), .5, .035, 5.5, .04, (0, .12, 0))
        for i in range(27): x = -.8 + i * .085; tube(jute, [(x, 1.2, 1.44), (x + .01, 1.17, 1.6), (x - .01, 1.14, 1.72)], .012, 3, 4)
        for x in (-.82, .82): pillow(lin, 1.45, .95, .42, (x, 1.45, -1.12), (-.5, 0, 0)); pillow(rust, 1.15, .8, .36, (x * .86, 1.44, -.82), (-.62, x * .12, 0))
        pillow(teal, .95, .5, .28, (0, 1.36, -.52), (-.75, 0, .04))
    group(g.objs, (X, 0, -.1), (0, .0, 0), 1.0)
    # The record.
    start('record'); vin = plain('#0b0c0e', .3)
    prof = [(0, .02), (1.32, .02), (1.36, .05), (1.45, .05)]; r = 1.47
    for i in range(56): r = 1.47 + i * .0415; prof += [(r, .046 if i % 14 else .036), (r + .02, .055 if i % 14 else .036)]
    prof += [(3.82, .06), (3.85, .03), (3.84, 0), (0, 0)]; lathe(vin, prof, (X, 0, 0), seg=144, sharp=.05)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); f = bm.faces.new([bm.verts.new((1.3 * math.cos(a), 1.3 * math.sin(a), 0)) for a in [i * math.tau / 72 for i in range(72)]])
    for l in f.loops: l[uv].uv = (l.vert.co.x / 2.6 + .5, l.vert.co.y / 2.6 + .5)
    finish(obj(bm), picture(TEX + '/vlabel.png', .55, name='vlabel'), (X, .026, 0), smooth=False); lathe(al, [(4.06, -.12), (4.1, -.1), (4.1, .0), (4.05, .03), (3.8, .03), (3.8, -.12)], (X, -.02, 0), seg=120)
    for i in range(72): a = i * math.tau / 72; box(d if i % 6 else plain('#d7e8ee', .4), (.02, .06, .14), (X + math.cos(a) * 4.1, -.06, math.sin(a) * 4.1), (0, -a, 0), r=0)
    lathe(ss, [(0, .32), (.05, .3), (.08, .22), (.08, .02)], (X, 0, 0), seg=24)
    # A capsule with a letter in it.
    start('capsule'); felt = scanned('cotton_jersey', 1.6, '#2f5563', 1); cl = plain('#dfe9ea', .2, coat=.6)
    for q in (-1, 1): lathe(ss, [(0, .5), (.2, .5), (.235, .47), (.235, .36), (.21, .34)], (X, 0, 0), (0 if q > 0 else math.pi, 0, 0), 28); lathe(felt, [(.235, .44), (.27, .43), (.27, .37), (.235, .36)], (X, 0, 0), (0 if q > 0 else math.pi, 0, 0), 28)
    lathe(cl, [(.205, -.35), (.205, .35)], (X, 0, 0), seg=28); box(plain('#efece2', .8), (.3, .5, .02), (X, 0, .195), r=0); photo('labels', .22, .06, (X, .08, .212), rough=.8)
    # Paper that the printing press sends out, and a parcel.
    box(plain('#0b0d0f', .5), (500, .1, 60), (110, -.6, 0), r=0, part='~ground'); wd = D.worlds.new('w'); C.scene.world = wd; wd.use_nodes = True
