"""Many buildings of one block at once, inside Modal. Deploy once, then  block.spawn(['bristol','insomnia'],...).
The game is opened once per hour of the day and stays open for every building (camera.py), once more for frame cost and the runs. Klein stays loaded.
Paint goes into the running game as it is made. All steps, checks and rules of run.py apply; control.py keeps the ledger, one for the block.
Five machines at once on this account: this one (all short jobs), the graphics card and three with cameras."""
import os,modal
CPU_IMAGE=modal.Image.from_id(os.environ.get('KC_CPU_IMAGE','im-BEZZe5ArqK6wNbUXDCtMxX'));GPU_IMAGE=modal.Image.from_id(os.environ.get('KC_GPU_IMAGE','im-nLDxj6ssrcVwSrXm4ZdQbt'))
app=modal.App('klein-block');vol=modal.Volume.from_name('klein-buildings',create_if_missing=True);ROOT='/v/block'
CORE,GIB,A10=.0000131,.00000222,.000553 # dollars a second, list price
def spent():# processor seconds this machine has used
    try:return int(open('/sys/fs/cgroup/cpu.stat').read().split()[1])/1e6
    except Exception:pass
    import glob;n=0
    for f in glob.glob('/proc/[0-9]*/stat'):
        try:q=open(f).read().rsplit(')',1)[1].split();n+=sum(int(x) for x in q[11:15])
        except Exception:pass
    return n/os.sysconf('SC_CLK_TCK')
@app.cls(image=CPU_IMAGE,cpu=(4,40),memory=(16384,98304),volumes={'/v':vol},timeout=3000,max_containers=1,scaledown_window=1200)
@modal.concurrent(max_inputs=6)
class Cams: # one machine, several openings of the game side by side, each for one hour of the day
    name:str=modal.parameter()
    @modal.enter()
    def start(s):
        import time,shutil,threading;s.t0=time.time();s.S={};s.lock=threading.Lock();s.opened=0;s.most=0.;shutil.copytree(ROOT+'/game/tools/klein','/tmp/klein')
    def get(s,key,hour,query):
        import subprocess,threading,time,sys
        with s.lock:
            q=s.S.get(key)
            if q and q['p'].poll() is None and not q.get('bad'):return q
            if q:q['p'].kill()
            root=f'/tmp/s_{key}_{s.opened}';os.makedirs(root+'/klein',exist_ok=True);p=subprocess.Popen([sys.executable,'-u','/tmp/klein/camera.py',ROOT+'/game',root,hour,query],stdin=-1,stdout=-1,stderr=subprocess.STDOUT,text=True,cwd='/tmp');s.opened+=1
            q=s.S[key]=dict(p=p,root=root,lock=threading.Lock(),ready=False,born=time.time(),wears={});return q
    def wait(s,q,until):
        import time;L=[]
        while True:
            l=q['p'].stdout.readline()
            if not l:q['bad']=1;return False,'\n'.join(L[-12:])+'\nthe browser stopped'
            l=l.rstrip()
            if l.startswith('@@'):return not l.startswith('@@fail'),'\n'.join(L+[l[2:]])
            L.append(l)
            if until and time.time()>until:q['bad']=1;q['p'].kill();return False,'stopped at the deadline'
    @modal.method()
    def shoot(s,key,hour,query,job,assets,until=0):
        """key: which opening. job: frame, steps, out, or None to only open. assets: {'bristol/paint.webp':bytes}. Gives back every file made."""
        import json,time,shutil
        t=time.time();q=s.get(key,hour,query)
        if job and job.pop('bare',False) and q['wears']:q['bad']=1;q=s.get(key,hour,query) # paint cannot be taken off again: a new opening
        with q['lock']:
            t1=time.time()
            if not q['ready']:
                ok,o=s.wait(q,until)
                if not ok:return dict(ok=False,sec=round(time.time()-t1,1),out=o)
                q['ready']=True;q['open']=round(time.time()-q['born'],1)
            if job is None:return dict(ok=True,sec=round(time.time()-t1,1),out=f"open after {q['open']} s",files={})
            wear=job.pop('wear',{});new={k:v for k,v in wear.items() if q['wears'].get(k)!=v}
            if any(f'{k}/paint.webp' not in assets for k in new):return dict(ok=False,sec=0,out='this opening does not have the paint',files={})
            job['steps']=[dict(do='attach',ids=[k],rev=v) for k,v in new.items()]+job['steps']
            for f,b in assets.items():os.makedirs(os.path.dirname(f"{q['root']}/klein/{f}"),exist_ok=True);open(f"{q['root']}/klein/{f}",'wb').write(b)
            t2=time.time();q['p'].stdin.write(json.dumps(job)+'\n');q['p'].stdin.flush();ok,o=s.wait(q,until);w=round(time.time()-t2,1);F={}
            if os.path.isdir(q['root']+'/v'):
                for d,_,N in os.walk(q['root']+'/v'):
                    for n in N:F[d[len(q['root']):]+'/'+n]=open(d+'/'+n,'rb').read()
                shutil.rmtree(q['root']+'/v')
            if not ok:q['bad']=1
            q['wears'].update(new)
            return dict(ok=ok,sec=w,out=o,files=F,boot=round(s.t0),opened=s.opened)
    @modal.method()
    def bill(s):
        import time;m=0
        try:m=int(open('/sys/fs/cgroup/memory.peak').read())/2**30
        except Exception:
            import glob
            for f in glob.glob('/proc/[0-9]*/statm'):
                try:m+=int(open(f).read().split()[1])*4096/2**30
                except Exception:pass
        return dict(name=s.name,up=time.time()-s.t0,cpu=spent(),gib=m,opened=s.opened,sessions={k:q.get('open') for k,q in s.S.items()})
