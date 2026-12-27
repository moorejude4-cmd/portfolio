import bpy, bmesh, json, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
UP=Vector((0,0,1)); T='/home/claude/hd/tex/'; F=json.load(open('/home/claude/hd/fmst.json'))['1400 Main Street']
def mat(n,c,r=.5,m=0,e=None,es=0,tex=None,emit=False,nrm=None):
    M=bpy.data.materials.new('HD '+n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']
    if nrm:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+nrm); t.image.colorspace_settings.name='Non-Color'
        nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=1.0
        nt.links.new(t.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],b.inputs['Normal'])
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+tex); nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
        if emit: nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=es
    elif e: b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=es
    return M
MAT={'terra':mat('glazed terra cotta',(1,1,1),.5,tex='terra.png',nrm='terra_n.png'),
     'frieze':mat('garland frieze',(1,1,1),.55,tex='frieze.png',nrm='frieze_n.png'),
     'goc':mat('leaded oculus glass',(1,1,1),.18,0,tex='glass_oc.png'),'garch':mat('leaded arch glass',(1,1,1),.18,0,tex='glass_arch.png'),'dome':mat('green tile dome',(1,1,1),.5,.1,tex='dome.png'),
     'dark':mat('theater window',(0.03,0.04,0.05),.15,.6),'iron':mat('sign iron',(0.05,0.05,0.05),.5,.7),
     'sign':mat('mainstreet sign',(1,1,1),.5,0,None,1.2,'mainstreet.png',True),'roof':mat('green tile roof',(0.22,0.36,0.27),.55)}
objs=[]
def disc_uv(o,r):
    bm=bmesh.new(); bm.from_mesh(o.data); uvl=bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[uvl].uv=(l.vert.co.x/(2*r)+.5,l.vert.co.y/(2*r)+.5)
    bm.to_mesh(o.data); bm.free()
def halve(o):
    bm=bmesh.new(); bm.from_mesh(o.data)
    r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(0,-1,0),clear_outer=True)
    bm.to_mesh(o.data); bm.free()
def keep(o,k): o.data.materials.clear(); o.data.materials.append(MAT[k]); objs.append((o,k))
E={tuple(e['mid']):e for e in F['edges']}
east=E[(-210.1,-201.0)]; north=E[(-232.5,-167.2)]
corner=Vector((max(east['a'][0],east['b'][0]),max(north['a'][1],north['b'][1]),0))
c=corner+Vector((-6.2,-6.2,0)); R=7.6
def cyl(r,z0,z1,k,v=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=z1-z0,location=(c.x,c.y,(z0+z1)/2)); keep(bpy.context.active_object,k)
cyl(R,0,15.5,'terra'); cyl(R+0.7,15.5,17.0,'terra'); cyl(R+0.36,14.0,15.5,'frieze'); cyl(R+0.12,0,1.2,'terra')
cyl(6.7,17.0,22.2,'terra'); cyl(7.0,22.0,22.6,'terra')
bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=6.6,location=(c.x,c.y,22.4)); dome=bpy.context.active_object
dome.scale=(1,1,0.95); bpy.ops.object.transform_apply(scale=True)
bm=bmesh.new(); bm.from_mesh(dome.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z< -0.05],context='VERTS'); bm.to_mesh(dome.data); bm.free()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.sphere_project(); bpy.ops.object.mode_set(mode='OBJECT'); keep(dome,'dome')
bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=0.35,depth=1.6,location=(c.x,c.y,29.4)); keep(bpy.context.active_object,'iron')
bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=0.45,location=(c.x,c.y,30.4)); keep(bpy.context.active_object,'iron')
for i,ang in enumerate([45,135,225,315]):           # oculus windows + cartouches on attic drum
    a=math.radians(ang); d=Vector((math.cos(a),math.sin(a),0))
    p=c+d*6.72+UP*19.6
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=1.25,depth=0.3,location=p,rotation=(math.pi/2,0,a+math.pi/2)); disc_uv(bpy.context.active_object,1.25); keep(bpy.context.active_object,'goc')
    bpy.ops.mesh.primitive_torus_add(major_radius=1.35,minor_radius=0.22,location=c+d*6.8+UP*19.6,rotation=(math.pi/2,0,a+math.pi/2)); keep(bpy.context.active_object,'terra')
    a2=math.radians(ang+45); d2=Vector((math.cos(a2),math.sin(a2),0))
    bpy.ops.mesh.primitive_cube_add(location=c+d2*6.9+UP*19.8,scale=(0.6,0.6,1.8),rotation=(0,0,a2)); keep(bpy.context.active_object,'terra')
