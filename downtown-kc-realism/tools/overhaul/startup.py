"""Startup of one build: python startup.py DIR LABEL [mbps latency_ms] [query]. Cold cache, then warm cache in the same browser."""
import sys,os,time,json,subprocess
from playwright.sync_api import sync_playwright
D,L=sys.argv[1:3];rate,lat=(sys.argv[3:5]+['50','40'])[:2] if len(sys.argv)>4 else('50','40');Q=sys.argv[5] if len(sys.argv)>5 else '';port=9000+os.getpid()%900
srv=subprocess.Popen(['python3','srv.py',D,str(port),rate,lat],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7);out={}
try:
  with sync_playwright() as p:
    import tempfile,shutil;prof=tempfile.mkdtemp();ex='/usr/bin/google-chrome'
    for run in os.environ.get('RUNS','cold,warm').split(','):
      ctx=p.chromium.launch_persistent_context(prof,**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,viewport={'width':402,'height':760},device_scale_factor=1,has_touch=True,is_mobile=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog','--disable-hang-monitor'])
      pg=ctx.new_page();pg.set_default_timeout(300000);pg.add_init_script(path='probe.js');c=ctx.new_cdp_session(pg);c.send('Network.enable');N={};bad=[]
      c.on('Network.responseReceived',lambda e:N.setdefault(e['requestId'],{}).update(url=e['response']['url'],cache=e['response'].get('fromDiskCache',False) or e['response'].get('fromPrefetchCache',False),status=e['response']['status'],mime=e['response']['mimeType']))
      c.on('Network.requestServedFromCache',lambda e:N.setdefault(e['requestId'],{}).update(mem=True))
      c.on('Network.loadingFinished',lambda e:N.setdefault(e['requestId'],{}).update(wire=e['encodedDataLength'],end=e['timestamp']))
      c.on('Network.dataReceived',lambda e:N.setdefault(e['requestId'],{}).update(raw=N.get(e['requestId'],{}).get('raw',0)+e['dataLength']))
      pg.on('pageerror',lambda e:bad.append(str(e)[:200]));pg.on('console',lambda m:bad.append(m.text[:300]) if (m.type=='error' or 'prepar' in m.text) and 'ERR_' not in m.text and '404' not in m.text else None)
      pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&time=day&far=built&sound=off{Q}',wait_until='domcontentloaded')
      pg.wait_for_function('__m.start!==null',polling=200);t0=pg.evaluate('performance.now()')
      try:pg.wait_for_function('!window.__kc||__kc.prepared',polling=300,timeout=240000)
      except Exception:bad.append('background preparation did not finish in 240 s')
      m=pg.evaluate("()=>({...__m,kc:window.__kc||null,url:location.search,gpu:!!window.__dev,entries:performance.getEntriesByType('resource').map(r=>[r.name.split('/').slice(3).join('/').split('?')[0],Math.round(r.startTime),Math.round(r.responseEnd),r.transferSize,r.encodedBodySize,r.decodedBodySize])})")
      seen=[n for n in N.values() if 'url' in n and 'localhost' in n['url']];urls={}
      for n in seen:urls[n['url'].split('?')[0]]=urls.get(n['url'].split('?')[0],0)+1
      S=m['start'];r=dict(renderer='webgpu' if 'webgpu' in m['url'] and m['gpu'] else 'FALLBACK',requests=len(seen),cache_hits=sum(1 for n in seen if n.get('cache') or n.get('mem')),not_modified=sum(1 for n in seen if n.get('status')==304),wire_MB=round(sum(n.get('wire',0) for n in seen if not n.get('cache') and not n.get('mem'))/1048576,2),encoded_MB=round(sum(e[4] for e in m['entries'])/1048576,2),decoded_MB=round(sum(e[5] for e in m['entries'])/1048576,2),repeated={k.split('/',3)[-1]:v for k,v in urls.items() if v>1},
        first_frame_s=round((m['firstTex'] or 0)/1000,1),controls_s=round(S/1000,1),prepared_s=round((m['kc'] or {}).get('prepared',S)/1000,1) if m['kc'] else round(S/1000,1),last_byte_before_controls_s=round(max([e[2] for e in m['entries'] if e[2]<=S]+[0])/1000,1),
        sync_pipelines_before_controls=sum(1 for x in m['sync'] if x[0]<=S),sync_pipelines_after=sum(1 for x in m['sync'] if x[0]>S),sync_pipeline_ms=round(sum(x[1] for x in m['sync'])),async_pipelines=m['async'],uploads=m['uploads'],upload_MB=round(m['uploadBytes']/1048576),upload_call_ms=round(m['upMs']),
        long_tasks_before=[sum(1 for x in m['long'] if x[0]<=S),sum(x[1] for x in m['long'] if x[0]<=S),max([x[1] for x in m['long'] if x[0]<=S]+[0])],long_tasks_after=[sum(1 for x in m['long'] if x[0]>S),sum(x[1] for x in m['long'] if x[0]>S),max([x[1] for x in m['long'] if x[0]>S]+[0])],heap_peak_MB=max([h[1] for h in m['heap']]+[0]) or None,errors=bad[:4],hints=m['hint'][:3]+m['hint'][-2:])
      if run=='cold':json.dump(dict(entries=m['entries'],sync=m['sync'],kc=m['kc'],hint=m['hint']),open(f'perf/{L}_raw.json','w'))
      out[run]=r;print(L,run,json.dumps(r),flush=True);ctx.close()
    shutil.rmtree(prof,ignore_errors=True)
finally:srv.kill()
os.makedirs('perf',exist_ok=True);json.dump(out,open(f'perf/{L}.json','w'),indent=1)
