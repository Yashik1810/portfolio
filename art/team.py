"""Leadership: a festival stage at show time, with a small crew and crowd around it."""
from kit import *
import kit
from people import person
FL = (math.pi / 2, 0, 0)
def truss(m, a, b, w=.36, step=.42):
    """A box truss: four tubes with zigzag bracing on every side."""
    A, B = Vector(a), Vector(b); d = B - A; n = max(2, round(d.length / step)); f = d.normalized(); u = f.cross(Vector((0, 0, 1)) if abs(f.z) < .9 else Vector((0, 1, 0))).normalized() * w / 2; v = f.cross(u).normalized() * w / 2; C4 = [u + v, u - v, -u - v, -u + v]
    for c in C4: tube(m, [tuple(A + c), tuple(B + c)], .035, 1, 8, smooth=False)
    for k in range(4):
        p, q = C4[k], C4[(k + 1) % 4]; tube(m, [tuple(A + d * (i / n) + (p if (i + k) % 2 else q)) for i in range(n + 1)], .017, 1, 5, smooth=False)
    for t in (0, 1):
        for k in range(4): tube(m, [tuple(A + d * t + C4[k]), tuple(A + d * t + C4[(k + 1) % 4])], .03, 1, 6, smooth=False)
def cabinet(w, h, dp, at, rot=(0, 0, 0), cones=2):
    """A loudspeaker with a steel grille, corner pads and visible cones."""
    with made() as g:
        box(plain('#17191b', .75), (w, h, dp), (0, 0, 0), r=.025); box(plain('#0b0c0d', .9), (w - .08, h - .08, .012), (0, 0, dp / 2 + .002), r=.004)
        for i in range(cones):
            x = (i - (cones - 1) / 2) * w / cones; r = min(w / cones, h) * .4; lathe(plain('#24282b', .6), [(0, .0), (r * .3, .012), (r * .34, -.004), (r * .85, .02), (r, .03), (r * 1.06, .012)], (x, 0, dp / 2 + .008), FL, 28)
        gr = metal('#3a4046', .5)
        for i in range(int(w / .09)): box(gr, (.008, h - .1, .006), (-w / 2 + .09 * (i + .6), 0, dp / 2 + .045), r=0)
        for i in range(int(h / .09)): box(gr, (w - .1, .008, .006), (0, -h / 2 + .09 * (i + .6), dp / 2 + .045), r=0)
    return group(g.objs, at, rot)
def head(at, tint):
    """A moving-head lamp hanging from the truss."""
    x, y, z = at; d = plain('#131517', .5); box(d, (.36, .16, .28), (x, y + .02, z), r=.03); [box(d, (.05, .34, .16), (x + q * .19, y - .2, z), r=.02) for q in (-1, 1)]; lathe(d, [(0, .2), (.12, .2), (.16, .1), (.165, -.14), (.15, -.18), (.13, -.18)], (x, y - .3, z), (.42, 0, 0), 28); lathe(glowing(tint, 9), [(0, -.165), (.135, -.165)], (x, y - .3, z), (.42, 0, 0), 24); [box(metal('#8f979c', .35), (.05, .16, .07), (x + q * .1, y + .16, z), r=.01) for q in (-1, 1)]
