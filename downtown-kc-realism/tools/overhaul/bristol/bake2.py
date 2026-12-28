"""Bristol front, FLUX.2 Klein multi-view projection. Two layers: the wall itself, and the stone bands standing in front of it, so each
gets its own paint. For every texel: real 3D point, depth test per camera, weight by angle and sharpness, blend. Letters are kept out.
Writes the paint, how deep each texel sits, and how much of Klein's light to add (solved by fill.py from the running game)."""
import sys,os;sys.path.insert(0,'/home/claude/fx/pj')
from geo import *
import cv2
SEED='11';R='/home/claude/fx/pj/';W=2048;U0,U1=-22.4,-0.4;V0,V1=12.,17.;HW=1024
BANDS=[(0,HW,-.1,10.1,'wall'),(HW,64,4.53,5.17,'band'),(HW+64,64,9.46,10.1,'band')];H=HW+128 # first row, rows, bottom, top, layer
parts,P,K,I=load();name=np.array([p['name'] for p in parts]);LET=[i for i,p in enumerate(parts) if p['name'] in('Fourteenth_raised_type','Door handle')];BAND=[i for i,p in enumerate(parts) if p['name']=='HD Building 186583315 - stone']
lin=lambda x:(np.clip(x,0,255)/255.)**2.2;lum=lambda c:c@np.array([.0722,.7152,.2126])
z=np.full((H,W),0.,np.float32);t=np.full((H,W),-1);let=np.zeros((H,W),bool);yy=np.zeros((H,W))
for r0,n,b,a,l in BANDS:
    S=np.stack([(K[...,0]-U0)/(U1-U0)*W,(a-K[...,1])/(a-b)*n,K[...,2]],-1);S[~((K[...,2]>12.1)&(K[...,2]<16.8)).all(1)]=np.nan;isb=np.isin(I,BAND);S[isb if l=='wall' else ~isb]=np.nan
    if l=='wall':S[(K[...,2]<13.6).any(1)]=np.nan
    z1,t1=raster(S,W,n);let[r0:r0+n]=np.isin(np.where(t1>=0,I[t1],-1),LET);S[np.isin(I,LET)]=np.nan;z1,t1=raster(S,W,n);z[r0:r0+n]=np.where(t1>=0,z1,0);t[r0:r0+n]=t1;yy[r0:r0+n]=(a-(np.arange(n)+.5)/n*(a-b))[:,None]
