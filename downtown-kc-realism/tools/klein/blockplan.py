"""Settings and cameras for every wall of a block, from the saved city, before anything is photographed. No names needed, no direction special, no settings by hand.
python blockplan.py CITY WALLS.json CHOSEN.json ROUTED.json OUT_DIR WALL,WALL|strip:N,N|near:X,Z,R    CITY.(bin|json) from citygeo.py, the rest from fronts, strips, choose and route
Writes OUT_DIR/<id>.json for every front that needs pictures of its own and OUT_DIR/block.json: the order of work, what is shared, what is glass.
A strip is photographed once. Every picture belongs to the front it looks at. A neighbour that is in the same picture gets it as `from`: it is laid onto that wall too, and Klein paints it only once."""
import sys,os,json,re,math,numpy as np
import names
from city import City
from survey import describe
from strips import LOW
from fronts import view
KIND=('w','s','c','n') # wide, slanted, close, high
def near(c,F,h,top): # the part most of the wall is made of, as seen from the street: what stands behind the panes does not count
    z,t,_,_=view(c,F,-h,h,-1.6,1.6,min(top,14.));t=t[(t>=0)&(z<1.6)];n=np.array([not names.architecture(p['name']) or p['metal']>.8 or p['clear'] or bool(re.search('glass|panorama|interior|dining|display|canopy|awning|rod$|soffit|'+names.SIGN+'|'+names.LIGHT,p['name'],re.I)) for p in c.P])
    N=c.N[t];face=np.abs(N[:,0]*F[1][0]+N[:,2]*F[1][1])>.5;b=np.bincount(c.I[t[face]],minlength=len(c.P)).astype(float);best=np.where(n,0,b);return int(best.argmax()) if best.max()>12 else int(b.argmax()) if len(b) and b.max()>0 else None
def geometry(c,F,h): # triangles around a front, in its own frame, numbered by part
    R=np.array([F[0][:2],F[1][:2]]);t=np.array([F[0][2],F[1][2]]);P=(np.array([[a,b] for a in(-h-14,h+14) for b in(-32.,12.)])-t)@np.linalg.inv(R).T;ix=c.near(P[:,0].min(),P[:,0].max(),P[:,1].min(),P[:,1].max());q=c.Q[ix]
    K=np.stack([q[...,0]*R[0,0]+q[...,2]*R[0,1]+t[0],q[...,1],q[...,0]*R[1,0]+q[...,2]*R[1,1]+t[1]],-1);N=np.cross(K[:,1]-K[:,0],K[:,2]-K[:,0]);a=np.linalg.norm(N,axis=1);return K,N/np.maximum(a,1e-12)[:,None],a/2,c.I[ix],c.C[ix].mean(1) if c.C[ix].ndim==3 else c.C[ix]
