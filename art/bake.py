"""Bakes a finished exhibit: light goes into textures, and faces nobody can see are thrown away."""
from kit import *
import kit
from bpy_extras.mesh_utils import mesh_linked_uv_islands
def tick(label, t=[time.time()]): print(f'  {label}: {time.time() - t[0]:.0f}s', flush=True); t[0] = time.time()
def select(objs, active=None):
    C.view_layer.update()
    for o in list(C.view_layer.objects):
        if o: o.select_set(False)
    for o in objs: o.select_set(True)
    C.view_layer.objects.active = active or objs[0]
def flatten():
    """Applies modifiers, tidies UV names, and joins everything that is baked into one mesh."""
    dg = C.evaluated_depsgraph_get(); parts = []; groups = {'set': [], 'board': [], 'live': []}
    for o in [o for o in D.objects if o.type == 'MESH']:
        if o.modifiers: me = D.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        me = o.data; p = o.get('part', 'set')
        if me.uv_layers:
            while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
            me.uv_layers[0].name = 'UVMap'
        elif p[0] not in '@~': me.uv_layers.new(name='UVMap')
        for a in [a.name for a in me.attributes if a.name.startswith(('Color', 'Col', 'color'))]: me.attributes.remove(me.attributes[a])
        if p[0] in '@~': groups['live'].append(o); continue
        if p == 'board': groups['board'].append(o); continue
        if p not in parts: parts.append(p)
        at = me.attributes.new('part', 'INT', 'FACE'); at.data.foreach_set('value', [parts.index(p)] * len(me.polygons)); me.attributes.new('sharp', 'FLOAT', 'FACE').data.foreach_set('value', [o.get('sharp', 1)] * len(me.polygons)); groups['set'].append(o)
    for k in ('set', 'board'):
        if groups[k]: select(groups[k]); 
        if len(groups[k]) > 1: bpy.ops.object.join()
        groups[k] = C.view_layer.objects.active if groups[k] else None
    return groups, parts
def sight(me, moving, others, reach):
    """For each face, how large it can appear from the camera's path. Zero means it is never seen."""
    n = len(me.polygons); ctr = np.zeros(n * 3); nor = np.zeros(n * 3); me.polygons.foreach_get('center', ctr); me.polygons.foreach_get('normal', nor); ctr = ctr.reshape(-1, 3); nor = nor.reshape(-1, 3)
    near = []
    base = [c for c in cams()]; stopat = [ROUTE['pauses'].index(p) for p in kit.PAUSES]
    for c, e, l, d in base:
        gap = min(abs(c['p'] - p) for p in stopat)
        if gap < .01 or (gap < .55 and round(c['p'] * 20) % 2 == 0) or (d < reach and round(c['p'] * 20) % 5 == 0): near.append((S(e), 1 if gap < .3 else .55, S(l) - S(e), c['tall']))
    eyes = np.array([e for e, *_ in near]); weight = np.array([w for _, w, *_ in near]); score = np.zeros((n, len(near)), dtype=np.float32)
    for i, (e, w, look, tall) in enumerate(near):
        v = eyes[i] - ctr; dist = np.linalg.norm(v, axis=1); cos = (v * nor).sum(1) / dist; ahead = (-v @ np.array(look.normalized())) / dist; score[:, i] = np.where((cos > .01) & (ahead > .55), np.sqrt(np.clip(cos, .05, 1)) / dist * w, 0)
    vs = [v.co.copy() for v in me.vertices]; polys = [tuple(p.vertices) for p in me.polygons]
    for o in others: k = len(vs); vs += [v.co.copy() for v in o.data.vertices]; polys += [tuple(i + k for i in p.vertices) for p in o.data.polygons]
    tree = BVHTree.FromPolygons(vs, polys); order = np.argsort(-score, axis=1); best = np.zeros(n)
    for f in range(n):
        if moving[f]: best[f] = score[f].max() or .02; continue
        c = Vector(ctr[f]); nn = Vector(nor[f]) * .004; q = [vs[v] for v in polys[f]]; big = me.polygons[f].area > .02; pts = [c + nn] + [c.lerp(v, .82) + nn for v in q[:4]]; tries = 0
        # The middle of a large face is often covered while its rim still shows, as on a picture frame. Test the rim too.
        if big: pts += [c.lerp(v, .985) + nn for v in q] + [c.lerp(a.lerp(b, t), .985) + nn for a, b in zip(q, q[1:] + q[:1]) for t in (.25, .5, .75)]
        for i in order[f]:
            sc = score[f, i]
            if sc <= 0 or tries > (60 if big else 26): break
            tries += 1; e = near[i][0]
            for p in (pts if tries < 6 or big else pts[:1]):
                ray = e - p; L = ray.length; hit = tree.ray_cast(p, ray / L, L - .02)
                if hit[0] is None: best[f] = sc; break
            if best[f]: break
    return best
