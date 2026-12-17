"""Derived from tools/review/cam.py. Serve unpatched game on port 8123. Patch only the review page in memory."""
import base64,asyncio,os,json,sys,time,pathlib
from playwright.async_api import async_playwright
V={'Midland':[-80,2.3,-119,-99,9,-135,62],'Mainstreet':[-90,2.3,39,-110,9,71,58],'Yard-House':[-84,2.3,-97,-111,5,-69,54],'14th-Street':[-81,1.9,58,-12,4,61,62],'KC-Live':[48,2.5,-1,43,4,-22,66]}
out=pathlib.Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
url=sys.argv[2]; N=int(sys.argv[3]); views=sys.argv[4:] or list(V)
mobile='mobile' in str(out)
async def main():
 async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--disable-dev-shm-usage',*(['--disable-vulkan-surface','--use-vulkan=swiftshader'] if 'webgpu' in url else [])])
    pg=await (await b.new_context(viewport={'width':390,'height':780} if mobile else {'width':960,'height':540},has_touch=mobile,is_mobile=mobile,device_scale_factor=2 if mobile else 1)).new_page()
    pg.on('pageerror',lambda e:print('ERROR',e,flush=True))
    pg.on('console',lambda m:print(m.type,m.text[:1800],flush=True) if m.type in ('warning','error') and 'GL Driver' not in m.text and 'http' not in m.text[:10] else None)
    async def route(r):
        if not r.request.url.startswith('http://127.0.0.1:8123/'): return await r.abort()
        if not r.request.url.endswith('/game.js'):return await r.continue_()
        resp=await r.fetch();s=await resp.text()
        if 'window.__dbg' not in s:
            patch=pathlib.Path('tools/review/debug-hooks.patch').read_text().splitlines()
            s=s.replace(patch[1][2:],patch[3][2:]).replace('    life?.(camera,',patch[-1][2:]+'\n    life?.(camera,') if 'life?.(camera,' in s else s.replace(patch[1][2:],patch[3][2:]).replace('    sun.target.position.copy(chest);',patch[-1][2:]+'\n    sun.target.position.copy(chest);')
        s=s.replace('  const resize=','  Object.assign(window.__dbg,{renderer,pipeline,sun});window.ready=performance.now();window.samples=[];window.errs=0;canvas.addEventListener("webglcontextlost",()=>window.errs++);renderer.info.autoReset=false;\n  const resize=').replace('function frame(now){','function frame(now){if(window.freeze){previous=now;requestAnimationFrame(frame);return;}renderer.info.reset();const begin=performance.now();').replace('    requestAnimationFrame(frame);','''    const info=renderer.info.render;window.samples.push([begin,info.drawCalls??info.calls,info.triangles,performance.now()-begin]);if(!window.firstDraw)window.firstDraw=performance.now();
    if(window.samples.length>=(window.limit||3)){window.freeze=true;if(window.__cam)window.snapshotKC=canvas.toDataURL();}requestAnimationFrame(frame);''')
        await r.fulfill(response=resp,body=s)
    await pg.route('**/*',route)
    await pg.goto(url,timeout=120000)
    await pg.wait_for_function('()=>window.samples?.length>=2',timeout=180000)
    res=await pg.evaluate('''()=>{const d=window.__dbg,g=d.renderer.isWebGLRenderer?d.renderer.getContext():null;return {browser:navigator.userAgent,renderer:g?g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL):d.renderer.backend.constructor.name,ready,firstDraw,firstReturn:samples[1][0],size:[view.width,view.height],revision:d.T.REVISION,resources:performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0),meshes:d.localCity.children.length}}''')
    print(res,flush=True)
    if os.getenv("PROFILE"):print(await pg.evaluate("""()=>{const a=[];__dbg.localCity.traverse(o=>{if(o.isMesh)a.push([Math.round((o.geometry.index?.count||o.geometry.attributes.position.count)*(o.count||1)/3),o.name,o.count])});return a.sort((a,b)=>b[0]-a[0]).slice(0,22)}"""))
    await pg.evaluate("document.querySelector('#start').click()")
    await pg.add_style_tag(content='body>:not(#view){visibility:hidden!important} #view{visibility:visible!important}')
    for key in views:
        await pg.evaluate("""([x,y,z,tx,ty,tz,f])=>{const d=window.__dbg;d.player.x=x;d.player.z=z;d.player.y=.45;window.__cam={p:[x,y,z],t:[tx,ty,tz],fov:f};window.limit="""+str(N+4)+""";window.samples=[];window.freeze=false}""",V[key])
        await pg.wait_for_function('n=>samples.length>=n',arg=N+4,timeout=240000)
        data=await pg.evaluate('''n=>({samples:samples.slice(3,4+n),losses:errs,view:__cam,size:[view.width,view.height],position:__dbg.camera.position.toArray()})''',N)
        res[key]=data
        print(key,data,flush=True)
        (out/'stats.json').write_text(json.dumps(res,indent=2))
        (out/(key+'.png')).write_bytes(base64.b64decode((await pg.evaluate('snapshotKC')).split(',')[1]))
    await b.close()
asyncio.run(main())
