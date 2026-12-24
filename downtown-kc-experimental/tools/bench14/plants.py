"""Leaf, flower and big-leaf assets for 14th Street, rendered from real geometry in headless Blender.
Flowers: Poly Haven 'Periwinkle Plant'. Big leaves: 'Calathea Orbifolia 01'. Both CC0 scans.
Tree shoots: fan-shaped ginkgo leaves modelled here, because no CC0 ginkgo scan was available."""
import bpy,sys,math,json,os,numpy as np
from mathutils import Vector,Matrix,Euler
PH='/home/claude/work/ph/';OUT='/home/claude/work/plants/';os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(3014);U=rng.uniform
def reset(res,scale,elev=0,samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=False;sc.render.resolution_x,sc.render.resolution_y=res;sc.render.film_transparent=True
    sc.view_settings.view_transform='Raw';w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=scale;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);e=math.radians(elev);o.location=(0,-6*math.cos(e),6*math.sin(e));o.rotation_euler=(math.pi/2-e,0,0);sc.camera=o
    vl=sc.view_layers[0];vl.use_pass_normal=True;vl.use_pass_diffuse_color=True;return sc
def shoot(sc,name):
    """Color times soft shading, plus camera-space normals, as float arrays."""
    sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER' if hasattr(sc.render.image_settings,'media_type') is False else sc.render.image_settings.file_format
    try:sc.render.image_settings.media_type='MULTI_LAYER_IMAGE'
    except Exception:pass
    sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER';sc.render.filepath=OUT+name+'.exr';bpy.ops.render.render(write_still=True)
    m=bpy.data.materials.new('N');m.use_nodes=True;t=m.node_tree;t.nodes.clear();g=t.nodes.new('ShaderNodeNewGeometry');v=t.nodes.new('ShaderNodeVectorTransform');v.vector_type='NORMAL';v.convert_from='WORLD';v.convert_to='CAMERA';e=t.nodes.new('ShaderNodeEmission');o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(g.outputs['Normal'],v.inputs[0]);t.links.new(v.outputs[0],e.inputs[0]);t.links.new(e.outputs[0],o.inputs[0])
    a=t.nodes.new('ShaderNodeVectorMath');a.operation='MULTIPLY_ADD';a.inputs[1].default_value=(.5,.5,.5);a.inputs[2].default_value=(.5,.5,.5);t.links.new(v.outputs[0],a.inputs[0]);t.links.new(a.outputs[0],e.inputs[0])
    n=sc.cycles.samples;sc.cycles.samples=10;sc.view_layers[0].material_override=m;sc.render.filepath=OUT+name+'_n.exr';bpy.ops.render.render(write_still=True);sc.view_layers[0].material_override=None;sc.cycles.samples=n;print('rendered',name,flush=True)
