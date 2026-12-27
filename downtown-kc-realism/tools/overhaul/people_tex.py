"""Phase B on people: the four FLUX views of each existing pedestrian are registered to the mesh and projected onto it.
Per texel: depth test for what each camera could really see, angle weighting, blending across seams, original colour where no view reached."""
import bpy,bmesh,numpy as np,cv2,math,json
from mathutils import Vector
R='/home/claude/fx/';S=1024;PICK={0:3,1:3,2:3,3:3,4:3,5:3}
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='/home/claude/kc/r/downtown-kc-experimental/assets/crowd.glb')
G=sorted([o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('guest')],key=lambda o:o.name)
def fgmask(im,dt=34):
    L=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32);H,W=L.shape[:2];yy,xx=np.mgrid[0:H,0:W]/np.float32(1000);e=np.zeros((H,W),bool);e[:40]=1;e[:,:12]=1;e[:,-12:]=1
    A=np.stack([np.ones_like(xx),xx,yy,xx*xx,yy*yy,xx*yy],-1);bg=np.stack([A@np.linalg.lstsq(A[e],L[...,c][e],rcond=None)[0] for c in range(3)],-1)
    dl=L[...,0]-bg[...,0];ch=np.hypot(L[...,1]-bg[...,1],L[...,2]-bg[...,2]);m=(((np.abs(dl)>dt)|(ch>11))).astype(np.uint8)
    low=(yy*1000>H*.93)&(ch<13)&(L[...,0]>70);m[low]=0;m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3)));n,l,st,_=cv2.connectedComponentsWithStats(m);m=np.isin(l,[j for j in range(1,n) if st[j,4]>.02*st[1:,4].max()]).astype(np.uint8)
    q=m.copy();ff=np.zeros((H+2,W+2),np.uint8);p=cv2.copyMakeBorder(1-m,0,0,0,0,cv2.BORDER_CONSTANT);return m
def spans(m):   # outline of the figure on each row
    r=np.arange(m.shape[1]);a=np.where(m.any(1),m.argmax(1),-1);b=np.where(m.any(1),m.shape[1]-1-m[:,::-1].argmax(1),-1);return a.astype(float),b.astype(float)
def register(src,ms,ren,mr):
    """src FLUX view, ms its mask; ren render, mr its mask. Bounding boxes first, then dense flow on colour regions."""
    ys,xs=np.nonzero(ms);yr,xr=np.nonzero(mr);sx=(xs.max()-xs.min())/(xr.max()-xr.min());sy=(ys.max()-ys.min())/(yr.max()-yr.min());H,W=mr.shape
    X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32));mx=(X-xr.min())*sx+xs.min();my=(Y-yr.min())*sy+ys.min()
    a=cv2.remap(src,mx.astype(np.float32),my.astype(np.float32),1);am=cv2.remap(ms,mx.astype(np.float32),my.astype(np.float32),0)
    prep=lambda im,m:np.where(m[...,None]>0,im,(0,255,0)).astype(np.uint8)
    A,Bb=prep(ren,mr),prep(a,am);tot=np.zeros((H,W,2),np.float32);wt=0
    D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);D.setVariationalRefinementAlpha(60.);D.setFinestScale(2);D.setPatchSize(16);D.setPatchStride(4)
    for f in(lambda i:cv2.GaussianBlur(i[...,1],(0,0),3),lambda i:cv2.GaussianBlur(i[...,2],(0,0),3),lambda i:cv2.GaussianBlur(i[...,0],(0,0),3)):tot+=D.calc(f(A),f(Bb),None);wt+=1
    fl=cv2.GaussianBlur(tot/wt,(0,0),7);fl=np.clip(fl,-26,26)
    c=a.astype(np.float32);k=cv2.erode(am,np.ones((7,7))).astype(np.float32);o=c*k[...,None];done=k>0   # carry clothes and skin past the outline
    for s in(1.5,3,7,16,40):
        b,w=cv2.GaussianBlur(c*k[...,None],(0,0),s),cv2.GaussianBlur(k,(0,0),s);n=(~done)&(w>1e-3);o[n]=(b/np.maximum(w,1e-6)[...,None])[n];done|=n
    return cv2.remap(o,X+fl[...,0],Y+fl[...,1],1,borderMode=cv2.BORDER_REPLICATE),am
