"""Bakes light for 14th Street in headless Blender (Cycles).
Red = open sky, green = sun by day, blue = low evening sun, and a separate bounce-light sheet per time of day."""
import bpy,json,sys,time,math,numpy as np
sys.path.insert(0,__file__.rsplit('/',1)[0])
from common import *
EXP='/home/claude/work/exp';OUT='/home/claude/work/bake/';import os;os.makedirs(OUT,exist_ok=True)
FAST='-f' in sys.argv
SKIP=('Parked','Contact','Shade','14th sidewalk','District guest','avaturn','Rain','Traffic','Streetcar','Tram','Cable','string bulbs','lamp_glow','District ','Concrete sidewalks','Roadside curbs','OSM ','Plaza','Road_','Walnut • road','Parking','litter','Main center','Main lane','Flangeways','Steel rail','Polished','Lane div')
P=json.load(open(EXP+'.json'));B=np.fromfile(EXP+'.bin',np.float32);WI=json.load(open(ROOT+'/assets/block14-walls.json'));WB=np.fromfile(ROOT+'/assets/block14-walls.bin',np.float32);w=0;WU={}
for n_,c in WI:WU.setdefault((n_,c),[]).append(WB[w:w+2*c].reshape(-1,2));w+=2*c
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.use_denoising=False
ALB={'14th benchmark • street':(.36,.35,.29),'14th benchmark • pavers':(.36,.23,.17),'14th benchmark • curb':(.36,.32,.24),'14th benchmark • iron':(.1,.07,.05),'14th benchmark • brick':(.36,.15,.08),'14th benchmark • stone':(.5,.42,.28)}
def material(p):
    m=bpy.data.materials.new(p['name'][:40]);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');d=t.nodes.new('ShaderNodeBsdfDiffuse');c=ALB.get(p['name']) or tuple(min(.8,max(.02,v)) for v in p['color'])
    if p['finish']=='b14' and 'stone' in p['name']:c=ALB['14th benchmark • stone']
    elif p['finish']=='b14' and p['name'].startswith('Building'):c=ALB['14th benchmark • brick']
    leaf=p['alpha']>0
    if leaf:c=(.10,.17,.05) if not ('flower' in p['name'].lower() or 'Vinca' in p['name']) else (.25,.24,.17)
    d.inputs[0].default_value=(*c,1);last=d.outputs[0]
    f=f"{'/home/claude/work/exp_tex/'}{p['map']}.png"
    if leaf and os.path.exists(f):
        im=t.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(f,check_existing=True);im.image.colorspace_settings.name='Non-Color';uv=t.nodes.new('ShaderNodeUVMap');uv.uv_map='uv';t.links.new(uv.outputs[0],im.inputs[0])
        g=t.nodes.new('ShaderNodeMath');g.operation='GREATER_THAN';g.inputs[1].default_value=p['alpha'];t.links.new(im.outputs['Alpha'],g.inputs[0])
        tr=t.nodes.new('ShaderNodeBsdfTransparent');mx=t.nodes.new('ShaderNodeMixShader');t.links.new(g.outputs[0],mx.inputs[0]);t.links.new(tr.outputs[0],mx.inputs[1])
        tl=t.nodes.new('ShaderNodeBsdfTranslucent');tl.inputs[0].default_value=(.16,.24,.05,1);ad=t.nodes.new('ShaderNodeMixShader');ad.inputs[0].default_value=.3;t.links.new(last,ad.inputs[1]);t.links.new(tl.outputs[0],ad.inputs[2]);t.links.new(ad.outputs[0],mx.inputs[2]);last=mx.outputs[0]
    elif p['op']<.95:
        tr=t.nodes.new('ShaderNodeBsdfTransparent');mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.25;t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(last,mx.inputs[2]);last=mx.outputs[0]
    t.links.new(last,o.inputs[0]);return m
at=0;ground=[];walls=[]
for p in P:
    v=p['verts'];x=B[at:at+3*v].reshape(-1,3);uv=B[at+3*v:at+5*v];u1=B[at+5*v:at+7*v];at+=7*v
    if p['name'].startswith(SKIP) or p['name']=='Ground' and False:continue
    me=bpy.data.meshes.new(p['name'][:50]);X=np.stack([x[:,0]+140,-(x[:,2]-164),x[:,1]],1).astype(np.float32);n=v//3
    me.vertices.add(v);me.vertices.foreach_set('co',X.ravel());me.loops.add(v);me.loops.foreach_set('vertex_index',np.arange(v,dtype=np.int32));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(0,v,3,dtype=np.int32));me.update(calc_edges=True)
    a=me.uv_layers.new(name='uv');a.data.foreach_set('uv',uv)
    b=None
    if p['name'].startswith('14th benchmark • ') and p['name'].split('• ')[1] in('street','pavers','curb','iron'):b=u1.copy()
    elif p['finish']=='b14' and WU.get((p['name'],v)):b=WU[(p['name'],v)].pop(0).ravel().copy()
    me.materials.append(material(p));o=bpy.data.objects.new(p['name'],me);sc.collection.objects.link(o)
    if b is not None:
        if p['name'] in('14th benchmark • iron','14th benchmark • curb'):o['skip']=1;continue
        l=me.uv_layers.new(name='bake');bb=b.reshape(-1,2);l.data.foreach_set('uv',bb.ravel())
        if p['name'] in ALB and p['name'].split('• ')[1] in('street','pavers'):ground.append(o)
        else:walls.append(o)
