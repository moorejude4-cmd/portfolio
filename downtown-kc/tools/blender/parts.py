import bpy, math, json, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
names=json.loads(sys.argv[-1])
def pts(o): M=o.matrix_world; return [(M@v.co) for v in o.data.vertices] if o.type=='MESH' else []
out={}
for o in bpy.data.objects:
    if not any(o.name.startswith(n) for n in names): continue
    P=pts(o)
    if not P: continue
    zs=[p.z for p in P]
    out[o.name]=dict(x=(round(min(p.x for p in P),1),round(max(p.x for p in P),1)),y=(round(min(p.y for p in P),1),round(max(p.y for p in P),1)),z=(round(min(zs),1),round(max(zs),1)),n=len(P))
for k,v in sorted(out.items()): print(k,v)
json.dump(out,open('/home/claude/hd/parts_out.json','w'))
