import bpy, json, sys, math
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
out={}
for name in json.loads(sys.argv[-1]):
    o=bpy.data.objects[name]; M=o.matrix_world
    # horizontal edges of vertical faces -> wall segments
    walls=[]
    for p in o.data.polygons:
        n=(M.to_3x3()@p.normal).normalized()
        if abs(n.z)>0.2 or p.area<4: continue
        vs=[M@o.data.vertices[i].co for i in p.vertices]
        zs=[v.z for v in vs]; xy=sorted(set((round(v.x,2),round(v.y,2)) for v in vs))
        walls.append(dict(n=(round(n.x,3),round(n.y,3)),a=xy[0],b=xy[-1],z=(round(min(zs),1),round(max(zs),1)),area=round(p.area,1)))
    out[name]=walls
    print(name,len(walls))
    for w in sorted(walls,key=lambda w:-w['area'])[:14]: print('  ',w)
json.dump(out,open('/home/claude/hd/fp_out.json','w'))
