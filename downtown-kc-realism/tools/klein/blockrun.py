"""The order of work for a block. Everything that does not wait for something else runs at the same time."""
import cv2,glob,zlib,json,os,time,threading,shutil,subprocess,heapq,hashlib,sys
from plan import load as plan,mirrors,shot,zones,unseen,TIMES
from control import Stop
R='/v/block';G=R+'/game';T=G+'/tools/klein';OLD='/v/work';STATE=['chroma.npy','contrast.json','gain.npy','tint.json','reflect.json']
MACHINE=dict(day='a',overcast='a',golden='b',blue='b',night='b',check='c') # which machine keeps which opening
WH=dict(day='soft bright daylight',overcast='flat grey overcast daylight',golden='low warm golden hour sunlight',blue='blue hour just after sunset, street lamps and windows lit',night='night, dark sky, street lamps, signs and windows lit')
NEAR=16. # metres between two buildings on the same side whose windows look at the same piece of street
SPREAD=dict(day='a',overcast='b',golden='b',blue='b',night='c',check='c') # without the frame cost measurement: a second daytime opening shares the buildings with the first
def rd(f):return json.load(open(f))
def together(b,d): # the same direction, on one line, close: frames may have different origins
    U,V=b['frame'];X,Y=d['frame'];a=X[0]*Y[1]-X[1]*Y[0];p,q=sum(d['span'])/2-X[2],d['front']-Y[2];x,z=(Y[1]*p-X[1]*q)/a,(X[0]*q-Y[0]*p)/a;return V[0]*Y[0]+V[1]*Y[1]>.9996 and abs(V[0]*x+V[1]*z+V[2]-b['front'])<2.5 and abs(U[0]*x+U[1]*z+U[2]-sum(b['span'])/2)<=NEAR
def lenders(B): # whose reflections each wall wears: the wall in the middle of a group lends them, so that few sets are enough
    near_={i:[j for j in range(len(B)) if j==i or together(B[j],B[i])] for i in range(len(B))};left=dict.fromkeys(range(len(B)));o={}
    while left:
        i=next(iter(left));d=max((j for j in near_[i] if j in left),key=lambda j:(sum(q in left for q in near_[j]),-j))
        for q in near_[d]:
            if q in left:o[q]=d;left.pop(q)
    return dict(sorted(o.items()))
class Skip(Exception):pass # a gate found a mistake: this building stops before more is spent on it, the others go on
class Building:
    def __init__(s,id):
        s.id=id;s.skip='';s.W=f'{R}/work/{id}';s.BP=f'{T}/buildings/{id}.json';s.OUT=f'{G}/assets/klein/{id}';os.makedirs(s.W,exist_ok=True);os.makedirs(s.OUT,exist_ok=True);B=s.B=plan(s.BP);s.M=mirrors(B);s.Z=zones(B);s.hour=B.get('light','day');s.even=[dict(do='sunless')]
        s.keep=dict(do='clear',zone={**s.Z['clear'],'hide':B['hide']},keep=B.get('keep','^$'));s.wide=[v for v in B['views'] if v['fov']>=50];s.donor=None;s.base=threading.Event();s.painted=threading.Event();s.done=threading.Event();s.lit=threading.Event();s.glass={t:threading.Event() for t in TIMES};s.seen={t:threading.Event() for t in TIMES}
    def sig(s): # what a bare picture depends on besides its camera
        z=0
        for f in(T+'/camera.py',G+'/game.js',G+'/assets/businesses.json'):z=zlib.crc32(open(f,'rb').read(),z) if os.path.exists(f) else z
        return str(zlib.crc32(json.dumps([s.B['hide'],s.B.get('keep'),s.B['frame'],s.hour]).encode(),z))
    def fresh(s): # pictures of the bare building from an earlier run count only if nothing they depend on has changed
        f=s.W+'/pictures.sig';ok=os.path.exists(f) and open(f).read()==s.sig();open(f,'w').write(s.sig());return ok
    def rev(s):return zlib.crc32(b''.join(open(f'{s.OUT}/{n}','rb').read() for n in('building.json','guide.png','paint.webp')))%1000000+1 # the paint's own number
    def paint(s,hour):d=s.donor or s;return {**{f'{s.id}/{n}':open(f'{s.OUT}/{n}','rb').read() for n in('building.json','guide.png','paint.webp')},f'{d.id}/reflect-{hour}.webp':open(f'{d.OUT}/reflect-{hour}.webp','rb').read()}
