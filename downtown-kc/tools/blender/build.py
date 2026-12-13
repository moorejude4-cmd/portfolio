import bpy, bmesh, math, json, mathutils
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
OBB=json.load(open('/home/claude/hd/obb.json')); T='/home/claude/hd/tex/'
UP=Vector((0,0,1))
# ---------- materials ----------
MATS={}
def mat(name,col,rough=0.6,metal=0.0,tex=None,emis=None,emis_str=0.0,alpha=None):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new('HD '+name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+tex); nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
        if emis: nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emis_str
    elif emis:
        b.inputs['Emission Color'].default_value=(*emis,1); b.inputs['Emission Strength'].default_value=emis_str
    MATS[name]=m; return m
M=dict(
 charcoal=mat('charcoal stone',(0.07,0.07,0.075),0.7),
 ribbed=mat('dark ribbed metal',(0.09,0.09,0.10),0.45,0.6),
 lightstone=mat('light stone',(0.62,0.61,0.58),0.6),
 graystone=mat('gray stone',(0.42,0.42,0.41),0.6),
 alum=mat('aluminum',(0.75,0.76,0.78),0.35,0.9),
 darkalum=mat('dark aluminum',(0.12,0.12,0.13),0.4,0.8),
 white=mat('white panel',(0.85,0.85,0.84),0.4),
 glass=mat('storefront glass',(0.02,0.03,0.04),0.05,0.9),
 towerglass=mat('tower glass',(0.05,0.08,0.12),0.04,0.95),
 interior=mat('interior glow',(0.3,0.25,0.2),0.9,0,'interior.png',True,0.6),
 garage=mat('garage interior',(0.18,0.17,0.15),0.9,0,None,(0.9,0.75,0.5),0.15),
 mosaic=mat('tl mosaic',(1,1,1),0.6,0,'tl_mosaic.png'),
 brass=mat('tl brass mosaic',(1,1,1),0.4,0.5,'tl_brass.png'),
 words=mat('tl words mural',(1,1,1),0.7,0,'tl_words.png'),
 tlmural=mat('tl north mural',(1,1,1),0.8,0,'tl_mural.png'),
 tlmural2=mat('2l mural billboard',(1,1,1),0.6,0,'2l_mural.png',True,0.25),
 blade=mat('2l blade sign',(1,1,1),0.5,0,'2l_blade.png',True,0.8),
 parking=mat('parking sign',(1,1,1),0.5,0,'parking.png',True,0.8),
 tlentry=mat('tl entry sign',(1,1,1),0.5,0,'tl_entry.png',True,0.4),
 tlentry2=mat('2l entry sign',(1,1,1),0.5,0,'2l_entry.png',True,0.4),
 canopy=mat('canopy',(0.88,0.88,0.86),0.4),
 soffit=mat('canopy light',(1,1,1),0.5,0,None,(1,0.92,0.8),2.0),
)
BMS={}
def bm_for(key):
    if key not in BMS: BMS[key]=bmesh.new()
    return BMS[key]
class Side:
    def __init__(s,a,b):
        s.a=Vector((*a,0)); s.b=Vector((*b,0)); s.t=(s.b-s.a).normalized(); s.L=(s.b-s.a).length
        s.n=Vector((s.t.y,-s.t.x,0))  # outward for CCW corner order
    def P(s,u,o,z): return s.a+s.t*u+s.n*o+UP*z
def box(bld,mkey,side,u0,u1,o0,o1,z0,z1):
    bm=bm_for((bld,mkey)); v=[]
    for (u,o,z) in [(u0,o0,z0),(u1,o0,z0),(u1,o1,z0),(u0,o1,z0),(u0,o0,z1),(u1,o0,z1),(u1,o1,z1),(u0,o1,z1)]:
        v.append(bm.verts.new(side.P(u,o,z)))
    for f in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]:
        try: bm.faces.new([v[i] for i in f])
        except ValueError: pass
