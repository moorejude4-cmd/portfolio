import bpy, bmesh, json, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
UP=Vector((0,0,1)); T='/home/claude/hd/tex/'
F={**json.load(open('/home/claude/hd/f14.json')),**json.load(open('/home/claude/hd/fkl.json')),**json.load(open('/home/claude/hd/fmain.json'))}
S=json.load(open('/home/claude/portfolio/downtown-kc/assets/street-details.json'))['shelter']
def mat(n,c,r=.5,m=0,e=None,es=0,tex=None):
    M=bpy.data.materials.new('HD '+n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+tex); nt.links.new(t.outputs['Color'],b.inputs['Base Color']); nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=es
    elif e: b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=es
    return M
MAT={'canopy':mat('main canopy',(0.04,0.04,0.045),.45,.6),'soffit':mat('main downlight',(1,1,1),.5,0,(1,0.86,0.62),1.2),
     'stone':mat('main stone',(0.6,0.57,0.5),.7),'pylon':mat('streetcar pylon',(1,1,1),.4,0,None,0.5,'pylon.png'),'pylonframe':mat('pylon frame',(0.2,0.22,0.25),.4,.7)}
BM={}
def box(key,a,t,n,u0,u1,o0,o1,z0,z1):
    bm=BM.setdefault(key,bmesh.new()); v=[bm.verts.new(a+t*u+n*o+UP*z) for (u,o,z) in [(u0,o0,z0),(u1,o0,z0),(u1,o1,z0),(u0,o1,z0),(u0,o0,z1),(u1,o0,z1),(u1,o1,z1),(u0,o1,z1)]]
    for f in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]: bm.faces.new([v[i] for i in f])
def edge(name,mid):
    for e in F[name]['edges']:
        if tuple(e['mid'])==tuple(mid):
            a=Vector((*e['a'],0)); b=Vector((*e['b'],0)); return a,(b-a).normalized(),Vector((*e['n'],0)).normalized(),(b-a).length,F[name]['h']
fronts=[('Building 14367343',(-184.3,-131.9)),('Building 186583315',(-186.4,-193.5)),('1300-1358 Main Street',(-203.9,-62.4)),
        ('1360-1380 Main Street',(-207.7,-132.9)),('Building 193222145',(-175.1,27.0))]
for name,mid in fronts:
    a,t,n,L,H=edge(name,mid)
    box((name,'stone'),a,t,n,0,L,-0.05,0.12,0,0.55); box((name,'stone'),a,t,n,0,L,-0.05,0.32,H-0.55,H)
    box((name,'stone'),a,t,n,0,L,-0.05,0.18,4.6,5.1)
    box((name,'canopy'),a,t,n,0.8,L-0.8,0,2.3,4.0,4.2); box((name,'canopy'),a,t,n,0.8,L-0.8,2.15,2.3,3.85,4.4)
    box((name,'soffit'),a,t,n,1.1,L-1.1,0.8,0.95,3.98,4.0)
# streetcar pylons beside each OSM shelter (glTF x,z -> Blender x,-z)
for x,z,yaw,*_ in S:
    c=Vector((x,-z,0)); t=Vector((math.cos(-yaw),math.sin(-yaw),0)); n=Vector((-t.y,t.x,0))
    a=c+t*4.0
    bm=BM.setdefault(('Streetcar','pylon'),bmesh.new()); uvl=bm.loops.layers.uv.verify()
    for side in (-1,1):
        p=[a+t*(u)+n*(side*0.15)+UP*z2 for (u,z2) in [(-0.3,0.3),(0.3,0.3),(0.3,4.4),(-0.3,4.4)]]
        vs=[bm.verts.new(q) for q in (p if side>0 else p[::-1])]; f=bm.faces.new(vs)
        for l,uv in zip(f.loops,[(0,0),(1,0),(1,1),(0,1)] if side>0 else [(0,1),(1,1),(1,0),(0,0)]): l[uvl].uv=uv
    box(('Streetcar','pylonframe'),a,t,n,-0.32,0.32,-0.14,0.14,0,0.3); box(('Streetcar','pylonframe'),a,t,n,-0.32,0.32,-0.14,0.14,4.4,4.55)
for (bld,k),bm in BM.items():
    me=bpy.data.meshes.new(f'HD {bld} - {k}'); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k])
    ob=bpy.data.objects.new(f'HD {bld} - {k}',me); bpy.context.scene.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/main_hd.glb',export_format='GLB',use_selection=True)
print(len(BM))
