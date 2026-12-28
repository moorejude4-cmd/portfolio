"""Turns a recorded start (netgpu.py) into assets/preload.json and the module list in index.html."""
import json,re,os
R=json.load(open('perf/order.json'));G='game/';out={}
for k,L in R.items():
    seen=set();l=[]
    for t,e,w,kind,u in L:
        if u in seen or not u.startswith('assets/') or t<1.6 or u.endswith('.js') or kind in('Script','Stylesheet','Document'):continue
        seen.add(u);v=re.sub(r'(assets/(?:gi/(?:phone/)?|ktx14/gi_)(?:ground|walls|reflect|probes)-)day\.',r'\1{time}.',u);l.append(['image' if kind=='Image' else 'fetch',v])
    out[k]=l;print(k,len(l),collections.Counter(x[0] for x in l) if 'collections' in globals() else '')
json.dump(out,open(G+'assets/preload.json','w'),separators=(',',':'))
mods=[];s=open(G+'index.html').read()
for t,e,w,kind,u in R['phone']:
    if u.endswith('.js') and t<1.0 and u not in mods and 'basis' not in u and os.path.exists(G+u) and u!='game.js':mods.append(u)
tag='<!--modules-->'+''.join(f'<link rel="modulepreload" href="./{m}">' for m in mods)+'<!--/modules-->'
s=re.sub(r'<!--modules-->.*?<!--/modules-->','',s,flags=re.S).replace('<link rel="stylesheet" href="./style.css">','<link rel="stylesheet" href="./style.css">'+tag,1);open(G+'index.html','w').write(s);print(len(mods),'modules')
