"""Phase C. Computes all light for 14th Street, Main to Walnut, from scratch in Blender Cycles.
Outputs, linear float: per surface sheet the irradiance/pi arriving from the open sky plus every bounce of sky and sun
(no direct sun, the game adds that live), the sky/sun masks, and a grid of light probes for everything that has no sheet or moves."""
import bpy,json,sys,time,math,os,numpy as np
from mathutils import Vector
E=sys.argv[1]+'/';OUT=sys.argv[2]+'/';Q=float(sys.argv[3]);TIMES=sys.argv[4].split(',');os.makedirs(OUT,exist_ok=True);T0=time.time()
def log(*a):print(f'[{time.time()-T0:7.1f}s]',*a,flush=True)
J=json.load(open(E+'exp.json'));P=J['parts'];B=np.fromfile(E+'exp.bin',np.float32)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES'
pr=bpy.context.preferences.addons['cycles'].preferences
for kind in('OPTIX','CUDA'):
    try:
        pr.compute_device_type=kind;pr.get_devices();d=[x for x in pr.devices if x.type==kind]
        if d:
            for x in pr.devices:x.use=x.type==kind
            sc.cycles.device='GPU';log('device',kind,[x.name for x in d]);break
    except Exception as e:log(kind,'unavailable',repr(e)[:100])
else:log('device CPU')
log('blender',bpy.app.version_string)
sc.cycles.max_bounces=10;sc.cycles.diffuse_bounces=8;sc.cycles.transparent_max_bounces=32;sc.cycles.use_adaptive_sampling=False;sc.cycles.sample_clamp_indirect=8
imgs={}
def image(u,noncolor=False):
    f=E+'tex/'+u+'.png'
    if not os.path.exists(f):return None
    if u not in imgs:imgs[u]=bpy.data.images.load(f)
    return imgs[u]
NEW=json.load(open(E+'albedo.json')) if os.path.exists(E+'albedo.json') else {}   # new pictures for surfaces repainted after export: name -> file
LEAF=('leaves','Vinca','plants green','hedges','boxwood','Shrubs','ears','Elephant')
def material(p,i):
    m=bpy.data.materials.new(f'm{i}');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;o=N('ShaderNodeOutputMaterial');d=N('ShaderNodeBsdfDiffuse')
    c=N('ShaderNodeVertexColor');c.layer_name='col';mul=N('ShaderNodeMix');mul.data_type='RGBA';mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1
    k=p['color'];k=[max(.015,min(.82,x*(.6 if p['metal']>.5 else 1))) for x in k];mul.inputs[6].default_value=(*k,1);t.links.new(c.outputs[0],mul.inputs[7]);last=mul.outputs[2];tex=None
    im=None
    if p['msrc'] in NEW:im=bpy.data.images.load(E+NEW[p['msrc']],check_existing=True)
    elif p['map']:im=image(p['map'])
    if im:
        tex=N('ShaderNodeTexImage');tex.image=im;uv=N('ShaderNodeUVMap');uv.uv_map='uv';t.links.new(uv.outputs[0],tex.inputs[0]);m2=N('ShaderNodeMix');m2.data_type='RGBA';m2.blend_type='MULTIPLY';m2.inputs[0].default_value=1;t.links.new(last,m2.inputs[6]);t.links.new(tex.outputs[0],m2.inputs[7]);last=m2.outputs[2]
    t.links.new(last,d.inputs[0]);out=d.outputs[0]
    if any(s in p['name'] for s in LEAF):
        tl=N('ShaderNodeBsdfTranslucent');t.links.new(last,tl.inputs[0]);mx=N('ShaderNodeMixShader');mx.inputs[0].default_value=.38;t.links.new(out,mx.inputs[1]);t.links.new(tl.outputs[0],mx.inputs[2]);out=mx.outputs[0]
    if sum(p['em'])>.02 and ('soffit' in p['name'] or 'lamp' in p['name'].lower() or 'light' in p['name'].lower()):
        em=N('ShaderNodeEmission');em.inputs[0].default_value=(*p['em'],1);ad=N('ShaderNodeAddShader');t.links.new(out,ad.inputs[0]);t.links.new(em.outputs[0],ad.inputs[1]);out=ad.outputs[0]
    if p['alpha']>0 and tex:
        g=N('ShaderNodeMath');g.operation='GREATER_THAN';g.inputs[1].default_value=p['alpha'];t.links.new(tex.outputs[1],g.inputs[0]);tr=N('ShaderNodeBsdfTransparent');mx=N('ShaderNodeMixShader');t.links.new(g.outputs[0],mx.inputs[0]);t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(out,mx.inputs[2]);out=mx.outputs[0]
    elif p['op']<.95:
        tr=N('ShaderNodeBsdfTransparent');mx=N('ShaderNodeMixShader');mx.inputs[0].default_value=.3;t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(out,mx.inputs[2]);out=mx.outputs[0]
    t.links.new(out,o.inputs[0]);return m
