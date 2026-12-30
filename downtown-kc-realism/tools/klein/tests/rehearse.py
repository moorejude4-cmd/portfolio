"""The whole block pipeline without Modal, without the game and without Klein: planning from the saved city, order of work, checks, projection, light match, reports.
Pictures of the building are drawn here from the city's own triangles and plain colours. "Klein" is a stand-in that only roughens the picture it gets.
So this proves that the steps fit together for walls nobody set up by hand. It says nothing about how the result looks, and none of its pictures may go into the game.
python tests/rehearse.py CITY_FOLDER AREA [ID,ID]      CITY_FOLDER: city.bin, city.json, city-maps.json, walls.json, choose.json, route.json ... Works in /v/block, which must not exist or be from a rehearsal"""
import sys,os,json,math,time,shutil,threading,subprocess
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));GAME=os.path.dirname(os.path.dirname(K));V='/v/block'
src,area=sys.argv[1:3];only=sys.argv[3].split(',') if len(sys.argv)>3 else None
if os.path.exists(V) and not os.path.exists(V+'/REHEARSAL'):raise SystemExit('/v/block is a real one')
shutil.rmtree(V,ignore_errors=True);G=V+'/game';os.makedirs(G+'/assets/klein');open(V+'/REHEARSAL','w').close();shutil.copytree(K,G+'/tools/klein',ignore=shutil.ignore_patterns('__pycache__'))
for f in('game.js','hours.js'):shutil.copy(GAME+'/'+f,G)
shutil.copy(GAME+'/assets/businesses.json',G+'/assets');os.makedirs(G+'/assets/ktx14');json.dump([],open(G+'/assets/ktx14/list.json','w'));json.dump([],open(G+'/assets/klein/buildings.json','w'))
os.makedirs(V+'/city')
for f in('city.bin','city.json','city-maps.json','walls.json','fronts.json','strips.json','choose.json','route.json'):os.symlink(os.path.join(os.path.abspath(src),f),V+'/city/'+f)
if not shutil.which('toktx'): # the packer for phones lives in the Modal image only
    os.makedirs('/tmp/rehearse-bin',exist_ok=True);open('/tmp/rehearse-bin/toktx','w').write('#!/bin/sh\nfor a in "$@"; do p=$o; o=$a; done\ncp "$o" "$p"\n');os.chmod('/tmp/rehearse-bin/toktx',0o755);os.environ['PATH']+=':/tmp/rehearse-bin'
sys.path.insert(0,G+'/tools/klein');os.chdir(G+'/tools/klein')
import numpy as np,cv2,re,geometry as GE,blockrun as BR
from city import City,cut
from control import Control
c=City(V+'/city/city');mean={k:m['mean'] for k,m in c.maps.items() if m.get('mean')};col=np.array([np.array(p['color'])*np.array(mean.get(p.get('map')) or [1,1,1]) for p in c.P],np.float32)
LEVEL=dict(day=1.,overcast=.7,golden=.8,blue=.25,night=.12);lock=threading.Lock()
def matrices(eye,look,fov,ar=1.5):
    z=np.array(eye)-look;z/=np.linalg.norm(z);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);y=np.cross(z,x);M=np.eye(4);M[:3,:3]=[x,y,z];M[:3,3]=-M[:3,:3]@np.array(eye);f=1/math.tan(math.radians(fov/2));n,g=.1,900.;P=np.array([[f/ar,0,0,0],[0,f,0,0],[0,0,g/(n-g),n*g/(n-g)],[0,0,-1,0]]);return [M.T.ravel().tolist(),P.T.ravel().tolist()]
