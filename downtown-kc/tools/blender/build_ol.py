import bpy, bmesh, json, math, random
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
random.seed(4)
T='/home/claude/hd/tex/'; UP=Vector((0,0,1)); NAME='HD One Light'; PX=64; FL=3.36
# ---- texture: light gray slab edges and mullions, dark reflective glass, two floors x 6 m
W,H=int(6*PX),int(2*FL*PX)
s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s); c.scale(PX,PX)
for f in range(2):
    y=f*FL
    for m in range(4):
        g=cairo.LinearGradient(0,y,0.4,y+FL); t=random.uniform(-0.05,0.05)
        g.add_color_stop_rgb(0,0.40+t,0.47+t,0.54+t); g.add_color_stop_rgb(1,0.13+t,0.16+t,0.20+t)
        c.set_source(g); c.rectangle(m*1.5,y,1.5,FL); c.fill()
        r=random.random()
        if r<0.3: c.set_source_rgba(0.86,0.83,0.76,0.6); c.rectangle(m*1.5,y+0.45,1.5,(FL-0.45)*random.uniform(0.3,1)); c.fill()
    c.set_source_rgb(0.80,0.81,0.80); c.rectangle(0,y,6,0.42); c.fill()          # slab edge band
for m in range(5): c.set_source_rgb(0.78,0.79,0.78); c.rectangle(m*1.5-0.04,0,0.08,2*FL); c.fill()
a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4)[:,:,[2,1,0]]
cv2.imwrite(T+'ol_grid.png',cv2.cvtColor(np.ascontiguousarray(a),cv2.COLOR_RGB2BGR))
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c=(1,1,1),r=.15,m=.3,tex=None,alpha=None):
    M=bpy.data.materials.new('HD '+n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if tex: t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+tex); nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
    if alpha is not None: b.inputs['Alpha'].default_value=alpha; M.surface_render_method='BLENDED'
    return M
MAT={'tower glass':mat('ol tower glass',tex='ol_grid.png'),'balcony slab':mat('ol balcony slab',(0.78,0.79,0.78),.6,0),
     'balcony rail':mat('ol balcony glass rail',(0.35,0.42,0.46),.1,.2,alpha=0.55),'coping':mat('ol coping',(0.80,0.81,0.80),.4,.5)}
bms={k:bmesh.new() for k in MAT}
L=[Vector((x,y,0)) for x,y in json.load(open('/home/claude/hd/tiers2.json'))['One Light']['91.4'][0]]
n=len(L)
def quad(k,pts,uvs=None):
    bm=bms[k]; uvl=bm.loops.layers.uv.verify(); f=bm.faces.new([bm.verts.new(p) for p in pts])
    for i,l in enumerate(f.loops): l[uvl].uv=uvs[i] if uvs else (0,0)
s=0.0
for i in range(n):
    a,b=L[i],L[(i+1)%n]; d=(b-a).length; t=(b-a)/d; nn=Vector((t.y,-t.x,0)); o=nn*0.1
    quad('tower glass',[a+o+UP*7.3,b+o+UP*7.3,b+o+UP*91.4,a+o+UP*91.4],[(s/6,0),((s+d)/6,0),((s+d)/6,84.1/(2*FL)),(s/6,84.1/(2*FL))])
    for z0,z1,off in ((91.4,92.3,0.18),(7.0,7.5,0.25)):
        quad('coping',[a+nn*off+UP*z0,b+nn*off+UP*z0,b+nn*off+UP*z1,a+nn*off+UP*z1])
    s+=d
def balconies(a,b,u,w):
    """Stacked balconies centred u metres along edge a->b, w wide, every floor from level 3."""
    d=(b-a).length; t=(b-a)/d; nn=Vector((t.y,-t.x,0)); p=a+t*u
    for f in range(3,25):
        z=7.3+f*FL
        A,B=p-t*w/2,p+t*w/2; dp=nn*1.6
        quad('balcony slab',[A+UP*z,B+UP*z,B+dp+UP*z,A+dp+UP*z]); quad('balcony slab',[A+UP*(z-0.25),A+dp+UP*(z-0.25),B+dp+UP*(z-0.25),B+UP*(z-0.25)])
        quad('balcony slab',[A+dp+UP*(z-0.25),A+dp+UP*z,B+dp+UP*z,B+dp+UP*(z-0.25)])
        for P,Q in ((A+dp,B+dp),(A,A+dp),(B+dp,B)):
            quad('balcony rail',[P+UP*z,Q+UP*z,Q+UP*(z+1.05),P+UP*(z+1.05)])
# east face (Walnut) runs L[4]->L[9]; south face (13th) runs L[1]->L[4]
balconies(L[5],L[6],5.0,4.2); balconies(L[5],L[6],13.5,4.2); balconies(L[9],L[0],6.0,4.2)
balconies(L[1],L[2],4.5,4.2); balconies(L[2],L[3],6.0,4.2)
for k,bm in bms.items():
    me=bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free()
    ob=bpy.data.objects.new(f'{NAME} - {k}',me); bpy.context.collection.objects.link(ob); me.materials.append(MAT[k])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/onelight_hd.glb',export_format='GLB',use_selection=True)
print([o.name for o in bpy.data.objects])