at=0;SETS={'ground':[],'walls':[]};MOVES=('Parked cars','Traffic')
for i,p in enumerate(P):
    v=p['verts'];x=B[at:at+3*v].reshape(-1,3);uv=B[at+3*v:at+5*v];u1=B[at+5*v:at+7*v];col=B[at+7*v:at+10*v].reshape(-1,3);at+=10*v
    me=bpy.data.meshes.new(f'p{i}');X=np.stack([x[:,0]+140,-(x[:,2]-164),x[:,1]],1).astype(np.float32);n=v//3
    me.vertices.add(v);me.vertices.foreach_set('co',X.ravel());me.loops.add(v);me.loops.foreach_set('vertex_index',np.arange(v,dtype=np.int32));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(0,v,3,dtype=np.int32));me.update(calc_edges=True)
    U=uv.reshape(-1,2).copy()
    if p['rep']:U=U*p['rep'][:2]+p['rep'][2:]
    if not p['flip']:U[:,1]=1-U[:,1]
    me.uv_layers.new(name='uv').data.foreach_set('uv',U.ravel().astype(np.float32))
    ca=me.color_attributes.new(name='col',type='FLOAT_COLOR',domain='CORNER');ca.data.foreach_set('color',np.c_[col,np.ones(v)].astype(np.float32).ravel())
    me.materials.append(material(p,i));o=bpy.data.objects.new(p['name'],me);sc.collection.objects.link(o);o['cast']=p['cast']
    if p['b14'] and (np.ptp(u1.reshape(-1,2),0)>1e-3).all() and p['mname'] in('14th street','14th pavers','14th brick','14th brick, weathered','14th cast stone'):
        l=u1.reshape(-1,2).copy();l[:,1]=l[:,1] if False else l[:,1];me.uv_layers.new(name='bake').data.foreach_set('uv',l.ravel().astype(np.float32))
        SETS['ground' if p['mname'] in('14th street','14th pavers') else 'walls'].append(o)
log('scene',len(sc.collection.objects),{k:len(v) for k,v in SETS.items()})
# --- light, matched to the game's own sun, sky picture and fill light
LOOK={'day':dict(dir=(.553,.742,.376),sun=0xffe9d2,upper=0xc6ddff,key=2.37,fill=.53,ibl=.72),
 'overcast':dict(dir=(.553,.742,.376),sun=0xf7f8fa,upper=0xe3e8ef,key=.46,fill=1.01,ibl=.64),
 'golden':dict(dir=(-.887,.273,.36),sun=0xffb56d,upper=0xbdd5ff,key=3.24,fill=.42,ibl=.52)}
lin=lambda h:np.array([((h>>s&255)/255)**2.2 for s in(16,8,0)])
R=np.array(J['rot']).reshape(4,4).T[:3,:3]      # site to world
hdr=bpy.data.images.load(E+'sky.hdr');W,H=hdr.size;px=np.empty(W*H*4,np.float32);hdr.pixels.foreach_get(px);px=np.minimum(px.reshape(H,W,4)[...,:3],14.)   # the sun disk is left to the sun lamp
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;nt=wd.node_tree;bg=nt.nodes['Background'];env=nt.nodes.new('ShaderNodeTexEnvironment');nt.links.new(env.outputs[0],bg.inputs[0])
def sky(L,rot):
    w,h=1024,512;u=(np.arange(w)+.5)/w;v=(np.arange(h)+.5)/h;ph=(.5-u)*2*np.pi;th=(v-.5)*np.pi;ph,th=np.meshgrid(ph,th)
    d=np.stack([np.cos(th)*np.cos(ph),np.cos(th)*np.sin(ph),np.sin(th)],-1);s=np.stack([d[...,0],d[...,2],-d[...,1]],-1)@R.T   # blender to site to world
    # three rotates the environment by -rot when it looks a direction up
    c_,s_=np.cos(rot),np.sin(rot);x=s[...,0]*c_-s[...,2]*s_;z=s[...,0]*s_+s[...,2]*c_
    iu=((np.arctan2(z,x)/(2*np.pi)+.5)*W).astype(int)%W;iv=np.clip(((np.arcsin(np.clip(s[...,1],-1,1))/np.pi+.5)*H).astype(int),0,H-1)
    a=px[iv,iu]*L['ibl']+np.where(s[...,1:2]>0,lin(L['upper'])*L['fill']/np.pi,0);im=bpy.data.images.new('sky',w,h,float_buffer=True,alpha=False);im.colorspace_settings.name='Non-Color' if 'Non-Color' in [i.name for i in im.colorspace_settings.bl_rna.properties['name'].enum_items] else im.colorspace_settings.name
    im.pixels.foreach_set(np.dstack([a,np.ones((h,w))]).astype(np.float32).ravel());im.update();env.image=im;return a.mean((0,1))