@app.cls(image=GPU_IMAGE,gpu=['L40S','A100','A10'],cpu=4,memory=24576,volumes={'/v':vol},timeout=3000,max_containers=1,scaledown_window=200,secrets=[])
@modal.concurrent(max_inputs=2)
class Painter: # loaded once for the block. Two calls overlap: while one is on the card the other unpacks and packs its pictures
    @modal.enter()
    def start(s):
        import sys,threading,time,subprocess;s.t0=time.time();os.environ.update(HF_HOME='/v/hf',PYTORCH_CUDA_ALLOC_CONF='expandable_segments:True');sys.path.insert(0,ROOT+'/game/tools/klein');import klein;s.k=klein;s.p,s.load=klein.load();s.card=threading.Lock();s.use=[];s.words={}
        def watch():
            p=subprocess.Popen(['nvidia-smi','--query-gpu=utilization.gpu,power.draw,memory.used','--format=csv,noheader,nounits','-l','1'],stdout=-1,text=True)
            for l in p.stdout:
                try:s.use.append([time.time()]+[float(x) for x in l.split(',')])
                except Exception:pass
        threading.Thread(target=watch,daemon=True).start()
    @modal.method()
    def paint(s,J,remember=True):
        import time;t=time.time();o=s.k.paint_many(s.p,J,s.card,s.words if remember else None);return dict(sec=round(time.time()-t,1),pictures=o,load=s.load)
    @modal.method()
    def stats(s):
        import time;return dict(up=time.time()-s.t0,load=s.load,use=s.use)
@app.function(image=CPU_IMAGE,cpu=(1,24),memory=(4096,65536),volumes={'/v':vol},timeout=3600,single_use_containers=True)
def block(ids,reuse=True,limit=4.,minutes=60,note='',redo='',only='',verify=True,names={},cost=True,area=''):
    """reuse: Klein pictures that exist in /v/work/<id> are taken as they are, with the same camera places. names: {id: name on the sign} for buildings without settings, they are surveyed first. only='survey': stop after that."""
    import sys;sys.path.insert(0,ROOT+'/game/tools/klein')
    from control import Control
    from blockrun import run,survey,arrange
    folder=ROOT+'/work/'+('_'.join(ids) or re.sub('[^0-9a-z]+','-',area));auto=False;last=None;left_out=[];start=list(ids)
    for k in range(4): # it picks itself up: finished stages are kept, the failed one starts again from the state saved before it, all machines are new
        ctl=Control(folder,limit,minutes,note,redo if not k else '',vol.commit,call=modal.current_function_call_id() or '',steps='block',auto=auto)
        try:
            ids=arrange(ctl,area)[0] if area else survey(ctl,list(start),names,Cams) if names else list(start) # area: every wall there, planned as strips from the saved city
            if only=='survey':return ctl.end('finished')
            ids=[i for i in ids if i not in left_out];r=run(ctl,ids,reuse,verify,Cams,Painter,spent,(CORE,GIB,A10),cost);r['left_out']=left_out;r['restarts']=k;print(ctl.end('finished'));return r
        except KeyboardInterrupt:ctl.end('moved to another machine by the platform');raise # the same call goes on there, the openings stay
        except BaseException as e:
            ctl.cancel();w=f'{type(e).__name__}: {e}'[:400];print(ctl.end(w));stage=str(e).split(' ')[0];who=stage.split(':')[1] if ':' in stage else ''
            if 'deadline' in w or 'limit' in w or k==3:raise
            if stage==last and who in ids and len(ids)>1:left_out.append(who);print('left out after failing twice:',who,flush=True) # one building must not stop the others
            last=stage;note='restarted by itself after: '+w;auto=True
@app.function(image=CPU_IMAGE,cpu=(1,16),memory=(2048,24576),volumes={'/v':vol},timeout=900)
def tool(cmd):
    import subprocess,time;vol.reload();t=time.time();r=subprocess.run(cmd,shell=True,capture_output=True,text=True,cwd='/tmp');vol.commit();return dict(ok=r.returncode==0,sec=round(time.time()-t,1),out=(r.stdout+r.stderr)[-9000:])
