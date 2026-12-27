from kit import *
import kit
def build():
    blue = paint('#29404d', .42, .5, '#9aa0a3', .4); al = metal('#a9aeb2', .3); st = metal('#8f9599', .22, (1, 9, 1)); d = plain('#121518', .6); rub = plain('#0c0e10', .88); conc = scanned('brushed_concrete', .22, '#b9bcba', 1, bumpy=.5); grey = paint('#aeb4b4', .45, .45)
    board('#2a1a2e', [(-3.1, 0, 1.7, 1.9), (3.1, 0, 1.7, 1.9), (0, 0, 2.2, 1.6), (-4.6, 3, .95, .95), (4.35, 3.2, .8, .8)]); track()
    for q in (-1, 1):
        X = q * 3.05
        box(conc, (2.5, .5, 3), (X, .25, 0), r=.05); [screw((X + a * 1.05, .53, b * 1.25), .1) for a in (-1, 1) for b in (-1, 1)]
        box(blue, (1.95, 5.1, 2.15), (X, 3.05, 0), r=.06, seg=3)
        # Service door with a louvre, hinges and a latch.
        box(blue, (1.42, 2.3, .07), (X + q * .08, 1.95, 1.09), r=.025); [box(d, (1.05, .028, .02), (X + q * .08, 1.25 + i * .09, 1.13), r=0) for i in range(8)]; [box(blue, (1.05, .06, .05), (X + q * .08, 1.29 + i * .09, 1.135), (.6, 0, 0), r=.006, seg=1) for i in range(8)]
        for y in (1.2, 2.7): rod(al, .045, .34, (X + q * .8, y, 1.12), seg=14)
        box(al, (.1, .36, .05), (X - q * .5, 2.45, 1.15), r=.015); rod(al, .035, .3, (X - q * .5, 2.4, 1.22), (0, 0, 0), 14)
        box(d, (1.42, 1.65, .06), (X + q * .08, 4.15, 1.08), r=.02)
        for i in range(5): box(blue, (1.34, .2, .08), (X + q * .08, 3.5 + i * .32, 1.1), (.25, 0, 0), r=.02, seg=1)
        for x in (-.88, .88):
            for y in (.75, 3.25, 5.4): screw((X + x, y, 1.09), .045, rot=(math.pi / 2, 0, 0))
        box(st, (.16, 5, .42), (q * 2.02, 3, .42), r=.02); box(st, (.16, 5, .42), (q * 2.02, 3, -.42), r=.02); box(rub, (.06, 4.9, .2), (q * 1.93, 2.95, .42), r=.015)
        # Conduits, clamps and a junction box.
        for k, z in enumerate((-.55, -.2, .15)):
            tube(al if k != 1 else rub, [(X + q * 1.35, .1, z - .3), (X + q * 1.18, .5, z), (X + q * 1.08, 1.4, z), (X + q * 1.08, 4.6, z), (X + q * 1.05, 5.5, z), (X + q * .6, 6.05, z)], .075, 10, 8)
            for y in (1.7, 3, 4.3): box(st, (.1, .09, .24), (X + q * 1.06, y, z), r=.015)
        # Reader post before the doors.
    for q in (-1,):
        px, pz = -2.1, 2.7; lathe(grey, [(0, 0), (.32, 0), (.32, .05), (.12, .1), (.1, 1.55), (0, 1.55)], (px, 0, pz), seg=32); box(d, (.62, .95, .22), (px, 1.95, pz), (-.25, .35, 0), r=.05, seg=3); 
        with made() as g:
            screen('reader', .46, .34, (0, .24, .115), mat=glowing('#76cfe6', 1.2)); [box(plain('#8d9598', .5), (.1, .075, .03), (-.13 + (i % 3) * .13, -.02 - (i // 3) * .1, .12), r=.012, seg=1) for i in range(12)]
        group(g.objs, (px, 1.95, pz), (-.25, .35, 0))
    # Header with its sign housing.
    box(blue, (8.3, 1.3, 2.05), (0, 6.2, 0), r=.07, seg=3); box(grey, (8.6, .16, 2.35), (0, 6.92, 0), r=.03); box(d, (4.7, .84, .1), (0, 6.2, 1.02), r=.04); box(al, (4.86, 1, .06), (0, 6.2, 1.0), r=.03)
    for x in (-1.65, -.55, .55, 1.65): lathe(al, [(.24, .03), (.3, .04), (.32, .02), (.32, -.02)], (x, 6.2, 1.07), (math.pi / 2, 0, 0), 36); lathe(d, [(0, .0), (.25, .0)], (x, 6.2, 1.08), (math.pi / 2, 0, 0), 30)
    for x in (-3.7, -2.75, 2.75, 3.7): screw((x, 6.2, 1.03), .09, rot=(math.pi / 2, 0, 0))
    for x in (-3.1, 3.1): lathe(d, [(0, 0), (.26, 0), (.26, .12), (.2, .14), (0, .14)], (x, 7, .3), seg=28); lathe(kit.glass('#bfe6f2', .15), [(0, .5), (.12, .48), (.19, .38), (.2, .14)], (x, 7, .3), seg=28, part='~glass'); lathe(glowing('#8fdcf5', 5), [(0, .38), (.07, .36), (.07, .16), (0, .16)], (x, 7, .3), seg=16)
    model('security_camera_01', (2.1, 7, .9), (0, .4, 0), size=1.1, keep=.35)
    with made() as g: heatsink(0, 0, 2.4, 1.3, .5, color='#23282c')
    group(g.objs, (0, 7, -.1))
    # Threshold plate with a raised tread.
    plate = metal('#7e8488', .34); 
    for x, w in ((0, .84), (-1.35, 1.1), (1.35, 1.1)): box(plate, (w, .05, 2.4), (x, .12 if x else .2, 0), r=.01)
    for i in range(7):
        for j in range(16):
            for x in (-1.75, .95): box(plate, (.14, .02, .04), (x + i * .135, .155, -1.1 + j * .145), (0, .785 if (i + j) % 2 else -.785, 0), r=.006, seg=1)
    str_ = picture(TEX + '/stripes.png', .55, name='stripes')
    for q, n in ((-1, 'door-l'), (1, 'door-r')):
        old = kit.PART; kit.PART = n; PIVOT[n] = (q * .98, 2.72, 0); face = paint('#b9bfbf', .4, .5, '#7c8285', .45)
        with made() as g:
            box(face, (1.92, 5.1, .26), (0, 0, 0), r=.03)
            for y, h in ((1.45, 1.7), (-1.3, 1.95)):
                box(face, (1.5, h, .06), (0, y, .14), r=.02); n_ = round(h / .24); [box(face, (1.34, .1, .06), (0, y - h / 2 + .16 + i * .24, .18), r=.025, seg=2) for i in range(n_)]
            box(d, (.62, .5, .05), (0, .15 + .12, .145), r=.04); box(plain('#0a1a22', .08, coat=1), (.5, .38, .02), (0, .27, .172), r=.006)
            box(st, (.07, 1.15, .07), (-q * .66, -.02, .25), r=.03, seg=3); [box(st, (.07, .09, .14), (-q * .66, -.02 + e * .5, .19), r=.015) for e in (-1, 1)]
            box(rub, (.07, 5.1, .2), (-q * .95, 0, 0), r=.02)
            bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); v = [bm.verts.new((x, 0, z)) for x, z in ((-.9, -.17), (.9, -.17), (.9, .17), (-.9, .17))]; f = bm.faces.new(v)
            for l, c in zip(f.loops, ((0, 0), (2, 0), (2, 1), (0, 1))): l[uv].uv = c
            finish(obj(bm), str_, (0, -2.33, .134), smooth=False)
            for x in (-.86, .86):
                for y in (-2.05, .55, 2.42): screw((x, y, .135), .035, rot=(math.pi / 2, 0, 0))
        group(g.objs, PIVOT[n]); kit.PART = old
    model('cardboard_box_01', (4.35, 0, 3.2), (0, .5, 0), size=1.15, keep=.4); model('plastic_crate_01', (-4.6, 0, 3), (0, .3, 0), size=1.3, keep=.4)
    for o in LAST: o.data.materials.clear(); o.data.materials.append(plain('#3b5866', .5))
    studio(1, 1, 1.1, sky=.05); area((0, 5.6, 1.6), (0, 0, 2.6), 3, 260, '#8fdcf5', True, .3); bulb((-2.1, 2.3, 3.3), 10, '#76cfe6', .3, True)
