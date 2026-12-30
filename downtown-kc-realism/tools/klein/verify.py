"""Looks a finished building over and says what is wrong, in numbers. python verify.py BUILDING.json WORK OUT  -> WORK/verify.json with passed true/false and a list of problems"""
import re,sys,os,json,cv2,numpy as np
import geometry as G
from bake import build,lum,lin,rd
bp,W,out=sys.argv[1:4];w=build(bp,W);J=lambda f:json.load(open(f'{W}/{f}')) if os.path.exists(f'{W}/{f}') else {};bad=[];o=dict(id=w.B['id'])
c=J('solve_again.json').get('wears') or J('solve_first.json').get('wears',{});area=sum(v['area'] for v in c.values());o['painted_share']=round(sum(v['area']*v['share'] for v in c.values())/max(area,1e-6),3);o['parts']=c
for k,v in c.items():
    if v['share']<.6 and v['area']>1:bad.append(f"not painted: {k}, {v['area']} m2, only {round(v['share']*100)}% wears the paint")
# everything the cameras see of this building that no material of it covers
known={w.P[i]['key'] for i in w.parts}|{w.P[i]['key'] for i in np.where(w.glass)[0]};miss={};tot=0
for v in w.B['views']:
    s=w.shots.get(v['id'])
    if v['fov']<50 or not s:continue
    _,t=G.raster(G.project(w.Q,s['view'],672,448),672,448);h=t>=0;c3=w.K.mean(1);e=w.main;i=np.where(h,w.I[t],0);p=c3[t];inn=h&(p[...,0]>e['u0'])&(p[...,0]<e['u1'])&(p[...,1]>.2)&(p[...,1]<e['y1'])&(p[...,2]>w.B['front']-3.6)&(p[...,2]<e['v1']);tot+=int(inn.sum())
    for j in np.unique(i[inn]):
        if w.P[j]['key'] not in known and not w.sign[j] and not re.search('hedge|plant|leaf|leaves|tree|shrub|sidewalk|paver|paving|concrete$|curb|asphalt|• [A-Z][A-Z0-9 .&\'+-]{2,}$',w.P[j]['name']):n=w.P[j]['name'];miss[n]=miss.get(n,0)+int((inn&(i==j)).sum())
o['uncovered']={k:round(v/max(tot,1),4) for k,v in sorted(miss.items(),key=lambda q:-q[1]) if v>.004*tot}
for k,v in o['uncovered'].items():
    if v>.02:bad.append(f'visible but not covered: {k}, {round(v*100,1)}% of the front')
sc=J('score.json')
for k,v in sc.items():
    a=c.get(k,{}).get('area',0)
    if a>2 and v['brightness_klein']>.03 and not .6<v['now']/max(v['brightness_klein'],1e-4)<1.6:bad.append(f"brightness off: {k}, {v['now']} instead of {v['brightness_klein']}")
g=J('guard.json');m={f[:-4]:float((cv2.imread(f'{W}/mask/{f}',0)>127).mean()) for f in (os.listdir(W+'/mask') if os.path.isdir(W+'/mask') else [])};o['spots_left']={k:round(v,4) for k,v in m.items() if v>.0012};L=J('level.json');o['hours']=L;r={}
for t in('day','overcast','golden','blue','night'): # the finished pictures against the bare ones, wall only
    q=J(f't_{t}.json').get('shots',[]);a=b=0.
    for s in q:
        x,y=f"{W}/final/off_{t}_{s['id']}.png",f"{W}/final/{t}_{s['id']}.png"
        if s['do']!='play' or not os.path.exists(x) or not os.path.exists(y):continue
        f=lambda n:lum(cv2.resize(lin(rd(n)).astype(np.float32),(672,448),interpolation=cv2.INTER_AREA));_,k=G.raster(G.project(w.Q,s['view'],672,448),672,448);p,z=f(x),f(y);n=(np.where(k>=0,w.I[k],-1)==w.wall)&(np.abs(z-p)>.02*p+.0003);a+=p[n].sum();b+=z[n].sum()
    if a:r[t]=round(float(b/a),3)
o['paint_to_bare']=r
if len(r)<5:bad.append('no picture of: '+', '.join(t for t in('day','overcast','golden','blue','night') if t not in r))
for t,x in r.items():
    if not .55<x/r.get('day',x)<1.8:bad.append(f"light off at {t}: paint is {x} times the bare wall, {r['day']} by day")
p=J('place.json');o['mirror']={k:v['blocked'] for k,v in p.get('rows',{}).items()}
for k,v in o['mirror'].items():
    if v>1.2:bad.append(f'reflection camera {k} still has something in front of it ({v})')
q=J('walk.json');k=(q.get('walks') or [{}])[0]
if not k:bad.append('no movement test')
else:
    d=float(np.hypot(k['end'][0]-k['start'][0],k['end'][1]-k['start'][1]));o['walk']=dict(frames=len(k['ms']),metres=round(d,1),errors=q.get('errors'))
    if d<10 or q.get('errors'):bad.append(f'movement test: {round(d,1)} m, errors {q.get("errors")}')
o.update(problems=bad,passed=not bad);json.dump(o,open(W+'/verify.json','w'),indent=1);print(json.dumps({k:v for k,v in o.items() if k!='parts'},indent=0))
