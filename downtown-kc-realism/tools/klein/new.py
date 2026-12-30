"""Writes the settings file of a new building from nothing but its name.
python new.py GAME_DIR NAME ID          needs WORK/survey.(bin|json) from a first export (run.py step `survey` makes it)
Position, wall plane, width, height, side walls, opposite side of the street, planters and materials all come from the game itself."""
import sys,os,json,re,math,numpy as np
import geometry as G
def place(game,name): # where the storefront stands and which way it faces, in the street's own frame
    J=json.load(open(game+'/assets/businesses.json'))['placed'];b=[q for q in J if q['name']==name]
    if not b:raise SystemExit('not in assets/businesses.json: '+name)
    b=b[0];o=[q for q in J if q['name']=='Bristol Seafood Grill'][0] # one known building ties the record's coordinates to the frame
    ref=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/buildings/bristol.json'))['frame'];return b,o,ref
GRID=(363177.9693332832-363278.0153612606,4328923.488673481-4328818.989251618,math.radians(.9979749486),1/.9998305077) # geo-frame.js: from the survey grid the records are in to the metres of the game
def world(p):e,s,a,k=GRID;x,z=(p[0]-e)*k,(p[1]-s)*k;return np.array([x*math.cos(a)+z*math.sin(a),-x*math.sin(a)+z*math.cos(a)])
def facing(n):a=GRID[2];n=np.array([n[0]*math.cos(a)+n[1]*math.sin(a),-n[0]*math.sin(a)+n[1]*math.cos(a)]);return n/np.hypot(*n)
def frame(game,name):
    """Any direction. Shops on the street grid use one of its four frames (so neighbours can share pictures), a corner cut at an angle gets a frame of its own."""
    b,_,ref=place(game,name);p,n=world(b['bay']['center']),facing(b['bay']['normal']);A,B=ref;G4=[ref,[[-q for q in A],[-q for q in B]],[list(B),[-q for q in A]],[[-q for q in B],list(A)]]
    d=[-float(np.dot(F[1][:2],n)) for F in G4];i=int(np.argmax(d))
    if d[i]>math.cos(math.radians(6)):F=G4[i]
    else:v=-n;u=np.array([v[1],-v[0]]);F=[[float(u[0]),float(u[1]),-float(u@p)],[float(v[0]),float(v[1]),-float(v@p)]]
    u,v=np.array([r[:2] for r in F])@p+np.array([F[0][2],F[1][2]]);return F,float(u),float(v),b
