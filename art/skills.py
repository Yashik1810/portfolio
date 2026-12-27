"""A mechanic's roller cabinet. Its six drawers hold machined blocks, one for each tool, set in foam."""
from kit import *
import kit
BANKS = json.load(open(TEX + '/banks.json'))
def build():
    body = paint('#8d1f2b', .3, .35, '#a9aeb1', .3, coat=.6); blk = paint('#1a1e22', .45, .3); al = metal('#c0c5c8', .34, None, .1); ss = metal('#9aa0a4', .24); d = plain('#121518', .5); rub = plain('#0c0e10', .85); wal = scanned('oak_veneer_01', .2, '#b8a68e', .85, 0, bumpy=.2); foam = plain('#15181b', .95)
    body = paint('#27566a', .32, .4, '#a9aeb1', .3, coat=.5); Z = -1.7; W = 9.2
    board('#201522', [(0, -1.7, 4.9, 1.9), (0, 0, 4.7, 1.0)]); track()
    # Carcass on casters.
    box(blk, (W, .2, 3.0), (0, .66, Z), r=.03); box(body, (W, 3.85, .08), (0, 2.66, Z - 1.46), r=.02); [box(body, (.1, 3.85, 3.0), (x, 2.66, Z), r=.02) for x in (-W / 2 + .05, W / 2 - .05)]; [box(blk, (.12, 3.75, 2.9), (x, 2.66, Z), r=.02) for x in (-1.49, 1.49)]; box(blk, (W - .2, .1, 2.9), (0, 2.63, Z), r=.02); box(blk, (W - .1, .06, 2.9), (0, 4.52, Z), r=.01)
    for x in (-W / 2 + .02, W / 2 - .02): box(blk, (.16, 3.9, .16), (x, 2.66, Z + 1.46), r=.03); box(blk, (.16, 3.9, .16), (x, 2.66, Z - 1.46), r=.03)
    for x in (-4.1, 4.1):
        for z in (-1.1, 1.1): box(ss, (.5, .06, .5), (x, .53, Z + z), r=.01); [box(ss, (.05, .32, .34), (x + a * .14, .36, Z + z), r=.02) for a in (-1, 1)]; rod(rub, .25, .2, (x, .25, Z + z), (0, 0, math.pi / 2), 30); rod(ss, .12, .24, (x, .25, Z + z), (0, 0, math.pi / 2), 20)
    tube(ss, [(W / 2, 3.5, Z - 1.0), (W / 2 + .38, 3.5, Z - 1.0), (W / 2 + .38, 3.5, Z + 1.0), (W / 2, 3.5, Z + 1.0)], .06, 8, 8); box(wal, (W + .25, .2, 3.25), (0, 4.65, Z), r=.03, seg=3)
    # What stands on the worktop: a vice, a microscope, a board under test, a meter, and hand tools.
    T = 4.75; model('vintage_radio_transceiver', (-3.6, T, Z), (0, .3, 0), size=1.7, keep=.4); model('industrial_microscope', (-1.55, T, Z - .35), (0, -.35, 0), size=2.7, keep=.4); model('circuit_board', (.55, T + .07, Z + .35), (0, .22, 0), size=1.9, keep=.6); box(plain('#2d5f5a', .85), (3.0, .05, 2.1), (.45, T + .025, Z + .3), (0, .06, 0), r=.01); model('retro_multimeter', (2.55, T, Z - .25), (0, -.25, 0), size=1.35, keep=.6)
    model('screwdriver', (1.65, T + .06, Z + 1.0), (0, -.9, 0), size=1.1, keep=.5); model('Drill_01', (3.75, T, Z + .2), (0, -.6, 0), size=1.7, keep=.5); model('measuring_tape_01', (-.55, T + .05, Z + 1.05), (0, .4, 0), size=.55, keep=.4) if False else None
    # Drawers.
    # They are built and lit pulled out, the way visitors see them.
    old = kit.PART; stone = plain('#d9dddc', .42)
    for i in range(6):
        up = i < 3; w = 2.82; h = 1.72; pv = ((i % 3 - 1) * 2.99, 3.57 if up else 1.68, Z); kit.PART = f'drawer{i}'; pv = (pv[0], pv[1], Z + (.9 if up else 1.95)); PIVOT[kit.PART] = pv; y0 = .5
        with made() as g:
            box(body, (w, h, .1), (0, 0, 1.47), r=.035, seg=3); box(al, (w - .08, .16, .14), (0, h / 2 - .16, 1.55), r=.03, seg=3); box(d, (w - .2, .03, .06), (0, h / 2 - .26, 1.53), r=0); box(al, (1.2, .3, .02), (0, -.12, 1.53), r=.01); box(plain('#f0efe8', .8), (1.1, .22, .01), (0, -.12, 1.543), r=0); name = BANKS[i][0].replace('&amp;', '&'); text(plain('#1c2226', .7), name, .15, (0, -.12, 1.55), depth=.002)
            box(d, (w - .16, .05, 2.8), (0, y0 - .32, .05), r=.01); [box(ss, (.04, .62, 2.8), (q * (w / 2 - .1), y0 - .02, .05), r=.01) for q in (-1, 1)]; box(ss, (w - .2, .62, .04), (0, y0 - .02, -1.33), r=.01); [box(ss, (.05, .1, 2.7), (q * (w / 2 - .04), y0 - .1, -.05), r=.01) for q in (-1, 1)]
            items = BANKS[i][1]; cols = 4; s = .52; box(foam, (w - .28, .2, 2.66), (0, y0 - .2, .06), r=.01)
            for k, n in enumerate(items):
                c, r = k % cols, k // cols; row = items[r * cols:r * cols + cols]; x = (c - (len(row) - 1) / 2) * .635; z = .98 - (0 if r else 0) - r * .7 if len(items) > cols else .8; z = 1.0 - (1 - r) * .68 if len(items) > cols else .7
                box(plain('#07090a', .95), (s + .07, .012, s + .07), (x, y0 - .096, z), r=0); box(stone, (s, .3, s), (x, y0 - .02, z), r=.045, seg=4); photo('icons/' + n, s * .8, s * .8, (x, y0 + .1312, z), (-math.pi / 2, 0, 0), rough=.45)
            # The back of each drawer keeps the hand tools.
            tools = [('pliers', 1.0), ('adjustable_wrench', 1.1), ('ratchet_wrench', 1.1), ('combination_wrench', 1.0), ('flathead_screwdriver', 1.0), ('cross_pein_hammer', 1.15)]
            m, sz = tools[i]; model(m, (0, 0, 0), size=sz, keep=.3); o = list(LAST); pts = np.array([v.co for q in o for v in q.data.vertices]); ext = pts.max(0) - pts.min(0); rot = (0, 0, 0) if ext[2] < .3 else (math.pi / 2, 0, 0); group(o, (0, 0, 0), rot); pts = np.array([v.co for q in o for v in q.data.vertices]); ext = pts.max(0) - pts.min(0); group(o, (0, 0, 0), (0, math.pi / 2 if ext[1] > ext[0] else 0, 0)); pts = np.array([v.co for q in o for v in q.data.vertices]); lo, hi = pts.min(0), pts.max(0); group(o, (-(lo[0] + hi[0]) / 2, y0 - .09 - lo[2], -.35 + (lo[1] + hi[1]) / 2))
        group(g.objs, pv)
    kit.PART = old
    studio(1.05, 1.1, 1.15, sky=.05); area((0, 7.6, .4), (0, 3, .4), 7, 190, '#e4f2fa', True, .12)
