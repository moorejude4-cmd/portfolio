"""Second UV set for the block's walls: one flat chart per wall plane, packed on a single sheet."""
import json,numpy as np,sys
from common import *
EXP='/home/claude/work/exp'
WALLS=['14th benchmark • brick','14th benchmark • stone','Building 14367343','Building 186583315','Building 195846019','HD Building 14367343 - stone','HD Building 186583315 - stone','HD Building 195846019 - Chipotle stone steps']
P=json.load(open(EXP+'.json'));B=np.fromfile(EXP+'.bin',np.float32);at=0;parts=[]
for p in P:
    v=p['verts'];parts.append((p,B[at:at+3*v].reshape(-1,3),B[at+3*v:at+5*v].reshape(-1,2),B[at+5*v:at+7*v].reshape(-1,2)));at+=7*v
W_=1024;H_=1024;charts=[];sel=[]
for i,(p,x,_,_) in enumerate(parts):
    if p['name'] not in WALLS or p['finish']!='b14':continue
    t=x.reshape(-1,3,3);n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);l=np.linalg.norm(n,axis=1);n/=np.maximum(l,1e-9)[:,None];sel.append(i);out=np.zeros((len(x),2),np.float32);keys={}
    c=t.mean(1);uv=to(c[:,[0,2]])
    for k in range(len(t)):
        nn=n[k] if (n[k]@[.31,.9,.27])>0 or True else -n[k]
        up=abs(nn[1])>.7;d=round(float(nn@t[k,0])*4)/4
        keys.setdefault((tuple(np.round(nn,1)+0.),d,up,int(np.floor(uv[k,0]/24)) if up else 0),[]).append(k)
    for (nn,d,up,_),ks in keys.items():
        ks=np.array(ks);q=t[ks].reshape(-1,3);N=n[ks[0]]
        if up:a=q[:,[0,2]]
        else:h=np.hypot(N[0],N[2]);a=np.stack([(N[2]*q[:,0]-N[0]*q[:,2])/h,q[:,1]],1)
        s=to(q[:,[0,2]]);near=np.abs(s[:,1]).min()<15 and s[:,0].min()<36 and s[:,0].max()>-50
        front=near and not up;dens=17. if front else 3.;lo=a.min(0)
        charts.append(dict(part=i,ks=ks,a=(a-lo),size=(a.max(0)-lo),dens=dens))
def pack(scale):
    x=y=row=2;ok=True
    for c in sorted(charts,key=lambda c:-c['size'][1]*c['dens']):
        w,h=[int(np.ceil(s*c['dens']*scale))+6 for s in c['size']];w=min(w,W_-4);c['sx']=min(c['dens']*scale,(W_-10)/max(c['size'][0],1e-6))
        if x+w>W_-2:x=2;y+=row;row=0
        c['x'],c['y']=x+3,y+3;x+=w;row=max(row,h)
    return y+row<=H_-2
s=1.6
while not pack(s):s*=.97
print('charts',len(charts),'px per m on street walls',17*s)
uvs={i:np.zeros((len(parts[i][1]),2),np.float32) for i in sel}
for c in charts:
    q=c['a']*[c['sx'],c['dens']*s]+[c['x'],c['y']];ix=(c['ks'][:,None]*3+np.arange(3)).ravel();uvs[c['part']][ix]=q/[W_,H_]
info=[];blob=b''
for i in sel:info.append([parts[i][0]['name'],len(uvs[i])]);blob+=uvs[i].astype(np.float32).tobytes()
open(ROOT+'/assets/block14-walls.bin','wb').write(blob);json.dump(info,open(ROOT+'/assets/block14-walls.json','w'));print(info,len(blob))
