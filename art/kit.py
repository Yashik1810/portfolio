"""Shared tools for building, lighting and baking the exhibits. Everything is placed in a stop's own axes: x right, y up, z toward the visitor."""
import bpy, bmesh, math, json, os, random, time
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.environ.get('ART_WORK') or os.path.dirname(HERE)
MODELS = ROOT + '/assets/models'; TEX = HERE + '/tex'; OUT = ROOT + '/art-out'
ROUTE = json.load(open(HERE + '/route.json')); FEET = json.load(open(TEX + '/pcb.json'))
C = bpy.context; D = bpy.data
rnd = random.Random(5)
def S(p): return Vector((p[0], -p[2], p[1]))
FLIP = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
def turn3(r):  # site euler XYZ to a Blender matrix
    m = (Matrix.Rotation(r[0], 3, 'X') @ Matrix.Rotation(r[1], 3, 'Y') @ Matrix.Rotation(r[2], 3, 'Z')); return FLIP @ m @ FLIP.transposed()

def reset(name):
    global STOP, PART, PAUSES
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils; addon_utils.enable('cycles')
    STOP = name; PART = 'set'; PIVOT.clear(); PAUSES = PAUSE_OF.get(name, [name])
    sc = C.scene; sc.render.engine = 'CYCLES'
    p = C.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    sc.cycles.device = 'GPU'; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False; sc.cycles.sample_clamp_indirect = 4
    sc.view_settings.view_transform = 'Khronos PBR Neutral'
    MATS.clear()
MATS = {}
PIVOT = {}
PAUSE_OF = {'career': ['career', 'careerNow'], 'network': ['lifi', 'wifi'], 'api': ['gate', 'through'], 'queue': ['waiting', 'slot'], 'worker': ['chamber'], 'database': ['vault']}
def where(pause):
    """Where the cart rests at a pause, in the hall."""
    return ROUTE['rests'][pause]
# ---------- materials
def nodes(name):
    m = D.materials.new(name); m.use_nodes = True; t = m.node_tree; return m, t, t.nodes['Principled BSDF']
def srgb(h):
    if not isinstance(h, str): return (*h, 1)
    v = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]; return (*[c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v], 1)
def N(t, kind, **kw):
    n = t.nodes.new(kind)
    for k, v in kw.items():
        if k == 'inp':
            for a, b in v.items(): n.inputs[a].default_value = b
        else: setattr(n, k, v)
    return n
def noise(t, scale, detail=4, rough=.6, stretch=None):
    c = N(t, 'ShaderNodeNewGeometry').outputs['Position']
    if stretch: mp = N(t, 'ShaderNodeMapping', inp={'Scale': stretch}); t.links.new(c, mp.inputs[0]); c = mp.outputs[0]
    n = N(t, 'ShaderNodeTexNoise', inp={'Scale': scale, 'Detail': detail, 'Roughness': rough}); t.links.new(c, n.inputs['Vector']); return n.outputs['Fac']
def ramp(t, fac, a, b, lo=.35, hi=.65):
    r = N(t, 'ShaderNodeMapRange', inp={'From Min': lo, 'From Max': hi, 'To Min': a, 'To Max': b}); t.links.new(fac, r.inputs[0]); return r.outputs[0]
def mixc(t, fac, a, b):
    m = N(t, 'ShaderNodeMix', data_type='RGBA'); 
    for v, i in ((fac, 0), (a, 6), (b, 7)):
        if isinstance(v, (tuple, float, int)): m.inputs[i].default_value = v
        else: t.links.new(v, m.inputs[i])
    return m.outputs[2]
def edges(t, radius, lo=.02, hi=.12):
    """How close a point is to a worn edge."""
    b = N(t, 'ShaderNodeBevel', samples=4, inp={'Radius': radius}); g = N(t, 'ShaderNodeNewGeometry')
    d = N(t, 'ShaderNodeVectorMath', operation='DOT_PRODUCT'); t.links.new(b.outputs[0], d.inputs[0]); t.links.new(g.outputs['Normal'], d.inputs[1])
    r = N(t, 'ShaderNodeMapRange', inp={'From Min': 1 - lo * .1, 'From Max': 1 - hi, 'To Min': 0, 'To Max': 1}); t.links.new(d.outputs['Value'], r.inputs[0]); return r.outputs[0]
def bump(t, b, fac, strength, dist=.01):
    n = N(t, 'ShaderNodeBump', inp={'Strength': strength, 'Distance': dist}); t.links.new(fac, n.inputs['Height']); t.links.new(n.outputs[0], b.inputs['Normal'])
