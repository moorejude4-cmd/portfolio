import json,ctypes,os,re,subprocess,numpy as np
H0=os.path.dirname(os.path.abspath(__file__));SO='/tmp/ras2.so'
if not os.path.exists(SO):subprocess.run(['gcc','-O3','-march=native','-shared','-fPIC','-o',SO,H0+'/ras.c','-lm'],check=True)
L=ctypes.CDLL(SO);F=ctypes.POINTER(ctypes.c_float)
def raster(S,W,H,near=-1e30):
    ctypes.c_float.in_dll(L,'ras_near').value=near;zb=np.full(W*H,1e9,np.float32);t=np.full(W*H,-1,np.int32);S=np.ascontiguousarray(S.astype(np.float32));L.ras(S.ctypes.data_as(F),len(S),W,H,zb.ctypes.data_as(F),t.ctypes.data_as(ctypes.POINTER(ctypes.c_int)));return zb.reshape(H,W),t.reshape(H,W)
def load(stem,frame):
    P=json.load(open(stem+'.json'));B=np.fromfile(stem+'.bin',np.float32);at=0;Q=[];C=[];I=[]
    for i,p in enumerate(P):n=p['tris'];Q.append(B[at:at+9*n].reshape(-1,3,3));at+=9*n;C.append(B[at:at+3*n].reshape(-1,3));at+=3*n;I.append(np.full(n,i))
    Q,C,I=np.concatenate(Q),np.concatenate(C),np.concatenate(I)
    for _ in range(14): # long pieces run behind the cameras, so nothing stays over 2 m
        e=np.linalg.norm(Q-np.roll(Q,-1,1),axis=2);k=e.argmax(1);b=e.max(1)>2
        if not b.any():break
        r=np.arange(b.sum());a=k[b];c=(a+1)%3;t=Q[b];m=(t[r,a]+t[r,c])/2;x=t.copy();y=t.copy();x[r,c]=m;y[r,a]=m;Q=np.concatenate([Q[~b],x,y]);C=np.concatenate([C[~b],C[b],C[b]]);I=np.concatenate([I[~b],I[b],I[b]])
    a,b=np.array(frame[0]),np.array(frame[1]);K=np.stack([Q[...,0]*a[0]+Q[...,2]*a[1]+a[2],Q[...,1],Q[...,0]*b[0]+Q[...,2]*b[1]+b[2]],-1)
    return P,Q,K,C,I
def project(q,view,W=1344,H=896): # world metres -> pixels and distance
    V=np.array(view[0]).reshape(4,4).T;P=np.array(view[1]).reshape(4,4).T;s=q.shape[:-1];h=np.c_[q.reshape(-1,3),np.ones(q.size//3)]@V.T;z=-h[:,2];c=h@P.T
    with np.errstate(all='ignore'):o=np.stack([(c[:,0]/c[:,3]+1)/2*W,(1-c[:,1]/c[:,3])/2*H,z],1)
    o[z<.3]=np.nan;return o.reshape(*s,3)
def world(u,y,v,frame):
    a,b=np.array(frame[0]),np.array(frame[1]);M=np.linalg.inv(np.array([a[:2],b[:2]]));x=M@np.stack([np.ravel(u)-a[2],np.ravel(v)-b[2]]);return np.stack([x[0].reshape(np.shape(u)),np.broadcast_to(y,np.shape(u)),x[1].reshape(np.shape(u))],-1)
def normals(K):
    n=np.cross(K[:,1]-K[:,0],K[:,2]-K[:,0]);a=np.linalg.norm(n,axis=1);return n/np.maximum(a,1e-12)[:,None],a/2