def run(ctl,ids,reuse,verify,Cams,Painter,spent,price,cost_=True):
    if not cost_:MACHINE.update(SPREAD) # no frame cost to measure: the third machine takes openings too
    trial=ctl.L.get('trial') # a try-out of everything after Klein with pictures that exist: these hours only
    os.environ.pop('KC_FRESH',None)
    if not reuse:os.environ['KC_FRESH']='1' # also for every short job started from here
    T0=time.time();T1=ctl.L['started'];L=[];say_=threading.Lock();stop=threading.Event();errors=[];CORE,GIB,A10=price;until=ctl.L['deadline'];shutil.copytree(T,'/tmp/tools',dirs_exist_ok=True)
    for i in ids: # a free spot for the reflection cameras; street pictures from a blocked one are made again
        W_=f'{R}/work/{i}'
        if any(os.path.exists(f'{W_}/{n}.bin') for n in('survey','geo')):
            q=subprocess.run([sys.executable,'place.py',f'{T}/buildings/{i}.json',W_],cwd='/tmp/tools',capture_output=True,text=True);print('place',i,q.stdout[-400:],q.stderr[-300:],flush=True)
            for r in (rd(W_+'/place.json')['moved'] if q.returncode==0 and not os.path.exists(W_+'/moved.done') else []):
                for t in TIMES:
                    for a in range(3):
                        for f in(f'{W_}/{t}/m{r}{a}.png',f'{W_}/klein/m_{t}_m{r}{a}.png'):
                            if os.path.exists(f):os.remove(f)
            open(W_+'/moved.done','w').close()
    X=[Building(i) for i in ids];Wb=ctl.W
    same_={b.id:b.fresh() for b in X}
    def kept(b,name,steps): # every picture of this job exists already, from the same camera and not blank
        f=f'{b.W}/{name}.json'
        if not same_[b.id] or not os.path.exists(f):return False
        h={q['id']+q.get('tag',''):q for q in rd(f)['shots']}
        for s in steps:
            if s['do']=='export' and not os.path.exists(s['file']+'.bin'):return False
            if s['do'] in('shot','play'):
                q=h.get(s['id']+s.get('tag',''))
                if not q or not os.path.exists(s['file']) or os.path.getsize(s['file'])<40000 or any(json.dumps(q.get(k))!=json.dumps(s.get(k)) for k in('eye','look','fov','at','yaw','pitch')):return False
        return True
    saved=[0.]
    def log(x):
        with say_:l=f'{time.time()-T1:6.0f} s  {x}';print(l,flush=True);L.append(l);open(Wb+'/log.txt','a').write(l+'\n')
        if time.time()-saved[0]>25:
            saved[0]=time.time()
            try:ctl.commit()
            except Exception:pass
    f=G+'/assets/klein/buildings.json';others=[q for q in (rd(f) if os.path.exists(f) else []) if q not in ids];QUERY='&klein='+(','.join(others) or 'off')+f'&kleinspare={len(ids)+4}'
    for k,b in enumerate(X):b.key='check' if k%2 and not cost_ and b.hour=='day' else b.hour
    for k,d in lenders([b.B for b in X]).items(): # neighbours on the same side whose windows see the same street share one set of reflections
        if d!=k:X[k].donor=X[d];log(f'{X[k].id} shares the reflections of {X[d].id}')
    has={k:{} for k in MACHINE} # which paint each opening wears
    def stage(key,name,fn,kind):
        if stop.is_set():raise Stop('another part of the block stopped')
        o=ctl.stage(key,kind,0.,fn,log)
        if o:log(f"{name}: {round(o['sec'])} s of work, {round(o.get('waiting',0))} s waiting"+(' | '+o['say'] if o.get('say') else ''))
        return o
    skipped=[]
    def soft(*a): # a check or a measurement: if it keeps failing the block goes on without it, and the report says so
        try:return stage(*a)
        except Stop as e:
            if ctl.over or stop.is_set() or 'limit' in str(e) or 'deadline' in str(e):raise
            skipped.append(a[1]);log(f'SKIPPED after retries: {a[1]}: {e}'[:400])
    def short(cmd,env=None):
        t=time.time();r=subprocess.run(cmd,shell=True,cwd='/tmp/tools',capture_output=True,text=True,env={**os.environ,**(env or {})},timeout=max(1,until-t));return dict(ok=r.returncode==0,sec=round(time.time()-t,1),out=(r.stdout+r.stderr)[-3000:])
    def cam(key,b,name,steps,wear=()): # one job in one of the open games. wear: buildings whose newest paint it needs
        if not wear and kept(b,name,steps):return dict(ok=True,sec=0,out='',say='earlier pictures are still valid, kept')
        hour='day' if key=='check' else key;rev={w.id:w.rev() for w in wear};new=[w for w in wear if has[key].get(w.id)!=rev[w.id]];A={};S=list(steps)
        for w in new:A.update(w.paint(hour))
        r=ctl.remote(Cams(name=MACHINE[key]).shoot,key,hour,QUERY,dict(frame=b.B['frame'],out=f'{b.W}/{name}.json',steps=S,wear=rev,bare=not wear),A,until)
        if r.get('boot'):
            with ctl.lock:ctl.L.setdefault('openings',{})[f"{MACHINE[key]} {r['boot']}"]=r['opened'] # survives a restart
        if not r['ok']:has[key].clear();return r
        for w in new:has[key][w.id]=rev[w.id]
        for f,d in r.pop('files').items():os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'wb').write(d)
        want=[s['file'] for s in steps if s['do'] in('shot','play')];m=[os.path.relpath(f,b.W) for f in want if not os.path.exists(f)]
        if m:return {**r,'ok':False,'out':'pictures missing: '+', '.join(m)}
        J=rd(f'{b.W}/{name}.json');r['say']=f"{len(want)} pictures"+(', paint put on: '+', '.join(f"{q['id']} {q['sec']} s" for q in J['attached']) if J.get('attached') else '')+(f", errors {J['errors']}" if J['errors'] else '');return r
    # the card: one queue, the building's own pictures first, then the hour that is needed next
    H=[];C=threading.Condition();n_=[0];card=dict(calls=0,pictures=0,sec=0.,last=T0)
    def ask(J,rank):
        J=[j for j in J if not os.path.exists(j['out'])];E=[]
        with C:
            for j in J:n_[0]+=1;e=threading.Event();E.append(e);heapq.heappush(H,(rank,n_[0],j,e))
            C.notify_all()
        for e in E:
            while not e.wait(2):
                if stop.is_set():raise Stop('another part of the block stopped')
                ctl.left()
        return len(J)
    def hand():
        while True:
            with C:
                while not H:
                    if stop.is_set():return
                    C.wait(1)
                top=H[0][0];q=[]
                while H and H[0][0]==top and len(q)<3:q.append(heapq.heappop(H))
            try:
                for go in range(3):
                    try:r=ctl.remote(Painter().paint,[dict(src=[open(f,'rb').read() for f in j['src']],prompt=j['prompt'],seed=j['seed'],**{k:j[k] for k in('w','h') if k in j}) for _,_,j,_ in q]);break
                    except Stop:raise
                    except Exception as e:
                        log(f'!! Klein, try {go+1}: {e!r}'[:300])
                        if go==2:raise
                for (_,_,j,e),(b,t) in zip(q,r['pictures']):
                    os.makedirs(os.path.dirname(j['out']),exist_ok=True);open(j['out'],'wb').write(b);card['pictures']+=1;card['sec']+=t
                    with say_:open(os.path.dirname(os.path.dirname(j['out']))+'/klein_log.jsonl','a').write(json.dumps(dict(name=os.path.basename(j['out']),seed=j['seed'],prompt=j['prompt'],sec=t,model='FLUX.2-klein-4B',sha256=hashlib.sha256(b).hexdigest()))+'\n')
                    e.set()
                card['calls']+=1;card['last']=time.time()
            except BaseException as e:errors.append(e);stop.set();return
    def street(b,t): # what the windows look at
        if b.donor:b.donor.glass[t].wait();b.glass[t].set();return
        def go():
            s=time.time();n=ask([dict(out=f'{b.W}/klein/m_{t}_{m["id"]}.png',src=[f'{b.W}/{t}/{m["id"]}.png'],prompt=f"Turn this video game render into a real photograph of the same city street seen from a building, {WH[t]}. Keep the exact camera angle and composition: every building, window, tree, canopy, lamp and parked car stays in the same position and size. Real trees with natural leaves, real brick and stone, real sky, true to life color, sharp detail. No people, no moving cars, no text changes, no new objects.",seed=b.B['seed'],w=1008,h=672) for m in b.M],1 if t==b.hour else 2);return dict(ok=True,sec=round(time.time()-s,1),out='',say=f'{n} painted')
        stage(f'streetklein:{b.id}:{t}',f'{b.id}, Klein, street, {t}',go,'gpu');b.glass[t].set()
    def wall(b): # same rounds and the same check as run.py
        B=b.B;W=b.W;sd=rd(W+'/sides.json');an=B['anchor'];name=lambda y:f" and the sign lettering {B['sign']}" if B.get('sign') and y else ''
        def look(c):
            if B.get('look'):return B['look']
            l=['Real old red brick wall with individually varied bricks from orange red to dark burgundy, clearly visible pale mortar joints, slight soot and water stains under the sills']+['real weathered limestone band with rain streaks']*c['stone']+['real black painted metal storefront with dust and small scuffs']*c['sign']+[f"real window glass with soft reflections of trees and sky{' over the warm interior' if c['sign'] else ''}"]
            return ', '.join(l)+'.'+('' if c['stone'] or c['sign'] else ' The brick is plain and unbroken between the windows and down to the ground: no stone band, no door, no ledge, no panels.')
        same=lambda c:f"Keep the exact camera angle and composition. Keep every window, window bar, sill{', door, stone band, storefront frame' if c['sign'] else ''}, brick course{name(c['sign'])} in exactly the same position, size and shape. {look(c)} Soft natural daylight, neutral color, sharp detail everywhere. No people, no cars, no new objects."
        V=[v['id'] for v in B['views'] if not v.get('keep') and not v.get('from')];first=[v['id'] for v in B['views'] if v.get('first')];rounds=[[n for n in V if n==an],[n for n in V if n in first and n!=an],[n for n in V if n not in first]+[v['id'] for v in sd]];good=lambda n:f'{b.id}/{n}' in ctl.L['checked'] and os.path.exists(f'{W}/klein/{n}.png');tag=f"attempt {len(ctl.L['attempts'])}"
        have=[n for n in V+[v['id'] for v in sd] if os.path.exists(f'{W}/klein/{n}.png') and not good(n)]
        if have: # pictures from an earlier run: kept if the photograph is still the same and the check finds nothing made up
            stage(f'klein:{b.id}:stale {tag}',f'{b.id}, earlier pictures compared with the new photographs',lambda:short(f'python mend.py {b.BP} {W} stale'),'small');z_=rd(W+'/stale.json')['stale'];log(f"{b.id}: {len(have)-len(z_)} earlier pictures still valid, {len(z_)} out of date {z_}")
            if an in z_ and len(have)>len(z_): # the middle view sets the look, all others follow it
                for n in have:
                    if n not in z_ and os.path.exists(f'{W}/klein/{n}.png'):shutil.move(f'{W}/klein/{n}.png',f'{W}/klein/old/{n}.png')
            left_=[n for n in have if os.path.exists(f'{W}/klein/{n}.png')]
            if left_:
                def again_():
                    r=short(f"python guard.py {b.BP} {W} {','.join(left_)}")
                    if r['ok']:
                        with ctl.lock:ctl.L['checked']+=[f'{b.id}/{n}' for n in left_ if n not in rd(W+'/guard.json')['bad']]
                    return r
                stage(f'klein:{b.id}:check earlier {tag}',f'{b.id}, earlier pictures checked',again_,'small')
        for k,group in enumerate(rounds):
            for go in range(3):
                group=[n for n in group if not good(n)]
                if not group:break
                N=','.join(group);c={};z=f'{N} try {go+1} {tag}'
                if k:stage(f'klein:{b.id}:lay {z}',f'{b.id}, existing paint laid into {N}',lambda:short(f'python carry.py {b.BP} {W} {N}'),'small');c=rd(W+'/carry.json')
                far=[n for n in group if k and c[n]['covered']<.1]
                if far and len(far)<len(group):rounds.append(far);group=[n for n in group if n not in far];N=','.join(group);z=f'{N} try {go+1} {tag}'
                J=[dict(out=f'{W}/klein/{n}.png',src=[f'{W}/base/{n}.png']+([f'{W}/carry/{n}.png'] if k else []),seed=B['seed']+go,prompt=f"Turn this video game render into a real photograph of the same building, a {B['kind']}. "+same(dict(stone=1,sign=1)) if not k else f"Image 1 is a video game render of a {B['kind']}. Image 2 is the same view with a real photograph already laid over most of the building. Turn the whole view into that one real photograph, continuing the same brick color, mortar, stone, metal and glass over the parts that are still a render. "+same(c[n])+" No additional signs or storefronts.") for n in group]
                def go_():s=time.time();ask(J,0);return dict(ok=True,sec=round(time.time()-s,1),out='')
                stage(f'klein:{b.id}:paint {z}',f'{b.id}, Klein: {N}',go_,'gpu')
                def look_():
                    r=short(f'python guard.py {b.BP} {W} {N}')
                    if r['ok']:
                        with ctl.lock:ctl.L['checked']+=[f'{b.id}/{n}' for n in group if n not in rd(W+'/guard.json')['bad']]
                    return r
                stage(f'klein:{b.id}:check {z}',f'{b.id}, checked for made up parts: {N}',look_,'small')
            miss=[n for n in group if not good(n)]
            if miss and not k:raise Stop(b.id+': no usable middle view')
            if miss:log(f'{b.id}, LEFT OUT, no usable picture after three tries: '+', '.join(miss))
            for go in range(2): # spots that Klein changed are painted again, only they, before other views continue from this picture
                mk=lambda n:cv2.imread(f'{W}/mask/{n}.png',0);share={n:(mk(n)>127).mean() for n in list(rounds[k]) if good(n) and mk(n) is not None};fix=[n for n,v in share.items() if v>.0012 and (not go or v<.7*before.get(n,9))];before=share # no second round where the first did not help
                if not fix:break
                N=','.join(fix);z=f'{N} try {go+1} {tag}';stage(f'klein:{b.id}:lay out {z}',f'{b.id}, game laid into the changed spots of {N}',lambda:short(f'python mend.py {b.BP} {W} lay {N}'),'small')
                for n in fix:
                    if os.path.exists(f'{W}/mend/{n}.new.png'):os.remove(f'{W}/mend/{n}.new.png')
                J=[dict(out=f'{W}/mend/{n}.new.png',src=[f'{W}/base/{n}.png',f'{W}/mend/{n}.png'],seed=B['seed']+20+go,prompt=f"Image 1 is a video game render of a {B['kind']}. Image 2 is a real photograph of it in which some spots still show the render. Turn those spots into the photograph too, exactly the shapes of image 1: nothing added, no brackets, no pillars, no awnings, no signs. "+same(dict(stone=1,sign=1))) for n in fix]
                def mend_():s=time.time();ask(J,0);return dict(ok=True,sec=round(time.time()-s,1),out='')
                stage(f'klein:{b.id}:mend {z}',f'{b.id}, Klein mends spots in {N}',mend_,'gpu')
                def join_():
                    r=short(f'python mend.py {b.BP} {W} join {N} && python guard.py {b.BP} {W} {N}')
                    if r['ok']:
                        for n in rd(W+'/guard.json')['bad']: # worse than before: the picture as it was
                            if os.path.exists(f'{W}/klein/{n}.before.png'):shutil.copy(f'{W}/klein/{n}.before.png',f'{W}/klein/{n}.png')
                        r['say']='spots left '+json.dumps(rd(W+'/guard.json')['spots'])
                    return r
                stage(f'klein:{b.id}:join {z}',f'{b.id}, mended spots put in and checked: {N}',join_,'small')
            for n in rounds[k]:
                if good(n):os.makedirs(W+'/base_used',exist_ok=True);shutil.copy(f'{W}/base/{n}.png',f'{W}/base_used/{n}.png')
        b.painted.set()
        lend(b)
    def lend(b): # pictures of the strip that belong to a neighbour and show this wall too. Its own are finished, so two neighbours never wait for each other
        for v in b.B['views']:
            if not v.get('from') or v.get('keep') or os.path.exists(f'{b.W}/klein/{v["id"]}.png'):continue
            o=next((x for x in X if x.id==v['from']),None);n=v['id']
            while o and not o.painted.wait(1):
                if stop.is_set():raise Stop('another part of the block stopped')
            src=f'{R}/work/{v["from"]}'
            if os.path.exists(f'{src}/klein/{n}.png') and (not o or f'{v["from"]}/{n}' in ctl.L['checked']):
                os.makedirs(b.W+'/klein',exist_ok=True);os.makedirs(b.W+'/base_used',exist_ok=True);shutil.copy(f'{src}/klein/{n}.png',f'{b.W}/klein/{n}.png');shutil.copy(f'{b.W}/base/{n}.png',f'{b.W}/base_used/{n}.png')
                h=hashlib.sha256(open(f'{src}/klein/{n}.png','rb').read()).hexdigest() # made once, on record in both places
                for l in open(src+'/klein_log.jsonl') if os.path.exists(src+'/klein_log.jsonl') else []:
                    if json.loads(l)['sha256']==h:open(b.W+'/klein_log.jsonl','a').write(l);break
                with ctl.lock:ctl.L['checked'].append(f'{b.id}/{n}')
                log(f'{b.id}: {n} comes from {v["from"]}')
    def step(b,key,after,name,fn,needs=()):
        def go():
            m=[os.path.relpath(f,b.W) for f in needs if not os.path.exists(f)]
            if m:return dict(ok=False,sec=0,out='input missing: '+', '.join(m))
            if after:back(b,after)
            r=fn()
            if r['ok']:keep(b,key)
            return r
        stage(f'{key}:{b.id}',f'{b.id}, {name}',go,'small')
    def keep(b,key):
        d=f'{b.W}/saved/{key}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
        for f in STATE:
            if os.path.exists(f'{b.W}/{f}'):shutil.copy2(f'{b.W}/{f}',d)
        shutil.copytree(b.OUT,d+'/out')
    def back(b,key):
        d=f'{b.W}/saved/{key}'
        for f in STATE:
            if os.path.exists(f'{b.W}/{f}'):os.remove(f'{b.W}/{f}')
            if os.path.exists(f'{d}/{f}'):shutil.copy2(f'{d}/{f}',b.W)
        shutil.copytree(d+'/out',b.OUT,dirs_exist_ok=True)
    def mirror(b,fresh):q=b.donor or b;return f"{'' if fresh else 'KEEP=1 '}python mirror.py {q.BP} {q.W} {q.OUT} {b.W} {b.BP}"
    def gate(b,which):
        r=stage(f'gate:{b.id}:{which}',f'{b.id}, gate, {which}',lambda:{**(q:=short(f'python gate.py {which} {b.BP} {b.W} {b.OUT}')),'ok':os.path.exists(f'{b.W}/gate_{which}.json'),'say':q['out'].strip()[-300:]},'small');g=rd(f'{b.W}/gate_{which}.json')
        if not g['passed']:raise Skip(f"{which}: "+' | '.join(g['problems']))
    def building(b):
        try:building_(b)
        except Skip as e:b.skip=str(e);log(f'LEFT OUT, {b.id}: {e}'[:600]);b.base.set();b.painted.set();b.done.set();b.lit.set()
    def building_(b):
        B,W=b.B,b.W;h=b.hour
        if reuse: # the pictures Klein made before, seen from the same camera places
            old=f'{OLD}/{b.id}'
            if not os.path.isdir(W+'/klein'):shutil.copytree(old+'/klein',W+'/klein')
            for f in('sides.json','carry.json'):shutil.copy2(f'{old}/{f}',W)
            V=[{k:s[k] for k in('id','eye','look','fov')} for s in rd(old+'/base.json')['shots']]
        else:V=[v for v in B['views'] if not v.get('keep')]
        stage('base:'+b.id,f'{b.id}, photographs of the building',lambda:cam(b.key,b,'base',b.even+[dict(do='set'),b.keep,dict(do='export',zone=b.Z['export'],file=W+'/geo'),dict(do='colors')]+[shot(v,W+'/base') for v in V]),'cpu')
        if not reuse:
            stage('sides:'+b.id,f'{b.id}, side faces found',lambda:short(f'python sides.py {b.BP} {W}'),'small');sd=rd(W+'/sides.json')
            def more():
                r=cam(b.key,b,'sidepics',b.even+[b.keep]+[shot(v,W+'/base') for v in sd])
                if r['ok']:a=rd(W+'/base.json');n=rd(W+'/sidepics.json')['shots'];a['shots']=[q for q in a['shots'] if q['id'] not in {z['id'] for z in n}]+n;json.dump(a,open(W+'/base.json','w'))
                return r
            if sd:stage('sides:'+b.id+':pictures',f'{b.id}, photographs of the side faces',more,'cpu')
        b.base.set()
        if not trial:gate(b,'photos')
        if not reuse and not trial and not ctl.done('bake:'+b.id):wall(b)
        for e in [b.glass[h]]+[(x.donor or x).seen[h] for x in X]+[(b.donor or b).seen[t] for t in TIMES]: # the exposure of every hour is compared with the day's
            while not e.wait(1):
                if stop.is_set():raise Stop('another part of the block stopped')
        sd=rd(W+'/sides.json');bake=f'python bake.py {b.BP} {W} {b.OUT}'
        step(b,'bake','','projection',lambda:short(f"rm -f {' '.join(W+'/'+f for f in STATE)} && {mirror(b,1)} && {bake}"))
        gate(b,'paint')
        A=[]
        for i,(g,sn) in enumerate([(0,.3),(1.5,1),(6,2.5)]):A+=[dict(do='set',gain=g,shine=sn)]+[shot(v,W+'/cal',f'g{i}_') for v in b.wide]
        stage('cal:'+b.id,f'{b.id}, photographs at three light levels',lambda:cam(b.key,b,'cal',b.even+[b.keep]+A,[b]),'cpu')
        step(b,'solve','bake','light, tint and reflections solved',lambda:short(f'python solve.py {b.BP} {W} first && {mirror(b,0)} && {bake}'),[f"{W}/cal/g{i}_{v['id']}.png" for i in range(3) for v in b.wide])
        gate(b,'light')
        stage('check:'+b.id,f'{b.id}, photographs with the result',lambda:cam(b.key,b,'check',b.even+[b.keep]+[shot(v,W+'/check','v_') for v in b.wide+sd],[b]),'cpu')
        step(b,'again','solve','corrected once more',lambda:short(f'python solve.py {b.BP} {W} again && {mirror(b,0)} && {bake}'),[f"{W}/check/v_{v['id']}.png" for v in b.wide+sd])
        for t in TIMES:
            while not b.glass[t].wait(1):
                if stop.is_set():raise Stop('another part of the block stopped')
        step(b,'glass','again','reflections for every hour',lambda:short(mirror(b,1)));b.done.set()
        P=threading.Thread(target=guarded,args=(lambda:stage('pack:'+b.id,f'{b.id}, phone copies',lambda:short(f'python pack.py {b.id}',dict(KC_ASSETS=G+'/assets/')),'small'),));P.start()
        stage(f'final:{b.id}:turn',f'{b.id}, all views once more',lambda:cam(b.key,b,'final',b.even+[b.keep]+[shot(v,W+'/final','v_') for v in B['views']+sd],[b]),'cpu')
        soft('score:'+b.id,f'{b.id}, score',lambda:short(f'python score.py {b.BP} {W}'),'small');P.join()
    stand=lambda b,t,tag:[dict(do='play',id=p['id'],file=f'{b.W}/final/{tag}{"_" if tag else ""}{p["id"]}.png',at=p['at'],yaw=p['yaw'],pitch=p.get('pitch',.03)) for p in b.B['walk']]
    def ready():
        for b in X:
            while not b.done.wait(1):
                if stop.is_set():raise Stop('another part of the block stopped')
    def walk(key,b):w=b.B['walk'][0];soft(f'final:{b.id}:walk',f'{b.id}, run past the front',lambda:cam(key,b,'walk',[dict(do='walk',id='street',at=w['at'],yaw=b.B.get('run',1.65),frames=45,every=5,file=b.W+'/final/walk_')],[x for x in X if not x.skip]),'cpu')
    def hour(t):
        stage('open:'+t,f'game opened, {t}',lambda:ctl.remote(Cams(name=MACHINE[t]).shoot,t,t,QUERY,None,{},until),'cpu')
        for b in X:
            if b.hour==t:
                while not b.base.wait(1):
                    if stop.is_set():raise Stop('another part of the block stopped')
        for b in X:stage(f'off:{b.id}:{t}',f'{b.id}, bare, {t}',lambda:cam(t,b,'off_'+t,stand(b,t,'off_'+t)),'cpu') # before any paint is put on in this opening
        for b in X:
            if not trial:street_photo(b,t)
        for b in X:
            while not b.done.wait(1):
                if stop.is_set():raise Stop('another part of the block stopped')
            if b.skip:continue
            if t!='day':
                while not b.lit.wait(1):
                    if stop.is_set():raise Stop('another part of the block stopped')
            two=[p for p in b.B['walk'] if p['id'] in('front','east')];S=[]
            for k,g in((0,0),(1,.25)):S+=[dict(do='set',gain=g,shine=1)]+[dict(do='play',id=p['id'],tag=str(k),file=f'{b.W}/final/lev{k}_{t}_{p["id"]}.png',at=p['at'],yaw=p['yaw'],pitch=p.get('pitch',.03)) for p in two]
            soft(f'level:{b.id}:{t}',f'{b.id}, light measured, {t}',lambda:cam(t,b,'l_'+t,S,[b]),'cpu')
            def lev():r=short(f'python level.py {b.BP} {b.W} {b.OUT} {t}');r['say']=r['out'].strip()[-160:];return r
            soft(f'levelset:{b.id}:{t}',f'{b.id}, brightness set, {t}',lev,'small')
            if t=='day':b.lit.set()
        ready()
        good=[b for b in X if not b.skip]
        for b in good:soft(f'final:{b.id}:{t}',f'{b.id}, check pictures, {t}',lambda:cam(t,b,'t_'+t,stand(b,t,t)+([shot(v,b.W+'/final',t+'_') for v in unseen(b.B)] if t=='day' else []),good),'cpu')
        if verify:
            for k,b in enumerate(good):
                if ('day','overcast','golden')[k%3]==t and (k or not cost_):walk(t,b) # runs side by side
    def street_photo(b,t): # the camera goes on to the next building while Klein paints this one
        if b.donor:threading.Thread(target=guarded,args=(lambda:street(b,t),)).start();return
        need=[m for m in b.M if not os.path.exists(f"{b.W}/{t}/{m['id']}.png")];f=f'{b.W}/m_{t}.json'
        def go():
            old=rd(f) if os.path.exists(f) else None;r=cam(t,b,'m_'+t,[shot(m,f'{b.W}/{t}',near=3.2) for m in need])
            if r['ok'] and old:new=rd(f);ids_={q['id'] for q in new['shots']};new['shots']=[q for q in old['shots'] if q['id'] not in ids_]+new['shots'];json.dump(new,open(f,'w'))
            return r
        if need:stage(f'street:{b.id}:{t}',f'{b.id}, street, {t}',go,'cpu')
        else:log(f'{b.id}, street, {t}: earlier photographs are still valid')
        b.seen[t].set();q=threading.Thread(target=guarded,args=(lambda:street(b,t),));q.start();side.append(q)
    side=[]
    def cost(): # what a frame costs with and without the paint: same opening, same machine, nothing else running on it
        bench=lambda b:[dict(do='bench',id=p['id'],at=p['at'],yaw=p['yaw'],pitch=p.get('pitch',.03)) for p in b.B['walk']]
        for b in X:stage(f'final:{b.id}:plain',f'{b.id}, frame cost without paint',lambda:cam('check',b,'plain',bench(b)+stand(b,'day','off')),'cpu')
        ready()
        walk('check',X[0])
        for b in X:stage(f'final:{b.id}:bench',f'{b.id}, frame cost with paint',lambda:cam('check',b,'bench',bench(b),X),'cpu')
    def guarded(fn):
        try:fn()
        except BaseException as e:
            if not stop.is_set():log(f'STOPPED: {type(e).__name__}: {e}'[:600])
            errors.append(e);stop.set()
    jobs=[threading.Thread(target=guarded,args=(lambda b=b:building(b),)) for b in X]+[threading.Thread(target=guarded,args=(lambda t=t:hour(t),)) for t in (trial or TIMES)]+([threading.Thread(target=guarded,args=(cost,))] if verify and cost_ else []);hands=[threading.Thread(target=hand,daemon=True) for _ in range(2)]
    if trial:
        for b in X:
            for t in TIMES:b.glass[t].set();b.seen[t].set()
    todo=not reuse and not trial and any(not ctl.done('bake:'+b.id) or any(not ctl.done(f'streetklein:{b.id}:{t}') for t in TIMES) for b in X) # anything left for the card
    if todo:threading.Thread(target=lambda:Painter().stats.remote(),daemon=True).start() # wakes the card while the cameras open
    was=ctl.L['dollars']
    def money(): # what the machines cost while they are up, estimated on the high side, so the limit holds during the run too
        while not stop.is_set():
            time.sleep(10);ctl.L['dollars']=was+(time.time()-T0)*(3*(9*CORE+26*GIB)+2*CORE+12*GIB)+(min(time.time(),card['last']+220)-T0)*(A10+4*CORE+24*GIB)*bool(todo)
            if ctl.L['dollars']>ctl.L['limit']:errors.append(Stop('the dollar limit is used up'));stop.set();ctl.cancel()
    threading.Thread(target=money,daemon=True).start()
    for t in jobs+hands:t.start()
    for t in jobs:t.join()
    for t in side:t.join()
    seen_={}
    if not errors:
        for b in X:
            if b.skip:seen_[b.id]=dict(passed=False,problems=[b.skip]);continue
            soft('verify:'+b.id,f'{b.id}, looked over',lambda:short(f'python verify.py {b.BP} {b.W} {b.OUT}'),'small');seen_[b.id]=rd(b.W+'/verify.json') if os.path.exists(b.W+'/verify.json') else dict(passed=False,problems=['not looked over']);log(f"{b.id}: {'PASSED' if seen_[b.id]['passed'] else 'PROBLEMS: '+' | '.join(seen_[b.id]['problems'])}")
    work=time.time()-T1;stop.set() # from the first start: a restart does not set the clock back
    if errors:raise errors[0]
    json.dump(sorted(set(others)|{b.id for b in X if not b.skip}),open(f,'w'))
    fresh_={}
    for b in X: # every Klein picture on disk against the log of what Klein made in this folder
        import glob;G_={json.loads(l)['sha256'] for l in open(b.W+'/klein_log.jsonl')} if os.path.exists(b.W+'/klein_log.jsonl') else set();P_=glob.glob(b.W+'/klein/*.png');n=sum(hashlib.sha256(open(p,'rb').read()).hexdigest() in G_ for p in P_);fresh_[b.id]=dict(pictures=len(P_),made_here=n,made_elsewhere=len(P_)-n)
        if not reuse and n!=len(P_):log(f'!! {b.id}: {len(P_)-n} Klein pictures were not made in this run')
    bills=[];dollars=0
    for m in sorted(set(MACHINE.values())):
        q=Cams(name=m).bill.remote();k=min(1.,(time.time()-T0)/q['up']);q['dollars']=k*(max(4*q['up'],q['cpu'])*CORE+max(16,q['gib'])*GIB*q['up']);bills.append(q)
    if todo:q=min(time.time(),card['last']+200)-T0;bills.append(dict(name='graphics card',up=q,working=round(card['sec']),pictures=card['pictures'],dollars=q*(A10+4*CORE+24*GIB))) # it goes away by itself when nothing is left to paint
    up=time.time()-T0;bills.append(dict(name='coordinator',up=up,cpu=spent(),dollars=max(up,spent())*CORE+12*GIB*up));dollars=sum(b['dollars'] for b in bills)
    with ctl.lock:ctl.L['dollars']=was+dollars
    rep=dict(skipped=skipped,ids=ids,reuse=reuse,minutes=round(work/60,2),minutes_a_building=round(work/60/len(X),2),browser_openings=sum(ctl.L.get('openings',{}).values()),attempts=len(ctl.L['attempts']),dollars=round(ctl.L['dollars'],3),card=card,klein=fresh_,verify={k:dict(passed=v['passed'],problems=v['problems']) for k,v in seen_.items()},bills=bills,ledger=ctl.report());json.dump(rep,open(Wb+'/block.json','w'),indent=1);log(f"FINISHED {', '.join(ids)}: {rep['minutes']} min, {rep['browser_openings']} openings, about ${rep['dollars']}");return rep