a=math.radians(45); d=Vector((math.cos(a),math.sin(a),0))       # arched street window facing the corner
bpy.ops.mesh.primitive_cube_add(location=c+d*(R+0.02)+UP*5.0,scale=(0.05,1.6,2.4),rotation=(0,0,a)); w=bpy.context.active_object
bm=bmesh.new(); bm.from_mesh(w.data); uvl=bm.loops.layers.uv.verify()
for f in bm.faces:
    for l in f.loops: l[uvl].uv=(l.vert.co.y/2+.5,l.vert.co.z/2+.5)
bm.to_mesh(w.data); bm.free(); keep(w,'garch')
bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=1.6,depth=0.12,location=c+d*(R+0.02)+UP*7.4,rotation=(math.pi/2,0,a+math.pi/2)); ob=bpy.context.active_object; disc_uv(ob,1.6); halve(ob); keep(ob,'garch')
bpy.ops.mesh.primitive_torus_add(major_radius=1.85,minor_radius=0.25,location=c+d*(R+0.1)+UP*7.4,rotation=(math.pi/2,0,a+math.pi/2)); ob=bpy.context.active_object; halve(ob); keep(ob,'terra')
def band(e,z0,z1,o,k):
    A=Vector((*e['a'],0)); B=Vector((*e['b'],0)); t=(B-A).normalized(); n=Vector((*e['n'],0)).normalized(); L=(B-A).length
    bpy.ops.mesh.primitive_cube_add(location=A+t*L/2+n*(o/2)+UP*(z0+z1)/2,scale=(L/2,o/2+0.01,(z1-z0)/2)); ob=bpy.context.active_object
    ob.rotation_euler=(0,0,math.atan2(t.y,t.x)); keep(ob,k); return A,t,n,L
for e in (east,north):
    band(e,15.5,17.0,0.7,'terra'); band(e,14.0,15.5,0.36,'frieze'); band(e,0,4.0,0.12,'terra'); band(e,22.6,25.0,0.35,'roof')
A,t,n,L=band(east,0,0.01,0.01,'terra')
u=L-12.0                                                     # MAINSTREET vertical sign near the corner on Main
p=A+t*u+n*3.0+UP*13.5
bpy.ops.mesh.primitive_cube_add(location=p,scale=(0.18,1.0,6.4),rotation=(0,0,math.atan2(t.y,t.x))); sg=bpy.context.active_object
bm=bmesh.new(); bm.from_mesh(sg.data); uvl=bm.loops.layers.uv.verify()
for f in bm.faces:
    nz=f.normal
    for l in f.loops:
        co=l.vert.co; l[uvl].uv=(((co.y if nz.x>0 else -co.y)/2.0+0.5) if abs(nz.x)>0.5 else 0.5,(co.z/12.8+0.5))
bm.to_mesh(sg.data); bm.free(); keep(sg,'sign')
for z in (7.5,10,12.5,15,17.5,19.6):
    bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=0.06,depth=3.2,location=A+t*u+n*1.5+UP*z,rotation=(math.pi/2,0,math.atan2(t.y,t.x))); keep(bpy.context.active_object,'iron')
for k in MAT:
    sel=[o for o,kk in objs if kk==k]
    if not sel: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in sel: o.select_set(True)
    bpy.context.view_layer.objects.active=sel[0]
    if len(sel)>1: bpy.ops.object.join()
    o=bpy.context.active_object; o.name=f'HD 1400 Main Street - {k}'; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def world_uv(o,tw,th,z0=None):
    bm=bmesh.new(); bm.from_mesh(o.data); uvl=bm.loops.layers.uv.verify()
    for f in bm.faces:
        n=f.normal; fc=f.calc_center_median(); rad=Vector((fc.x-c.x,fc.y-c.y)).length
        if abs(n.z)>0.7:
            for l in f.loops: l[uvl].uv=(l.vert.co.x/tw,l.vert.co.y/tw)
            continue
        if rad<R+1.0:
            a0=math.atan2(fc.y-c.y,fc.x-c.x)
            for l in f.loops:
                co=l.vert.co; a=math.atan2(co.y-c.y,co.x-c.x)
                a+=2*math.pi*round((a0-a)/(2*math.pi))
                l[uvl].uv=(a*rad/tw,((co.z-z0) if z0 is not None else co.z)/th)
        else:
            t=Vector((-n.y,n.x,0)).normalized()
            for l in f.loops:
                co=l.vert.co; l[uvl].uv=(co.dot(t)/tw,((co.z-z0) if z0 is not None else co.z)/th)
    bm.to_mesh(o.data); bm.free()
for o in bpy.data.objects:
    if o.name.endswith('- terra'): world_uv(o,2.4,2.4)
    if o.name.endswith('- frieze'): world_uv(o,9.0,1.5,14.0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/mainstreet_hd.glb',export_format='GLB',use_selection=True)
print([o.name for o in bpy.data.objects])
