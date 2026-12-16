import bpy, mathutils, math, json
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
def pts(o): M=o.matrix_world; return [(M@v.co) for v in o.data.vertices]
road=bpy.data.objects.get('Road_East 14th Street') or [o for o in bpy.data.objects if o.name.startswith('Road_East 14th')][0]
rp=pts(road); print('14th road', road.name, 'x',round(min(p.x for p in rp)),round(max(p.x for p in rp)),'y',round(min(p.y for p in rp),1),round(max(p.y for p in rp),1))
def hull(P):
    P=sorted(set((round(p.x,2),round(p.y,2)) for p in P))
    cr=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[];up=[]
    for p in P:
        while len(lo)>1 and cr(lo[-2],lo[-1],p)<=0: lo.pop()
        lo.append(p)
    for p in reversed(P):
        while len(up)>1 and cr(up[-2],up[-1],p)<=0: up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
out={}
for name in ['1400 Main Street']:
    o=bpy.data.objects[name]; P=pts(o); h=hull(P); zs=[p.z for p in P]
    edges=[]
    for i in range(len(h)):
        a=h[i];b=h[(i+1)%len(h)]; L=math.dist(a,b)
        if L<6: continue
        t=((b[0]-a[0])/L,(b[1]-a[1])/L); n=(t[1],-t[0]); mid=((a[0]+b[0])/2,(a[1]+b[1])/2)
        edges.append(dict(a=a,b=b,L=round(L,1),n=(round(n[0],2),round(n[1],2)),mid=(round(mid[0],1),round(mid[1],1))))
    out[name]=dict(edges=edges,h=round(max(zs),1))
    print(name,'h',round(max(zs),1),[(e['L'],e['n'],e['mid']) for e in edges])
json.dump(out,open('/home/claude/hd/fmst.json','w'))
