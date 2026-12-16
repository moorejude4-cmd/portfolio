import bpy, json, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
for name in json.loads(sys.argv[-1]):
    o=bpy.data.objects[name]; M=o.matrix_world
    P=[M@v.co for v in o.data.vertices]
    zs=sorted(set(round(p.z,1) for p in P)); print(name,'levels',zs)
    for z in zs:
        Q=[p for p in P if abs(p.z-z)<0.05]
        print('  z',z,'x',round(min(p.x for p in Q),1),round(max(p.x for p in Q),1),'y',round(min(p.y for p in Q),1),round(max(p.y for p in Q),1),len(Q))
    print('mats',[m.name for m in o.data.materials])
