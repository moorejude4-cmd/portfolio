import bpy, bmesh, json, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
res={}
for NM in json.loads(sys.argv[-1]):
    o=bpy.data.objects[NM]; bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.01)
    lv={}
    for f in bm.faces:
        if f.normal.z>0.9: lv.setdefault(round(f.calc_center_median().z,1),[]).append(f)
    res[NM]={}
    for z,fs in sorted(lv.items()):
        fs=set(fs); edges=[e for f in fs for e in f.edges if sum(1 for lf in e.link_faces if lf in fs)==1]
        adj={}
        for e in edges:
            a,b=e.verts; adj.setdefault(a,[]).append(b); adj.setdefault(b,[]).append(a)
        loops=[]; used=set()
        for v0 in adj:
            if v0 in used: continue
            loop=[v0]; used.add(v0); prev=None; cur=v0
            while True:
                nx=[w for w in adj[cur] if w!=prev and w not in used]
                if not nx: break
                prev,cur=cur,nx[0]; loop.append(cur); used.add(cur)
            loops.append([(round(v.co.x,2),round(v.co.y,2)) for v in loop])
        res[NM][z]=loops; print(NM,z,[len(l) for l in loops])
json.dump(res,open('/home/claude/hd/tiers2.json','w'))
