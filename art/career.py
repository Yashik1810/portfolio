"""An architect's model: five buildings on terraces cut from layered plywood, one for each step."""
from kit import *
import kit
FL = (math.pi / 2, 0, 0)
def build():
    ply = scanned('plywood', .3, '#f0e9da', .95); ply2 = scanned('plywood', .3, '#d9cfbb', .95, 1.2); brick = scanned('brick_wall_006', .55, '#d99a86', 1, bumpy=.6); roof = scanned('red_slate_roof_tiles_01', .6, '#c98a78', 1, bumpy=.7); slate = scanned('roof_slates_02', .55, '#aab4bb', 1, bumpy=.6); conc = scanned('brushed_concrete', .4, '#c6c8c5', 1, bumpy=.4); corr = scanned('box_profile_metal_sheet', .55, '#9fb6bf', 1, bumpy=.8, metallic=.4); wood = scanned('oak_veneer_01', .5, '#c79a6b', .9)
    al = metal('#b9bec1', .3); d = plain('#14181b', .5); blue = paint('#2f5a6e', .42, .35); wh = plain('#d7dad7', .6); gls = plain('#16262e', .08, coat=1); warm = glowing('#ffdf9e', 3.2); cool = glowing('#c4ecfa', 2.8); turf = plain('#5d7a4a', .95); road = plain('#3a3f42', .9)
    board('#0d2c26', [(-.6, -1.6, 6.6, 1.9)]); track()
    tops = []
    for i in range(5):
        x = -5.1 + i * 2.25; top = .4 + i * .5; n = round(top / .1); tops.append((x, top))
        for k in range(n): o = .02 * math.sin(k * 2.1 + i); box(ply if k % 2 else ply2, (2.235, .097, 3.2 + o), (x, k * .1 + .05, -1.45 + o / 2), r=.006, seg=1)
        box(turf, (2.2, .012, .55), (x, top + .006, -.16), r=0); box(road, (2.235, .016, .3), (x, top + .008, -.2), r=0)
        for k in range(5): box(plain('#d8dad4', .8), (.16, .004, .02), (x - .9 + k * .45, top + .018, -.2), r=0)
        for q in (-1, 1): lathe(al, [(0, 0), (.05, 0), (.05, .015), (0, .02)], (x + q * .98, top - .05, .158), FL, 14)
        box(d, (.8, .16, .02), (x, max(.2, top - .2), .16), r=.006); box(al, (.74, .1, .01), (x, max(.2, top - .2), .172), r=.004, seg=1)
    def tree(x, y, z, s, k):
        # Like a railway modeller's tree: a forked trunk under clumps of flocked foliage.
        from mathutils import noise as ns
        r = random.Random(k); bark = plain('#5d4833', .9); tube(bark, [(x, y, z), (x + .01 * s, y + .14 * s, z), (x - .005 * s, y + .3 * s, z)], .017 * s, 4, 7)
        clumps = []
        for c in range(9):
            a = c * 2.4 + r.random() * .7; h = r.uniform(-.09, .13); out = r.uniform(.07, .13) * (1 - max(0, h) * 2.6); clumps.append((Vector((math.cos(a) * out, math.sin(a) * out, h)), r.uniform(.085, .125)))
        clumps.append((Vector((0, 0, .13)), .1)); clumps.append((Vector((0, 0, 0)), .12))
        for c, _ in clumps[:4]: tube(bark, [(x, y + .2 * s, z), (x + c.x * .5 * s, y + .3 * s, z - c.y * .5 * s), (x + c.x * s, y + (.43 + c.z) * s, z - c.y * s)], .008 * s, 3, 5)
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
        for v in bm.verts:
            e = v.co.normalized(); far = .02
            for c, cr in clumps:
                b = e.dot(c); q = b * b - c.length_squared + cr * cr
                if q > 0: far = max(far, b + math.sqrt(q))
            n = ns.noise(e * far * 62 + Vector((k, 0, 0))) * .014 + ns.noise(e * far * 26 + Vector((0, k, 0))) * .016; v.co = e * (far + n) * s
        o = finish(obj(bm), foliage(r.choice(['#4d6b34', '#5b7a3a', '#66803f'])), (x, y + .45 * s, z)); w = o.modifiers.new('d', 'DECIMATE'); w.ratio = .4
    def dish(x, y, z, r, turn, tilt):
        grey = metal('#aeb6ba', .42, None, .4); back = paint('#6d7a81', .5, .2)
        with made() as g:
            curve = [(r * i / 10, r * .34 * (i / 10) ** 2) for i in range(11)]; lathe(grey, curve + [(r * 1.03, r * .345), (r * 1.03, r * .31)] + [(a, b - r * .05) for a, b in curve[::-1]], seg=48); ring(back, r * 1.02, r * .03, (0, r * .33, 0), seg=48, sides=6)
            for i in range(3): a = i * math.tau / 3 + .4; tube(d, [(math.cos(a) * r * .86, r * .28, math.sin(a) * r * .86), (0, r * .92, 0)], r * .022, 1, 5, smooth=False)
            lathe(d, [(0, r * .8), (r * .1, r * .82), (r * .1, r * .96), (0, r)], seg=16); box(back, (r * .34, r * .22, r * .34), (0, -r * .12, 0), r=r * .04)
        group(g.objs, (x, y, z), (tilt, turn, 0)); rod(al, r * .09, r * 1.0, (x, y - r * .55, z - r * .1), seg=12); box(back, (r * .6, r * .08, r * .6), (x, y - r * 1.04, z - r * .1), r=.004, seg=1)
    def person(x, y, z, c): rod(plain(c, .8), .022, .1, (x, y + .05, z), seg=8, top=.028); lathe(plain('#c89b7c', .7), [(0, -.02), (.017, -.01), (.017, .01), (0, .02)], (x, y + .125, z), seg=8)
    def car(x, y, z, c): box(plain(c, .25, coat=1), (.34, .07, .15), (x, y + .07, z), r=.025, seg=2); box(plain('#0c1114', .15, coat=1), (.19, .06, .13), (x - .01, y + .125, z), r=.025, seg=2); [rod(d, .028, .02, (x + a * .105, y + .03, z + b * .075), FL, 12) for a in (-1, 1) for b in (-1, 1)]
    def window(x, y, z, w, h, lit, frame=wh, bars=(1, 1), sill=True):
        box(d, (w, h, .03), (x, y, z - .012), r=0); box(lit if lit else gls, (w - .03, h - .03, .012), (x, y, z + .006), r=0)
        for q in (-1, 1): box(frame, (.022, h, .04), (x + q * (w / 2 - .011), y, z + .01), r=0); box(frame, (w, .022, .04), (x, y + q * (h / 2 - .011), z + .01), r=0)
        for k in range(1, bars[0] + 1): box(frame, (.012, h, .024), (x - w / 2 + w * k / (bars[0] + 1), y, z + .012), r=0)
        for k in range(1, bars[1] + 1): box(frame, (w, .012, .024), (x, y - h / 2 + h * k / (bars[1] + 1), z + .012), r=0)
        if sill: box(conc, (w + .06, .03, .07), (x, y - h / 2 - .012, z + .02), r=.004, seg=1)
    old = kit.PART
    def house(i): x, top = tops[i]; kit.PART = f'house{i}'; PIVOT[kit.PART] = (x, top, -1.35); return x, top
    # A brick campus with an arcade and a clock tower.
    x, y = house(0); z = -1.45
    box(conc, (2.02, .1, 1.7), (x, y + .05, z), r=.01); box(brick, (1.9, 1.35, 1.3), (x, y + .77, z - .1), r=.008)
    for k in range(5):
        a = x - .76 + k * .38; pts = [(-.13, 0), (.13, 0)] + [(.13 * math.cos(t), .42 + .13 * math.sin(t)) for t in [j / 10 * math.pi for j in range(11)]]
        if k != 2: slab(brick, [(-.19, 0), (.19, 0), (.19, .66), (-.19, .66)], .14, (a, y + .1, z + .72), r=.002, holes=[pts]); window(a, y + 1.08, z + .555, .2, .36, warm if k in (0, 3, 4) else 0, bars=(1, 1)); box(warm, (.24, .4, .01), (a, y + .34, z + .56), r=0); box(d, (.012, .4, .02), (a, y + .34, z + .57), r=0)
    box(conc, (1.96, .07, .4), (x, y + .79, z + .66), r=.008); box(conc, (2.0, .08, 1.42), (x, y + 1.48, z - .09), r=.01)
    slab(roof, [(-.74, 0), (.74, 0), (0, .44)], 1.98, (x, y + 1.52, z - .1), (0, math.pi / 2, 0), r=.01); [slab(brick, [(-.66, 0), (.66, 0), (0, .39)], .04, (x + q * .94, y + 1.52, z - .1), (0, math.pi / 2, 0), r=.002) for q in (-1, 1)]
    box(brick, (.5, 2.5, .5), (x, y + 1.32, z + .62), r=.008); [box(conc, (.56, .06, .56), (x, y + h, z + .62), r=.008) for h in (.8, 1.5, 2.55)]; slab(d, [(-.12, 0), (.12, 0), (.12, .3), (0, .42), (-.12, .3)], .02, (x, y + .1, z + .875), r=.002); window(x, y + 1.18, z + .87, .16, .4, warm)
    lathe(conc, [(.0, .0), (.2, 0), (.2, .02), (.17, .03)], (x, y + 2.1, z + .87), FL, 32); lathe(glowing('#fff0cc', 3), [(0, .022), (.165, .022)], (x, y + 2.1, z + .87), FL, 32); [box(d, (.01, .03, .004), (x + math.sin(k * .5236) * .14, y + 2.1 + math.cos(k * .5236) * .14, z + .896), (0, 0, -k * .5236), 0) for k in range(12)]; box(d, (.014, .11, .004), (x + .03, y + 2.14, z + .9), (0, 0, -.6), 0); box(d, (.014, .14, .004), (x - .02, y + 2.16, z + .9), (0, 0, .3), 0)
    lathe(slate, [(.4, 0), (.39, .03), (.1, .62), (0, .72)], (x, y + 2.58, z + .62), (0, math.pi / 4, 0), 4, sharp=.3); rod(metal('#d2a24a', .25), .012, .3, (x, y + 3.4, z + .62), seg=8); [box(conc, (.7 - k * .08, .035, .3 - k * .07), (x, y + .02 + k * .035, z + 1.02 - k * .02), r=.004, seg=1) for k in range(3)]
    # A depot with loading docks.
    x, y = house(1); box(conc, (2.05, .22, 1.75), (x, y + .11, z), r=.01); box(corr, (1.95, 1.35, 1.15), (x, y + .9, z - .22), r=.006); slab(corr, [(-.66, 0), (.66, 0), (.66, .06), (0, .34), (-.66, .06)], 2.05, (x, y + 1.56, z - .22), (0, math.pi / 2, 0), r=.004); box(blue, (1.97, .2, .03), (x, y + 1.42, z + .37), r=.004, seg=1)
    for k in range(3):
        a = x - .64 + k * .64; box(blue, (.54, .72, .05), (a, y + .6, z + .355), r=.006); box(warm if k != 1 else wh, (.44, .62, .02), (a, y + .58, z + .38), r=0); [box(d if k == 1 else blue, (.44, .008, .01), (a, y + .32 + j * .09, z + .393), r=0) for j in range(7)] if k == 1 else (box(wood, (.2, .16, .14), (a - .08, y + .36, z + .36), r=.004), box(wood, (.15, .13, .12), (a + .11, y + .35, z + .37), r=.004), box(wood, (.13, .1, .12), (a - .06, y + .49, z + .37), r=.004)); [box(d, (.06, .16, .05), (a + q * .29, y + .28, z + .4), r=.01) for q in (-1, 1)]; box(d, (.6, .025, .3), (a, y + 1.04, z + .5), (.18, 0, 0), r=.004, seg=1); lathe(warm, [(0, -.02), (.03, -.01), (.03, .01), (0, .02)], (a, y + 1.17, z + .4), seg=10)
    for k in range(5): window(x - .78 + k * .39, y + 1.24, z + .36, .24, .12, cool if k % 2 else 0, d, (1, 0), False)
    for k in range(2): lathe(al, [(0, 0), (.13, 0), (.13, .14), (.17, .16), (.17, .19), (0, .26)], (x - .45 + k * .9, y + 1.8, z - .22), seg=20)
    box(plain('#e3e5e2', .4, coat=.4), (.34, .36, .62), (x + .32, y + .28, z + .92), r=.02); box(blue, (.32, .26, .22), (x + .32, y + .22, z + 1.36), r=.04); box(gls, (.28, .1, .02), (x + .32, y + .28, z + 1.465), r=.01, seg=1); [rod(d, .06, .05, (x + .32 + q * .15, y + .07, z + a), (0, 0, math.pi / 2), 16) for q in (-1, 1) for a in (.75, 1.35)]
    # A research block of concrete and glass, with a light-and-radio rig on its roof.
    x, y = house(2); box(conc, (2.02, .1, 1.75), (x, y + .05, z), r=.01); box(gls, (1.72, 1.8, 1.2), (x, y + 1.0, z - .15), r=0)
    for k in range(4): box(conc, (1.95, .1, 1.42), (x, y + .12 + k * .6, z - .13), r=.008)
    for k in range(3):
        for j in range(9):
            a = x - .8 + j * .2; (box(cool if (k * 5 + j * 3) % 7 < 4 else gls, (.175, .46, .012), (a, y + .42 + k * .6, z + .46), r=0)); box(wood if k % 2 == 0 else wh, (.03, .5, .12), (a + .1, y + .42 + k * .6, z + .52), (0, .35, 0), r=.004, seg=1)
    for q in (-1, 1): box(conc, (.12, 1.95, 1.4), (x + q * .95, y + 1.05, z - .12), r=.008)
    box(conc, (.7, .06, .4), (x, y + .56, z + .75), r=.006); box(cool, (.4, .36, .01), (x, y + .32, z + .475), r=0); [rod(al, .015, .44, (x + q * .3, y + .32, z + .9), seg=8) for q in (-1, 1)]
    rod(al, .025, 1.1, (x - .5, y + 2.5, z - .2), seg=12); tube(al, [(x - .5, y + 3.0, z - .2), (x - .3, y + 3.08, z - .1), (x - .02, y + 3.05, z)], .02, 8, 6); lathe(wh, [(0, .1), (.05, .1), (.2, .0), (.21, -.02), (.18, -.01), (.05, .06)], (x, y + 2.94, z), seg=30); lathe(glowing('#ffe3a6', 9), [(0, 0), (.15, 0)], (x, y + 2.945, z), (math.pi, 0, 0), 26); box(d, (.36, .04, .36), (x, y + 2.05, z), r=.01); box(al, (.12, .05, .12), (x, y + 2.09, z), r=.01)
    dish(x + .5, y + 2.26, z - .1, .23, -.5, .95); [rod(al, .012, .55, (x + .75, y + 2.3, z - .5 + a * .16), seg=6) for a in range(3)]; box(d, (.4, .2, .3), (x - .1, y + 2.12, z - .5), r=.01)
    # An office block.
    def room(x, y, z, w, h, r):
        # Blinds pulled to different heights, and now and then a desk or a plant against the light.
        if r.random() < .62:
            t = h * r.choice((.18, .3, .45, .62)); box(blind, (w, t, .006), (x, y + h - t / 2, z), r=0)
            for i in range(int(t / .032)): box(slat, (w, .004, .008), (x, y + h - (i + 1) * .032, z), r=0)
        if r.random() < .4: box(d, (w, .012, .006), (x, y + .13, z), r=0); box(d, (w * .4, .07, .006), (x - w * .1, y + .175, z), r=0)
    blind = plain('#a89d86', .9); slat = plain('#6d6656', .9)
    def office(x, y, floors, w, dp, c, lit, crown):
        h = .52; box(conc, (2.04, .1, 1.75), (x, y + .05, z), r=.01); box(gls, (w - .08, floors * h + .1, dp - .08), (x, y + .1 + floors * h / 2, z), r=0); r = random.Random(floors)
        for k in range(floors + 1): box(c, (w, .06, dp), (x, y + .12 + k * h, z), r=.006, seg=1)
        n = 8
        for k in range(floors):
            for j in range(n):
                a = x - w / 2 + (j + .5) * w / n
                if r.random() < lit: box(warm if r.random() < .6 else cool, (w / n - .02, h - .07, .008), (a, y + .12 + (k + .5) * h, z + dp / 2 - .036), r=0); room(a, y + .15 + k * h, z + dp / 2 - .029, w / n - .022, h - .07, r)
                box(c, (.018, h, .05), (x - w / 2 + j * w / n, y + .12 + (k + .5) * h, z + dp / 2 - .012), r=0)
                if r.random() < lit * .7: box(warm, (.008, h - .07, dp / n - .02), (x + w / 2 - .036, y + .12 + (k + .5) * h, z - dp / 2 + (j + .5) * dp / n), r=0)
                box(c, (.05, h, .018), (x + w / 2 - .012, y + .12 + (k + .5) * h, z - dp / 2 + j * dp / n), r=0); box(c, (.05, h, .018), (x - w / 2 + .012, y + .12 + (k + .5) * h, z - dp / 2 + j * dp / n), r=0)
        [box(c, (.05, floors * h, .05), (x + q * (w / 2 - .02), y + .12 + floors * h / 2, z + p * (dp / 2 - .02)), r=.004) for q in (-1, 1) for p in (-1, 1)]
        t = y + .15 + floors * h; box(wood, (.8, .05, .34), (x, y + .5, z + dp / 2 + .14), r=.006); box(warm, (.5, .34, .012), (x, y + .3, z + dp / 2 - .02), r=0); [box(d, (.02, .34, .02), (x + q * .13, y + .3, z + dp / 2 - .008), r=0) for q in (-1, 0, 1)]
        return t
    x, y = house(3); t = office(x, y, 4, 1.7, 1.25, wh, .5, False); box(d, (1.62, .1, 1.17), (x, t + .02, z), r=.005); box(al, (.5, .26, .4), (x - .4, t + .16, z - .15), r=.015); [box(d, (.42, .014, .01), (x - .4, t + .1 + k * .04, z + .052), r=0) for k in range(5)]; lathe(d, [(0, 0), (.14, 0)], (x - .4, t + .292, z - .15), seg=20); [tree(x + .15 + k * .3, t + .02, z + .2, .55, 40 + k) for k in range(3)]; box(wood, (.9, .03, .5), (x + .35, t + .08, z + .2), r=.004); [person(x + .2 + k * .2, t + .1, z + .4, c) for k, c in enumerate(('#c94f4f', '#4f7f9c'))]
    x, y = house(4); t = office(x, y, 6, 1.55, 1.2, paint('#2c3b45', .4, .25), .68, True); box(paint('#2c3b45', .4, .25), (1.2, .5, .9), (x, t + .22, z), r=.01); [box(cool, (1.0, .012, .01), (x, t + .1 + k * .08, z + .456), r=0) for k in range(5)]; box(d, (1.26, .05, .96), (x, t + .48, z), r=.008); lathe(al, [(0, 0), (.05, 0), (.03, .4), (.012, .42), (.01, .95), (0, .96)], (x + .3, t + .5, z - .1), seg=12); dish(x - .3, t + .68, z + .1, .17, .5, .9); lathe(glowing('#8fe6ff', 14), [(0, 0), (.03, .02), (0, .05)], (x + .3, t + 1.45, z - .1), seg=10)
    kit.PART = old
    # Street life on the terraces.
    k = 0
    for i, (x, y) in enumerate(tops):
        for a in ((-.95, .02), (.95, .04)) if i % 2 == 0 else ((-.98, -.02), (.6, .04), (.98, .0)): tree(x + a[0], y, a[1] - .02, .82 + .2 * math.sin(k * 3), k); k += 1
        [person(x - .5 + j * .37 + .05 * i, y + .01, .04 - .02 * (j % 2), ['#b9473f', '#3f7d95', '#dfe2de', '#c9a13a', '#4f7f5f'][(i + j) % 5]) for j in range(3)]
    car(tops[0][0] + .3, tops[0][1] + .01, -.24, '#d9dcd9'); car(tops[2][0] - .4, tops[2][1] + .01, -.24, '#8c2f2a'); car(tops[3][0] + .35, tops[3][1] + .01, -.24, '#3f7d95'); car(tops[4][0] - .2, tops[4][1] + .01, -.24, '#22282c')
    studio(1.15, 1.15, 1.25, sky=.06); [area((x, y + .5, .9), (x, y + 1.4, -1), 1.4, 16, '#ffe0ae', True, .3) for x, y in tops]