def build():
    al = metal('#c3c8cb', .3, None, .15); ss = metal('#9aa0a4', .28); d = plain('#121518', .5); blk = paint('#1b2024', .5, .3); rub = plain('#0c0e10', .85); ply = scanned('plywood', .3, '#6d6660', 1, bumpy=.3); cloth = plain('#15181b', .97)
    free = board('#12201a', [(0, -3.6, 5.6, 2.3), (0, -1, 5.6, .9), (0, .9, 5.6, 1.9)]); track()
    # The deck: plywood panels on a steel frame, with a cloth skirt that hangs in folds.
    top = 1.0; zf, zb = -2.45, -5.2; zm = (zf + zb) / 2
    for i in range(6):
        for j in range(2): box(ply, (1.555, .07, 1.365), (-3.9 + i * 1.56, top - .035, zf - .69 - j * 1.375), r=.006, seg=1)
    box(al, (9.42, .13, .05), (0, top - .1, zf + .03), r=.01); [box(al, (.05, .13, 2.8), (q * 4.71, top - .1, zm), r=.01) for q in (-1, 1)]
    fold = [(-4.7 + i * .047, zf + .0 + .035 * math.sin(i * 1.05) + .012 * math.sin(i * .37)) for i in range(201)]; bm = bmesh.new(); rows = [[bm.verts.new(S((x, y, z + (.02 if y < .1 else 0)))) for x, z in fold] for y in (.01, .45, top - .16)]
    for a, b in zip(rows, rows[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])) for i in range(200)]
    finish(obj(bm), cloth)
    for q in (-1, 1): box(cloth, (.02, top - .17, 2.7), (q * 4.66, (top - .17) / 2, zm), r=0)
    # Steps up on the right.
    for i in range(3): box(ply, (.9, .05, .32), (5.2, .27 + i * .26, -2.62 - i * .33), r=.008); [box(ss, (.04, .27 + i * .26, .04), (5.2 + q * .42, (.27 + i * .26) / 2, -2.5 - i * .33), r=.005) for q in (-1, 1)]
    # Trussing, with the lamp bar in front.
    H = 6.75
    for q in (-1, 1):
        for z in (-2.8, -5.05): truss(al, (q * 5.15 * (1 if z > -4 else .98), .1, z), (q * 5.15 * (1 if z > -4 else .98), H + .18, z)); box(ss, (.75, .05, .75), (q * 5.15, .06, z), r=.01)
        truss(al, (q * 5.15, H, -2.62), (q * 5.15, H, -5.0))
    truss(al, (-5.0, H, -2.8), (5.0, H, -2.8)); truss(al, (-5.0, H, -5.05), (5.0, H, -5.05))
    for i, x in enumerate((-4, -2, 0, 2, 4)): head((x, H - .32, -2.8), '#8fdcf5' if i % 2 else '#ffe3a6')
    for x in (-3, -1, 1, 3): # par cans between them
        lathe(d, [(0, .16), (.09, .16), (.13, .08), (.13, -.16), (.11, -.16)], (x, H - .4, -2.72), (.6, 0, 0), 22); lathe(glowing('#ffd9a0', 5), [(0, -.12), (.11, -.12)], (x, H - .4, -2.72), (.6, 0, 0), 20)
    # The LED wall, made of cabinets.
    W, Hh, Y = 7.2, 4.1, 3.45; box(d, (W + .16, Hh + .16, .2), (0, Y, -4.95), r=.02); screen('wall', W, Hh, (0, Y, -4.84), mat=picture(TEX + '/wall.png', .35, 1.5, name='wall'))
    [box(d, (.012, Hh, .006), (-W / 2 + W * i / 6, Y, -4.838), r=0) for i in range(1, 6)]; [box(d, (W, .012, .006), (0, Y - Hh / 2 + Hh * i / 4, -4.838), r=0) for i in range(1, 4)]
    # Hung loudspeakers, subs on the floor and stage wedges.
    for q in (-1, 1):
        y, z, t = 5.95, -2.5, 0
        for i in range(6): cabinet(.86, .3, .42, (q * 4.3, y, z), (t, 0, 0)); y -= .31 * math.cos(t); z -= .31 * math.sin(t) * .5; t += .045 + i * .012
        [tube(ss, [(q * 4.3 + k * .3, 6.1, -2.5), (q * 4.3 + k * .3, H - .2, -2.75)], .014, 1, 5, smooth=False) for k in (-1, 1)]
        for i in range(2): cabinet(1.05, .78, .8, (q * 6.02, .4 + i * .8, -1.95), (0, -q * .18, 0), 1)
    for x in (-2.3, 0, 2.3): cabinet(.74, .36, .42, (x, top + .2, zf - .38), (-.62, math.pi, 0), 1)
    # A mixing case, a megaphone and flight cases for the crew.
    for x, z, w, h, yaw in ((-5.7, .55, 1.15, .72, .3), (5.75, 1.5, 1.0, .6, -.35)):
        with made() as g:
            box(blk, (w, h, .7), (0, h / 2 + .1, 0), r=.015); [box(al, (w + .02, .035, .72), (0, y, 0), r=.008) for y in (.12, h * .62, h + .09)]; [box(al, (.035, h, .035), (a * w / 2, h / 2 + .1, b * .35), r=.008) for a in (-1, 1) for b in (-1, 1)]; [box(ss, (.12, .1, .02), (a * w * .28, h * .62, .362), r=.01) for a in (-1, 1)]; [rod(rub, .06, .05, (a * w * .38, .06, b * .26), (0, 0, math.pi / 2), 14) for a in (-1, 1) for b in (-1, 1)]
        group(g.objs, (x, 0, z), (0, yaw, 0))
    model('Megaphone_01', (-5.65, .83, .5), (0, .9, 0), size=.62, keep=.5); model('binder_notebook', (5.7, .71, 1.5), (0, -.5, 0), size=.5, keep=.4)
    tube(rub, [(-5.3, .03, .8), (-4.9, .03, 2.0), (-3.9, .03, 2.5), (-3.2, .03, 2.2)], .022, 10, 5)
    # Steel barriers keep the front of the stage clear.
    for i in range(4):
        x = -3.3 + i * 2.2; z = -1.98
        tube(ss, rrect(x, z, 2.06, .86, .14), .028, 1, 8, smooth=False, cyclic=True); [tube(ss, [(x - .92 + k * .165, .16, z), (x - .92 + k * .165, .96, z)], .011, 1, 5, smooth=False) for k in range(12)]; [box(ss, (.05, .03, .5), (x + k * .8, .02, z), r=.008) for k in (-1, 1)]
    # A microphone stand.
    x, z = -.55, -3.0; lathe(d, [(0, .04), (.16, .03), (.17, 0), (0, 0)], (x, top, z), seg=28); tube(ss, [(x, top, z), (x, top + 1.12, z)], .016, 1, 8, smooth=False); lathe(d, [(0, -.12), (.022, -.12), (.03, .05), (.045, .07), (.045, .11), (0, .14)], (x, top + 1.2, z + .04), (.5, 0, 0), 18)
    # The people. Two on stage, some at the front, and a few near us. `yaw` 0 looks at the visitor.
    P = math.pi
    cast = [
        # On stage.
        ('Female_Adult_04', 'f_claphands_01', ('clap', 0), (1.1, top, -3.3), -.25, 1.98), ('Male_Adult_07', 'm_cheer_03', ('up', 0), (-1.5, top, -3.35), .25, 2.1),
        # At the front of the stage, looking up at it.
        ('Male_Adult_01', 'm_cheer_01', ('up', 0), (-3.7, 0, -.55), P + .45, 2.1), ('Female_Adult_13', 'f_cheer_03', ('up', 0), (.1, 0, -.75), P + .1, 1.98), ('Male_Adult_13', 'm_claphands_02', ('clap', 0), (3.5, 0, -.45), P - .5, 2.12),
        # Nearer to us: two celebrate together, two face the visitor.
        ('Male_Adult_10', 'm_cheer_04', ('up', 0), (-2.05, 0, 1.35), P * .8, 2.1), ('Female_Adult_01', 'f_cheer_01', ('up', 0), (-.75, 0, 1.75), -P * .62, 1.98), ('Male_Adult_16', 'm_claphands_01', ('clap', 1), (2.1, 0, 1.55), -.35, 2.1), ('Female_Adult_07', 'f_cheer_02', ('up', 0), (3.5, 0, 1.85), -.75, 1.95),
    ]
    old = kit.PART
    for i, (who, move, frame, at, yaw, h) in enumerate(cast): kit.PART = f'person{i}'; PIVOT[kit.PART] = at; person(who, move, frame, at, yaw, h, keep=.45, part=kit.PART)
    kit.PART = old
    studio(.62, .8, 1.1, sky=.045); area((0, 3.4, -4.6), (0, 2.4, 2), 5.5, 420, '#bfe2ee', True, .55)
    for i, x in enumerate((-4, -2, 0, 2, 4)): spot((x, H - .6, -2.7), (x * .75, .6, .9), 420, '#8fdcf5' if i % 2 else '#ffdf9e', 46, .5, .12, True)
def rrect(x, z, w, h, r):
    return [(x + a, .56 + b, z) for a, b in rounded(w, h, r, 4)]