def paint(color, rough=.45, wear=.5, under='#8d9396', dirt=.35, coat=0):
    """Powder coat over metal. Edges are rubbed through, and corners hold a little dust."""
    k = ('paint', color, rough, wear, under, dirt, coat)
    if k in MATS: return MATS[k]
    m, t, b = nodes('paint'); L = t.links; c = srgb(color); dark = tuple(v * .62 for v in c[:3]) + (1,)
    col = mixc(t, ramp(t, noise(t, 1.3, 6), 0, dirt), c, dark)
    if wear:
        e = edges(t, .035); n = noise(t, 9, 8, .75); mul = N(t, 'ShaderNodeMath', operation='MULTIPLY'); L.new(e, mul.inputs[0]); L.new(ramp(t, n, 0, 1, .62 - wear * .2, .7 - wear * .14), mul.inputs[1])
        col = mixc(t, mul.outputs[0], col, srgb(under)); L.new(mul.outputs[0], b.inputs['Metallic'])
    L.new(col, b.inputs['Base Color']); L.new(ramp(t, noise(t, 5, 7, .7), rough - .1, rough + .14), b.inputs['Roughness']); bump(t, b, noise(t, 60, 2), .06)
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; MATS[k] = m; return m
def metal(color='#b9bec2', rough=.3, brushed=None, dirt=.25):
    k = ('metal', color, rough, brushed, dirt)
    if k in MATS: return MATS[k]
    m, t, b = nodes('metal'); L = t.links; b.inputs['Metallic'].default_value = 1; c = srgb(color)
    L.new(mixc(t, ramp(t, noise(t, 2.2, 7, .7), 0, dirt), c, tuple(v * .45 for v in c[:3]) + (1,)), b.inputs['Base Color'])
    f = noise(t, 26, 3, .6, brushed) if brushed else noise(t, 7, 7, .7)
    L.new(ramp(t, f, rough - .1, rough + .13), b.inputs['Roughness'])
    if brushed: bump(t, b, f, .12)
    MATS[k] = m; return m
def plain(color, rough=.5, metallic=0, coat=0, sheen=0, spec=.5):
    k = ('plain', color, rough, metallic, coat, sheen, spec)
    if k in MATS: return MATS[k]
    m, t, b = nodes('plain'); c = srgb(color)
    t.links.new(mixc(t, ramp(t, noise(t, 3, 6), 0, .3), c, tuple(v * .7 for v in c[:3]) + (1,)), b.inputs['Base Color']); t.links.new(ramp(t, noise(t, 8, 6), max(.04, rough - .07), rough + .1), b.inputs['Roughness'])
    b.inputs['Metallic'].default_value = metallic; b.inputs['Coat Weight'].default_value = coat; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Specular IOR Level'].default_value = spec; MATS[k] = m; return m