sc=bpy.context.scene;stats={}
for i,o in enumerate(G):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    me=o.data
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0004)
    bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.004,area_weight=.3);bpy.ops.object.mode_set(mode='OBJECT')
    for f in me.polygons:f.use_smooth=True
    try:me.set_sharp_from_angle(angle=math.radians(48))
    except Exception as e:print('sharp',e)
    me.calc_loop_triangles();M=np.array(o.matrix_world);co=np.array([v.co for v in me.vertices]);co=(np.c_[co,np.ones(len(co))]@M.T)[:,:3]
    T=np.array([t.vertices for t in me.loop_triangles]);L=np.array([t.loops for t in me.loop_triangles]);uv=np.array([d.uv for d in me.uv_layers.active.data]);col=np.array([d.color[:3] for d in me.color_attributes[0].data]) if me.color_attributes else np.ones((len(me.loops),3))
    if me.color_attributes and me.color_attributes[0].domain=='POINT':col=col[np.array([l.vertex_index for l in me.loops])]
    # smooth normals per vertex for steady view weighting
    fn=np.cross(co[T[:,1]]-co[T[:,0]],co[T[:,2]]-co[T[:,0]]);vn=np.zeros_like(co);[np.add.at(vn,T[:,k],fn) for k in range(3)];vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9);fu=fn/np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9)
    P=np.zeros((S,S,3),np.float32);Nn=np.zeros((S,S,3),np.float32);C=np.zeros((S,S,3),np.float32);hit=np.zeros((S,S),bool)
    for t in range(len(T)):
        p=uv[L[t]]*S;x0,y0=np.floor(p.min(0)-1).astype(int).clip(0);x1,y1=np.ceil(p.max(0)+1).astype(int).clip(max=S);X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        d=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if abs(d)<1e-9:continue
        a=((p[1,1]-p[2,1])*(X-p[2,0])+(p[2,0]-p[1,0])*(Y-p[2,1]))/d;b=((p[2,1]-p[0,1])*(X-p[2,0])+(p[0,0]-p[2,0])*(Y-p[2,1]))/d;c=1-a-b;k=(a>-.02)&(b>-.02)&(c>-.02)
        if not k.any():continue
        w=np.stack([a,b,c],-1)[k];yy,xx=np.nonzero(k);yy+=y0;xx+=x0;P[yy,xx]=w@co[T[t]];n=w@vn[T[t]]*.65+fu[t]*.35;Nn[yy,xx]=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6);C[yy,xx]=w@col[L[t]];hit[yy,xx]=1
    cen=(co.min(0)+co.max(0))/2;sheet=cv2.imread(R+f'out/guest{i}_{PICK[i]}.png');acc=np.zeros((S,S,3),np.float32);ww=np.zeros((S,S),np.float32);seen=np.zeros((S,S),np.uint8)
    for k in range(4):
        rr=cv2.imread(R+f'ppl/guest{i}_{k}.png',-1);mr=(rr[...,3]>127).astype(np.uint8);src=sheet[:,k*336:k*336+336];ms=fgmask(src,15 if i==2 else 34);reg,am=register(src,ms,rr[...,:3],mr);H,W=mr.shape
        a=k*math.pi/2;D=np.array([math.sin(a),-math.cos(a),0]);X=np.array([math.cos(a),math.sin(a),0]);px=lambda q:(((q-np.r_[cen[:2],.9])@X)/1.96*H+W/2,H/2-(q[...,2]-.9)/1.96*H,(q-cen)@D)
        # depth picture of the mesh from this camera
        zb=np.full((H,W),-9.,np.float32);vx,vy,vz=px(co)
        for t in T:
            q=np.stack([vx[t],vy[t]],1);x0,y0=np.floor(q.min(0)).astype(int).clip(0);x1,y1=np.ceil(q.max(0)+1).astype(int);x1=min(x1,W);y1=min(y1,H);d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
            if abs(d)<1e-6 or x1<=x0 or y1<=y0:continue
            XX,YY=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);u=((q[1,1]-q[2,1])*(XX-q[2,0])+(q[2,0]-q[1,0])*(YY-q[2,1]))/d;v=((q[2,1]-q[0,1])*(XX-q[2,0])+(q[0,0]-q[2,0])*(YY-q[2,1]))/d;w=1-u-v;z=np.where((u>=-.01)&(v>=-.01)&(w>=-.01),u*vz[t[0]]+v*vz[t[1]]+w*vz[t[2]],-9);zb[y0:y1,x0:x1]=np.maximum(zb[y0:y1,x0:x1],z)
        sx,sy,sz=px(P);sx=sx.astype(np.float32);sy=sy.astype(np.float32);zz=cv2.remap(cv2.dilate(zb,np.ones((3,3))),sx,sy,0);vis=hit&(sz>zz-.022);f=(Nn@D).clip(0);w=np.where(vis,f**3.2,0).astype(np.float32)
        acc+=cv2.remap(reg,sx,sy,1)*w[...,None];ww+=w;seen+=(w>.02)
        cv2.imwrite(R+f'ppl/reg{i}_{k}.png',np.where(mr[...,None]>0,reg,120))
    base=(np.clip(C,0,1)**(1/2.2)*255)[...,::-1];ok=ww>.015;out=np.where(ok[...,None],acc/np.maximum(ww,1e-5)[...,None],0)
    # unseen texels: nearest seen texel on the body with a similar original colour, so nothing keeps the flat paint
    from scipy.spatial import cKDTree
    mi=hit&~ok
    if mi.any():
        kd=cKDTree(np.c_[P[ok],C[ok]*1.2]);_,j=kd.query(np.c_[P[mi],C[mi]*1.2]);out[mi]=out[ok][j]
    k=hit.astype(np.uint8);im=out
    for _ in range(12):
        n=cv2.dilate(k,np.ones((3,3)))-k
        if not n.any():break
        b=cv2.blur(im*k[...,None],(3,3));w=cv2.blur(k.astype(np.float32),(3,3));im=np.where((n>0)[...,None],b/np.maximum(w,1e-6)[...,None],im);k=k|n
    # studio light is already flat; undo a touch of its brightness so skin and cloth sit at real albedo
    lin=(np.clip(im,0,255)/255)**2.2*.80;im=lin**(1/2.2)*255;cv2.imwrite(R+f'ppl/tex{i}.png',np.clip(im,0,255).astype(np.uint8)[::-1])
    stats[o.name]=dict(texels=int(hit.sum()),projected=round(float((hit&ok).sum()/hit.sum()),4),two_or_more_views=round(float((seen[hit]>1).mean()),3),verts=len(me.vertices));print(o.name,stats[o.name])
json.dump(stats,open(R+'ppl/stats.json','w'))
# one atlas for everyone: 3 x 2 cells of 1024
A=np.zeros((2048,3072,3),np.uint8)
for i in range(6):A[(i//3)*1024:(i//3)*1024+1024,(i%3)*1024:(i%3)*1024+1024]=cv2.imread(R+f'ppl/tex{i}.png')
cv2.imwrite(R+'ppl/atlas.png',A)
for i,o in enumerate(G):
    q=o.data.uv_layers.active.data
    for d in q:d.uv=((d.uv[0]+i%3)/3,(d.uv[1]+(1-i//3))/2)
    for a in list(o.data.color_attributes):o.data.color_attributes.remove(a)
bpy.ops.wm.save_as_mainfile(filepath=R+'ppl/crowd.blend')
bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in G]
bpy.ops.export_scene.gltf(filepath=R+'ppl/crowd14.glb',export_format='GLB',use_selection=True,export_apply=False,export_normals=True,export_texcoords=True,export_yup=True)
