"""run.py <stop> photo [pause] [WxH] [spp] | bake [size]"""
import sys, os
a = sys.argv[sys.argv.index('--') + 1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, kit
kit.reset(a[0] if a[0] in kit.ROUTE['stations'] else 'about'); importlib.import_module({'queue': 'queue_'}.get(a[0], a[0])).build()
print('objects', len(kit.D.objects), 'faces', sum(len(o.data.polygons) for o in kit.D.objects if o.type == 'MESH'), flush=True)
if a[1] == 'photo':
    w, h = map(int, (a[3] if len(a) > 3 else '1100x620').split('x')); kit.shoot(a[2] if len(a) > 2 else a[0], a[0] + '-photo' + (a[5] if len(a) > 5 else ''), w < h, w, h, int(a[4]) if len(a) > 4 else 40)
elif a[1] == 'near':  # near <x,y,z of the subject> <x,y,z of the eye> <WxH> <samples> : a close-up
    w, h = map(int, a[4].split('x')); kit.shoot(None, a[0] + '-near', False, w, h, int(a[5]), tuple(map(float, a[3].split(','))), tuple(map(float, a[2].split(','))), 30, False)
elif a[1] == 'pbr':
    import bake; bake.pbr(a[0], int(a[2]) if len(a) > 2 else 2048)
else:
    import bake; bake.run(a[0], int(a[2]) if len(a) > 2 else 2048)