def foliage(color):
    """Model railway flock: coarse crumbs, dark in the gaps and pale at the tips."""
    k = ('foliage', color)
    if k in MATS: return MATS[k]
    m, t, b = nodes('foliage'); L = t.links; c = srgb(color)[:3]; crumbs = noise(t, 46, 3, .7); L.new(mixc(t, ramp(t, crumbs, 0, 1, .36, .64), tuple(v * .3 for v in c) + (1,), tuple(min(1, v * 1.7 + .02) for v in c) + (1,)), b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = .15; bump(t, b, crumbs, 1, .02); MATS[k] = m; return m
def glowing(color, power=4):
    k = ('glow', color, power)
    if k in MATS: return MATS[k]
    m, t, b = nodes('glow'); b.inputs['Base Color'].default_value = srgb(color); b.inputs['Emission Color'].default_value = srgb(color); b.inputs['Emission Strength'].default_value = power; MATS[k] = m; return m
def glass(tint='#dfeff2', rough=.03):
    k = ('glass', tint, rough)
    if k in MATS: return MATS[k]
    m, t, b = nodes('glass'); b.inputs['Base Color'].default_value = srgb(tint); b.inputs['Roughness'].default_value = rough; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.25; MATS[k] = m; return m
def scanned(tid, scale=.5, tint=None, rough=1, turn=0, metallic=None, bumpy=.4):
    """A photographed surface, projected from three sides."""
    k = ('scan', tid, scale, tint, rough, turn)
    if k in MATS: return MATS[k]
    m, t, b = nodes(tid); L = t.links; d = f'{ROOT}/assets/surfaces/{tid}/'; mp = N(t, 'ShaderNodeMapping', inp={'Scale': (scale,)*3, 'Rotation': (turn, turn, turn)}); L.new(N(t, 'ShaderNodeNewGeometry').outputs['Position'], mp.inputs[0])
    def img(part, data=True):
        f = [x for x in os.listdir(d) if part in x]
        if not f: return None
        n = N(t, 'ShaderNodeTexImage', projection='BOX', projection_blend=.15); n.image = D.images.load(d + f[0], check_existing=True)
        if data: n.image.colorspace_settings.name = 'Non-Color'
        L.new(mp.outputs[0], n.inputs[0]); return n.outputs[0]
    col = img('diff', False) or img('col', False)
    if not col: b.inputs['Base Color'].default_value = srgb(tint or '#999999'); col = N(t, 'ShaderNodeRGB').outputs[0]; col.default_value = srgb(tint or '#999999'); tint = None
    if tint: mm = N(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mm.inputs[0].default_value = 1; L.new(col, mm.inputs[6]); mm.inputs[7].default_value = srgb(tint); col = mm.outputs[2]
    L.new(col, b.inputs['Base Color']); r = img('rough')
    if r: mu = N(t, 'ShaderNodeMath', operation='MULTIPLY'); mu.inputs[1].default_value = rough; L.new(r, mu.inputs[0]); L.new(mu.outputs[0], b.inputs['Roughness'])
    h = img('disp') or r
    if h: bump(t, b, h, bumpy, .03)
    if metallic is not None: b.inputs['Metallic'].default_value = metallic
    MATS[k] = m; return m
def picture(path, rough=.5, emit=0, name='picture', alpha=False):
    """An image that uses the mesh's own UVs."""
    m, t, b = nodes(name); n = N(t, 'ShaderNodeTexImage'); n.image = D.images.load(path, check_existing=True); t.links.new(n.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if emit: t.links.new(n.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if alpha: t.links.new(n.outputs[1], b.inputs['Alpha'])
    return m
def pcb(mask='#0d3b2a', copper=None, size=16., shift=(0, 0)):
    k = ('pcb', mask, size, shift)
    if k in MATS: return MATS[k]
    m, t, b = nodes('pcb'); L = t.links; c = srgb(mask); mp = N(t, 'ShaderNodeMapping', inp={'Scale': (1/size,)*3, 'Location': (*shift, 0)}); L.new(N(t, 'ShaderNodeNewGeometry').outputs['Position'], mp.inputs[0])
    im = N(t, 'ShaderNodeTexImage', interpolation='Cubic'); im.image = D.images.load(TEX + '/pcb.png', check_existing=True); im.image.colorspace_settings.name = 'Non-Color'; L.new(mp.outputs[0], im.inputs[0])
    s = N(t, 'ShaderNodeSeparateColor'); L.new(im.outputs[0], s.inputs[0]); cu, au, ink = s.outputs
    lift = tuple(min(1, v * 1.75 + .012) for v in c[:3]) + (1,); low = tuple(v * .5 for v in c[:3]) + (1,)
    col = mixc(t, cu, low, lift); col = mixc(t, ramp(t, noise(t, .7, 5), 0, .3), col, tuple(v * .5 for v in c[:3]) + (1,)); col = mixc(t, ink, col, srgb('#dfe3df')); col = mixc(t, au, col, srgb('#d9a55a'))
    L.new(col, b.inputs['Base Color']); L.new(au, b.inputs['Metallic']); L.new(ramp(t, noise(t, 6, 6), .24, .42), b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = .3; b.inputs['Coat Roughness'].default_value = .2; bump(t, b, cu, .35, .02)
    MATS[k] = m; return m
# ---------- shapes
def finish(o, mat, at=(0, 0, 0), rot=(0, 0, 0), part=None, smooth=True):
    o.data.materials.clear(); o.data.materials.append(mat); o.data.transform(turn3(rot).to_4x4()); o.data.transform(Matrix.Translation(S(at)))
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    o['part'] = part or PART; return o
def obj(bm, name='m'):
    me = D.meshes.new(name); bm.to_mesh(me); bm.free(); o = D.objects.new(name, me); C.collection.objects.link(o); return o
def sharpen(o, angle=.6):
    o.data.set_sharp_from_angle(angle=angle); return o
def box(mat, size, at=(0, 0, 0), rot=(0, 0, 0), r=.03, seg=2, part=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(size[0], size[2], size[1]), verts=bm.verts); r = min(r, min(size) * .49)
    if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    o = finish(obj(bm), mat, at, rot, part)
    if r > 0: w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    else: sharpen(o)
    return o
def lathe(mat, pts, at=(0, 0, 0), rot=(0, 0, 0), seg=40, part=None, sharp=.6):
    """Spins a profile of (radius, height) points."""
    bm = bmesh.new(); rings = []
    for r, y in pts: rings.append([bm.verts.new((0, 0, y))] if r < 1e-5 else [bm.verts.new((r * math.cos(a), r * math.sin(a), y)) for a in [i * math.tau / seg for i in range(seg)]])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg; q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; q = [v for n, v in enumerate(q) if v not in q[:n]]
            if len(q) > 2: bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return sharpen(finish(obj(bm), mat, at, rot, part), sharp)
def rod(mat, r, h, at=(0, 0, 0), rot=(0, 0, 0), seg=24, top=None, bev=None, part=None):
    top = r if top is None else top; b = min(r, h) * .12 if bev is None else bev; pts = [(0, -h/2), (r - b, -h/2), (r, -h/2 + b), (top, h/2 - b), (top - b, h/2), (0, h/2)]; return lathe(mat, pts, at, rot, seg, part)
def ring(mat, R, r, at=(0, 0, 0), rot=(0, 0, 0), seg=48, sides=10, part=None):
    pts = [(R + r * math.cos(a), r * math.sin(a)) for a in [i * math.tau / sides for i in range(sides + 1)]]; return lathe(mat, pts, at, rot, seg, part, 3)
def tube(mat, pts, r, res=6, sides=5, part=None, smooth=True, cyclic=False):
    cu = D.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = sides - 3 if sides > 3 else 0; cu.resolution_u = res; cu.use_fill_caps = True; s = cu.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*S(q), 1)
    if smooth: s.order_u = min(4, len(pts)); s.use_endpoint_u = True
    s.use_cyclic_u = cyclic; o = D.objects.new('t', cu); C.collection.objects.link(o); return tomesh(o, mat, part)
def tomesh(o, mat, part=None, rot=(0, 0, 0), at=(0, 0, 0)):
    me = D.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); n = D.objects.new('m', me); C.collection.objects.link(n); D.objects.remove(o); return finish(n, mat, at, rot, part)
def slab(mat, outline, depth, at=(0, 0, 0), rot=(0, 0, 0), r=.02, holes=(), part=None):
    """Pushes a flat outline, drawn as (x, y), through `depth` along z."""
    cu = D.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth / 2 - r; cu.bevel_depth = r; cu.bevel_resolution = 1; cu.offset = -r
    for pts in (outline, *holes):
        s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    o = D.objects.new('s', cu); C.collection.objects.link(o); n = tomesh(o, mat, part); n.data.transform(turn3((0, 0, 0)).to_4x4())
    n.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); n.data.transform(turn3(rot).to_4x4()); n.data.transform(Matrix.Translation(S(at))); return sharpen(n)
FONT = {}
LAST = []
def text(mat, words, size, at, rot=(0, 0, 0), depth=.004, align='CENTER', part=None, font='/System/Library/Fonts/Supplemental/Arial Bold.ttf'):
    f = FONT.get(font) if FONT.get(font) in D.fonts.values() else D.fonts.load(font, check_existing=True); cu = D.curves.new('x', 'FONT'); cu.body = words; cu.size = size; cu.font = f; cu.extrude = depth; cu.align_x = align; cu.align_y = 'CENTER'; cu.resolution_u = 2; o = D.objects.new('x', cu); C.collection.objects.link(o); n = tomesh(o, mat, part)
    n.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); n.data.transform(turn3(rot).to_4x4()); n.data.transform(Matrix.Translation(S(at))); return n
def screen(name, w, h, at, rot=(0, 0, 0), mat=None):
    """A flat panel with tidy UVs, kept as its own part so the site can light it."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); v = [bm.verts.new((x * w / 2, 0, y * h / 2)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new(v)
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
    return finish(obj(bm), mat or glowing('#8fb7c8', 1), at, rot, '@' + name, False)
def photo(pic, w, h, at, rot=(0, 0, 0), rough=.6, emit=0, part=None, round_=0):
    """A printed picture. With `round_`, its corners are rounded."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); r = round_; pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)] if not r else [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, o in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [(o + k / 6) * math.pi / 2 for k in range(7)]]
    f = bm.faces.new([bm.verts.new((x, 0, y)) for x, y in pts])
    for l in f.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.z / h + .5)
    if f.normal.y > 0 or f.calc_center_median() and (f.normal_update() or f.normal.y > 0): f.normal_flip()
    return finish(obj(bm), picture(f'{TEX}/{pic}.png', rough, emit, name=pic.replace('/', '-')), at, rot, part, False)