def unwrap(o, best):
    me = o.data; seen = best > 0
    # Faces beside a visible face stay too, so nothing opens up at the edges.
    vis = np.zeros(len(me.vertices), bool)
    for p in me.polygons:
        if seen[p.index]:
            for v in p.vertices: vis[v] = True
    low = best[seen].min() if seen.any() else .01; size = np.zeros(len(me.polygons)); me.polygons.foreach_get('area', size); first = seen.copy()
    for p in me.polygons:
        if not first[p.index] and size[p.index] < .05 and sum(vis[v] for v in p.vertices) >= 2: seen[p.index] = True; best[p.index] = low
    uv = me.uv_layers.new(name='bake'); me.uv_layers.active = uv; me.uv_layers['UVMap'].active_render = True
    select([o]); C.tool_settings.mesh_select_mode = (False, False, True); me.polygons.foreach_set('select', seen); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); tick('unwrap')
    me = o.data; data = me.uv_layers['bake'].data; co = np.zeros(len(data) * 2); data.foreach_get('uv', co); co = co.reshape(-1, 2); hidden = np.ones(len(data), bool)
    for p in me.polygons:
        if seen[p.index]: hidden[p.loop_start:p.loop_start + p.loop_total] = False
    co[hidden] = (-5, -5); data.foreach_set('uv', co.ravel()); islands = [i for i in mesh_linked_uv_islands(me) if seen[i[0]]]; cap = np.percentile(best[seen], 97); best = np.clip(best, cap * .16, cap); fine = np.ones(len(me.polygons)); me.attributes['sharp'].data.foreach_get('value', fine); best *= fine; a3 = np.zeros(len(me.polygons)); me.polygons.foreach_get('area', a3)
    nf = len(me.polygons); ls = np.zeros(nf, int); lt = np.zeros(nf, int); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt); face = np.repeat(np.arange(nf), lt); nxt = np.arange(len(co)) + 1; nxt[ls + lt - 1] = ls
    cross = co[:, 0] * co[nxt, 1] - co[nxt, 0] * co[:, 1]; fa = np.abs(np.bincount(face, cross, nf)) / 2; own = np.full(nf, -1)
    for i, isl in enumerate(islands): own[isl] = i
    k = len(islands); ok = own >= 0; A3 = np.bincount(own[ok], a3[ok], k); A2 = np.bincount(own[ok], fa[ok], k); den = np.bincount(own[ok], (best * a3)[ok], k) / np.maximum(A3, 1e-12); grow = np.minimum(den * np.sqrt(A3 / np.maximum(A2, 1e-14)), 1e4); lo = own[face]; m = lo >= 0; cnt = np.bincount(lo[m], minlength=k); mid = np.stack([np.bincount(lo[m], co[m, i], k) / cnt for i in (0, 1)], 1); co[m] = (co[m] - mid[lo[m]]) * grow[lo[m]][:, None] + mid[lo[m]]
    data.foreach_set('uv', co.ravel()); tick(f'{len(islands)} islands'); sel = [False] * len(me.polygons)
    me.polygons.foreach_set('select', seen); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='CARDINAL', scale=True, merge_overlap=False, margin_method='FRACTION', margin=.0011, shape_method='CONVEX' if len(islands) < 9000 else 'AABB'); bpy.ops.object.mode_set(mode='OBJECT'); tick('pack')
    me = o.data; u = np.zeros(len(me.loops) * 2); me.uv_layers['bake'].data.foreach_get('uv', u); u = u.reshape(-1, 2); used = 0
    for p in me.polygons:
        if seen[p.index]: q = u[p.loop_start:p.loop_start + p.loop_total]; used += abs((q[:, 0] * np.roll(q[:, 1], -1) - q[:, 1] * np.roll(q[:, 0], -1)).sum()) / 2
    print(f'  seen {seen.sum()} of {len(seen)} faces, texture used {used:.0%}', flush=True); return seen
