"""Paver, curb, casting and grain tiles for 14th. Surface grain and relief come from the CC0 scans
(Concrete Floor 02, Terracotta, Clean Asphalt); the brick layout and joints are drawn to size."""
import numpy as np,cv2
from common import *
T=ROOT+'/assets/textures/';rd=lambda k:cv2.imread(T+k+'.jpg')[:,:,::-1].astype(np.float32)
lin=lambda c:(np.asarray(c,np.float32)/255)**2.2;enc=lambda c:(np.clip(c,0,1)**(1/2.2)*255)
wr=lambda a,s:cv2.GaussianBlur(np.concatenate([a]*3,0) if a.ndim==2 and False else np.tile(a,(3,3)+(1,)*(a.ndim-2)),(0,0),s)[a.shape[0]:2*a.shape[0],a.shape[1]:2*a.shape[1]]
def save(n,a,q=90):cv2.imwrite(T+n+'.jpg',np.clip(a,0,255).astype(np.uint8)[:,:,::-1],[1,q])
def normal(h,px):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px);gy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px);n=np.stack([-gx,gy,np.ones_like(h)],2);n/=np.linalg.norm(n,axis=2)[...,None];return n
def noise(shape,cell,octv=4,g=.6,seed=0):
    r=np.random.default_rng(seed);o=0;a=1
    for k in range(octv):
        s=max(2,int(cell/2**k));w=[max(1,round(d/s)) for d in shape];p=r.standard_normal(w).astype(np.float32);p=np.tile(p,(3,3));big=cv2.resize(p,(shape[1]*3,shape[0]*3),interpolation=cv2.INTER_CUBIC);o=o+a*big[shape[0]:2*shape[0],shape[1]:2*shape[1]];a*=g
    return o/o.std()
PH='/home/claude/work/ph/'   # 2K originals, fetched by scans.py (all CC0, Poly Haven)
def ph(a,m,k=1024):return cv2.resize(cv2.imread(f'{PH}{a}/{m}_2k.jpg'),(k,k),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)
def even(c,s,k):   # keep the scan's detail, reduce broad light and dark areas by k so tiling does not show
    l=c.mean(2);w=wr(l,s);return c*((w/w.mean())**-k)[...,None]