def rounded(w, h, r, n=7):
    return [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, o in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [(o + k / n) * math.pi / 2 for k in range(n + 1)]]
def group(objs, at=(0, 0, 0), rot=(0, 0, 0), scale=1):
    for o in objs: o.data.transform(Matrix.Scale(scale, 4)); o.data.transform(turn3(rot).to_4x4()); o.data.transform(Matrix.Translation(S(at)))
    return objs
class made:
    """Collects what is built inside the block, so it can be moved as one."""
    def __enter__(s): s.old = set(D.objects); s.objs = []; return s
    def __exit__(s, *a): s.objs = [o for o in D.objects if o not in s.old and o.type == 'MESH']
def model(mid, at=(0, 0, 0), rot=(0, 0, 0), scale=1, keep=1, only=None, part=None, size=None, sit=True, tint=None):
    """A photographed or scanned object from the Poly Haven library."""
    old = set(D.objects); bpy.ops.import_scene.gltf(filepath=f'{MODELS}/{mid}/{mid}.gltf'); new = [o for o in D.objects if o not in old]; out = []; C.view_layer.update()
    for o in new:
        if o.type != 'MESH' or (only and not any(k in o.name for k in only)): continue
        if o.data.users > 1: o.data = o.data.copy()
        o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); out.append(o)
        if keep < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = keep; d.use_collapse_triangulate = True
        o['part'] = part or PART
    for o in new:
        if o not in out: D.objects.remove(o)
    C.view_layer.update(); pts = np.array([o.matrix_world @ v.co for o in out for v in o.data.vertices]); lo, hi = pts.min(0), pts.max(0)
    if size: scale = size / (hi - lo).max()
    mv = Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])) if sit else Matrix()
    for o in out: o.data.transform(mv)
    LAST[:] = out; group(out, at, rot, scale); print('model', mid, 'size', [round(float(v) * scale, 2) for v in (hi - lo)[[0, 2, 1]]], 'faces', sum(len(o.data.polygons) for o in out), flush=True); return out
