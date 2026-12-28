"""Projects the three Klein views onto the Bristol front. Every texel of the sheet is a real point on the building. For each one: which
cameras can see it (depth test), how squarely and how sharply, then a weighted blend. Sign letters are kept out, the game's own stay."""
import sys;sys.path.insert(0,'/home/claude/fx/pj')
from geo import *
import cv2
SEED=sys.argv[1] if len(sys.argv)>1 else '11';R='/home/claude/fx/pj/';W,H=2048,1024;U0,U1,Y0,Y1=-22.4,-0.4,-.1,10.1;V0,V1=12.,17.
parts,P,K,I=load();name=np.array([p['name'] for p in parts]);LET=[i for i,p in enumerate(parts) if p['name'] in('Fourteenth_raised_type','Door handle')]
lin=lambda x:(np.clip(x,0,255)/255.)**2.2
m=((K[...,2]>12.1)&(K[...,2]<16.8)).all(1);S=np.stack([(K[...,0]-U0)/(U1-U0)*W,(Y1-K[...,1])/(Y1-Y0)*H,K[...,2]],-1);S[~m]=np.nan
zl,tl=raster(S,W,H);let=np.isin(np.where(tl>=0,I[tl],-1),LET)
S2=S.copy();S2[np.isin(I,LET)]=np.nan;z,t=raster(S2,W,H);ok=t>=0;pid=np.where(ok,I[t],-1)
# world point and normal of each texel
yy,xx=np.mgrid[0:H,0:W];u=U0+(xx+.5)/W*(U1-U0);y=Y1-(yy+.5)/H*(Y1-Y0);v=np.where(ok,z,0)
X=(u-v*.055)/n_-139.6;Zs=(v+u*.055)/n_+164.45;Q=np.stack([X,y,Zs],-1)
tri=K[t];N=np.cross(tri[...,1,:]-tri[...,0,:],tri[...,2,:]-tri[...,0,:]);N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-9);front=np.abs(N[...,2])
# mean surface colour the game uses for each part, linear
tex=lambda f:lin(cv2.imread(f'/home/claude/fx/game/assets/textures/{f}').astype(np.float32)).reshape(-1,3).mean(0)
A=np.zeros((len(parts),3))
d=json.load(open('/home/claude/fx/exp/exp.json'));B=np.memmap('/home/claude/fx/exp/exp.bin',np.float32,'r');at=0
for i,p in enumerate(parts):
    c=p['verts'];col=np.array(B[at+7*c:at+10*c]).reshape(-1,3).mean(0);at+=10*c;a=np.array(p['color'])*col
    if 'brick' in p['mname']:a=tex('b14-brick.jpg')[::-1]
    elif 'stone' in p['mname']:a=tex('b14-stone.jpg')[::-1]*np.array([.93,.96,1.0])
    A[i]=a[::-1] # BGR
for i in np.unique(pid[ok]):print(i,name[i],'|',parts[i]['mname'],np.round(A[i][::-1],3),int((pid==i).sum()))
GAIN=json.load(open(R+'gain.json')) if __import__('os').path.exists(R+'gain.json') else {}
lum=lambda c:c@np.array([.0722,.7152,.2126]);ST={}
for cam in C['cams']:
    n=cam['n'];kl=lin(cv2.imread(R+f'k/{n}_{SEED}.png').astype(np.float32));rd=lin(cv2.imread(R+f'b/orig_{n}.png').astype(np.float32));tb=np.load(R+f'b/depth_{n}.npz')['t'];ib=np.where(tb>=0,I[tb],-1);ib[680:,1235:]=-1
    for i in np.unique(ib):
        if i>=0 and (ib==i).sum()>200:q=ST.setdefault(int(i),[0,0,0]);mm=ib==i;q[0]+=lum(kl[mm]).sum();q[1]+=lum(rd[mm]).sum();q[2]+=mm.sum()
SC=np.ones((len(parts),3))
for i,(k,r,c) in ST.items():
    up=np.clip(k/r,.7,2.0);SC[i]=min(lum(A[i])*up,.44)/(k/c)*np.array(GAIN.get(name[i]+'|'+parts[i]['mname'],[1,1,1]))
    if i in np.unique(pid[ok]):print('  ',name[i],parts[i]['mname'],'klein/game brightness',round(k/r,2),'surface brightness',round(float(lum(A[i])),3),'scale',np.round(SC[i],3))
