"""Whole blocks against one wall at a time: the same walls, the same check of what players see, the pictures each way of planning asks for.
python versus.py STRIPS.json ROUTED.json BLOCK.json LEDGER.json [X,Z,R]
Pictures and coverage are counted. Seconds are counted pictures times the seconds a picture took in the last real run (LEDGER.json)."""
import sys,json,math,re
from estimate import PAINT
S,L,B,G=[json.load(open(f)) for f in sys.argv[1:5]];at=list(map(float,sys.argv[5].split(','))) if len(sys.argv)>5 else None;own={p['id']:p for p in B['fronts']}
shot=[(v['seconds'],k) for k,v in G['stages'].items() if k.startswith('base:') and v['seconds']>1]
def mean(v):return sum(v)/max(len(v),1)
P=[(j,a,b) for j,(a,b) in enumerate(zip(S['fronts'],L)) if b['way']=='picture' and (not at or math.hypot(b['at'][0]-at[0],b['at'][1]-at[1])<at[2]) and a['check'].get('today')]
A=sum(a['len'] for _,a,_ in P);o={}
for n,pic,cov,sharp in(('one wall at a time',lambda a,b,j:a['check']['today']['pictures'],lambda a,b:a['check']['today']['covered'],lambda a,b:a['check']['today']['sharp']),('whole block',lambda a,b,j:own[f'f{j}'].get('own',0),lambda a,b:b['seen']['covered'],lambda a,b:b['seen']['sharp'])):
    k=sum(pic(a,b,j) for j,a,b in P);c=[cov(a,b) for _,a,b in P];o[n]=dict(pictures=k,a_wall=round(k/len(P),2),per_10_m=round(k/A*10,2),covered=round(mean(c),4),worst=round(min(c),3),fronts_at_95=sum(x>=.95 for x in c),fronts_at_90=sum(x>=.9 for x in c),sharp_close=round(mean([sharp(a,b) for _,a,b in P]),4),klein_seconds=round(k*PAINT))
print(json.dumps(dict(fronts=len(P),metres=round(A),shared_pictures=sum(own[f'f{j}'].get('laid',0) for j,_,_ in P),measured_photo_stages=shot,**o),indent=1))
