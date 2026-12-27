"""Second pass on concrete: keep FLUX's own light gray instead of the old tan. Albedo is held to what clean concrete really reflects."""
from mats import *
def keep(n,f,level,warm=(1,1,1),phone=True):
    a=lin(rd(D+n+'.jpg'));t=lin(rd(X+f+'.png')).mean((0,1));t=t/t.mean()*np.array(warm);t*=level/t.mean();save(n,enc(a*t/a.mean((0,1))))
keep('b14-planter','planter_11',.50,(1.02,1.,.97));keep('b14-curb','curbstone_11',.34,(1.05,1.,.92))
S=1024;a=flat(tile('concrete_11'),200,.5);a=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);b=cv2.resize(flat(tile('concrete_3'),200,.5),(512,512),interpolation=cv2.INTER_AREA)
g=np.zeros((S,S,3),np.float32);h=np.zeros((S,S),np.float32)   # four 1.5 m slabs, each its own cut of FLUX concrete
for (r,c),s,k in zip(((0,0),(0,1),(1,0),(1,1)),(a,b[:,::-1],b[::-1],a[::-1,::-1]),(1.,.94,.97,1.05)):g[r*512:r*512+512,c*512:c*512+512]=s*k
y,x=np.mgrid[0:S,0:S];d=np.minimum(np.minimum(x%512,512-x%512),np.minimum(y%512,512-y%512)).astype(np.float32);j=np.clip(1-(d-1.5)/1.5,0,1);dirt=np.exp(-d/16);g=g/g.mean((0,1))*np.array([.425,.42,.405]);g*=(1-.72*j-.13*dirt*(1-j))[...,None]
save('fx-walk',enc(g),512);h=lin(enc(g)).mean(2);rel=(h/np.maximum(wblur(h,10),1e-3)-1)*.35-1.6*cv2.GaussianBlur(j,(0,0),1.2);gx=(np.roll(rel,-1,1)-np.roll(rel,1,1))*.9;gy=(np.roll(rel,-1,0)-np.roll(rel,1,0))*.9;v=np.stack([-gx,gy,np.ones_like(gx)],2);v/=np.linalg.norm(v,axis=2,keepdims=True);save('fx-walk-normal',(v+1)*127.5,512,88)
