"""A page put together by crane: framed light panels hang from a gantry and lock into the page's frame."""
from kit import *
import kit
SLOTS = [(0, 1.98, 6.2, .56), (1.62, -.34, 2.95, 3.6), (-1.62, .85, 2.95, 1.2), (-1.62, -.42, 2.95, .96), (-2.2, -1.62, 1.8, .72)]
CX, CY, FACE = -.6, 3.55, -1.02
def extrusion(m, L, at, along='x', s=.22):
    """Slotted aluminium profile."""
    a, b = s / 2, s * .12; g = s * .09; pts = []
    for q in range(4):
        c, n = math.cos(q * math.pi / 2), math.sin(q * math.pi / 2)
        for x, y in ((a, -a), (a, -b), (a - g, -b), (a - g, -b * 1.9), (a - g * 2.6, -b * .8), (a - g * 2.6, b * .8), (a - g, b * 1.9), (a - g, b), (a, b)): pts.append((x * c - y * n, x * n + y * c))
    o = slab(m, pts, L, (0, 0, 0), r=.004); group([o], at, {'z': (0, 0, 0), 'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0)}[along]); return o
def build():
    al = metal('#bcc1c4', .36, None, .08); ss = metal('#8f9599', .24); d = plain('#121518', .5); st = paint('#2c4553', .42, .5); yel = paint('#c9a13a', .42, .55); rub = plain('#0c0e10', .85)
    board('#0f2333', [(CX, -1.3, 4.2, 1.5), (-4.75, .55, .8, .8), (3.55, .55, .8, .8), (-5.5, -.9, .8, 1)]); track()
    # Frame for the page, on a welded skid.
    for z in (-2.2, -.7): box(st, (8.0, .3, .3), (CX, .3, z), r=.02); [box(rub, (.36, .15, .36), (CX + x, .075, z), r=.03) for x in (-3.6, -1.2, 1.2, 3.6)]
    for x in (-3.6, 0, 3.6): box(st, (.3, .22, 1.7), (CX + x, .56, -1.45), r=.02)
    fz = FACE - .16
    for y in (-2.52, 2.52): extrusion(al, 7.4, (CX, CY + y, fz), 'x', .26)
    for x in (-3.57, 3.57): extrusion(al, 5.3, (CX + x, CY, fz), 'y', .26); extrusion(al, .9, (CX + x, .82, fz), 'y', .26); tube(st, [(CX + x, 4.9, fz - .1), (CX + x, .7, -2.15)], .07, 1, 8, smooth=False)
    for sx in (-1, 1):
        for sy in (-1, 1): slab(ss, [(0, 0), (.6, 0), (.6, .22), (.22, .6), (0, .6)], .03, (CX + sx * 3.69, CY + sy * 2.65, fz + .145), (0, 0, {(1, 1): math.pi, (-1, 1): -math.pi / 2, (-1, -1): 0, (1, -1): math.pi / 2}[(sx, sy)]), r=.005); [screw((CX + sx * (3.57 - a), CY + sy * (2.52 - b), fz + .17), .05, rot=(math.pi / 2, 0, 0)) for a, b in ((0, 0), (.36, 0), (0, .36))]
    box(d, (6.95, 4.85, .06), (CX, CY, fz - .05), r=.01); photo('plan', 6.8, 4.7, (CX, CY, FACE - .13), rough=.55)
    for i, (x, y, w, h) in enumerate(SLOTS): [box(ss, (.16, .06, .1), (CX + x + q * (w / 2 - .3), CY + y - h / 2 + .06, FACE - .08), r=.01, seg=1) for q in (-1, 1)]
    # Gantry: two braced legs, an I-beam and its end stops.
    for x in (-4.75, 3.55):
        for z in (.05, 1.05): box(st, (.2, 7.0, .2), (x, 3.7, z), r=.02); box(st, (.46, .1, .46), (x, .06, z), r=.015); [screw((x + a * .15, .12, z + b * .15), .045) for a in (-1, 1) for b in (-1, 1)]
        for i in range(6): y = .7 + i * 1.12; tube(st, [(x, y, .05), (x, y + 1.0, 1.05)] if i % 2 else [(x, y, 1.05), (x, y + 1.0, .05)], .05, 1, 6, smooth=False); box(st, (.12, .1, 1.0), (x, y, .55), r=.01)
        box(st, (.3, .3, 1.5), (x, 7.25, .55), r=.03)
    for y in (6.98, 7.32): box(yel, (8.9, .06, .5), (CX, y + .12, .55), r=.01)
    box(yel, (8.9, .34, .08), (CX, 7.27, .55), r=.005); [box(yel, (.03, .32, .44), (CX - 4 + i * 1.0, 7.27, .55), r=0) for i in range(9)]; [box(rub, (.14, .2, .5), (x, 6.95, .55), r=.03) for x in (CX - 4.2, CX + 4.2)]
    tube(rub, [(CX - 4.3, 7.0, .95)] + [(CX - 4.0 + i * .5, 6.95 - (.45 if i % 2 else 0), .95) for i in range(8)], .035, 8, 6)
    # Control box with a hand pendant, on the side away from the track.
    BX = -5.5
    box(st, (.95, 1.5, .5), (BX, 1.6, -.9), r=.05); box(d, (.66, .5, .03), (BX, 1.95, -.64), r=.01); box(ss, (.14, 1.6, .14), (BX, .5, -1.1), r=.02); [lathe(plain(c, .35), [(0, .08), (.07, .07), (.08, 0)], (BX - .2 + i * .2, 1.4, -.64), (math.pi / 2, 0, 0), 20) for i, c in enumerate(('#4f8f6a', '#c9cdc9', '#8c2f2a'))]; box(glowing('#8fdcf5', 4), (.5, .06, .01), (BX, 2.05, -.622), r=0)
    # Blocks of the page. Each is a slim lit frame.
    pics = ['shopnav', 'lamp', 'shophead', 'shopcopy', 'shopbtn']; old = kit.PART
    for i, (x, y, w, h) in enumerate(SLOTS):
        kit.PART = f'block{i}'; at = (CX + x, CY + y, FACE + .1); PIVOT[kit.PART] = at; PIVOT[f'@page{i}'] = at
        with made() as g:
            for q in (-1, 1): box(al, (w, .07, .2), (0, q * (h / 2 - .035), 0), r=.012); box(al, (.07, h, .2), (q * (w / 2 - .035), 0, 0), r=.012)
            box(plain('#e9ece9', .6), (w - .1, h - .1, .1), (0, 0, -.04), r=.01); [screw((sx * (w / 2 - .035), sy * (h / 2 - .035), .105), .024, rot=(math.pi / 2, 0, 0)) for sx in (-1, 1) for sy in (-1, 1)]
            for q in (-1, 1): ring(ss, .075, .02, (q * min(w * .36, 1.1), h / 2 + .06, 0), (math.pi / 2, 0, 0), 20, 6)
            screen(f'page{i}', w - .16, h - .16, (0, 0, .07), mat=picture(f'{TEX}/{pics[i]}.png', .4, 1.1, name=pics[i]))
        group(g.objs, at)
        s = min(w * .36, 1.1); kit.PART = f'hook{i}'; at = (CX + x, CY + y + h / 2 + 1.4, .55); PIVOT[kit.PART] = at
        with made() as g: box(yel, (s * 2 + .3, .1, .1), (0, 0, 0), r=.02); [box(ss, (.05, .2, .05), (q * s, -.1, 0), r=.01) for q in (-1, 1)]; [tube(ss, [(q * s, -.18, 0), (q * s + .07, -.25, 0), (q * s, -.31, 0), (q * s - .07, -.26, 0)], .02, 8, 6) for q in (-1, 1)]
        group(g.objs, at); kit.PART = f'trolley{i}'; at = (CX + x, 6.98, .55); PIVOT[kit.PART] = at
        with made() as g: box(d, (s * 2 + .36, .2, .3), (0, -.06, 0), r=.03); [lathe(ss, [(0, -.05), (.1, -.05), (.12, -.03), (.1, .05), (0, .05)], (q * s, .12, z), (math.pi / 2, 0, 0), 22) for q in (-1, 1) for z in (-.2, .2)]; [box(d, (.16, .3, .05), (q * s, .05, z), r=.01) for q in (-1, 1) for z in (-.16, .16)]
        group(g.objs, at)
    # The light bar that publishes the page.
    kit.PART = 'bar'; at = (CX, CY + 2.9, FACE + .55); PIVOT['bar'] = at
    with made() as g: extrusion(al, 7.7, (0, 0, 0), 'x', .2); box(glowing('#bfeefd', 14), (7.0, .05, .05), (0, -.03, -.12), r=0); [box(d, (.3, .5, .6), (q * 3.72, 0, -.16), r=.04) for q in (-1, 1)]; [lathe(ss, [(0, .04), (.1, .04), (.11, 0)], (q * 3.72, 0, .14), (math.pi / 2, 0, 0), 22) for q in (-1, 1)]
    group(g.objs, at); kit.PART = old
    studio(1, 1.1, 1.1, sky=.05); area((CX, CY, FACE + .5), (CX, CY, FACE + 3), 6, 90, '#ffeede', True, .7); area((CX, 7.0, .3), (CX, 3, -1), 6, 170, '#fff1dc', True, .1)
