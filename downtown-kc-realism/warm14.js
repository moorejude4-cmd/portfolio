// Prepares shaders without touching the street that is on screen.
// Every kind of surface gets a stand-in that borrows the real shape and material and lives in its own group, never in the
// scene. Stand-ins are compiled for the same passes, lights and shadows the game draws with, so the real object finds its
// shader ready. Nothing in the scene is hidden, moved, re-layered or given another picture. Works in small slices, and the
// renderer's state is put back before every pause, so frames can be drawn in between.
// This follows compileAsync() in the bundled three.js r187, which cannot do two things needed here: keep a pass's own
// contact-shading context, and restore the render target of a frame drawn during a pause.
import * as T from './vendor/three.module.js';
const NEEDS=['_renderContexts','_renderLists','_objects','_nodes','_geometries','_bindings','_pipelines','_textures','drawingPipeline'];
export const kindOf=o=>[].concat(o.material).map(m=>m.uuid).join()+'|'+Object.entries(o.geometry.attributes).map(([k,a])=>k+a.itemSize+(a.normalized?'n':'')+a.array?.constructor.name).sort().join()+'|'+[!!o.geometry.index,!!o.isInstancedMesh,!!o.instanceColor,!!o.isSkinnedMesh,!!o.morphTargetInfluences,o.castShadow,o.receiveShadow].join();
function standIn(o){
  let q;const {geometry:g,material:m}=o;
  if(o.isInstancedMesh){q=new o.constructor(g,m,0);q.instanceMatrix=o.instanceMatrix;q.instanceColor=o.instanceColor;q.count=1;}
  else if(o.isSkinnedMesh){q=new o.constructor(g,m);q.bindMode=o.bindMode;q.bind(o.skeleton,o.bindMatrix);}
  else if(o.isMesh||o.isPoints||o.isLine)q=new o.constructor(g,m);
  else return null;
  if(o.morphTargetInfluences){q.morphTargetInfluences=o.morphTargetInfluences;q.morphTargetDictionary=o.morphTargetDictionary;}
  q.castShadow=o.castShadow;q.receiveShadow=o.receiveShadow;q.renderOrder=o.renderOrder;q.userData=o.userData;q.frustumCulled=false;q.matrixAutoUpdate=false;return q;
}
export function warmer({renderer:r,scene,camera,passes,pictures=null}){
  const usable=NEEDS.every(k=>r[k])&&typeof r._renderObjects==='function'&&T.REVISION==='187';
  const stats={usable,kinds:0,prepared:0,failed:0,slices:0,longestSliceMs:0,totalMs:0,skippedFrames:0,stages:{}};
  const reps=new Map(),done=new Set(),ready=new Set(),group=new T.Group();let stop=false; // stand-ins are kept: letting go of the last user of a shader would throw the shader away
  const V=new T.Frustum(),P=new T.Matrix4(),box=new T.Box3(),at=new T.Vector3();
  const far=o=>{try{if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();box.copy(o.boundingBox);}else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.copy(o.geometry.boundingBox);}return box.applyMatrix4(o.matrixWorld).distanceToPoint(camera.position);}catch{return 1e4;}};
  // For each kind of surface: is it in the picture now, can it be seen by turning round here, and how many metres of walking
  // before the block's shaders (in) and the city's shaders (out) are first needed for it.
  function survey({extra=[],sight=null,exit=Infinity}={}){
    camera.updateMatrixWorld();V.setFromProjectionMatrix(P.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),r.coordinateSystem);
    const add=o=>{if(!(o.isMesh||o.isPoints||o.isLine)||!o.geometry||!o.material)return;const k=kindOf(o),on=o.layers.test(camera.layers);let front=false;
      if(on)try{front=!o.frustumCulled||V.intersectsObject(o);}catch{front=true;}
      const s=sight?.get(o),near=on?0:s?s[0]:0,away=s?Math.max(exit,s[1]):exit,w=o.geometry.attributes.position?.count||0,e=reps.get(k);
      if(!e)reps.set(k,{k,o,front,on,in:near,out:away,w});else{e.front||=front;e.on||=on;e.in=Math.min(e.in,near);e.out=Math.min(e.out,away);if(w<e.w){e.o=o;e.w=w;}}};
    scene.traverseVisible(add);extra.forEach(add);stats.kinds=reps.size;const all=[...reps.values()];
    return {kinds:all.length,inView:all.filter(e=>e.front).length,allRound:all.filter(e=>e.on).length,block:all.filter(e=>isFinite(e.in)).length,city:all.filter(e=>isFinite(e.out)).length};
  }
  // three keeps an object's connections apart for each level of nesting a pass is drawn from. Shaders are shared between levels.
  // Note the level each pass really draws at, the first time it draws.
  const levels=new Map(),watched=new Set();
  const watch=pass=>{if(watched.has(pass))return;watched.add(pass);const draw=pass.updateBefore;pass.updateBefore=function(f){levels.set(pass,r._callDepth);return draw.call(this,f);};};
  // The shaders, buffers and pipeline of some stand-ins for one pass.
  // While this counts above zero, gpu.js keeps the drawing surfaces of the view that is not on screen: shaders are being made for them.
  async function compile(...a){r.kcPreparing=(r.kcPreparing||0)+1;try{return await prepare(...a);}finally{r.kcPreparing--;}}
  async function prepare(pass,list,pause,real=false){
    watch(pass);
    const target=pass.renderTarget,mrt=pass._mrt??null;target.samples=pass.options?.samples??0;
    const size=r.getDrawingBufferSize(new T.Vector2());real?pass.setSize(8,8):pass.setSize(size.x,size.y); /* the pass being connected is not on screen, and takes its real size when next drawn */
    const own=pass.contextNode?pass._getContextNode(r):null;let saved=null,item=null,side=null;
    let context=null;
    const enter=()=>{saved=[r._renderTarget,r._activeCubeFace,r._activeMipmapLevel,r._mrt,r.contextNode,r._currentRenderContext,r._callDepth];r.setRenderTarget(target);r.setMRT(mrt);if(own)r.contextNode=own;if(real)r._callDepth=levels.get(pass)+1;else r._callDepth++;if(context)r._currentRenderContext=context;if(item){side=item.material.side;item.material.side=item.side;}};
    const leave=()=>{if(!saved)return;const [t,f,l,m,c,x,d]=saved;saved=null;if(item)item.material.side=side;r.setRenderTarget(t,f,l);r.setMRT(m);r.contextNode=c;r._currentRenderContext=x;r._callDepth=d;};
    // The first compile of an empty group makes three create a clipping context. Its class is not exported.
    if(!ready.has(pass)){ready.add(pass);enter();let job;try{job=r.compileAsync(new T.Group(),camera,scene);}finally{leave();}await job;}
    const items=[];enter();
    try{
      context=r._renderContexts.get(target,mrt,r._callDepth,camera);context.depth=target.depthBuffer;context.stencil=target.stencilBuffer;
      if(!context.clippingContext)context.clippingContext=new (Object.values(r._renderContexts._renderContexts).find(c=>c.clippingContext).clippingContext.constructor)();
      context.clippingContext.updateGlobal(scene,camera);
      r._textures.updateRenderTarget(target,0);const td=r._textures.get(target);context.textures=td.textures;context.depthTexture=td.depthTexture;context.width=target.width;context.height=target.height;
      const was=[r._currentRenderContext,r._currentRenderObjectFunction,r._handleObjectFunction];
      r._currentRenderContext=context;r._currentRenderObjectFunction=r.renderObject;
      r._handleObjectFunction=(object,material,scn,cam,lightsNode,grp,clip,passId)=>items.push({object,material,side:material.side,lightsNode,group:grp,clip,passId});
      try{
        const all=r._renderLists.get(scene,camera,r.lighting);r.drawingPipeline.beginRenderList(all);
        if(real)for(const o of list){const cull=o.frustumCulled,kids=o.children;o.frustumCulled=false;o.children=[];group.children=[o];try{r.drawingPipeline.project(group,camera,0,all,context.clippingContext);}finally{o.frustumCulled=cull;o.children=kids;}}
        else for(const e of list){const q=e.q??=standIn(e.o);if(q){q.matrixWorld.copy(e.o.matrixWorld);group.children=[q];r.drawingPipeline.project(group,camera,0,all,context.clippingContext);}}
        group.children=[];
        scene.traverseVisible(o=>{if(o.isLight&&o.layers.test(camera.layers))all.pushLight(o);});r.drawingPipeline.finishRenderList(all);
        if(pass.opaque!==false&&all.opaque.length)r._renderObjects(all.opaque,camera,scene,all.lightsNode);
        if(pass.transparent!==false&&all.transparent.length)r._renderTransparents(all.transparent,all.transparentDoublePass,camera,scene,all.lightsNode);
      }finally{[r._currentRenderContext,r._currentRenderObjectFunction,r._handleObjectFunction]=was;}
    }finally{leave();}
    const building=new Set(),rest=async()=>{leave();await pause();enter();};
    for(const x of items){
      if(stop)return;item=x;enter();const waits=[];
      try{
        const ro=r._objects.get(x.object,x.material,scene,camera,x.lightsNode,context,x.clip,x.passId);ro.drawRange=x.object.geometry.drawRange;ro.group=x.group;
        await r._nodes.getForRenderAsync(ro,async()=>{if(pause.due())await rest();});
        r._geometries.updateForRender(ro);r._nodes.updateForRender(ro);r._bindings.updateForRender(ro);r._pipelines.getForRender(ro,waits);
      }catch(e){stats.failed++;if(stats.failed<4)console.warn('Shader not prepared:',x.material.name||x.material.type,e);}
      finally{leave();item=null;}
      if(waits.length){const w=Promise.all(waits).catch(()=>{stats.failed++;}).finally(()=>building.delete(w));building.add(w);while(building.size>=8)await pause.wait(Promise.race(building));}
      if(pause.due())await pause();
    }
    await pause.wait(Promise.all(building));
  }
  // Work for a slice, then let a frame through. If frames are already late, sit one out.
  function pacer(budget,careful){
    let from=performance.now(),last=0,usual=0;const frame=()=>new Promise(res=>{let k=0;const go=t=>{if(k)return;k=1;res(t||performance.now());};document.hidden?setTimeout(go,60):requestAnimationFrame(t=>setTimeout(go,0,t));setTimeout(go,400);});
    const spend=()=>{const ms=performance.now()-from;stats.slices++;stats.totalMs+=ms;stats.longestSliceMs=Math.max(stats.longestSliceMs,ms);};
    const p=async()=>{spend();let t=await frame();if(careful){for(let n=0;n<4&&last&&usual&&t-last>usual*1.6;n++){last=t;t=await frame();stats.skippedFrames++;}if(last){const d=t-last;usual=usual?Math.min(usual*1.02,d*.5+usual*.5):d;}last=t;}from=performance.now();};
    // During play the slice is a quarter of the frame time measured so far: about 4 ms at 60 frames a second.
    p.wait=async job=>{const used=performance.now()-from;await job;from=performance.now()-used;}; // waiting for the graphics driver is not work on this thread
    p.due=()=>performance.now()-from>=(careful&&usual?Math.max(budget*.75,usual*.25):budget);p.end=spend;p.begin=()=>{from=performance.now();last=0;};return p;
  }
  // Everything still to do, soonest needed first. `metres` is how far you would have to walk before it matters.
  const todo=()=>{const l=[];for(const {name,pass} of passes())for(const e of reps.values()){const m=name==='city'?e.out:e.in;if(!done.has(name+e.k)&&(isFinite(m)||name==='city'))l.push({name,pass,e,metres:m});}return l.sort((a,b)=>a.metres-b.metres||(b.e.front-a.e.front));};
  async function work(list,pause,progress,chunk=24){
    for(let i=0;i<list.length&&!stop;i+=chunk){
      const part=list.slice(i,i+chunk);for(const pass of new Set(part.map(x=>x.pass))){const mine=part.filter(x=>x.pass===pass);
        if(pictures)for(const x of mine)await pictures(x.e.o); // pictures streaming has not brought in come in through streaming, at their smallest size
        await compile(pass,mine.map(x=>x.e),pause);for(const x of mine){done.add(x.name+x.e.k);stats.prepared++;}}
      progress?.(Math.min(1,(i+part.length)/list.length));
    }
  }
  const timed=async(label,list,pause,progress)=>{const t=performance.now();await work(list,pause,progress);pause.end();const ms=performance.now()-t;stats.stages[label]={ms:Math.round(ms),shaders:list.length};return ms;};
  // Before the walk: what is in the picture, then what turning round shows.
  const title=pacer(24,false);
  const view=p=>timed('view',todo().filter(x=>x.name!=='city'&&x.e.front||x.name==='city'&&!passes().some(q=>q.name!=='city')&&x.e.front),title,p);
  const around=p=>timed('surroundings',todo().filter(x=>x.metres<=0),title,p);
  // The rest can be done during the walk only if this device gets there first. Runs until every remaining shader would be
  // ready before a runner could reach the place that needs it, working at a quarter speed with a third held back in reserve.
  async function ahead(progress,speed=5){
    if(!usable)return;const s=stats.stages,ms=(s.view?.ms||0)+(s.surroundings?.ms||0),n=(s.view?.shaders||0)+(s.surroundings?.shaders||0),each=n?ms/n:20,slow=each/.25*1.33/1000;stats.msPerShader=+each.toFixed(1);
    const list=todo();let keep=0;for(let i=0;i<list.length;i++){let t=0,fits=true;if(!isFinite(list[i].metres))break;/* seconds needed after dropping the first `i` items */for(let j=i;j<list.length;j++){t+=slow;if(t>list[j].metres/speed){fits=false;break;}}if(fits)break;keep=i+1;}
    stats.beforeStart=keep;if(keep)await timed('ahead',list.slice(0,keep),title,progress);
  }
  // The block and the city are drawn by different passes. Shaders ready or not, the first frame of the other pass used to
  // connect every object in view to it at once: about 950 buffers and 820 bind groups. Here the objects themselves are
  // connected a few at a time while the switch is still ahead. Only bookkeeping is made. Nothing is drawn, moved or hidden.
  const linked=new Map(),links={objects:0,rounds:0,ms:0};stats.links=links;
  async function link(p,near,reach){
    const now=near(),other=passes().filter(q=>!now.includes(q.name));if(!other.length||!reach())return false;let any=false;p.begin();
    for(const {name,pass} of other){
      if(!levels.has(pass))continue;
      let had=linked.get(name);if(!had)linked.set(name,had=new WeakMap());const list=[];
      scene.traverseVisible(o=>{if((o.isMesh||o.isPoints||o.isLine)&&o.geometry&&o.material&&o.layers.test(camera.layers)&&had.get(o)!==o.material)list.push(o);});
      for(let i=0;i<list.length&&!stop;i+=16){const t=performance.now(),part=list.slice(i,i+16).filter(o=>o.layers.test(camera.layers));if(near().includes(name))return any;
        if(part.length)await compile(pass,part,p,true);for(const o of part)had.set(o,o.material);links.objects+=part.length;links.ms+=performance.now()-t;any=true;}
    }
    if(any)links.rounds++;return any;
  }
  async function rest(budget,{near=null,reach=()=>true,linkedAll=null}={}){
    if(!usable)return stats;const p=pacer(budget,true),all=todo();stats.background=all.length;
    if(near){const first=all.filter(x=>x.e.on);if(first.length)await timed('walking first',first,p,null);if(await link(p,near,reach))linkedAll?.();}
    await timed('walking',todo(),p,null);
    if(near)(async()=>{while(!stop){await new Promise(f=>setTimeout(f,700));try{if(!document.hidden)await link(p,near,reach);}catch(e){console.warn('Objects not connected ahead:',e);return;}}})();
    return stats;}
  return {survey,view,around,ahead,rest,stats,usable,stop(){stop=true;}};
}
