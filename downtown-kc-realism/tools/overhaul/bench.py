"""Runs the in-game benchmark. python bench.py DIR LABEL fixed|adaptive [extra query] [W H] [renderer]"""
import sys,os,time,json,subprocess
from playwright.sync_api import sync_playwright
D,L,M=sys.argv[1:4];X=sys.argv[4] if len(sys.argv)>4 else '';W,H=(int(sys.argv[5]),int(sys.argv[6])) if len(sys.argv)>6 else(402,760);R=sys.argv[7] if len(sys.argv)>7 else 'webgpu';port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py',D,str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
SHIM=open('probe.js').read().replace("try{new PerformanceObserver","0&&(()=>{try{new PerformanceObserver",1) if False else """(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){if(k!=='webgpu')return get.call(this,k,...a);if(this.__ctx)return this.__ctx;const cv=this;let c=null,t=null;return this.__ctx={canvas:cv,configure(x){c=x;t=null;},unconfigure(){c=null},getConfiguration(){return c},getCurrentTexture(){if(!t||t.width!==cv.width||t.height!==cv.height){t?.destroy();t=c.device.createTexture({size:[cv.width,cv.height],format:c.format,usage:(c.usage||16)|16|1|4});}return t;}};};})();"""
try:
  with sync_playwright() as p:
    ex='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog','--enable-precise-memory-info'])
    pg=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(700000);pg.add_init_script(SHIM);er=[]
    pg.on('console',lambda m:er.append(m.text[:300]) if (m.type=='error' or 'prepar' in m.text) and 'ERR_' not in m.text and '404' not in m.text else None);pg.on('pageerror',lambda e:er.append('PAGE '+str(e)[:300]))
    pg.goto(f'http://localhost:{port}/index.html?renderer={R}&quality={os.environ.get('QUAL','high')}&time=day&far=built&sound=off&bench={M}{X}',wait_until='domcontentloaded');pg.wait_for_function('document.querySelector("#start").disabled===false',polling=300);pg.tap('#start')
    try:pg.wait_for_function('window.__kcBench',polling=1000,timeout=330000)
    except Exception as e:er.append('bench did not finish');print('state',pg.evaluate("document.querySelector('#hint').textContent"))
    r=pg.evaluate('window.__kcBench||window.__kcDiag?.report()');r['harness_errors']=er[:6];b.close()
finally:srv.kill()
os.makedirs('perf',exist_ok=True);json.dump(r,open(f'perf/bench_{L}.json','w'),indent=1)
print(L,r['environment']['renderer'],'complete',r['complete'],'flags',r['flags'],'gpuTiming',r['environment']['gpuTiming'],'stage',r['boundPerShaderStage'],'startup',{k:r['startup'][k] for k in('firstFrame_s','controls_s','backgroundPreparationDone_s','graphicsMemoryPeakMB')},'errors',er[:4])
for l in r['laps']:print('  ',l['lap'],json.dumps({k:l[k] for k in('averageFPS','framesDrawn','frameIntervalMs','onePercentLowFPS','scriptMsPerFrame','gpuMsPerFrame','drawCalls','triangles','longTasks','shadersBuiltMidFrame','requests','requestsFromCache','networkMB','requestedAgain','graphicsMemoryMB','scriptMemoryMB','picturesHeld','backgroundShadersDone')}),'res',l['resolution']['lowest'],l['resolution']['highest'],'names',(l['shaderNames'] or [])[:4])