def target(o, img):
    for s in o.material_slots:
        t = s.material.node_tree; n = t.nodes.get('BAKE') or t.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = img; 
        for x in t.nodes: x.select = False
        n.select = True; t.nodes.active = n
def lights(practical):
    """Base light and the exhibit's own lamps are baked apart, so the site can switch the lamps on."""
    for o in D.objects:
        if o.type == 'LIGHT': o.hide_render = bool(o.get('practical')) != practical
    if C.scene.world: C.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0 if practical else kit.SKY
    for m in D.materials:
        if m.use_nodes and (b := m.node_tree.nodes.get('Principled BSDF')):
            e = b.inputs['Emission Strength']; m['e'] = m.get('e', e.default_value); e.default_value = m['e'] if practical else 0
def denoise(img, size):
    sc = D.scenes.new('dn'); sc.render.resolution_x = sc.render.resolution_y = size; sc.render.resolution_percentage = 100; sc.use_nodes = True; t = sc.node_tree; t.nodes.clear(); i = t.nodes.new('CompositorNodeImage'); i.image = img; d = t.nodes.new('CompositorNodeDenoise'); c = t.nodes.new('CompositorNodeComposite'); t.links.new(i.outputs[0], d.inputs[0]); t.links.new(d.outputs[0], c.inputs[0])
    cam = D.objects.new('dc', D.cameras.new('dc')); sc.collection.objects.link(cam); sc.camera = cam; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; sc.render.filepath = f'{OUT}/dn.exr'; bpy.ops.render.render(scene='dn', write_still=True); D.scenes.remove(sc); r = D.images.load(f'{OUT}/dn.exr'); a = np.empty(size * size * 4, np.float32); r.pixels.foreach_get(a); D.images.remove(r); return a.reshape(size, size, 4)[:, :, :3]
def save(rgb, name):
    """Bright light is folded into 0 to 1 as c / (1 + c), and the site unfolds it."""
    h, w, _ = rgb.shape; c = np.maximum(rgb, 0); v = c / (1 + c); v = np.where(v <= .0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-8), 1 / 2.4) - .055); im = D.images.new(name, w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), np.float32); px[:, :, :3] = v; im.pixels.foreach_set(px.ravel()); im.filepath_raw = f'{OUT}/{name}.png'; im.file_format = 'PNG'; im.save(); D.images.remove(im)
def bake(o, name, size, spp):
    im = D.images.new(name, size, size, alpha=False, float_buffer=True); target(o, im); select([o]); sc = C.scene; sc.cycles.samples = spp; sc.cycles.use_denoising = False; sc.render.bake.margin = 8; sc.render.bake.margin_type = 'EXTEND'; sc.render.bake.view_from = 'ACTIVE_CAMERA'
    bpy.ops.object.bake(type='COMBINED', use_clear=True); im.pack() if False else None; out = denoise(im, size); D.images.remove(im); save(out, name); tick(f'bake {name}')
def probe(name, at):
    turn = ROUTE['stations'][STOP]['turn']; cam = D.cameras.new('p'); cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; o = D.objects.new('p', cam); C.collection.objects.link(o); d = Vector((math.cos(turn), 0, math.sin(turn))); aim(o, at, Vector(at) + d); sc = C.scene; sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = 256, 128; sc.cycles.samples = 96; sc.cycles.use_denoising = True; f = f'{OUT}/probe.exr'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); r = D.images.load(f); a = np.empty(256 * 128 * 4, np.float32); r.pixels.foreach_get(a); D.images.remove(r); save(a.reshape(128, 256, 4)[:, :, :3], name)
