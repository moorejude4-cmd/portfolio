"""Records the order and size of every file each kind of visitor loads before the controls work."""
import sys,os,time,json,subprocess
from playwright.sync_api import sync_playwright
def rec(D,phone,tm='day'):
    port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py',D,str(port),'50','40'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7);N={}
    with sync_playwright() as p:
        ex='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog'])
        pg=b.new_context(viewport={'width':402,'height':760},**(dict(has_touch=True,is_mobile=True) if phone else {})).new_page();pg.set_default_timeout(200000);pg.add_init_script(path='probe.js');c=pg.context.new_cdp_session(pg);c.send('Network.enable')
        c.on('Network.requestWillBeSent',lambda e:N.setdefault(e['requestId'],{}).update(u=e['request']['url'],t=e['timestamp'],kind=e.get('type')));c.on('Network.loadingFinished',lambda e:N.setdefault(e['requestId'],{}).update(w=e['encodedDataLength'],e=e['timestamp']))
        pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&time={tm}&far=built&sound=off',wait_until='domcontentloaded');pg.wait_for_function("window.__kc&&__kc.t['city built']",polling=200);b.close()
    srv.kill();t0=min(n['t'] for n in N.values() if 't' in n);return [(round(n['t']-t0,2),round(n.get('e',0)-t0,2),n.get('w',0),n.get('kind'),n['u'].split('/',3)[-1].split('?')[0]) for n in sorted((n for n in N.values() if 't' in n and 'localhost' in n['u']),key=lambda n:n['t'])]
R={k:rec('game',k=='phone') for k in('phone','desktop')};json.dump(R,open('perf/order.json','w'))
for k,L in R.items():
    print(k,len(L),round(sum(x[2] for x in L)/1048576,1),'MB, last',max(x[1] for x in L));import collections
    for t in range(0,16):
        w=[x for x in L if t<=x[0]<t+1];print('  start',t,'s:',len(w),'files',round(sum(x[2] for x in w)/1048576,1),'MB',[x[4].split('/')[-1][:24] for x in sorted(w,key=lambda x:-x[2])[:4]])
