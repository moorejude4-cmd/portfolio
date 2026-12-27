import bpy, bmesh, json, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
F=json.load(open('/home/claude/hd/fkl.json')); UP=Vector((0,0,1)); T='/home/claude/hd/tex/'
def mat(n,c,r=.5,m=0,e=None,es=0,tex=None):
    M=bpy.data.materials.new('HD '+n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+tex); nt.links.new(t.outputs['Color'],b.inputs['Base Color']); nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=es
    elif e: b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=es
    return M
MAT={'canopy':mat('kl canopy',(0.03,0.03,0.032),.45,.6),'soffit':mat('kl downlight',(1,1,1),.5,0,(1,0.86,0.62),1.2),
     'stone':mat('kl stone',(0.6,0.57,0.5),.7),'rail':mat('kl rail',(0.02,0.02,0.02),.4,.8),'deck':mat('kl balcony',(0.35,0.34,0.32),.8)}
for k in ['bigsky','mcfadden','howl','johnny','kclive']: MAT['sign_'+k]=mat('blade '+k,(1,1,1),.5,0,None,1.6,'b_'+k+'.png')
BM={}
def bm_(key): return BM.setdefault(key,bmesh.new())
def box(key,a,t,n,u0,u1,o0,o1,z0,z1):
    bm=bm_(key); v=[bm.verts.new(a+t*u+n*o+UP*z) for (u,o,z) in [(u0,o0,z0),(u1,o0,z0),(u1,o1,z0),(u0,o1,z0),(u0,o0,z1),(u1,o0,z1),(u1,o1,z1),(u0,o1,z1)]]
    for f in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]: bm.faces.new([v[i] for i in f])
def sign(key,a,t,n,u,z0,z1,depth=1.0):   # blade sign perpendicular to wall, textured both faces
    bm=bm_(key); uvl=bm.loops.layers.uv.verify()
    for side in (-0.06,0.06):
        p=[a+t*(u+side)+n*o+UP*z for (o,z) in [(0.3,z0),(0.3+depth,z0),(0.3+depth,z1),(0.3,z1)]]
        vs=[bm.verts.new(x) for x in (p if side>0 else p[::-1])]; f=bm.faces.new(vs)
        uvs=[(0,0),(1,0),(1,1),(0,1)] if side>0 else [(0,1),(1,1),(1,0),(0,0)]
        for l,(x,y) in zip(f.loops,uvs): l[uvl].uv=(x,y)
    box((key[0],'rail'),a,t,n,u-0.04,u+0.04,0,0.35+depth,z1,z1+0.08)
B='Building 186583444'
E={tuple(e['mid']):e for e in F[B]['edges']}
def edge(mid):
    e=E[mid]; a=Vector((*e['a'],0)); b=Vector((*e['b'],0)); return a,(b-a).normalized(),Vector((*e['n'],0)).normalized(),(b-a).length
H=F[B]['h']
for mid in [(-9.9,-72.0),(-30.8,-30.5),(-67.7,-28.4),(-84.6,-67.5)]:
    a,t,n,L=edge(mid)
    box((B,'stone'),a,t,n,0,L,-0.05,0.12,0,0.55); box((B,'stone'),a,t,n,0,L,-0.05,0.32,H-0.55,H)
    if mid==(-9.9,-72.0):   # Grand: alternating canopies and upper balconies (bars' terraces)
        segs=[(1,17,'c'),(18,32,'b'),(33,49,'c'),(50,64,'b'),(65,L-1,'c')]
    else: segs=[(1,L-1,'c')]
    for u0,u1,k in segs:
        if k=='c':
            box((B,'canopy'),a,t,n,u0,u1,0,2.4,4.0,4.2); box((B,'canopy'),a,t,n,u0,u1,2.25,2.4,3.85,4.4)
            box((B,'soffit'),a,t,n,u0+0.3,u1-0.3,0.8,0.95,3.98,4.0)
        else:
            box((B,'deck'),a,t,n,u0,u1,0,2.2,4.45,4.65)
            box((B,'rail'),a,t,n,u0,u1,2.1,2.2,5.6,5.7)
            u=u0
            while u<=u1: box((B,'rail'),a,t,n,u-0.03,u+0.03,2.1,2.18,4.65,5.6); u+=1.2
            for uu in (u0+0.2,u1-0.2): box((B,'rail'),a,t,n,uu-0.1,uu+0.1,1.95,2.15,0,4.45)   # posts
a,t,n,L=edge((-9.9,-72.0))
for u,k in [(8,'kclive'),(25,'johnny'),(42,'mcfadden'),(58,'howl')]: sign((B,'sign_'+k),a,t,n,u,5.0,9.6)
a,t,n,L=edge((-30.8,-30.5)); sign((B,'sign_bigsky'),a,t,n,L-6,4.8,9.8)
for (bld,k),bm in BM.items():
    me=bpy.data.meshes.new(f'HD {bld} - {k}'); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k])
    ob=bpy.data.objects.new(f'HD {bld} - {k}',me); bpy.context.scene.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/kclive_hd.glb',export_format='GLB',use_selection=True)
print(len(BM))
