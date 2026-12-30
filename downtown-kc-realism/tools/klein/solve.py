"""Reads the building back out of the running game and works out how much light, tint and reflection land it on Klein's picture (daytime).
python solve.py BUILDING.json WORK first|again"""
import sys,os,json,cv2,numpy as np
from bake import build,lum
LIFT=2.2 # how much brighter than the bare wall the painted one may get. 801: 2.2, Bristol and BRGR less, all approved by eye
bp,W,mode=sys.argv[1:4];w=build(bp,W);wide=[v['id'] for v in w.B['views'] if v['fov']>=50];KL,g,_=w.collect(w.klein,wide);pa=w.paintable;rep={}
def smooth(q,m,s):k=m.astype(np.float32);return w.blur(q*(k[...,None] if q.ndim==3 else k),s)/np.maximum(w.blur(k,s),1e-4)[(...,None) if q.ndim==3 else ...]
EF=W+'/exposure.json'
if mode=='first': # one factor for the whole building, so its parts keep their distance to each other
    b0,g0,_=w.collect(w.game,wide);m=g&g0&pa&(w.pid==w.wall)&(w.layer==1)&~w.let;kw,bw=float(lum(KL[m]).mean()),float(lum(b0[m]).mean());EX=dict(klein=kw,bare=bw,factor=round(float(np.clip(LIFT*bw/max(kw,1e-4),.05,1.)),4));json.dump(EX,open(EF,'w'))
else:EX=json.load(open(EF)) if os.path.exists(EF) else dict(factor=1.)
rep['exposure']=EX;KL=KL*np.where(w.glass[w.pid]&w.ok,max(EX['factor'],.6),EX['factor'])[...,None].astype(np.float32)
T=lum(KL);R=json.load(open(W+'/reflect.json'));tf=W+'/tint.json';tint=json.load(open(tf)) if os.path.exists(tf) else {};gp=W+'/gain.npy';old=np.load(gp) if os.path.exists(gp) else np.zeros((w.H,w.W),np.float32)
if mode=='first':D=[w.collect(lambda n:f'{W}/cal/g{i}_{n}.png',wide) for i in range(3)];steps=[0,1.5,6.];shine=[.3,1.,2.5]
else:D=[w.collect(lambda n:f'{W}/check/v_{n}.png',wide)]
ok=g.copy()
for d in D:ok&=d[1]
wf=W+'/wears.npy'
if mode=='first':a_,b_=lum(D[0][0]),lum(D[1][0]);wears=(b_-a_)>.05*a_+.0015;np.save(wf,wears) # three light levels: what does not get brighter is not painted in the game
else:wears=np.load(wf) if os.path.exists(wf) else np.ones((w.H,w.W),bool)
cov={}
for i in np.unique(w.pid[pa]):
    m=ok&(w.pid==i)&pa&(w.layer==1)
    if m.sum()>1500:cov[w.P[i]['key']]=dict(share=round(float(wears[m].mean()),3),area=round(float(m.sum()/w.D**2),2))
rep['wears']=cov;ok_=ok;ok=ok&cv2.erode(wears.astype(np.uint8),np.ones((3,3))).astype(bool)
cf=W+'/chroma.npy';kf=W+'/contrast.json';CH=np.load(cf) if os.path.exists(cf) and mode!='first' else np.ones((w.H,w.W,3),np.float32);CT=json.load(open(kf)) if os.path.exists(kf) and mode!='first' else {};NC=CH.copy();F=old.copy();sg=.34*w.D
for i in np.unique(w.pid[pa]):
    m=ok&(w.pid==i)&pa;key=f"{w.P[i]['key']}#{i}";mm=(w.pid==i)&pa
    if m.sum()<400:continue
    L=[smooth(lum(d[0]),m,sg) for d in D];t=smooth(T,m,sg);bp_=W+'/bare.json';BR=json.load(open(bp_)) if os.path.exists(bp_) else {}
    if mode=='first':BR[key]=float(lum(D[0][0][m]).mean());json.dump(BR,open(bp_,'w'))
    kl_=float(T[m].mean());t=t*(float(np.clip(BR.get(key,9)*1.02/kl_,.7,1.)) if kl_>.25 else 1.);have=w.blur(m.astype(np.float32),sg)>.02
    if mode=='first':
        f=np.zeros_like(t);a,b,c=L;f=np.where(t<=a,0,np.where(t<=b,(t-a)/np.maximum(b-a,1e-4)*1.5,1.5+(t-b)/np.maximum(c-b,1e-4)*4.5));f=np.clip(f,0,40);shown=np.where(((f<=1.5)[...,None]),D[0][0]+(D[1][0]-D[0][0])*(f/1.5)[...,None],D[1][0]+(D[2][0]-D[1][0])*((np.clip(f,1.5,6)-1.5)/4.5)[...,None])
    else:e=np.clip(t/np.maximum(L[0],1e-4),.5,3.5);f=np.clip((1+old)*e**1.25-1,0,40);shown=D[0][0]
    F[mm]=np.where(have,f,np.median(f[m]))[mm];r=KL[m].mean(0)/np.maximum(shown[m].mean(0),1e-4);r/=(lum(KL[m]).mean()/lum(shown[m]).mean());o=np.array(tint.get(key,[1,1,1]));
    md=float(np.median(f[m]));over=float(np.clip((1+md)/4.5,1,4)) if md>5 else 1. # a paint too dark for the light to lift: lighten the paint itself
    F[mm]=np.clip((1+F[mm])/over-1,0,8);l0=float(lum(o));tint[key]=(np.clip(o/l0*r**(1.0 if mode=='first' else .8),.6,1.6)*min(l0*over,6)).round(4).tolist()
    # colour drifts slowly across a wall because the light does: bring each spot to Klein's colour, and the brick's own contrast too
    s2=.45*w.D;kk=smooth(KL,m,s2);gg=smooth(shown,m,s2);q=kk/np.maximum(gg,1e-4);q/=np.maximum(lum(q),1e-4)[...,None];q/=np.maximum(q[m].mean(0),1e-4);wide_=w.blur(m.astype(np.float32),s2)>.05;NC[mm&wide_]=np.clip(CH*np.clip(q,.6,1.6)**(1. if mode=='first' else .8),.8,1.25)[mm&wide_] if float(lum(KL[m]).mean())>.1 else 1. # dark metal keeps its own colour
    def rough(x):l=lum(x);b=smooth(l,m,.1*w.D);inner=cv2.erode(m.astype(np.uint8),np.ones((9,9)))>0;return float(np.std((l/np.maximum(b,1e-4))[inner])) if inner.sum()>300 else 0
    a_,b_=rough(KL),rough(shown);CT[key]=round(float(np.clip(CT.get(key,1.)*(a_/b_ if b_>.01 else 1.),1.,1.5)),3)
    rep[key]=dict(contrast=CT[key],klein=round(float(T[m].mean()),3),game=round(float(lum(D[0][0][m]).mean()),3),gain=round(float(np.median(f[m])),2),tint=tint[key])