def panel(bld,mkey,side,u0,u1,o,z0,z1,uv=(0,0,1,1)):
    bm=bm_for((bld,mkey)); uvl=bm.loops.layers.uv.verify()
    vs=[bm.verts.new(side.P(u0,o,z0)),bm.verts.new(side.P(u1,o,z0)),bm.verts.new(side.P(u1,o,z1)),bm.verts.new(side.P(u0,o,z1))]
    f=bm.faces.new(vs)
    for l,(x,y) in zip(f.loops,[(uv[0],uv[1]),(uv[2],uv[1]),(uv[2],uv[3]),(uv[0],uv[3])]): l[uvl].uv=(x,y)
def sides(name):
    c=OBB[name]['corners']  # SW,SE,NE,NW (CCW)
    return {'S':Side(c[0],c[1]),'E':Side(c[1],c[2]),'N':Side(c[2],c[3]),'W':Side(c[3],c[0])}
def core(bld,S,top):
    # solid podium core slightly inset (so facade elements sit on it)
    s=S['S']; d=S['E'].L
    bm=bm_for((bld,'charcoal'))
    box(bld,'charcoal',s,0.3,s.L-0.3,-d+0.3,-0.3,0,top)
def storefront(bld,side,u0,u1,z_top=5.2,bay=4.0,pier='charcoal',skip=()):
    # piers + glass + interior glow + mullion transom
    n=max(1,round((u1-u0)/bay)); w=(u1-u0)/n
    for i in range(n+1):
        u=u0+i*w; box(bld,pier,side,u-0.35,u+0.35,-0.1,0.35,0,z_top)
    for i in range(n):
        a=u0+i*w+0.35; b=u0+(i+1)*w-0.35
        if any(a<s1 and b>s0 for s0,s1 in skip): continue
        panel(bld,'interior',side,a,b,-0.6,0.0,z_top-0.3)
        panel(bld,'glass',side,a,b,0.02,0.0,z_top)
        box(bld,'darkalum',side,a,b,0.0,0.08,z_top-1.2,z_top-1.1)   # transom
        box(bld,'darkalum',side,(a+b)/2-0.04,(a+b)/2+0.04,0.0,0.08,0,z_top-1.2)
def louvers(bld,side,u0,u1,z0,z1,spacing=0.45,mkey='alum'):
    panel(bld,'garage',side,u0,u1,-0.8,z0,z1)
    z=z0+0.2
    while z<z1: box(bld,'graystone',side,u0,u1,-0.75,-0.55,z,z+0.35); z+=3.1
    u=u0
    while u<=u1:
        box(bld,mkey,side,u-0.05,u+0.05,0.0,0.32,z0,z1); u+=spacing
    box(bld,'white',side,u0-0.3,u1+0.3,0.0,0.45,z1,z1+0.5); box(bld,'white',side,u0-0.3,u1+0.3,0.0,0.45,z0-0.5,z0)
def ribbed(bld,side,u0,u1,z0,z1,step=0.6):
    panel(bld,'ribbed',side,u0,u1,0.0,z0,z1)
    u=u0
    while u<u1: box(bld,'ribbed',side,u,u+0.12,0.0,0.12,z0,z1); u+=step
