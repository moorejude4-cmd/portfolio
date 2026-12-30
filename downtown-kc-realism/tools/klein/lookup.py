"""The game's shader (kleinPaint in gpu.js) written out in numpy: for any point on the building, which spot of the paint it takes. Used to test a projection without rendering.
Change this together with gpu.js."""
import re,numpy as np
W_=lambda x,a,b:(x>a)&(x<b)
def pick(box,guide,u,v,y,nu,nv,ny):
    """box: building.json. guide: guide.png as RGB. Returns pixel x, y on the sheet, on: takes paint, own: from a patch (0 = the main sheet, else 1 + its place in front+side), fade 0..1, body: takes the material's tone where it takes no paint"""
    e=box['main'];W,H=box['size'];front=np.abs(nv)>.6;uu=np.where(front,u,u-nu*.045);yy=np.where(front,y,y-ny*.045)
    def patch(q,a,c):
        x,t,w,h=q['rect']
        if q.get('turn'):a,c=c,a
        return np.clip(a,.5/w,1-.5/w)*w+x,np.clip(c,.5/h,1-.5/h)*h+t
    sm=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
    X,Y=patch(e,(uu-e['u0'])/(e['u1']-e['u0']),(e['y1']-yy)/(e['y1']-e['y0']));own=np.zeros(len(u),int);fade=np.ones(len(u));f=box.get('fade',[0,0])
    if f[0]:fade*=sm(0,f[0],u-e['u0'])
    if f[1]:fade*=sm(0,f[1],e['u1']-u)
    P=box['front']+box['side'];n=len(box['front'])
    def take(hit,q,a,c,i,g):
        nonlocal X,Y,own,fade
        x,t=patch(q,a,c);X=np.where(hit,x,X);Y=np.where(hit,t,Y);own=np.where(hit,i+1,own);fade=np.where(hit,g,fade)
    for i,q in enumerate(box['front']):
        if q.get('back'):continue
        hit=W_(u,q['u0']-.05,q['u1']+.05)&W_(y,q['y0']-.05,q['y1']+.05)&W_(v,q['v0']-.12,q['v1']+.35)
        g=np.ones(len(u))
        if not box.get('claim',0)>2:g=sm(0,1.2,u-q['u0'])*sm(0,1.2,q['u1']-u)
        else:
            if q['u0']<=e['u0']+.1 and f[0]:g=g*sm(0,1.2,u-q['u0'])
            if q['u1']>=e['u1']-.1 and f[1]:g=g*sm(0,1.2,q['u1']-u)
        take(hit,q,(uu-q['u0'])/(q['u1']-q['u0']),(q['y1']-yy)/(q['y1']-q['y0']),i,g)
    for i,q in enumerate(box['side']):
        k=q.get('lean',0);off=u-q['at']-(v-q['v0'])*k;facing=nu*q['sign']>.6;vv=np.where(facing,v,v-nv*.045) if q.get('wall') else v
        hit=((facing|(v>q['v0']+.3))&(np.abs(off)<.45) if q.get('wall') else facing&(np.abs(off)<.07))&W_(y,q['y0']-.02,q['y1']+.02)&W_(v,q['v0']-.02,q['v1']+.02)
        take(hit,q,(vv-q['v0'])/(q['v1']-q['v0']),(q['y1']-y)/(q['y1']-q['y0']),n+i,1.)
    G=lambda X,Y:guide[np.minimum((Y/H*(guide.shape[0]//2)).astype(int),guide.shape[0]//2-1),np.minimum((X/W*guide.shape[1]).astype(int),guide.shape[1]-1)]/255.
    ledge=G(X,Y)[:,0]*(e['v1']-e['v0'])+e['v0'];free=own==0
    for i,q in enumerate(box['front']):
        if not q.get('back'):continue
        hit=free&((np.abs(ny)<.6)|(box.get('claim',0)<=2))&(v>ledge+q['back'])&W_(u,q['u0'],q['u1'])&W_(y,q['y0'],q['y1'])&W_(v,q['v0']-.2,q['v1']+.3);take(hit,q,(uu-q['u0'])/(q['u1']-q['u0']),(q['y1']-yy)/(q['y1']-q['y0']),i,fade)
    g=G(X,Y);near=g[:,0]*(e['v1']-e['v0'])+e['v0'];far=g[:,1]*(e['v1']-e['v0'])+e['v0'];o=own>0
    on=o|(W_(u,e['u0']-.02,e['u1']+.02)&W_(y,e['y0'],e['y1']+.05)&(v>near-.3)&(v<far+.3))
    if box.get('bare'):on&=front|o|(v<near+.1)
    body=W_(u,e['u0']-.02,e['u1']+.02)&W_(y,e['y0'],e['y1']+.3)&W_(v,e['v0']+1.1,e['v1']+.6)
    return X,Y,on,own,fade,body
def report(w,box,guide,paint,n=60000,seed=1):
    """Samples every surface a passer-by can see and looks up its paint. Per part: area, share with the right paint, with somebody else's paint or an empty spot, bare, and toned."""
    import geometry as G
    rng=np.random.default_rng(seed);e=box['main'];K,I,N=w.K,w.I,w.N;c=K.mean(1);f=w.B['front'];own={w.P[i]['key'] for i in w.parts};import names;gl={w.P[i]['key'] for i in np.where(w.glass)[0]};arch={p['key'] for p in w.P if p['key'] not in gl and names.architecture(p['name']) and not names.shade.search(p['name']) and p['metal']<=.8 and not p['clear'] and not re.search('interior|panorama|dining|glow',p['name'],re.I)};ours=np.array([p['key'] in own for p in w.P])
    mask=(c[:,0]>e['u0'])&(c[:,0]<e['u1'])&(c[:,1]>.3)&(c[:,1]<e['y1'])&(c[:,2]>e['v0']-.6)&(c[:,2]<e['v1'])&np.array([p['key'] in own|arch for p in w.P])[I]&~w.sign[I]
    eyes=[np.array(w.B['views'][k]['eye'])[[0,2,1]] for k in range(len(w.B['views']))];seen=np.zeros(len(I),bool) # triangles any wide camera sees
    for v in w.B['views']:
        s=w.shots.get(v['id'])
        if s:_,t=G.raster(G.project(w.Q,s['view'],1344,896),1344,896);seen[np.unique(t[t>=0])]=1
    k=np.where(mask&seen)[0];p=w.A[k]/w.A[k].sum();T=rng.choice(k,n,p=p);a,b=rng.random((2,n));q=a+b>1;a[q],b[q]=1-a[q],1-b[q];Z=K[T,0]*(1-a-b)[:,None]+K[T,1]*a[:,None]+K[T,2]*b[:,None]
    ins=np.zeros(n,bool)
    for v in w.B['views']: # and the very point must be in sight, not only its triangle
        s=w.shots.get(v['id'])
        if not s:continue
        zb,_=G.raster(G.project(w.Q,s['view'],1344,896),1344,896);r=G.project(G.world(Z[:,0],Z[:,1],Z[:,2],w.fr),s['view'],1344,896)
        with np.errstate(invalid='ignore'):h=(r[:,0]>2)&(r[:,0]<1342)&(r[:,1]>2)&(r[:,1]<894)
        ins|=h&(np.abs(zb[np.where(h,r[:,1],0).astype(int),np.where(h,r[:,0],0).astype(int)]-np.where(h,r[:,2],-99))<.08)
    T,Z=T[ins],Z[ins];X,Y,on,o,fade,body=pick(box,guide,Z[:,0],Z[:,2],Z[:,1],N[T,0],N[T,2],N[T,1]);on=on&ours[I[T]];body=body&ours[I[T]];x=np.clip(X.astype(int),0,w.W-1);y=np.clip(Y.astype(int),0,w.H-1)
    key=[p['key'] for p in w.P];keys=np.array(key,object);pid=w.pid[y,x];near=np.zeros(len(T),bool)
    for dy in(-6,0,6): # paint next to an edge is stretched over it on purpose
        for dx in(-6,0,6):
            r=w.pid[np.clip(y+dy,0,w.H-1),np.clip(x+dx,0,w.W-1)];near|=(r>=0)&(keys[np.maximum(r,0)]==keys[I[T]])
    empty=paint[y,x].max(-1)<6;reveal=(np.abs(N[T,2])<=.6)&(o==0);S=dict(right=on&(near|reveal)&~empty,wrong=on&(~(near|reveal)|empty),bare=~on&~body,toned=~on&body);D={};area=w.A[k].sum()/n
    for i in np.unique(I[T]):
        m=I[T]==i
        if m.sum()*area>.25:D[key[i]]=dict(area=round(float(m.sum()*area),2),**{s:round(float(q[m].mean()),3) for s,q in S.items()})
    return dict(parts=D,total={s:round(float(q.mean()),3) for s,q in S.items()}),dict(T=T,Z=Z,**S)
