from kit import *
import kit
def quad(pic, w, h, at, rot=(0, 0, 0), rough=.7, part=None):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); v = [bm.verts.new((x * w / 2, 0, y * h / 2)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new(v)
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
    return finish(obj(bm), picture(f'{TEX}/{pic}.png', rough, name=pic), at, rot, part, False)
def build():
    wood = scanned('walnut_veneer', .2, '#c8a888', .85, bumpy=.2); fr = paint('#2d3a42', .45, .5); al = metal('#b2b7ba', .3); ss = metal('#8f9599', .24); d = plain('#121518', .55); wh = plain('#d9dbd8', .4, coat=.2); rub = plain('#0c0e10', .85); peg = paint('#3d5661', .5, .25); T = 2.45
    board('#14191d', [(0, -1.4, 5.3, 1.9), (-5.6, .5, .6, .6)]); track()
    box(wood, (10, .24, 3), (0, T - .12, -1.4), r=.03, seg=3); box(fr, (9.6, .1, 2.5), (0, .62, -1.4), r=.02)
    for x in (-4.7, 4.7):
        for z in (-2.65, -.2): box(fr, (.24, T - .26, .24), (x, (T - .24) / 2, z), r=.025); lathe(rub, [(0, 0), (.2, 0), (.2, .05), (0, .06)], (x, 0, z), seg=20)
        box(fr, (.16, .16, 2.3), (x, T - .36, -1.4), r=.02)
    for z in (-2.65, -.2): box(fr, (9.3, .2, .16), (0, T - .36, z), r=.02)
    # Pegboard wall and the lit shelf.
    box(peg, (9.8, 3.7, .08), (0, 4.4, -2.98), r=.01); hole = plain('#030405', .9)
    for i in range(38):
        for j in range(14): lathe(hole, [(0, 0), (.028, 0)], (-4.63 + i * .25, 2.8 + j * .25, -2.937), (math.pi / 2, 0, 0), 8)
    for x in (-4.95, 4.95): box(fr, (.16, 4.2, .2), (x, 4.4, -2.98), r=.02)
    box(fr, (10.05, .14, .24), (0, 6.3, -2.96), r=.02); box(wood, (9.5, .12, 1.05), (0, 4.39, -2.4), r=.02)
    for x in (-4.2, -1.9, .55, 2.9, 4.4): slab(fr, [(0, 0), (.85, 0), (.85, -.06), (.08, -.6), (0, -.6)], .06, (x, 4.33, -2.92), (0, -math.pi / 2, 0), r=.008)
    box(d, (9, .16, .42), (0, 6.52, -2.3), r=.03); box(glowing('#f3f6ee', 11), (8.7, .03, .3), (0, 6.43, -2.3), r=.006, seg=1); [box(fr, (.08, .12, .7), (x, 6.42, -2.65), r=.01) for x in (-4, 4)]
    # Real tools on their hooks.
    def hang(mid, x, y, s, spin=0, keep=.4):
        model(mid, (0, 0, 0), size=s, keep=keep); group(LAST, (x, y, -2.93), (math.pi / 2, 0, spin)); rod(ss, .018, .16, (x, y + s * .36, -2.86), (math.pi / 2, 0, 0), 10)
    hang('pliers', -1.95, 3.55, 1.05, 0); hang('adjustable_wrench', .1, 3.5, 1.15, 0); hang('combination_wrench', .62, 3.5, 1.0, 0); hang('screwdriver', 2.95, 3.55, 1.1, 0); hang('flathead_screwdriver', 3.3, 3.55, 1.1, 0)
    # Boxes under the bench.
    model('metal_toolbox', (-3.4, .67, -1.4), (0, .1, 0), size=1.9, keep=.5); model('cardboard_box_01', (-1.1, .67, -1.5), (0, -.2, 0), size=1.45, keep=.4); model('plastic_crate_01', (1.1, .67, -1.4), (0, .1, 0), size=1.5, keep=.5); [(o.data.materials.clear(), o.data.materials.append(plain('#54707c', .5))) for o in LAST]; model('power_box_01', (3.4, .67, -1.5), (0, 0, 0), size=1.35, keep=.4)
    def thing(i, x, y, z): kit.PART = f'thing{i}'; PIVOT[kit.PART] = (x, y, z)
    # 0: a runbook under a magnifier.
    thing(0, -3.35, T, -.95); model('binder_notebook', (-3.4, T, -.95), (0, .12, 0), size=2.7, keep=.5); model('magnifying_glass_01', (-2.05, T, -.5), (0, -.5, 0), size=1.0, keep=.7)
    # 1: a bedside monitor.
    X = -.75; thing(1, X, T, -1.4)
    with made() as g:
        box(wh, (1.95, 1.5, .62), (0, .95, 0), r=.1, seg=4); box(d, (1.8, 1.32, .05), (0, .97, .3), r=.04); box(wh, (1.2, .12, .95), (0, .08, .02), r=.04); box(wh, (.5, .3, .3), (0, .2, -.05), r=.04); tube(d, [(-.5, 1.68, -.1), (-.5, 1.92, -.1), (.5, 1.92, -.1), (.5, 1.68, -.1)], .05, 6, 7)
        for i in range(5): lathe(plain(['#4f8f6a', '#c9cdc9', '#c9cdc9', '#c9cdc9', '#3e5a68'][i], .4), [(0, .035), (.05, .032), (.055, 0)], (-.55 + i * .2, .4, .325), (math.pi / 2, 0, 0), 18)
        box(d, (.05, .8, .02), (.99, .95, -.05), (0, math.pi / 2, 0), r=.005); [lathe(plain(c, .4), [(0, .06), (.055, .06), (.055, 0)], (.98, 1.25 - i * .2, .05), (0, 0, -math.pi / 2), 16) for i, c in enumerate(('#c9cdc9', '#49657a', '#4f8f6a'))]
        tube(plain('#a9b3b6', .6), [(1.03, .85, .05), (1.3, .7, .15), (1.35, .1, .5), (1.0, .04, 1.0), (.5, .05, 1.05), (.35, .06, .95)], .028, 10, 7); box(plain('#8fa3ab', .5), (.42, .13, .22), (.2, .07, .93), (0, .4, 0), r=.05, seg=3)
        screen('trace', 1.62, 1.0, (0, 1.08, .328), mat=glowing('#4d9f86', .5))
    group([o for o in g.objs if o['part'][0] != '@'], (X, T, -1.45), (-.08, 0, 0)); s = [o for o in g.objs if o['part'][0] == '@']; group(s, (X, T, -1.45), (-.08, 0, 0)); PIVOT['@trace'] = PIVOT['thing1']
    # 2: a bulb and an antenna, for light and radio.
    thing(2, 1.75, T, -1.2); model('lightbulb_01', (0, 0, 0), size=.95, keep=.6); group(LAST, (1.3, T + .3, -1.15)); lathe(d, [(0, 0), (.4, 0), (.42, .04), (.36, .16), (.2, .2), (.17, .42), (0, .42)], (1.3, T, -1.15), seg=36)
    box(d, (.95, .22, .7), (2.3, T + .13, -1.2), r=.05, seg=3); [box(d, (.1, 1.15, .05), (2.3 + q * .32, T + .75, -1.48), (-.08, 0, -q * .12), r=.02) for q in (-1, 1)]; [box(glowing('#8fdcf5', 5), (.05, .02, .01), (2.05 + i * .12, T + .14, -.846), r=0) for i in range(4)]
    # 3: a ticket printer.
    thing(3, 3.95, T, -1.4)
    with made() as g:
        box(plain('#2a3339', .45, coat=.15), (1.55, 1.15, 1.45), (0, .6, 0), r=.12, seg=5); box(plain('#1b2126', .35, coat=.4), (1.4, .06, 1.0), (0, 1.17, -.12), r=.03); box(d, (1.12, .08, .12), (0, .5, .7), r=.02); [box(ss, (.03, .03, .012), (-.5 + i * .045, .47, .765), r=0) for i in range(23)]; box(d, (1.05, .3, .03), (0, .88, .72), r=.02); screen('status', .66, .17, (-.12, .88, .738), mat=glowing('#8fdcf5', 1)); lathe(plain('#4f8f6a', .4), [(0, .03), (.06, .03), (.065, 0)], (.4, .88, .735), (math.pi / 2, 0, 0), 20)
        for x in (-.6, .6): box(rub, (.2, .05, 1.1), (x, .02, 0), r=.015)
    group(g.objs, (3.95, T, -1.45)); PIVOT['@status'] = PIVOT['thing3']
    kit.PART = 'ticket'; PIVOT['ticket'] = (3.95, T + .34, -.05); q = quad('qr', .86, 1.43, (0, 0, 0)); group([q], (3.95, T + .34 - .28, .1), (-math.pi / 2 + .42, 0, 0)); 
    # 8: an issue board with its cards, pinned up under the shelf.
    bx, by, bz = -3.05, 3.3, -2.86; thing(8, bx, by, bz); fm = metal('#a9afb2', .3); bd = plain('#e4e7e4', .5, coat=.2); ink = plain('#1c2a31', .6)
    box(bd, (1.9, 1.12, .04), (bx, by, bz), r=.01); [box(fm, (1.96, .05, .08), (bx, by + q * .57, bz + .01), r=.012) for q in (-1, 1)]; [box(fm, (.05, 1.18, .08), (bx + q * .96, by, bz + .01), r=.012) for q in (-1, 1)]
    box(fm, (.7, .03, .12), (bx + .4, by - .57, bz + .08), r=.008); [rod(plain(c, .4), .022, .26, (bx + .28 + i * .3, by - .53, bz + .1), (0, 0, math.pi / 2), 12) for i, c in enumerate(('#2f6f86', '#1c2a31'))]
    [box(plain('#a9b8bd', .6), (.008, .92, .004), (bx + q * .31, by - .04, bz + .022), r=0) for q in (-1, 1)]
    for c, (head, cards) in enumerate((('Todo', ('#4c8296', '#c8b46a')), ('In progress', ('#5d9a78', '#4c8296')), ('Done', ('#5d9a78', '#5d9a78', '#c8b46a')))):
        cx = bx - .62 + c * .62; text(ink, head, .088, (cx, by + .45, bz + .024), depth=.001)
        for r, tone in enumerate(cards):
            cy = by + .25 - r * .28; z = bz + .034; box(plain('#fbfaf4', .8), (.5, .23, .012), (cx, cy, z), (0, 0, (-1) ** (c + r) * .025), r=.004, seg=1); box(plain(tone, .5), (.12, .035, .004), (cx - .15, cy + .06, z + .008), r=0); [box(ink, (w, .014, .003), (cx - .21 + w / 2, cy - .005 - k * .04, z + .008), r=0) for k, w in enumerate((.36, .24))]; lathe(plain('#2f6f86', .35, coat=.4), [(0, .03), (.02, .03), (.026, .02), (.02, 0)], (cx, cy + .098, z + .006), (math.pi / 2, 0, 0), 14)
    # 4: a patch hub that joins outside assistants to workspace tools.
    Y = 4.45; thing(4, -3.5, Y, -2.4); box(paint('#26313a', .45, .4), (1.75, .78, .72), (-3.5, Y + .42, -2.42), r=.03); box(d, (1.6, .62, .03), (-3.5, Y + .42, -2.05), r=.01)
    for r in range(2):
        for i in range(8): box(plain('#050607', .7), (.13, .11, .02), (-4.16 + i * .19, Y + .55 - r * .25, -2.03), r=.005, seg=1); box(glowing('#8fdcf5', 5), (.03, .015, .01), (-4.16 + i * .19, Y + .64 - r * .25, -2.03), r=0) if (i * 3 + r) % 4 else None
    for i, (r, c) in enumerate(((0, '#3f7d95'), (2, '#c8ccc8'), (3, '#2f5463'), (5, '#8ea3ab'), (6, '#3f7d95'))):
        x = -4.16 + r * .19; y = Y + .55 - (i % 2) * .25; box(plain('#cdd4d6', .2), (.1, .09, .16), (x, y, -1.96), r=.01, seg=1); tube(plain(c, .5), [(x, y, -1.9), (x, y - .05, -1.65), (x + .1, Y + .06, -1.55 - i * .05), (x + .35 + i * .08, Y + .06, -1.75), (x + .7 + i * .1, Y + .3, -2.5), (x + .75 + i * .1, Y + 1.0, -2.85)], .032, 10, 7)
    # 5: a control panel whose switches change a small screen.
    thing(5, -1.15, Y, -2.4)
    with made() as g:
        slab(wh, [(0, 0), (1.05, 0), (1.05, .2), (.25, 1.05), (0, 1.05)], 1.85, (0, 0, 0), (0, -math.pi / 2, 0), r=.03)
    group(g.objs, (-1.15, Y, -2.95 + .02))
    with made() as g:
        box(d, (.82, .64, .03), (-.42, .42, .0), r=.02); screen('settings', .74, .54, (-.42, .42, .02), mat=picture(TEX + '/panel.png', .3, 1.6))
        for i in range(4): x = .2 + i * .19; box(d, (.045, .72, .02), (x, .42, 0), r=.01, seg=1); box(plain(['#d5d9d9', '#4c8296', '#d5d9d9', '#d5d9d9'][i], .35), (.12, .1, .09), (x, .22 + [.1, .33, .22, .42][i], .04), r=.015)
        for i in range(3): lathe(plain('#23292d', .45), [(0, .08), (.055, .08), (.07, .02), (.07, 0)], (-.7 + i * .28, -.03, 0), (math.pi / 2, 0, 0), 20)
    group(g.objs, (-1.15, Y + .2, -2.95 + 1.05), (-.755, 0, 0)); PIVOT['@settings'] = PIVOT['thing5']
    # 6: a typewriter with a page in it.
    thing(6, 1.2, Y, -2.4); tw = paint('#36525c', .32, .3, '#9aa0a3', coat=.5)
    with made() as g:
        slab(tw, [(0, 0), (1.35, 0), (1.35, .14), (.62, .52), (.55, .66), (0, .66)], 1.55, (0, 0, 0), (0, -math.pi / 2, 0), r=.05)
    group(g.objs, (1.2, Y + .03, -2.98))
    for r in range(4):
        for i in range(10):
            x = .62 + i * .125 + r * .035; y = Y + .2 + .075 * (3 - r); z = -1.72 - .13 * (3 - r); rod(ss, .008, .12, (x, y, z), seg=6, bev=0); lathe(plain('#0f1214', .3, coat=.5), [(0, .012), (.042, .012), (.05, 0), (.045, -.012)], (x, y + .07, z), (.3, 0, 0), 16); ring(al, .048, .006, (x, y + .07, z), (.3, 0, 0), 16, 5)
    box(plain('#0f1214', .35), (.8, .03, .07), (1.2, Y + .2, -1.63), r=.012); rod(rub, .12, 1.75, (1.2, Y + .82, -2.72), (0, 0, math.pi / 2), 30); [lathe(plain('#0f1214', .5), [(0, .1), (.13, .1), (.14, .07), (.14, 0)], (1.2 + q * .88, Y + .82, -2.72), (0, 0, -q * math.pi / 2), 24) for q in (-1, 1)]; rod(ss, .02, 1.5, (1.2, Y + .95, -2.6), (0, 0, math.pi / 2), 12); tube(ss, [(.3, Y + .82, -2.6), (.15, Y + .95, -2.45), (.12, Y + 1.0, -2.2)], .02, 6, 6)
    for i in range(22): a = (i - 10.5) * .09; box(ss, (.012, .012, .3), (1.2 + math.sin(a) * .3, Y + .58, -2.28 - math.cos(a) * .12), (.35, a, 0), 0)
    q = quad('page', 1.0, 1.17, (0, 0, 0)); group([q], (1.2, Y + 1.4, -2.78), (-.12, 0, 0))
    # 7: a camera that keeps watch, with its round scope.
    thing(7, 3.55, Y, -2.35); model('security_camera_01', (3.95, Y, -2.35), (0, -.35, 0), size=1.15, keep=.6); lathe(d, [(0, 0), (.36, 0), (.36, .05), (.1, .1), (.08, .32), (0, .32)], (2.95, Y, -2.3), seg=32)
    with made() as g: lathe(paint('#2b3840', .4, .3), [(0, -.32), (.5, -.3), (.6, -.1), (.62, .06), (.56, .1), (.52, .06), (.52, .03), (0, .03)], seg=52); ring(al, .57, .035, (0, .07, 0), seg=52)
    group(g.objs, (2.95, Y + .82, -2.3), (math.pi / 2, 0, 0)); kit.PART = 'set'
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); v = [bm.verts.new((.52 * math.cos(a), 0, .52 * math.sin(a))) for a in [i * math.tau / 40 for i in range(40)]]; f = bm.faces.new(v)
    for l, vv in zip(f.loops, v): l[uv].uv = (vv.co.x / 1.04 + .5, vv.co.z / 1.04 + .5)
    finish(obj(bm), glowing('#4d9f86', .6), (2.95, Y + .82, -2.255), part='@scope', smooth=False); PIVOT['@scope'] = (2.95, Y + .82, -2.255)
    studio(1.05, 1, 1.1, side=1, sky=.05); area((-3.0, 4.2, -1.75), (-3.05, 3.3, -2.86), 1.6, 34, '#fff1da', True, .12); area((0, 6.4, -2.2), (0, 3, -1.6), 8, 330, '#fff1da', True, .05); bulb((1.3, T + .75, -1.0), 26, '#ffd28a', .08, True); bulb((X, T + 1, -.6), 6, '#7fe0bd', .2, True)
