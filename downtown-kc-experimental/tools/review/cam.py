import asyncio, os, json, sys
from playwright.async_api import async_playwright
V=json.loads(sys.argv[1]); OUT=sys.argv[2]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1,localhost'},args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await (await b.new_context(viewport={'width':960,'height':540})).new_page()
        await pg.goto('http://127.0.0.1:8123/',timeout=90000); await pg.wait_for_function('()=>window.__dbg',timeout=120000); await pg.wait_for_timeout(12000)
        await pg.mouse.click(480,400); await pg.wait_for_timeout(800)
        await pg.add_style_tag(content='body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}')
        for i,(x,y,z,tx,ty,tz,fov) in enumerate(V):
            await pg.evaluate("([x,y,z,tx,ty,tz,f])=>{const d=window.__dbg;d.player.x=x;d.player.z=z;d.player.y=0.45;window.__cam={p:[x,y,z],t:[tx,ty,tz],fov:f};}",[x,y,z,tx,ty,tz,fov])
            await pg.wait_for_timeout(7000); await pg.screenshot(path=f'{OUT}_{i}.png'); print('shot',i,flush=True)
        await b.close()
asyncio.run(main())
