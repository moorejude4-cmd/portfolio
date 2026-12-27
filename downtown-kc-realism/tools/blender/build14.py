import bpy, json, bmesh, json, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
F=json.load(open('/home/claude/hd/f14.json')); UP=Vector((0,0,1))
def mat(n,c,r=.5,m=0,e=None,es=0):
    M=bpy.data.materials.new('HD '+n); M.use_nodes=True; b=M.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if e: b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=es
    return M
MAT={'canopy':mat('district green canopy',(0.035,0.075,0.05),.45,.6),'soffit':mat('canopy downlight',(1,1,1),.5,0,(1,0.86,0.62),1.2),
     'stone':mat('cast stone band',(0.62,0.58,0.5),.7),'rod':mat('canopy rod',(0.03,0.03,0.03),.4,.8)}
BM={}
def box(key,P0,t,n,u0,u1,o0,o1,z0,z1):
    bm=BM.setdefault(key,bmesh.new()); v=[]
    for (u,o,z) in [(u0,o0,z0),(u1,o0,z0),(u1,o1,z0),(u0,o1,z0),(u0,o0,z1),(u1,o0,z1),(u1,o1,z1),(u0,o1,z1)]:
        v.append(bm.verts.new(P0+t*u+n*o+UP*z))
    for f in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]: bm.faces.new([v[i] for i in f])
BIZ=json.load(open('/home/claude/portfolio/downtown-kc/assets/businesses.json'))['placed']
pick={'Building 14367343':[(-172.7,-152.5),(-152.8,-152.5)],'Building 1084359213':[(-75.3,-159.3),(-36.7,-161.6)],
      'Building 186583315':[(-117.5,-178.2),(-147.4,-176.7),(-178.6,-176.3)],'181 East 14th Street':[(-51.9,-181.5)]}
for name,mids in pick.items():
    for e in F[name]['edges']:
        if tuple(e['mid']) not in [tuple(m) for m in mids]: continue
        a=Vector((*e['a'],0)); b=Vector((*e['b'],0)); t=(b-a).normalized(); n=Vector((*e['n'],0)).normalized(); L=(b-a).length; H=F[name]['h']
        key=name
        # one canopy per storefront (photos: separate canopies with gaps, small height changes), mapped businesses first
        bays=[]
        for r in BIZ:
            if r['bay']['building']!=name: continue
            c=Vector((r['bay']['center'][0],-r['bay']['center'][1],0))-a
            u=c.dot(t)
            if abs(c.dot(n))<2.5 and 1<u<L-1: bays.append((u-r['bay']['width']/2-0.3,u+r['bay']['width']/2+0.3))
        bays.sort(); segs=[]; cur=0.6
        def fill(lo,hi):
            span=hi-lo
            if span<2.5: return
            k=max(1,round(span/8.0)); w=(span-(k-1)*0.9)/k
            for i in range(k): segs.append((lo+i*(w+0.9),lo+i*(w+0.9)+w))
        for b0,b1 in bays:
            b0=max(b0,cur); fill(cur,b0-0.9); segs.append((b0,min(b1,L-0.6))); cur=b1+0.9
        fill(cur,L-0.6)
        for i,(u0,u1) in enumerate(segs):
            dz=(0.0,0.18,-0.12,0.08)[i%4]; dep=(2.6,2.3,2.5,2.2)[i%4]
            box((key,'canopy'),a,t,n,u0,u1,0.0,dep,4.05+dz,4.25+dz)          # canopy deck
            box((key,'canopy'),a,t,n,u0,u1,dep-0.15,dep,3.85+dz,4.45+dz)     # front fascia (sign band)
            box((key,'soffit'),a,t,n,u0+0.3,u1-0.3,0.75,0.9,4.03+dz,4.05+dz); box((key,'soffit'),a,t,n,u0+0.3,u1-0.3,dep-0.75,dep-0.6,4.03+dz,4.05+dz)
            for u in (u0+0.8,u1-0.8):
                box((key,'rod'),a,t,n,u-0.03,u+0.03,0.05,dep-0.1,4.95+dz,5.0+dz)  # tie rods at each canopy end
        box((key,'stone'),a,t,n,0,L,-0.05,0.18,4.6,5.1)            # stone band above canopy
        box((key,'stone'),a,t,n,0,L,-0.05,0.12,0,0.55)             # stone water table
        box((key,'stone'),a,t,n,0,L,-0.05,0.32,H-0.55,H)            # cornice cap
for (bld,k),bm in BM.items():
    me=bpy.data.meshes.new(f'HD {bld} - {k}'); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k])
    ob=bpy.data.objects.new(f'HD {bld} - {k}',me); bpy.context.scene.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/streets14_hd.glb',export_format='GLB',use_selection=True)
print(len(BM))