def main(game,name,id,W):
    F,uc,vc,b=frame(game,name);P,Q,K,C,I=G.load(W+'/survey',F);N,A=G.normals(K);c=K.mean(1);bid=b['bay']['building'];mine=np.array([bid in p['name'] or p['name']==bid for p in P])[I]
    solid=np.array([not p['clear'] and p['metal']<=.8 for p in P])[I];wall=mine&solid&(c[:,1]>.6)&(np.abs(N[:,1])<.3)&~np.array([bool(re.search('canopy|rod|soffit|awning',p['name'],re.I)) for p in P])[I]
    # the wall line, every quarter metre: how far back the brick stands
    lo_,hi_=c[wall,0].min(),c[wall,0].max();X=np.arange(lo_,hi_,.25);D=np.full(len(X),np.nan);main_=int(np.argmax(np.bincount(I[wall],A[wall],minlength=len(P))));f_=wall&(I==main_)&(np.abs(N[:,2])>.5)&(c[:,2]<vc+4)&(c[:,2]>vc-4)
    for i,x in enumerate(X):
        m=f_&(K[...,0].min(1)<=x+.13)&(K[...,0].max(1)>=x-.13)
        if m.any():k=np.argsort(c[m,2]);a=A[m][k];D[i]=c[m,2][k][np.searchsorted(np.cumsum(a),a.sum()/2)]
    i0=int(np.argmin(np.abs(X-uc)));near=np.where(np.isfinite(D)&(np.abs(X-uc)<6))[0];front=float(np.median(D[near]));ends=[]
    for s in(-1,1): # follow this plane both ways; a turn in the wall belongs to it, the next straight plane does not
        i=i0
        while 0<=i+s<len(X) and np.isfinite(D[i+s]) and abs(D[i+s]-D[i])<.3 and abs(D[i+s]-front)<1.2:i+=s
        j=i
        while 0<=j+s<len(X) and np.isfinite(D[j+s]) and abs(D[j+s]-front)<3 and .06<abs(D[j+s]-D[j])<.6:j+=s
        ends.append(j)
    ok_=np.array([k for k in range(ends[0],ends[1]+1) if np.isfinite(D[k])]);n_=ok_[np.abs(c[:,0][:,None]-X[ok_][None]).argmin(1)];m=f_&(np.abs(c[:,0]-X[n_])<.6)&(np.abs(c[:,2]-D[n_])<.25)
    e=K[m].reshape(-1,3);u0,u1,top,near_v=float(e[:,0].min()),float(e[:,0].max()),float(e[:,1].max()),float(e[:,2].min()) # exact, from the wall's own corners
    # walls that turn the corner, followed to their end
    deep=0
    for s,e in((-1,u0),(1,u1)):
        q=wall&(N[:,0]*s>.9)&(K[...,2].max(1)>front);
        if not q.any():continue
        g=(-N[q,2]/N[q,0]);at=c[q,0]-g*(c[q,2]-front);k=np.abs(at-e)<.6
        if k.any():deep=max(deep,float(K[q][k][...,2].max()))
    plant=np.array([bool(re.search('planter',p['name'],re.I)) for p in P])[I]&(c[:,0]>u0)&(c[:,0]<u1)&(c[:,2]>front-9.5)&(c[:,2]<front-3)
    opp=np.array([p['name'].startswith('Building') for p in P])[I]&(np.abs(N[:,2])>.8)&(c[:,2]<front-14)&(c[:,0]>u0-10)&(c[:,0]<u1+10);far=float(np.percentile(c[opp,2],90)) if opp.any() else front-25
    mat=' '.join({P[i]['mat'] for i in np.unique(I[wall])});stuff='old red brick' if 'brick' in mat else 'cast stone' if 'stone' in mat else 'stucco';shop={'restaurant':'restaurant','pastry':'cookie shop','bar':'bar','cafe':'cafe'}.get(b.get('category'),b.get('category') or 'shop')
    B=dict(id=id,name=name,kind=f"{stuff}{' corner' if deep>front+4 else ''} building with a black painted metal {shop} storefront",sign=name.upper(),frame=F,span=[round(u0,2),round(u1+.02,2)],height=[-.1,round(top+.1,1)],front=round(front,2),slab=[round(min(-1.7,near_v-front-.15),2),1.6],keep=bid+' - stone',seed=11,
        street=dict(far=round(far,1),top=24,floor=.05,split=round(top*.5,1),near=round(float(np.median(c[plant,2])) if plant.any() else front-9,1)),shop=round(uc,2))
    if deep>front+1.6:B['deep']=round(deep,2)
    sun=[float(q) for q in re.search(r'dir:\[([^\]]+)\]',open(game+'/hours.js').read()).group(1).split(',')]
    if -(F[1][0]*sun[0]+F[1][1]*sun[2])>.05:B['light']='overcast' # the day's sun falls on this front: photograph it in even light, or its shadows would end up in the paint
    json.dump(B,open(f'{os.path.dirname(os.path.abspath(__file__))}/buildings/{id}.json','w'),indent=1);print(json.dumps(B))
if __name__=='__main__':
    if sys.argv[1]=='frame':F,u,v,b=frame(*sys.argv[2:4]);print(json.dumps(dict(frame=F,u=u,v=v)))
    else:main(*sys.argv[1:5])
