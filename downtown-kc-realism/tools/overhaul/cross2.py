"""What one frame costs when the game changes renderer at the edge of the block. python cross.py DIR"""
import sys,os,time,json,subprocess
from playwright.sync_api import sync_playwright
D=sys.argv[1];port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py',D,str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
SHIM=open('bench.py').read().split('else """',1)[1].split('"""',1)[0]+"""
(()=>{const C=window.__c={};const w=(o,k)=>{const f=o[k];o[k]=function(...a){const t=performance.now();try{return f.apply(this,a);}finally{const e=C[k]??=[0,0];e[0]++;e[1]+=performance.now()-t;}}};
for(const k of ['createBindGroup','createBuffer','createTexture','createRenderPipeline','createRenderPipelineAsync','createShaderModule','createBindGroupLayout','createSampler'])w(GPUDevice.prototype,k);for(const k of ['writeBuffer','writeTexture','copyExternalImageToTexture','submit'])w(GPUQueue.prototype,k);})();"""
A='  let previous=performance.now(),acc=0;const fixed=1/90;'
s=open(D+'/game.js').read();assert A in s;s=s.replace(A,A+'\n  window.__d={player,go(y,p){yaw=y;pitch=p;first=true;},renderer};')
a='if(pipeline)pipeline.render(elapsed);else';assert s.count(a)==1
s=s.replace('requestAnimationFrame(frame);\n  }\n  requestAnimationFrame(frame);','window.__log&&__log.push([performance.now()-__f0,JSON.parse(JSON.stringify(__c))]);requestAnimationFrame(frame);\n  }\n  requestAnimationFrame(frame);').replace('  function frame(now){','  function frame(now){window.__f0=performance.now();if(window.__c)for(const k in __c)delete __c[k];if(window.__todo){window.__todo();window.__todo=null;}',1);assert '__log.push' in s
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog'])
    pg=b.new_context(viewport={'width':200,'height':300},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(400000);er=[];pg.on('console',lambda m:er.append(m.text[:200]) if m.type in('error','warning') and 'prel' not in m.text and '404' not in m.text else None);pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.add_init_script(SHIM);pg.route('**/game.js',lambda r:r.fulfill(body=s,content_type='text/javascript'))
    pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&time=day&far=built&sound=off&adaptive=off',wait_until='domcontentloaded');pg.wait_for_function('document.querySelector("#start").disabled===false',polling=300);pg.tap('#start');pg.wait_for_function('__kc.prepared',polling=500)
    def go(n,x,z,y,k=6):
        pg.evaluate(f'()=>{{__log=[];__todo=()=>{{__d.player.x={x};__d.player.z={z};__d.go({y},.03);}}}}');pg.wait_for_function(f'__log.length>={k}',polling=100);L=pg.evaluate('__log')
        print(n,'script ms per frame',[round(l[0]) for l in L[:k]]);print('    worst frame:',{q:[v[0],round(v[1])] for q,v in max(L[:k],key=lambda l:l[0])[1].items()},flush=True)
    import math
    R=json.load(open(D+'/assets/bench-route.json'));R=R if isinstance(R,list) else R
    P=pg.evaluate("fetch('./assets/bench-route.json').then(r=>r.json()).then(r=>Array.isArray(r)?r:(r.points||r.path||Object.values(r).find(Array.isArray)))")
    pt=lambda t:min(P,key=lambda q:abs(q[0]-t))
    for t in (12,16,20,32):
        q=pt(t);a=pt(t+.4);go(f't={t} at {q[1]:.0f},{q[2]:.0f}',q[1],q[2],math.atan2(a[1]-q[1],-(a[2]-q[2])),5);[(time.sleep(2),print('   links',pg.evaluate('JSON.stringify(__kc.shaders.links)'),flush=True)) for _ in range(4)] if t==16 else time.sleep(2)
    print('stats',pg.evaluate('__kc.shaders&&JSON.stringify(__kc.shaders).slice(0,500)'),er[:5]);b.close()
finally:srv.kill()