def run(name, size):
    sc = C.scene; kit.SKY = sc.world.node_tree.nodes['Background'].inputs[1].default_value; g, parts = flatten(); o, b = g['set'], g['board']; tick('join')
    me = o.data; ids = np.zeros(len(me.polygons), int); me.attributes['part'].data.foreach_get('value', ids); moving = np.isin(ids, [i for i, p in enumerate(parts) if p != 'set']); best = sight(me, moving, ([b] if b else []) + [l for l in g['live'] if l['part'][0] == '@'], 70); tick('sight'); seen = unwrap(o, best)
    if b:
        w, d = ROUTE['stations'][STOP]['size']; uv = b.data.uv_layers.new(name='bake'); b.data.uv_layers.active = uv; b.data.uv_layers['UVMap'].active_render = True
        for l in b.data.loops: v = b.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x / w + .5, v.y / d + .5)
    i = [ROUTE['pauses'].index(p) if isinstance(p, str) else p for p in kit.PAUSES]; c = [c for c in cams() if c[0]['p'] == i[0] and not c[0]['tall']][0]; eye = Vector(c[1])
    if len(i) > 1: eye = (eye + Vector([c for c in cams() if c[0]['p'] == i[1] and not c[0]['tall']][0][1])) / 2
    cam = D.objects.new('bc', D.cameras.new('bc')); C.collection.objects.link(cam); aim(cam, eye, c[2]); sc.camera = cam
    glow = any(l.type == 'LIGHT' and l.get('practical') for l in D.objects)
    for tag, prac, k, spp in (('', False, 1, 64), ('-lit', True, .5, 96)) if glow else (('', False, 1, 64),):
        lights(prac); bake(o, name + tag, int(size * k), spp)
        if b: sc.camera = cam; bake(b, name + '-board' + tag, int(size * k), spp)
    for l in D.objects: l.hide_render = False
    lights(True); sc.world.node_tree.nodes['Background'].inputs[1].default_value = kit.SKY
    for l in D.objects: l.hide_render = False
    for n, p in enumerate(kit.PAUSES):
        q = ROUTE['points']; at = local(kit.where(p)); probe(f'{name}-probe{n}', (at[0], at[1] + 1.5, at[2]))
    tick('probe')
    # Keep only what can be seen, and split the moving parts off again.
    base = D.materials.new('baked'); floor = D.materials.new('board')
    def clean(x, mat):
        while len(x.data.uv_layers) > 1: x.data.uv_layers.remove([u for u in x.data.uv_layers if u.name != 'bake'][0])
        x.data.materials.clear(); x.data.materials.append(mat); x.data.polygons.foreach_set('material_index', [0] * len(x.data.polygons))
    out = [];
    for n, p in enumerate(parts):
        bm = bmesh.new(); bm.from_mesh(me); at = bm.faces.layers.int['part']; bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[at] != n or not seen[f.index]], context='FACES'); q = obj(bm, p); [q.data.materials.append(None) for _ in range(1)]; clean(q, base); out.append(q)
        pv = kit.PIVOT.get(p)
        if pv: q.data.transform(Matrix.Translation(-S(pv))); q.location = S(pv)
    if b: clean(b, floor); b.name = 'board'; out.append(b)
    for l in g['live']:
        l.name = l['part'][1:]; out.append(l); pv = kit.PIVOT.get(l['part'])
        if pv: l.data.transform(Matrix.Translation(-S(pv))); l.location = S(pv)
        if l['part'][0] == '@': l.data.materials.clear(); m = D.materials.new('screen-' + l.name); l.data.materials.append(m)
    D.objects.remove(o); select(out); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}-raw.glb', use_selection=True, export_format='GLB', export_image_format='NONE', export_normals=True, export_tangents=False, export_attributes=False, export_yup=True, export_animations=False, export_skins=False, export_morph=False); tick('export')