# ---------- board parts
def screw(at, r=.09, mat=None, rot=(0, 0, 0)):
    m = mat or metal('#c9ccce', .25); rod(m, r, r * .7, at, rot, 20, r * .86); k = plain('#0b0d0f', .8)
    for a in (0, math.pi / 2):
        o = box(k, (r * 1.15, r * .1, r * .22), (0, r * .36, 0), (0, a + .4, 0), 0); group([o], at, rot)
def chip(x, z, w, d, h=.2, y=0, words=None, legs=11, sides=4, turn=0):
    b = plain('#15171a', .62); s = metal('#c4c8ca', .32); iw, idp = w - .52 * w / 1.62, d - .52 * w / 1.62
    with made() as g:
        box(b, (iw, h, idp if sides == 4 else d * .56), (0, h / 2 + .045, 0), r=.02, seg=1)
        for i in range(legs):
            p = (i - (legs - 1) / 2) * (.125 if sides == 4 else w * .88 / legs); hw = .07
            for q in (1, -1):
                e = (idp if sides == 4 else d * .56) / 2; box(s, (hw, .022, .11), (p, h * .55, q * (e + .04)), r=0); box(s, (hw, h * .55, .022), (p, h * .28, q * (e + .09)), r=0); box(s, (hw, .022, .1), (p, .018, q * (e + .14)), r=0)
                if sides == 4: e = iw / 2; box(s, (.11, .022, hw), (q * (e + .04), h * .55, p), r=0); box(s, (.022, h * .55, hw), (q * (e + .09), h * .28, p), r=0); box(s, (.1, .022, hw), (q * (e + .14), .018, p), r=0)
        rod(plain('#0c0d0f', .4), .045, .012, (-iw * .38, h + .044, iw * .1 - (idp if sides == 4 else d * .56) * .3), seg=16, bev=0)
        if words: text(plain('#8b9094', .7), words, .13 if sides == 4 else .1, (0, h + .048, 0), (-math.pi / 2, 0, 0), .001)
    return group(g.objs, (x, y, z), (0, turn, 0))
def smd(x, z, w, d, kind, y=0):
    s = metal('#c9cccd', .35); body = plain('#141518', .5) if kind else plain('#9a7a52', .55)
    with made() as g:
        box(body, (.36, .13 if kind else .19, .21), (0, .1, 0), r=.012, seg=1)
        for q in (1, -1): box(s, (.09, .135 if kind else .2, .22), (q * .19, .1, 0), r=.015, seg=1)
        if kind: text(plain('#c9cdd0', .6), rnd.choice(['103', '472', '220', '101']), .12, (0, .168, 0), (-math.pi / 2, 0, 0), .001)
    return group(g.objs, (x, y, z))
