import asyncio, os, json, sys
from playwright.async_api import async_playwright
PTS=json.loads(sys.argv[1])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1,localhost'},args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await (await b.new_context(viewport={'width':320,'height':200})).new_page()
        await pg.goto('http://127.0.0.1:8123/',timeout=90000); await pg.wait_for_function('()=>window.__dbg',timeout=120000); await pg.wait_for_timeout(15000)
        r=await pg.evaluate('''(pts)=>{const d=window.__dbg,T=d.T,rc=new T.Raycaster(),out=[];
          for(const [x,z] of pts){rc.set(new T.Vector3(x,300,z),new T.Vector3(0,-1,0));
            const hs=rc.intersectObjects(d.scene.children,true).filter(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent;}return h.object.isMesh;});
            out.push([x,z,hs.slice(0,3).map(h=>{let o=h.object,n=[];while(o&&n.length<2){if(o.name)n.push(o.name);o=o.parent;}return n.join('<')+'@'+h.point.y.toFixed(2)}).join(' | ')]);}
          return out;}''',PTS)
        for row in r: print(row)
        await b.close()
asyncio.run(main())
