"""Every failure of 29 December as a test. python tests/test_klein.py     No game, no graphics card, no saved pictures: small made up walls, about a minute."""
import sys,os,json,tempfile,shutil,subprocess,re,cv2,numpy as np
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,H);os.chdir(H)
import names,plan,geometry as G,bake,lookup,gate
from bake import lum
def quad(a,b,c,d):return [[a,b,c],[a,c,d]]
def box(u0,u1,y0,y1,v0,v1): # faces to the street, to both sides, up and down
    p=lambda u,y,v:(u,y,v);return quad(p(u0,y0,v0),p(u0,y1,v0),p(u1,y1,v0),p(u1,y0,v0))+quad(p(u0,y0,v1),p(u0,y1,v1),p(u0,y1,v0),p(u0,y0,v0))+quad(p(u1,y0,v0),p(u1,y1,v0),p(u1,y1,v1),p(u1,y0,v1))+quad(p(u0,y0,v0),p(u1,y0,v0),p(u1,y0,v1),p(u0,y0,v1))+quad(p(u0,y1,v1),p(u1,y1,v1),p(u1,y1,v0),p(u0,y1,v0))
def view(eye,look,fov): # the matrices the game would give, frame u=x, y=y, v=z
    e,l=np.array([eye[0],eye[2],eye[1]],float),np.array([look[0],look[2],look[1]],float);z=(e-l)/np.linalg.norm(e-l);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);y=np.cross(z,x);V=np.eye(4);V[:3,:3]=[x,y,z];V[:3,3]=-V[:3,:3]@e;f=1/np.tan(np.radians(fov)/2);n,r=.1,500.;P=np.array([[f/1.5,0,0,0],[0,f,0,0],[0,0,(r+n)/(n-r),2*r*n/(n-r)],[0,0,-1,0]]);return [V.T.ravel().tolist(),P.T.ravel().tolist()]
def scene(parts,span=(0.,12.),height=8.,wall='Shop • brick||solid',light_=.25,colors=None,klein_gain=1.,extra={}):
    """parts: (name, material, colour as the game knows it, true colour, triangles). Writes photographs whose brightness is light times true colour, and a brighter 'Klein' version."""
    D=tempfile.mkdtemp();W=D+'/work';O=D+'/out/t';os.makedirs(W+'/base');os.makedirs(W+'/klein');os.makedirs(O);P=[];pos=[];col=[]
    for n,m,c,_,t in parts:P.append(dict(key=f'{n}|{m}|solid',name=n,mat=m,tris=len(t),color=list(c),metal=0,clear=False,kind='x'));pos.append(np.array(t,np.float32).ravel());col.append(np.ones(3*len(t),np.float32))
    # positions first, then corner colours, part by part, as camera.py writes them
    np.concatenate([np.concatenate([p,c]) for p,c in zip(pos,col)]).astype(np.float32).tofile(W+'/geo.bin');json.dump(P,open(W+'/geo.json','w'))
    B=dict(id='t',name='T',kind='brick building',frame=[[1,0,0],[0,1,0]],span=list(span),height=[-.1,height],front=0.,slab=[-1.7,.38],seed=1,wall=wall,street=dict(far=-24,top=20,floor=.05,split=4,near=-8),**extra);bp=D+'/t.json';json.dump(B,open(bp,'w'));V=plan.load(bp)['views'];S=[]
    _,Q,K,_,I=G.load(W+'/geo',B['frame']);true=np.array([p[3] for p in parts],float)
    for v in V:
        s={k:v[k] for k in('id','eye','look','fov')};s['view']=view(v['eye'],v['look'],v['fov']);S.append(s);_,t=G.raster(G.project(Q,s['view']),1344,896);im=np.where((t>=0)[...,None],true[I[t]]*light_,[.5,.6,.8]);rng=np.random.default_rng(3);im=im*(1+.12*cv2.GaussianBlur(rng.standard_normal((896,1344)),(0,0),1.5)[...,None]*3)
        w=lambda q,f:cv2.imwrite(f,(np.clip(q,0,1)**(1/2.2)*255).astype(np.uint8)[...,::-1]);w(im,f"{W}/base/{v['id']}.png");w(np.where((t>=0)[...,None],im*klein_gain,im),f"{W}/klein/{v['id']}.png")
    json.dump(dict(shots=S,hidden=[],colors=colors or {},frame=B['frame']),open(W+'/base.json','w'));return D,bp,W,O
def project(bp,W,O):
    r=subprocess.run([sys.executable,'-W','ignore','bake.py',bp,W,O],capture_output=True,text=True)
    if not os.path.exists(W+'/reflect.json'):json.dump(dict(rows=[],az=1,el=[0,1],base=[.1,.3],day_lift=2.,exposure=dict(day=1.),lift=dict(day=2.)),open(W+'/reflect.json','w'));return project(bp,W,O)
    assert r.returncode==0,r.stderr[-900:];return bake.build(bp,W)
