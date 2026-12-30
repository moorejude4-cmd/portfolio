"""Loads and drops every Klein picture over and over with the game's own store and watches the browser's graphics process.
It has to stay level: pictures on their way to the card once piled up for as long as someone walked (30 December, 2.1 GB in 12 trips).
    python tests/memory.py            needs playwright and a Chrome. Takes about a minute and one GB"""
import glob,json,os,shutil,subprocess,sys,tempfile,time
from playwright.sync_api import sync_playwright
G=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));D=tempfile.mkdtemp();PORT=8197
for f in('vendor','klein-store.js','squeeze.js'):os.symlink(f'{G}/{f}',f'{D}/{f}')
os.symlink(G+'/assets/klein',D+'/k');open(D+'/index.html','w').write('<!doctype html><canvas></canvas>')
F=[f[len(D):] for k in('*.webp','guide.png') for f in sorted(glob.glob(f'{D}/k/*/{k}'))]
def graphics():
    P={int(a[0]):(int(a[1]),int(a[2]),a[3]) for a in(l.split(None,3) for l in subprocess.run(['ps','-eo','pid,ppid,rss,args'],capture_output=True,text=True).stdout.splitlines()[1:])}
    def mine(p):
        while p in P and p>1:
            if p==os.getpid():return True
            p=P[p][0]
    return sum(s for p,(_,s,l) in P.items() if '--type=gpu-process' in l and mine(p))//1024
JS="""async([F,n])=>{const G=await import('/vendor/three.webgpu.js');if(!window.S){window.R=new G.WebGPURenderer({canvas:document.querySelector('canvas')});await R.init();window.S=await (await import('/klein-store.js')).makeStore(R,{walls:10,paintLayers:2,guideLayers:2,pack:false});window.q=[];window.k=0;}
 for(let i=0;i<n;i++){const u=F[(k++*7)%F.length],im=await createImageBitmap(await fetch(u).then(r=>r.blob()),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  if(u.includes('guide')){S.putGuide(im)?.free();im.close();continue;}let s;while(!(s=await S.putPaint(im))&&q.length)q.shift().free();im.close();if(s)q.push(s);while(q.length>2)q.shift().free();}
 await new Promise(r=>setTimeout(r,300));}"""
web=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--directory',D],stdout=-3,stderr=-3);time.sleep(.6)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-webgpu-adapter=swiftshader']);g=b.new_page();g.goto(f'http://localhost:{PORT}/');o=[]
        for _ in range(8):g.evaluate(JS,[F,30]);o.append(graphics())
        b.close()
finally:web.kill();shutil.rmtree(D,ignore_errors=True)
grown=min(o[5:])-min(o[2:5]);print('graphics process, MB, after every 30 pictures:',o);print('OK' if grown<60 else f'FAIL: grew by {grown} MB');sys.exit(grown>=60)
