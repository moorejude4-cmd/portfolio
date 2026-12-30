"""What each wall gets, and whether the pipeline can do it alone. python route.py CITY WALLS STRIPS CHOSEN OUT.json
picture : storefronts and detailed walls, Klein pictures of their own
shared  : plain brick, stone and concrete, an existing Klein material laid out so it does not repeat (reuse.py)
glass   : curtain walls, moving reflections shared along the block, no paint"""
import sys,json,re,collections,numpy as np
from city import City
import strips as T
from strips import check,LOW
def kind(f,m,names):
    g=m['mix'].get('glass',0);s=m['mix'].get('sign',0);solid=max([v for k,v in m['mix'].items() if k not in('glass','sign')] or [0])/max(1e-6,1-g-s)
    if g>.97 and s<=.012:return 'glass' # a shop's name on the building does not put a wall behind this pane
    if names or s>.012:return 'picture'
    if g>.72:return 'glass'
    if m['parts']<=2 and solid>.86 and m['rough']<1.3 or m['parts']<=6 and solid>.92 and m['mix'].get('concrete',0)>.8:return 'shared' # a parking garage is one material, however deep its openings are
    return 'picture'
def one(a):
    j,f,cams=a;return j,check(T.c,f,dict(chosen=lambda f:cams),T.glass)['chosen']
def summary(L,W):
    by=collections.defaultdict(list)
    for f in L:by[f['wall']].append(f)
    print('fronts',dict(collections.Counter(f['way'] for f in L)),'| pictures',sum(f['own'] for f in L if f['way']=='picture'))
    for mark in(.95,.9):
        ok=lambda f:f['way']!='picture' or f['seen']['covered']>=mark;au=[w for w in W if by[w] and all(map(ok,by[w]))];print(f'walls where every piece is at least {mark:.0%} seen: {len(au)} of {len(W)}, {len(au)/len(W):.1%}')
    return by
if __name__=='__main__':
    from multiprocessing import Pool
    T.c=c=City(sys.argv[1]);W={w['id']:w for w in json.load(open(sys.argv[2]))};D=json.load(open(sys.argv[3]));L=D['fronts'];S=json.load(open(sys.argv[4]))['strips']
    T.glass=np.array([p['metal']>.8 or p['clear'] for p in c.P])|np.array([bool(re.search('glass|mirror|pane|panorama|interior|dining',p['name'],re.I)) for p in c.P]);J=[]
    for s in S:
        x=-s['len']/2;f0=[L[j] for j in s['ids']];x=-sum(f['len'] for f in f0)/2
        for j,f,m in zip(s['ids'],f0,s['fronts']):
            f['mix']=m;f['way']=kind(f,m,W[f['wall']]['names']);c0=x+f['len']/2;x+=f['len'];f['cams']=[([v[0][0]-c0,*v[0][1:]],[v[1][0]-c0,*v[1][1:]],v[2]) for v in s['cams']];f['own']=sum(abs(v[1][0])<=f['len']/2+.01 for v in f['cams'])
            J.append((j,f,[v for v in f['cams'] if abs(v[1][0])<f['len']/2+14]))
    with Pool(int(__import__("os").environ.get("KC_CPU","2"))) as p:R=dict(p.imap_unordered(one,J,4))
    for j,f in enumerate(L):f['seen']=R[j];f.pop('cams',None);f.pop('check',None)
    json.dump(L,open(sys.argv[5],'w'))
    summary(L,W)
