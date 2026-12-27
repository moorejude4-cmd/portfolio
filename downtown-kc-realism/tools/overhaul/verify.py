"""Automated verification. python verify.py  ->  verification.json. Static checks, then the running game in both renderers."""
import json,os,re,subprocess,hashlib,sys,glob
import numpy as np
from PIL import Image
G='/home/claude/kc/r/';A=G+'downtown-kc-realism/';R=[];BASE='dc0c602'
def ok(n,c,d=''):R.append(dict(check=n,passed=bool(c),detail=d if isinstance(d,(str,dict,list,int,float)) else str(d)));print('PASS' if c else 'FAIL',n,str(d)[:170],flush=True)
sha=lambda f:hashlib.sha256(open(f,'rb').read()).hexdigest()
git=lambda *a:subprocess.run(['git','-C',G,*a],capture_output=True,text=True).stdout.strip()
# 1 assets exist and open
tex=['b14-'+n for n in('paver.jpg','brick.jpg','stone.jpg','grain.jpg','grain-normal.jpg','ground.jpg','curb.jpg','planter.jpg','planter-normal.jpg','bark.jpg','bark-normal.jpg','mulch.jpg','mulch-normal.jpg','leaves.webp','leaves-normal.jpg','flowers.webp','flowers-normal.jpg','ear.jpg','ear-normal.jpg','iron.png','paint.jpg','cross.jpg','red.jpg')]+['fx-metal.png','fx-cloth.png','fx-litter.webp','fx-walk.jpg','fx-walk-normal.jpg']
F=[A+'assets/textures/'+t for t in tex]+[A+'assets/textures/phone/'+t for t in tex]+[A+'assets/crowd14.webp',A+'assets/crowd14-phone.webp',A+'assets/daylight/awnings.webp']+[A+f'assets/room-{r}.webp' for r in('brgr','bristol','chop','cookies')]
gi=[A+f'assets/gi/{d}{p}-{t}.webp' for d in('','phone/') for p in('ground','walls','reflect') for t in('day','overcast','golden')];miss=[f for f in F+gi if not os.path.exists(f)];ok('generated assets exist',not miss,f'{len(F+gi)} files, missing {len(miss)}')
bad=[]
for f in F+gi:
    try:i=np.asarray(Image.open(f).convert('RGB'));assert i.std()>1.5 and min(i.shape[:2])>=32
    except Exception as e:bad.append((os.path.basename(f),repr(e)[:60]))
ok('generated assets are valid pictures (open, right size, not blank)',not bad,bad or 'all')
nb=[]
for t in tex:
    if 'normal' in t:
        v=np.asarray(Image.open(A+'assets/textures/'+t).convert('RGB')).astype(float)/127.5-1;l=np.linalg.norm(v,axis=2);
        if abs(l.mean()-1)>.05 or v[...,2].mean()<.6:nb.append((t,round(l.mean(),3)))
ok('normal maps are unit length and point outward',not nb,nb or 'all')
P=json.load(open(A+'assets/gi/probes.json'));nx,ny,nz=P['shape'];pb=[]
for t in('day','overcast','golden'):
    a=np.fromfile(A+f'assets/gi/probes-{t}.bin',np.float16).astype(np.float32);pb.append(a.size==nx*ny*nz*6*4 and np.isfinite(a).all() and a.min()>=0 and a.max()>.2)
ok('light probe volumes are complete and finite',all(pb),f'{nx}x{ny}x{nz} cells, 6 directions, 3 times')
L=json.load(open(A+'tools/overhaul/lightmap_layout.json'));ok('lightmap layouts do not overlap',all(v['overlapping_share_of_used']==0 for v in L.values()),L)
# 2 new light is really new: compare with the previous sheets
def lum(f,z=(512,512)):return np.asarray(Image.open(f).convert('L').resize(z)).astype(float)
c=[abs(np.corrcoef(lum(A+f'assets/gi/walls-{t}.webp').ravel(),lum(A+f'assets/textures/b14-bounce-walls-{t}.jpg').ravel())[0,1]) for t in('day','golden')]
ok('new light sheets are not the old ones scaled or renamed',max(c)<.995 and not {sha(f) for f in gi}&{sha(f) for f in glob.glob(A+'assets/textures/b14-*')},dict(correlation_with_old=[round(x,3) for x in c]))
B=[l.split() for l in open(A+'tools/overhaul/bake_sha.txt')];ok('raw Cycles output recorded',len(B)>=27,f'{len(B)} raw sheets hashed')
# 3 FLUX records
J=[json.loads(l) for l in open(A+'tools/overhaul/flux_log.jsonl')];ok('FLUX generation records',len(J)>=70 and all(j.get('sha256') and j.get('prompt') and 'FLUX' in j['model'] for j in J),f"{len(J)} pictures, model {J[0]['model']}, {sum(j['sec'] for j in J):.0f} s of generation")
loc=sum(1 for j in J if os.path.exists(f"/home/claude/fx/out/{j['name']}_{j['seed']}.png") and sha(f"/home/claude/fx/out/{j['name']}_{j['seed']}.png")==j['sha256']);ok('FLUX pictures match their recorded hashes',loc>=70,f'{loc} of {len(J)} matched')
# 4 references and imports
src={f:open(f).read() for f in glob.glob(A+'*.js')};code='\n'.join(src.values());ref=[t for t in tex if t not in code];ok('updated pictures are referenced by game code',not ref,ref or 'all')
im=[]
for f,s in src.items():
    for m in re.findall(r"(?:from|import)\s*\(?['\"](\./[^'\"]+)['\"]",s):
        if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f),m.split('?')[0]))):im.append((os.path.basename(f),m))
