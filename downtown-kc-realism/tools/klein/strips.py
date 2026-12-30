"""Cameras for a whole side of a block at once, and a check of what they see. No pictures needed.
python strips.py CITY FRONTS.json OUT.json
Neighbouring fronts that face the same way are one strip. The strip is photographed in a row, so pictures overlap the walls next door instead of starting over at every wall.
The check stands where players stand (three distances, five places a front), takes every point of the building they can see and asks: does a planned picture show it, square enough and sharp enough?"""
import sys,json,math,re,time,numpy as np
import geometry as G,names
from city import City,frame
W,H=1344,896;SAME=9.;GAP=3.5;PLANE=3.;LOW=14.
def strips(L):
    """L: fronts with frame/at/n/len/top. Gives lists of indices, left to right as seen from the street."""
    n=np.array([f['n'] for f in L]);at=np.array([f['at'] for f in L]);left=set(range(len(L)));out=[]
    def edge(i,s):U=np.array(L[i]['frame'][0][:2]);return at[i]+U*s*L[i]['len']/2
    while left:
        i=min(left);left.discard(i);g=[i];go=True
        while go:
            go=False
            for e,s in((0,-1),(-1,1)):
                a=g[e];best=None
                for j in left:
                    if n[a]@n[j]<math.cos(math.radians(SAME)):continue
                    d=edge(j,-s)-edge(a,s)
                    if abs(d@n[a])<PLANE and abs(d@np.array(L[a]['frame'][0][:2]))<GAP:best=j;break
                if best is not None:left.discard(best);g.insert(0,best) if s<0 else g.append(best);go=True
        out.append(g)
    return out
def now(L,h,f=0.): # what plan.py asks for today, for one front from -L/2 to L/2
    y=min(3.6,h*.36);n=max(1,round(L/11));V=[([(i+.5)*L/n-L/2,y,f-14.3],[(i+.5)*L/n-L/2,h*.42,f],50) for i in range(n)]+[([-L*.4,y,f-9.6],[0,4.2,f],50),([L*.4,y,f-9.6],[0,4.2,f],50)]
    c=[v[1][0] for v in V[:n]]
    for i,s in enumerate((-L/2,L/2)):
        if all(abs(s-q)>8.7 for q in c):V.append(([s+(4.5 if i==0 else -4.),y,f-13.4],[s+(5. if i==0 else -4.5),4.4,f],50))
    n=max(1,round(L/8.5));return V+[([(i+.5)*L/n-L/2,2.3,f-8.6],[(i+.5)*L/n-L/2,2.5,f],46) for i in range(n)]
def row(L,h,sides=True,f=0.): # a strip of length L: wide pictures every 16 m, close ones every 9.6 m, slanted ones both ways every 16 m for returns, reveals and awnings
    P=lambda d:[(i+.5)*L/max(1,math.ceil(L/d-.12))-L/2 for i in range(max(1,math.ceil(L/d-.12)))];hh=min(h,LOW);y=min(6.2,max(3.,hh*.5))
    V=[([x,y,f-14.3],[x,y,f],50) for x in P(16.5)]+[([x,2.4,f-8.6],[x,2.6,f],46) for x in P(10.)]
    if sides:V+=[([x+s*8.,3.,f-9.4],[x-s*1.,min(3.8,hh*.5),f+.3],52) for x in P(17.) for s in(-1,1)]
    return V
def shoot(K,e,l,fov,w,h):
    e,l=np.array(e,float),np.array(l,float);d=l-e;d/=np.linalg.norm(d);r=np.cross([0,1.,0],d);r/=np.linalg.norm(r);up=np.cross(d,r);p=K-e;z=p@d;k=h/2/math.tan(math.radians(fov/2))
    with np.errstate(all='ignore'):return np.stack([w/2+(p@r)/z*k,h/2-(p@up)/z*k,z],-1),k
def picture(K,cam,w,h):
    S,k=shoot(K,*cam,w,h);bad=(S[...,2]<.3).any(1);S=np.stack([S[...,0],S[...,1],-1/np.maximum(S[...,2],.3)],-1);S[bad]=np.nan;z,t=G.raster(S,w,h);return z,t
def split(K,I,m=3.):
    for _ in range(12):
        e=np.linalg.norm(K-np.roll(K,-1,1),axis=2);b=e.max(1)>m
        if not b.any():break
        r=np.arange(b.sum());a=e.argmax(1)[b];c=(a+1)%3;t=K[b];q=(t[r,a]+t[r,c])/2;x=t.copy();y=t.copy();x[r,c]=q;y[r,a]=q;K=np.concatenate([K[~b],x,y]);I=np.concatenate([I[~b],I[b],I[b]])
    return K,I
def scene(c,F,u0,u1,v0=-6.,v1=6.,top=17.):
    R=np.array([F[0][:2],F[1][:2]]);t=np.array([F[0][2],F[1][2]]);P=(np.array([[a,b] for a in(u0,u1) for b in(v0,v1)])-t)@np.linalg.inv(R).T;ix=c.near(P[:,0].min(),P[:,0].max(),P[:,1].min(),P[:,1].max());ix=ix[~c.soft[c.I[ix]]&(c.lo[ix,1]<top)]
    T=c.Q[ix];K=np.stack([T[...,0]*R[0,0]+T[...,2]*R[0,1]+t[0],T[...,1],T[...,0]*R[1,0]+T[...,2]*R[1,1]+t[1]],-1);x=K.mean(1);m=(K[...,0].max(1)>u0)&(K[...,0].min(1)<u1)&(K[...,2].min(1)<v1)&(K[...,2].max(1)>v0);return split(K[m],ix[m])