def main(stem,walls,chosen,routed,out,which):
    c=City(stem);W={w['id']:w for w in json.load(open(walls))};S=json.load(open(chosen))['strips'];L=json.load(open(routed));os.makedirs(out,exist_ok=True);colors={k:m['mean'] for k,m in c.maps.items() if m.get('mean')}
    if which.startswith('strip:'):pick=[int(x) for x in which[6:].split(',')]
    elif which.startswith('near:'):x,z,r=map(float,which[5:].split(','));pick=[i for i,s in enumerate(S) if min(math.hypot(L[j]['at'][0]-x,L[j]['at'][1]-z) for j in s['ids'])<r]
    else:w=set(which.split(','));pick=[i for i,s in enumerate(S) if any(str(L[j]['wall']) in w for j in s['ids'])]
    plan=[];own=0;laid=0
    for i in pick:
        s=S[i];fr=[L[j] for j in s['ids']];x=-sum(f['len'] for f in fr)/2;at=[]
        for f in fr:at.append(x+f['len']/2);x+=f['len']
        rec=[(j,f,c0) for j,f,c0 in zip(s['ids'],fr,at) if f['way']=='picture'];V={j:[] for j,_,_ in rec};first={}
        for k,(e,l,fov,*who) in enumerate(s['cams']): # who: fill.py made it for one front
            if not rec:break
            o=next((r for r in rec if who and r[0]==who[0]),None) or min(rec,key=lambda r:max(0,abs(l[0]-r[2])-r[1]['len']/2)+1e-3*abs(l[0]-r[2]));half=abs(-e[2])*math.tan(math.radians(fov/2))*1.5 # half of what the picture shows of the wall
            for j,f,c0 in rec:
                mine=j==o[0];e_=[round(e[0]-c0,3),round(e[2],3),round(e[1],3)];l_=[round(l[0]-c0,3),round(l[2],3),round(l[1],3)]
                if not mine:
                    if abs(l[0]-c0)>f['len']/2+half*.75 or f['turn']!=o[1]['turn'] and False:continue
                    d=np.array(f['frame'][1][:2])@np.array(o[1]['frame'][1][:2])
                    if d<math.cos(math.radians(1.5)):continue # another direction: its own frame would bend the camera
                    p=np.array(o[1]['at'])+np.array(o[1]['frame'][0][:2])*(l[0]-o[2]);F=np.array(f['frame']);u=float(F[0][:2]@p+F[0][2]);v=float(F[1][:2]@p+F[1][2]);g=[u-(l[0]-c0),v]
                    e_=[round(e[0]-c0+g[0],3),round(e[2]+v,3),e_[2]];l_=[round(l[0]-c0+g[0],3),round(l[2]+v,3),l_[2]]
                q=dict(id=f'p{i}x{k}',eye=e_,look=l_,fov=fov)
                if not mine:q['from']=f'f{o[0]}'
                V[j].append(q)
        for j,f,c0 in rec:
            own_=[v for v in V[j] if 'from' not in v];w=W[f['wall']]
            wide=[v for v in own_ if v['eye'][1]<-8 and abs(v['eye'][0]-v['look'][0])<.5]
            if not wide: # every wall has one picture of its own, square on: it sets the look all others follow
                v=dict(id=f'p{j}m',eye=[0.,-14.3,round(min(6.2,max(3.,min(f['top'],LOW)*.5)),2)],look=[0.,0.,round(min(6.2,max(3.,min(f['top'],LOW)*.5)),2)],fov=50);V[j].insert(0,v);own_.insert(0,v);wide=[v]
            an=min(wide,key=lambda v:abs(v['look'][0]));an['anchor']=1
            for v in wide:v['first']=True
            wall=near(c,f['frame'],f['len']/2,f['top'])
            if wall is None:plan.append(dict(id=f'f{j}',wall=f['wall'],strip=i,way='picture',failed='no solid part found'));continue
            K,N,A,I,C=geometry(c,f['frame'],f['len']/2);h=f['len']/2;n=w['names'];B=describe(f'f{j}',n[0] if n else w['building'],n[0].upper() if n else '',f['frame'],c.P,K,N,A,I,C,colors,dict(wall=wall,span=[round(-h,2),round(h,2)],front=0.,top=min(f['top'],LOW),why=['strip','strip']),0.)
            B['views']=[{k:x for k,x in v.items() if k!='anchor'} for v in V[j]];B['anchor']=an['id'];gl=f['mix']['mix'].get('glass',0)
            if gl>.6:t='two story ' if f['top']>6 else '';B['kind']=f'modern {t}glass storefront with thin dark metal frames';B['look']='Real clear storefront glass with soft reflections of the street, real dark painted metal frames with dust and small scuffs, real joints and gaskets.' # what little is solid here does not name the wall
            B['strip']=i;B['shop']=0. if not n else B['shop'];json.dump(B,open(f'{out}/f{j}.json','w'),indent=1)
            own+=len(own_);laid+=len(V[j])-len(own_);plan.append(dict(id=f'f{j}',wall=f['wall'],strip=i,way='picture',name=B['name'],own=len(own_),laid=len(V[j])-len(own_),seen=f['seen']['covered']))
        plan+=[dict(id=f'f{j}',wall=f['wall'],strip=i,way=f['way']) for j,f in zip(s['ids'],fr) if f['way']!='picture']
    json.dump(dict(strips=pick,fronts=plan,pictures=own,laid=laid),open(out+'/block.json','w'),indent=1);print(json.dumps(dict(strips=len(pick),fronts=len(plan),picture=sum(p['way']=='picture' for p in plan),shared=sum(p['way']=='shared' for p in plan),glass=sum(p['way']=='glass' for p in plan),failed=[p for p in plan if p.get('failed')],pictures=own,laid_from_neighbours=laid)))
if __name__=='__main__':main(*sys.argv[1:7])
