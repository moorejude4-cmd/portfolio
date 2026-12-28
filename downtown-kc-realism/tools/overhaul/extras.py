"""Checks the frame-rate cap in the real frame loop (drawing itself switched off so the loop can run at full speed), and that graphics timing returns real values."""
import sys,os,time,json,subprocess
from playwright.sync_api import sync_playwright
port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py','game',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
SHIM=open('bench.py').read().split('else """',1)[1].split('"""',1)[0]
src=open('game/game.js').read();a='if(pipeline)pipeline.render(elapsed);else';assert src.count(a)==1;cut=src.replace(a,'(window.__n??=[]).push(performance.now());if(window.__nodraw){}else '+a)
A=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog']
out={}
try:
  with sync_playwright() as p:
    def page(q,phone,size=(200,260)):
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,headless=True,args=A);pg=b.new_context(viewport={'width':size[0],'height':size[1]},has_touch=phone,is_mobile=phone).new_page();pg.set_default_timeout(300000);pg.add_init_script(SHIM);pg.route('**/game.js',lambda r:r.fulfill(body=cut,content_type='text/javascript'))
        pg.goto(f'http://localhost:{port}/index.html?far=built&sound=off&time=day{q}',wait_until='domcontentloaded');pg.wait_for_function('document.querySelector("#start").disabled===false',polling=300);return b,pg
    what=sys.argv[1]
    if what=='cap':
        for cap in('native','60','30'):
            b,pg=page(f'&renderer=webgl&quality=medium&cap={cap}',True);pg.tap('#start');pg.evaluate('window.__nodraw=true');pg.wait_for_timeout(6000)
            r=pg.evaluate("""()=>new Promise(done=>{let raf=0,on=true;const t=performance.now();window.__n=[];(function f(){raf++;on&&requestAnimationFrame(f)})();setTimeout(()=>{on=false;const s=(performance.now()-t)/1000,d=__n.slice(1).map((x,i)=>x-__n[i]).sort((a,b)=>a-b);done({drawnPerSecond:+(__n.length/s).toFixed(2),browserPerSecond:+(raf/s).toFixed(2),medianGapMs:+(d[d.length>>1]||0).toFixed(1)})},15000)})""")
            print('cap',cap,r,flush=True);out['cap '+cap]=r;b.close()
    elif what=='raw':
        D=open('game/diag14.js').read();k="then(ms=>{asking=false;";assert k in D
        b,pg=page('&renderer=webgpu&quality=high',True,(120,160)) if 0 else (None,None)
        o=page
        import types
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=A);pg=b.new_context(viewport={'width':120,'height':160},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(300000);pg.add_init_script(SHIM);er=[];pg.on('console',lambda m:er.append(m.text[:200]) if m.type in('error','warning') else None);pg.route('**/game.js',lambda r:r.fulfill(body=cut,content_type='text/javascript'));pg.route('**/diag14.js',lambda r:r.fulfill(body=D.replace(k,k+'(window.__raw??=[]).push([Math.round(performance.now()),ms]);'),content_type='text/javascript'))
        pg.goto(f'http://localhost:{port}/index.html?far=built&sound=off&time=day&renderer=webgpu&quality=high&diag=1',wait_until='domcontentloaded');pg.wait_for_function('document.querySelector("#start").disabled===false',polling=300);pg.wait_for_timeout(60000);print(pg.evaluate('__raw?.slice(-12)'),pg.evaluate('__raw?.length'),[e for e in er if 'ERR_' not in e][:4]);b.close()
    else:
        for rn in('webgpu','webgl'):
            b,pg=page(f'&renderer={rn}&quality=high&diag=1',True,(120,160));pg.wait_for_timeout(45000);r=pg.evaluate('()=>{const r=__kcDiag.report();return {renderer:r.environment.renderer,timing:r.environment.gpuTiming,limits:r.environment.limits.maxSampledTexturesPerShaderStage,adapter:r.environment.adapter,panel:document.body.lastElementChild.innerText.slice(0,420)}}')
            print(rn,json.dumps(r),flush=True);b.close()
finally:srv.kill()
