"""The parts that fill the hall floor, and one server rack for its walls. Each stands at its own pivot."""
from kit import *
import kit
def build():
    gnd = plain('#14191d', .5); X = 0; sl = plain('#1a232b', .34, coat=.4)
    def start(n):
        nonlocal X
        kit.PART = n; X += 12; PIVOT[n] = (X, 0, 0); return X
    x = start('processor')
    with made() as g: chip(0, 0, 1.62, 1.62, .2, legs=11, words='YG-26\nCORE')
    group(g.objs, (x, 0, 0), (0, 0, 0), 2.35); lid = metal('#a4aaae', .3); box(lid, (2.05, .14, 2.05), (x, .56, 0), r=.05, seg=3)
    x = start('sink'); heatsink(x, 0, 3.6, 3.4, 2.4, color='#8f979c'); [box(metal('#a9aeb2', .3), (.12, .1, 3.7), (x + q * .95, 2.62, 0), r=.03) for q in (-1, 1)]
    x = start('caps')
    for a, b, h, r in ((-1.05, -.95, 3.1, .86), (1, -.75, 2.5, .86), (-.85, 1.1, 1.9, .7), (1, 1.15, 2.9, .78)): capacitor(x + a, b, h, r, sleeve=rnd.choice(['#16202b', '#22323c', '#101418']))
    x = start('memory'); pc = pcb('#0e2a24', size=6.); blk = plain('#0f1113', .55)
    for i in range(4):
        z = -1.4 + i * .92; box(blk, (4.3, .4, .4), (x, .2, z), r=.03); box(pc, (3.95, 1.7, .09), (x, 1.22, z), r=.006)
        for c in range(8): box(blk, (.38, .85, .07), (x - 1.65 + c * .47, 1.32, z + .08), r=.012, seg=1)
        for c in range(26): box(metal('#d9a94e', .3), (.09, .16, .012), (x - 1.85 + c * .148, .48, z + .05), r=0)
        for q in (-1, 1): box(plain('#b9bdbd', .5), (.16, 1.05, .34), (x + q * 2.08, .7, z), r=.04)
    x = start('fan'); fr = plain('#1b2024', .5); al = metal('#8f979c', .35); box(al, (3.5, 1.2, 3.5), (x, .6, 0), r=.03); [box(al, (.06, 1.1, 3.6), (x - 1.75 + i * .25, .6, 0), r=.01, seg=1) for i in range(15)]
    ring(fr, 1.62, .12, (x, 1.75, 0), seg=48); [box(fr, (3.6, .5, .3), (x, 1.5, q * 1.66), r=.05) for q in (-1, 1)]; [box(fr, (.3, .5, 3.6), (x + q * 1.66, 1.5, 0), r=.05) for q in (-1, 1)]; lathe(plain('#050607', .8), [(0, 0), (1.55, 0)], (x, 1.24, 0), seg=40)
    lathe(fr, [(.5, .0), (.5, .5), (.45, .56), (0, .56)], (x, 1.24, 0), seg=36)
    for i in range(9):
        with made() as g: box(plain('#2a3238', .45), (.62, .035, 1.05), (0, 1.5, .98), (0, .15, .5), r=.015, seg=1)
        group(g.objs, (x, 0, 0), (0, i * math.tau / 9, 0))
    for a in range(4): screw((x + (1.55 if a % 2 else -1.55), 1.8, 1.55 if a > 1 else -1.55), .11)
    x = start('coils')
    for q in (-1, 1): coil(x + q * 1.02, 0, 0, 1.65)
    x = start('small'); smd(x, 0, .5, .25, True); 
    with made() as g: smd(0, 0, .5, .25, False)
    group(g.objs, (x, 0, .9)); group([o for o in D.objects if o.get('part') == 'small'], (0, 0, 0)) 
    x = start('sleeper'); sleeper((x, 0, 0), 0)
    x = start('post'); standoff(x, 0, 1, .11, 1)
    x = start('rack'); fr = paint('#2a333a', .5, .2); st = metal('#767d82', .35); H = 14.
    box(fr, (7, H, 5.6), (x, H / 2, -2.9), r=.06); [box(fr, (.32, H, .3), (x + q * 3.34, H / 2, 0), r=.04) for q in (-1, 1)]; [box(fr, (7, .3, .3), (x, y, 0), r=.04) for y in (.15, H - .15)]
    y = .5; k = 0
    while y < H - .9:
        u = rnd.choice([.55, .55, 1.1, 1.1]); f = rnd.choice(['#1b2227', '#262f35', '#1f272d']); box(plain(f, .5, .4), (6.2, u - .05, .12), (x, y + u / 2, .0), r=.02, seg=1); [box(st, (.12, u - .12, .1), (x + q * 2.98, y + u / 2, .08), r=0) for q in (-1, 1)]
        if u > 1:
            n = 12
            for i in range(n): box(plain('#0f1316', .5), (.36, .9, .05), (x - 2.55 + i * .4, y + u / 2, .08), r=0); box(st, (.24, .05, .04), (x - 2.55 + i * .4, y + u / 2 + .34, .12), r=0); (box(plain('#d6f3fb', .4), (.05, .05, .02), (x - 2.42 + i * .4, y + u / 2 - .38, .11), r=0) if rnd.random() > .35 else None)
        else:
            for i in range(15): box(plain('#07090a', .8), (.12, .3, .02), (x - 2.5 + i * .26, y + u / 2, .065), r=0)
            for i in range(3): box(plain('#d6f3fb', .4), (.07, .07, .02), (x + 1.9 + i * .2, y + u / 2, .07), r=0)
        y += u; k += 1
    box(gnd, (500, .1, 60), (90, -.05, 0), r=0, part='~ground'); wd = D.worlds.new('w'); C.scene.world = wd; wd.use_nodes = True
