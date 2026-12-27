from kit import *
import kit
def holder(x, z, h, y=2.02):
    """An optics post in its clamp."""
    d = plain('#17191c', .5, .3); st = metal('#b9bdc0', .2); box(d, (.5, .07, .34), (x, y + .035, z), r=.015); lathe(d, [(0, .07), (.13, .07), (.13, .62), (.12, .64), (0, .64)], (x, y, z), seg=28); rod(st, .065, h, (x, y + h / 2 + .06, z), seg=22); lathe(d, [(0, -.05), (.045, -.05), (.05, .05), (0, .05)], (x + .17, y + .5, z), (0, 0, math.pi / 2), 16)
    for q in (-1, 1): screw((x + q * .2, y + .085, z), .045)
def build():
    d = plain('#16181b', .42, .25); st = metal('#b9bdc0', .22); al = metal('#a9aeb2', .32); frame = paint('#39444b', .45, .35); wh = plain('#dfe1df', .38, coat=.25); rub = plain('#0d0f11', .85)
    board('#0c2f26', [(.4, -1.7, 4.4, 1.9), (3.2, -3.2, 1, .8)]); track(); TX, TZ = .35, -1.75; TY = 2.02
    # Optical table: a drilled black top on a welded frame.
    box(d, (8.2, .3, 3.5), (TX, TY - .15, TZ), r=.03, seg=3); hole = plain('#020303', .9)
    for i in range(30):
        for j in range(12): lathe(hole, [(0, 0), (.036, 0)], (TX - 3.92 + i * .27, TY + .0025, TZ - 1.5 + j * .27), seg=10)
    for x in (-3.7, 3.7):
        for z in (-1.35, 1.35): box(frame, (.3, TY - .36, .3), (TX + x, (TY - .3) / 2 + .02, TZ + z), r=.03); lathe(rub, [(0, 0), (.24, 0), (.24, .08), (.14, .13), (0, .13)], (TX + x, 0, TZ + z), seg=28)
        box(frame, (.2, .2, 2.5), (TX + x, .5, TZ), r=.02)
    for z in (-1.35, 1.35): box(frame, (7.2, .22, .2), (TX, TY - .42, TZ + z), r=.02); 
    box(frame, (7.2, .16, .16), (TX, .5, TZ - 1.35), r=.02); box(metal('#767c80', .4, (1, 14, 1)), (6.9, .05, 2.3), (TX, .62, TZ), r=.01)
    model('power_box_01', (2.3, .65, TZ), (0, .1, 0), size=1.35, keep=.4) if False else None
    model('metal_toolbox', (-1.9, .65, TZ + .2), (0, .25, 0), size=1.5, keep=.5); model('cardboard_box_01', (1.9, .65, TZ), (0, -.2, 0), size=1.35, keep=.5)
    # LiFi lamp: an LED array with a finned back, on a swing arm over the bench.
    LX, LZ, LY = 2.75, TZ + .35, 5.15
    box(frame, (.7, .14, .7), (LX + 1.15, TY + .07, TZ - 1.2), r=.03); rod(al, .12, 4.1, (LX + 1.15, TY + 2.1, TZ - 1.2), seg=28); [screw((LX + 1.15 + a * .25, TY + .15, TZ - 1.2 + b * .25), .06) for a in (-1, 1) for b in (-1, 1)]
    box(d, (.36, .34, .36), (LX + 1.15, LY + .86, TZ - 1.2), r=.05); tube(al, [(LX + 1.15, LY + .98, TZ - 1.2), (LX + .5, LY + 1.36, LZ - .7), (LX, LY + 1.36, LZ), (LX, LY + 1.2, LZ)], .085, 10, 8); rod(d, .1, .3, (LX, LY + 1.2, LZ), seg=24)
    lathe(d, [(0, .56), (.4, .56), (.5, .5), (.98, .2), (1.18, .02), (1.2, -.05), (1.14, -.06), (1.1, 0), (.4, .06)], (LX, LY, LZ), seg=56)
    # Its heat sink is a stack of round fins on a core, like a factory high-bay light.
    fin = metal('#7d868b', .34, None, .3); lathe(fin, [(.3, .5), (.3, 1.12), (0, 1.12)], (LX, LY, LZ), seg=40)
    for i in range(7): r = .66 - .02 * i; lathe(fin, [(.29, -.018), (r - .02, -.018), (r, 0), (r - .02, .018), (.29, .018)], (LX, LY + .58 + i * .085, LZ), seg=56)
    ring(al, 1.165, .035, (LX, LY - .05, LZ), seg=56); led = glowing('#ffe9bd', 26)
    lathe(plain('#d8d3c2', .3), [(0, .0), (1.1, -.0)], (LX, LY - .02, LZ), seg=48)
    for r, n in ((.18, 6), (.44, 12), (.72, 18), (.97, 24)):
        for i in range(n): a = i * math.tau / n; box(led, (.1, .02, .1), (LX + math.cos(a) * r, LY - .035, LZ + math.sin(a) * r), (0, -a, 0), r=.008, seg=1)
    tube(rub, [(LX + .1, LY + .6, LZ - .2), (LX + .4, LY + 1.3, LZ - .9), (LX + 1.05, LY + .9, TZ - 1.35), (LX + 1.05, 3.4, TZ - 1.33), (LX + 1.05, TY + .1, TZ - 1.4), (LX + .8, TY - .8, TZ - 1.8), (LX + .5, .1, TZ - 1.9)], .045, 10, 7)
    # Receiver: a lens in front of a photodiode, with its lead running to the scope.
    def lens(x, z, y, r):
        holder(x, z, y - TY - r + .02); ring(d, r, .055, (x, y, z), (math.pi / 2 - .5, 0, 0), 44, 12); lathe(kit.glass('#cfeaf0'), [(0, .07), (r * .6, .05), (r * .95, .0), (r * .6, -.05), (0, -.07)], (x, y, z), (math.pi / 2 - .5, 0, 0), 40, part='~glass')
    lens(2.55, TZ + .75, 3.0, .34); holder(2.6, TZ - .15, .7); box(d, (.44, .44, .3), (2.6, 2.95, TZ - .15), (-.5, 0, 0), r=.04); lathe(plain('#26323c', .1, coat=1), [(0, .02), (.12, .02), (.14, 0)], (2.6, 3.03, TZ + .02), (1.07, 0, 0), 28)
    tube(rub, [(2.6, 2.85, TZ - .32), (2.5, 2.6, TZ - .7), (2.1, TY + .06, TZ - .9), (1.5, TY + .05, TZ - .6), (1.05, TY + .3, TZ - .75)], .03, 10, 6)
    # Oscilloscope with two traces: one falls as the other rises.
    ox, oz = .55, TZ - .55; case = paint('#c6cbc9', .45, .2)
    box(case, (2.25, 1.45, .95), (ox, TY + .82, oz), r=.07, seg=3); box(d, (2.12, 1.32, .05), (ox, TY + .82, oz + .475), r=.03); screen('scope', 1.32, .95, (ox - .3, TY + .9, oz + .505), mat=picture(TEX + '/scope.png', .3, 2.5))
    for i in range(2):
        for j in range(3): lathe(plain('#caced0', .4), [(0, .1), (.075, .1), (.085, .07), (.09, 0)], (ox + .56 + i * .28, TY + 1.22 - j * .3, oz + .5), (math.pi / 2, 0, 0), 22)
    for i in range(4): lathe(metal('#d2b26a', .25), [(0, .02), (.035, .02), (.035, .12), (.062, .12), (.062, 0)], (ox - .85 + i * .3, TY + .27, oz + .5), (math.pi / 2, 0, 0), 18)
    for i in range(5): box(plain('#8b959a', .5), (.13, .07, .03), (ox + .52 + (i % 3) * .19, TY + .32 - (i // 3) * .1, oz + .505), r=.01, seg=1)
    tube(d, [(ox - .7, TY + 1.55, oz), (ox - .7, TY + 1.82, oz), (ox + .7, TY + 1.82, oz), (ox + .7, TY + 1.55, oz)], .05, 6, 7, smooth=False)
    for q in (-1, 1): box(rub, (.3, .1, .8), (ox + q * .85, TY + .05, oz), r=.02)
    # WiFi router.
    RX, RZ = -2.35, TZ + .1; Y = TY + .12
    box(wh, (2.5, .42, 1.6), (RX, Y + .21, RZ), r=.12, seg=5); box(d, (2.3, .05, 1.45), (RX, Y + .0, RZ), r=.02); box(plain('#1a1d20', .3, coat=.6), (2.2, .2, .03), (RX, Y + .2, RZ + .8), r=.02)
    for i in range(18): box(plain('#2b2f32', .7), (.035, .012, .8), (RX - .85 + i * .1, Y + .42, RZ - .05), r=0)
    for x in (-1.05, 1.05):
        for z in (-.6, .6): lathe(rub, [(0, -.12), (.11, -.12), (.12, 0)], (RX + x, Y, RZ + z), seg=20)
    for i, x in enumerate((-1.1, -.42, .42, 1.1)):
        lean = (x) * -.16
        rod(d, .1, .2, (RX + x, Y + .3, RZ - .86), (math.pi / 2, 0, 0), 24); lathe(d, [(0, -.08), (.09, -.08), (.09, .1), (0, .1)], (RX + x, Y + .34, RZ - .95), seg=22)
        with made() as g:
            ant = plain('#20272d', .42, coat=.2); slab(ant, [(-.075, .16), (.075, .16), (.12, .34)] + [(.12 * math.cos(t) * .92, 2.2 + .12 * math.sin(t)) for t in [k * math.pi / 8 for k in range(9)]] + [(-.12, .34)], .085, r=.03); lathe(ant, [(0, -.02), (.075, -.02), (.085, .02), (.075, .2), (0, .2)], seg=20)
            for k in range(3): box(d, (.17, .012, .09), (0, .42 + k * .05, 0), r=0)
        group(g.objs, (RX + x, Y + .32, RZ - .95), (-.05, 0, lean))
    for i in range(4): box(rub, (.24, .2, .1), (RX - .5 + i * .34, Y + .17, RZ - .78), r=.01, seg=1)
    tube(plain('#31658a', .5), [(RX - .5, Y + .17, RZ - .85), (RX - .5, Y + .1, RZ - 1.25), (RX - .2, TY + .06, RZ - 1.35), (RX + 1.2, TY + .05, RZ - 1.2), (ox - 1, TY + .1, oz - .55)], .04, 10, 7)
    # The device in the middle: a phone on a stand that listens to both.
    px, pz = -.35 - .55, TZ + 1.15; box(al, (.6, .05, .5), (px, TY + .03, pz), r=.02); box(al, (.1, .5, .05), (px, TY + .25, pz - .12), (-.25, 0, 0), r=.015)
    with made() as g: box(plain('#0b0d0f', .2, coat=.8), (.62, 1.22, .07), (0, .61, 0), r=.03, seg=4); box(plain('#030405', .08, coat=1), (.57, 1.16, .01), (0, .61, .036), r=.004, seg=1)
    group(g.objs, (px, TY + .07, pz - .02), (-.25, 0, 0))
    with made() as g: screen('phone', .55, 1.12, (0, .61, .044), mat=glowing('#4fb4cf', .7))
    group(g.objs, (px, TY + .07, pz - .02), (-.25, 0, 0))
    model('retro_multimeter', (1.75, TY, TZ + 1.2), (0, -.4, 0), size=.95, keep=.5); model('clipboard', (.25, TY, TZ + 1.25), (0, .3, 0), size=1.1, keep=.5)
    studio(1.05, 1.1, 1.1, sky=.05); spot((LX, LY - .1, LZ), (LX, 0, LZ), 620, '#ffdf9f', 95, .5, .5, True); bulb((RX, Y + 2.2, RZ + .4), 70, '#6fd0ee', .5, True); bulb((ox - .3, TY + .9, oz + 1.1), 14, '#7fd8d0', .3, True)