def capacitor(x, z, h=1.1, r=.34, y=0, sleeve='#16202b', words='470uF 35V'):
    al = metal('#c6cacc', .28); sl = plain(sleeve, .32, coat=.4)
    with made() as g:
        rod(plain('#0d0e10', .7), r * 1.05, .1, (0, .05, 0), seg=32)
        lathe(sl, [(r * .97, .1), (r, .13), (r, .2), (r * .93, .25), (r * .93, .28), (r, .33), (r, h - .04), (r * .96, h), (r * .82, h + .005)], seg=40)
        lathe(al, [(r * .84, h - .004), (0, h - .012)], seg=40)
        for a in (0, math.pi / 3, 2 * math.pi / 3): box(plain('#5b6063', .5, 1), (r * 1.2, .006, .018), (0, h - .008, 0), (0, a, 0), 0)
        st = lathe(plain('#b9c4c9', .4), [(r * 1.004, .36), (r * 1.004, h - .06)], seg=40); bm = bmesh.new(); bm.from_mesh(st.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not -.5 < math.atan2(f.calc_center_median().x, -f.calc_center_median().y) - .9 < .4], context='FACES'); bm.to_mesh(st.data); bm.free()
    return group(g.objs, (x, y, z), (0, rnd.random() * 1.2 - .6, 0))
def coil(x, z, y=0, s=1):
    cu = metal('#b5662f', .25)
    with made() as g:
        box(plain('#26292c', .8), (1.15, .14, 1.15), (0, .07, 0), r=.05); lathe(plain('#33373b', .75), [(0, .14), (.34, .14), (.34, .95), (.52, .97), (.52, 1.08), (.48, 1.12), (0, 1.12)], seg=36); lathe(plain('#33373b', .75), [(.52, .14), (.52, .25), (.34, .27)], seg=36)
        n = 9; tube(cu, [(math.cos(i * math.tau / 14) * (.42 + .02 * (i % 2)), .3 + i / 14 * .066, math.sin(i * math.tau / 14) * (.42 + .02 * (i % 2))) for i in range(14 * n)], .034, 2, 5, smooth=False)
    return group(g.objs, (x, y, z), (0, 0, 0), s)
def heatsink(x, z, w=1.9, d=1.5, h=1.1, y=0, color='#20262b', rot=0):
    m = metal(color, .38, (1, 1, 14)) if color[1] > '7' else plain(color, .4, .85)
    with made() as g:
        box(m, (w, .2, d), (0, .12, 0), r=.02)
        n = round(w / .155)
        for i in range(n): box(m, (.045, h, d - .03), (-w / 2 + .05 + i * (w - .1) / (n - 1), .2 + h / 2, 0), r=.012, seg=1)
        for a in (-1, 1): screw((a * (w / 2 - .17), .24, 0), .07)
    return group(g.objs, (x, y, z), (0, rot, 0))
def standoff(x, z, h, r=.24, y=0):
    brass = metal('#c89a4f', .24); pts = [(r, 0), (r, h)]; lathe(brass, [(0, 0), (r * .92, 0), (r, .05), (r, h - .05), (r * .92, h), (0, h)], (x, y - h, z), (0, 0, 0), 6, sharp=.3)
