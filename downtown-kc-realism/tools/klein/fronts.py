"""Turns one stretch of street wall into fronts the pipeline can photograph and paint, from geometry alone: which way it faces, where it steps back, turns or curves, how high it goes, what is glass.
python fronts.py CITY WALLS.json OUT.json     WALLS: [{id, mid:[x,z] in world metres, n:[x,z] outward, len}]
Every front has its own frame, so a corner cut at an angle or a curved face is a chain of flat fronts, each no more than TURN degrees off its surface."""
import sys,json,math,re,numpy as np
import geometry as G,names
from city import City,frame
Q=8;TOP=30.;REC=.9;TURN=14.;WIDE=26.;TIER=14.
def view(c,F,u0,u1,v0,v1,top=TOP,q=Q):
    """What faces the street in the box: depth and triangle for every 1/q m, plants, lamps, cars and people taken away."""
    R=np.array([F[0][:2],F[1][:2]]);t=np.array([F[0][2],F[1][2]]);P=(np.array([[a,b] for a in(u0,u1) for b in(v0,v1)])-t)@np.linalg.inv(R).T
    ix=c.near(P[:,0].min(),P[:,0].max(),P[:,1].min(),P[:,1].max());ix=ix[~c.soft[c.I[ix]]&(c.lo[ix,1]<top)]
    T=c.Q[ix];K=np.stack([T[...,0]*R[0,0]+T[...,2]*R[0,1]+t[0],T[...,1],T[...,0]*R[1,0]+T[...,2]*R[1,1]+t[1]],-1);m=(K[...,2].max(1)>v0)&(K[...,2].min(1)<v1);ix,K=ix[m],K[m]
    W,H=int(round((u1-u0)*q)),int(top*q);S=np.stack([(K[...,0]-u0)*q,(top-K[...,1])*q,K[...,2]],-1);z,s=G.raster(S,W,H,v0);z=np.where((s>=0)&(z<v1),z,np.nan);return z,np.where(s>=0,ix[np.maximum(s,0)],-1),ix,K
def lines(X,V,tol=.22):
    """A plan line as straight pieces (split at the farthest point until every point is within tol)."""
    out=[]
    def go(a,b):
        if b-a<2:out.append((a,b));return
        d=np.array([X[b]-X[a],V[b]-V[a]]);l=np.hypot(*d);e=np.abs((X[a:b+1]-X[a])*d[1]-(V[a:b+1]-V[a])*d[0])/max(l,1e-6);k=int(e.argmax())
        if e[k]>tol and 0<k<b-a:go(a,a+k);go(a+k,b)
        else:out.append((a,b))
    go(0,len(X)-1);return out
