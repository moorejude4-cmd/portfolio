"""Stops a building before anything expensive is made from a mistake. Needs no game and no graphics card, takes seconds.
python gate.py photos BUILDING.json WORK        after the photographs, before Klein: is everything of the building in them and claimed?
python gate.py paint  BUILDING.json WORK OUT    after the projection, before the game is opened with it: does every surface look up its own paint, is the paint as dark as the wall?
python gate.py light  BUILDING.json WORK OUT    after the light match: will the wall stay in the game's own exposure?
Writes WORK/gate_<which>.json. Ends with an error if a rule is broken."""
import sys,os,json,re,cv2,numpy as np
import geometry as G,names,lookup
from bake import build,lum,lin,rd,known,albedo,light,GLOWS
WRONG,BARE,AREA=.06,.06,1.5 # share of a part's visible area with somebody else's paint, without any; parts smaller than this many m2 do not count
def photos(w):
    bad=[];o={};f=w.B['front'];e=w.main;c=w.K.mean(1);hid=set(json.load(open(w.W0+'/base.json')).get('hidden',[]))
    for v in w.B['views']:
        p=w.game(v['id'])
        if os.path.exists(p) and cv2.imread(p).std()<3:bad.append(f"photograph {v['id']} is blank")
    box=(c[:,0]>e['u0'])&(c[:,0]<e['u1'])&(c[:,1]>.7)&(c[:,1]<e['y1'])&(c[:,2]>f-4.2)&(c[:,2]<e['v1']);seen=np.zeros(len(c),bool)
    for v in w.B['views']:
        s=w.shots.get(v['id'])
        if s:_,t=G.raster(G.project(w.Q,s['view'],672,448),672,448);seen[np.unique(t[t>=0])]=1
    mine=set(w.parts)|{int(i) for i in np.where(w.glass)[0]};total=w.A[box&seen].sum();left={};gone={}
    for i,p in enumerate(w.P):
        if not names.architecture(p['name']) or w.sign[i] or re.search('interior|panorama|dining|handle',p['name'],re.I):continue
        m=box&(w.I==i);a=float(w.A[m&seen].sum())
        if p['name'] in hid:
            if not re.search(w.B['hide'],p['name'],re.I) and float(w.A[m].sum())>2 and np.ptp(w.K[m][...,0])>.5*(e['u1']-e['u0']):gone[p['name']]=round(float(w.A[m].sum()),1)
        elif i not in mine and a>AREA and a>.015*total and not names.shade.search(p['name']):left[p['key']]=round(a,1)
    if os.path.exists(w.W0+'/survey.bin'): # what the camera hid is not in the geometry it exported: look it up in the survey
        P,_,K,_,I=G.load(w.W0+'/survey',w.fr);_,A=G.normals(K);d=K.mean(1);z=(d[:,0]>e['u0'])&(d[:,0]<e['u1'])&(d[:,1]>1.2)&(d[:,1]<e['y1'])&(d[:,2]>f-4.2)&(d[:,2]<e['v1'])
        for i,p in enumerate(P):
            if p['name'] not in hid or not names.architecture(p['name']) or names.shade.search(p['name']) or re.search(w.B['hide']+'|railing|interior|panorama',p['name'],re.I) or p['metal']>.8 or p['clear']:continue
            m=z&(I==i)
            if A[m].sum()>2 and np.ptp(K[m][...,0])>.5*(e['u1']-e['u0']):gone[p['name']]=round(float(A[m].sum()),1)
    for k,a in gone.items():bad.append(f'part of the building taken out of the photographs: {k}, {a} m2')
    for k,a in left.items():bad.append(f'visible wall that nobody paints: {k}, {a} m2')
    if w.P[w.wall]['key']!=w.B.get('wall',w.P[w.wall]['key']):bad.append(f"the wall is {w.P[w.wall]['key']}, the survey said {w.B['wall']}")
    return dict(left=left,gone=gone),bad
def paint(w,out):
    bad=[];box=json.load(open(out+'/building.json'));P=cv2.imread(out+'/paint.webp')[...,::-1];g=cv2.imread(out+'/guide.png')[...,::-1];o,_=lookup.report(w,box,g,P)
    for k,v in o['parts'].items():
        if v['area']<AREA:continue
        if v['wrong']>WRONG:bad.append(f"wrong paint on {round(v['wrong']*100)}% of {k}")
        if v['bare']>BARE:bad.append(f"no paint on {round(v['bare']*100)}% of {k}")
    # how dark the paint is against how dark the photographs say the wall is
    l=light(w);m=(w.pid==w.wall)&w.paintable&(w.layer==1)&~w.let
    if l and w.wall in w.seen_:
        a=float(lum(lin(P.astype(np.float32))[m]).mean());b=float(lum(w.seen_[w.wall])/l);o['wall_colour']=dict(paint=round(a,3),photographs=round(b,3))
        if not .4<a/max(b,1e-3)<2.5:bad.append(f'the wall is painted {round(a/b,1)} times as bright as its own colour')
    return o,bad
def lit(w,out): # what the light match asks for, against the bare wall
    s=json.load(open(w.W0+'/'+('solve_again.json' if os.path.exists(w.W0+'/solve_again.json') and not os.path.exists(w.W0+'/exposure.json') else 'solve_first.json')));k=next((v for q,v in s.items() if q.startswith(w.P[w.wall]['key']+'#')),None);KG,g,_=w.collect(w.game,[v['id'] for v in w.B['views'] if v['fov']>=50]);m=(w.pid==w.wall)&g&w.paintable&(w.layer==1)&~w.let;b=float(lum(KG[m]).mean());o=dict(bare=round(b,4),target=k and k['klein'],start=k and k['game'],ratio=k and round(max(k['klein'],k['game'] if k['gain']<.02 else 0)/b,2))
    return o,([f"the wall would come out {o['ratio']} times as bright as the bare wall"] if k and o['ratio']>3.2 else [])
if __name__=='__main__':
    which,bp,W=sys.argv[1:4];r_=f'{W}/gate_{which}.json';os.path.exists(r_) and os.remove(r_);w=build(bp,W);o,bad=photos(w) if which=='photos' else paint(w,sys.argv[4]) if which=='paint' else lit(w,sys.argv[4]);json.dump(dict(passed=not bad,problems=bad,**o),open(f'{W}/gate_{which}.json','w'),indent=1);print(which,w.B['id'],'PASSED' if not bad else 'PROBLEMS: '+' | '.join(bad))
    if bad:raise SystemExit(1)