sun=bpy.data.lights.new('sun','SUN');so=bpy.data.objects.new('sun',sun);sc.collection.objects.link(so)
def aim(d,a=.9):
    s=np.array(d)/np.linalg.norm(d)@R;so.rotation_euler=Vector((s[0],-s[2],s[1])).to_track_quat('Z','Y').to_euler();sun.angle=math.radians(a)
def bake(objs,size,samples,filt,name,lay='bake'):
    t=time.time();im=bpy.data.images.new(name,size[0],size[1],float_buffer=True,alpha=True);im.generated_color=(0,0,0,0)
    for o in objs:
        nt=o.data.materials[0].node_tree;k=nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage');k.name='BAKE';k.image=im
        for n in nt.nodes:n.select=False
        k.select=True;nt.nodes.active=k;o.data.uv_layers.active=o.data.uv_layers[lay]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];sc.cycles.samples=max(8,int(samples*Q))
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=filt,margin=8,margin_type='EXTEND',use_clear=True)
    a=np.empty(size[0]*size[1]*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(size[1],size[0],4).copy();bpy.data.images.remove(im);np.save(OUT+name+'.npy',a.astype(np.float16));log('baked',name,size,'samples',sc.cycles.samples,'took',round(time.time()-t,1),'s mean',a[...,:3].mean((0,1)).round(4).tolist(),'filled',round(float((a[...,3]>0).mean()),3));return a
def white(s):
    im=bpy.data.images.new('white',8,4,float_buffer=True);im.pixels.foreach_set(np.full(128,s,np.float32));im.update();env.image=im
# some source walls are wound inside out: keep the side that sees more sky
white(1);sun.energy=0;objs=SETS['walls'];sz=(1024,1024);sides=[]
for k in(0,1):
    sides.append(bake(objs,sz,48/Q,{'DIRECT'},f'side{k}')[...,0]);[o.data.flip_normals() for o in objs]
import bmesh   # one decision per flat facade plane, weighted by area, so slivers never flip on their own
flipped=0
for o in objs:
    me=o.data;F=len(me.polygons);q=np.empty(len(me.loops)*2,np.float32);me.uv_layers['bake'].data.foreach_get('uv',q);q=q.reshape(-1,3,2);nr=np.empty(F*3,np.float32);me.polygons.foreach_get('normal',nr);nr=nr.reshape(-1,3);ce=np.empty(F*3,np.float32);me.polygons.foreach_get('center',ce);ce=ce.reshape(-1,3);ar=np.empty(F,np.float32);me.polygons.foreach_get('area',ar)
    sg=np.where(np.abs(nr[:,0])>.3,np.sign(nr[:,0]),np.where(np.abs(nr[:,1])>.3,np.sign(nr[:,1]),np.sign(nr[:,2])));sg[sg==0]=1;cn=nr*sg[:,None];key=np.c_[(cn*12).round(),((cn*ce).sum(1)*50).round()].astype(int)
    v=[np.zeros(F),np.zeros(F)]
    for w in((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7),(.45,.45,.1),(.1,.45,.45),(.45,.1,.45)):
        ix=np.clip(((q*np.array(w)[None,:,None]).sum(1)*1024).astype(int),0,1023)
        for j in(0,1):v[j]+=sides[j][ix[:,1],ix[:,0]]
    front=np.where(sg>0,v[0],v[1]);back=np.where(sg>0,v[1],v[0]);_,g=np.unique(key,axis=0,return_inverse=True);g=g.ravel();win=np.where(np.bincount(g,front*ar)>=np.bincount(g,back*ar),1,-1)[g];fl=np.nonzero(win!=sg)[0];flipped+=len(fl)
    if len(fl):
        bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();[bm.faces[int(i)].normal_flip() for i in fl];bm.to_mesh(me);bm.free()
log('walls turned outward',flipped)
# --- light probes: tiny six-sided boxes that nothing else can see
GU=np.arange(-58,41,2.);GV=np.arange(-17,19.1,2.);GT=np.arange(6);GY=2**(GT*.7)-.85
n_=np.hypot(1,.055);UU=np.array([1,.055])/n_;VV=np.array([-.055,1])/n_;O=np.array([-139.6,164.45])
nx,ny,nz=len(GU),len(GY),len(GV);tot=nx*ny*nz*6;AW=nx*6*4;AH=ny*nz*4   # 4 x 4 pixels a face, averaged afterwards
vs=[];uvs=[];s=.02;ax=[np.array(a,float) for a in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))]
def tob(p):return np.array([p[0]+140,-(p[2]-164),p[1]])
for iz,w in enumerate(GV):
    for iy,y in enumerate(GY):
        for ixx,u in enumerate(GU):
            xz=O+u*UU+w*VV;c=np.array([xz[0],y,xz[1]])
            for f,a in enumerate(ax):
                t1=np.array([0,1,0.]) if abs(a[1])<.5 else np.array([1,0,0.]);t2=np.cross(a,t1);q=[c+a*s+(i*t1+j*t2)*s for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];q=[tob(z) for z in q]
                nn=np.cross(q[1]-q[0],q[2]-q[0]);ab=tob(c+a)-tob(c)
                if nn@ab<0:q=q[::-1]
                X0=(ixx*6+f)*4;Y0=(iz*ny+iy)*4;r=[(X0,Y0),(X0+4,Y0),(X0+4,Y0+4),(X0,Y0+4)]
                vs+=q;uvs+=[(a_/AW,b_/AH) for a_,b_ in r]
