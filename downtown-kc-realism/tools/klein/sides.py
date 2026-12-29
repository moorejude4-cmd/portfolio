import sys,json,os,re
from bake import build
from plan import side_views,load
bp,W=sys.argv[1:3]
if len(sys.argv)>3: # before the building has been photographed: the survey's geometry will do
    T=W+'/pre';os.makedirs(T,exist_ok=True);B=load(bp);P=json.load(open(W+'/survey.json'))
    for e in('bin','json'):
        if not os.path.exists(f'{T}/geo.{e}'):os.link(f'{W}/survey.{e}',f'{T}/geo.{e}') if 0 else __import__('shutil').copy(f'{W}/survey.{e}',f'{T}/geo.{e}')
    json.dump(dict(hidden=[p['name'] for p in P if re.search(B['hide'],p['name'],re.I) and not re.search(B.get('keep','^$'),p['name'],re.I)],shots=[]),open(T+'/base.json','w'));w=build(bp,T)
else:w=build(bp,W)
json.dump(side_views(w.B,w.side),open(W+'/sides.json','w'));print(w.side,'front patches',w.front)
