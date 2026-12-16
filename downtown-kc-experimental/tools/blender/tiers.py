import bpy, bmesh, json, math
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
o=bpy.data.objects['Kansas City Power and Light Building']
bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.01)
levels={}
for f in bm.faces:
    if f.normal.z>0.9:
        z=round(f.calc_center_median().z,1); levels.setdefault(z,[]).append(f)
out=[]
for z in sorted(levels):
    fs=set(levels[z]); edges=[e for f in fs for e in f.edges if sum(1 for lf in e.link_faces if lf in fs)==1]
    # chain boundary edges into loops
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
    mats=sorted(set(o.data.materials[f.material_index].name for f in fs))
    out.append(dict(z=z,loops=loops,mats=mats))
    print(z,[len(l) for l in loops],mats)
json.dump(out,open('/home/claude/hd/pl_tiers.json','w'))
# which material covers walls in each z band
for f in bm.faces:
    pass
band={}
for f in bm.faces:
    if abs(f.normal.z)<0.2:
        zs=[v.co.z for v in f.verts]; k=(round(min(zs),1),round(max(zs),1)); m=o.data.materials[f.material_index].name
        band.setdefault(k,{}); band[k][m]=band[k].get(m,0)+f.calc_area()
for k in sorted(band): print('walls',k,{m:round(a) for m,a in band[k].items()})
