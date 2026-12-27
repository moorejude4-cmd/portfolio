// Render only emitting surfaces into the bloom input, using the main pass depth
// to keep light sources behind buildings and the player out of the mask.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
export function lightBloom(scene,camera,composer,beauty,bloom){
  const lights=[],maskBySource=new Map();
  const depth={value:null},size={value:new T.Vector2()};
  const mask=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});
  for(const target of [composer.renderTarget1,composer.renderTarget2])
    target.depthTexture=new T.DepthTexture(target.width,target.height,T.UnsignedIntType);
  scene.traverse(mesh=>{
    const source=mesh.material;
    if(!mesh.isMesh||!source?.emissive||source.emissive.getHex()===0)return;
    let material=maskBySource.get(source);
    if(!material){
      material=new T.MeshBasicMaterial({side:source.side,map:source.emissiveMap, fog:true});
      if(source.userData.hybridMode)radial(material,source.userData.hybridMode);
      const prior=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
      material.customProgramCacheKey=()=>key+'-visible-emission'+(source.userData.labelAtlas?'-atlas':'');
      material.onBeforeCompile=(shader,renderer)=>{
        prior(shader,renderer);
        if(source.userData.labelAtlas)shader.vertexShader='attribute vec4 labelRect;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=labelRect.xy+uv*labelRect.zw;');
        shader.uniforms.beautyDepth=depth;shader.uniforms.maskSize=size;
        shader.fragmentShader='uniform sampler2D beautyDepth; uniform vec2 maskSize;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n if(gl_FragCoord.z>texture2D(beautyDepth,gl_FragCoord.xy/maskSize).x+0.000001) discard;');
      };
      maskBySource.set(source,material);
    }
    mesh.layers.enable(3);lights.push({mesh,source,material});
  });
  const renderScene=beauty.render.bind(beauty),clear=new T.Color();
  beauty.render=(renderer,write,read,...args)=>{
    renderScene(renderer,write,read,...args);
    if(!bloom.enabled)return;
    const w=Math.max(1,Math.ceil(read.width/2)),h=Math.max(1,Math.ceil(read.height/2));
    mask.setSize(w,h);size.value.set(w,h);depth.value=read.depthTexture;
    const layers=camera.layers.mask,bg=scene.background,alpha=renderer.getClearAlpha();
    const auto=renderer.autoClear,shadow=renderer.shadowMap.needsUpdate;
    renderer.getClearColor(clear);
    try{
      for(const {mesh,source,material} of lights){
        material.color.copy(source.emissive).multiplyScalar(source.emissiveIntensity);
        mesh.material=material;
      }
      camera.layers.set(3);scene.background=null;renderer.autoClear=false;
      renderer.shadowMap.needsUpdate=false;renderer.setClearColor(0,0);
      renderer.setRenderTarget(mask);renderer.clear();renderer.render(scene,camera);
    }finally{
      for(const {mesh,source} of lights)mesh.material=source;
      camera.layers.mask=layers;scene.background=bg;renderer.autoClear=auto;
      renderer.shadowMap.needsUpdate=shadow;renderer.setClearColor(clear,alpha);renderer.setRenderTarget(read);
    }
  };
  bloom.brightSource=mask.texture;
}
