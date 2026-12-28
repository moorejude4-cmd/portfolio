"""The whole job for one building, inside Modal. Deploy once, then:  modal run / call `building(id)`.
Steps: photograph the game > Klein repaints > project > match the light > photograph again > correct > final check pictures and report.
Klein runs on one A10. Everything else is ordinary processors. Every step logs its seconds; the job stops itself at the cost limit."""
import os,modal
CPU_IMAGE=modal.Image.from_id(os.environ.get('KC_CPU_IMAGE','im-BEZZe5ArqK6wNbUXDCtMxX'));GPU_IMAGE=modal.Image.from_id(os.environ.get('KC_GPU_IMAGE','im-nLDxj6ssrcVwSrXm4ZdQbt'))
app=modal.App('klein-buildings');vol=modal.Volume.from_name('klein-buildings',create_if_missing=True);CORES=16
RATE=dict(cpu=CORES*.0000131+32*.00000222,small=8*.0000131+24*.00000222,gpu=.000306+4*.0000131+24*.00000222) # dollars a second, list price
def sh(cmd,cwd='/v/game/tools/klein',env=None):
    import subprocess,time
    t=time.time();r=subprocess.run(cmd,shell=True,cwd=cwd,capture_output=True,text=True,env={**os.environ,**(env or {})});return dict(ok=r.returncode==0,sec=round(time.time()-t,1),out=(r.stdout[-6000:]+('\n'+r.stderr[-3000:] if r.returncode else '')))
@app.function(image=CPU_IMAGE,cpu=CORES,memory=32768,volumes={'/v':vol},timeout=1500,max_containers=5)
def photo(job): # several jobs in one string run one after the other on the same machine, so their frame times can be compared
    vol.reload();R=[sh(f'python stage.py /v/game {j}') for j in job.split()];vol.commit();return dict(ok=all(r['ok'] for r in R),sec=sum(r['sec'] for r in R),out='\n'.join(r['out'] for r in R))