def points(K,u0,u1,h,step=0.):
    """What players see of the building between u0 and u1: points, their normals, their triangles."""
    L=u1-u0;O=[]
    for d in(3.2,7.,13.):
        for x in(np.linspace(u0+.12*L,u1-.12*L,3) if L>5 else [(u0+u1)/2]):
            for a in((-.75,0.,.75) if d<5 else (-.4,.4)):
                cam=([x,1.65,step-d],[x+math.tan(a)*d,3.2 if d<5 else 5.,step],67);w,hh=240,160;z,t=picture(K,cam,w,hh);yy,xx=np.where(t>=0);dz=-1/z[yy,xx];e,l=map(np.array,cam[:2]);f=(l-e)/np.linalg.norm(l-e);r=np.cross([0,1.,0],f);r/=np.linalg.norm(r);up=np.cross(f,r);k=hh/2/math.tan(math.radians(67/2));p=e+dz[:,None]*(f+((xx+.5-w/2)/k)[:,None]*r-((yy+.5-hh/2)/k)[:,None]*up);O.append((p,t[yy,xx]))
    p=np.concatenate([o[0] for o in O]);t=np.concatenate([o[1] for o in O]);m=(p[:,0]>u0)&(p[:,0]<u1)&(p[:,1]>.25)&(p[:,1]<min(h,LOW));p,t=p[m],t[m]
    if len(p)>6000:i=np.random.RandomState(1).choice(len(p),6000,False);p,t=p[i],t[i]
    return p,t
def seen(K,N,p,t,cams):
    """For every point the best sharpness (pictures' own pixels per metre on the surface) a planned picture gives it."""
    best=np.zeros(len(p))
    for cam in cams:
        z,_=picture(K,cam,W//2,H//2);S,k=shoot(p,*cam,W//2,H//2);x,y=np.floor(S[:,0]),np.floor(S[:,1]);m=(x>=1)&(x<W//2-1)&(y>=1)&(y<H//2-1)&(S[:,2]>.3);i=np.where(m)[0]
        if not len(i):continue
        zz=np.maximum.reduce([z[(y[i]+a).astype(int),(x[i]+b).astype(int)] for a in(-1,0,1) for b in(-1,0,1)]);zz=np.where(zz>1e8,1e9,-1/np.minimum(zz,-1e-6));ok=S[i,2]<zz+.12;d=np.array(cam[0])-p[i];d/=np.linalg.norm(d,axis=1)[:,None];cs=np.abs((N[t[i]]*d).sum(1));q=np.where(ok&(cs>.17),2*k/S[i,2]*np.sqrt(cs),0);best[i]=np.maximum(best[i],q)
    return best
def check(c,f,planner,glass):
    F=f['frame'];h=min(f['top'],LOW);L=f['len'];K,I=scene(c,F,-L/2-9,L/2+9);N=np.cross(K[:,1]-K[:,0],K[:,2]-K[:,0]);N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None];p,t=points(K,-L/2,L/2,h)
    if not len(p):return {k:None for k in planner}
    g=glass[c.I[I[t]]];o=dict(points=len(p),glass=round(float(g.mean()),3));paint=~g&(np.abs(p[:,2])<5)
    for k,fn in planner.items():
        cams=fn(f);b=seen(K,N,p[paint],t[paint],cams);o[k]=dict(pictures=len(cams),covered=round(float((b>20).mean()),4),sharp=round(float((b[p[paint][:,1]<4.5]>60).mean()),4) if (p[paint][:,1]<4.5).any() else 1.,median=round(float(np.median(b)),1)) if paint.any() else dict(pictures=len(cams),covered=1.,sharp=1.,median=0.)
    return o
def _one(a):
    j,f=a;i,x0,Ls=where[j];h=min(max(L[k]['top'] for k in S[i]),LOW);P=dict(today=lambda f:now(f['len'],min(f['top'],LOW)),strip=lambda f:[([v[0][0]-x0,*v[0][1:]],[v[1][0]-x0,*v[1][1:]],v[2]) for v in row(Ls,h) if abs(v[1][0]-x0)<f['len']/2+12]);return j,check(c,f,P,glass)
if __name__=='__main__':
    from multiprocessing import Pool
    t0=time.time();c=City(sys.argv[1]);R=json.load(open(sys.argv[2]));L=[dict(f,wall=r['id']) for r in R for f in r['fronts'] if f['top']>1];S=strips(L);where={}
    for i,g in enumerate(S):
        T=sum(L[j]['len'] for j in g);x=-T/2
        for j in g:where[j]=(i,x+L[j]['len']/2,T);x+=L[j]['len']
    glass=np.array([p['metal']>.8 or p['clear'] for p in c.P])|np.array([bool(re.search('glass|mirror|pane|panorama|interior|dining',p['name'],re.I)) for p in c.P])
    with Pool(int(__import__("os").environ.get("KC_CPU","2"))) as pool:O=dict(pool.imap_unordered(_one,enumerate(L),4))
    for j,f in enumerate(L):f['check']=O[j];f['strip']=where[j][0]
    st=[dict(fronts=g,len=round(where[g[0]][2],2),pictures=len(row(where[g[0]][2],min(max(L[k]['top'] for k in g),LOW)))) for g in S];json.dump(dict(fronts=L,strips=st),open(sys.argv[3],'w'));print(len(L),'fronts',len(S),'strips',round(time.time()-t0,1),'s')
