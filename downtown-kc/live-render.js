import * as T from './vendor/three.module.js';
import {RGBELoader} from './vendor/addons/loaders/RGBELoader.js';
import {EffectComposer} from './vendor/addons/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/addons/postprocessing/RenderPass.js';
import {SAOPass} from './vendor/addons/postprocessing/SAOPass.js';
import {OutputPass} from './vendor/addons/postprocessing/OutputPass.js';

// West is -X and south is +Z in the game.
export const sunDirection=new T.Vector3(-.425,.80,.425).normalize();
export async function installEnvironment(renderer,scene){
  const generator=new T.PMREMGenerator(renderer);
  generator.compileEquirectangularShader();
  const hdri=await new RGBELoader().loadAsync('./assets/wide_street_01_2k.hdr');
  hdri.mapping=T.EquirectangularReflectionMapping;
  const environment=generator.fromEquirectangular(hdri);
  // Rotate the panorama's original solar azimuth onto the southwest key light.
  scene.environmentRotation.y=Math.atan2(sunDirection.x,sunDirection.z)-Math.atan2(.48614,.354799);
  scene.environment=environment.texture;scene.environmentIntensity=1;
  hdri.dispose();generator.dispose();
  return environment;
}
export function createPipeline(renderer,scene,camera,sun){
  const composer=new EffectComposer(renderer),ao=new SAOPass(scene,camera);
  // The scene renders into the composer before it reaches the antialiased canvas.
  const gl=renderer.getContext();
  const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  composer.renderTarget1.samples=composer.renderTarget2.samples=Math.max(0,...Array.from(supported||[]).filter(n=>n<=4));
  Object.assign(ao.params,{saoIntensity:.11,saoScale:160,saoBias:.45,saoKernelRadius:10,
    saoBlurRadius:3,saoBlurStdDev:2,saoBlurDepthCutoff:.001});
  composer.addPass(new RenderPass(scene,camera));composer.addPass(ao);composer.addPass(new OutputPass());
  const iPhone=/iPhone/i.test(navigator.userAgent);
  let slowWindows=0;
  let factor=.5,width=1,height=1,elapsed=0,frames=0;
  function resize(w,h){
    width=w;height=h;composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);
    const ratio=renderer.getPixelRatio()*factor;
    ao.setSize(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)));
    ao.params.saoKernelRadius=20*ratio;
  }
  return {resize,render(dt){
    composer.render(dt);
    if(document.hidden||dt>5){elapsed=frames=slowWindows=0;return;}
    elapsed+=dt;frames++;
    if(elapsed>=2){
      const slow=frames/elapsed<50;
      slowWindows=slow?slowWindows+1:0;
      if(iPhone&&slowWindows>=2&&sun.shadow.mapSize.x>1024){
        sun.shadow.mapSize.set(1024,1024);
        sun.shadow.map?.dispose();sun.shadow.map=null;
        renderer.shadowMap.needsUpdate=true;
      }
      if(slow){
        if(factor>.25){factor=Math.max(.25,factor-.125);resize(width,height);}
      }
      elapsed=frames=0;
    }
  }};
}