ok('no broken imports',not im,im or f'{len(src)} modules')
K=json.load(open(A+'assets/ktx14/list.json'));ok('phone KTX2 files exist',all(os.path.getsize(A+f'assets/ktx14/{k}.ktx2')>500 for k in K),f'{len(K)} files')
# 5 protected things
ok('production game unchanged',not git('diff','--name-only',BASE,'--','downtown-kc') and not git('status','--porcelain','downtown-kc'),'compared with '+BASE);ok('experimental page unchanged',not git('diff','--name-only',BASE,'--','downtown-kc-experimental') and not git('status','--porcelain','downtown-kc-experimental'))
E0=G+'downtown-kc-experimental/';same=lambda p:sha(A+p)==sha(E0+p);av=['assets/Jude_v7.glb']
ok('player character files unchanged',av and all(os.path.exists(E0+p) and same(p) for p in av),av);ok('store lettering unchanged',same('assets/letters14.glb') and same('assets/businesses.json'),'letters14.glb, businesses.json')
sec=subprocess.run(['grep','-rIlE',r'MLY\|[0-9]',A],capture_output=True,text=True).stdout.strip();ok('no Mapillary token in the page',not sec,sec)
# 6 the running game
sys.path.insert(0,'/home/claude/fx')
from kc import Game
for mode,kw in(('webgpu',dict(size=(960,540))),('webgl',{}),('webgl',dict(phone=True,size=(402,760)))):
    n=mode+(' phone size' if kw.get('phone') else '');g=Game(mode=mode,log=False,**kw)
    for y in((1.5708,) if mode=='webgpu' else (1.5708,3.1,4.7124)):g.shot('/tmp/v.png',y,.02,n=2)
    s=g.pg.evaluate("""async()=>{const q=await import('./gi14.js'),f=await import('./fx14.js'),r=await import('./reflections.js'),p=await import('./pack14.js');const b={};__d.scene.traverse(o=>{for(const m of [].concat(o.material||[])){const u=(t,k)=>{const n=t?.name||t?.image?.src||'';if(n)(b[k]??=new Set()).add(o.name);};if(m.userData?.b14?.gi)(b.sheet??=new Set()).add(o.name);if(m.userData?.fx)(b.wear??=new Set()).add(o.name);if(m.name==='FLUX pedestrians')(b.people??=new Set()).add(o.name);if(o.name==='14th raised walk')(b.walk??=new Set()).add(o.name);if(/debris/.test(o.name))(b.litter??=new Set()).add(o.name);if(m.userData?.leaf)(b.leaf??=new Set()).add(o.name);}});return {gpu:__d.renderer.backend?.isWebGPUBackend||false,on:q.gi.on,loaded:q.gi.loaded,sampled:q.gi.sampled,litter:f.fx.litter,reflect:!!r.probe14.map,ktx:p.packed.ktx2.length,bound:Object.fromEntries(Object.entries(b).map(([k,v])=>[k,[...v].slice(0,9)]))}}""")
    mx=g.pg.evaluate('()=>window.__maxTex||0');e=[x for x in g.errors if 'ERR_' not in x and 'accounts.google' not in x];nf=[u for c_,u in g.reqs if c_>=400];g.close()
    ok(f'{n}: no script or shader errors',not e,e[:3] or 'none');ok(f'{n}: no missing files',not nf,nf[:4] or f'{len(g.reqs)} requests')
    ok(f'{n}: new light loaded',s['on'] and len(s['loaded'])>=4,s['loaded']);ok(f'{n}: new light sampled by materials',s['sampled']['sheets']>=6 and s['sampled']['probes']>500,s['sampled']);ok(f'{n}: updated materials bound to intended geometry',all(k in s['bound'] for k in('sheet','wear','people','walk','litter','leaf')),s['bound'])
    if kw.get('phone'):ok(f'{n}: compressed pictures in use',s['ktx']>=20,s['ktx'])
    if mode=='webgpu':ok('WebGPU renderer really in use',s['gpu']);ok('WebGPU materials within the 16-texture limit',mx and mx<=16,mx)
# 7 light really changes the picture
import cv2
d=[float(cv2.absdiff(cv2.imread(f'/home/claude/fx/final/bakeon_{v}.png'),cv2.imread(f'/home/claude/fx/final/bakeoff_{v}.png')).mean()) for v in 'ab'];ok('baked light changes the rendered picture (bake on against off)',min(d)>15,[round(x,1) for x in d])
if os.path.exists(A+'FLUX_PROGRESS.json'):
    q=json.load(open(A+'FLUX_PROGRESS.json'))['requirements'];no=[r['id'] for r in q if r['status']=='VERIFIED COMPLETE' and not r['evidence']];ok('every completed item has evidence',not no,no or f'{len(q)} items')
json.dump(dict(passed=sum(r['passed'] for r in R),total=len(R),checks=R),open('/home/claude/fx/final/verification.json','w'),indent=1);print(sum(r['passed'] for r in R),'of',len(R),'passed')
