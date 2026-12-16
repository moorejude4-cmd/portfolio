import asyncio, os, json, math, sys
from playwright.async_api import async_playwright
x,z,ang=[float(a) for a in sys.argv[1:4]]; PTS=json.loads(sys.argv[4])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1,localhost'},args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await (await b.new_context(viewport={'width':960,'height':540})).new_page()
        await pg.goto('http://127.0.0.1:8123/',timeout=90000); await pg.wait_for_function('()=>window.__dbg',timeout=120000); await pg.wait_for_timeout(12000)
        dx,dz=math.sin(math.radians(ang)),-math.cos(math.radians(ang))
        await pg.evaluate("([x,z,dx,dz])=>{const d=window.__dbg;d.player.x=x;d.player.z=z;d.player.y=0.45;window.__cam={p:[x,1.45,z],t:[x+dx*20,1.6,z+dz*20],fov:48};}",[x,z,dx,dz])
        await pg.wait_for_timeout(6000)
        r=await pg.evaluate('''(pts)=>{const d=window.__dbg,T=d.T,rc=new T.Raycaster(),out=[];
          for(const [sx,sy] of pts){rc.setFromCamera(new T.Vector2(sx,sy),d.camera);const vis=o=>{while(o){if(!o.visible)return false;o=o.parent;}return true;};const h=rc.intersectObjects(d.scene.children,true).filter(i=>vis(i.object))[0];
            if(!h){out.push([sx,sy,'none']);continue;}let n=[],o=h.object;while(o&&n.length<3){if(o.name)n.push(o.name);o=o.parent;}
            out.push([sx,sy,h.distance.toFixed(1),n.join(' < '),h.point.toArray().map(v=>v.toFixed(1)).join(',')]);}return out;}''',PTS)
        for row in r: print(row)
        await b.close()
asyncio.run(main())