@app.function(image=CPU_IMAGE,cpu=8,memory=24576,volumes={'/v':vol},timeout=1200,max_containers=2)
def work(cmd):vol.reload();r=sh(cmd);vol.commit();return r
@app.function(image=GPU_IMAGE,gpu='A10',cpu=4,memory=24576,volumes={'/v':vol},timeout=1500,max_containers=1)
def klein(jobs):vol.reload();r=sh(f'python klein.py {jobs}',env={'HF_HOME':'/v/hf','PYTORCH_CUDA_ALLOC_CONF':'expandable_segments:True'});vol.commit();return r
@app.function(image=CPU_IMAGE,cpu=1,memory=2048,volumes={'/v':vol},timeout=7200,single_use_containers=True)
def building(id,limit=2.5,steps='base,front,sides,klein,bake,cal,solve,check,again,final'):
    import json,sys,time,shutil;sys.path.insert(0,'/v/game/tools/klein');vol.reload()
    from plan import load as plan,mirrors,shot,zones,side_views,unseen,TIMES
    W=f'/v/work/{id}';BP=f'/v/game/tools/klein/buildings/{id}.json';OUT=f'/v/game/assets/klein/{id}';os.makedirs(W,exist_ok=True);B=plan(BP);cost=[0.];LOG=[]
    def log(x):print(x,flush=True);LOG.append(str(x));open(W+'/log.txt','w').write('\n'.join(LOG));vol.commit()
    def done(name,r,k):
        r=r if isinstance(r,list) else [r];s=sum(q['sec'] for q in r);cost[0]+=s*RATE[k];log(f"== {name}: {round(s)} s, about ${cost[0]:.2f} so far")
        for q in r:log(q['out'][-2600:])
        if not all(q['ok'] for q in r):raise RuntimeError(name+' failed')
        if cost[0]>limit:raise RuntimeError('stopped at the cost limit')
        vol.reload()
    Z=zones(B);keep=dict(do='clear',zone={**Z['clear'],'hide':B['hide']},keep=B.get('keep','^$'));M=mirrors(B)
    def job(name,**k):
        for s in k['steps']:
            if s.get('file'):os.makedirs(os.path.dirname(s['file']),exist_ok=True)
        f=f'{W}/{name}.job.json';json.dump({'frame':B['frame'],'out':f'{W}/{name}.json',**k},open(f,'w'));vol.commit();return f
    S=steps.split(',');wide=[v for v in B['views'] if v['fov']>=50]
    if 'base' in S: # the game as it is: geometry, the views for Klein, and what the glass looks at, at every time of day
        A=[job('m_day',query='&klein=off',steps=[shot(m,W+'/day') for m in M])]
        A+=[job('m_'+t,query='&klein=off',time=t,steps=[shot(m,f'{W}/{t}') for m in M]) for t in TIMES[1:]];done('photographs of the game',list(photo.map(A)),'cpu')
    if 'front' in S:done('photographs of the building',photo.remote(job('base',query='&klein=off',steps=[dict(do='set'),keep,dict(do='export',zone=Z['export'],file=W+'/geo'),dict(do='colors'),*[shot(v,W+'/base') for v in B['views'] if not v.get('keep')]])),'cpu')
    if 'sides' in S:
        done('large side faces',work.remote(f'python sides.py {BP} {W}'),'small');sd=json.load(open(W+'/sides.json'))
        if sd:done('photographs of the side faces',photo.remote(job('sidepics',query='&klein=off',steps=[keep]+[shot(v,W+'/base') for v in sd])),'cpu');a=json.load(open(W+'/base.json'));new=json.load(open(W+'/sidepics.json'))['shots'];a['shots']=[q for q in a['shots'] if q['id'] not in {z['id'] for z in new}]+new;json.dump(a,open(W+'/base.json','w'));vol.commit()
    if 'klein' in S:
        sd=json.load(open(W+'/sides.json'));an=B['anchor'];kp=f'/v/game/tools/klein/buildings/{id}/';ks=lambda n:kp+f'klein_{n}.png' if os.path.exists(kp+f'klein_{n}.png') else f'{W}/klein/{n}.png';gs=lambda n:kp+f'game_{n}.png' if os.path.exists(kp+f'game_{n}.png') else f'{W}/base/{n}.png'
        look=B.get('look','Real old red brick wall with individually varied bricks from orange red to dark burgundy, clearly visible pale mortar joints, slight soot and water stains under the sills, real weathered limestone band with rain streaks, real black painted metal storefront with dust and small scuffs, real window glass with soft reflections of trees and sky over the warm interior.');sign=lambda y:f" and the sign lettering {B['sign']}" if B.get('sign') and y else ''
        same=lambda y:f"Keep the exact camera angle and composition. Keep every window, window bar, sill, door, stone band, storefront frame, brick course{sign(y)} in exactly the same position, size and shape. {look} Soft natural daylight, neutral color, sharp detail everywhere. No people, no cars, no new objects."
        J=[];WH=dict(day='soft bright daylight',overcast='flat grey overcast daylight',golden='low warm golden hour sunlight',blue='blue hour just after sunset, street lamps and windows lit',night='night, dark sky, street lamps, signs and windows lit')
        for t in TIMES:
            for m in M:J.append(dict(out=f'{W}/klein/m_{t}_{m["id"]}.png',src=[f'{W}/{t}/{m["id"]}.png'],prompt=f"Turn this video game render into a real photograph of the same city street seen from a building, {WH[t]}. Keep the exact camera angle and composition: every building, window, tree, canopy, lamp and parked car stays in the same position and size. Real trees with natural leaves, real brick and stone, real sky, true to life color, sharp detail. No people, no moving cars, no text changes, no new objects.",seed=B['seed']))
        # The middle view first, on its own. Every later view starts from the paint that is already there, and nothing Klein invents gets through.
        V=[v['id'] for v in B['views'] if not v.get('keep')];first=[v['id'] for v in B['views'] if v.get('first')];left=[]
        for k,group in enumerate([[n for n in V if n==an],[n for n in V if n in first and n!=an],[n for n in V if n not in first]+[v['id'] for v in sd]]):
            for go in range(3):
                vol.reload();group=[n for n in group if not os.path.exists(f'{W}/klein/{n}.png')]
                if not group and not J:break
                names=','.join(group);C={}
                if group and k:done('existing paint laid into '+names,work.remote(f'python carry.py {BP} {W} {names}'),'small');C=json.load(open(W+'/carry.json'))
                for n in group:
                    src=[f'{W}/base/{n}.png']+([f'{W}/carry/{n}.png'] if k else []);J.append(dict(out=f'{W}/klein/{n}.png',src=src,seed=B['seed']+go,prompt=f"Turn this video game render into a real photograph of the same building, a {B['kind']}. "+same(True) if not k else f"Image 1 is a video game render of a {B['kind']}. Image 2 is the same view with a real photograph already laid over most of the building. Turn the whole view into that one real photograph, continuing the same brick color, mortar, stone, metal and glass over the parts that are still a render. "+same(C[n]['sign'])+" No additional signs or storefronts."))
                json.dump(J,open(W+'/klein_jobs.json','w'));vol.commit();done(f'Klein, {len(J)} pictures: {names}',klein.remote(W+'/klein_jobs.json'),'gpu');J=[]
                if group:done('checked for made up parts',work.remote(f'python guard.py {BP} {W} {names}'),'small')
            vol.reload();miss=[n for n in group if not os.path.exists(f'{W}/klein/{n}.png')];left+=miss
            if miss and k==0:raise RuntimeError('no usable middle view')
        if left:log('LEFT OUT, no usable picture after three tries: '+', '.join(left))
    turn=lambda n,vs,**k:job(n,steps=[keep]+vs,**k)
    if 'bake' in S:done('projection',work.remote(f'mkdir -p {OUT} && rm -f {W}/chroma.npy {W}/contrast.json {W}/gain.npy {W}/tint.json {W}/reflect.json && python mirror.py {BP} {W} {OUT} && python bake.py {BP} {W} {OUT} && python enlist.py {id}'),'small')
    if 'cal' in S:
        A=[]
        for i,(g,sn) in enumerate([(0,.3),(1.5,1),(6,2.5)]):A+=[dict(do='set',gain=g,shine=sn)]+[shot(v,W+'/cal',f'g{i}_') for v in wide]
        done('photographs at three light levels',photo.remote(turn('cal',A)),'cpu')
    re_=f'python mirror.py {BP} {W} {OUT} && python bake.py {BP} {W} {OUT}'
    if 'solve' in S:done('light, tint and reflections solved',work.remote(f'python solve.py {BP} {W} first && {re_}'),'small')
    if 'check' in S:done('photographs with the result',photo.remote(turn('check',[shot(v,W+'/check','v_') for v in wide+json.load(open(W+'/sides.json'))])),'cpu')
    if 'again' in S:done('corrected once more',work.remote(f'python solve.py {BP} {W} again && {re_} && python pack.py {id}'),'small')
    if 'final' in S or 'cost' in S: # frame cost with and without the paint on one machine, and a run past the whole front
        w0=(B.get('walk') or [dict(at=[B['span'][0]+1.5,B['front']-5.8],yaw=1.8)])[0];b0=[dict(do='bench',**{k:p[k] for k in('id','at','yaw')},pitch=p.get('pitch',.03)) for p in B.get('walk',[])]
        PAIR=job('walk',steps=[dict(do='fov0')]+b0+[dict(do='walk',id='street',at=w0['at'],yaw=B.get('run',1.65),frames=72,every=8,file=W+'/final/walk_')])+' '+job('plain',query='&klein=off',steps=[dict(do='fov0')]+b0+[dict(do='play',id='off_'+p['id'],file=f"{W}/final/off_{p['id']}.png",at=p['at'],yaw=p['yaw'],pitch=p.get('pitch',.03)) for p in B.get('walk',[])])
    if 'cost' in S:done('walk and frame cost',photo.remote(PAIR),'cpu')
    if 'final' in S:
        A=[turn('final',[shot(v,W+'/final','v_') for v in B['views']+json.load(open(W+'/sides.json'))])]
        A+=[job('t_'+t,time=t,steps=[dict(do='fov0'),*[dict(do='play',id=p['id'],file=f'{W}/final/{t}_{p["id"]}.png',at=p['at'],yaw=p['yaw'],pitch=p.get('pitch',.03)) for p in B['walk']]]) for t in TIMES if B.get('walk')]
        A+=[job('x_'+t,time=t,steps=[shot(v,W+'/final',t+'_') for v in unseen(B)]) for t in('day','night')]
        A+=[PAIR];done('final photographs',list(photo.map(A)),'cpu');done('score',work.remote(f'python score.py {BP} {W}'),'small')
    log(f'FINISHED {id}, about ${cost[0]:.2f}');return cost[0]