def picture(eye,look,fov,hour,paint,gain,W=1344,H=896):
    view=matrices(eye,look,fov);d=90.;ix=c.near(eye[0]-d,eye[0]+d,eye[2]-d,eye[2]+d);ix=ix[~c.soft[c.I[ix]]];q=c.Q[ix];col_=c.C[ix].mean(1) if c.C[ix].ndim==3 else c.C[ix];g=c.I[ix]
    for _ in range(9): # corners behind the lens would lose the whole triangle
        e=np.linalg.norm(q-np.roll(q,-1,1),axis=2);b=(e.max(1)>4)&(np.linalg.norm(q.mean(1)-eye,axis=1)<40)
        if not b.any():break
        r=np.arange(b.sum());a=e.argmax(1)[b];k=(a+1)%3;t=q[b];m=(t[r,a]+t[r,k])/2;x=t.copy();y=t.copy();x[r,k]=m;y[r,a]=m;q=np.concatenate([q[~b],x,y]);col_=np.concatenate([col_[~b],col_[b],col_[b]]);g=np.concatenate([g[~b],g[b],g[b]])
    zb,t=GE.raster(GE.project(q,view,W,H),W,H);h=t>=0;n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None];sh=.45+.4*np.abs(n[:,1])+.15*np.abs(n[:,0]);T=np.where(h,t,0);im=(col_*col[g])[T]
    Vm=np.array(view[0]).reshape(4,4).T;f=1/math.tan(math.radians(fov/2));yy,xx=np.mgrid[:H,:W];z=np.where(h,zb,1.);p=np.stack([((xx+.5)/W*2-1)*1.5/f*z,(1-(yy+.5)/H*2)/f*z,-z],-1);w=(p-Vm[:3,3])@Vm[:3,:3]
    s=np.sin(w[...,0]*9.1)*np.sin(w[...,2]*9.7)*np.sin(w[...,1]*17.);im=im*(1+.25*s[...,None]);own=np.where(h,g[T],-1);add=np.ones((H,W,1))
    for box,pic,keys in paint: # what a wall wears: the front sheet only, on its own parts
        R=np.array(box['frame']);u=w[...,0]*R[0,0]+w[...,2]*R[0,1]+R[0,2];v=w[...,0]*R[1,0]+w[...,2]*R[1,1]+R[1,2];e=box['main'];m=h&(u>e['u0'])&(u<e['u1'])&(w[...,1]>e['y0'])&(w[...,1]<e['y1'])&(v>e['v0']-1)&(v<e['v1']+1)&keys[np.maximum(own,0)]
        if m.any():
            x=((u[m]-e['u0'])/(e['u1']-e['u0'])*e['rect'][2]).astype(int).clip(0,e['rect'][2]-1);y=((e['y1']-w[...,1][m])/(e['y1']-e['y0'])*e['rect'][3]).astype(int).clip(0,e['rect'][3]-1);a=pic[y,x];ok=a.max(-1)>.004;k=np.where(m);k=(k[0][ok],k[1][ok]);im[k]=a[ok];add[k]=1+.28*gain
    L=im*sh[T][...,None]*add*LEVEL[hour]*1.1;L=np.where(h[...,None],L,np.array([.55,.7,.95])*LEVEL[hour]);return (np.where(L<.0031308,L*12.92,1.055*np.clip(L,0,1)**(1/2.4)-.055)*255).clip(0,255).astype(np.uint8),view
class Call:
    def __init__(s,fn,a):
        s.o=s.e=None
        def go():
            try:s.o=fn(*a)
            except BaseException as e:s.e=e;import traceback;traceback.print_exc()
        s.t=threading.Thread(target=go,daemon=True);s.t.start()
    def get(s,timeout=None):
        s.t.join(timeout)
        if s.t.is_alive():raise TimeoutError()
        if s.e:raise s.e
        return s.o
    def cancel(s,**k):pass
class M_:
    def __init__(s,fn):s.fn=fn
    def spawn(s,*a):return Call(s.fn,a)
    def remote(s,*a):return s.fn(*a)
