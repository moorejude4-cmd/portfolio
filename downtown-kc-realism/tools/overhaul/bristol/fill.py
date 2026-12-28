"""How much of Klein's light to add. The running game was photographed with 0, 0.15 and 0.6 added everywhere; for each spot, find the amount that lands on Klein's brightness."""
from bake2 import *
KL,g0,_=collect('klein');D=[];G=g0.copy()
for f in('cal0','cal0.15'):d,g,_=collect(f);D.append(lum(d));G&=g
# the brightest step exists for the middle camera only: learn the curve there and use it everywhere
def one(kind):
    for n,im,w in views(kind):
        if n=='c':return lum(im),w>1e-6
a,ga=one('cal0.15');b,gb=one('cal0.6');m=ga&gb&ok&~isg;x=a[m];r=np.clip(b[m]/np.maximum(x,1e-3),1,8);bins=np.quantile(x,np.linspace(0,1,25));cx=[];cr=[]
for p,q in zip(bins,bins[1:]):
    s=(x>=p)&(x<=q)
    if s.sum()>50:cx.append(x[s].mean());cr.append(np.median(r[s]))
D.append(D[1]*np.interp(D[1],cx,cr));T=lum(KL);F=np.zeros((H,W),np.float32);fs=np.array([0,.15,.6]);rep=[]
for i in np.unique(pid[ok]):
    if glass[i]:m=G&up&(pid==i)
    else:m=G&(pid==i)&~LETD
    if m.sum()<300:continue
    w=m.astype(np.float32);sg=26 if glass[i] else 42;B=lambda q:cv2.GaussianBlur((q*w).astype(np.float32),(0,0),sg)/np.maximum(cv2.GaussianBlur(w,(0,0),sg),1e-4)
    d0,d1,d2=[B(q) for q in D];t_=B(T);s1=np.maximum(d1-d0,1e-4)/.15;s2=np.maximum(d2-d1,1e-4)/.45
    f=np.where(t_<=d0,0,np.where(t_<=d1,(t_-d0)/s1,.15+(t_-d1)/s2));f=np.clip(f,0,1.6);have=cv2.GaussianBlur(w,(0,0),sg)>.02;med=np.median(f[m]);mm=(pid==i)&(up if glass[i] else ok);F[mm]=np.where(have,f,med)[mm];rep.append((name[i],parts[i]['mname'],'now',round(float(D[0][m].mean()),3),'klein',round(float(T[m].mean()),3),'light to add',round(float(np.median(f[m])),2)))
print(*rep,sep='\n');F=F.astype(np.float32)
s=cv2.resize(np.where(F>0,F,0),(W//4,H//4),interpolation=cv2.INTER_AREA);k=cv2.resize((F>0).astype(np.float32),(W//4,H//4),interpolation=cv2.INTER_AREA);s=np.where(k>.02,s/np.maximum(k,.02),0).astype(np.float32);cv2.imwrite(R+'fill.png',np.clip(s/2*255,0,255).round().astype(np.uint8));print('mean',F[ok].mean(),'max',F.max())
