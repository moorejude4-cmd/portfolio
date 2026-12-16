import bpy, math, mathutils, json
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/tmp/game_zip8/x/Downtown_KC.glb')
def hull(pts):
    pts=sorted(set(pts))
    def cr(o,a,b): return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[];up=[]
    for p in pts:
        while len(lo)>=2 and cr(lo[-2],lo[-1],p)<=0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up)>=2 and cr(up[-2],up[-1],p)<=0: up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
out={}
for name in ['Three Light - seven-level parking podium','Two Light - seven-level parking podium']:
    o=bpy.data.objects[name]; M=o.matrix_world
    pts=[(round((M@v.co).x,3),round((M@v.co).y,3)) for v in o.data.vertices]
    h=hull(pts); best=None
    for i in range(len(h)):
        a=h[i];b=h[(i+1)%len(h)]; ang=math.atan2(b[1]-a[1],b[0]-a[0]); c,s=math.cos(-ang),math.sin(-ang)
        rx=[p[0]*c-p[1]*s for p in h]; ry=[p[0]*s+p[1]*c for p in h]
        area=(max(rx)-min(rx))*(max(ry)-min(ry))
        if best is None or area<best[0]: best=(area,ang,min(rx),max(rx),min(ry),max(ry))
    area,ang,x0,x1,y0,y1=best
    # normalize angle to near 0
    while ang>math.pi/4: ang-=math.pi/2; x0,x1,y0,y1=-y1,-y0,x0,x1
    while ang<-math.pi/4: ang+=math.pi/2; x0,x1,y0,y1=y0,y1,-x1,-x0
    c,s=math.cos(ang),math.sin(ang)
    corners=[]
    for (u,v) in [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]:
        corners.append((u*c-v*s,u*s+v*c))
    out[name]={'ang_deg':math.degrees(ang),'corners':corners,'w':x1-x0,'d':y1-y0,'hull_n':len(h)}
    print(name, round(math.degrees(ang),2), round(x1-x0,1), round(y1-y0,1), [(round(a,1),round(b,1)) for a,b in corners], 'hull',len(h))
json.dump(out,open('/home/claude/hd/obb.json','w'))