BRICK=(.12,.05,.04);wall=lambda u0=0.,u1=12.,h=8.:box(u0,u1,0,h,0,3.)
def test_names(): # 'tree' was found in 'Street': the shell of Blue Sushi and 801's brick bays counted as plants
    for n in('181 East 14th Street','14th Street Walnut brick bays','Cross blocks • brick','HD Building 186583315 - stone','Main south carpet store'):assert names.architecture(n) and not names.plant.search(n) and not re.search(plan.SKIP,n,re.I),n
    for n in('Street trees block 1 wood','Clipped boxwood -2,2','Elephant ears 14 0 -2,2','Main south • hedges','Shrubs -1,2','Trailing flowers -1,2'):assert names.plant.search(n) and re.search(plan.SKIP,n,re.I),n
    for n in('Cross blocks • BLUE SUSHI SAKE GRILL','Cross blocks • BRGR'):assert names.sign.search(n),n
def test_wall_nobody_paints(): # a slanted wall that belongs to another object, under a name the projection leaves out
    slant=quad((8,0,-1.2),(8,8,-1.2),(9.6,8,.2),(9.6,0,.2));D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall()),('181 East 14th Street','',[1,1,1],BRICK,slant)]);w=bake.build(bp,W);assert gate.photos(w)[1]==[],gate.photos(w)[1];assert any('181' in w.P[i]['name'] for i in w.parts)
    q=json.load(open(bp));q['skip']='tree';json.dump(q,open(bp,'w'));assert any('nobody paints' in b for b in gate.photos(bake.build(bp,W))[1]);shutil.rmtree(D)
def test_band_taken_out(): # 801's stone band was removed from the photographs
    D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall()),('HD Building - stone','',[.4,.4,.4],(.4,.4,.4),box(0,12,4,4.6,-2.4,-2.))]);j=json.load(open(W+'/base.json'));j['hidden']=['HD Building - stone'];json.dump(j,open(W+'/base.json','w'));assert any('taken out' in b for b in gate.photos(bake.build(bp,W))[1]);shutil.rmtree(D)
def test_blank_photograph():
    D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall())]);cv2.imwrite(W+'/base/c.png',np.zeros((896,1344,3),np.uint8));assert any('blank' in b for b in gate.photos(bake.build(bp,W))[1]);shutil.rmtree(D)
def test_awning(): # BRGR: the lower half of the awnings looked up an empty patch
    aw=quad((3,5,-2.),(3,6.6,0),(9,6.6,0),(9,5,-2.))+quad((3,4.6,-2.),(3,5,-2.),(9,5,-2.),(9,4.6,-2.));D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall()),('Shop • cloth','',[.03,.03,.03],(.03,.03,.03),aw)]);w=project(bp,W,O);o,bad=gate.paint(w,O);assert not bad,(bad,o['parts'])
    b=json.load(open(O+'/building.json'));k=next(q for q in b['front'] if not q.get('back'));P=cv2.imread(O+'/paint.webp');x,y,a,h=k['rect'];P[y:y+h,x:x+a]=0;cv2.imwrite(O+'/paint.webp',P);assert any('wrong paint' in q for q in gate.paint(w,O)[1]);shutil.rmtree(D)
def test_missing_colour(): # Blue Sushi: the brick's picture could not be read, so its colour counted as white
    P=[('Shop • brick','',[1,1,1],BRICK,wall()),('Shop • metal','',[.2,.2,.2],(.2,.2,.2),box(2,10,3,4,-.3,0))];D,bp,W,O=scene(P,klein_gain=6.);w=project(bp,W,O);a=lum(bake.albedo(w,w.wall));assert .6<a/lum(np.array(BRICK))<1.6,a;assert not [b for b in gate.paint(w,O)[1] if 'as bright' in b]
    old=bake.known;bake.known=lambda w,i:np.array(w.P[i]['color'],float);im=(cv2.imread(O+'/paint.webp')/255.)**2.2;cv2.imwrite(O+'/paint.webp',(np.clip(im*8,0,1)**(1/2.2)*255).astype(np.uint8));bake.known=old;assert any('as bright' in b for b in gate.paint(bake.build(bp,W),O)[1]);shutil.rmtree(D)
