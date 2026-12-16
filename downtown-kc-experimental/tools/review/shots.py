import asyncio, os, json, math, sys
from playwright.async_api import async_playwright
VIEWS=json.loads(sys.argv[1])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,
            proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1,localhost'},
            args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx=await b.new_context(viewport={'width':430,'height':800},device_scale_factor=2)
        pg=await ctx.new_page(); pg.on('console',lambda m: print('CONSOLE',m.type,m.text[:200]) if m.type in ('error','warning') and 'GL Driver' not in m.text else None)
        await pg.goto('http://127.0.0.1:8123/',timeout=90000)
        await pg.wait_for_function("()=>window.__dbg",timeout=120000)
        await pg.wait_for_timeout(12000); await pg.mouse.click(215,580); await pg.wait_for_timeout(1000)
        for i,(name,x,z,tx,tz,pitch) in enumerate(VIEWS):
            yaw=math.atan2(tx-x,-(tz-z))
            await pg.evaluate("([x,z,y,p])=>{const d=window.__dbg;d.player.x=x;d.player.z=z;d.player.y=0.45;d.setView(y,p);}",[x,z,yaw,pitch])
            await pg.wait_for_timeout(9000); await pg.screenshot(path=f'v_{name}.png'); print(name,flush=True)
        await b.close()
asyncio.run(main())
