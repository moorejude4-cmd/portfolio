"""Isolated local render check for the 150/170 m mask. Requires a local server on 8123."""
import os,json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface'])
 for gpu in [False,True]:
    page=b.new_page()
    page.route('**/*',lambda r:r.abort() if not r.request.url.startswith('http://127.0.0.1:8123/') else r.fulfill(body='',content_type='application/javascript') if r.request.url.endswith('/game.js') else r.continue_())
    page.goto('http://127.0.0.1:8123/?quality=low')
    result=page.evaluate("""async useGPU=>{
      const T=await import('./vendor/three.module.js'),hybrid=await import('./hybrid.js');
      const api=useGPU?await import('./gpu.js'):null;
      const r=useGPU?await api.openGPU(document.createElement('canvas')):new T.WebGLRenderer();
      r.setSize(32,32);
      const scene=new T.Scene(),city=new T.Group(),anchor=new T.Group();
      city.userData.landmarks=[{group:anchor,center:{x:0,z:0}}];
      const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
      camera.position.z=2;
      const target=useGPU?new T.RenderTarget(32,32):new T.WebGLRenderTarget(32,32);r.setRenderTarget(target);
      const pipeline=useGPU?await api.pipeline(r,scene,camera,null):{render(){r.render(scene,camera)}};
      const prepare=useGPU?api.materials(r):()=>{};
      const results={};
      for(const mode of ['tiles','surface','fixture']){
        const m=new T.MeshBasicMaterial({color:0xff0088});hybrid.radial(m,mode);
        const plane=new T.Mesh(new T.PlaneGeometry(2,2),m);prepare(plane);scene.add(plane);
        const states=[];
        for(const [x,live] of [[10,true],[149,true],[151,true],[169,true],[171,true],[190,false]]){
          hybrid.updateHybrid(city,{x,z:0},live);pipeline.render();
          const bytes=useGPU?await r.readRenderTargetPixelsAsync(target,16,16,1,1):new Uint8Array(4);
          if(!useGPU)r.readRenderTargetPixels(target,16,16,1,1,bytes);
          states.push(+(bytes[0]>128));
        }
        results[mode]=states;scene.remove(plane);
      }
      return results;
    }""",gpu)
    print('webgpu' if gpu else 'webgl',json.dumps(result),flush=True)
    assert result=={'tiles':[0,0,1,1,1,1],'surface':[1,1,0,0,0,1],'fixture':[1,1,1,1,0,1]}
    page.close()
 b.close()
