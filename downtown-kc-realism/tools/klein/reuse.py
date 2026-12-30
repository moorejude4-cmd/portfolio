"""Can one square of material dress a whole wall without showing that it repeats? Offline: lays the square out plainly and with the shuffled layout, and measures how much the wall looks like itself one or more metres further on.
python reuse.py TILE.jpg METRES OUT.jpg [ROW]     ROW: height of one course in metres, for brick and stone: pieces only move by whole courses"""
import sys,json,cv2,numpy as np
PX=60;W,H=26.,9.
def sample(T,u,v,m):h,w=T.shape[:2];return cv2.remap(T,((u/m)%1*w).astype(np.float32),((v/m)%1*h).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def rnd(i,j,k):x=np.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return x-np.floor(x)
def shuffled(T,u,v,m,row=0.,col=0.):
    """Three overlapping copies on a triangle grid, each from another place of the square, blended by height so nothing gets soft. The same few lines fit in a shader."""
    s=m*.62;a=u/s;b=v/s;p=a-b*.57735;q=b*1.1547;i,j=np.floor(p),np.floor(q);f,g=p-i,q-j;h=1-f-g;up=h>0;V=[(np.where(up,i,i+1),np.where(up,j,j+1),np.abs(h)),(i+np.where(up,1,0),j+np.where(up,0,1),np.where(up,f,1-f)),(i+np.where(up,0,1),j+np.where(up,1,0),np.where(up,g,1-g))]
    mean=T.reshape(-1,3).mean(0);acc=0;ww=0
    for x,y,w in V:
        du,dv=rnd(x,y,1)*m,rnd(x,y,2)*m
        if row:dv=np.round(dv/row)*row;du=np.round(du/col)*col if col else du
        c=sample(T,u+du,v+dv,m).astype(np.float32);k=np.clip(w,1e-4,1)**9;acc=acc+c*k[...,None];ww=ww+k
    o=acc/ww[...,None];var=.5*(rnd(np.floor(u/3.1),np.floor(v/2.3),5)-.5);n=cv2.resize(np.random.RandomState(4).rand(5,12).astype(np.float32),(u.shape[1],u.shape[0]),interpolation=cv2.INTER_CUBIC)-.5;return np.clip(o*(1+.16*n[...,None]),0,255) # slow change of tone over metres, like real walls have
def alike(im,least=.8): # strongest likeness of the wall with itself, moved by at least `least` metres
    g=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),PX*.05)-cv2.GaussianBlur(g,(0,0),PX*1.2);h,w=g.shape;F=np.fft.rfft2(g,(2*h,2*w));A=np.fft.irfft2(F*np.conj(F));O=np.fft.rfft2(np.ones_like(g),(2*h,2*w));n=np.fft.irfft2(O*np.conj(O));A=np.where(n>h*w*.25,A/np.maximum(n,1),0)/(g.var()+1e-6);r=int(least*PX);A[:r,:r]=A[-r:,:r]=A[:r,-r:]=A[-r:,-r:]=0;return float(A.max())
if __name__=='__main__':
    T=cv2.imread(sys.argv[1]);m=float(sys.argv[2]);row=float(sys.argv[4]) if len(sys.argv)>4 else 0.;v,u=np.meshgrid((np.arange(int(H*PX))+.5)/PX,(np.arange(int(W*PX))+.5)/PX,indexing='ij');a=sample(T,u,v,m).astype(np.float32);b=shuffled(T,u,v,m,row,row*3)
    print(json.dumps(dict(tile=sys.argv[1].split('/')[-1],plain=round(alike(a),3),shuffled=round(alike(b),3))));cv2.imwrite(sys.argv[3],np.vstack([a,np.full((12,a.shape[1],3),255),b]).astype(np.uint8),[1,85])
