import {panorama} from './climate.js';
import {options} from './options.js';
import {lightBloom} from './light-bloom.js';
import * as T from './vendor/three.module.js';
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js';
import {EffectComposer} from './vendor/addons/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/addons/postprocessing/RenderPass.js';
import {GTAOPass} from './vendor/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from './vendor/addons/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from './vendor/addons/postprocessing/SMAAPass.js';
import {OutputPass} from './vendor/addons/postprocessing/OutputPass.js';

// Match the bright solar disk in the CC0 HDR (pixel 1218,239 of 2048x1024).
import {look} from './hours.js';
export const sunDirection=new T.Vector3(...look.dir).normalize();
export async function installEnvironment(renderer,scene){
  const generator=new T.PMREMGenerator(renderer);
  generator.compileEquirectangularShader();
  const hdri=await new HDRLoader().loadAsync('./assets/kloofendal_48d_partly_cloudy_puresky_2k.hdr');
  if(options.mobile){ // Half-size sky on phones. Four half floats a pixel.
    const {data,width:w,height:h}=hdri.image,W=w>>1,H=h>>1,o=new data.constructor(W*H*4);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*2*w+x*2)*4,j=(y*W+x)*4;o[j]=data[i];o[j+1]=data[i+1];o[j+2]=data[i+2];o[j+3]=data[i+3];}
    hdri.image={data:o,width:W,height:H};hdri.needsUpdate=true;
  }
  hdri.mapping=T.EquirectangularReflectionMapping;
  const environment=generator.fromEquirectangular(hdri);
  // Rotate the panorama's original solar azimuth onto the morning key light.
  scene.environmentRotation.y=Math.atan2(sunDirection.x,sunDirection.z)-0.972544;
  scene.environment=environment.texture;scene.environmentIntensity=1;
  panorama.value=hdri;generator.dispose();
  return environment;
}
export function createPipeline(renderer,scene,camera,sun){
  if(options.low)return {resize(){},render(){renderer.render(scene,camera);}};
  const composer=new EffectComposer(renderer);
  const ao=new GTAOPass(scene,camera,1,1,undefined,{radius:1.15,thickness:.8,samples:8});
  ao.blendIntensity=.65;
  const bloom=new UnrealBloomPass(new T.Vector2(1,1),.15,.35,1.05);
  const output=new OutputPass();
  output.material.fragmentShader=output.material.fragmentShader.replace('#ifdef SRGB_TRANSFER',
    'gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))),gl_FragColor.rgb,0.935);\n gl_FragColor.rgb=clamp(gl_FragColor.rgb*vec3(1.01,1.,.986)+vec3(.003,.004,.005),0.,1.);\n #ifdef SRGB_TRANSFER');
  const beauty=new RenderPass(scene,camera);
  lightBloom(scene,camera,composer,beauty,bloom);
  ao.enabled=options.high;
  composer.addPass(beauty);composer.addPass(ao);
  composer.addPass(bloom);composer.addPass(new SMAAPass());composer.addPass(output);
  // r187 derives normals directly from depth after radial discard.
  const draw=beauty.render.bind(beauty);
  beauty.render=(renderer,write,read,...args)=>{
    draw(renderer,write,read,...args);
    if(ao._renderGBuffer)ao.setGBuffer(read.depthTexture);
    ao.depthTexture=read.depthTexture;
    for(const m of [ao.gtaoMaterial,ao.pdMaterial,ao.depthRenderMaterial])m.uniforms.tDepth.value=read.depthTexture;
  };
  const iPhone=options.adaptive&&/iPhone/i.test(navigator.userAgent);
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
