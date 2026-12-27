import bpy, bmesh, json, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
T='/home/claude/hd/tex/'; UP=Vector((0,0,1)); NAME='HD H&R Block World Headquarters'
L=[Vector((x,y,0)) for x,y in json.load(open('/home/claude/hd/tiers2.json'))['H&R Block World Headquarters']['71.0'][0]]
def mat(n,c=(1,1,1),r=.1,m=.35,tex=None,es=0):
    M=bpy.data.materials.new('HD '+n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+tex); nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
        if es: nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=es
    return M
MAT={'curtain wall':mat('hr curtain wall',tex='hr_cw.png'),'crown screen':mat('hr crown screen',r=.15,m=.2,tex='hr_screen.png',es=0.25),
     'coping':mat('hr coping',(0.78,0.80,0.81),.3,.8)}
bms={k:bmesh.new() for k in MAT}
n=len(L); s=0.0
def normal(i):
    a,b=L[i],L[(i+1)%n]; t=(b-a).normalized(); return Vector((t.y,-t.x,0))
vn=[(normal(i-1)+normal(i)).normalized() for i in range(n)]      # smooth outward vertex normals
SIGNS=[(-142.35,-58.8,-48.0),(-178.7,-56.6,-45.9)]
def at_sign(p): return any(abs(p.x-x)<2.5 and y0-0.6<p.y<y1+0.6 for x,y0,y1 in SIGNS)
def ring(k,z0,z1,th,off,v0,skip=False):
    bm=bms[k]; uvl=bm.loops.layers.uv.verify(); s=0.0
    for i in range(n):
        a,b=L[i],L[(i+1)%n]; d=(b-a).length
        pa,pb=a+vn[i]*off,b+vn[(i+1)%n]*off
        if skip and at_sign((a+b)/2): s+=d; continue
        f=bm.faces.new([bm.verts.new(pa+UP*z0),bm.verts.new(pb+UP*z0),bm.verts.new(pb+UP*z1),bm.verts.new(pa+UP*z1)])
        for l,uv in zip(f.loops,[(s/6,(z0-v0)/th),((s+d)/6,(z0-v0)/th),((s+d)/6,(z1-v0)/th),(s/6,(z1-v0)/th)]): l[uvl].uv=uv
        s+=d
ring('curtain wall',15.0,66.3,8.0,0.12,15.0); ring('curtain wall',66.3,68.7,8.0,0.12,15.0,True); ring('curtain wall',68.7,71.0,8.0,0.12,15.0)
ring('crown screen',71.0,76.6,6.0,0.12,71.0)
ring('coping',76.6,77.1,1.0,0.2,76.6)
ring('coping',14.75,15.05,1.0,0.25,14.75)        # metal band where the tower meets the podium
bm=bms['coping']; uvl=bm.loops.layers.uv.verify()   # coping top
for i in range(n):
    a,b=L[i],L[(i+1)%n]
    q=[a+vn[i]*0.2+UP*77.1,b+vn[(i+1)%n]*0.2+UP*77.1,b-vn[(i+1)%n]*0.4+UP*77.1,a-vn[i]*0.4+UP*77.1]
    bm.faces.new([bm.verts.new(p) for p in q])
for k,bm in bms.items():
    me=bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free()
    ob=bpy.data.objects.new(f'{NAME} - {k}',me); bpy.context.collection.objects.link(ob); me.materials.append(MAT[k])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/hrblock_hd.glb',export_format='GLB',use_selection=True)
print([o.name for o in bpy.data.objects])
