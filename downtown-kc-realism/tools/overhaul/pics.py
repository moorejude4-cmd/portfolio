"""Follow the benchmark route and log every picture the streaming code moves: what, how big, how long."""
import sys,os,time,json,subprocess
from playwright.sync_api import sync_playwright
D=sys.argv[1];port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py',D,str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
SHIM=open('bench.py').read().split('else """',1)[1].split('"""',1)[0]
c=open(D+'/cells.js').read()
def rep(a,b):
    global c;assert c.count(a)==1,a;c=c.replace(a,b)
nm="String(p.t.name||p.orig?.src||p.orig?.tagName||'?').slice(-60)"
rep("if(p.busy)return;p.busy=true;","if(p.busy)return;p.busy=true;const _t=performance.now(),_n="+nm+";")
rep("    p.busy=false;\n  }","    p.busy=false;(window.__pl??=[]).push(['bring',Math.round(_t),Math.round(performance.now()-_t),_n,p.w,p.h,l,!!p.full]);\n  }")
rep("p.packing=true;packing++;","p.packing=true;packing++;const _t=performance.now(),_k=im.tagName;")
rep("console.warn('Picture not packed',e);}packing--;","console.warn('Picture not packed',e);}packing--;(window.__pl??=[]).push(['pack',Math.round(_t),Math.round(performance.now()-_t),String(p.t.name||im.src||_k).slice(0,90),p.w,p.h,_k]);")
rep("function drop(p){if(p.busy||p.have<0)return false;","window.__pics=pics;function drop(p){if(p.busy||p.have<0)return false;")
s=open(D+'/diag14.js').read()
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog'])
    pg=b.new_context(viewport={'width':200,'height':300},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(120000);er=[];pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.add_init_script(SHIM);pg.route('**/cells.js',lambda r:r.fulfill(body=c,content_type='text/javascript'))
    pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&time=day&far=built&sound=off&bench=fixed',wait_until='domcontentloaded');pg.wait_for_function('document.querySelector("#start").disabled===false',polling=300);pg.evaluate("document.querySelector('#start').click()");t0=pg.evaluate('performance.now()');print('start',round(t0),flush=True);time.sleep(1);X=pg.evaluate("[...__pics.values()].filter(p=>!p.full).map(p=>[String(p.t.name||p.orig?.src||'?').slice(0,90),p.w,p.h,!!p.blob])");print('plain',len(X),sorted(X,key=lambda x:-x[1]*x[2])[:14],flush=True);[(time.sleep(4),pg.evaluate('1')) for _ in range(15)]
    L=pg.evaluate('__pl');
    json.dump(dict(t0=t0,log=L,plain=X),open('perf/pics.json','w'));L=[[k,round((t-t0)/1000,1),*r] for k,t,*r in L]
    print('streamed pictures not compressed',len(X),'biggest',sorted(X,key=lambda x:-x[1]*x[2])[:14])
    print('PACKS');[print(x) for x in L if x[0]=='pack' and x[1]>0][:40]
    print('BRINGS 10-40 s');[print(x) for x in L if x[0]=='bring' and 10<x[1]<40]
    print(er[:3]);b.close()
finally:srv.kill()