def mat(name,tex=None,color=(.2,.3,.08),hue=None,trans=.35,vary=.12):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new;o=N('ShaderNodeOutputMaterial');d=N('ShaderNodeBsdfDiffuse');src=None
    if tex is not None:
        i=N('ShaderNodeTexImage');i.image=bpy.data.images.load(tex,check_existing=True);src=i.outputs[0]
        if hue:src=hue(t,src)
    else:
        r=N('ShaderNodeRGB');r.outputs[0].default_value=(*color,1);src=r.outputs[0]
    a=N('ShaderNodeAttribute');a.attribute_name='tone';mx=N('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;L(src,mx.inputs[6]);L(a.outputs['Color'],mx.inputs[7]);L(mx.outputs[2],d.inputs[0])
    tl=N('ShaderNodeBsdfTranslucent');L(mx.outputs[2],tl.inputs[0]);s=N('ShaderNodeMixShader');s.inputs[0].default_value=trans;L(d.outputs[0],s.inputs[1]);L(tl.outputs[0],s.inputs[2]);L(s.outputs[0],o.inputs[0]);return m
def tone(me,c):
    a=me.color_attributes.new('tone','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.tile([*c,1],(len(me.vertices),1)).astype(np.float32).ravel())
def bigger(me,k):
    """Garden vinca carries more bloom than the scanned wild plant, so petals grow by k about each flower's center."""
    import bmesh;b=bmesh.new();b.from_mesh(me);uv=b.loops.layers.uv.active;b.verts.ensure_lookup_table();seen=set();n=0;g=[]
    for v in b.verts:
        if v.index in seen:continue
        st=[v];c=[]
        while st:
            w=st.pop()
            if w.index in seen:continue
            seen.add(w.index);c.append(w);st+=[e.other_vert(w) for e in w.link_edges if e.other_vert(w).index not in seen]
        l=[q[uv].uv for w in c[:12] for q in w.link_loops]
        if not l:continue
        u=sum(a[0] for a in l)/len(l);t=1-sum(a[1] for a in l)/len(l)
        if .27<u<.55 and .22<t<.51 or .78<u<.98 and .58<t<.79:g.append((sum((w.co for w in c),Vector())/len(c),c))
    while g:   # petals within 2 cm of each other are one flower
        m,c=g.pop();f=[(m,c)]+[q for q in g if (q[0]-m).length<.024];g=[q for q in g if (q[0]-m).length>=.024];m=sum((q[0] for q in f),Vector())/len(f);n+=1
        for q in f:
            for w in q[1]:w.co=m+(w.co-m)*k+Vector((0,0,.008))
    b.to_mesh(me);b.free();print('flowers enlarged',n)
def load(name):
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{PH}{name}/{name}.gltf');r=[]
    for o in [o for o in bpy.data.objects if o not in b]:
        if o.type=='MESH':
            o.data.transform(o.matrix_world);v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);base=v[v[:,2]<v[:,2].min()+.02].mean(0);o.data.transform(Matrix.Translation((-base[0],-base[1],-v[:,2].min())));r.append(o.data)
        bpy.data.objects.remove(o)
    return r
def put(me,M,m,c=(1,1,1)):
    q=me.copy();q.transform(M);q.materials.clear();q.materials.append(m);tone(q,c);o=bpy.data.objects.new('p',q);bpy.context.scene.collection.objects.link(o)
# --- ginkgo shoots -------------------------------------------------------------------------------
def leafmesh():
    P=[(0,0,0),(-.05,-.0,.42)]   # stalk is drawn by the twig
    v=[];f=[];n=9;v.append((0,0,0))
    for ring,rr in((0,.55),(1,1.)):
        for k in range(n+1):
            a=(k/n-.5)*math.radians(128);r=rr*(1-.10*math.exp(-((k/n-.5)/.05)**2) if ring else 1)*(1+.035*math.sin(k*2.6)*ring);v.append((math.sin(a)*r,.16*(abs(k/n-.5)*2)**2*rr+.05*math.sin(k*1.7)*ring,math.cos(a)*r))
    for k in range(n):f.append((0,1+k,2+k));f.append((1+k,2+n+k,3+n+k,2+k))
    me=bpy.data.meshes.new('leaf');me.from_pydata(v,[],f);me.update();[setattr(p,'use_smooth',True) for p in me.polygons];return me
def shoots():
    for var in range(2):
        sc=reset((512,512),1.12,8,40);lf=leafmesh();g=mat('g',color=(.155,.215,.052),trans=.42);tw=mat('t',color=(.16,.11,.07),trans=0)
        def twig(a,b,r):
            d=Vector(b)-Vector(a);bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=r,depth=d.length);o=bpy.context.object;o.matrix_world=Matrix.Translation((Vector(a)+Vector(b))/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4();o.data.materials.append(tw);tone(o.data,(1,1,1))
        pts=[];root=Vector((0,0,-.54))
        def grow(a,d,l,r,n):
            for s in range(4):
                b=a+d*(l/4);twig(a,b,r)
                for k in range(3):pts.append((a.lerp(b,(k+.5)/3),d.copy()))
                if n:
                    for sg in(-1,1):
                        e=(d*.72+Vector((sg*U(.45,1.15),U(-.8,.8),U(-.15,.5)))).normalized();grow(b,e,l*U(.40,.72)*(1.05-.15*s),r*.55,n-1)
                a=b;d=(d+Vector((U(-.16,.16),U(-.2,.2),U(-.02,.12)))).normalized();r*=.8
        for a,l in((U(-.08,.08),.78),(-.62,.62),(.62,.62),(-1.12,.40),(1.12,.40)):grow(root+Vector((0,0,.03+.10*abs(a))),Vector((math.sin(a),U(-.25,.25),math.cos(a))).normalized(),l,.008,2)
        for p,d in pts:
            for k in range(1):
                s=U(.021,.036);e=Euler((U(-.7,1.5),U(-.9,.9),U(0,6.28)));q=p+Vector((U(-.06,.06),U(-.06,.06),U(-.05,.05)));h=U(-1,1);t=U(.72,1.22)
                put(lf,Matrix.Translation(q)@e.to_matrix().to_4x4()@Matrix.Diagonal((s,s,s,1)),g,(t*(1+.10*h),t,t*(1-.25*h)))
        print('leaves',len(pts));shoot(sc,f'shoot{var}')
    # a whole clump for the distant trees
    sc=reset((512,512),2.1,6,32);lf=leafmesh();g=mat('g',color=(.155,.215,.052),trans=.42)
    for k in range(9500):
        c=int(U(0,40));r=np.random.default_rng(c);ct=Vector((r.uniform(-.74,.74),r.uniform(-.5,.5),r.uniform(-.74,.74)));p=ct+Vector(np.clip(rng.normal(0,.135,3),-.36,.36))
        s=U(.020,.034);t=U(.70,1.22);h=U(-1,1);put(lf,Matrix.Translation(p)@Euler((U(-.7,1.5),U(-.9,.9),U(0,6.28))).to_matrix().to_4x4()@Matrix.Diagonal((s,s,s,1)),g,(t*(1+.1*h),t,t*(1-.25*h)))
    shoot(sc,'clump')
# --- flower banks ---------------------------------------------------------------------------------
def flowers():
    def tint(kind):
        def f(t,src):
            s=t.nodes.new('ShaderNodeSeparateColor');s.mode='RGB';t.links.new(src,s.inputs[0]);# petals are the only part with more blue than green
            c=t.nodes.new('ShaderNodeMath');c.operation='SUBTRACT';t.links.new(s.outputs[2],c.inputs[0]);t.links.new(s.outputs[1],c.inputs[1]);g=t.nodes.new('ShaderNodeMath');g.operation='MULTIPLY';g.use_clamp=True;g.inputs[1].default_value=9;t.links.new(c.outputs[0],g.inputs[0])
            l=t.nodes.new('ShaderNodeRGBToBW');t.links.new(src,l.inputs[0]);k=t.nodes.new('ShaderNodeMath');k.operation='MULTIPLY_ADD';k.inputs[1].default_value=.9;k.inputs[2].default_value=.42;t.links.new(l.outputs[0],k.inputs[0])
            v=t.nodes.new('ShaderNodeCombineColor');[t.links.new(k.outputs[0],v.inputs[i]) for i in range(3)];m=t.nodes.new('ShaderNodeMix');m.data_type='RGBA';m.blend_type='MULTIPLY';m.inputs[0].default_value=1;t.links.new(v.outputs[0],m.inputs[6]);m.inputs[7].default_value={'white':(.92,.92,.90,1),'pink':(.80,.10,.42,1),'pale':(.85,.48,.68,1),'green':(.20,.34,.07,1)}[kind]
            o=t.nodes.new('ShaderNodeMix');o.data_type='RGBA';t.links.new(g.outputs[0],o.inputs[0]);b=t.nodes.new('ShaderNodeMix');b.data_type='RGBA';b.blend_type='MULTIPLY';b.inputs[0].default_value=1;b.inputs[7].default_value=(.46,.86,.5,1);t.links.new(src,b.inputs[6]);t.links.new(b.outputs[2],o.inputs[6]);t.links.new(m.outputs[2],o.inputs[7]);return o.outputs[2]
        return f
    for kind in('white','pink','pale','green'):
        sc=reset((512,512),.56,38,40);src=load('periwinkle_plant');[bigger(q,1.0 if kind=='green' else 1.9) for q in src];m=mat(kind,PH+'periwinkle_plant/textures/periwinkle_plant_diff_1k.jpg',hue=tint(kind),trans=.3)
        for k in range(104):
            a=U(0,6.28);d=.235*math.sqrt(U(0,1));me=src[int(U(0,4))];h=max(v.co.z for v in me.vertices);s=U(.13,.20)/h
            put(me,Matrix.Translation((d*math.cos(a),d*math.sin(a)*1.0,-.10-.3*d+U(-.02,.02)))@Euler((U(-.35,.35)-d*math.sin(a)*2.0,U(-.35,.35)+d*math.cos(a)*2.0,U(0,6.28))).to_matrix().to_4x4()@Matrix.Diagonal((s,s,s,1)),m,(U(.85,1.1),)*3)
        shoot(sc,'flower_'+kind)
# --- elephant ears: scanned leaves on tall stalks ---------------------------------------------------
def ears():
    bpy.ops.wm.read_factory_settings(use_empty=True);src=load('calathea_orbifolia_01');import bmesh;leaves=[]
    for me in src:
        b=bmesh.new();b.from_mesh(me);b.verts.ensure_lookup_table();seen=set();isl=[]
        for v in b.verts:
            if v.index in seen:continue
            st=[v];c=[]
            while st:
                w=st.pop()
                if w.index in seen:continue
                seen.add(w.index);c.append(w.index);st+= [e.other_vert(w) for e in w.link_edges if e.other_vert(w).index not in seen]
            isl.append(c)
        co=np.array([v.co[:] for v in b.verts])
        for c in isl:
            p=co[c];s=np.linalg.svd(p-p.mean(0),compute_uv=False);print(me.name,len(c),np.round(p.max(0)-p.min(0),3),np.round(s/np.sqrt(len(c)),3))
        b.free()
what=sys.argv[1:] or ['shoots','flowers']
for w in what:globals()[w]()
