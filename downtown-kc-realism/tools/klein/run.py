"""The whole job for one building, inside Modal. Deploy once, then:  modal run / call `building(id)`.
Steps: photograph the game > Klein repaints > project > match the light > photograph again > correct > final check pictures and report.
Klein runs on one A10. Everything else is ordinary processors. Every step logs its seconds; the job stops itself at the cost limit."""
import os,modal
CPU_IMAGE=modal.Image.from_id(os.environ.get('KC_CPU_IMAGE','im-BEZZe5ArqK6wNbUXDCtMxX'));GPU_IMAGE=modal.Image.from_id(os.environ.get('KC_GPU_IMAGE','im-nLDxj6ssrcVwSrXm4ZdQbt'))
app=modal.App('klein-buildings');vol=modal.Volume.from_name('klein-buildings',create_if_missing=True);CORES=16
RATE=dict(cpu=CORES*.0000131+32*.00000222,small=8*.0000131+24*.00000222,gpu=.000306+4*.0000131+24*.00000222) # dollars a second, list price
def sh(cmd,cwd='/v/game/tools/klein',env=None,until=0): # until: the deadline of the whole job, nothing works past it
    import subprocess,time
    t=time.time()
    if until and until<=t:return dict(ok=False,sec=0,out='the deadline has passed')
    try:r=subprocess.run(cmd,shell=True,cwd=cwd,capture_output=True,text=True,env={**os.environ,**(env or {})},timeout=until-t if until else None)
    except subprocess.TimeoutExpired:return dict(ok=False,sec=round(time.time()-t,1),out='stopped at the deadline')
    return dict(ok=r.returncode==0,sec=round(time.time()-t,1),out=(r.stdout[-6000:]+('\n'+r.stderr[-3000:] if r.returncode else '')))
@app.function(image=CPU_IMAGE,cpu=CORES,memory=32768,volumes={'/v':vol},timeout=1500,max_containers=12)
def photo(job,until=0): # several jobs in one string run one after the other on the same machine, so their frame times can be compared
    vol.reload();R=[sh(f'python stage.py /v/game {j}',until=until) for j in job.split()];vol.commit();return dict(ok=all(r['ok'] for r in R),sec=sum(r['sec'] for r in R),out='\n'.join(r['out'] for r in R))
@app.function(image=CPU_IMAGE,cpu=8,memory=24576,volumes={'/v':vol},timeout=1200,max_containers=3)
def work(cmd):vol.reload();r=sh(cmd);vol.commit();return r
class Brush: # the model is loaded once and stays for the whole building
    @modal.enter()
    def start(s):
        import sys;os.environ.update(HF_HOME='/v/hf',PYTORCH_CUDA_ALLOC_CONF='expandable_segments:True');vol.reload();sys.path.insert(0,'/v/game/tools/klein');import klein;s.k=klein;s.p,s.sec=klein.load()
    @modal.method()
    def paint(s,J):
        import time;t=time.time();o=s.k.paint(s.p,J);n=s.sec;s.sec=0;return dict(sec=round(time.time()-t+n,1),pictures=o)
CARD=dict(image=GPU_IMAGE,gpu='A10',cpu=4,memory=24576,volumes={'/v':vol},timeout=1500,max_containers=1,scaledown_window=75)
@app.cls(**CARD)
class Painter(Brush):pass
@app.function(image=CPU_IMAGE,cpu=(1,8),memory=(2048,24576),volumes={'/v':vol},timeout=7200,single_use_containers=True) # pays for one processor, and for more only while a short job uses them
def building(id,name='',limit=2.5,steps='survey,photos,klein,bake,cal,solve,check,again,final',minutes=60,note='',redo=''):
    # minutes: one deadline for all attempts together. note: what a person changed after a failed attempt. redo: stages to do again, everything else is kept. See control.py
    import sys;sys.path.insert(0,'/v/game/tools/klein');vol.reload()
    from control import Control
    ctl=Control(f'/v/work/{id}',limit,minutes,note,redo,vol.commit,call=modal.current_function_call_id() or '',steps=steps)
    try:out=building_(ctl,id,name,steps);rep=ctl.end('finished');print(rep);return rep
    except BaseException as e:ctl.cancel();print(ctl.end(f'{type(e).__name__}: {e}'[:400]));raise