def fronts(c,w):
    n=np.array(w['n'],float);n/=np.hypot(*n);mid=np.array(w['mid'],float);F=frame(n,mid);h=w['len']/2;z,s,ix,K=view(c,F,-h,h,-7.,9.);H,W=z.shape;y=TOP-(np.arange(H)+.5)/Q
    name=np.array([p['name'] for p in c.P],dtype=object);shade=np.array([bool(names.shade.search(p['name'])) or bool(names.sign.search(p['name'])) for p in c.P])
    glass=np.array([p['metal']>.8 or p['clear'] for p in c.P])|np.array([bool(re.search('glass|mirror|pane',p['name'],re.I)) for p in c.P])
    ok=(s>=0)&~shade[c.I[np.maximum(s,0)]];zz=np.where(ok,z,np.nan)
    # the line the wall follows on the map: the usual depth of its lower 7 m, column by column
    band=(y>.6)&(y<7);D=np.full(W,np.nan)
    for x in range(W):
        q=zz[band,x];q=q[np.isfinite(q)]
        if len(q)>Q:
            r=np.round(q/.15).astype(int);r0=r.min();cnt=np.convolve(np.bincount(r-r0),[1,1,1],'same');b=int(np.where(cnt>=max(.45*cnt.max(),Q))[0][0]) if (cnt>=max(.45*cnt.max(),Q)).any() else int(cnt.argmax());b=b+int(cnt[b:b+3].argmax());D[x]=np.median(q[np.abs(q-(b+r0)*.15)<.25]) # the nearest plane that is a real share of the wall: decks of a garage, not the wall behind them
    have=np.isfinite(D);
    if have.mean()<.25:return dict(id=w['id'],fronts=[],why='no wall here',have=round(float(have.mean()),2))
    X=(np.arange(W)+.5)/Q-h;k=np.where(have)[0];D=np.interp(np.arange(W),k,D[k]);import cv2
    D=cv2.medianBlur(D.astype(np.float32).reshape(1,-1),5).ravel().astype(float) if W>8 else D
    # steps deeper than REC start a new front, slants and curves are cut into flat pieces
    cut=[0]+[int(i)+1 for i in np.where(np.abs(np.diff(D))>REC*.6)[0]]+[W];runs=[[a,b] for a,b in zip(cut[:-1],cut[1:]) if b-a>=1];piece=[]
    for a,b in runs:
        L=lines(X[a:b],D[a:b]) if b-a>4 else [(0,b-a-1)]
        for i,j in L:piece.append([a+i,a+j+1])
    # small pieces join the neighbour on the nearer plane, they are pilasters and door reveals
    P=[dict(a=a,b=b,d=float(np.median(D[a:b])),k=float(np.polyfit(X[a:b],D[a:b],1)[0]) if b-a>8 else 0.) for a,b in piece if b>a]
    while len(P)>1:
        i=min(range(len(P)),key=lambda i:P[i]['b']-P[i]['a']);p=P[i]
        if (p['b']-p['a'])/Q>=2.4:break
        L=[j for j in(i-1,i+1) if 0<=j<len(P)];j=min(L,key=lambda j:(abs(P[j]['d']-p['d']),-(P[j]['b']-P[j]['a'])));P[j]['a'],P[j]['b']=min(P[j]['a'],p['a']),max(P[j]['b'],p['b']);P.pop(i)
    i=0
    while i+1<len(P): # two pieces on one plane are one wall
        p,q=P[i],P[i+1];same=abs(math.degrees(math.atan(p['k'])-math.atan(q['k'])))<TURN*.5 and abs((p['d']+p['k']*(X[p['b']-1]-X[(p['a']+p['b']-1)//2]))-(q['d']+q['k']*(X[q['a']]-X[(q['a']+q['b']-1)//2])))<REC*.75
        if same:
            m=np.r_[p['a']:q['b']];kk=np.polyfit(X[m],D[m],1);P[i]=dict(a=p['a'],b=q['b'],d=float(np.median(D[m])),k=float(kk[0]) if abs(kk[0])>.03 else 0.);P.pop(i+1)
        else:i+=1
    out=[]
    for p in P:
        a,b=p['a'],p['b'];L0=(b-a)/Q;ang=math.atan(p['k']);u=(X[a]+X[b-1])/2;v=p['d'];R=np.array([F[0][:2],F[1][:2]]);pt=np.linalg.inv(R)@(np.array([u,v])-np.array([F[0][2],F[1][2]]))
        nn=-(np.array(F[1][:2])*math.cos(ang)-np.array(F[0][:2])*math.sin(ang)) if abs(ang)>.03 else -np.array(F[1][:2]) # the piece's own outward direction
        col=ok[:,a:b]&(np.abs(z[:,a:b]-(D[a:b]))<3.2);rowf=col.mean(1);r=np.where(rowf>.35)[0];top=float(y[r.min()]) if len(r) else 0.
        vis=s[:,a:b][(s[:,a:b]>=0)&(y[:,None]<min(top+.2,TIER+.2))&(y[:,None]>.3)];gl=float(glass[c.I[vis]].mean()) if len(vis) else 0.
        dd=(z[:,a:b]-D[a:b])[(y>.6)&(y<min(top,TIER))];hole=float((np.nan_to_num(dd,nan=9.)>REC).mean()) if dd.size else 0.
        out.append(dict(frame=frame(nn,pt),at=pt.round(3).tolist(),n=nn.round(5).tolist(),len=round(L0/math.cos(ang),2),top=round(top,2),glass=round(gl,2),hole=round(hole,2),turn=round(math.degrees(ang),1),step=round(v,2)))
    # long fronts are cut into pieces a run can hold
    cutup=[]
    for f in out:
        k=max(1,math.ceil(f['len']/WIDE-.04))
        for i in range(k):
            q=dict(f);L=f['len']/k;o=(i+.5)*L-f['len']/2;U=np.array(f['frame'][0][:2]);at=np.array(f['at'])+U*o;q.update(len=round(L,2),at=at.round(3).tolist(),frame=frame(f['n'],at));cutup.append(q)
    return dict(id=w['id'],fronts=cutup,have=round(float(have.mean()),2))
if __name__=='__main__':
    import time;c=City(sys.argv[1]);W=json.load(open(sys.argv[2]));t=time.time();R=[fronts(c,w) for w in W];json.dump(R,open(sys.argv[3],'w'));print(len(W),'walls',sum(len(r['fronts']) for r in R),'fronts',round(time.time()-t,1),'s')
