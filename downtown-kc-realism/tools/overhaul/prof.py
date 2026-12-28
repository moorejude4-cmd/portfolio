import sys,os,time,json,subprocess,collections
from playwright.sync_api import sync_playwright
D=sys.argv[1];Q=sys.argv[2] if len(sys.argv)>2 else '';port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py',D,str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
try:
  with sync_playwright() as p:
    ex='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog'])
    ctx=b.new_context(viewport={'width':402,'height':760},has_touch=True,is_mobile=True);pg=ctx.new_page();pg.set_default_timeout(300000);pg.add_init_script(path='probe.js');c=ctx.new_cdp_session(pg);c.send('Profiler.enable');c.send('Profiler.setSamplingInterval',{'interval':1000});c.send('Profiler.start')
    pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&time=day&far=built&sound=off{Q}',wait_until='domcontentloaded');pg.wait_for_function('__m.start!==null',polling=200);P=c.send('Profiler.stop')['profile'];print('controls',round(pg.evaluate('__m.start')/1000,1),'first frame',round(pg.evaluate('__m.firstTex')/1000,1),'hints',pg.evaluate('__m.hint.slice(0,2)'));b.close()
finally:srv.kill()
N={n['id']:n for n in P['nodes']};par={}
for n in P['nodes']:
    for ch in n.get('children',[]):par[ch]=n['id']
self_=collections.Counter()
for s,d in zip(P['samples'],P['timeDeltas']):self_[s]+=d/1000
nm=lambda n:(n['callFrame']['functionName'] or '(anon)')+' '+n['callFrame']['url'].split('/')[-1].split('?')[0]+':'+str(n['callFrame']['lineNumber']+1)
S=collections.Counter();T=collections.Counter();F=collections.Counter()
for i,ms in self_.items():
    S[nm(N[i])]+=ms;k=i;seen=set();fs=set()
    while k is not None:
        q=nm(N[k]);
        if q not in seen:T[q]+=ms;seen.add(q)
        f=N[k]['callFrame']['url'].split('/')[-1].split('?')[0]
        if f not in fs:F[f]+=ms;fs.add(f)
        k=par.get(k)
print('SELF');[print(f'  {v:7.0f} {k}') for k,v in S.most_common(22)]
print('TOTAL');[print(f'  {v:7.0f} {k}') for k,v in T.most_common(75) if '(root)' not in k]
print('FILE');[print(f'  {v:7.0f} {k}') for k,v in F.most_common(28)]
