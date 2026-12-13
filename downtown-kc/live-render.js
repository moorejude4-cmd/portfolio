import {lightBloom} from './light-bloom.js';
import * as T from './vendor/three.module.js';
import {RGBELoader} from './vendor/addons/loaders/RGBELoader.js';
import {EffectComposer} from './vendor/addons/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/addons/postprocessing/RenderPass.js';
import {GTAOPass} from './vendor/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from './vendor/addons/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from './vendor/addons/postprocessing/SMAAPass.js';
import {OutputPass} from './vendor/addons/postprocessing/OutputPass.js';

// West is -X and south is +Z in the game.
export const sunDirection=new T.Vector3(-.425,.80,.425).normalize();
export async function installEnvironment(renderer,scene){
  const generator=new T.PMREMGenerator(renderer);
  generator.compileEquirectangularShader();
  const hdri=await new RGBELoader().loadAsync('./assets/kloofendal_48d_partly_cloudy_puresky_2k.hdr');
  hdri.mapping=T.EquirectangularReflectionMapping;
  const environment=generator.fromEquirectangular(hdri);
  // Rotate the panorama's original solar azimuth onto the southwest key light.
  scene.environmentRotation.y=Math.atan2(sunDirection.x,sunDirection.z)-0.972544;
  scene.environment=environment.texture;scene.environmentIntensity=1;
  hdri.dispose();generator.dispose();
  return environment;
}
export function createPipeline(renderer,scene,camera,sun){
  const composer=new EffectComposer(renderer);
  const ao=new GTAOPass(scene,camera,1,1,undefined,{radius:1.15,thickness:.8,samples:8});
  ao.blendIntensity=.30;
  const bloom=new UnrealBloomPass(new T.Vector2(1,1),.15,.35,1.05);
  const output=new OutputPass();
  output.material.fragmentShader=output.material.fragmentShader.replace('#ifdef SRGB_TRANSFER',
    'gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))),gl_FragColor.rgb,1.045);\n gl_FragColor.rgb=clamp((gl_FragColor.rgb-.18)*1.08+.18,0.,1.);\n #ifdef SRGB_TRANSFER');
  const beauty=new RenderPass(scene,camera);
  lightBloom(scene,camera,composer,beauty,bloom);
  composer.addPass(beauty);composer.addPass(ao);
  composer.addPass(bloom);composer.addPass(new SMAAPass());composer.addPass(output);
  // AO uses an override normal material. Exclude the photogrammetry from its
  // depth pass so geometry discarded inside 150 m cannot shade the player.
  const sky=scene.getObjectByName('Daytime sky');
  const normalPass=ao._renderOverride.bind(ao);
  ao._renderOverride=(...args)=>{
    const layers=camera.layers.mask;camera.layers.disable(2);if(sky)sky.visible=false;
    try{return normalPass(...args);}finally{camera.layers.mask=layers;if(sky)sky.visible=true;}
  };
  const iPhone=/iPhone/i.test(navigator.userAgent);
  let elapsed=0,frames=0,slowWindows=0;
  function resize(w,h){
    const ratio=renderer.getPixelRatio();composer.setPixelRatio(ratio);composer.setSize(w,h);
    ao.setSize(Math.max(1,Math.round(w*ratio*.5)),Math.max(1,Math.round(h*ratio*.5)));
  }
  return {resize,render(dt){
    composer.render(dt);
    if(!iPhone || document.hidden || dt>1 || dt<=0){elapsed=frames=slowWindows=0;return;}
    elapsed+=dt;frames++;
    if(elapsed<2)return;
    const fps=frames/elapsed;
    if(fps<30){if(ao.enabled)ao.enabled=false;else bloom.enabled=false;}
    slowWindows=fps<50?slowWindows+1:0;
    if(slowWindows>=2 && sun.shadow.mapSize.x>1024){
      sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null;
      renderer.shadowMap.needsUpdate=true;
    }
    elapsed=frames=0;
  }};
}