ok=t>=0;pid=np.where(ok,I[t],-1);uu=np.broadcast_to(U0+(np.arange(W)+.5)/W*(U1-U0),(H,W));v=z
Q=np.stack([(uu-v*.055)/n_-139.6,yy,(v+uu*.055)/n_+164.45],-1);tri=K[t];N=np.cross(tri[...,1,:]-tri[...,0,:],tri[...,2,:]-tri[...,0,:]);N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-9)
glass=np.array([p['metal']>.8 and p['op']==1 for p in parts]);isg=ok&glass[pid];up=isg&(yy>5.6)
LETD=cv2.dilate(let.astype(np.uint8),np.ones((9,9))).astype(bool)
def views(kind): # each camera's picture carried onto the wall, with its weight
    for cam in C['cams']:
        n=cam['n'];rd=cv2.imread(R+f'b/orig_{n}.png').astype(np.float32);D=np.load(R+f'b/depth_{n}.npz');zb,tb=D['z'],D['t'];ib=np.where(tb>=0,I[tb],-1)
        im=cv2.imread(R+(f'k/{n}_{SEED}.png' if kind=='klein' else f'b/{kind}_{n}.png')).astype(np.float32)
        if kind=='klein':
            g=lambda q:cv2.GaussianBlur(cv2.cvtColor(q.astype(np.uint8),cv2.COLOR_BGR2GRAY),(0,0),1.2);cl=cv2.createCLAHE(3,(12,12));F=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);F.setVariationalRefinementAlpha(60.)
            fl=cv2.GaussianBlur(np.clip(F.calc(cl.apply(g(rd)),cl.apply(g(im)),None),-4,4),(0,0),14);X,Y=np.meshgrid(np.arange(1344,dtype=np.float32),np.arange(896,dtype=np.float32));im=cv2.remap(im,X+fl[...,0],Y+fl[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        q=project(Q,cam);px,py,pz=q[...,0],q[...,1],q[...,2];ins=(px>3)&(px<1340)&(py>3)&(py<892)&ok;mx=np.where(ins,px-.5,0).astype(np.float32);my=np.where(ins,py-.5,0).astype(np.float32)
        vis=ins&(np.abs(cv2.remap(zb,mx,my,0)-pz)<.10)
        same=(cv2.erode((ib+1).astype(np.float32),np.ones((3,3)))==cv2.dilate((ib+1).astype(np.float32),np.ones((3,3)))).astype(np.float32);inner=cv2.remap(same,mx,my,0)
        if n=='c':vis&=~((px>1235)&(py>680))
        dv=np.stack([uu,yy,v],-1)-np.array([cam['u'],cam['y'],cam['v']]);dist=np.linalg.norm(dv,axis=-1);cosv=np.abs((dv*N).sum(-1))/dist;w=np.where(vis,np.clip(cosv/dist*14,0,1.6)**5*(.03+.97*inner),0)
        if n!='c':w[up]*=1e-4 # a reflection cannot be blended from two places, so each upstairs pane comes from one camera
        w=cv2.GaussianBlur(w,(0,0),2.)*vis;yield n,cv2.remap(lin(im).astype(np.float32),mx,my,1),w
def collect(kind):
    a=np.zeros((H,W,3));w=np.zeros((H,W));s=np.zeros((H,W),int)
    for n,im,q in views(kind):a+=im*q[...,None];w+=q;s+=q>1e-4
    return a/np.maximum(w,1e-9)[...,None],w>1e-6,s
AIM={'14th brick':.235,'14th cast stone':.42}
if __name__=='__main__':
    KL,good,seen=collect('klein');out=KL.copy();print('texels',int(ok.sum()),'painted',round(float((good&ok).sum()/ok.sum()),3),'seen by 2+ cameras',round(float((seen[ok]>1).mean()),3))
    for i in np.unique(pid[ok]):
        if glass[i]:continue
        m=(pid==i)&good&~LETD
        if m.sum()<200:continue
        l=float(lum(KL[m]).mean());aim=AIM.get(parts[i]['mname'],{'':.45}.get(parts[i]['mname'],.05) if parts[i]['color'][0]>.6 and name[i].startswith('Building') else max(l,.02)*.9);out[pid==i]*=aim/l;print('  ',name[i],parts[i]['mname'],'klein',round(l,3),'surface',round(aim,3))
    top=out.max(-1);out*=np.minimum(1,.72/np.maximum(top,1e-6))[...,None]
    cy=int(round(4*.0678/10.2*HW));need=ok&~good;fill=0
    for i in np.unique(pid[ok]):
        mm=(pid==i);mm[HW:]=0
        for dy,dx in [(k*cy*q,x) for q in(-1,1) for k in range(1,9) for x in(0,37,-61)]:
            n0=need&mm
            if not n0.any():break
            so=np.roll(np.roll(out,dy,0),dx,1);sm=np.roll(np.roll(good&mm,dy,0),dx,1);h=n0&sm;out[h]=so[h];need&=~h;fill+=int(h.sum())
    print('no camera could see, filled with neighbouring Klein brick',round(fill/ok.sum(),3));good=ok&~need
    img=np.clip(out,0,1)**(1/2.2)*255
    for r0,n,*_ in BANDS:img[r0:r0+n]=cv2.inpaint(img[r0:r0+n].astype(np.uint8),((~good)|LETD)[r0:r0+n].astype(np.uint8),4,cv2.INPAINT_TELEA)
    dep=np.where(good|(LETD&ok),(z-V0)/(V1-V0)*254+1,0).clip(0,255).round().astype(np.uint8)
    O='/home/claude/fx/game/assets/klein/';cv2.imwrite(O+'bristol.webp',img,[cv2.IMWRITE_WEBP_QUALITY,90]);cv2.imwrite(O+'bristol-depth.png',dep);cv2.imwrite(R+'sheet.png',img)
    if not os.path.exists(R+'fill.png'):cv2.imwrite(R+'fill.png',np.zeros((H//8,W//8),np.uint8))
    cv2.imwrite(O+'bristol-light.png',cv2.imread(R+'fill.png',0))
    json.dump(dict(u0=U0,u1=U1,v0=V0,v1=V1,near=.09,rows=H,bands=[dict(row=r,rows=n,y0=b,y1=a) for r,n,b,a,l in BANDS],light=2.,views=3,seed=11,model='FLUX.2-klein-4B'),open(O+'bristol.json','w'));print([os.path.getsize(O+f)//1024 for f in('bristol.webp','bristol-depth.png','bristol-light.png')],'KB')