def arrange(ctl,area,Cams=None): # a whole block from the saved city: walls, strips, cameras, settings. No opening of the game a building, no names. area: as in blockplan.py
    C=R+'/city';D=f'{R}/work/_plan';os.makedirs(D,exist_ok=True);os.makedirs(C,exist_ok=True);c=C+'/city'
    def sh(*a):t=time.time();q=subprocess.run([sys.executable,*a],cwd=T,capture_output=True,text=True);return dict(ok=q.returncode==0,sec=round(time.time()-t,1),out=(q.stdout+q.stderr)[-1500:])
    for f,a in((c+'.bin',('citygeo.py',G,c)),(C+'/walls.json',None),(C+'/fronts.json',('fronts.py',c,C+'/walls.json',C+'/fronts.json')),(C+'/strips.json',('strips.py',c,C+'/fronts.json',C+'/strips.json')),(C+'/choose.json',('choose.py',c,C+'/strips.json',C+'/choose.json')),(C+'/route.json',('route.py',c,C+'/walls.json',C+'/strips.json',C+'/choose.json',C+'/route.json'))):
        if os.path.exists(f):continue
        if a is None:shutil.copy(T+'/data/city-walls.json',f);continue
        ctl.stage('city:'+a[0],'small',0.,lambda a=a:sh(*a))
        if a[0]=='route.py':ctl.stage('city:fill.py','small',0.,lambda:sh('fill.py',c,C+'/strips.json',C+'/choose.json',C+'/route.json')) # fronts the first cameras did not see well enough
    o=ctl.stage('plan:'+area,'small',0.,lambda:sh('blockplan.py',c,C+'/walls.json',C+'/choose.json',C+'/route.json',D,area));q=rd(D+'/block.json');ids=[]
    for p in q['fronts']:
        if p['way']!='picture' or p.get('failed'):continue
        shutil.copy(f"{D}/{p['id']}.json",f"{T}/buildings/{p['id']}.json");ids.append(p['id'])
    print('plan',o and o['out'],flush=True);return ids,q
