import os,time,json,subprocess
from playwright.sync_api import sync_playwright
port=9000+os.getpid()%900;srv=subprocess.Popen(['python3','srv.py','game',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7);SHIM=open('bench.py').read().split('else """',1)[1].split('"""',1)[0]
U=f'http://localhost:{port}/index.html?far=built&sound=off&time=day&quality=high&bench=adaptive'
FAKE="const A=GPUAdapterInfo.prototype;Object.defineProperty(A,'isFallbackAdapter',{get:()=>false});" # make this machine pass for a phone with a real chip
try:
  with sync_playwright() as p:
    import tempfile;prof=tempfile.mkdtemp()
    def visit(kill,label):
        x=p.chromium.launch_persistent_context(prof,executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,headless=True,viewport={'width':402,'height':714},has_touch=True,is_mobile=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog'])
        pg=x.new_page();pg.set_default_timeout(120000);pg.add_init_script(SHIM+FAKE);pg.goto(U,wait_until='domcontentloaded');pg.wait_for_function('document.querySelector("#start").disabled===false',polling=300)
        r=pg.evaluate('(()=>{const r=__kcDiag.report();return {renderer:r.environment.renderer,flags:r.flags,last:r.lastVisitEndedEarly,panel:[...document.body.children].at(-1).innerText.slice(0,150)}})()');print(label,json.dumps(r),flush=True)
        if kill:
            pg.evaluate("document.querySelector('#start').click()");time.sleep(16);subprocess.run("pkill -9 chrome",shell=True);time.sleep(2)
            try:x.close()
            except Exception:pass
        else:pg.goto('about:blank');time.sleep(7);x.close()
    visit(True,'1 full, then killed');visit(False,'2 after the kill');visit(False,'3 next visit')
finally:srv.kill()
