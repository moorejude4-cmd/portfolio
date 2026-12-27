"""Phase A. Cuts the FLUX pictures to the game's exact layouts and derives the matching surface maps.
FLUX supplies what surfaces look like. Layout, joints, scale and cut-outs come from the game's own sheets."""
import cv2,numpy as np,glob,json,os,sys
from PIL import Image
sys.path.insert(0,'/home/claude/shot')
G='/home/claude/kc/r/';OLD=G+'downtown-kc-experimental/assets/textures/';D=G+'downtown-kc-realism/assets/textures/';X='/home/claude/fx/out/'
if not os.path.exists(X+'paver_3.png'):X=os.path.dirname(glob.glob(X+'**/paver_3.png',recursive=True)[0])+'/'
rd=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32);lin=lambda a:(np.asarray(a,np.float32)/255)**2.2;enc=lambda a:np.clip(a,0,1)**(1/2.2)*255
def wblur(a,s):
    n=int(min(a.shape[0],3*s+2));p=np.pad(a,((n,n),(n,n))+((0,0),)*(a.ndim-2),'wrap');k=max(1,int(s/6));q=cv2.resize(p,None,fx=1/k,fy=1/k,interpolation=3);q=cv2.GaussianBlur(q,(0,0),s/k);q=cv2.resize(q,(p.shape[1],p.shape[0]));q=q[n:-n,n:-n];return q[...,None] if a.ndim==3 and q.ndim==2 else q
def tile(f,M=160,m=112):       # the wrapped margin was painted too, so opposite edges are cross-faded into a true repeat
    b=rd(X+f+'.png');W=b.shape[1]-2*M
    def wx(b):
        c=b[:,M:M+W].copy();g=np.linspace(0,1,m)[None,:,None];c[:,:m]=b[:,M+W:M+W+m]*(1-g)+c[:,:m]*g;return c
    b=wx(b);return wx(b.transpose(1,0,2)).transpose(1,0,2)
def detail(a,s=60,k=1.,gray=.5):  # what multiplies: texture without its own broad light or colour cast
    a=lin(a);a=a/np.maximum(wblur(a,s),1e-3);l=a.mean(2,keepdims=True);return np.clip((a*(1-gray)+l*gray),.25,2.6)**k
def flat(a,s=110,k=.8):
    a=lin(a);l=wblur(a.mean(2,keepdims=True),s);return a*(l/l.mean())**-k
def save(n,a,phone=None,q=90,fmt='jpg',alpha=None):
    im=np.clip(a,0,255).astype(np.uint8)[:,:,::-1]
    if alpha is not None:im=np.dstack([im,np.clip(alpha,0,255).astype(np.uint8)])
    P=[1,q,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444] if fmt=='jpg' else [cv2.IMWRITE_WEBP_QUALITY,92] if fmt=='webp' else [16,9]
    cv2.imwrite(D+n+'.'+fmt,im,P);old=D+'phone/'+n+'.'+fmt
    if phone or os.path.exists(old):
        z=phone or Image.open(old).size;cv2.imwrite(old,cv2.resize(im,z if isinstance(z,tuple) else (z,z),interpolation=3),P)
    LOG[n]=dict(size=[im.shape[1],im.shape[0]]);print(n,im.shape,np.round(im.reshape(-1,im.shape[2]).mean(0)[:3][::-1]))
def normal(n,a,strength,s0=1.,phone=None):   # height from the picture's own fine relief, unit length checked
    h=lin(a).mean(2);h=np.log(h+.02);h=wblur(h,s0)-wblur(h,14);gx=(np.roll(h,-1,1)-np.roll(h,1,1))*strength;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*strength
    v=np.stack([-gx,gy,np.ones_like(h)],2);v/=np.linalg.norm(v,axis=2,keepdims=True);assert abs(np.linalg.norm(v,axis=2)-1).max()<1e-4 and v[...,2].min()>.05,(n,v[...,2].min());save(n,(v+1)*127.5,phone,88)
