import cv2,numpy as np
from PIL import Image
O='/home/claude/kc/r/downtown-kc-experimental/assets/textures/';D='/home/claude/shot/t/assets/textures/'
rd=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
lin=lambda a:(a/255)**2.2;enc=lambda a:np.clip(a,0,1)**(1/2.2)*255
def joints(prof,pitch,sign,wrap):
    # dynamic programming: strongest chain of joints whose spacing stays near the pitch
    p=cv2.GaussianBlur(prof.reshape(1,-1).astype(np.float32),(0,0),1.2)[0]*sign
    p=p-cv2.GaussianBlur(p.reshape(1,-1),(0,0),pitch*.5)[0];n=len(p);lo,hi=int(pitch*.86),int(pitch*1.14)+1
    best=np.full(n,-1e9);prev=np.full(n,-1)
    for x in range(n):
        if x<hi:best[x]=p[x]
        for d in range(lo,hi):
            if x-d>=0 and best[x-d]+p[x]-.004*p.std()*(d-pitch)**2>best[x]:best[x]=best[x-d]+p[x]-.004*p.std()*(d-pitch)**2;prev[x]=x-d
    x=n-hi+int(np.argmax(best[n-hi:]));o=[]
    while x>=0:o.append(int(x));x=prev[x]
    return o[::-1]
def grid(img,py,px,sign,off=0):
    g=img.mean(2);rows=joints(g.mean(1),py,sign,0);R=[]
    for a,b in zip(rows,rows[1:]):
        q=max(3,int((b-a)*.2));R.append((a+off,b+off,[c+off for c in joints(g[a+q:b-q].mean(0),px,sign,0)]))
    return R
def build(n,tile,py,px,sign,srcpy,srcpx,regular=None):
    o=rd(O+f'b14-{n}.jpg');S=1024
    f=rd(tile)[116:,116:];src=grid(f,srcpy,srcpx,sign);units=[(a,b,c,d) for a,b,cs in src for c,d in zip(cs,cs[1:])]
    print(n,'source rows',len(src),'units',len(units),'pitch',np.diff([r[0] for r in src]).mean().round(1))
    if regular:
        NX,NY=regular;cells=[(j*S/NY,(j+1)*S/NY,(i+.5*(j%2))*S/NX,(i+1+.5*(j%2))*S/NX) for j in range(NY) for i in range(NX)]
    else:
        big=np.tile(o,(2,2,1));g=grid(big[:,:],py,px,sign);cells=[]
        st=next(k for k,r in enumerate(g) if r[0]>20);y0=g[st][0]
        for a,b,cs in g[st:]:
            if a>=y0+S-py*.5:break
            b=min(b,y0+S) if b>y0+S-py*.4 else b
            k0=next(k for k,c in enumerate(cs) if c>30);x0=cs[k0]
            for c,d in zip(cs[k0:],cs[k0+1:]):
                if c>=x0+S-px*.5:break
                cells.append((a,b,c,x0+S if d>x0+S-px*.4 else d))
    print(' cells',len(cells))
    out=np.zeros((S,S,3),np.float32);r=np.random.default_rng(14);order=[]
    while len(order)<len(cells):order+=list(r.permutation(len(units)))
    for (y0,y1,x0,x1),k in zip(cells,order):
        a,b,c,d=units[k];Y0,Y1,X0,X1=int(round(y0)),int(round(y1)),int(round(x0)),int(round(x1))
        u=cv2.resize(f[a:b,c:d],(X1-X0,Y1-Y0),interpolation=cv2.INTER_CUBIC)
        if r.random()<.5:u=u[:,::-1]
        out[np.ix_(np.arange(Y0,Y1)%S,np.arange(X0,X1)%S)]=u
    return np.clip(out,0,255),o
def finish(n,e,o,target,var,sat,fine):
    a=lin(e);ol=lin(o);hp=ol.mean(2,keepdims=True);bl=cv2.GaussianBlur(np.pad(hp[...,0],16,'wrap'),(0,0),2.2)[16:-16,16:-16,None]
    a=a*np.clip(hp/np.maximum(bl,1e-3),.55,1.7)**fine
    m=a.mean((0,1));a=m*np.maximum(a/m,1e-4)**var;g=a.mean(2,keepdims=True);a=np.maximum(0,g+(a-g)*sat);a=a*lin(np.float32(target))/a.mean((0,1))
    im=enc(a).astype(np.uint8)[:,:,::-1]
    for p,q in((D,90),(D+'phone/',86)):cv2.imwrite(p+f'b14-{n}.jpg',im,[1,q,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    return im
if __name__=='__main__':
    import shutil
    for q in('','phone/'):shutil.copy(O+q+'b14-stone.jpg',D+q+'b14-stone.jpg')
    e,o=build('brick','brick_tile.webp',34.1,102.4,+1,34.5,102,(10,30));A=finish('brick',e,o,(156,107,90),1.12,1.0,.55)
    e,o=build('paver','paver_tile.webp',51.5,102.5,-1,50,98.5);B=finish('paver',e,o,(168,133,118),1.2,1.0,.7)
    nm=cv2.imread(O+'b14-paver-normal.jpg')
    cv2.imwrite('newtex.jpg',np.hstack([A[:620,:620],B[:620,:620],cv2.addWeighted(B[:620,:620],.5,nm[:620,:620],.5,0)]))
