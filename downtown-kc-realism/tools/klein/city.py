"""The whole game as one model: every wall a walker can see, whatever way it faces, straight, slanted, stepped back or curved.
python city.py CITY OUT.json       CITY.bin, CITY.json from citygeo.py. Finds the walls and writes one record for each
No names of businesses, no compass directions, no settings by hand. A wall is a run of surface that keeps one plane within `STEP` over its length."""
import sys,os,json,re,numpy as np
import names
CELL=4.
SOFT=re.compile('|'.join([names.PLANT,names.GROUND,names.LIGHT,names.STREET,names.W('hydrants?','bins?','racks?','kiosks?','signals?','trash','litter','leaves','mulch','soil','crane','wires?','overhead','platforms?','shelters?','markings?','zebra','contact','railings?','guests?','cones?','flagpoles?','skyline')]),re.I)
class City:
    def __init__(s,stem):
        P=s.P=json.load(open(stem+'.json'));B=np.fromfile(stem+'.bin',np.float32);Q=[];C=[];I=[];at=0
        for i,p in enumerate(P):
            n=p['tris'];Q.append(B[at:at+9*n].reshape(-1,3,3));at+=9*n;C.append(B[at:at+3*n].reshape(-1,3));at+=3*n;I.append(np.full(n,i,np.int32))
        s.Q,s.C,s.I=np.concatenate(Q),np.concatenate(C),np.concatenate(I);s.maps={m['id']:m for m in (json.load(open(stem+'-maps.json')) if os.path.exists(stem+'-maps.json') else [])}
        N=np.cross(s.Q[:,1]-s.Q[:,0],s.Q[:,2]-s.Q[:,0]);a=np.linalg.norm(N,axis=1);s.A=a/2;s.N=N/np.maximum(a,1e-12)[:,None];s.lo,s.hi=s.Q.min(1),s.Q.max(1);s.soft=np.array([bool(SOFT.search(p['name'])) for p in P])
        s.kind=np.array([0 if names.ground.search(p['name']) or p['name']=='Ground' else 1 for p in P])
        x=np.floor(s.lo[:,[0,2]]/CELL).astype(int);y=np.floor(s.hi[:,[0,2]]/CELL).astype(int);s.big=np.where(((y-x)>12).any(1))[0];small=~((y-x)>12).any(1);from collections import defaultdict
        k=np.where(small)[0];key=[];val=[]
        for dx in range(13):
            for dz in range(13):
                m=k[(x[k,0]+dx<=y[k,0])&(x[k,1]+dz<=y[k,1])];
                if len(m):key.append((x[m,0]+dx+500)*4096+(x[m,1]+dz+500));val.append(m)
        key=np.concatenate(key);val=np.concatenate(val);o=np.argsort(key,kind='stable');s.key,s.val=key[o],val[o]
    def near(s,x0,x1,z0,z1): # triangles that may touch a box on the map
        a,b=int(np.floor(x0/CELL)),int(np.floor(x1/CELL));c,d=int(np.floor(z0/CELL)),int(np.floor(z1/CELL));r=[s.big]
        for i in range(a,b+1):lo=np.searchsorted(s.key,(i+500)*4096+c+500);hi=np.searchsorted(s.key,(i+500)*4096+d+501);r.append(s.val[lo:hi])
        r=np.unique(np.concatenate(r));m=(s.hi[r,0]>=x0)&(s.lo[r,0]<=x1)&(s.hi[r,2]>=z0)&(s.lo[r,2]<=z1);return r[m]
def frame(n,o): # same handedness as the pipeline's own frames, v into the building; any direction at all
    n=np.array(n[:2],float) if len(n)==2 else np.array([n[0],n[2]],float);n/=np.linalg.norm(n);v=-n;u=np.array([v[1],-v[0]]);return [[u[0],u[1],-float(u@o)],[v[0],v[1],-float(v@o)]]
def cut(c,F,uc,vc,stem,du=45.,v0=-32.,v1=24.): # one building's surroundings out of the city, as if the game had been opened for it
    R=np.array([F[0][:2],F[1][:2]]);t=np.array([F[0][2],F[1][2]]);P=(np.array([[uc+a,vc+b] for a in(-du,du) for b in(v0,v1)])-t)@np.linalg.inv(R).T;ix=c.near(P[:,0].min(),P[:,0].max(),P[:,1].min(),P[:,1].max());q=c.Q[ix]
    u=q[...,0]*R[0,0]+q[...,2]*R[0,1]+t[0]-uc;v=q[...,0]*R[1,0]+q[...,2]*R[1,1]+t[1]-vc;ix=ix[(u.max(1)>-du)&(u.min(1)<du)&(v.max(1)>v0)&(v.min(1)<v1)];ix.sort();parts=[]
    with open(stem+'.bin','wb') as f:
        for i,a,n in zip(*np.unique(c.I[ix],return_index=True,return_counts=True)):g=ix[a:a+n];f.write(c.Q[g].tobytes());f.write(c.C[g].tobytes());parts.append({**c.P[i],'tris':int(n)})
    json.dump(parts,open(stem+'.json','w'));json.dump(dict(colors={k:m['mean'] for k,m in c.maps.items() if m['mean']}),open(stem+'_out.json','w'));return len(ix)
