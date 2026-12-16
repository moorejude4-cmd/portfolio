"""Capture the authored geometry only. No credentials, remote requests or tile scene."""
import os, asyncio,base64,pathlib
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page()
    pg.on('pageerror',lambda e: print('Error',e))
    async def route(r):
        if not r.request.url.startswith('http://127.0.0.1:8123/') or 'photo-city' in r.request.url or 'ion-config' in r.request.url:return await r.abort()
        if r.request.url.endswith('/game.js'):return await r.fulfill(body='',content_type='application/javascript')
        await r.continue_()
    await pg.route('**/*',route)
    await pg.goto('http://127.0.0.1:8123/')
    await pg.evaluate("""async()=>{
      const T=await import('./vendor/three.module.js'),{loadWorld}=await import('./world.js'),{alignCity}=await import('./geo-frame.js');
      const {installEnvironment,sunDirection}=await import('./live-render.js'),{skyShader}=await import('./climate.js');
      const scene=new T.Scene(),city=new T.Group(),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(256,256);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.84;
      scene.add(city);const {triangles}=await loadWorld(city,{hybrid:true,renderer});alignCity(city,triangles);
      await installEnvironment(renderer,scene);await (await import('./street-level.js')).streetLevel(city);
      const sky=new T.Mesh(new T.SphereGeometry(150,32,16),skyShader(sunDirection));
      const light=new T.DirectionalLight(0xffe4c2,2.45);light.position.copy(sunDirection);
      scene.add(sky,light,new T.HemisphereLight(0xd6e0ef,0xaa9a86,.56));
      const cam=new T.PerspectiveCamera(90,1,.15,160);
      window.capture=(pos)=>{
        sky.position.fromArray(pos);cam.position.copy(sky.position);
        const pixels=[],c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
        c.width=1024;c.height=512;
        for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
          cam.up.set(0,d[1]?0:1,-d[1]);cam.lookAt(cam.position.clone().add(new T.Vector3(...d)));
          renderer.render(scene,cam);ctx.drawImage(renderer.domElement,0,0);
          pixels.push(ctx.getImageData(0,0,256,256).data);
        }
        const data=ctx.createImageData(1024,512);
        for(let j=0;j<512;j++)for(let i=0;i<1024;i++){
          const a=((i+.5)/512-1)*Math.PI,b=(.5-(j+.5)/512)*Math.PI;
          const x=Math.cos(a)*Math.cos(b),y=Math.sin(b),z=Math.sin(a)*Math.cos(b);
          const m=Math.max(Math.abs(x),Math.abs(y),Math.abs(z));
          const [k,u,v]=Math.abs(x)==m?(x>0?[0,z,-y]:[1,-z,-y]):Math.abs(y)==m?(y>0?[2,-x,z]:[3,-x,-z]):z>0?[4,-x,-y]:[5,x,-y];
          const l=4*(Math.min(255,Math.floor(128+128*v/m))*256+Math.min(255,Math.floor(128+128*u/m)));
          data.data.set(pixels[k].subarray(l,l+4),4*(j*1024+i));
        }
        ctx.putImageData(data,0,0);return c.toDataURL('image/jpeg',.94).split(',')[1];
      };
    }""")
    for key,pos in [('main',[-90,3,-97]),('fourteenth',[-73,3,60]),('court',[50,3,-13])]:
        data=await pg.evaluate('p=>capture(p)',pos)
        pathlib.Path('assets/probe-'+key+'.jpg').write_bytes(base64.b64decode(data));print(key,flush=True)
    await b.close()
asyncio.run(main())
