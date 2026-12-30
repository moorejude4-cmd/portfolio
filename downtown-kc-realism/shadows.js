import {CSM} from './vendor/addons/csm/CSM.js';
import {Vector3,Quaternion} from './vendor/three.module.js';
import {options} from './options.js';
import {sunDirection} from './live-render.js';
export function shadows(r,scene,camera,sun){
  const gpu=r.isWebGPURenderer;
  let csm=null;
  if(options.high&&!gpu){
    scene.remove(sun,sun.target);
    csm=new CSM({camera,parent:scene,cascades:options.ultra?3:2,maxFar:145,shadowMapSize:options.ultra?2048:1536,
      lightDirection:sunDirection.clone().negate(),lightNear:.3,lightFar:410,lightMargin:215,
      shadowBias:-.00012,mode:'custom',customSplitsCallback:(n,a,b,out)=>out.push(...(n===3?[.13,.39,1]:[.24,1]))});
    for(const l of csm.lights){l.color.copy(sun.color);l.shadow.normalBias=.027;l.shadow.radius=1.45;}
    const done=new WeakSet();
    // CSM.setupMaterial overwrites onBeforeCompile. Preserve the atlas, facade and clipping chain.
    function prep(m){
      if(!m?.isMeshStandardMaterial||done.has(m))return;
      done.add(m);const fn=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
      csm.setupMaterial(m);const compiled=m.onBeforeCompile.bind(m);
      m.customProgramCacheKey=()=>key+'-cascades';
      m.onBeforeCompile=(s,r)=>{fn(s,r);compiled(s,r);};
      m.addEventListener('dispose',()=>csm.shaders.delete(m));
    }
    r.kcPrepare=obj=>{if(obj.material)[].concat(obj.material).forEach(prep);};
    scene.traverse(r.kcPrepare);
  }
  const anchor=new Vector3(Infinity,0,0),angle=new Quaternion();let lens='',last=-1;
  return (t,active)=>{
    const projection=camera.aspect+':'+camera.fov,changed=lens!==projection;
    if(csm)for(const light of csm.lights)light.intensity=sun.intensity;
    const moved=camera.position.distanceToSquared(anchor)>.16||angle.angleTo(camera.quaternion)>.032;
    const dirty=changed||moved||r.shadowMap.needsUpdate||active&&t-last>.22;
    if(gpu){
      const cascades=sun.shadow.shadowNode;
      sun.shadow.autoUpdate=false;
      if(options.solid&&!options.mobile)for(const l of [sun,...(cascades?.lights||[])])l.shadow.camera.layers.enable(4); // shapes that only the sun sees, see solid.js
      if(cascades?.camera&&changed)cascades.updateFrustums();
      for(const l of cascades?.lights||[]){l.shadow.autoUpdate=false;l.shadow.needsUpdate=dirty;}
      sun.shadow.needsUpdate=dirty;
    }
    if(!dirty)return;
    camera.updateMatrixWorld();anchor.copy(camera.position);angle.copy(camera.quaternion);last=t;lens=projection;
    if(csm){if(changed)csm.updateFrustums();csm.update();}
    if(!gpu)r.shadowMap.needsUpdate=true;
  };
}
