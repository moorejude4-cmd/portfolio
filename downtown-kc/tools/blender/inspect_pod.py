import bpy, mathutils
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/tmp/game_zip8/x/Downtown_KC.glb')
for o in bpy.data.objects:
    n=o.name
    if o.type=='MESH' and (n.startswith('Three Light') or n.startswith('Two Light') or 'skybridge' in n):
        bb=[o.matrix_world@mathutils.Vector(c) for c in o.bound_box]
        mn=[min(v[i] for v in bb) for i in range(3)]; mx=[max(v[i] for v in bb) for i in range(3)]
        print(f"{n:45s} v={len(o.data.vertices):6d} min=({mn[0]:.1f},{mn[1]:.1f},{mn[2]:.1f}) max=({mx[0]:.1f},{mx[1]:.1f},{mx[2]:.1f}) mats={[m.name for m in o.data.materials][:3]}")
