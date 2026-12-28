"""Real memory of the browser's page process while the game starts and walks. python mem.py DIR LABEL [seconds]"""
import sys,os,time,json,subprocess,glob
from playwright.sync_api import sync_playwright
D,L=sys.argv[1:3];S=int(sys.argv[3]) if len(sys.argv)>3 else 75;port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py',D,str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
SHIM=open('bench.py').read().split('else """',1)[1].split('"""',1)[0]
def pss():
    o={}
    for f in glob.glob('/proc/[0-9]*/cmdline'):
        try:
            c=open(f).read()
            if 'chrom' not in c or '--type=' not in c:continue
            k=c.split('--type=')[1].split('\0')[0].split(' ')[0]
            for l in open(f.replace('cmdline','smaps_rollup')):
                if l.startswith('Pss:'):o[k]=o.get(k,0)+int(l.split()[1])/1024
        except Exception:pass
    return o
R=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog'])
    pg=b.new_context(viewport={'width':402,'height':714},device_scale_factor=1,has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(200000);pg.add_init_script(SHIM);t0=time.time()
    pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&time=day&far=built&sound=off&bench=fixed',wait_until='domcontentloaded');on=None
    while time.time()-t0<200:
        m=pss();R.append([round(time.time()-t0,1),round(m.get('renderer',0)),round(m.get('gpu-process',0))])
        if on is None:
            if pg.evaluate("document.querySelector('#start').disabled===false"):pg.evaluate("document.querySelector('#start').click()");on=time.time()
        elif time.time()-on>S:break
        time.sleep(.7)
    c=on-t0;f=lambda a,b_,i:max([r[i] for r in R if a<=r[0]<b_] or [0])
    print(L,'controls',round(c,1),'| page MB before start: peak',f(0,c,1),'| 0-20 s of play',f(c,c+20,1),'| 20-40',f(c+20,c+40,1),'| 40+',f(c+40,999,1),'| end',R[-1][1],'| gpu process peak',f(0,999,2),'end',R[-1][2],flush=True);b.close()
finally:srv.kill()
json.dump(R,open(f'perf/mem_{L}.json','w'))