acc=np.zeros((H,W,3));ww=np.zeros((H,W));best=np.zeros((H,W));who=np.full((H,W),-1);seen=np.zeros((H,W),int);CC=[]
for k,cam in enumerate(C['cams']):
    n=cam['n'];kl=cv2.imread(R+f'k/{n}_{SEED}.png').astype(np.float32);rd=cv2.imread(R+f'b/orig_{n}.png').astype(np.float32);D=np.load(R+f'b/depth_{n}.npz');zb,tb=D['z'],D['t'];ib=np.where(tb>=0,I[tb],-1)
    kl=cv2.resize(kl,(1344,896),interpolation=3) if kl.shape[1]!=1344 else kl
    # fine registration: small smooth offsets between render and repaint
    g=lambda im:cv2.GaussianBlur(cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY),(0,0),1.2);cl=cv2.createCLAHE(3,(12,12))
    F=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);F.setVariationalRefinementAlpha(60.);fl=F.calc(cl.apply(g(rd)),cl.apply(g(kl)),None);fl=cv2.GaussianBlur(np.clip(fl,-4,4),(0,0),14);print(n,'offset px mean',np.round(np.abs(fl).mean((0,1)),2),'max',round(float(np.abs(fl).max()),2))
    X2,Y2=np.meshgrid(np.arange(1344,dtype=np.float32),np.arange(896,dtype=np.float32));kl=cv2.remap(kl,X2+fl[...,0],Y2+fl[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    Sv=lin(kl)*np.where((ib>=0)[...,None],SC[ib],1)
    q=project(Q,cam);px,py,pz=q[...,0],q[...,1],q[...,2];ins=(px>3)&(px<1340)&(py>3)&(py<892)&ok
    mx,my=(px-.5).astype(np.float32),(py-.5).astype(np.float32);mx[~ins]=0;my[~ins]=0
    zz=cv2.remap(zb,mx,my,0);vis=ins&(np.abs(zz-pz)<.10)
    same=(cv2.erode((ib+1).astype(np.float32),np.ones((3,3)))==cv2.dilate((ib+1).astype(np.float32),np.ones((3,3)))).astype(np.float32);inner=cv2.remap(same,mx,my,0)
    if n=='c':vis&=~((px>1235)&(py>680))
    a=np.array([cam['u'],cam['y'],cam['v']]);dv=np.stack([u,y,v],-1)-a;dist=np.linalg.norm(dv,axis=-1);cosv=np.abs((dv*N).sum(-1))/dist
    dens=cosv/dist*14;w=np.where(vis,np.clip(dens,0,1.6)**5*(.03+.97*inner),0);w=cv2.GaussianBlur(w,(0,0),2.)*vis
    CC.append((Sv,mx,my,w))
    s=cv2.remap(Sv.astype(np.float32),mx,my,cv2.INTER_LINEAR);acc+=s*w[...,None];ww+=w;seen+=(w>1e-4);g2=w>best;who[g2]=k;best=np.maximum(best,w)
out=acc/np.maximum(ww,1e-9)[...,None];good=ww>1e-6
print('texels on the building',int(ok.sum()),'painted',round(float((good&ok).sum()/ok.sum()),3),'seen by 2+',round(float((seen[ok]>1).mean()),3),'main camera c/l/r',[round(float((who[ok]==k).mean()),3) for k in range(3)])
cy=int(round(4*.0678/(Y1-Y0)*H));need=ok&~good;filled=0
for i in np.unique(pid[ok]):
    mm=pid==i
    for dy,dx in [(k*cy*q,x) for q in(-1,1) for k in range(1,9) for x in(0,37,-61)]:
        n0=need&mm
        if not n0.any():break
        so=np.roll(np.roll(out,dy,0),dx,1);sm=np.roll(np.roll(good&mm,dy,0),dx,1);h=n0&sm;out[h]=so[h];need&=~h;filled+=int(h.sum())
print('filled from the same wall',round(filled/ok.sum(),3),'left as the game had it',round(float(need.sum()/ok.sum()),3));good=ok&~need
img=np.clip(out,0,1)**(1/2.2)*255;hole=(~good)|cv2.dilate(let.astype(np.uint8),np.ones((9,9))).astype(bool)
img=cv2.inpaint(img.astype(np.uint8),hole.astype(np.uint8),4,cv2.INPAINT_TELEA) 
dep=np.where(ok,(z-V0)/(V1-V0)*255,255).clip(0,255).round().astype(np.uint8)
# where nothing was painted, push the depth away so the game keeps its own surface
far=~good&~cv2.dilate(let.astype(np.uint8),np.ones((9,9))).astype(bool);dep[far]=0;dep[(y<.95)&(v<13.4)]=0;dep[(v<13.4)&(y<4)]=0 # the curb wall in front is not part of this building
import os;O='/home/claude/fx/game/assets/klein/';os.makedirs(O,exist_ok=True)
cv2.imwrite(O+'bristol.webp',img,[cv2.IMWRITE_WEBP_QUALITY,90]);cv2.imwrite(O+'bristol-depth.png',dep);cv2.imwrite(R+'sheet.png',img);json.dump(dict(u0=U0,u1=U1,y0=Y0,y1=Y1,v0=V0,v1=V1,near=.09,views=3,seed=int(SEED),model='FLUX.2-klein-4B'),open(O+'bristol.json','w'))
cv2.imwrite(R+'sheet_s.jpg',np.vstack([img,cv2.cvtColor(dep,cv2.COLOR_GRAY2BGR)[:300]]))
print(os.path.getsize(O+'bristol.webp')//1024,'KB',os.path.getsize(O+'bristol-depth.png')//1024,'KB')
if len(sys.argv)>2:
    for r,c in((470,1000),(420,1000),(520,1000)):
        print('texel',r,c,'part',name[pid[r,c]],parts[pid[r,c]]['mname'],'v',round(float(z[r,c]),2),'y',round(float(y[r,c]),2),'letters',bool(let[r,c]),'good',bool(good[r,c]),'ww',ww[r,c])
        for cam in C['cams']:
            q=project(Q[r,c][None],cam)[0];zb=np.load(R+f"b/depth_{cam['n']}.npz")['z'];print('   ',cam['n'],np.round(q,2),'depth there',zb[int(q[1]),int(q[0])] if 0<q[1]<896 and 0<q[0]<1344 else None)