def board(mask, blocked=(), shift=None, bare=False):
    """The stop's circuit board: a thick slab on brass standoffs, with parts mounted on its printed pads."""
    st = ROUTE['stations'][STOP]; w, d = st['size']; t = .3; shift = shift if shift is not None else (rnd.random(), rnd.random())
    top = pcb(mask, shift=shift); bm = bmesh.new(); v = [bm.verts.new((x * w / 2, y * d / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; bm.faces.new(v); finish(obj(bm, 'top'), top, part='board', smooth=False)
    core = plain('#b8a261', .65); cu = metal('#b9713a', .35); m = plain(mask, .3)
    box(core, (w, t - .05, d), (0, -t / 2, 0), r=.004); 
    for y in (-.012, -t + .012): box(m, (w + .006, .022, d + .006), (0, y - .002, 0), r=.003, seg=1)
    for y in (-.1, -.2): box(cu, (w + .004, .012, d + .004), (0, y, 0), r=0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (w / 2 - .42), sz * (d / 2 - .42); standoff(x, z, 5.6, .27, -t); lathe(metal('#d9b06a', .3), [(.2, .012), (.36, .012), (.36, 0)], (x, 0, z)); screw((x, .09, z), .22, metal('#c9ccce', .22))
    # Parts stand on the printed pads that no exhibit or track covers.
    line = [local(p) for p in ROUTE['points']]; line = [(p[0], p[2]) for p in line if abs(p[0]) < w / 2 + 2 and abs(p[2]) < d / 2 + 2]
    def free(x, z, r): return all(abs(x - a) > r + bw or abs(z - b) > r + bd for a, b, bw, bd in blocked) and all((x - a) ** 2 + (z - b) ** 2 > (r + 1.05) ** 2 for a, b in line) and abs(x) < w / 2 - r - .15 and abs(z) < d / 2 - r - .15 and not (abs(x) > w / 2 - r - .8 and abs(z) > d / 2 - r - .8)
    if bare: return free
    for f in FEET:
        for ox in range(-2, 3):
            for oz in range(-2, 3):
                fx, fz = (f['x'] + f['w'] / 2) / 256, (f['y'] + f['h'] / 2) / 256; x = fx - shift[0] * 16 + ox * 16; by = (16 - fz) - shift[1] * 16 + oz * 16; z = -by; r = max(f['w'], f['h']) / 512
                if not free(x, z, r): continue
                k = f['kind']
                if k == 'qfp': chip(x, z, 1.62, 1.62, .2, words=rnd.choice(['STM32\nF407VG', 'ATSAM\nD51J', 'RP2350B', 'ESP32\nS3']))
                elif k == 'soic': chip(x, z, 1.25, .87, .17, words=rnd.choice(['W25Q64', '74HC595', 'LM358', 'TPS5430']), legs=8, sides=2)
                elif k == 'smd': smd(x, z, .5, .25, rnd.random() > .5)
                elif rnd.random() > .3:
                    for i in range(8): px = x - f['w'] / 512 + (18 + i * 58 + 22) / 256; box(plain('#131416', .6), (.21, .24, .24), (px, .12, z), r=.02, seg=1); box(metal('#d9a94e', .25), (.06, .85, .06), (px, .42, z), r=.01, seg=1)
    return free
def local(p, name=None):
    st = ROUTE['stations'][name or STOP]; a = -st['turn']; x, y, z = p[0] - st['at'][0], p[1] - st['at'][1], p[2] - st['at'][2]; return (x * math.cos(a) + z * math.sin(a), y, -x * math.sin(a) + z * math.cos(a))
GAUGE = .61
def rail_shape(): return [(-.075, 0), (.075, 0), (.075, .02), (.018, .035), (.018, .085), (.042, .095), (.042, .125), (.032, .132), (-.032, .132), (-.042, .125), (-.042, .095), (-.018, .085), (-.018, .035), (-.075, .02)]
def sweep(mat, pts, shape, part=None):
    """Runs a cross-section along a line, keeping it upright."""
    bm = bmesh.new(); rows = []; P = [Vector(p) for p in pts]
    for i, p in enumerate(P):
        f = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); side = f.cross(Vector((0, 1, 0))).normalized(); up = side.cross(f); rows.append([bm.verts.new(S(p + side * u + up * v)) for u, v in shape])
    n = len(shape)
    for a, b in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for r in (rows[0], rows[-1]): bm.faces.new(r)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return sharpen(finish(obj(bm), mat, part=part), .5)
def sleeper(p, yaw, tilt=0):
    base = plain('#8a8b86', .8); st = metal('#8a8f92', .35)
    with made() as g:
        box(base, (1.78, .13, .27), (0, -.065, 0), r=.02, seg=1)
        for q in (-GAUGE, GAUGE): box(st, (.3, .022, .2), (q, .011, 0), r=0); [box(st, (.05, .045, .13), (q + e * .085, .03, 0), r=0) for e in (-1, 1)]
    return group(g.objs, p, (tilt, yaw, 0))
def track(extra=0, ground=0., posts=True):
    """The stretch of line that crosses this stop."""
    w, d = ROUTE['stations'][STOP]['size']; pts = [local(p) for p in ROUTE['points']]; inside = [i for i, p in enumerate(pts) if abs(p[0]) < w / 2 + extra and abs(p[2]) < d / 2 + extra]; runs = [[inside[0]]]
    for i in inside[1:]: (runs[-1].append(i) if i == runs[-1][-1] + 1 else runs.append([i]))
    for run in runs: line([pts[i] for i in run], ground, posts, run[0])
def line(pts, ground=0., posts=True, start=0):
    P = [Vector(p) for p in pts]; drop = .72; sides = {-GAUGE: [], GAUGE: []}
    for i in range(0, len(P), 2):
        f = (P[min(i + 2, len(P) - 1)] - P[max(i - 2, 0)]).normalized(); s = f.cross(Vector((0, 1, 0))).normalized()
        for q in sides: sides[q].append(P[i] + s * q + Vector((0, -drop - .077, 0)))
    for q in sides: sweep(metal('#a7abad', .2, None, .35), sides[q], rail_shape(), '~rail')
    step = 4; far = 1e9; 
    for i in range(0, len(P)):
        if (i + start) % step: continue
        f = (P[min(i + 2, len(P) - 1)] - P[max(i - 2, 0)]).normalized(); yaw = math.atan2(f.x, f.z); y = P[i].y - drop - .099; sleeper((P[i].x, y, P[i].z), yaw, -math.asin(f.y)); h = y - .13 - ground
        if posts and h > .22 and (i + start) % 16 == 0:
            s = f.cross(Vector((0, 1, 0))).normalized(); box(plain('#1a1d20', .6), (1.5, .1, .24), (P[i].x, y - .17, P[i].z), (0, yaw, 0), r=.02, seg=1)
            for q in (-.55, .55): standoff(P[i].x + s.x * q, P[i].z + s.z * q, h - .08, .11, y - .21)
# ---------- light
def aim(o, at, to): o.location = S(at); o.rotation_euler = (S(to) - S(at)).to_track_quat('-Z', 'Y').to_euler()
def area(at, to, size, power, color='#ffffff', practical=False, ratio=1):
    l = D.lights.new('area', 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = size * ratio; l.energy = power; l.color = srgb(color)[:3]; o = D.objects.new('area', l); C.collection.objects.link(o); aim(o, at, to); o['practical'] = practical; o.visible_camera = False; return o
def spot(at, to, power, color='#ffffff', angle=60, soft=.3, r=.15, practical=False):
    l = D.lights.new('spot', 'SPOT'); l.spot_size = math.radians(angle); l.spot_blend = soft; l.energy = power; l.color = srgb(color)[:3]; l.shadow_soft_size = r; o = D.objects.new('spot', l); C.collection.objects.link(o); aim(o, at, to); o['practical'] = practical; return o
def bulb(at, power, color='#ffffff', r=.15, practical=False):
    l = D.lights.new('point', 'POINT'); l.energy = power; l.color = srgb(color)[:3]; l.shadow_soft_size = r; o = D.objects.new('point', l); C.collection.objects.link(o); o.location = S(at); o['practical'] = practical; return o
def studio(key=1, fill=1, rim=1, side=-1, warm='#fff0dc', cool='#8fc4e6', sky=.05):
    """The hall's house light: a warm soft box from the front, a cool one from behind, and a dim sky."""
    w, d = ROUTE['stations'][STOP]['size']
    area((side * 9, 13, 10), (0, 1.5, 0), 6, 4600 * key, warm); area((-side * 9, 8, -9), (0, 2, 0), 5, 2300 * rim, cool); area((-side * 11, 5, 12), (0, 2, 0), 8, 950 * fill, '#b9d4e4')
    wd = D.worlds.new('w'); C.scene.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = srgb('#46606f'); bg.inputs[1].default_value = sky * 4
# ---------- photograph
def cams(pause=None): 
    out = []
    for c in ROUTE['cams']:
        e = local(c['eye']); l = local(c['look']); dist = math.dist(e, (0, 2, 0))
        out.append((c, e, l, dist))
    return out
def shoot(pause, name=None, tall=False, w=1100, h=620, spp=48, eye=None, look=None, fov=None, shift=True):
    i = ROUTE['pauses'].index(pause) if pause else 0; c = [c for c in cams() if c[0]['p'] == i and c[0]['tall'] == tall][0]; cam = D.cameras.new('c'); o = D.objects.new('c', cam); C.collection.objects.link(o); aim(o, eye or c[1], look or c[2]); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(fov or c[0]['fov']); cam.shift_x = -.215 * w / h if shift and not tall and not eye else 0; cam.clip_end = 400
    if cam.shift_x: cam.shift_x = -.215 * w / max(w, h) * (max(w, h) / h if cam.sensor_fit == 'VERTICAL' else 1)
    sc = C.scene; sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.render.film_transparent = False; sc.render.filepath = f'{OUT}/{name or STOP}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('photo', sc.render.filepath, round(time.time() - t), 's', flush=True)
