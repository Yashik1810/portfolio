"""People from the Microsoft Rocketbox library (MIT licence), posed from its own motion capture."""
import sys, os, glob
from kit import *
import kit
RB = ROOT + '/assets/rocketbox/'; CACHE = {}
def imported(path):
    old = set(D.objects); bpy.ops.import_scene.fbx(filepath=path); return [o for o in D.objects if o not in old]
def motion(name):
    if name not in CACHE:
        a0 = set(D.actions); new = imported(f'{RB}{name}.max.fbx'); CACHE[name] = [a for a in D.actions if a not in a0 and a.name.startswith('Bip01.') or a not in a0 and a.name.startswith('Bip01|')][0]; CACHE[name].use_fake_user = True
        for o in new: D.objects.remove(o)
    return CACHE[name]
def skin(who, m, keep):
    """Points a character's material at its own colour picture, made smaller."""
    kind = m.name.split('.')[0].split('_')[-1]; f = glob.glob(f'{RB}{who}/*{kind}_color.tga'); 
    if not f: return None
    k = (who, kind)
    if k in CACHE: return CACHE[k]
    im = D.images.load(f[0]); im.scale(1024, 1024); im.pack(); mt, t, b = nodes('person'); n = N(t, 'ShaderNodeTexImage'); n.image = im; t.links.new(n.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .72; b.inputs['Specular IOR Level'].default_value = .3
    if kind == 'opacity': t.links.new(n.outputs[1], b.inputs['Alpha'])
    CACHE[k] = mt; return mt
def person(who, move, frame, at, yaw, height=1.45, keep=.4, opacity=False, part=None):
    act = motion(move); new = imported(f'{RB}{who}/{who}.fbx'); arm = [o for o in new if o.type == 'ARMATURE'][0]; body = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.polygons)); arm.animation_data_create(); arm.animation_data.action = act
    if hasattr(arm.animation_data, 'action_slot') and act.slots: arm.animation_data.action_slot = act.slots[0]
    lo, hi = act.frame_range
    if isinstance(frame, tuple):
        # ('up', n) is the n-th best moment with both hands high; ('clap', n) with the hands together at the chest.
        kind, nth = frame; found = []
        for k in range(48):
            fr = int(lo + (hi - lo) * (k + .5) / 48); C.scene.frame_set(fr); C.view_layer.update(); L, R, H = [arm.matrix_world @ arm.pose.bones[b].head for b in ('Bip01 L Hand', 'Bip01 R Hand', 'Bip01 Head')]; found.append((min(L.z, R.z) - H.z + .3 * (max(L.z, R.z) - H.z) if kind == 'up' else -(L - R).length - .5 * abs((L.z + R.z) / 2 - H.z + .3), k, fr))
        found.sort(reverse=True); picked = []
        for s, k, fr in found:
            if all(abs(k - q) > 3 for q, _ in picked): picked.append((k, fr))
        fr = picked[min(nth, len(picked) - 1)][1]
    else: fr = int(lo + (hi - lo) * frame)
    C.scene.frame_set(fr); C.view_layer.update()
    mats = [skin(who, m, keep) for m in body.data.materials]; drop = [i for i, m in enumerate(body.data.materials) if 'opacity' in m.name] if not opacity else []
    dg = C.evaluated_depsgraph_get(); me = D.meshes.new_from_object(body.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(body.matrix_world); o = D.objects.new('person', me); C.collection.objects.link(o)
    for x in new: D.objects.remove(x)
    # Clearing the materials also resets which face uses which, so keep that and put it back.
    slot = np.zeros(len(me.polygons), dtype=np.int32); me.polygons.foreach_get('material_index', slot); me.materials.clear(); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index', slot)
    if drop: bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in drop], context='FACES'); bm.to_mesh(me); bm.free()
    if not len(me.vertices): raise SystemExit(f'EMPTY {who} {move} drop={drop} slots={slot[:5]} polys={len(slot)}')
    co = np.array([v.co for v in me.vertices]); feet = co[co[:, 2] < co[:, 2].min() + .25]; mid = feet.mean(0); s = height / 1.8
    me.transform(Matrix.Translation((-mid[0], -mid[1], -co[:, 2].min()))); me.transform(Matrix.Scale(s, 4))
    # Turn the person to face `yaw`. Rocketbox characters look along -y, which is the site's +z.
    me.transform(Matrix.Rotation(yaw, 4, 'Z')); me.transform(Matrix.Translation(S(at)))
    if keep < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = keep
    for p in me.polygons: p.use_smooth = True
    o['part'] = part or kit.PART; return o
WHO = ['Male_Adult_01', 'Female_Adult_01', 'Male_Adult_04', 'Female_Adult_04', 'Male_Adult_07', 'Female_Adult_07', 'Male_Adult_10', 'Female_Adult_10', 'Male_Adult_13', 'Female_Adult_13', 'Male_Adult_16']
def build():
    """A line-up, for choosing."""
    box(plain('#59646b', .8), (30, .1, 12), (0, -.05, 0))
    moves = ['m_cheer_01', 'f_cheer_01', 'm_cheer_03', 'f_cheer_02', 'm_cheer_04', 'f_cheer_03', 'm_claphands_01', 'f_cheer_04', 'm_claphands_02', 'f_claphands_01', 'm_cheer_01']
    for i, w in enumerate(WHO):
        for r, yaw in enumerate((0, math.pi)): person(w, moves[i], .35 + .3 * r, (-4 + i * .8, 0, 1 - r * 1.7), yaw, opacity=False, keep=.45)
    area((-5, 8, 6), (0, 1, 0), 5, 1500, '#fff0dc'); area((6, 6, 6), (0, 1, 0), 5, 900, '#cfe0ea')
