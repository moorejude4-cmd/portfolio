"""The fewest pictures that show everything players can see of a strip, and what each wall needs at all.
python choose.py CITY STRIPS.json OUT.json
Every surface point is glass (reflections only), a plain material (an existing Klein material carries it), lettering (left alone) or detail that needs a picture of its own.
Cameras are picked one by one, always the one that adds most, until PART of the points have their sharpness."""
import sys,json,math,re,time,numpy as np
import names
from city import City
from strips import row,scene,points,seen,LOW
PART=.965;LEAST=.012
NEAR,FAR=60.,32. # pictures' own pixels per metre: below 4.5 m, above
FAM=[('brick',r'brick'),('stone',r'stone|terra|limestone|granite|cornice|coping|ashlar|cream|marble|travert'),('concrete',r'concrete|garage|deck|slab|precast|parking|block'),('metal',r'metal|steel|iron|frame|mullion|rail|bronze|copper|aluminum|louver|trim|charcoal|dull|gold'),('cloth',r'cloth|awning|canvas|umbrella|banner'),('paint',r'paint|panel|stucco|soffit|canopy|core')]
def family(p):
    n=p['name']+' '+p['mat']
    if p['metal']>.8 or p['clear'] or re.search(r'glass|mirror|pane|panorama|interior|dining|glow',n,re.I):return 'glass'
    if names.sign.search(n) or re.search('sign|screen|billboard|neon|blade|bulb',n,re.I):return 'sign'
    for f,r in FAM:
        if re.search(r,n,re.I):return f
    return 'wall'
def cand(x0,x1,h):
    hh=min(h,LOW);y=min(6.2,max(3.,hh*.5));g=lambda d:np.arange(x0+d/2,x1,d) if x1-x0>d else [(x0+x1)/2];C=[]
    for x in g(3.):C.append(([x,2.4,-8.6],[x,2.6,0],46))
    for x in g(4.):C.append(([x,y,-14.3],[x,y,0],50))
    for x in g(4.):
        for s in(-1,1):C+=[([x+s*8.,3.,-9.4],[x-s*1.,min(3.8,hh*.5),.3],52),([x+s*4.6,2.6,-5.],[x-s*.6,2.8,1.4],56)]
    if hh>7:
        for x in g(6.):C+=[([x,hh*.75,-10.5],[x,hh*.75,.6],50)]
    return C
def one(a):
    i,g=a;fs=[L[j] for j in g];T=sum(f['len'] for f in fs);x=-T/2;PT=[];per=[]
    for f in fs: # each front in its own frame, the cameras of the strip moved into it
        c0=x+f['len']/2;x+=f['len'];h=min(f['top'],LOW);K,I=scene(c,f['frame'],-f['len']/2-9,f['len']/2+9);N=np.cross(K[:,1]-K[:,0],K[:,2]-K[:,0]);N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None];p,t=points(K,-f['len']/2,f['len']/2,h);k=min(len(p),1600)
        if not k:continue
        r=np.random.RandomState(2).choice(len(p),k,False);p,t=p[r],t[r];fam=F[c.I[I[t]]];use=(np.abs(p[:,2])<5)&(fam!='glass')&(fam!='sign');low=p[:,1]<4.6
        parts=len(set(c.I[I[t[use&low]]].tolist()));mix={q:round(float((fam==q).mean()),3) for q in set(fam)};lowmix=np.unique(fam[low],return_counts=True)[1];rough=float(np.std(p[use&low,2])) if (use&low).sum()>9 else 0.;photo=float(np.mean([bool(c.P[j]['map']) and 'row_' in c.maps[c.P[j]['map']]['name'] for j in c.I[I[t[use]]]])) if use.any() else 0.
        PT.append((c0,K,N,p[use],t[use],np.where(p[use,1]<4.6,NEAR,FAR)*(1-.0*p[use,1])));per.append(dict(parts=parts,mix=mix,rough=round(rough,2),photo=round(photo,2),area=round(f['len']*h,1)))
    H=min(max(f['top'] for f in fs),LOW);CA=cand(-T/2,T/2,H);n=sum(len(q[3]) for q in PT);A=np.zeros((len(CA),n),bool);any_=np.zeros(n);need=np.concatenate([q[5] for q in PT]) if PT else np.zeros(0);o=0
    for c0,K,N,p,t,_ in PT:
        for j,v in enumerate(CA):
            if abs(v[1][0]-c0)>14+abs(PT[0][3][:,0]).max() if len(PT[0][3]) else 0:continue
            b=seen(K,N,p,t,[([v[0][0]-c0,*v[0][1:]],[v[1][0]-c0,*v[1][1:]],v[2])]);A[j,o:o+len(p)]=b>=need[o:o+len(p)];any_[o:o+len(p)]=np.maximum(any_[o:o+len(p)],b)
        o+=len(p)
    left=np.ones(n,bool);pick=[]
    while n and len(pick)<len(CA):
        gain=(A&left).sum(1);j=int(gain.argmax())
        if gain[j]<LEAST*1600 or (~left).mean()>=PART:break
        pick.append(j);left&=~A[j]
    out=[];o=0
    for q,m in zip(PT,per):k=len(q[3]);m.update(covered=round(float((~left[o:o+k]).mean()),4) if k else 1.,possible=round(float((any_[o:o+k]>=20).mean()),4) if k else 1.,best=round(float((A[:,o:o+k].any(0)).mean()),4) if k else 1.);o+=k;out.append(m)
    return i,dict(len=round(T,1),pictures=len(pick),cams=[CA[j] for j in pick],covered=round(float((~left).mean()),4) if n else 1.,fronts=out)
if __name__=='__main__':
    from multiprocessing import Pool
    t0=time.time();c=City(sys.argv[1]);D=json.load(open(sys.argv[2]));L=D['fronts'];S=[s['fronts'] for s in D['strips']];F=np.array([family(p) for p in c.P],dtype=object);O={}
    with Pool(int(__import__("os").environ.get("KC_CPU","2"))) as pool:
        for i,o in pool.imap_unordered(one,enumerate(S),1):O[i]=o
    json.dump(dict(strips=[dict(ids=S[i],**O[i]) for i in range(len(S))]),open(sys.argv[3],'w'));print(len(S),'strips',sum(o['pictures'] for o in O.values()),'pictures',round(time.time()-t0),'s')
