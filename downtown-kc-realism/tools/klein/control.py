"""Rules every run obeys. One ledger per building, WORK/ledger.json, that outlives crashes, cancelled runs and restarts.
- The clock starts with the first attempt and never resets: failed attempts, queues, transfers and pauses all count.
- One deadline for the whole job, kept in the ledger. A restart gets what is left of it, not a new one.
- A finished stage is never done again unless it is named in `redo`. What a stage needs from the one before is saved, so it can be repeated alone.
- Two automatic retries for a failed stage, none when it fails the same way twice in a row. The dollar limit covers all attempts together.
- Starting again after a failure needs a `note`: what a person changed. Notes are the record of manual interventions."""
import json,os,re,shutil,threading,time
class Stop(RuntimeError):pass
ORDER=['survey','settings','sides','base','klein','bake','cal','solve','check','again','gate','glass','pack','level','levelset','final','score','verify'] # street and its pictures stand beside this chain
RETRIES=2
class Control:
    def __init__(s,W,limit,minutes,note='',redo='',commit=lambda:None,now=time.time,call='',steps='',auto=False):
        s.W,s.now,s.commit,s.lock,s.calls,s.over=W,now,commit,threading.RLock(),set(),False;os.makedirs(W,exist_ok=True);s.f=W+'/ledger.json';t=now()
        s.L=json.load(open(s.f)) if os.path.exists(s.f) else dict(started=t,deadline=t+minutes*60,minutes=minutes,limit=limit,dollars=0.,attempts=[],stages={},manual=[],checked=[]);L=s.L
        if L['attempts']:
            a=L['attempts'][-1]
            if 'ended' not in a:a.update(ended=a.get('alive',a['started']),outcome='broke off without a word')
            same=call and a.get('call')==call # the platform moved the same call to another machine
            if a['outcome']!='finished' and not note and not same:raise Stop(f"last attempt: {a['outcome']}. Say in note= what was changed by hand before starting again")
        if note:(L.setdefault('automatic',[]) if auto else L['manual']).append(dict(at=t,after_attempt=len(L['attempts']),what=note))
        again=[x for x in redo.split(',') if x]
        for x in again:
            first,_,who=x.partition(':');chain=ORDER[ORDER.index(first):] if first in ORDER else [] # 'solve' for every building, 'solve:bristol' for one
            for k in [k for k in L['stages'] if k.split(':')[0] in chain and (not who or k.split(':')[1:2]==[who]) or k==x]:L['stages'][k]['state']='to be redone'
            if first=='klein':L['checked']=[q for q in L['checked'] if who and not q.startswith(who+'/')]
        L['attempts'].append(dict(n=len(L['attempts'])+1,started=t,call=call,steps=steps,redo=again));s.left();s.save()
        threading.Thread(target=s.watch,daemon=True).start()
    def save(s):
        with s.lock:
            s.L['attempts'][-1]['alive']=s.now();q=open(s.f+'.new','w');json.dump(s.L,q,indent=1);q.close();os.replace(s.f+'.new',s.f)
    def left(s):
        r=s.L['deadline']-s.now()
        if r<=0:s.over=True;raise Stop(f"the deadline of {s.L['minutes']} minutes has passed")
        return r
    def watch(s): # does not depend on any other timeout
        while not s.over:
            time.sleep(5)
            if s.L['deadline']-s.now()<=0:s.cancel();return
    def cancel(s):
        s.over=True
        for c in list(s.calls):
            try:c.cancel(terminate_containers=True)
            except Exception:pass
    def remote(s,fn,*a): # a call to another machine that can never outlive the deadline. Waiting = everything that was not work: queue, start, transfer
        if s.over:raise Stop('the run was stopped') # a retry must not start new work on other machines after that
        r=s.left();t=s.now();c=fn.spawn(*a);s.calls.add(c)
        try:o=c.get(timeout=r)
        except TimeoutError:c.cancel(terminate_containers=True);s.left();raise
        finally:s.calls.discard(c)
        return {**o,'waiting':round(s.now()-t-o['sec'],1)}
    def done(s,key):return s.L['stages'].get(key,{}).get('state')=='done'
    def stage(s,key,kind,rate,fn,log=print):
        """Runs fn unless this stage is already done. Returns its result, or None when it was kept."""
        with s.lock:
            if s.done(key):log(f'== {key}: kept from an earlier attempt');return None
            g=s.L['stages'].setdefault(key,dict(kind=kind,seconds=0.,waiting=0.,dollars=0.,tries=[]));g['state']='running'
        last=None
        for k in range(RETRIES+1):
            s.left()
            if s.L['dollars']>=s.L['limit']:raise Stop(f"the limit of ${s.L['limit']} for all attempts together is used up")
            t=s.now();s.save();err=None;o={}
            try:
                o=fn()
                if not o['ok']:err=o['out'][-1500:]
            except Stop as e:g['state']='stopped';g['tries'].append(dict(started=t,ended=s.now(),error=str(e)));s.save();raise
            except Exception as e:err=f'{type(e).__name__}: {e}'
            n=s.now();sec=o.get('sec',n-t if err else 0)
            with s.lock:
                g['seconds']+=sec;g['waiting']+=o.get('waiting',0);g['dollars']+=sec*rate;s.L['dollars']+=sec*rate;g['tries'].append(dict(started=t,ended=n,**({'error':err} if err else {})))
                if not err:g['state']='done'
            s.save()
            if not err:s.commit();return o
            sign=re.sub(r'\d+','#',err.strip().splitlines()[-1] if err.strip() else '');log(f'!! {key}, try {k+1}: {err[-400:]}')
            if sign==last:g['state']='failed';s.save();raise Stop(f'{key} failed twice the same way, trying again would not help: {sign[:300]}')
            last=sign
        g['state']='failed';s.save();raise Stop(f'{key} failed {RETRIES+1} times')
    def keep(s,key,files,folder): # a copy of the state a stage leaves behind
        d=f'{s.W}/saved/{key}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
        for f in files:
            if os.path.exists(f'{s.W}/{f}'):shutil.copy2(f'{s.W}/{f}',d)
        shutil.copytree(folder,d+'/out')
    def back(s,key,files,folder): # and back again, so a stage always starts from the same place
        d=f'{s.W}/saved/{key}'
        if not os.path.isdir(d):raise Stop(f'nothing saved from {key}')
        for f in files:
            if os.path.exists(f'{s.W}/{f}'):os.remove(f'{s.W}/{f}')
            if os.path.exists(f'{d}/{f}'):shutil.copy2(f'{d}/{f}',s.W)
        shutil.copytree(d+'/out',folder,dirs_exist_ok=True)
    def end(s,outcome):
        s.over=True;a=s.L['attempts'][-1];a.update(ended=s.now(),outcome=outcome);s.save();s.commit();return s.report()
    def report(s):
        L=s.L;m=lambda x:round(x/60,1);A=L['attempts'];return dict(total_minutes=m(A[-1].get('ended',s.now())-L['started']),attempts=[dict(n=a['n'],minutes=m(a.get('ended',s.now())-a['started']),outcome=a.get('outcome','running')) for a in A],minutes_between_attempts=m(sum(b['started']-a['ended'] for a,b in zip(A,A[1:]))),dollars=round(L['dollars'],3),manual=[x['what'] for x in L['manual']],stages={k:dict(seconds=round(g['seconds']),waiting=round(g['waiting']),dollars=round(g['dollars'],3),tries=len(g['tries']),state=g['state'],kind=g['kind']) for k,g in L['stages'].items()})