count=dict(photographs=0,klein=0,seen={})
class Cams:
    T0=time.time()
    def __init__(s,name=''):s.name=name;s.shoot=M_(s._shoot);s.bill=M_(lambda:dict(name=name,up=time.time()-Cams.T0,cpu=0.,gib=0.,opened=0,sessions={}))
    def _shoot(s,key,hour,query,job,A,until):
        t0=time.time()
        if job is None:return dict(ok=True,sec=0.,out='',files={},boot=0,opened=0)
        F=np.array(job['frame']);inv=np.linalg.inv(F[:,:2]);W3=lambda u,v,y:np.array([*(inv@(np.array([u,v])-F[:,2]))[[0]],y,(inv@(np.array([u,v])-F[:,2]))[1]]);files={};out=dict(shots=[],hidden=[],errors=[],frame=job['frame'],attached=[],klein=[]);gain=0.;paint=[]
        for id in job.get('wear') or {}:
            o=G+'/assets/klein/'+id;b=json.load(open(o+'/building.json'));x=cv2.imread(o+'/paint.webp')[...,::-1].astype(np.float32)/255;paint.append((b,np.where(x<.04045,x/12.92,((x+.055)/1.055)**2.4),np.array([p['key'] in b['parts'] for p in c.P])))
        for q in job['steps']:
            if q['do']=='set':gain=q.get('gain',0)
            elif q['do']=='colors':out['colors']=mean
            elif q['do']=='export':
                z=q['zone'];st='/tmp/rehearse-'+str(threading.get_ident());uc,vc=(z['u0']+z['u1'])/2,(z['v0']+z['v1'])/2;keep=cut(c,job['frame'],uc,vc,st,(z['u1']-z['u0'])/2,z['v0']-vc,z['v1']-vc)
                for e in('.bin','.json'):files[q['file']+e]=open(st+e,'rb').read()
            elif q['do'] in('shot','play'):
                if q['do']=='shot':e,l=q['eye'],q['look'];a,b=W3(*e),W3(*l);fov=q.get('fov',50)
                else:a=W3(*q['at'],1.9);b=a+np.array([math.sin(q['yaw']),-.02,-math.cos(q['yaw'])]);fov=67
                im,view=picture(a,b,fov,hour,paint,gain);files[q['file']]=cv2.imencode('.png',im[...,::-1])[1].tobytes();out['shots'].append({**q,'view':view,'lift':1/LEVEL[hour]});count['photographs']+=1
            elif q['do']=='walk':out['walks']=[dict(id=q['id'],start=[0,0],end=[12.,0],ms=[1.]*12)]
        files[job['out']]=json.dumps(out).encode();return dict(ok=True,sec=round(time.time()-t0,1),out='',files=files,boot=1,opened=0)
class Painter:
    def __init__(s):s.paint=M_(s._paint);s.stats=M_(lambda:{})
    def _paint(s,J):
        r=[]
        for j in J:
            im=cv2.imdecode(np.frombuffer(j['src'][0],np.uint8),1);n=np.random.RandomState(j['seed']).normal(0,1,im.shape[:2]).astype(np.float32);n=cv2.GaussianBlur(n,(0,0),1.2)*9;r.append((cv2.imencode('.png',(im.astype(np.float32)+n[...,None]).clip(0,255).astype(np.uint8))[1].tobytes(),.0));count['klein']+=1
        return dict(sec=.1,pictures=r)
if __name__=='__main__':
    W=V+'/work/rehearsal';os.makedirs(W,exist_ok=True);ctl=Control(W,1e9,55,'rehearsal','',lambda:None);t=time.time();ids,q=BR.arrange(ctl,area)
    if only:ids=[i for i in ids if i in only]
    print('fronts',ids,flush=True);r=BR.run(ctl,ids,False,True,Cams,Painter,lambda:0.,(0.,0.,0.),False)
    print(json.dumps(dict(kind='rehearsal, no game, no Klein',fronts=len(ids),seconds=round(time.time()-t),drawn=count,left_out=r['skipped'],klein=r['klein'],verify=r['verify'])))