LOG={}
def main():
    from fit import grid
    S=1024;rng=np.random.default_rng(14)
    # ---- red and gray pavers: every repainted brick set into the original scanned joints
    o=rd(OLD+'b14-paver.jpg');U=[]
    for f in('paver_3','paver_11','paver_21'):
        a=rd(X+f+'.png');src=grid(a,51.5,102.5,-1);n0=len(U);U+=[a[r0:r1,c:d] for r0,r1,cs in src for c,d in zip(cs,cs[1:])];print(f,'rows',len(src),'pitch',np.diff([r[0] for r in src]).mean().round(1),'units',len(U)-n0)
    big=np.tile(o,(2,2,1));g=grid(big,51.5,102.5,-1);st=next(k for k,r in enumerate(g) if r[0]>20);y0=g[st][0];cells=[]
    for a,b,cs in g[st:]:
        if a>=y0+S-26:break
        b=min(b,y0+S) if b>y0+S-20 else b;k0=next(k for k,c in enumerate(cs) if c>30);x0=cs[k0]
        for c,d in zip(cs[k0:],cs[k0+1:]):
            if c>=x0+S-51:break
            cells.append((a,b,c,x0+S if d>x0+S-41 else d))
    out=np.zeros((S,S,3),np.float32);order=rng.permutation(len(U))
    for (a,b,c,d),k in zip(cells,np.resize(order,len(cells))):
        u=cv2.resize(U[k],(d-c,b-a),interpolation=cv2.INTER_AREA);u=u[:,::-1] if rng.random()<.5 else u;out[np.ix_(np.arange(a,b)%S,np.arange(c,d)%S)]=u
    hp=lin(o).mean(2,keepdims=True);hp=np.clip(hp/np.maximum(wblur(hp,2.2),1e-3),.55,1.7)**.6;pv=flat(out,200,.5)*hp;save('b14-paver',enc(pv),1024);print('paver cells',len(cells))
    # ---- stone panels: FLUX stone inside the original joints and rain streaks
    o=lin(rd(OLD+'b14-stone.jpg'));low=wblur(o,3.);s1,s2=detail(tile('stone_3'),90,.9,.3),detail(tile('stone_11'),90,.9,.3);pn=np.where(((np.arange(S)[:,None]//256+np.arange(S)[None]//512)%2)[...,None],s1,np.roll(s2,300,1));save('b14-stone',enc(low*pn*(.35+.65*o/np.maximum(wblur(o,3.),1e-3))))
    # ---- concrete as the fine texture that multiplies every slab, 0.5 = unchanged
    c=detail(tile('concrete_11'),130,1.15,.8);c2=detail(tile('concrete_3'),130,1.15,.8);w=wblur(rng.standard_normal((S,S)).astype(np.float32),90);w=np.clip(.5+w/w.std()*.6,0,1)[...,None];c=c*w+c2*(1-w);save('b14-grain',c/c.mean((0,1))*127.5);normal('b14-grain-normal',np.clip(c*110,0,255),1.6)
    for n,f in(('pavement-color','concrete_11'),('concrete-color','concrete_3'),('asphalt-color','asphalt_3')):
        o=lin(rd(OLD+n+'.jpg'));a=flat(tile(f),150,.9);save(n,enc(a*o.mean((0,1))/a.mean((0,1))))
    # ---- ground sheet: same outline, slabs and paint; FLUX road wear, oil, dirt along the curbs
    o=lin(rd(OLD+'b14-ground.jpg'));H,W=o.shape[:2];y,x=np.mgrid[0:H,0:W]
    def lay(a,px,dx=0,dy=0):  # tile a swatch so one repeat covers px pixels
        a=cv2.resize(a,(px,px),interpolation=cv2.INTER_AREA);return a[(y+dy)%px,(x+dx)%px]
    r1,r2=detail(tile('road_11'),220,1.,.7),detail(tile('road_3'),220,1.,.7);road=np.sqrt(lay(r1,310)*lay(r2,423,77,120));L=o.mean(2);sat=o.max(2)/np.maximum(o.min(2),1e-3)
    street=np.zeros((H,W),np.float32);y0,y1=int(.36*H),int(.68*H);street[y0:y1,int(.075*W):int(.935*W)]=1;street*=(o[...,2]<o[...,1]*1.02)*(L<.42);street=cv2.morphologyEx(street,cv2.MORPH_OPEN,np.ones((9,9)));street=cv2.GaussianBlur(street,(0,0),3)[...,None]
    grime=lin(tile('grime_3'));grime=grime/grime.mean((0,1));gr=np.clip(lay(grime,520,40,9),.35,1.25);edge=cv2.distanceTransform((street[...,0]>.5).astype(np.uint8),cv2.DIST_L2,5);gut=np.exp(-edge/16)*(street[...,0]>.5);gut=cv2.GaussianBlur(gut.astype(np.float32),(0,0),2)[...,None]
    walk=np.clip(lay(grime,690,300,200),.55,1.1)
    a=o*(1+street*(road*1.04-1))*(1+gut*(gr**1.3*.92-1))*(1+(1-street)*.38*(walk-1));lid=(sat>1.5)[...,None];save('b14-ground',enc(np.where(lid,o*(.45+.55*road),a)))
    # ---- curb: real chipped edge along the original pours
    o=lin(rd(OLD+'b14-curb.jpg'));s=lin(rd(X+'curbstone_11.png'))[60:440];q=[cv2.resize(z,(268,64),interpolation=cv2.INTER_AREA) for z in(s,s[:,::-1],s*.94,s[:,::-1]*1.03)];strip=np.concatenate([q[k] for k in(0,1,2,3,1,0,3,2)],1)[:,:2048];d=strip/strip.mean((0,1));save('b14-curb',enc(wblur(o,2.)*np.clip(d,.35,1.6)**.8*(o/np.maximum(wblur(o,2.),1e-3))))
    a=lin(cv2.resize(rd(X+'planter_11.png'),(1024,256),interpolation=cv2.INTER_AREA));o=lin(rd(OLD+'b14-planter.jpg'));a=a*o.mean((0,1))/a.mean((0,1));save('b14-planter',enc(a));normal('b14-planter-normal',enc(a),3.5)
    a=enc(flat(tile('bark_3'),140,.7));a=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);save('b14-bark',a);normal('b14-bark-normal',a,2.2)
    a=enc(flat(tile('mulch_3'),120,.9));a=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);save('b14-mulch',a);normal('b14-mulch-normal',a,1.6)
    # ---- cut-outs: the plain gray behind them is keyed away and leaf colour is pushed under the edge
    for n,f,lo,hi in(('b14-leaves','leaves_11',.030,.085),('b14-flowers','flowers_11',.030,.080)):
        a=rd(X+f+'.png');bg=np.median(np.concatenate([a[500:524].reshape(-1,3),a[:,508:516].reshape(-1,3)]),0);v=a/255-bg/255;ch=v-v.mean(2,keepdims=True);d=np.sqrt((ch**2).sum(2))*1.6+np.abs(v.mean(2))*.55;al=np.clip((d-lo)/(hi-lo),0,1);al=cv2.morphologyEx(al.astype(np.float32),cv2.MORPH_CLOSE,np.ones((3,3)))
        solid=(al>.85).astype(np.float32)[...,None];c=a*solid;k=solid
        for s in(1.5,4,12,40):
            b,bk=cv2.GaussianBlur(a*solid,(0,0),s),cv2.GaussianBlur(solid[...,0],(0,0),s)[...,None];fill=b/np.maximum(bk,1e-4);c=np.where(k>0,c,np.where(bk>.02,fill,0));k=np.where((k>0)|(bk>.02),1,0)
        old=np.asarray(Image.open(OLD+n+'.webp'));print(n,'cover old',(old[...,3]>127).mean().round(3),'new',(al>.5).mean().round(3))
        if n=='b14-leaves':m0=lin(old[...,:3][old[...,3]>200]).mean(0);print('leaf tone old',enc(m0).round(),'new',c[al>.8].mean(0).round())
        save(n,c,None,92,'webp',al*255);normal(n+'-normal',c,1.4)
    a=rd(X+'ear_11.png');o=rd(OLD+'b14-ear.jpg');a=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);v=lin(a);bgm=((a[...,1]>118)&(a[...,0]>100)).astype(np.float32);bgm=cv2.dilate(cv2.morphologyEx(bgm,cv2.MORPH_OPEN,np.ones((5,5))),np.ones((5,5)));k=(1-bgm)[...,None];f=cv2.GaussianBlur(a*k,(0,0),9)/np.maximum(cv2.GaussianBlur(k[...,0],(0,0),9)[...,None],1e-3);f2=cv2.GaussianBlur(a*k,(0,0),60)/np.maximum(cv2.GaussianBlur(k[...,0],(0,0),60)[...,None],1e-3);f=np.where(cv2.GaussianBlur(k[...,0],(0,0),9)[...,None]>.05,f,f2);a=a*k+f*(1-k);save('b14-ear',a);normal('b14-ear-normal',a,3.)
    # ---- castings: lids and drain from FLUX, tactile strip keeps the real dome pattern
    i=Image.open(OLD+'b14-iron.png');o=np.asarray(i).astype(np.float32);a=cv2.resize(rd(X+'iron_3.png'),(512,512),interpolation=cv2.INTER_AREA);r=o[...,:3].copy()
    r[:,:256]=a[:,:256];t=rd(X+'iron_3.png')[14:372,524:976] if True else 0;r[:192,256:]=cv2.resize(t,(256,192),interpolation=cv2.INTER_AREA);d=cv2.resize(detail(tile('concrete_3'),60,1.,.8),(256,128),interpolation=cv2.INTER_AREA);r[256:384,256:]=enc(lin(r[256:384,256:])*d);save('b14-iron',r,None,90,'png',o[...,3])
    # ---- painted brick, crossing, red crosswalk concrete
    o=lin(rd(OLD+'b14-paint.jpg'));a=lin(tile('paint_3'));d=detail(tile('paint_3'),1.6,1.,.9);save('b14-paint',enc(o*d*(a.mean(2,keepdims=True)/np.maximum(wblur(a.mean(2,keepdims=True),60),1e-3))**.25))
    o=lin(rd(OLD+'b14-cross.jpg'));a=lin(rd(X+'cross_11.png'));save('b14-cross',enc(a*(o.mean((0,1))/a.mean((0,1)))**.6))
    o=lin(rd(OLD+'b14-red.jpg'));s=rd(X+'red_3.png')[420:820,40:600];s=np.concatenate([s,s[:,::-1]],1);s=np.concatenate([s,s[::-1]],0);s=cv2.resize(s,(1024,1024),interpolation=cv2.INTER_AREA);save('b14-red',enc(o*detail(s,160,.9,.6)))
    # ---- fine wear for everything painted or metal: eight FLUX materials packed into two small pictures
    def sw(f,box=None,k=1.,s=70):
        a=tile(f) if box is None else rd(X+f+'.png')[box[1]:box[3],box[0]:box[2]]
        if box is not None:a=np.concatenate([a,a[:,::-1]],1);a=np.concatenate([a,a[::-1]],0)
        a=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);l=lin(a).mean(2);l=l/np.maximum(wblur(l,s),1e-3);z=(l-l.mean())/l.std();return np.clip(127.5+z*k*26,8,247)
    A=[sw('steel_green_3'),sw('steel_black_3',(330,120,960,1090)),sw('aluminum_3'),sw('soffit_3',(100,60,1240,880))];B=[sw('rubber2_3') if os.path.exists(X+'rubber2_3.png') else sw('asphalt_11'),sw('carpaint_3',(180,220,1160,1160)),sw('fabric_3',k=1.4,s=30),sw('grime_3',s=200)]
    for n,q in(('fx-metal',A),('fx-cloth',B)):
        im=np.dstack([q[2],q[1],q[0],q[3]]).astype(np.uint8)
        for p in(D,D+'phone/'):cv2.imwrite(p+n+'.png',im if p==D else cv2.resize(im,(256,256),interpolation=3),[16,9])
        LOG[n]=dict(size=[512,512])
    # ---- fallen leaves
    a=rd(X+'litter_3.png');k=1-np.clip((a.min(2)-200)/40,0,1);k=np.where(cv2.GaussianBlur(k.astype(np.float32),(0,0),1.)>.45,1.,0.);k=cv2.GaussianBlur(k.astype(np.float32),(0,0),.8);m=(k>.9).astype(np.float32)[...,None];f=cv2.GaussianBlur(a*m,(0,0),5)/np.maximum(cv2.GaussianBlur(m[...,0],(0,0),5)[...,None],1e-3);c=np.where(m>0,a,f);z=cv2.resize(np.dstack([c,k*255]),(512,512),interpolation=cv2.INTER_AREA);save('fx-litter',z[...,:3],(256,256),92,'webp',z[...,3])
    # ---- awnings and dining rooms
    A_=G+'downtown-kc-realism/assets/';E_=G+'downtown-kc-experimental/assets/'
    o=lin(rd(E_+'daylight/awnings.webp'));a=lin(cv2.resize(rd(X+'awnings_3.png'),(720,256),interpolation=cv2.INTER_AREA));a=a*(o.mean()/a.mean());cv2.imwrite(A_+'daylight/awnings.webp',enc(a).astype(np.uint8)[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
    for r in('brgr','bristol','chop','cookies'):
        a=cv2.resize(rd(X+f'room-{r}_3.png'),(1120,400),interpolation=cv2.INTER_AREA);cv2.imwrite(A_+f'room-{r}.webp',a.astype(np.uint8)[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
    json.dump(LOG,open('/home/claude/fx/mats.json','w'),indent=1)
if __name__=='__main__':main()