if mode=='again' and w.side: # the side faces, from the pictures that look straight at them
    sd=[v['id'] for v in w.vlist() if v['id'][0]=='f'];ks,gs,_=w.collect(w.klein);ss,hs,_=w.collect(lambda n:f'{W}/check/v_{n}.png',sd)
    for j,q in enumerate(w.side):
        x,y,a,b=q['rect'];I=np.zeros((w.H,w.W),bool);I[y:y+b,x:x+a]=True
        for i in np.unique(w.pid[I&pa]):
            m=I&pa&gs&hs&(w.pid==i)
            if m.sum()<1500:continue
            fr=pa&(w.layer==1)&(w.pid==w.wall);cap=float(np.percentile(F[fr],90)) if fr.any() else 8.
            k_,s_=ks[m].mean(0),ss[m].mean(0);bright=float(lum(k_)/max(float(lum(s_)),1e-4));z=I&(w.pid==i);c_=k_/np.maximum(s_,1e-4);c_/=lum(c_);NC[z]=np.clip(CH[z]*np.clip(c_,.6,1.6),.6,1.6);F[z]=np.clip((1+old[z])*np.clip(bright,.5,3.)-1,0,8);NC[z]*=float(np.clip(np.median((1+old[z])*bright/(1+F[z])),.45,1.));F[z]=np.minimum(F[z],max(cap,1.));rep[f"side {j} {w.P[i]['key']}"]=dict(klein=k_.round(3).tolist(),game=s_.round(3).tolist())
gl=ok_&w.glass[w.pid]&(w.layer==1)&w.ok;up=gl&(w.pt[...,1]>w.B['street']['split']);dn=gl&~up;B=R['base']
if mode=='first':
    def need(m):
        a=[lum(d[0][m]).mean() for d in D];t=T[m].mean();return (max(.03,shine[0]-(a[0]-t)/max((a[1]-a[0])/(shine[1]-shine[0]),1e-4)) if t<a[0] else float(np.interp(t,a,shine))),[round(float(x),3) for x in a]+[round(float(t),3)]
    a,ra=need(up) if up.sum()>500 else (1.,[]);b,rb=need(dn) if dn.sum()>500 else (a,[]);R['day_lift']*=a;B[0]=round(float(np.clip(B[0]*b/a,.02,.42)),3);rep['glass']=dict(up=ra,down=rb,shine_up=round(a,2),shine_down=round(b,2),base=B)
else:
    a=float(np.clip(T[up].mean()/lum(D[0][0][up]).mean(),.6,1.7)) if up.sum()>500 else 1.;b=float(np.clip(T[dn].mean()/lum(D[0][0][dn]).mean(),.6,1.7)) if dn.sum()>500 else 1.;R['day_lift']*=a**1.2;B[0]=round(float(np.clip(B[0]*(b/a)**1.2,.02,.42)),3);rep['glass']=dict(up=round(a,3),down=round(b,3),base=B)
R['lift']={t:round(R['day_lift']*R['exposure']['day']/x,4) for t,x in R['exposure'].items()};R['base']=B
json.dump(R,open(W+'/reflect.json','w'),indent=1);json.dump(tint,open(tf,'w'));np.save(cf,NC.astype(np.float32));json.dump(CT,open(kf,'w'));np.save(gp,F.astype(np.float32));json.dump(rep,open(f'{W}/solve_{mode}.json','w'),indent=1);print(json.dumps(rep,indent=0)[:2600])