# ================= THREE LIGHT =================
B='Three Light'; S=sides('Three Light - seven-level parking podium'); TOP=23.8; GF=5.2
core(B,S,TOP)
s=S['S']; L=s.L
storefront(B,s,0.5,L-0.5,GF,4.2,skip=[(10,17)])
box(B,'charcoal',s,10,17,-0.5,0.05,0,GF)                       # parking opening frame (dark)
panel(B,'parking',s,10.3,16.7,0.12,GF-1.0,GF-0.2)
box(B,'lightstone',s,0,L,0,0.4,GF,GF+0.7)                     # light band above storefronts
box(B,'canopy',s,40,52,0,3.2,4.4,4.6); panel(B,'soffit',s,40.3,51.7,1.6,4.39,4.39) if False else None
box(B,'soffit',s,40.4,51.6,0.2,3.0,4.38,4.40)
panel(B,'tlentry',s,42,50,3.22,4.62,5.12)
ribbed(B,s,0.5,22,GF+0.7,TOP)
panel(B,'words',s,1.2,8.6,0.16,8.0,22.6)
panel(B,'towerglass',s,22,33,0.3,GF+0.7,TOP); 
for z in range(7,24,3): box(B,'darkalum',s,22,33,0.3,0.36,z,z+0.08)
for u in (24.75,27.5,30.25): box(B,'darkalum',s,u-0.04,u+0.04,0.3,0.36,GF+0.7,TOP)
panel(B,'mosaic',s,33,L-0.5,0.2,GF+0.7,TOP,(0,0,1,1))
box(B,'charcoal',s,L-0.5,L+0.2,-0.3,0.4,0,TOP)
e=S['E']; storefront(B,e,0.5,e.L-0.5,GF,4.2); box(B,'lightstone',e,0,e.L,0,0.4,GF,GF+0.7)
panel(B,'mosaic',e,0.5,e.L-0.5,0.2,GF+0.7,TOP,(0.55,0,1.0,1))
w=S['W']; storefront(B,w,0.5,w.L-0.5,GF,4.2); box(B,'lightstone',w,0,w.L,0,0.4,GF,GF+0.7)
ribbed(B,w,0.5,w.L-0.5,GF+0.7,TOP); panel(B,'brass',w,4,w.L-4,0.18,8.5,21.5)
n=S['N']; storefront(B,n,0.5,n.L-0.5,GF,4.2); box(B,'lightstone',n,0,n.L,0,0.4,GF,GF+0.7)
ribbed(B,n,0.5,n.L-0.5,GF+0.7,TOP); panel(B,'tlmural',n,8,n.L-8,0.18,7.5,22.3)
# tower white frame on south face (signature outline)
tw=S['S']
def frame(side,u0,u1,z0,z1,o=0.5,th=1.1):
    box(B,'white',side,u0,u0+th,o-0.1,o+0.8,z0,z1); box(B,'white',side,u1-th,u1,o-0.1,o+0.8,z0,z1)
    box(B,'white',side,u0,u1,o-0.1,o+0.8,z1-th,z1)
frame(tw,30,L-0.8,TOP,82.0,o=0.25)
# ================= TWO LIGHT =================
B='Two Light'; S=sides('Two Light - seven-level parking podium'); TOP=23.8; GF=6.4
core(B,S,TOP)
for k,sd in S.items():
    L=sd.L
    storefront(B,sd,0.5,L-0.5,GF,7.6,pier='lightstone')
    box(B,'lightstone',sd,0,L,0,0.45,GF,GF+0.8)
    box(B,'lightstone',sd,0,L,0,0.45,TOP-1.6,TOP)
    box(B,'lightstone',sd,-0.2,0.8,-0.2,0.5,0,TOP); box(B,'lightstone',sd,L-0.8,L+0.2,-0.2,0.5,0,TOP)
s=S['S']; L=s.L
louvers(B,s,1.2,57,GF+1.3,TOP-2.1)
panel(B,'tlmural2',s,58.5,L-1.2,0.25,GF+1.0,TOP-1.9)
panel(B,'blade',s,57.2,58.2,1.2,GF+1.5,TOP-2.0); box(B,'darkalum',s,57.1,58.3,0.3,1.15,GF+1.4,TOP-1.9)
box(B,'canopy',s,58,70,0,3.4,5.0,5.25); box(B,'soffit',s,58.4,69.6,0.2,3.2,4.98,5.0)
panel(B,'tlentry2',s,60,68,3.42,5.25,5.85)
for k in ('E','W','N'):
    sd=S[k]; louvers(B,sd,1.2,sd.L-1.2,GF+1.3,TOP-2.1)
# ---------- build objects ----------
col=bpy.data.collections.new('HD'); bpy.context.scene.collection.children.link(col)
for (bld,mk),bm in BMS.items():
    me=bpy.data.meshes.new(f'HD {bld} - {mk}'); bm.to_mesh(me); bm.free()
    me.materials.append(M[mk]); ob=bpy.data.objects.new(f'HD {bld} - {mk}',me); col.objects.link(ob)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/hd/podiums_hd.blend')
for o in bpy.data.objects: o.select_set(o.name.startswith('HD '))
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/podiums_hd.glb',export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=85,export_apply=True)
print('objects',len([o for o in bpy.data.objects if o.name.startswith('HD ')]))