def test_same_name_two_colours(): # two materials of one object, one colour on record: neither can be trusted
    D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall(0,6)),('Shop • brick','',[1,1,1],(.4,.4,.4),wall(6,12)),('Shop • metal','',[.2,.2,.2],(.2,.2,.2),box(2,10,3,4,-.3,0))],colors={'Shop • brick|':[.4,.4,.4]});w=bake.build(bp,W);assert bake.known(w,0) is None and .5<lum(bake.albedo(w,0))/lum(np.array(BRICK))<2;shutil.rmtree(D)
def test_narrow_tall_side(): # a side face taller than the front is wide did not fit on the sheet
    D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall(0,5.2,8.5)+box(5.0,5.2,0,8.5,-1.6,0))],span=(0.,5.2),height=8.5);w=bake.build(bp,W)
    for q in w.side:assert q['rect'][0]+q['rect'][2]<=w.W and q['rect'][1]+q['rect'][3]<=w.H
    shutil.rmtree(D)
def test_level(): # night brightness: crashed on a number type, left half a file behind. bare 100, paint 300 by day; at night the paint falls behind
    import ast;s=open('level.py').read();assert 'float(q) for q in o' in s and "f+'.new'" in s;ast.parse(s)
    D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall())]);w=project(bp,W,O);np.save(W+'/gain.npy',np.full((w.H,w.W),1.,np.float32));os.makedirs(W+'/final');base=cv2.imread(W+'/base/c.png');sh=w.shots['c'];lin=lambda q:(q/255.)**2.2;put=lambda n,q:cv2.imwrite(f'{W}/final/{n}',(np.clip(q,0,1)**(1/2.2)*255).round().astype(np.uint8))
    for t,amb,unit in(('day',1.,2.),('night',.5,.25)): # painted = bare*amb + gain*unit*bare
        b=lin(base)*4;put(f'off_{t}_front.png',b*amb);put(f'lev0_{t}_front.png',b*(amb+unit));put(f'lev1_{t}_front.png',b*(amb+unit*1.25));json.dump(dict(shots=[dict(id='front',tag=str(k),view=sh['view']) for k in(0,1)]),open(f'{W}/l_{t}.json','w'));r=subprocess.run([sys.executable,'-W','ignore','level.py',bp,W,O,t],capture_output=True,text=True);assert r.returncode==0,r.stderr[-500:]
    h=json.load(open(O+'/building.json'))['hours']['night'];assert abs(h-min(2.5,4.))<.3,h;L=json.load(open(W+'/level.json'));assert abs(L['day']['ratio']-3)<.25 and abs(L['night']['ratio']-1.5)<.2,L;shutil.rmtree(D)
def test_gate_stops_a_building(): # the pipeline reads this file: an old one must not pass for a new one
    D,bp,W,O=scene([('Shop • brick','',[1,1,1],BRICK,wall())]);run=lambda:subprocess.run([sys.executable,'-W','ignore','gate.py','photos',bp,W],capture_output=True).returncode
    assert run()==0 and json.load(open(W+'/gate_photos.json'))['passed'];cv2.imwrite(W+'/base/c.png',np.zeros((896,1344,3),np.uint8));assert run()==1 and not json.load(open(W+'/gate_photos.json'))['passed'];open(W+'/geo.json','w').write('broken');assert run()!=0 and not os.path.exists(W+'/gate_photos.json');shutil.rmtree(D)
def test_glass_is_not_judged(): # 801: good pictures were thrown out because of the restaurant behind the panes
    import inspect,guard;s=inspect.getsource(guard);assert '~np.isin(own,w.parts)' in s
def test_recovery(): # stops, starts again by itself, never repeats a finished stage
    from control import Control,Stop
    D=tempfile.mkdtemp();runs=[];boom=[4];note='';auto=False;n=0
    while True:
        c=Control(D+'/w',5,5,note,'',auto=auto)
        try:
            for k in('base:a','bake:a','solve:b','final:b'):
                def fn(k=k):
                    runs.append(k)
                    if k=='solve:b' and boom[0]:boom[0]-=1;raise RuntimeError('browser stopped')
                    return dict(ok=True,sec=0,out='')
                c.stage(k,'x',0,fn,lambda *a:None)
            c.end('finished');break
        except Stop as e:c.cancel();c.end(str(e));note='self: '+str(e);auto=True;n+=1;assert n<4
    assert n==2 and runs.count('bake:a')==1 and runs.count('base:a')==1;shutil.rmtree(D)
if __name__=='__main__':
    import time,traceback;bad=0;only=sys.argv[1:]
    for n,f in list(globals().items()):
        if n.startswith('test_') and (not only or n in only):
            t=time.time()
            try:f();print(f'ok    {n}  {time.time()-t:.1f} s',flush=True)
            except Exception:bad+=1;print(f'FAIL  {n}  {traceback.format_exc()[-700:]}',flush=True)
    print('all passed' if not bad else f'{bad} failed');sys.exit(bad>0)