# ---- grain: the fine texture of cast concrete as a multiplier (0.5 = unchanged). Granular Concrete, 2.4 m
g=even(lin(ph('granular_concrete','Diffuse')),60,1.);g=g/g.mean((0,1));g=.4*g+.6*g.mean(2,keepdims=True);g=np.clip(g,.2,2.4)**.8;save('b14-grain',g/g.mean((0,1))*.5*255,88)
save('b14-grain-normal',ph('granular_concrete','nor_gl'),90)
# ---- pavers: Pavement 03, 2 m. Real 4 x 8 inch running bond. Two-tone blend calmed and warmed to 3032143457019894
S=1024;cs=lin(rd('concrete-color'));cs=(cs/wr(cs,60)).mean(2)
c=even(even(lin(ph('pavement_03','Diffuse')),34,.62),160,.8);c=c/c.mean((0,1));L=c.mean(2,keepdims=True);r=np.random.default_rng(414)
row=(np.arange(S)/S*19).astype(int);blot=cv2.GaussianBlur(np.tile(r.standard_normal((S//8,S//8)).astype(np.float32),(3,3)),(0,0),3)[S//8:S//4,S//8:S//4];blot=cv2.resize(blot/blot.std(),(S,S),interpolation=cv2.INTER_CUBIC)
c=lin([168,132,114])*L*((c/L)**.8)*np.exp(.05*blot)[...,None];save('b14-paver',enc(c),90);save('b14-paver-normal',ph('pavement_03','nor_gl'),91);save('b14-paver-orm',ph('pavement_03','arm')*[1,1,0],87)
# ---- curb: 12.2 m by .176 m, four poured lengths
CW,CH=2048,64;dn=np.linspace(0,1,CH)[:,None]*np.ones((1,CW));x=np.arange(CW)*12.2/CW;x=np.ones((CH,1))*x
c2=cv2.resize(np.tile(cs,(1,8))[:128],(CW,CH),interpolation=cv2.INTER_AREA);t=np.array([1.03,.95,1.0,.92])[(x/3.05).astype(int)%4]
f1=noise((CH,CW),190,4,.6,21);f2=noise((CH,CW),34,4,.65,22)
c=lin([166,155,134])*(t*(.7+.3*c2)*np.exp(.06*f1+.07*f2))[...,None]
run=np.clip(cv2.resize(np.random.default_rng(6).standard_normal((3,340)).astype(np.float32),(CW,CH),interpolation=cv2.INTER_CUBIC)-.25,0,2);c*=(1-.20*run*(.35+.65*dn))[...,None]
gr=np.clip((dn-.45+.13*f1)/.5,0,1)**1.4;c=c*(1-.58*gr[...,None])+lin([92,82,68])*.58*gr[...,None]
jx=np.abs(x/3.05-np.round(x/3.05))*3.05;c*=(1-.66*np.clip(1-(jx-.004)/.008,0,1)-.14*np.exp(-(jx/.06)**2))[...,None]
r=np.random.default_rng(12);sc=np.zeros((CH,CW),np.float32)
for k in range(24):cv2.ellipse(sc,(int(r.integers(0,CW)),int(r.uniform(0,26))),(int(r.uniform(4,17)),int(r.uniform(2,5))),0,0,360,float(r.uniform(.3,1)),-1,cv2.LINE_AA)
for k in range(14):a=int(r.integers(0,CW));cv2.line(sc,(a,int(r.uniform(12,40))),(a+int(r.uniform(20,150)),int(r.uniform(12,40))),-.8,1,cv2.LINE_AA)
c*=(1+.22*np.clip(sc,-1,1))[...,None];save('b14-curb',enc(c),90)
# ---- castings
I=np.zeros((512,512),np.float32);A=np.ones((512,512),np.float32);yy,xx=np.mgrid[0:256,0:256].astype(np.float32);R=np.hypot(xx-127.5,yy-127.5)/127.5
def lid(kind):
    h=np.zeros((256,256),np.float32);r=np.random.default_rng(kind)
    if kind==1:
        g=((xx%22>5)&(yy%22>5)).astype(np.float32);h=np.where(R<.8,g,0)
        for a in np.arange(0,360,30):cv2.circle(h,(int(127.5+107*np.cos(np.radians(a))),int(127.5+107*np.sin(np.radians(a)))),6,-.7,-1,cv2.LINE_AA)
    else:h=np.where(R<.84,(np.sin(R*52)>-.1).astype(np.float32)*((np.arctan2(yy-127.5,xx-127.5)*12/np.pi)%2>.32),0)
    h=np.where((R>.84)&(R<.89),-1.1,h);h=np.where((R>.89)&(R<.985),.25,h);return h
I[:256,:256]=lid(1);I[256:,:256]=lid(2);A[:256,:256]=A[256:,:256]=np.clip((.992-R)*110,0,1)
dr=np.full((192,256),.3,np.float32);X,Y=np.meshgrid(np.arange(256),np.arange(192))
hole=(X>14)&(X<242)&(Y>12)&(Y<180);bar=((X-14)%16<6)|(np.abs(Y-96)<5);dr=np.where(hole&~bar,-3.2,np.where(hole,.5,dr));I[:192,256:]=dr
dm=np.zeros((128,256),np.float32)
for y in np.arange(8,128,16):
    for x_ in np.arange(8,256,16):cv2.circle(dm,(int(x_),int(y)),5,1.,-1,cv2.LINE_AA)
I[256:384,256:]=cv2.GaussianBlur(dm,(0,0),1.3);h=cv2.GaussianBlur(I,(0,0),.9);f=noise((512,512),50,5,.65,31);f2=noise((512,512),12,3,.7,32)
iron=lin([84,76,70])*np.exp(.12*f+.10*f2)[...,None]*(1+.30*np.clip(h,-1,1))[...,None];rust=np.clip(.42+.32*f,0,1)[...,None];iron=iron*(1-.55*rust)+lin([112,76,54])*.55*rust
iron[:192,256:]=(lin([134,90,62])*np.exp(.16*f+.12*f2)[...,None])[:192,256:]*np.where(dr<-1,.05,1.)[...,None]
iron[256:384,256:]=(lin([184,166,138])*np.exp(.07*f+.06*f2)[...,None]*(.8+.25*h[...,None]))[256:384,256:]
out=np.dstack([enc(iron)[:,:,::-1],A*255]);cv2.imwrite(T+'b14-iron.png',out.astype(np.uint8),[16,9])
nn=normal(h*.004,.78/256);save('b14-iron-normal',(nn+1)*127.5,90)