def pbr(name, size):
    """For things that move through changing light: bakes their colour, wear and soft creases, and leaves the light to the site."""
    g, parts = flatten(); o = g['set']; me = o.data; n = len(me.polygons); ctr = np.zeros(n * 3); nor = np.zeros(n * 3); me.polygons.foreach_get('center', ctr); me.polygons.foreach_get('normal', nor); ctr = ctr.reshape(-1, 3); nor = nor.reshape(-1, 3); ids = np.zeros(n, int); me.attributes['part'].data.foreach_get('value', ids)
    vs = [v.co for v in me.vertices]; polys = [tuple(p.vertices) for p in me.polygons]; tree = BVHTree.FromPolygons(vs, polys); best = np.zeros(n); dirs = [Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) for e in (-.35, .1, .45, .8, 1.3) for a in [i * math.tau / 12 for i in range(12)]]; tag = [i for i, p in enumerate(parts) if p in ('disk',) or p.startswith('wheels')]
    for f in range(n):
        c = Vector(ctr[f]); m = Vector(nor[f]); q = [vs[v] for v in polys[f]]; pts = [c + m * .002] + [c.lerp(v, .8) + m * .002 for v in q[:4]] + ([c.lerp(v, .985) + m * .002 for v in q] + [c.lerp(a.lerp(b, .5), .985) + m * .002 for a, b in zip(q, q[1:] + q[:1])] if me.polygons[f].area > .02 else [])
        for d in sorted(dirs, key=lambda d: -d.dot(m)):
            if d.dot(m) < .05: break
            if any(tree.ray_cast(p, d, 12)[0] is None or (parts[ids[f]] != 'body' and ids[tree.ray_cast(p, d, 12)[2]] != ids[f]) for p in pts): best[f] = (.65 if parts[ids[f]].startswith('wheels') else 1) * (.7 if m.z < -.4 else 1); break
    best *= np.array([.42 if parts[i] == 'rack' else 1.35 if parts[i] == 'head' else 1.2 if parts[i] in ('torso', 'disk') else 1 for i in ids]); tick('sight'); seen = unwrap(o, best); me = o.data; sc = C.scene; sc.cycles.use_denoising = False; sc.render.bake.margin = 8; sc.render.bake.margin_type = 'EXTEND'
    for l in g['live']: l.hide_render = l['part'] == '~floor'
    img = lambda k: D.images.new(k, size, size, alpha=False, float_buffer=True)
    def read(im): a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(size, size, 4)[:, :, :3]
    def through(socket):
        for s in o.material_slots:
            t = s.material.node_tree; b = t.nodes['Principled BSDF']; out = [x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'][0]; e = t.nodes.get('EM') or t.nodes.new('ShaderNodeEmission'); e.name = 'EM'; i = b.inputs[socket]
            for l in list(e.inputs[0].links): t.links.remove(l)
            if i.is_linked: t.links.new(i.links[0].from_socket, e.inputs[0])
            else: v = i.default_value; e.inputs[0].default_value = tuple(v) if socket == 'Base Color' else (v, v, v, 1)
            t.links.new(e.outputs[0], out.inputs[0])
    def one(k, kind, spp): im = img(k); target(o, im); select([o]); sc.cycles.samples = spp; bpy.ops.object.bake(type=kind, use_clear=True); a = read(im); D.images.remove(im); tick(k); return a
    ao = img('ao'); target(o, ao); select([o]); sc.world.light_settings.distance = .9; sc.cycles.samples = 64; bpy.ops.object.bake(type='AO', use_clear=True); ao = denoise(ao, size)[:, :, :1]; tick('ao')
    through('Base Color'); col = one('colour', 'EMIT', 12); through('Roughness'); ro = one('rough', 'EMIT', 8)[:, :, :1]; through('Metallic'); mt = one('metal', 'EMIT', 12)[:, :, :1]
    def png(a, k, gamma): v = np.clip(a, 0, 1); v = np.where(v <= .0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-8), 1 / 2.4) - .055) if gamma else v; im = D.images.new(k, size, size); im.colorspace_settings.name = 'Non-Color'; px = np.ones((size, size, 4), np.float32); px[:, :, :3] = v; im.pixels.foreach_set(px.ravel()); im.filepath_raw = f'{OUT}/{k}.png'; im.file_format = 'PNG'; im.save()
    png(col, name, True); png(np.concatenate([ao, ro, mt], 2), name + '-orm', False); skin = D.materials.new('worn'); out = []
    for i, p in enumerate(parts):
        bm = bmesh.new(); bm.from_mesh(me); at = bm.faces.layers.int['part']; bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[at] != i or not seen[f.index]], context='FACES'); q = obj(bm, p)
        while len(q.data.uv_layers) > 1: q.data.uv_layers.remove([u for u in q.data.uv_layers if u.name != 'bake'][0])
        q.data.materials.clear(); q.data.materials.append(skin); q.data.polygons.foreach_set('material_index', [0] * len(q.data.polygons)); w = q.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; out.append(q); pv = kit.PIVOT.get(p)
        if pv: q.data.transform(Matrix.Translation(-S(pv))); q.location = S(pv)
    D.objects.remove(o); select(out); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}-raw.glb', use_selection=True, export_format='GLB', export_image_format='NONE', export_normals=True, export_apply=True, export_yup=True, export_animations=False); tick('export')