def building_(ctl,id,name,steps):
    import json,sys,time,shutil,subprocess
    T0=ctl.L['started']
    import threading,hashlib;book=threading.RLock()
    from plan import load as plan,mirrors,shot,zones,side_views,unseen,TIMES
    W=f'/v/work/{id}';BP=f'/v/game/tools/klein/buildings/{id}.json';OUT=f'/v/game/assets/klein/{id}';os.makedirs(W,exist_ok=True);LOG=open(W+'/log.txt').read().split('\n') if os.path.exists(W+'/log.txt') else []
    def rd(f):
        with book:q=open(f);d=json.load(q);q.close();return d
    def put(f,d):
        with book:q=open(f,'w');json.dump(d,q);q.close();vol.commit()
    def log(x):
        with book:print(x,flush=True);LOG.append(str(x));open(W+'/log.txt','w').write('\n'.join(LOG));vol.commit()
    def done(key,name,fn,k): # one stage: kept if it was done before, otherwise tried at most three times
        o=ctl.stage(key,k,RATE[k],fn,log)
        if o:log(f"== {name}: {round(o['sec'])} s of work, {round(o.get('waiting',0))} s waiting, clock {round((time.time()-T0)/60,1)} min since the first attempt, about ${ctl.L['dollars']:.2f} in all");log(o['out'][-2600:])
        with book:vol.reload()
    def missing(F): # pictures that should be there and are not
        with book:vol.reload();return [os.path.relpath(f,W) for f in F if not os.path.exists(f)]
    def cam(f):
        r=ctl.remote(photo,f,ctl.L['deadline']);m=missing([s['file'] for j in f.split() for s in rd(j)['steps'] if s['do'] in('shot','play')]) if r['ok'] else []
        return {**r,'ok':False,'out':'pictures missing: '+', '.join(m)} if m else r
    STATE=['chroma.npy','contrast.json','gain.npy','tint.json','reflect.json']
    def short(cmd): # settings, checks, projection and light run right here: no queue for a machine, no start, no copying
        with book:vol.reload();r=sh(cmd,until=ctl.L['deadline']);vol.commit();return r
    turn_=threading.Condition();wall=[0];busy=[False];eyes=threading.Semaphore(3) # five machines at once on this account: this one, the graphics card and three with cameras
    def brush(kind,J): # one graphics card for everything. The building itself always goes before the street pictures. Pictures travel with the call, so the painter never waits for the disk
        with turn_:
            wall[0]+=kind=='wall';turn_.wait_for(lambda:not busy[0] and (kind=='wall' or not wall[0]));busy[0]=True;wall[0]-=kind=='wall'
        try:return brush_(J)
        finally:
            with turn_:busy[0]=False;turn_.notify_all()
    def brush_(J):
        with book:vol.reload();J=[j for j in J if not os.path.exists(j['out'])];send=[dict(src=[open(f,'rb').read() for f in j['src']],prompt=j['prompt'],seed=j['seed']) for j in J]
        if not J:return dict(ok=True,sec=0,out='nothing to paint')
        r=ctl.remote(Painter().paint,send);o=[]
        with book:
            os.makedirs(W+'/klein',exist_ok=True);L=open(W+'/klein_log.jsonl','a')
            for j,(b,t) in zip(J,r['pictures']):open(j['out'],'wb').write(b);n=os.path.basename(j['out']);L.write(json.dumps(dict(name=n,seed=j['seed'],prompt=j['prompt'],sec=t,model='FLUX.2-klein-4B',sha256=hashlib.sha256(b).hexdigest()))+'\n');o.append(f'{n} {t}')
            L.close();vol.commit()
        return dict(ok=True,sec=r['sec'],waiting=r['waiting'],out=' '.join(o))
    others=[q for q in (json.load(open('/v/game/assets/klein/buildings.json')) if os.path.exists('/v/game/assets/klein/buildings.json') else []) if q!=id];OFF='&klein='+(','.join(others) or 'off') # the street as it is now, finished buildings included
    if 'survey' in steps.split(','): # settings from the name alone
        q=json.loads(subprocess.run(['python','new.py','frame','/v/game',name],cwd='/v/game/tools/klein',capture_output=True,text=True,check=True).stdout);f=W+'/survey.job.json';json.dump(dict(frame=q['frame'],out=W+'/survey_out.json',query=OFF,steps=[dict(do='export',zone=dict(u0=q['u']-45,u1=q['u']+45,v0=q['v']-32,v1=q['v']+24),file=W+'/survey')]),open(f,'w'));vol.commit()
        done('survey','survey of the building',lambda:cam(f),'cpu');done('settings','settings written',lambda:short(f'python new.py /v/game "{name}" {id} {W}'),'small')
    B=plan(BP);Z=zones(B);keep=dict(do='clear',zone={**Z['clear'],'hide':B['hide']},keep=B.get('keep','^$'));M=mirrors(B);LT=dict(time=B['light']) if B.get('light','day')!='day' else {};even=[dict(do='sunless')] if LT else []
    def job(name,**k):
        for s in k['steps']:
            if s.get('file'):os.makedirs(os.path.dirname(s['file']),exist_ok=True)
        with book:
            f=f'{W}/{name}.job.json';q=open(f,'w');json.dump({'frame':B['frame'],'out':f'{W}/{name}.json',**k},q);q.close();vol.commit()
        return f
    S=steps.split(',');wide=[v for v in B['views'] if v['fov']>=50]
    WH=dict(day='soft bright daylight',overcast='flat grey overcast daylight',golden='low warm golden hour sunlight',blue='blue hour just after sunset, street lamps and windows lit',night='night, dark sky, street lamps, signs and windows lit')
    def street(t):return [dict(out=f'{W}/klein/m_{t}_{m["id"]}.png',src=[f'{W}/{t}/{m["id"]}.png'],prompt=f"Turn this video game render into a real photograph of the same city street seen from a building, {WH[t]}. Keep the exact camera angle and composition: every building, window, tree, canopy, lamp and parked car stays in the same position and size. Real trees with natural leaves, real brick and stone, real sky, true to life color, sharp detail. No people, no moving cars, no text changes, no new objects.",seed=B['seed']) for m in M]
    late=[]
    if 'photos' in S: # everything at once: the wall and its side faces in one session, the street at five times of day, and Klein on each street set as soon as it is there
        sd=[]
        if os.path.exists(W+'/survey.bin'):done('sides','side faces from the survey',lambda:short(f'python sides.py {BP} {W} survey'),'small');sd=rd(W+'/sides.json')
        lanes={t:job('m_'+t,query=OFF,**({} if t=='day' else dict(time=t)),steps=[shot(m,f'{W}/{t}') for m in M]) for t in TIMES}
        def lane(t):
            try:
                with eyes:done('street:'+t,'street, '+t,lambda:cam(lanes[t]),'cpu')
                done('streetklein:'+t,'Klein, street, '+t,lambda:brush('street',street(t)),'gpu')
            except BaseException as e:late.append(e)
        def base_():
            try:done('base','photographs of the building and its sides',lambda:cam(first_),'cpu')
            except BaseException as e:late.append(e)
            finally:eyes.release()
        first_=job('base',query=OFF,**LT,steps=even+[dict(do='set'),keep,dict(do='export',zone=Z['export'],file=W+'/geo'),dict(do='colors'),*[shot(v,W+'/base') for v in B['views']+sd if not v.get('keep')]]);eyes.acquire();hold=threading.Thread(target=base_) # this account runs five machines at once, the coordinator included. The wall goes first, everything else waits for it
        hold.start()
        Q=[threading.Thread(target=lane,args=(t,)) for t in TIMES]
        for q in Q:q.start()
        hold.join()
        if late:raise late[0]
        done('sides:checked','side faces checked',lambda:short(f'python sides.py {BP} {W}'),'small');sd=rd(W+'/sides.json');have={q['id']:q for q in rd(W+'/base.json')['shots']};miss=[v for v in sd if v['id'] not in have or max(abs(x-y) for p,q in zip((v['eye'],v['look']),(have[v['id']]['eye'],have[v['id']]['look'])) for x,y in zip(p,q))>.15]
        if miss:
            log('side faces photographed again: '+', '.join(v['id'] for v in miss));f_=job('sidepics',query=OFF,**LT,steps=even+[keep]+[shot(v,W+'/base') for v in miss]);done('sides:again','photographs of the side faces',lambda:cam(f_),'cpu');a=rd(W+'/base.json');new=rd(W+'/sidepics.json')['shots'];a['shots']=[q for q in a['shots'] if q['id'] not in {z['id'] for z in new}]+new;put(W+'/base.json',a)
    else:Q=[]
    if 'klein' in S:
        sd=rd(W+'/sides.json');an=B['anchor']
        sign=lambda y:f" and the sign lettering {B['sign']}" if B.get('sign') and y else ''
        def look(c): # only what can be seen in this view. Naming a stone band where there is none makes Klein build one
            if B.get('look'):return B['look']
            L=['Real old red brick wall with individually varied bricks from orange red to dark burgundy, clearly visible pale mortar joints, slight soot and water stains under the sills']+['real weathered limestone band with rain streaks']*c['stone']+['real black painted metal storefront with dust and small scuffs']*c['sign']+[f"real window glass with soft reflections of trees and sky{' over the warm interior' if c['sign'] else ''}"]
            return ', '.join(L)+'.'+('' if c['stone'] or c['sign'] else ' The brick is plain and unbroken between the windows and down to the ground: no stone band, no door, no ledge, no panels.')
        same=lambda c:f"Keep the exact camera angle and composition. Keep every window, window bar, sill{', door, stone band, storefront frame' if c['sign'] else ''}, brick course{sign(c['sign'])} in exactly the same position, size and shape. {look(c)} Soft natural daylight, neutral color, sharp detail everywhere. No people, no cars, no new objects."
        J=[]
        # The middle view first, on its own. Every later view starts from the paint that is already there, and nothing Klein invents gets through.
        V=[v['id'] for v in B['views'] if not v.get('keep')];first=[v['id'] for v in B['views'] if v.get('first')];left=[]
        rounds=[[n for n in V if n==an],[n for n in V if n in first and n!=an],[n for n in V if n not in first]+[v['id'] for v in sd]]
        good=lambda n:n in ctl.L['checked'] and os.path.exists(f'{W}/klein/{n}.png') # a picture counts once it has passed the check
        for k,group in enumerate(rounds):
            for go in range(3):
                with book:vol.reload()
                group=[n for n in group if not good(n)]
                if not group:break
                names=','.join(group);C={};tag=lambda:'try %d'%(go+1)+(' attempt %d'%len(ctl.L['attempts']) if len(ctl.L['attempts'])>1 else '')
                if group and k:done(f'klein:lay {names} {tag()}','existing paint laid into '+names,lambda:short(f'python carry.py {BP} {W} {names}'),'small');C=rd(W+'/carry.json')
                far=[n for n in group if k and C[n]['covered']<.1]
                if far and len(far)<len(group):rounds.append(far);group=[n for n in group if n not in far];names=','.join(group);log('waits until its neighbours are painted: '+', '.join(far)) # nothing to continue from yet
                for n in group:
                    src=[f'{W}/base/{n}.png']+([f'{W}/carry/{n}.png'] if k else []);J.append(dict(out=f'{W}/klein/{n}.png',src=src,seed=B['seed']+go,prompt=f"Turn this video game render into a real photograph of the same building, a {B['kind']}. "+same(dict(stone=1,sign=1)) if not k else f"Image 1 is a video game render of a {B['kind']}. Image 2 is the same view with a real photograph already laid over most of the building. Turn the whole view into that one real photograph, continuing the same brick color, mortar, stone, metal and glass over the parts that are still a render. "+same(C[n])+" No additional signs or storefronts."))
                done(f'klein:paint {names} {tag()}',f'Klein, {len(J)} pictures: {names}',lambda:brush('wall',J),'gpu');J=[]
                done(f'klein:check {names} {tag()}','checked for made up parts',lambda:short(f'python guard.py {BP} {W} {names}'),'small')
                with ctl.lock:ctl.L['checked']+=[n for n in group if n not in rd(W+'/guard.json')['bad']]
                ctl.save()
            with book:vol.reload()
            miss=[n for n in group if not good(n)];left+=miss
            if miss and k==0:raise RuntimeError('no usable middle view')
        for q in Q:q.join()
        if late:raise late[0]
        for t in TIMES:done('streetklein:'+t,'Klein, street, '+t,lambda:brush('street',street(t)),'gpu')
        if left:log('LEFT OUT, no usable picture after three tries: '+', '.join(left))
    turn=lambda n,vs,**k:job(n,**LT,steps=even+[keep]+vs,**k)
    def step(key,after,name,fn,k,needs=()): # starts from what the stage before left behind and leaves its own state behind
        def go():
            m=missing(needs)
            if m:return dict(ok=False,sec=0,out='input missing: '+', '.join(m))
            if after:
                with book:ctl.back(after,STATE,OUT)
            r=fn()
            if r['ok']:
                with book:ctl.keep(key,STATE,OUT);vol.commit()
            return r
        done(key,name,go,k)
    if 'bake' in S:step('bake','','projection',lambda:short(f'mkdir -p {OUT} && rm -f {W}/chroma.npy {W}/contrast.json {W}/gain.npy {W}/tint.json {W}/reflect.json && python mirror.py {BP} {W} {OUT} && python bake.py {BP} {W} {OUT} && python enlist.py {id}'),'small')
    if 'cal' in S:
        A=[]
        for i,(g,sn) in enumerate([(0,.3),(1.5,1),(6,2.5)]):A+=[dict(do='set',gain=g,shine=sn)]+[shot(v,W+'/cal',f'g{i}_') for v in wide]
        done('cal','photographs at three light levels',lambda:cam(turn('cal',A)),'cpu')
    re_=f'python mirror.py {BP} {W} {OUT} && python bake.py {BP} {W} {OUT}'
    if 'solve' in S:step('solve','bake','light, tint and reflections solved',lambda:short(f'python solve.py {BP} {W} first && {re_}'),'small',[f"{W}/cal/g{i}_{v['id']}.png" for i in range(3) for v in wide])
    if 'check' in S:done('check','photographs with the result',lambda:cam(turn('check',[shot(v,W+'/check','v_') for v in wide+rd(W+'/sides.json')])),'cpu')
    if 'again' in S:step('again','solve','corrected once more',lambda:short(f'python solve.py {BP} {W} again && {re_} && python pack.py {id}'),'small',[f"{W}/check/v_{v['id']}.png" for v in wide+rd(W+'/sides.json')])
    def each(jobs): # every check picture set is a stage of its own, so one that fails is repeated alone
        bad=[];four=threading.Semaphore(4)
        def one(f):
            n=os.path.basename(f.split()[0])[:-9]
            try:
                with four:done('final:'+n,'check pictures, '+n,lambda:cam(f),'cpu')
            except BaseException as e:bad.append(e)
        T=[threading.Thread(target=one,args=(f,)) for f in jobs];[t.start() for t in T];[t.join() for t in T]
        if bad:raise bad[0]
    if 'final' in S or 'cost' in S: # frame cost with and without the paint on one machine, and a run past the whole front
        w0=(B.get('walk') or [dict(at=[B['span'][0]+1.5,B['front']-5.8],yaw=1.8)])[0];b0=[dict(do='bench',**{k:p[k] for k in('id','at','yaw')},pitch=p.get('pitch',.03)) for p in B.get('walk',[])]
        RUN=job('walk',steps=[dict(do='fov0'),dict(do='walk',id='street',at=w0['at'],yaw=B.get('run',1.65),frames=72,every=8,file=W+'/final/walk_')]);PAIR=job('bench',steps=[dict(do='fov0')]+b0)+' '+job('plain',query=OFF,steps=[dict(do='fov0')]+b0+[dict(do='play',id='off_'+p['id'],file=f"{W}/final/off_{p['id']}.png",at=p['at'],yaw=p['yaw'],pitch=p.get('pitch',.03)) for p in B.get('walk',[])])
    if 'cost' in S:each([RUN,PAIR])
    if 'final' in S:
        A=[turn('final',[shot(v,W+'/final','v_') for v in B['views']+rd(W+'/sides.json')])]
        A+=[job('t_'+t,time=t,steps=[dict(do='fov0'),*[dict(do='play',id=p['id'],file=f'{W}/final/{t}_{p["id"]}.png',at=p['at'],yaw=p['yaw'],pitch=p.get('pitch',.03)) for p in B['walk']],*([shot(v,W+'/final',t+'_') for v in unseen(B)] if t in('day','night') else [])]) for t in TIMES if B.get('walk')] # one opening of the game for everything at one hour: opening it takes far longer than a picture
        if not B.get('walk'):A+=[job('x_'+t,time=t,steps=[shot(v,W+'/final',t+'_') for v in unseen(B)]) for t in('day','night')]
        each([PAIR,RUN]+A);done('score','score',lambda:short(f'python score.py {BP} {W}'),'small')
    r=ctl.report();log(f"FINISHED {id}, {r['total_minutes']} min since the first attempt, {len(r['attempts'])} attempts, about ${r['dollars']}");put(W+'/time.json',r);return r
