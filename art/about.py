from kit import *
import kit
def build():
    oak = scanned('oak_veneer_01', .22, '#d8b48c', .8, 0, bumpy=.15); steel = paint('#23282c', .42, .35); alu = metal('#b4b9bd', .3); dark = plain('#101316', .55)
    H = 2.95; T = .16; X, Z = 0, -1.35
    board('#14191d', [(X, Z, 4, 1.9), (4.8, -1, .9, 1.2), (2.35, 1.2, 1.3, 1)]); track()
    # Desk: an oak top on a welded steel frame.
    box(oak, (7.8, T, 3.3), (X, H - T / 2, Z), r=.035, seg=3)
    for x in (-3.6, 3.6):
        for z in (-1.4, 1.4): box(steel, (.17, H - T - .02, .17), (X + x, (H - T) / 2, Z + z), r=.02); rod(dark, .13, .05, (X + x, .025, Z + z), seg=20)
        box(steel, (.13, .13, 2.7), (X + x, .55, Z), r=.02); box(steel, (.17, .17, 2.7), (X + x, H - T - .1, Z), r=.02)
    for z in (-1.4, 1.4): box(steel, (7.1, .17, .13), (X, H - T - .1, Z + z), r=.02)
    # Drawer unit.
    ped = paint('#c9cbc8', .4, .25); px = 2.35
    box(ped, (1.75, 2.17, 2.5), (px, 1.285, Z), r=.05); box(dark, (1.5, .1, 2.2), (px, .19, Z), r=.01)
    for i, (y, h) in enumerate(((2.05, .5), (1.5, .5), (.72, .98))):
        box(ped, (1.62, h, .1), (px, y - (.03 if i == 2 else 0), Z + 1.27), r=.03); box(alu, (.62, .05, .12), (px, y + h / 2 - .13, Z + 1.38), r=.02); [box(alu, (.04, .05, .1), (px + e * .27, y + h / 2 - .13, Z + 1.33), r=0) for e in (-1, 1)]
    for a in (-.65, .65):
        for b in (-.9, .9): rod(dark, .12, .12, (px + a, .12, Z + b), (0, 0, math.pi / 2), 20)
    rod(metal('#cfd2d4', .2), .06, .03, (px + .6, 2.18, Z + 1.33), (math.pi / 2, 0, 0), 20)
    # Pinboard on the desk's back rail.
    cork = scanned('cork', .5, None, .95, bumpy=.6) if os.path.isdir(ROOT + '/assets/surfaces/cork') else plain('#a98058', .95); by = 5.35; bz = Z - 1.62
    box(oak, (7.4, 3.1, .12), (0, by, bz), r=.03); box(cork, (7.12, 2.82, .06), (0, by, bz + .06), r=.01)
    for x in (-3.1, 3.1): box(steel, (.14, 5.2, .1), (x, 4.2, bz - .1), r=.02)
    def paper(img, w, h, x, y, tilt, pins=1, curl=.05):
        n = 10; bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); g = [[bm.verts.new((w * (i / n - .5), -(curl * ((j / n - 1) ** 2) * (1 if h > w * .5 else .6) + curl * .5 * (2 * i / n - 1) ** 4), h * (j / n - .5))) for i in range(n + 1)] for j in range(n + 1)]
        for j in range(n):
            for i in range(n):
                f = bm.faces.new((g[j][i], g[j][i+1], g[j+1][i+1], g[j+1][i]))
                for l, (a, b) in zip(f.loops, ((i, j), (i+1, j), (i+1, j+1), (i, j+1))): l[uv].uv = (a / n, b / n)
        finish(obj(bm), picture(f'{TEX}/{img}.png', .85), (x, y, bz + .115), (0, 0, tilt))['sharp'] = 1.7
        for q in ([0] if pins == 1 else [-1, 1]):
            c = rnd.choice(['#2f7f93', '#d8dcdd', '#2b3942']); lathe(plain(c, .25, coat=.6), [(0, .16), (.06, .15), (.055, .12), (.035, .1), (.035, .05), (.06, .03), (.05, 0), (0, 0)], (x + q * w * .485, y + h * .492, bz + .12), (math.pi / 2, 0, 0), 18)
    paper('sketch', 2.7, 1.79, -.1, 5.72, .02, 2); paper('wire', 1.35, 1.77, -2.55, 5.55, -.05); paper('note1', .8, .8, 1.95, 6.02, .06); paper('note2', .8, .8, 2.9, 5.75, -.08); paper('code', 1.5, .94, 2.3, 4.85, .03, 2)
    # Laptop.
    lx, lz = -.55, Z + .35; ang = -.3
    box(alu, (2.75, .085, 1.92), (lx, H + .075, lz), r=.035, seg=3); box(plain('#0c0e10', .6), (2.36, .012, .92), (lx, H + .115, lz - .3), r=.004, seg=1)
    key = plain('#16191c', .5)
    for r in range(6):
        n = 14 if r < 5 else 0; kh = .075 if r == 0 else .132; kz = lz - .7 + (0 if r == 0 else .125 + (r - 1) * .152)
        for i in range(n): box(key, (.145, .026, kh), (lx - 1.09 + i * .168, H + .127, kz), r=.018, seg=1)
    kz = lz - .7 + .125 + 4 * .152
    for a, b in ((-.0, .84),): box(key, (.9, .028, .134), (lx - .06, H + .128, kz), r=.018, seg=1)
    box(plain('#9fa4a8', .25, 1), (.98, .008, .6), (lx, H + .118, lz + .55), r=.004, seg=1)
    for sx in (-1, 1):
        for i in range(3): box(plain('#0a0b0d', .6), (.01, .03, .11), (lx + sx * 1.375, H + .07, lz - .6 + i * .2), r=0)
    old = kit.PART; kit.PART = 'lid'
    with made() as g:
        box(alu, (2.75, 1.86, .055), (0, .95, -.03), r=.025, seg=3); box(plain('#050708', .12), (2.68, 1.79, .01), (0, .95, .002), r=.004, seg=1)
    group(g.objs, (lx, H + .1, lz - .97), (ang, 0, 0)); rod(dark, .05, 2.2, (lx, H + .09, lz - .965), (0, 0, math.pi / 2), 16); kit.PART = old
    with made() as g: screen('code', 2.55, 1.6, (0, .97, .012), mat=picture(TEX + '/code.png', .3, 2.2))
    group(g.objs, (lx, H + .1, lz - .97), (ang, 0, 0))
    PIVOT['lid'] = PIVOT['@code'] = (lx, H + .1, lz - .97)
    # Everyday things, most of them photographed from life.
    model('desk_lamp_arm_01', (-2.95, H, Z - .55), (0, 2.2, 0), 3.1, .35)
    for o in LAST: o.data.materials.clear(); o.data.materials.append(paint('#1f4f59', .35, .3, '#a9adaf', coat=.4))
    model('potted_plant_02', (4.75, 0, -1.2), (0, .5, 0), 4.2, .16)
    model('binder_notebook', (-2.35, H, Z + 1), (0, .35, 0), 3.6, .3); model('round_spectacles', (.98, H, Z + 1.05), (0, -.5, 0), 3.6, .4)
    mug = plain('#e4e3de', .22, coat=.5); mx, mz = 1.45, Z + .3
    lathe(mug, [(0, .0), (.2, 0), (.235, .03), (.245, .1), (.245, .58), (.235, .6), (.222, .59), (.22, .08), (0, .06)], (mx, H, mz), seg=48); tube(mug, [(mx + .23, H + .48, mz), (mx + .42, H + .5, mz), (mx + .43, H + .18, mz), (mx + .23, H + .14, mz)], .034, 8, 7); lathe(plain('#1d0f08', .12), [(0, .5), (.222, .5)], (mx, H, mz), seg=40)
    covers = ['#23424c', '#7c2f35', '#c9b48a', '#2b2f38']; y = H
    for i, (w, h, t) in enumerate(((1.5, .2, .05), (1.38, .26, -.12), (1.42, .15, .03), (1.2, .22, .2))):
        with made() as g:
            m = plain(covers[i], .6); pg = plain('#dcd3bd', .9); box(pg, (w - .06, h - .05, .98), (0, h / 2, 0), r=.004); [box(m, (w, .022, 1.06), (0, a, 0), r=.008, seg=1) for a in (.012, h - .012)]; box(m, (w, h, .03), (0, h / 2, .52), r=.012)
            box(plain('#d6c79a', .4, .6), (w * .5, h * .3, .004), (0, h * .5, .537), r=0)
        group(g.objs, (2.75, y, Z - .65), (0, t, 0)); y += h
    # Headphones resting on the books.
    hp = plain('#1a1d20', .45); hx, hy, hz = 2.75, y, Z - .6
    tube(plain('#24282c', .6), [(hx - .46, hy + .1, hz), (hx - .5, hy + .62, hz - .05), (hx, hy + .95, hz - .08), (hx + .5, hy + .62, hz - .05), (hx + .46, hy + .1, hz)], .05, 10, 8)
    for q in (-1, 1): rod(hp, .27, .17, (hx + q * .43, hy + .28, hz), (0, 0, math.pi / 2), 32, bev=.05); ring(scanned('leather_white', .5, '#2b2e31'), .2, .075, (hx + q * .32, hy + .28, hz), (0, 0, math.pi / 2), 32)
    for i, c in enumerate(['#c9b05a', '#1c2f3b', '#8b3a35']):
        with made() as g: rod(plain(c, .35), .032, .62, (0, .35, 0), seg=6); lathe(plain('#d8b78c', .7), [(.032, .66), (.009, .76)], seg=12); lathe(plain('#202224', .5), [(.009, .76), (0, .79)], seg=12)
        group(g.objs, (-1.6 + i * .1, H + .035, Z + .9 + i * .13), (0, -.4 + i * .25, math.pi / 2))
    tube(dark, [(lx - 1.4, H + .06, lz - .55), (lx - 1.9, H + .05, lz - .7), (lx - 2, H + .05, lz - 1.6), (lx - 2, H - .4, Z - 1.72), (lx - 2.1, 1, Z - 1.6), (-2.6, .1, Z - 1.5)], .025, 8)
    studio(1, 1, 1, sky=.05)
    bulb((-1.95, 4.15, Z - .0), 95, '#ffc987', .16, True); area((lx, H + 1.0, lz - .5), (lx, H + .6, lz + 3), 2, 30, '#9fd2e8', True, .6)