print('scene',len(sc.collection.objects),'ground',len(ground),'walls',len(walls),flush=True)
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];wd.light_settings.distance=14
sun=bpy.data.lights.new('sun','SUN');so=bpy.data.objects.new('sun',sun);sc.collection.objects.link(so)
from mathutils import Vector,Matrix
def aim(d,angle):
    r=math.radians(-.9979749486);x,y,z=d;x,z=x*math.cos(r)+z*math.sin(r),-x*math.sin(r)+z*math.cos(r)   # game to survey grid
    so.rotation_euler=Vector((x,-z,y)).to_track_quat('Z','Y').to_euler();sun.angle=math.radians(angle)
def bake(objs,kind,size,samples,filt=None,name=''):
    t=time.time();im=bpy.data.images.new(name,size[0],size[1],float_buffer=True,alpha=True);im.generated_color=(0,0,0,0)
    for o in objs:
        m=o.data.materials[0];nt=m.node_tree;k=nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage');k.name='BAKE';k.image=im;nt.nodes.active=k;o.data.uv_layers.active=o.data.uv_layers['bake']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];sc.cycles.samples=samples if not FAST else max(4,samples//8);sc.render.bake.margin=6;sc.render.bake.use_clear=True
    kw=dict(type=kind,margin=6)
    if filt:kw['pass_filter']=filt
    bpy.ops.object.bake(**kw);a=np.empty(size[0]*size[1]*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(size[1],size[0],4);np.save(OUT+name,a[...,:4].astype(np.float16));bpy.data.images.remove(im);print(name,round(time.time()-t),'s',float(a[...,:3].mean()),flush=True)
SETS=[('ground',ground,(2048,768)),('walls',walls,(1024,1024))]
only=[a for a in sys.argv if a in('ground','walls')] or ['ground','walls']
lin=lambda h:[((h>>s&255)/255)**2.2 for s in(16,8,0)]
for nm,objs,size in SETS:
    if nm not in only:continue
    if nm=='walls':   # some source walls are wound inside out. Test both sides quickly and keep the one that sees the sky
        sun.energy=0;bg.inputs[1].default_value=1;bg.inputs[0].default_value=(1,1,1,1);sides=[]
        for k in(0,1):
            bake(objs,'DIFFUSE',size,16 if not FAST else 64,{'DIRECT'},'side%d'%k);sides.append(np.load(OUT+'side%d.npy'%k)[...,0].astype(np.float32))
            for o in objs:o.data.flip_normals()
        sides=[sum(np.roll(np.roll(s,i,0),j,1) for i in(-2,-1,0,1,2) for j in(-2,-1,0,1,2))/25 for s in sides]
        for o in objs:
            me=o.data;uvs=np.empty(len(me.loops)*2,np.float32);me.uv_layers['bake'].data.foreach_get('uv',uvs);c=uvs.reshape(-1,3,2).mean(1);ix=np.clip((c*[size[0],size[1]]).astype(int),0,[size[0]-1,size[1]-1]);a,bk=[s[ix[:,1],ix[:,0]] for s in sides]
            fl=bk>a*1.15+.01;import bmesh;bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();[bm.faces[int(i)].normal_flip() for i in np.nonzero(fl)[0]];bm.to_mesh(me);bm.free();print(o.name,'flipped',int(fl.sum()),'of',len(fl))
    sun.energy=0;bg.inputs[1].default_value=1;bg.inputs[0].default_value=(1,1,1,1);sc.cycles.max_bounces=4;sc.cycles.transparent_max_bounces=24
    bake(objs,'DIFFUSE',size,160,{'DIRECT'},nm+'_ao')
    bg.inputs[1].default_value=0;sun.energy=math.pi;sun.color=(1,1,1)
    for t,d in(('day',(.553,.742,.376)),('golden',(-.887,.273,.36))):aim(d,.9);bake(objs,'DIFFUSE',size,32,{'DIRECT'},nm+'_sun_'+t)
    small=(size[0]//4,size[1]//4)
    for t,d,c,e,sky,L in(('day',(.553,.742,.376),0xffe9d2,2.37,(.62,.76,1.),.22),('golden',(-.887,.273,.36),0xffb56d,3.24,(.75,.72,.8),.15),('overcast',(.553,.742,.376),0xf7f8fa,.46,(.88,.94,1.),.34)):
        aim(d,.9);sun.energy=e;sun.color=lin(c);bg.inputs[1].default_value=L;bg.inputs[0].default_value=(*sky,1);bake(objs,'DIFFUSE',small,420,{'INDIRECT'},nm+'_bounce_'+t)
