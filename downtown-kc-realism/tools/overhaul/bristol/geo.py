import json,numpy as np,ctypes
L=ctypes.CDLL('/home/claude/fx/pj/ras.so');n_=np.hypot(1,.055)
C=json.load(open('/home/claude/fx/pj/b/cams.json'));SITE=np.array(C['site']).reshape(4,4).T
HIDE=__import__('re').compile(r'avaturn|canopy|- rod|soffit$|tree|planter|leaf|leaves|plant|flower|Trailing|Parked|car |lamp post|pole|banner|litter|fallen|Contact|basket|curb wall rail|festoon|catenary|bulb|Seat wall',2)
def load():
    d=json.load(open('/home/claude/fx/exp/exp.json'));B=np.memmap('/home/claude/fx/exp/exp.bin',np.float32,'r');at=0;P=[];I=[];K=[]
    for k,p in enumerate(d['parts']):
        c=p['verts'];q=np.array(B[at:at+3*c]).reshape(-1,3);at+=10*c
        if HIDE.search(p['name']) and p['name']!='Soffit':continue
        x,z=q[:,0]+139.6,q[:,2]-164.45;u=(x+z*.055)/n_;v=(z-x*.055)/n_;m=((u>-32)&(u<12)&(v>-2)&(v<30)).reshape(-1,3).any(1)
        if not m.any():continue
        w=q.reshape(-1,3,3)[m];P.append(w);I.append(np.full(len(w),k));K.append(np.stack([u,q[:,1],v],1).reshape(-1,3,3)[m])
    P,K,I=np.concatenate(P),np.concatenate(K),np.concatenate(I)
    for _ in range(12): # long pieces run behind the cameras, so cut everything to under 2 m
        e=np.linalg.norm(P-np.roll(P,-1,1),axis=2);k=e.argmax(1);big=e.max(1)>2
        if not big.any():break
        r=np.arange(len(P))[big];a=k[big];b=(a+1)%3
        def cut(T):
            t=T[big];m=(t[np.arange(len(r)),a]+t[np.arange(len(r)),b])/2;x=t.copy();y=t.copy();x[np.arange(len(r)),b]=m;y[np.arange(len(r)),a]=m;return np.concatenate([T[~big],x,y])
        P,K=cut(P),cut(K);I=np.concatenate([I[~big],I[big],I[big]])
    return d['parts'],P,K,I
def raster(S,W,H):
    zb=np.full(W*H,1e9,np.float32);id=np.full(W*H,-1,np.int32);S=np.ascontiguousarray(S.astype(np.float32));f=ctypes.POINTER(ctypes.c_float)
    L.ras(S.ctypes.data_as(f),len(S),W,H,zb.ctypes.data_as(f),id.ctypes.data_as(ctypes.POINTER(ctypes.c_int)));return zb.reshape(H,W),id.reshape(H,W)
def project(q,cam,W=1344,H=896): # site metres -> pixels, distance
    V=np.array(cam['view'][0]).reshape(4,4).T;P=np.array(cam['view'][1]).reshape(4,4).T
    s=q.shape[:-1];h=np.c_[q.reshape(-1,3),np.ones(q.size//3)]@SITE.T@V.T;z=-h[:,2];c=h@P.T;o=np.stack([(c[:,0]/c[:,3]+1)/2*W,(1-c[:,1]/c[:,3])/2*H,z],1);o[z<.3]=np.nan;return o.reshape(*s,3)
