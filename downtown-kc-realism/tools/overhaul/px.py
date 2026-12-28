from kc import *
d,tag,q=sys.argv[1],sys.argv[2],(sys.argv[3] if len(sys.argv)>3 else '')
g=Game(d=d,mode='webgpu',phone=True,size=(402,600),log=False,q=q)
g.pg.evaluate("()=>{const t=1e6;performance.now=()=>t;__d.scene.traverse(o=>{if(/guest|moving|Moving|Traffic|Streetcar/i.test(o.name))o.visible=false;});}")
for n,p,y in(('east',None,1.5708),('west',None,4.7124),('mainS',(-93,-20),3.1416),('walnut',(-9.6,72),.4),('balt',(-190,60),4.7)):g.shot(f'gal/px_{tag}_{n}.png',y,.05,pos=p,n=5)
print(tag,'done',[e[:200] for e in g.errors if '404' not in e][:3]);g.close()
