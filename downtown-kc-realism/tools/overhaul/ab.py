"""One feature off at a time, same view, same size, genuine WebGPU. Time from starting a frame to the graphics work being finished.
Offline measurement on software graphics: good for ranking what is heavy, not for predicting a phone."""
from kc import *
from playwright.sync_api import Page
import statistics as st
S='resolutionScale:Q.scale,sliceCount:Q.slices,stepCount:Q.steps'
assert open('game/lab31.js').read().count(S)==1
P={'half':[('lab31.js',S,S.replace('Q.scale','.5'))],'half-up':[('lab31.js',S,S.replace('Q.scale','.5').replace('Q.slices','4'))],'reflections':[('reflections.js',"m.userData.probe=road?'road':'specular';","")]}
SW={}
o=Page.goto
def goto(self,*a,**k):
    for f,s in SW.items():self.route('**/'+f,lambda r,q=None,s=s:r.fulfill(body=s,content_type='text/javascript'))
    return o(self,*a,**k)
Page.goto=goto
def move(n):
    SW.clear()
    for f,a,b in P.get(n,[]):SW[f]=open('game/'+f).read().replace(a,b)
    g=Game(mode='webgpu',phone=True,size=(402,600),log=False)
    g.pg.evaluate("()=>{const t=1e6;performance.now=()=>t;__d.scene.traverse(o=>{if(/guest|moving|Moving|Traffic|Streetcar/i.test(o.name))o.visible=false;});}")
    for v,y in(('east',1.5708),('west',4.7124)):
        for i in range(6):g.shot(f'gal/mv_{n}_{v}{i}.png',y+i*.004,.02,n=3 if i==0 else 1)
    g.close();print('moved',n,flush=True)
def one(n):
    SW.clear()
    for f,a,b in P.get(n,[]):s=open('game/'+f).read();assert s.count(a)==1;SW[f]=s.replace(a,b)
    g=Game(mode='webgpu',phone=True,size=(402,760),log=False,q={'probe light':'&nogi=1','contact shading':'&lab=off'}.get(n,''))
    js={'sun shadows':"()=>{__d.sun.castShadow=false}",'tree leaves':"()=>{__d.scene.traverse(o=>{if([].concat(o.material||[]).some(m=>m.userData?.leaf&&o.name.includes('tree')))o.visible=false;if(/Street trees.*(leaf|leaves|crown|canopy)/i.test(o.name))o.visible=false})}"}.get(n)
    if js:g.pg.evaluate(js)
    R={}
    for v,y in(('east',1.5708),('west',4.7124)):
        g.pg.evaluate(f'__d.go({y},.02)')
        t=g.pg.evaluate("""async()=>{const q=__d.renderer.backend.device.queue,T=[];for(let i=0;i<9;i++){const a=performance.now();__step();await q.onSubmittedWorkDone();T.push(performance.now()-a);}return T.slice(3)}""");R[v]=round(st.median(t))
    g.pg.evaluate("()=>{const t=1e6;performance.now=()=>t;__d.scene.traverse(o=>{if(/guest|moving|Moving|Traffic|Streetcar/i.test(o.name))o.visible=false;});}")
    for v,p,y in(('east',None,1.5708),('west',None,4.7124),('wall',(-30,-9),2.6)):g.shot(f'gal/ab_{n}_{v}.png',y,.02,pos=p,n=4)
    e=[x[:120] for x in g.errors if '404' not in x][:2];g.close();print(n,R,e,flush=True);return R
for n in sys.argv[1:]:move(n[5:]) if n.startswith('move:') else one(n)
