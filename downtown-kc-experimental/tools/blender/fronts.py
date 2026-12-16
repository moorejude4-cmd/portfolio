import bpy, json, sys, math
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
spec=json.loads(sys.argv[-1]); out={}
for name,dirx in spec.items():
    o=bpy.data.objects.get(name)
    if not o: print('missing',name); continue
    M=o.matrix_world; R=M.to_3x3(); best=None
    for p in o.data.polygons:
        n=(R@p.normal).normalized()
        if abs(n.z)>0.2 or n.x*dirx<0.9: continue
        vs=[M@o.data.vertices[i].co for i in p.vertices]
        if best is None or p.area>best[0]: best=(p.area,n,vs)
    if not best: print('noface',name); continue
    area,n,vs=best
    t=(-n.y,n.x)   # along-wall direction
    proj=sorted(vs,key=lambda v:v.x*t[0]+v.y*t[1])
    a,b=proj[0],proj[-1]; zs=[v.z for v in vs]
    out[name]=dict(a=(round(a.x,2),round(a.y,2)),b=(round(b.x,2),round(b.y,2)),n=(round(n.x,3),round(n.y,3)),z0=round(min(zs),2),z1=round(max(zs),2))
    print(name,out[name])
json.dump(out,open('/home/claude/hd/fronts.json','w'))
