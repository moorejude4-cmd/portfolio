"""How close the running game is to Klein's pictures, per material, before and after."""
import sys,json,os,numpy as np
from bake import build,lum
bp,W=sys.argv[1:3];w=build(bp,W);wide=[v['id'] for v in w.B['views'] if v['fov']>=50];K,g,_=w.collect(w.klein,wide);K=K*(json.load(open(W+'/exposure.json'))['factor'] if os.path.exists(W+'/exposure.json') else 1.);A,a,_=w.collect(w.game,wide);B,b,_=w.collect(lambda n:f'{W}/final/v_{n}.png',wide);ok=g&a&b;o={}
lab=lambda q:q.mean(0)/max(lum(q.mean(0)),1e-5)
for i in np.unique(w.pid[ok]):
    m=ok&(w.pid==i)&~w.let
    if m.sum()<1500 or w.sign[i]:continue
    o[w.P[i]['key']]=dict(brightness_klein=round(float(lum(K[m]).mean()),3),before=round(float(lum(A[m]).mean()),3),now=round(float(lum(B[m]).mean()),3),color_off_before=round(float(np.abs(lab(A[m])-lab(K[m])).mean()),3),color_off_now=round(float(np.abs(lab(B[m])-lab(K[m])).mean()),3))
json.dump(o,open(W+'/score.json','w'),indent=1);print(json.dumps(o,indent=0))
