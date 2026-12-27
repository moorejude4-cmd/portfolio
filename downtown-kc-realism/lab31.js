// Phase 31. Rendering experiments, WebGPU desktop only, 14th Street block only.
// Loaded only when the address has ?lab=. Nothing here runs in the normal game.
//   ?renderer=webgpu&lab=gtvbao        GT-VBAO contact shading in place of the stock GTAO
//   ?renderer=webgpu&lab=fsr           PMNDRS temporal upscaler in place of SMAA
//   ?renderer=webgpu&lab=splat         one Gaussian splat object drawn by VLAM
//   Any mix works: lab=gtvbao,fsr,splat. labq=high|ultra sets desktop quality for the experiments alone.
import * as G from './vendor/three.webgpu.js';
import * as N from './vendor/three.tsl.js';
import {bloom} from './vendor/addons/tsl/display/BloomNode.js';
import {ao} from './vendor/addons/tsl/display/GTAONode.js';
import {smaa} from './vendor/addons/tsl/display/SMAANode.js';
import {options} from './options.js';
const {float,vec3,vec4,mix}=N;
const Q={high:{ratio:1.5,slices:3,steps:12,scale:1},ultra:{ratio:1.3,slices:4,steps:16,scale:1}}[options.labq];
export const report={};
export async function lab({renderer,scene,camera,finish,near,stock}){
  const on=options.lab,parts={};
  if(on.has('gtvbao'))parts.vb=await import('./vendor/lab/gtvbao/index.js');
  if(on.has('fsr'))parts.up=await import('./vendor/lab/upscaler/three.js');
  let splat=null;
  if(on.has('splat')){const {placeSplat}=await import('./lab-splat.js');splat=await placeSplat();}
  let pipe=null;
  const build=()=>{
    const ratio=options.labratio||Q.ratio,scale=parts.up?1/ratio:1;
    const pass=N.pass(scene,camera,{samples:0});pass.setResolutionScale(scale);
    const buffers={output:N.output,emission:N.emissive,surface:vec4(N.normalView,N.roughness)};
    if(parts.up)buffers.velocity=N.velocity;
    pass.setMRT(N.mrt(buffers));
    const color=pass.getTextureNode(),depth=pass.getTextureNode('depth'),surface=pass.getTextureNode('surface');
    const glow=bloom(pass.getTextureNode('emission'),.16,.35,1.05);
    let result=color.rgb;
    if(parts.vb){
      const {gtvbao,gtvbaoDenoise,applyGtvbaoPreset,renderPassAfter,createPassthroughAoContext,GTVBAO_PRESETS}=parts.vb;
      const pre=N.pass(scene,camera,{samples:0});pre.transparent=false;pre.setResolutionScale(scale);
      pre.setMRT(N.mrt({output:N.normalView}));pre.contextNode=createPassthroughAoContext();
      const pd=pre.getTextureNode('depth'),pn=pre.getTextureNode('output'),node=gtvbao(pd,pn,camera);
      const clean=gtvbaoDenoise(node.getTextureNode(),pd,pn,camera,{linearDepthSource:node});
      // The library sizes itself from the canvas. With the upscaler the scene is smaller, so hand it that size.
      const size=node.setSize.bind(node);node.setSize=(w,h)=>size(Math.floor(w*scale),Math.floor(h*scale));
      applyGtvbaoPreset(node,{...GTVBAO_PRESETS['No Temporal High'],resolutionScale:Q.scale,sliceCount:Q.slices,stepCount:Q.steps,
        useScreenSpaceSampling:false,radius:1.15,useLinearThickness:false,thickness:.42,maxThickness:.42},clean);
      renderPassAfter(node,pre);renderPassAfter(clean,node);renderPassAfter(pass,pre);renderPassAfter(pass,clean);
      const seen=node.createDepthAwareAo(clean.getTextureNode(),{screenUv:N.screenUV,viewPosition:N.positionView,viewNormal:N.normalView});
      pass.contextNode=N.context({getAO:(given,{material})=>{
        if(material.transparent===true||material.isMeshBasicNodeMaterial)return given; // glass, sky and signs
        // WebGPU allows 16 textures per material. At golden hour the brick walk already uses all 16, so it keeps its baked shading alone.
        if(options.time==='golden'&&material.name==='14th pavers')return given;
        if(given===null)return seen;
        // Surfaces with light baked in Blender already carry the occlusion of everything that stands still.
        // Taking the darker of the two adds cars, people and leaves without shading the same corner twice.
        return material.userData.baked14?N.min(given,seen):given.mul(seen);
      }});
      report.ao=node;report.aoTexture=clean.getTextureNode();
      node.setVariantChangeCallback(()=>{pipe.needsUpdate=true;});
    }else{ // Same as the Phase 30 high setting.
      const contact=ao(depth,surface,camera);contact.resolutionScale=.5;contact.radius.value=1.15;contact.samples.value=8;
      result=result.mul(mix(float(1),contact.r,.62));
    }
    if(splat){
      // VLAM writes one color. The street pass writes three or four at once, and three.js overwrites the others,
      // so splats get their own layer, tested against the street's depth, then blended in.
      const layer=N.pass(splat.scene,camera,{samples:0,depthTexture:pass.renderTarget.depthTexture});
      layer.autoClearDepth=false;layer.setResolutionScale(scale);
      const draw=layer.updateBefore.bind(layer);layer.updateBefore=f=>{f.updateBeforeNode(pass);const was=renderer.getClearAlpha();renderer.setClearAlpha(0);draw(f);renderer.setClearAlpha(was);};
      const s=layer.getTextureNode();result=result.mul(s.a.oneMinus()).add(s.rgb);report.layer=layer;
    }
    if(parts.up){
      const node=parts.up.upscale(vec4(result.add(glow.rgb),1),depth,pass.getTextureNode('velocity'),camera,{ratio});
      report.up=node;result=node.rgb;
    }else result=smaa(vec4(result.add(glow.rgb),1)).rgb;
    pipe=new G.RenderPipeline(renderer);pipe.outputColorTransform=false;
    pipe.outputNode=options.labview==='ao'&&report.aoTexture?N.renderOutput(vec4(vec3(report.aoTexture.r),1),G.NoToneMapping,G.LinearSRGBColorSpace):finish(result);
    report.pass=pass;
  };
  return {resize(){},render(){
    splat?.mesh.update(camera,renderer);
    // Outside the block the untouched Phase 30 pipeline draws the frame.
    if(near.value<=0){report.up?.upscaler?.resetHistory?.();return stock();}
    if(!pipe)build();
    // The game has a fixed exposure. Left on automatic, the upscaler lifts a dim street up to 8 times, crushes bright
    // pixels in its history and leaves dark dots in the sky and on white cars.
    const u=report.up?.upscaler;if(u&&u.settings.autoExposure){u.settings.autoExposure=false;u.settings.exposure=1;}
    pipe.render();
  }};
}