me=bpy.data.meshes.new('probes');nf=len(vs)//4;me.vertices.add(len(vs));me.vertices.foreach_set('co',np.array(vs,np.float32).ravel());me.loops.add(len(vs));me.loops.foreach_set('vertex_index',np.arange(len(vs),dtype=np.int32));me.polygons.add(nf);me.polygons.foreach_set('loop_start',np.arange(0,len(vs),4,dtype=np.int32));me.update(calc_edges=True);me.uv_layers.new(name='bake').data.foreach_set('uv',np.array(uvs,np.float32).ravel())
pm=bpy.data.materials.new('probe');pm.use_nodes=True;pm.node_tree.nodes.clear();oo=pm.node_tree.nodes.new('ShaderNodeOutputMaterial');dd=pm.node_tree.nodes.new('ShaderNodeBsdfDiffuse');dd.inputs[0].default_value=(1,1,1,1);pm.node_tree.links.new(dd.outputs[0],oo.inputs[0]);me.materials.append(pm)
po=bpy.data.objects.new('probes',me);sc.collection.objects.link(po)
for k in('visible_diffuse','visible_glossy','visible_transmission','visible_shadow','visible_volume_scatter'):setattr(po,k,False)
json.dump(dict(U=GU.tolist(),V=GV.tolist(),Y=GY.tolist(),shape=[nx,ny,nz],origin=O.tolist(),atlas=[AW,AH]),open(OUT+'probes.json','w'));log('probes',nx*ny*nz)
ONLY=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
sheets=[('ground',SETS['ground'],(2048,768)),('walls',SETS['walls'],(2048,2048))]
if ONLY:sheets=[x for x in sheets if x[0] in ONLY]
# masks: open sky, day sun, low sun
white(1);sun.energy=0
for nm,ob,z in sheets:bake(ob,z,256,{'DIRECT'},nm+'_sky')
if not ONLY:bake([po],(AW,AH),384,{'DIRECT'},'probe_sky')
white(0);sun.color=(1,1,1);sun.energy=math.pi
for t in('day','golden'):
    aim(LOOK[t]['dir'])
    for nm,ob,z in sheets:bake(ob,z,96,{'DIRECT'},f'{nm}_sun_{t}')
for t in TIMES:
    L=LOOK[t];rot=math.atan2(L['dir'][0],L['dir'][2])-.972544
    for nm,ob,z in sheets+([] if ONLY else [('probe',[po],(AW,AH))]):
        s=2 if nm=='probe' else 1
        log(t,'sky mean',sky(L,rot).round(3).tolist());sun.energy=0;a=bake(ob,z,512*s,{'DIRECT','INDIRECT'},f'{nm}_{t}_fromsky')
        white(0);aim(L['dir']);sun.color=(L_:=lin(L['sun'])).tolist();sun.energy=L['key'];b=bake(ob,z,512*s,{'INDIRECT'},f'{nm}_{t}_fromsun')
log('ALL DONE')