def survey(ctl,ids,names,Cams): # settings of new buildings from their names. All of them in one opening of the game, the one that later shows the day
    f=G+'/assets/klein/buildings.json';others=[q for q in (rd(f) if os.path.exists(f) else []) if q not in ids];QUERY='&klein='+(','.join(others) or 'off')+f'&kleinspare={len(ids)+4}';ff=lambda:time.time();sh=lambda c:subprocess.run(c,cwd=T,capture_output=True,text=True);more=[]
    MACHINE.update(SPREAD)
    if any(not os.path.exists(f'{T}/buildings/{i}.json') for i in ids):
        for t in MACHINE: # the other openings load while the buildings are surveyed
            if t not in('day',):Cams(name=MACHINE[t]).shoot.spawn(t,'day' if t=='check' else t,QUERY,None,{},ctl.L['deadline'])
    for id in ids:
        if id not in names or os.path.exists(f'{T}/buildings/{id}.json'):continue
        W=f'{R}/work/{id}';os.makedirs(W,exist_ok=True)
        def look():
            q=sh(['python','new.py','frame',G,names[id]])
            if q.returncode:return dict(ok=False,sec=0,out=q.stderr)
            q=json.loads(q.stdout);r=ctl.remote(Cams(name=MACHINE['day']).shoot,'day','day',QUERY,dict(frame=q['frame'],out=W+'/survey_out.json',wear={},steps=[dict(do='colors'),dict(do='export',zone=dict(u0=q['u']-45,u1=q['u']+45,v0=q['v']-32,v1=q['v']+24),file=W+'/survey')]),{},ctl.L['deadline'])
            for g,d in r.get('files',{}).items():os.makedirs(os.path.dirname(g),exist_ok=True);open(g,'wb').write(d)
            r.pop('files',0);return r
        def write():t=time.time();q=sh(['python','survey.py',G,names[id],id,W]);return dict(ok=q.returncode==0,sec=round(time.time()-t,1),out=q.stdout+q.stderr[-1500:])
        ctl.stage('survey:'+id,'cpu',0.,look);o=ctl.stage('settings:'+id,'small',0.,write);print(id,o and o['out'],flush=True)
        for p in sorted(glob.glob(f'{T}/buildings/{id}-*.json')): # corner walls and wings are fronts of their own
            f_=os.path.basename(p)[:-5];os.makedirs(f'{R}/work/{f_}',exist_ok=True)
            for e in('bin','json'):shutil.copy(f'{W}/survey.{e}',f'{R}/work/{f_}')
            more.append(f_)
    for id in ids: # after a restart the settings are there already
        more+=[os.path.basename(p)[:-5] for p in sorted(glob.glob(f'{T}/buildings/{id}-*.json'))]
    more=sorted(set(more))
    return ids+[m for m in more if m not in ids]
