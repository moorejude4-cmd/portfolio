"""A second look at every front the first cameras did not see well enough: cameras are placed where the missing spots can be seen from.
python fill.py CITY STRIPS.json CHOSEN.json ROUTED.json      adds the pictures to CHOSEN.json, the fronts they were made for get their new coverage in ROUTED.json
Works for any direction: a missing spot says itself which way it looks. A spot no free place in the street can see stays missing, and is reported."""
import sys,json,math,re,time,numpy as np
import strips as T
from strips import scene,points,seen,LOW
from city import City
GOAL=.965;MOST=8
def free(K,e): # nobody can stand inside a wall: the nearest surface around the camera is not closer than a hand
    c=K.mean(1);return np.min(np.linalg.norm(c-e,axis=1))>.45
def one(a):
    j,f,cams=a;L=f['len'];h=min(f['top'],LOW);K,I=scene(T.c,f['frame'],-L/2-9,L/2+9,-15.);N=np.cross(K[:,1]-K[:,0],K[:,2]-K[:,0]);N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None];p,t=points(K,-L/2,L/2,h);g=T.glass[T.c.I[I[t]]];m=~g&(np.abs(p[:,2])<5);p,t=p[m],t[m]
    if not len(p):return j,f['seen'],[],{}
    b=seen(K,N,p,t,cams);was=float((b>20).mean());new=[];tried=0
    P0=p;n=N[t]*np.where(((np.array([0,2.,-9.])-p)*N[t]).sum(1)>0,1,-1)[:,None] # surfaces have two sides here, the one towards the street counts
    for go in range(MOST):
        left=np.where(b<=20)[0]
        if 1-len(left)/len(p)>=GOAL or len(left)<6:break
        r=np.random.RandomState(go);S=left[r.choice(len(left),min(14,len(left)),False)];C=[]
        for i in S:
            for d in(2.2,4.,7.):
                for s in(-.7,0.,.7):
                    v=n[i]*np.array([1,.25,1]);v[2]-=.35;v/=np.linalg.norm(v);w=np.array([v[0]*math.cos(s)-v[2]*math.sin(s),v[1],v[0]*math.sin(s)+v[2]*math.cos(s)]);e=p[i]+w*d;e[1]=np.clip(e[1],1.3,12.)
                    if e[2]<0 and free(K,e):C.append(([float(x) for x in e],[float(x) for x in p[i]],58))
        tried+=len(C)
        if not C:break
        sub=left if len(left)<900 else left[r.choice(len(left),900,False)];best=None
        for v in C:
            q=float((seen(K,N,p[sub],t[sub],[v])>20).mean())
            if best is None or q>best[0]:best=(q,v)
        if best[0]*len(left)/len(p)<.006:break
        new.append(best[1]);b=np.maximum(b,seen(K,N,p,t,[best[1]]))
    lo=p[:,1]<4.5;return j,dict(pictures=len(cams)+len(new),covered=round(float((b>20).mean()),4),sharp=round(float((b[lo]>60).mean()),4) if lo.any() else 1.,median=round(float(np.median(b)),1)),new,dict(was=round(was,4),tried=tried)
if __name__=='__main__':
    from multiprocessing import Pool
    t0=time.time();T.c=c=City(sys.argv[1]);D=json.load(open(sys.argv[2]))['fronts'];CH=json.load(open(sys.argv[3]));L=json.load(open(sys.argv[4]));J=[];home={}
    T.glass=np.array([p['metal']>.8 or p['clear'] for p in c.P])|np.array([bool(re.search('glass|mirror|pane|panorama|interior|dining',p['name'],re.I)) for p in c.P])
    for k,s in enumerate(CH['strips']):
        x=-sum(L[j]['len'] for j in s['ids'])/2
        for j in s['ids']:
            c0=x+L[j]['len']/2;x+=L[j]['len'];home[j]=(k,c0)
            if L[j]['way']=='picture' and L[j]['seen']['covered']<.95:J.append((j,L[j],[([v[0][0]-c0,*v[0][1:]],[v[1][0]-c0,*v[1][1:]],v[2]) for v in s['cams'] if abs(v[1][0]-c0)<L[j]['len']/2+14]))
    with Pool(int(__import__("os").environ.get("KC_CPU","2"))) as pool:
        for j,q,new,say in pool.imap_unordered(one,J,1):
            k,c0=home[j];L[j]['seen']=q;L[j]['own']+=len(new);CH['strips'][k]['cams']+=[[[round(v[0][0]+c0,3),round(v[0][1],3),round(v[0][2],3)],[round(v[1][0]+c0,3),round(v[1][1],3),round(v[1][2],3)],v[2],j] for v in new];CH['strips'][k]['pictures']+=len(new)
            print(j,'wall',L[j]['wall'],say.get('was'),'->',q['covered'],'with',len(new),'more pictures',flush=True)
    json.dump(CH,open(sys.argv[3],'w'));json.dump(L,open(sys.argv[4],'w'));print(len(J),'fronts',sum(s['pictures'] for s in CH['strips']),'pictures in all',round(time.time()-t0),'s')
