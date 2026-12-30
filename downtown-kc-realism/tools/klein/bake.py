"""Klein's pictures onto the real surfaces. python bake.py BUILDING.json WORK OUT
Every texel is a real point. For each camera: is it visible (depth), how square on, how sharp. Then blend. Nothing is painted that no camera saw,
except small gaps filled with paint from the same material on the same building, and that share is reported."""
import sys,os,json,re,cv2,numpy as np
from plan import load as plan,side_views
import geometry as G
lin=lambda x:(np.clip(x,0,255)/255.)**2.2
LUM=np.array([.2126,.7152,.0722]);lum=lambda c:c@LUM
def rd(f):return cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB).astype(np.float32)
def middle(x,w):o=np.argsort(x);k=np.cumsum(w[o]);return x[o][np.searchsorted(k,k[-1]/2)]
class Wall:
    def __init__(s,bp,W):
        s.B=B=plan(bp);s.W0=W;s.fr=B['frame'];s.P,s.Q,s.K,s.C,s.I=G.load(W+'/geo',s.fr);s.N,s.A=G.normals(s.K);P,K,I=s.P,s.K,s.I
        u0,u1=B['span'];y0,y1=B['height'];f=B['front'];lo,hi=f+B['slab'][0],f+B['slab'][1];skip=re.compile(B['skip'],re.I);c=K.mean(1)
        hidden=set(json.load(open(W+'/base.json')).get('hidden',[]));names=np.array([bool(skip.search(p['name'])) or p['name'] in hidden for p in P])
        zone=(c[:,0]>u0-.06)&(c[:,0]<u1+.06)&(c[:,1]>y0)&(c[:,1]<y1+.3)&(c[:,2]>f-3.6)&(c[:,2]<hi)&~names[I]
        inslab=zone&(c[:,2]>lo);area=np.bincount(I[inslab&(c[:,1]>.7)],s.A[inslab&(c[:,1]>.7)],minlength=len(P));s.sign=np.array([bool(re.search('raised_type|letter',p['name'],re.I)) for p in P])
        glass=np.array([p['metal']>.8 or p['clear'] or bool(re.search(B.get('panes','frosted glass'),p['name'])) for p in P]);s.glass=glass&(area>.3)
        s.D=D=B.get('density',121.);uw=int(round((u1-u0)*D/4))*4;mh=int(round((y1-y0)*D/4))*4
        # things standing well in front of the wall
        pro=(c[:,0]>u0-1)&(c[:,0]<u1+1)&(c[:,2]>f-3.6)&(c[:,2]<lo+1)&(c[:,1]>1.0)&~names[I];S=np.stack([(K[...,0]-u0)*20,(y1-K[...,1])*20,K[...,2]],-1).copy();S[~pro]=np.nan;gw,gh=int((u1-u0)*20),int((y1-y0)*20);zb,t=G.raster(S,gw,gh)
        t=np.where(zb<lo,t,-1);n,_,st,_=cv2.connectedComponentsWithStats((t>=0).astype(np.uint8));s.front=[]
        for i in range(1,n):
            x,y,w,h,a=st[i]
            if a/400<.4:continue
            m=zb[y:y+h,x:x+w];m=m[m<1e8];s.front.append(dict(u0=round(u0+x/20,2),u1=round(u0+(x+w)/20,2),y0=round(y1-(y+h)/20,2),y1=round(y1-y/20,2),v0=round(float(m.min()),2),v1=round(float(np.percentile(m,98)),2)))
        parts=set(np.where(area>.05)[0])|{int(q) for q in np.unique(I[t[t>=0]])};s.parts=sorted(int(i) for i in parts if not glass[i] and not s.sign[i])
        # big faces turned away from the street
        inp=np.isin(I,s.parts);deep=B.get('deep',-1e9) if B.get('deep',-1e9)>hi+2 else 0;reach=(c[:,0]>u0-6)&(c[:,0]<u1+6)&(c[:,1]>y0)&(c[:,1]<y1+.3)&(c[:,2]>f-3.6)&(c[:,2]<max(hi,deep))&~names[I];sd=(reach if deep else zone)&inp&(np.abs(s.N[:,0])>.9);s.side=[];lean=np.where(sd,-s.N[:,2]/np.where(np.abs(s.N[:,0])<.5,1,s.N[:,0]),0);lean=np.where(np.abs(lean)<.02,0,np.round(lean/.02)*.02) if deep else lean*0;c0=c[:,0]-lean*(c[:,2]-f) # where the wall would stand at the front line
        for sg in(-1,1):
            q=np.where(sd&(np.sign(s.N[:,0])==sg))[0]
            if not len(q):continue
            cut=[] # one face is what lies within 7 cm of where most of the area is, small parts in between do not tie two faces together
            for k in np.unique(lean[q]):
                r=q[lean[q]==k]
                while len(r):
                    b_=np.round((c0[r]-c0[r].min())/.03).astype(int);w_=np.convolve(np.bincount(b_,s.A[r]),np.ones(3),'same');p_=c0[r].min()+w_.argmax()*.03
                    if w_.max()<.5:break
                    h_=np.abs(c0[r]-p_)<.07;g_=r[h_];r=r[~h_];g_=g_[np.argsort(K[g_,:,1].min(1))];top_=np.maximum.accumulate(K[g_,:,1].max(1));cut+=np.split(g_,np.where(K[g_,:,1].min(1)[1:]>top_[:-1]+.25)[0]+1) # a shop front and the window above it are two faces
            for g in cut:
                e=K[g].reshape(-1,3);v0,v1=e[:,2].min(),e[:,2].max();a,b=e[:,1].min(),e[:,1].max()
                ar=float(s.A[g].sum());k=float(lean[g[0]])
                if k or deep: # a slanted wall: its true slope, from its own corners
                    M_=np.polyfit(c[g,2],c[g,0],1,w=s.A[g]+1e-6) if v1-v0>1 else [k,0];k=float(M_[0]) if k else 0.
                if ar>.6 and v1-v0>.4 and b-a>1.2 and ar>.55*(v1-v0)*(b-a):s.side.append(dict(area=round(ar,2),at=round(float(middle(c[g,0]-k*(c[g,2]-max(v0,f-3.6)),s.A[g])),3),**({'lean':round(k,4)} if k else {}),sign=sg,v0=round(float(max(v0,f-3.6)),2),v1=round(float(min(v1,deep or hi)),2),y0=round(float(max(a,y0)),2),y1=round(float(min(b,y1)),2)))
        s.side=[q for q in s.side if not deep or min(abs(q['at']+q.get('lean',0)*(f-q['v0'])-e) for e in(u0,u1))<.6 or u0<q['at']<u1] # only walls that touch this front
        s.side=sorted([q for q in s.side if s.near(q,~names[I])],key=lambda q:-q['area'])[:6]
        for q in s.side:
            if q['v1']-q['v0']>4:q['wall']=1 # a whole wall around the corner, windows and all
        # sheet layout: the front on top, patches in rows below
        # wall tucked in behind a ledge that is part of the front: its own patch, or it would wear the ledge's paint
        flat=~names[I]&~s.sign[I]&(np.abs(s.N[:,2])>.5)&(c[:,2]>lo)&(c[:,2]<hi);br=[i for i in s.parts if 'brick' in P[i]['key'].lower()];known=[i for i in s.parts if P[i]['key']==B.get('wall')];wall=known[0] if known else max(br or s.parts,key=lambda i:s.A[flat&(I==i)].sum()) # the survey says which part is the wall
        S=np.stack([(K[...,0]-u0)*20,(y1-K[...,1])*20,K[...,2]],-1);A_=S.copy();A_[names[I]|s.sign[I]|(np.abs(s.N[:,2])<.05)]=np.nan;za,_=G.raster(A_,gw,gh,lo-.05);A_=S.copy();A_[~(flat&(I==wall))]=np.nan;zw,_=G.raster(A_,gw,gh)
        # things that belong to the sheet but stand off the wall (awnings, balconies, signs): the wall behind each of them gets a patch of its own
        s.back=[]
        if not os.environ.get('KC_OLDBACK'):
            wp=float(np.median(zw[zw<1e8])) if (zw<1e8).any() else f
            off=((za<wp-.22)).astype(np.uint8);off=cv2.morphologyEx(off,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8));n,lb,st,_=cv2.connectedComponentsWithStats(off);big=[]
            for i in range(1,n):
                x,y,w,h,a=st[i]
                if w/20<.7 or h/20<.25 or a/400<.2:continue
                x0,x1,y0_,y1_=max(0,x-4),min(gw,x+w+4),max(0,y-4),min(gh,y+h+4);wl=zw[y0_:y1_,x0:x1];gap=(wl-za[y0_:y1_,x0:x1])[(wl<1e8)&(lb[y0_:y1_,x0:x1]==i)]
                if (gap>.2).sum()<20:continue
                g_=gap[gap>.2];wl=wl[wl<1e8];big.append((a,dict(back=round(max(.12,float(np.percentile(g_,5))*.55),2),u0=round(max(u0,u0+x0/20),2),u1=round(min(u1,u0+x1/20),2),y0=round(max(y0,y1-y1_/20),2),y1=round(y1-y0_/20,2),v0=round(float(np.percentile(wl,2))-.06,2),v1=round(float(np.percentile(wl,98))+.35,2))))
            s.back=[q for _,q in sorted(big,key=lambda q:-q[0])[:8]]
        led=((zw<1e8)&(zw-za>.1)&(zw-za<2.6)).astype(np.uint8);led=cv2.morphologyEx(led,cv2.MORPH_OPEN,np.ones((3,31),np.uint8));n,lb,st,_=cv2.connectedComponentsWithStats(led)
        for i in range(1,n if not s.back else 0):
            x,y,w,h,a=st[i];top=y1-y/20
            if w/20<2 or h/20>1 or top-h/20<1.2 or a<.5*w*h:continue
            m=zw[lb==i];s.back.append(dict(back=round(float(np.percentile((zw-za)[lb==i],5))*.6,2),u0=round(max(u0,u0+x/20-.1),2),u1=round(min(u1,u0+(x+w)/20+.1),2),y0=round(top-h/20-.05,2),y1=round(min(y1,top+.05),2),v0=round(float(m.min())-.05,2),v1=round(float(m.max())+.05,2)))
        s.front+=s.back;s.wall=wall
        s.W=uw;s.main=dict(u0=u0,u1=u1,y0=y0,y1=y1,v0=round(lo-.2,2),v1=round(hi+.2,2),rect=[0,0,uw,mh]);x,y,row=0,mh+4,0
        for q in sorted(s.front+s.side,key=lambda q:-(q['y1']-q['y0'])):
            w=int(np.ceil(((q['u1']-q['u0']) if 'u0' in q else (q['v1']-q['v0']))*D));h=int(np.ceil((q['y1']-q['y0'])*D));w=min(w,uw)
            if 'at' in q and h>w and h<=uw:w,h=h,w;q['turn']=1 # tall narrow faces lie on their side, to save memory
            if x+w>uw:x=0;y+=row+4;row=0
            q['rect']=[x,y,w,h];x+=w+4;row=max(row,h)
        s.H=int(np.ceil((y+row)/4)*4) if s.front or s.side else mh
        H,Wd=s.H,s.W;s.t=np.full((H,Wd),-1);s.pt=np.zeros((H,Wd,3),np.float32);s.layer=np.zeros((H,Wd),np.uint8)
        def lay(q,S,z,mask,kind,near=-1e30):
            x,y,w,h=q['rect'];S=S.copy();S[~mask]=np.nan;zb,t=G.raster(np.concatenate([S,z[...,None]],-1),w,h,near);X,Y=np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h);yy=q['y1']-Y*(q['y1']-q['y0']);d=np.where(t>=0,zb,0)
            if q.get('turn'):X,Y=Y,X;yy=q['y1']-Y*(q['y1']-q['y0'])
            s.pt[y:y+h,x:x+w]=np.stack([q['u0']+X*(q['u1']-q['u0']),yy,d],-1) if kind!='side' else np.stack([q['at']+q.get('lean',0)*X*(q['v1']-q['v0'])+(np.where(t>=0,-q['sign']*zb,0) if q.get('wall') else 0),yy,q['v0']+X*(q['v1']-q['v0'])],-1);s.t[y:y+h,x:x+w]=t;s.layer[y:y+h,x:x+w]=dict(main=1,front=2,side=3)[kind]
        fs=lambda q:np.stack([(K[...,0]-q['u0'])/(q['u1']-q['u0'])*q['rect'][2],(q['y1']-K[...,1])/(q['y1']-q['y0'])*q['rect'][3]],-1)
        solid=~s.sign[I]&~names[I];lay(s.main,fs(s.main),K[...,2],solid&(K[...,2].max(1)>lo-.05)&(K[...,2].max(1)<hi+.6)&(np.abs(s.N[:,2])>.05),'main',lo-.05)
        for q in s.front:lay(q,fs(q),K[...,2],flat&(K[...,2].max(1)>q['v0']) if q.get('back') else solid&inp&(K[...,2].max(1)>q['v0']-.12)&(K[...,2].min(1)<q['v1']+.35)&(np.abs(s.N[:,2])>.05),'front',q['v0']-.02 if q.get('back') else -1e30)
        for q in s.side:lay(q,np.stack([a*b for a,b in zip([(K[...,2]-q['v0'])/(q['v1']-q['v0']),(q['y1']-K[...,1])/(q['y1']-q['y0'])][::-1 if q.get('turn') else 1],q['rect'][2:])],-1),(-q['sign']*(K[...,0]-q['at']-q.get('lean',0)*(K[...,2]-q['v0']))).astype(np.float32)*(1 if q.get('wall') else 0),(solid&reach&(s.N[:,0]*q['sign']>.6)&(np.abs(c[:,0]-q['at']-q.get('lean',0)*(c[:,2]-q['v0']))<.45) if q.get('wall') else sd&(np.sign(s.N[:,0])==q['sign'])&(np.abs(c[:,0]-q['at']-q.get('lean',0)*(c[:,2]-q['v0']))<.07)),'side')
        s.ok=s.t>=0;s.pid=np.where(s.ok,I[s.t],-1);s.nor=np.where(s.ok[...,None],s.N[s.t],0).astype(np.float32);s.paintable=s.ok&np.isin(s.pid,s.parts)
        S=np.concatenate([fs(s.main),K[...,2:]],-1);S[~(s.sign[I]&(c[:,0]>u0)&(c[:,0]<u1)&(c[:,1]<y1)&(np.abs(c[:,2]-f)<3.6))]=np.nan;_,tl=G.raster(S,uw,mh);s.let=np.zeros((H,Wd),bool);s.let[:mh]=cv2.dilate((tl>=0).astype(np.uint8),np.ones((27,27)))>0
        s.w3=G.world(s.pt[...,0],s.pt[...,1],s.pt[...,2],s.fr)
        J=json.load(open(W+'/base.json'));s.shots={q['id']:q for q in J['shots']};s.colors=J.get('colors',{})
        for v in B['views']:
            if v.get('keep'):s.shots[v['id']]=v
    def rects(s):return [np.s_[q['rect'][1]:q['rect'][1]+q['rect'][3],q['rect'][0]:q['rect'][0]+q['rect'][2]] for q in [s.main]+s.front+s.side]
    def blur(s,q,sg): # every patch of the sheet by itself, so light and colour never run from one wall into its neighbour on the sheet
        o=np.zeros(q.shape,np.float32)
        for r in s.rects():o[r]=cv2.GaussianBlur(q[r].astype(np.float32),(0,0),sg)
        return o
    def blocked(s,sh,x,y): # parts of a picture that show something else in front (settings: "cover", in pixels)
        m=np.zeros(x.shape,bool)
        for a,b,c,d in sh.get('cover',[]):m|=(x>a)&(x<c)&(y>b)&(y<d)
        return m
    def near(s,q,m): # step closer until nothing is in the way
        for k in(1,.6,.42):
            if k<1:q['step']=k
            if s.seen(q,m):return True
        return False
    def seen(s,q,m): # can a passer-by look straight at this face, or is it behind glass or another part
        e=np.array(side_views(s.B,[q])[0]['eye'])[[0,2,1]];Y,V=np.meshgrid(np.linspace(q['y0'],q['y1'],10)[1:-1],np.linspace(q['v0'],q['v1'],7)[1:-1]);A,B,C=(s.K[m][:,i] for i in range(3));E,F=B-A,C-A;n=0
        for y,v in zip(Y.ravel(),V.ravel()):
            d=np.array([q['at']+q.get('lean',0)*(v-q['v0']),y,v])-e;h=np.cross(d,F);a=(E*h).sum(1);f=1/np.where(np.abs(a)<1e-9,1e-9,a);o=e-A;u=f*(o*h).sum(1);g=np.cross(o,E);w=f*(d*g).sum(1);t=f*(F*g).sum(1);n+=not((u>=0)&(w>=0)&(u+w<=1)&(t>.02)&(t<.985)).any()
        return n>Y.size*.5
    def views(s,kind,ids=None):
        """kind(id) gives the picture of a camera. Yields it laid on the building, with its weight per texel."""
        for v in s.vlist():
            n=v['id']
            if ids and n not in ids:continue
            f=kind(n)
            if not f or not os.path.exists(f) or n not in s.shots:continue
            sh=s.shots[n];im=rd(f);Hh,Ww=896,1344;im=cv2.resize(im,(Ww,Hh),interpolation=cv2.INTER_CUBIC) if im.shape[:2]!=(Hh,Ww) else im
            zf=f'/tmp/z_{s.B["id"]}_{n}_{int(os.path.getmtime(s.W0+"/geo.bin"))}.npz'
            if not os.path.exists(zf):z,t=G.raster(G.project(s.Q,sh['view']),Ww,Hh);np.savez(zf,z=z,t=t)
            D=np.load(zf);zb,ib=D['z'],np.where(D['t']>=0,s.I[D['t']],-1)
            if '/klein/' in f or 'klein_' in f: # small smooth offsets between the game's picture and Klein's
                g=lambda q:cv2.GaussianBlur(cv2.cvtColor(q.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2GRAY),(0,0),1.2);cl=cv2.createCLAHE(3,(12,12));O=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);O.setVariationalRefinementAlpha(60.);a=rd(s.game(n));a=cv2.resize(a,(Ww,Hh))
                fl=cv2.GaussianBlur(np.clip(O.calc(cl.apply(g(a)),cl.apply(g(im)),None),-4,4),(0,0),14);X,Y=np.meshgrid(np.arange(Ww,dtype=np.float32),np.arange(Hh,dtype=np.float32));im=cv2.remap(im,X+fl[...,0],Y+fl[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
            q=G.project(s.w3,sh['view'],Ww,Hh);x,y,z=q[...,0],q[...,1],q[...,2]
            with np.errstate(invalid='ignore'):ins=(x>4)&(x<Ww-4)&(y>4)&(y<Hh-4)&s.ok
            mx=np.where(ins,x-.5,0).astype(np.float32);my=np.where(ins,y-.5,0).astype(np.float32);vis=ins&(np.abs(cv2.remap(zb,mx,my,0)-np.where(ins,z,0))<.10)
            vis&=np.where(ins,z,0)-cv2.remap(cv2.erode(zb,np.ones((9,9))),mx,my,0)<.6;far_=cv2.dilate(np.minimum(zb,200).astype(np.float32),np.ones((7,7)));vis&=cv2.remap(far_,mx,my,0)-np.where(ins,z,0)<1.6;sg=cv2.dilate(np.isin(ib,np.where(s.sign)[0]).astype(np.float32),np.ones((13,13)));vis&=cv2.remap(sg,mx,my,0)<.5;same=(cv2.erode((ib+1).astype(np.float32),np.ones((3,3)))==cv2.dilate((ib+1).astype(np.float32),np.ones((3,3)))).astype(np.float32);inner=cv2.remap(same,mx,my,0)
            eye=np.array([sh['eye'][0],sh['eye'][2],sh['eye'][1]],np.float32);d=s.pt-eye;dist=np.linalg.norm(d,axis=-1);cosv=np.abs((d*s.nor).sum(-1))/np.maximum(dist,.1);focal=896/2/np.tan(np.radians(sh['fov']/2));dens=cosv/np.maximum(dist,.1)*focal/s.D
            w=np.where(vis,np.clip(dens,0,1.15)**4*np.clip((cosv-.12)/.3,0,1)*(.03+.97*inner),0).astype(np.float32);ex=np.minimum(np.minimum(x,Ww-x),np.minimum(y,Hh-y));w=np.where(s.blocked(sh,x,y),0,w);w*=np.where(ins,np.clip(ex/70,0,1),0) # fade out toward the picture's edge, so no border shows
            mk=f'{s.W0}/mask/{n}.png'
            if '/klein/' in f and os.path.exists(mk):w*=1-.97*cv2.remap(cv2.GaussianBlur(cv2.resize(cv2.imread(mk,0),(Ww,Hh)).astype(np.float32)/255,(0,0),4),mx,my,1) # what the check marked and could not be mended: any other view goes first
            w=cv2.GaussianBlur(w,(0,0),5.)*vis;yield n,cv2.remap(lin(im).astype(np.float32),mx,my,1),w
    def vlist(s):return s.B['views']+side_views(s.B,s.side)
    def kept(s,n):return any(v['id']==n and v.get('keep') for v in s.B['views']) # a picture stored with the settings counts only while its view says so
    def game(s,n):
        k=f"{os.path.dirname(s.bp)}/{s.B['id']}/game_{n}.png";return k if s.kept(n) and os.path.exists(k) else f'{s.W0}/base/{n}.png'
    def klein(s,n):
        k=f"{os.path.dirname(s.bp)}/{s.B['id']}/klein_{n}.png";return k if s.kept(n) and os.path.exists(k) else f'{s.W0}/klein/{n}.png'
    def collect(s,kind,ids=None):
        if kind!=s.klein:return s.gather(kind,ids)
        import hashlib;use=sorted(v['id'] for v in s.vlist() if (not ids or v['id'] in ids) and os.path.exists(s.klein(v['id'])));k=hashlib.sha1(json.dumps([[n,int(os.path.getmtime(s.klein(n)))] for n in use]+[int(os.path.getmtime(s.W0+'/geo.bin')),int(os.path.getmtime(__file__)),s.H,s.W]).encode()).hexdigest()[:16];f=f'{s.W0}/cache/{k}.npz'
        if os.path.exists(f):d=np.load(f);return d['a'].astype(np.float32),d['g'],d['c']
        a,g,c=s.gather(kind,ids);os.makedirs(s.W0+'/cache',exist_ok=True);np.savez(f,a=a.astype(np.float16),g=g,c=c);return a,g,c
    def gather(s,kind,ids=None):
        a=np.zeros((s.H,s.W,3),np.float32);w=np.zeros((s.H,s.W),np.float32);c=np.zeros((s.H,s.W),np.uint8);first={v['id'] for v in s.B['views'] if v.get('first')};late=[]
        for n,im,q in s.views(kind,ids):
            if kind==s.klein and n not in first:late.append((n,im,q));continue
            a+=im*q[...,None];w+=q;c+=q>1e-4
        if late: # later Klein pictures are brought to the colour of the first ones, material by material, where both show the same spot
            R=a/np.maximum(w,1e-9)[...,None];g=w>.02
            for n,im,q in late:
                for i in s.parts+[int(j) for j in np.where(s.glass)[0]]:
                    m=s.pid==i;o=m&g&(q>.02)&~s.let
                    if o.sum()<800:continue
                    im[m]*=np.clip(R[o].mean(0)/np.maximum(im[o].mean(0),1e-4),.55,1.8)
                    if s.glass[i] or lum(R[o]).mean()<.1:continue
                    k=(m&(q>1e-3)).astype(np.float32);bl=s.blur(im*k[...,None],.22*s.D)/np.maximum(s.blur(k,.22*s.D),1e-3)[...,None];ch=bl/np.maximum(lum(bl),1e-4)[...,None];t=R[o].mean(0);t=t/lum(t);v_=k>0;im[v_]*=np.clip(t/np.maximum(ch[v_],1e-3),.6,1.6)**.9 # no coloured patches: bricks differ from each other, the wall as a whole does not
                a+=im*q[...,None];w+=q;c+=q>1e-4
        return a/np.maximum(w,1e-9)[...,None],w>1e-6,c
GLOWS=re.compile('glow|dining|interior|panorama|lamp|neon|screen',re.I);MAPPED=re.compile('brick|stone|concrete|wood|tile|plaster|stucco|gold',re.I)
def known(w,i): # the colour a part has in the game: its own, times its corners', times its picture's. None if it has a picture that could not be read
    p=w.P[i];m=w.I==i
    if 'map' in p: # each part names its own picture
        t=w.colors.get(p['map']) if p['map'] else [1,1,1]
        return None if t is None else np.array(p['color'])*np.average(w.C[m],axis=0,weights=w.A[m]+1e-9)*np.array(t)
    k=p['name']+'|'+p['mat'];t=w.colors.get(k) # older surveys: by name, and several parts can have the same one
    if t is not None and sum(q['name']+'|'+q['mat']==k for q in w.P)>1:return None
    a=np.array(p['color'])*np.average(w.C[m],axis=0,weights=w.A[m]+1e-9)*np.array(t or [1,1,1])
    if t is None and (k in w.colors or MAPPED.search(p['key']) or lum(a)>.3 and np.ptp(a)<.09):return None # white and no picture known: more likely a picture that was missed
    return a
def light(w): # how bright a surface of colour 1 comes out in the photographs of the bare building
    if not hasattr(w,'seen_'):
        KG,g,_=w.collect(w.game,[v['id'] for v in w.B['views'] if v['fov']>=50]);w.seen_={};L=[]
        for i in np.unique(w.pid[w.paintable]):
            m=(w.pid==i)&g&~w.let&(w.layer==1)
            if m.sum()<1500:continue
            w.seen_[i]=KG[m].mean(0);a=known(w,i)
            if a is not None and lum(a)>.012 and not GLOWS.search(w.P[i]['key']):L.append((float(lum(w.seen_[i])/lum(a)),float(m.sum())))
        w.light_=float(middle(np.array([q[0] for q in L]),np.array([q[1] for q in L]))) if L else None
    return w.light_
def albedo(w,i): # never white for want of knowing: a part whose picture could not be read gets its colour from the photographs
    a=known(w,i)
    if a is not None:return a
    l=light(w);w.guessed=getattr(w,'guessed',{})
    a=np.clip(w.seen_[i]/l,.015,.7) if l and i in w.seen_ else np.array([.3,.26,.22]);w.guessed[w.P[i]['key']]=a.round(3).tolist();return a
def build(bp,W):Wall.bp=bp;return Wall(bp,W)
def finish(w,out,KL,good,tint,report):
    """Klein's colours to surface colours: one brightness per material, so light and shade stay the game's job."""
    P=w.P;pa=w.paintable;img=KL.copy()
    for i in np.unique(w.pid[pa]):
        m=(w.pid==i)&good&~w.let
        if m.sum()<150:continue
        p=P[i];a=albedo(w,i);l=float(lum(KL[m]).mean());bright_=l>.25 and 'glass' not in p['name'].lower();aim=float(np.clip(max(lum(a)*(.9 if bright_ else 1.06),min(l*.62,.08)),.02,.46));tn=np.array(tint.get(f"{p['key']}#{i}",[1,1,1]));tn=tn*min(1,.09/max(aim*float(lum(tn)),1e-4)) if l<.09 else tn;k=aim/l*tn;img[w.pid==i]*=k;report.setdefault('materials',{})[p['key']]=dict(klein=round(l,3),surface=round(aim,3))
    for i in np.unique(w.pid[pa]):
        c=w.contrast.get(f"{P[i]['key']}#{i}",1.);m=(w.pid==i)&good
        if c<=1.01 or m.sum()<400:continue
        k=m.astype(np.float32);l=lum(img);b=w.blur(l*k,.1*w.D)/np.maximum(w.blur(k,.1*w.D),1e-3);img[m]*=np.clip((l[m]/np.maximum(b[m],1e-4)),.15,4)[...,None]**(c-1)
    if w.chroma is not None:img*=w.chroma
    fm=pa&good&(w.layer==1)&(w.pid==w.wall)
    if fm.sum()>4000: # a wall around the corner is the same brick: its paint stays near the front's, however dark the light there is
        t=float(lum(img[fm]).mean())
        for r in w.side:
            x,y,a,b=r['rect'];I=np.s_[y:y+b,x:x+a];m=(pa&good)[I]&np.array(['brick' in P[i]['key'].lower() or i==w.wall for i in range(len(P))])[w.pid[I]]
            if m.sum()>800:l=float(lum(img[I][m]).mean());img[I]=np.where(m[...,None],img[I]*np.clip(np.clip(l,.7*t,1.25*t)/max(l,1e-4),.05,3),img[I]);report.setdefault('sides',[]).append([round(l,3),round(t,3)])
    top=img.max(-1);img*=np.minimum(1,.80/np.maximum(top,1e-6))[...,None]
    need=pa&~good;fill=0
    for r in w.side: # side faces: even light, and gaps closed only from the same face, moved along its height
        x,y,a,b=r['rect'];I=np.s_[y:y+b,x:x+a];ax=1 if r.get('turn') else 0;n=need[I];im=img[I];ok=good[I]&pa[I];pid=w.pid[I]
        for i in np.unique(pid[ok]):
            m=ok&(pid==i);k=m.astype(np.float32);bl=cv2.GaussianBlur(lum(im)*k,(0,0),.35*w.D)/np.maximum(cv2.GaussianBlur(k,(0,0),.35*w.D),1e-3);im[m]*=np.clip(lum(im[m]).mean()/np.maximum(bl[m],1e-4),.4,2.5)[...,None]
        ok=ok.copy();st=int(round(4*.0678*w.D))
        for k in range(1,42):
            for g in(-1,1):
                if not n.any():break
                src=np.roll(ok,g*k*st,ax);l=[slice(None)]*2;l[ax]=slice(0,k*st) if g>0 else slice(-k*st,None);src[tuple(l)]=False;h=n&src&(np.roll(pid,g*k*st,ax)==pid);im[h]=np.roll(im,g*k*st,ax)[h];n&=~h;fill+=int(h.sum())
        need[I]=n;img[I]=im
    for r in w.back: # a wall behind a ledge goes on from the courses right under the ledge
        x,y,a,b=r['rect'];I=np.s_[y:y+b,x:x+a];e=w.main;X,Y=np.meshgrid(np.arange(a)+int(round((r['u0']-e['u0'])*w.D)),np.arange(b)+int(round((e['y1']-r['y1'])*w.D)));n=need[I]&(w.pid[I]==w.wall);rest=need[I]&~n;im=img[I];src=good&pa&(w.layer==1)&(w.pid==w.wall);c_=.0678*w.D
        for k in range(1,60):
            for dx in(0,.31,-.5,.9,-1.2,1.8,-2.3):
                if not n.any():break
                yy=Y+int(round(k*c_));xx=X+int(dx*w.D);q=(yy<e['rect'][3])&(xx>=0)&(xx<e['rect'][2]);yy=np.where(q,yy,0);xx=np.where(q,xx,0);h=n&q&src[yy,xx];im[h]=img[yy,xx][h];n&=~h;fill+=int(h.sum())
        need[I]=n|rest;img[I]=im
    main_=w.layer!=3;keep_=need&~main_;need&=main_;step=int(round(4*.0678*w.D))
    for i in np.unique(w.pid[need]):
        mm=w.pid==i
        for dy,dx in [(k*step*q,x) for q in(-1,1) for k in range(1,9) for x in(0,int(.31*w.D),-int(.5*w.D))]+[(0,int(q*w.D*k)) for k in(.4,.9,1.6,3) for q in(-1,1)]:
            n0=need&mm&main_
            if not n0.any():break
            h=n0&np.roll(np.roll(good&mm&main_,dy,0),dx,1);img[h]=np.roll(np.roll(img,dy,0),dx,1)[h];need&=~h;fill+=int(h.sum())
    need|=keep_;left=need
    for i in np.unique(w.pid[left]): # tiny pieces: the material's own mean
        m=(w.pid==i)&good
        if m.sum()>50:img[left&(w.pid==i)]=img[m].mean(0);need&=~(w.pid==i)
    w.tone={}
    for i in np.unique(w.pid[pa]): # paint against the game's own colour, per material: for the faces no picture shows
        m=(w.pid==i)&good&~w.let
        if m.sum()<250:continue
        p=P[i];a=albedo(w,i);w.tone[p['key']]=np.clip(img[m].mean(0)/np.maximum(a,.004),.25,4).round(3).tolist()
    report['guessed']=getattr(w,'guessed',{})
    report.update(seen=round(float((good&pa).sum()/pa.sum()),4),filled=round(fill/pa.sum(),4),left=round(float(need.sum()/pa.sum()),4))
    q=(np.clip(img,0,1)**(1/2.2)*255).astype(np.uint8);hole=((~pa)|need)&(cv2.dilate(pa.astype(np.uint8),np.ones((9,9)))>0)|w.let
    for r in w.side: # the last centimetres of a side face catch what stands behind its edge in the pictures: taken from the face itself
        x,y,a_,b_=r['rect'];n=min(11,(b_ if r.get('turn') else a_)//6);z=hole[y:y+b_,x:x+a_]
        if r.get('turn'):z[:n]=1;z[-n:]=1
        else:z[:,:n]=1;z[:,-n:]=1
    for r in [w.main]+w.front+w.side:x,y,a,b=r['rect'];q[y:y+b,x:x+a]=cv2.inpaint(q[y:y+b,x:x+a],hole[y:y+b,x:x+a].astype(np.uint8),4,cv2.INPAINT_TELEA)
    cv2.imwrite(out+'/paint.webp',cv2.cvtColor(q,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,91]);cv2.imwrite(out+'/paint-small.webp',cv2.cvtColor(cv2.resize(q,(w.W//8,w.H//8),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,88]);return q
def guide(w,out,gain,top=8.):
    H,W=w.H//8,w.W//8;e=w.main;x,y,a,b=e['rect'];n=np.where(w.ok&(w.layer==1),w.pt[...,2],np.nan);v=((n-e['v0'])/(e['v1']-e['v0']))
    lo=np.where(np.isnan(v),2,v).astype(np.float32);hi=np.where(np.isnan(v),-1,v).astype(np.float32);k=np.ones((19,19));lo=cv2.erode(lo,k)[4::8,4::8][:H,:W];hi=cv2.dilate(hi,k)[4::8,4::8][:H,:W];bad=lo>1.5;lo[bad]=1;hi[bad]=0
    m=w.paintable.astype(np.float32);g=cv2.resize(gain.astype(np.float32)*m,(W,H),interpolation=cv2.INTER_AREA)/np.maximum(cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA),1e-3)
    gm=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)>.02;d=g*gm;c=gm.astype(np.float32)
    for _ in range(6):d2=cv2.blur(d,(3,3));c2=cv2.blur(c,(3,3));d=np.where(gm,d,np.where(c2>0,d2/np.maximum(c2,1e-6),0));c=np.where(gm,1,(c2>0)*1.)
    G8=lambda q:np.clip(q*255,0,255).round().astype(np.uint8);A=np.zeros((2*H,W,3),np.uint8);A[:H]=np.stack([G8(lo),G8(hi),G8(d/top)],-1)
    # panes: every separate piece of glass leans its own way
    gl=(w.ok&w.glass[w.pid]&(w.layer==1))[4::8,4::8][:H,:W].astype(np.uint8);nc,lab=cv2.connectedComponents(gl,connectivity=4);rng=np.random.default_rng(7);code=rng.integers(20,236,nc);code[0]=128;t=code[lab].astype(np.uint8);t=np.where(gl>0,t,cv2.dilate(np.where(gl>0,t,0).astype(np.uint8),np.ones((3,3))));A[H:,:,0]=t
    cv2.imwrite(out+'/guide.png',cv2.cvtColor(A,cv2.COLOR_RGB2BGR));return nc-1
def ends(w,out): # does the same wall run on past either end, and is nothing painted there? Then the paint fades out
    e=w.main;K=w.K;c=K.mean(1);A=os.path.dirname(out.rstrip('/'));near=[]
    for n in os.listdir(A) if os.path.isdir(A) else []:
        f=f'{A}/{n}/building.json'
        if n!=w.B['id'] and os.path.exists(f):
            q=json.load(open(f))
            if max(abs(x-y) for p,r in zip(q['frame'],w.fr) for x,y in zip(p,r))<1e-6:near.append(q['main'])
    o=[]
    for x,s in((e['u0'],-1),(e['u1'],1)):
        i=(np.abs(w.N[:,2])>.7)&(w.I==w.wall)&(c[:,1]>.8);at=lambda a,b:i&((c[:,0]-x)*s>a)&((c[:,0]-x)*s<b);p,q=at(-1.5,-.02),at(.05,1.5)
        on=w.A[q].sum()>1.5 and p.any() and abs(np.average(c[q,2],weights=w.A[q])-np.average(c[p,2],weights=w.A[p]))<.35;painted=any(abs((m['u1'] if s<0 else m['u0'])-x)<.6 for m in near);o.append(1.3 if on and not painted else 0)
    return o
def write(w,out,refl,extra={}):
    r=w.B['street'];old=json.load(open(out+'/building.json')) if os.path.exists(out+'/building.json') else {};extra={'claim':3,'fade':ends(w,out),**({'hours':old['hours']} if 'hours' in old else {}),**extra};key=lambda i:w.P[i]['key'];json.dump(dict(name=w.B['name'],tone=getattr(w,'tone',{}),model='FLUX.2-klein-4B',frame=w.fr,size=[w.W,w.H],gain=8.,bare=1,main=w.main,front=w.front,side=w.side,parts=sorted({key(i) for i in w.parts}),glass=sorted({key(i) for i in np.where(w.glass)[0]}),
        reflect=dict(u=0,far=[r.get('near',r['far']),r['far']],top=r['top'],floor=r['floor'],split=r['split'],**refl),**extra),open(out+'/building.json','w'),indent=1)
if __name__=='__main__':
    bp,W,out=sys.argv[1:4];os.makedirs(out,exist_ok=True);w=build(bp,W);rep={};print('sheet',w.W,w.H,'front patches',len(w.front),'side faces',[(q['at'],q['sign'],q['v0'],q['v1'],q['y0'],q['y1']) for q in w.side]);print('parts',[w.P[i]['key'] for i in w.parts]);print('glass',[w.P[i]['key'] for i in np.where(w.glass)[0]])
    w.chroma=np.load(W+'/chroma.npy') if os.path.exists(W+'/chroma.npy') else None;w.contrast=json.load(open(W+'/contrast.json')) if os.path.exists(W+'/contrast.json') else {};KL,good,seen=w.collect(w.klein);rep['by2']=round(float((seen[w.paintable]>1).mean()),3);tint=json.load(open(W+'/tint.json')) if os.path.exists(W+'/tint.json') else {};finish(w,out,KL,good,tint,rep)
    gain=np.load(W+'/gain.npy') if os.path.exists(W+'/gain.npy') else np.zeros((w.H,w.W),np.float32);rep['panes']=guide(w,out,gain);refl=json.load(open(W+'/reflect.json'));write(w,out,refl);json.dump(rep,open(W+'/bake_report.json','w'),indent=1);print(json.dumps(rep)[:1500])
