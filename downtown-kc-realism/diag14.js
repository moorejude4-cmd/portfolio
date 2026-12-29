// Diagnostics and the repeatable benchmark. Loaded only with ?diag or ?bench in the address, so normal play pays nothing.
//   ?diag            live numbers and a report you can copy
//   ?bench=fixed     90-second route twice at one resolution (adaptive resolution off)
//   ?bench=adaptive  the same route twice as the game normally plays (adaptive resolution on)
// The first lap is the cold one: streaming, shaders and pictures as a new visitor meets them. The second repeats it warm.
// Numbers that a browser does not offer are null here and "not available" on screen. They are never shown as zero.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
import {klein,reach} from './klein14.js';
const Q=new URLSearchParams(location.search),MODE=['fixed','adaptive'].includes(Q.get('bench'))?Q.get('bench'):null,LAP=90;
export const wanted=Q.has('diag')||!!MODE;
if(MODE){options.adaptive=MODE==='adaptive';options.cap=0;options.weather='clear';}
const can=t=>{try{return PerformanceObserver.supportedEntryTypes.includes(t);}catch{return false;}};
const mb=b=>b===null||b===undefined?null:+(b/1048576).toFixed(1);
const longs=can('longtask')?[]:null;if(longs)new PerformanceObserver(l=>{for(const e of l.getEntries())longs.push([e.startTime,e.duration]);}).observe({type:'longtask',buffered:true});
performance.setResourceTimingBufferSize?.(4000);
const FORMULA='1% low FPS = 1000 / (average of the slowest 1% of frame intervals in ms, at least one frame)';

// ---- what the graphics chip was asked to hold. Sizes are what was requested; a driver may round up or keep copies.
const gpuMem={kinds:{pictures:0,'render targets':0,'depth and shadow':0,geometry:0,uniforms:0,other:0},total:0,peak:0,peakAt:0,count:0,known:false};
const change=(kind,n)=>{gpuMem.kinds[kind]+=n;gpuMem.total+=n;gpuMem.count+=n>0?1:-1;if(gpuMem.total>gpuMem.peak){gpuMem.peak=gpuMem.total;gpuMem.peakAt=Math.round(performance.now());}};
const PLAIN={r8unorm:1,rg8unorm:2,r16float:2,rgba16float:8,rg32float:8,rgba32float:16,depth16unorm:2,'depth32float-stencil8':8}; // everything else here is 4 bytes a texel
const BLOCK=f=>/^(astc|bc|etc2|eac)/.test(f)?[/^astc-(\d+)x(\d+)/.exec(f)?.slice(1).map(Number)||[4,4],/^(bc1|bc4|etc2-rgb8|eac-r11)/.test(f)?8:16]:[[1,1],PLAIN[f]||4];
function textureBytes(q){const s=q.size,w=s.width??s[0],h=(s.height??s[1])||1,d=(s.depthOrArrayLayers??s[2])||1,[[bw,bh],bytes]=BLOCK(q.format);let n=0;
  for(let l=0;l<(q.mipLevelCount||1);l++)n+=Math.ceil(Math.max(1,w>>l)/bw)*Math.ceil(Math.max(1,h>>l)/bh)*bytes*(q.dimension==='3d'?Math.max(1,d>>l):d);return n*(q.sampleCount||1);}
const pipes={sync:0,async:0,syncMs:0,list:[]},stage={textures:0,samplers:0,uniformBuffers:0,storageBuffers:0,groups:0,perGroup:0};let env={},lost=null;const COUNT=['createBuffer','createTexture','createBindGroup','createRenderPipeline'],tally={createBuffer:0,createTexture:0,createBindGroup:0,createRenderPipeline:0,writeMs:0};
export function watchDevice(renderer){ // straight after the device is made
  const d=renderer.backend.device,a=renderer.kcAdapter;gpuMem.known=true;
  const ct=d.createTexture.bind(d),cb=d.createBuffer.bind(d);
  d.createTexture=q=>{const t=ct(q),n=textureBytes(q),kind=/^depth/.test(q.format)?'depth and shadow':q.usage&16&&!(q.usage&2&&q.mipLevelCount>1)?'render targets':'pictures';let live=true;change(kind,n);const x=t.destroy.bind(t);t.destroy=()=>{if(live){live=false;change(kind,-n);}x();};return t;};
  d.createBuffer=q=>{const b=cb(q),kind=q.usage&(16|32)?'geometry':q.usage&64?'uniforms':'other';let live=true;change(kind,q.size);const x=b.destroy.bind(b);b.destroy=()=>{if(live){live=false;change(kind,-q.size);}x();};return b;};
  const group=new WeakMap(),bl=d.createBindGroupLayout.bind(d),pl=d.createPipelineLayout.bind(d);
  d.createBindGroupLayout=q=>{const l=bl(q),n={1:{t:0,s:0,u:0,b:0},2:{t:0,s:0,u:0,b:0}};for(const e of q.entries)for(const v of [1,2])if(e.visibility&v){if(e.texture)n[v].t++;if(e.sampler)n[v].s++;if(e.buffer)n[v][/storage/.test(e.buffer.type||'')?'b':'u']++;}n.size=q.entries.length;group.set(l,n);return l;};
  d.createPipelineLayout=q=>{const g=[...q.bindGroupLayouts].map(l=>group.get(l)).filter(Boolean);for(const v of [1,2]){const sum=k=>g.reduce((a,b)=>a+b[v][k],0);stage.textures=Math.max(stage.textures,sum('t'));stage.samplers=Math.max(stage.samplers,sum('s'));stage.uniformBuffers=Math.max(stage.uniformBuffers,sum('u'));stage.storageBuffers=Math.max(stage.storageBuffers,sum('b'));}stage.groups=Math.max(stage.groups,g.length);stage.perGroup=Math.max(stage.perGroup,...g.map(x=>x.size));return pl(q);};
  const rp=d.createRenderPipeline.bind(d),ra=d.createRenderPipelineAsync.bind(d);
  d.createRenderPipeline=q=>{const t=performance.now(),p=rp(q),ms=performance.now()-t;pipes.sync++;pipes.syncMs+=ms;pipes.list.push([Math.round(t),(q.label||'').replace('renderPipeline_','')]);return p;};d.createRenderPipelineAsync=q=>{pipes.async++;return ra(q);};
  for(const k of COUNT){const f=d[k].bind(d);d[k]=q=>{tally[k]++;return f(q);};}for(const k of ['writeBuffer','writeTexture','copyExternalImageToTexture']){const f=d.queue[k].bind(d.queue);d.queue[k]=(...a)=>{const t=performance.now();f(...a);tally.writeMs+=performance.now()-t;};}
  d.lost.then(i=>{lost=i.reason||'lost';});
  const names=['maxSampledTexturesPerShaderStage','maxSamplersPerShaderStage','maxBindGroups','maxBindingsPerBindGroup','maxUniformBuffersPerShaderStage','maxStorageBuffersPerShaderStage','maxUniformBufferBindingSize','maxStorageBufferBindingSize','maxBufferSize','maxTextureDimension2D','maxColorAttachmentBytesPerSample'];
  env.limits=Object.fromEntries(names.map(k=>[k,{adapter:a?.limits?.[k]??null,enabled:d.limits[k]??null}]));env.features=[...d.features].sort();const i=a?.info||{};env.adapter=[i.vendor,i.architecture,i.device,i.description].filter(Boolean).join(' ')||null;
}
export function watchGL(gl){ // same bookkeeping for WebGL 2
  gpuMem.known=true;const size=new WeakMap(),buf=new WeakMap(),rb=new WeakMap();let unit=0;const bound={},b2={};let rbNow=null;
  const wrap=(k,f)=>{const o=gl[k]?.bind(gl);if(o)gl[k]=(...a)=>{const r=o(...a);try{f(...a);}catch{}return r;};};
  const CH={6403:1,33319:2,6407:3,6408:4,6402:1,34041:1},tb=t=>bound[unit+':'+(t>=34069&&t<=34074?34067:t)],put=(t,key,n,kind='pictures')=>{if(!t)return;let m=size.get(t);if(!m)size.set(t,m={kind,by:new Map()});change(m.kind,n-(m.by.get(key)||0));m.by.set(key,n);};
  const IB={32856:4,35907:4,34842:8,34836:16,33189:2,33190:4,33191:4,36012:4,35056:4,36013:8,33321:1,33323:2,35898:4,33325:2,33327:4};
  wrap('activeTexture',u=>{unit=u;});wrap('bindTexture',(t,x)=>{bound[unit+':'+t]=x;});wrap('bindBuffer',(t,x)=>{b2[t]=x;});wrap('bindRenderbuffer',(t,x)=>{rbNow=x;});
  wrap('texStorage2D',(t,l,f,w,h)=>{let n=0;for(let i=0;i<l;i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i)*(IB[f]||4);put(tb(t),'s',n*(t===34067?6:1),/^(33189|33190|33191|36012|35056|36013)$/.test(f)?'depth and shadow':'pictures');});
  wrap('texStorage3D',(t,l,f,w,h,d)=>{let n=0;for(let i=0;i<l;i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i)*(t===32879?Math.max(1,d>>i):d)*(IB[f]||4);put(tb(t),'s',n);});
  wrap('texImage2D',(t,l,f,...a)=>{const im=a.length<4?a[2]:null,w=im?im.width||im.videoWidth:a[0],h=im?im.height:a[1];put(tb(t),t+':'+l,w*h*(IB[f]||CH[f]||4),im?'pictures':'render targets');});
  wrap('texImage3D',(t,l,f,w,h,d)=>{put(tb(t),t+':'+l,w*h*d*(IB[f]||4));});wrap('compressedTexImage2D',(t,l,f,w,h,b,data)=>{put(tb(t),t+':'+l,data?.byteLength||0);});
  wrap('compressedTexSubImage2D',(t,l,x,y,w,h,f,data)=>{const o=tb(t),m=size.get(o);if(m?.by.has('s')&&data?.byteLength){m.real=(m.real||0)+data.byteLength;put(o,'s',m.real);}});
  wrap('generateMipmap',t=>{const o=tb(t),m=size.get(o);if(m&&!m.by.has('s'))put(o,'mips',[...m.by].filter(([k])=>k!=='mips').reduce((a,[,v])=>a+v,0)/3);});
  wrap('renderbufferStorage',(t,f,w,h)=>{const o=rbNow;change('render targets',w*h*(IB[f]||4)-(rb.get(o)||0));rb.set(o,w*h*(IB[f]||4));});wrap('renderbufferStorageMultisample',(t,s,f,w,h)=>{const o=rbNow,n=w*h*(IB[f]||4)*Math.max(1,s);change('render targets',n-(rb.get(o)||0));rb.set(o,n);});
  wrap('bufferData',(t,d)=>{const o=b2[t],n=typeof d==='number'?d:d?.byteLength||0,k=t===35345?'uniforms':'geometry';change(k,n-(buf.get(o)?.[1]||0));buf.set(o,[k,n]);});
  wrap('deleteTexture',t=>{const m=size.get(t);if(m){for(const v of m.by.values())change(m.kind,-v);size.delete(t);}});wrap('deleteBuffer',b=>{const m=buf.get(b);if(m){change(m[0],-m[1]);buf.delete(b);}});wrap('deleteRenderbuffer',r=>{const n=rb.get(r);if(n){change('render targets',-n);rb.delete(r);}});
  const names={maxSampledTexturesPerShaderStage:34930,maxCombinedTextures:35661,maxTextureDimension2D:3379,maxUniformBuffersPerFragment:35373,maxUniformBufferBindingSize:35376};env.limits=Object.fromEntries(Object.entries(names).map(([k,v])=>[k,{adapter:gl.getParameter(v),enabled:gl.getParameter(v)}]));env.features=gl.getSupportedExtensions();
  const x=gl.getExtension('WEBGL_debug_renderer_info');env.adapter=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):null;gl.canvas.addEventListener('webglcontextlost',()=>{lost='context lost';});
}

const stats=(a,share)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),p=q=>+s[Math.min(s.length-1,Math.floor(s.length*q))].toFixed(2);return {samples:s.length,median:p(.5),p95:p(.95),p99:p(.99),worst:+s[s.length-1].toFixed(2)};};
const BUILD='2026-12-28b';
export function diag({trail={},renderer,gl,gpu,player,kc,canvas,blocks,start,play}){
  const info=renderer.info;info.autoReset=false;const net=()=>performance.getEntriesByType('resource');
  env={...env,renderer:gpu?'WebGPU':'WebGL 2',three:T.REVISION,time:options.time,quality:options.quality,mobile:options.mobile,screen:[screen.width,screen.height,devicePixelRatio],browser:navigator.userAgent,cores:navigator.hardwareConcurrency||null,deviceMemoryGB:navigator.deviceMemory||null};
  const flags=new Set();if(Q.has('fellback'))flags.add('renderer fell back to WebGL');if(options.why)flags.add('light WebGL version, not the full one: '+options.why);
  // GPU time
  const track=gpu&&renderer.backend.trackTimestamp===true,ext=!gpu&&gl.getExtension('EXT_disjoint_timer_query_webgl2');let asking=false,open=null;const waiting=[],gpuMs=[];let dropped=0;
  env.gpuTiming=track?'timestamp-query':ext?'EXT_disjoint_timer_query_webgl2':null;
  // Which pass each reading belongs to: the picture it draws into, and its size.
  const names=new Map(),cost=new Map();let timedFrames=0;
  if(track){const b=renderer.backend,begin=b.beginRender.bind(b);b.beginRender=c=>{const done=begin(c),id=b.getTimestampUID(c).replace(/:f\d+$/,'');if(!names.has(id)){const t=c.renderTarget,n=(c.textures||[]).map(x=>x.name).filter(Boolean).join('+')||(t?.depthTexture?.name||(t?'target '+(t.texture?.name||''):'screen'));names.set(id,`${n.slice(0,60)} ${c.width}x${c.height}`);}return done;};}
  const perPass=()=>{const p=renderer.backend.timestampQueryPool?.render;if(!p?.timestamps.size)return;let last=0;for(const uid of p.timestamps.keys())last=Math.max(last,+uid.split(':f').pop());timedFrames++;for(const [uid,ms] of p.timestamps){if(!uid.endsWith(':f'+last))continue;const n=names.get(uid.replace(/:f\d+$/,''))||uid;if(ms>=0&&ms<60000){const c=cost.get(n)||[0,0];c[0]+=ms;c[1]++;cost.set(n,c);}}};
  const askGPU=()=>{ // results arrive a few frames later; nothing waits for them
    if(track&&!asking){asking=true;renderer.resolveTimestampsAsync('render').then(ms=>{asking=false;if(ms>0&&ms<60000){gpuMs.push([performance.now(),ms]);if(run)perPass();}else if(ms!==undefined&&ms!==0)dropped++;}).catch(()=>{asking=false;dropped++;});}
    if(ext)while(waiting.length&&gl.getQueryParameter(waiting[0][1],gl.QUERY_RESULT_AVAILABLE)){const [t,q]=waiting.shift(),bad=gl.getParameter(ext.GPU_DISJOINT_EXT),ns=gl.getQueryParameter(q,gl.QUERY_RESULT);gl.deleteQuery(q);if(bad||!(ns>0))dropped++;else gpuMs.push([t,ns/1e6]);}
  };
  // frames
  const F={raf:[],draw:[],js:[],calls:[],tris:[]},sizes=[];let lastRaf=0,lastDraw=0,js0=0,nextSize=0,drawn=0;const heaps=[];
  setInterval(()=>{if(performance.memory)heaps.push([performance.now(),performance.memory.usedJSHeapSize]);},500);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){flags.add('tab was in the background');run&&(run.broken='tab went to the background');}});addEventListener('resize',()=>{if(run)flags.add('window size changed');});
  let run=null,route=null,result=null;const slow=[];let was={...tally,moved:0,packed:0};const laps=[];
  const cut=(a,b)=>{const inb=x=>x[0]>=a&&x[0]<b,v=k=>F[k].filter(inb).map(x=>x[1]),draw=v('draw'),s=stats(draw),slow=[...draw].sort((x,y)=>y-x).slice(0,Math.max(1,Math.ceil(draw.length*.01))),h=heaps.filter(inb).map(x=>x[1]),E=net().filter(e=>e.startTime>=a&&e.startTime<b),L=longs?.filter(inb),sz=sizes.filter(inb),g=gpuMs.filter(inb).map(x=>x[1]),mid=k=>{const q=v(k).sort((x,y)=>x-y);return q.length?q[q.length>>1]:null;};
    return {seconds:+((b-a)/1000).toFixed(2),framesDrawn:draw.length,averageFPS:s?+(1000*draw.length/(b-a)).toFixed(1):null,frameIntervalMs:s,onePercentLowFPS:s?+(1000/(slow.reduce((x,y)=>x+y,0)/slow.length)).toFixed(1):null,over50ms:draw.filter(x=>x>50).length,over100ms:draw.filter(x=>x>100).length,
      screenRefreshMs:stats(v('raf')),scriptMsPerFrame:stats(v('js')),gpuMsPerFrame:stats(g),gpuSamplesDropped:env.gpuTiming?dropped:null,drawCalls:mid('calls'),triangles:mid('tris'),
      longTasks:L?{count:L.length,totalMs:Math.round(L.reduce((x,y)=>x+y[1],0)),longestMs:Math.round(Math.max(0,...L.map(x=>x[1])))}:null,shadersBuiltMidFrame:gpu?pipes.list.filter(inb).length:null,shaderNames:gpu?pipes.list.filter(inb).slice(0,8).map(x=>x[1]):null,
      requests:E.length,requestsFromCache:E.filter(e=>e.transferSize===0&&e.decodedBodySize>0).length,networkMB:mb(E.reduce((x,e)=>x+e.transferSize,0)),requestedAgain:E.filter(e=>net().some(o=>o.name===e.name&&o.startTime<e.startTime)).length,
      resolution:{lowest:sz.length?sz.reduce((x,y)=>x[1]*x[2]<=y[1]*y[2]?x:y).slice(1,3):null,highest:sz.length?sz.reduce((x,y)=>x[1]*x[2]>=y[1]*y[2]?x:y).slice(1,3):null,timeline:sz.map(x=>[Math.round((x[0]-a)/1000),x[1],x[2]])},
      graphicsMemoryMB:gpuMem.known?Object.fromEntries([...Object.entries(gpuMem.kinds),['total',gpuMem.total]].map(([k,x])=>[k,mb(x)])):null,scriptMemoryMB:h.length?{end:mb(h[h.length-1]),highest:mb(Math.max(...h))}:null,picturesHeld:blocks?.stats.held??null};};
  const startup=()=>{const E=net(),t=kc.t,s=k=>t[k]===undefined?null:+(t[k]/1000).toFixed(2),until=E.filter(e=>e.responseEnd<=(t.controls||1e9)),sum=(a,k)=>mb(a.reduce((x,e)=>x+e[k],0)),names=new Map();for(const e of E)names.set(e.name,(names.get(e.name)||0)+1);
    return {firstFrame_s:s('first frame')??s('controls'),controls_s:s('controls'),backgroundPreparationDone_s:s('prepared'),steps:t,requests:until.length,networkMB:sum(until,'transferSize'),encodedMB:sum(until,'encodedBodySize'),decodedMB:sum(until,'decodedBodySize'),fromCache:until.filter(e=>e.transferSize===0&&e.decodedBodySize>0).length,askedTwice:[...names.values()].filter(n=>n>1).length,lastDownloadBeforeControls_s:+(Math.max(0,...until.map(e=>e.responseEnd))/1000).toFixed(2),shaders:kc.shaders||null,graphicsMemoryPeakMB:gpuMem.known?mb(gpuMem.peak):null,graphicsMemoryPeakAt_s:gpuMem.known?+(gpuMem.peakAt/1000).toFixed(1):null};};
  const report=()=>({what:'Downtown KC test page',klein:{buildings:klein.list.map(b=>b.id),inFull:klein.list.filter(b=>b.full).map(b=>b.id),surfaces:klein.materials,...klein.stats},build:BUILD,lastVisitEndedEarly:trail.last,when:new Date().toISOString(),benchmark:MODE,route:MODE?'90 s: one full turn at the start, then 14th, Main to 13th and back, Walnut and back, at 5 m/s':null,onePercentLow:FORMULA,settings:{adaptiveResolution:options.adaptive,frameCap:options.cap||'browser native',contactShading:options.lab.has('gtvbao')?(options.aoHalf?'half size':'full size'):'stock',weather:options.weather},environment:env,boundPerShaderStage:gpu?stage:null,startup:startup(),laps,slowFrames:[...slow].sort((a,b)=>b.sinceLastFrameMs-a.sinceLastFrameMs).slice(0,40),graphicsMsPerPass:track&&timedFrames?{note:'average per frame. Passes overlap on phone chips, so they add up to more than the frame.',frames:timedFrames,passes:Object.fromEntries([...cost].map(([n,[ms,c]])=>[n,[+(ms/timedFrames).toFixed(2),+(c/timedFrames).toFixed(2)]]).sort((a,b)=>b[1][0]-a[1][0]))}:null,flags:[...flags,...(lost?['device lost: '+lost]:[])],complete:!!MODE&&laps.length===2&&!laps.some(l=>l.broken),notMeasurable:['memory the driver adds on its own','the screen\'s own buffers','compiled shader size',...(performance.memory?[]:['script memory in this browser']),...(env.gpuTiming?[]:['graphics chip time in this browser']),...(longs?[]:['long tasks in this browser'])]});
  // panel
  const box=document.createElement('div');box.style.cssText='position:fixed;left:10px;top:calc(env(safe-area-inset-top,0px) + 74px);z-index:9;max-width:min(330px,82vw);background:#14242eee;color:#fff;font:11px/1.4 ui-monospace,Menlo,monospace;padding:8px 10px;border-radius:6px;white-space:pre-wrap';
  const text=document.createElement('div'),row=document.createElement('div');row.style.cssText='display:flex;gap:6px;margin-top:6px;flex-wrap:wrap';const button=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='font:inherit;padding:5px 8px';b.onclick=e=>{e.stopPropagation();f(b);};row.append(b);return b;};
  button('Copy report',b=>{navigator.clipboard?.writeText(JSON.stringify(result||report(),null,1)).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy report',1500);},()=>{b.textContent='Copy blocked';});});
  const go=m=>{const u=new URL(location.href);u.searchParams.delete('diag');u.searchParams.set('bench',m);location.assign(u);};button('Test: fixed',()=>go('fixed'));button('Test: normal',()=>go('adaptive'));box.append(text,row);document.body.append(box);
  let shown=0;const na=x=>x===null||x===undefined?'not available':x;
  function show(now){if(now-shown<700)return;shown=now;const from=now-3000,d=F.draw.filter(x=>x[0]>from).map(x=>x[1]),s=stats(d),g=stats(gpuMs.filter(x=>x[0]>from).map(x=>x[1]));
    text.textContent=result?`BENCHMARK DONE (${MODE})\n`+laps.map((l,i)=>`${i?'warm':'cold'} lap: ${l.averageFPS} FPS, 1% low ${l.onePercentLowFPS}\n  median ${l.frameIntervalMs.median} ms, 95% ${l.frameIntervalMs.p95}, 99% ${l.frameIntervalMs.p99}, worst ${l.frameIntervalMs.worst}\n  ${l.resolution.lowest?.join('x')} to ${l.resolution.highest?.join('x')}`).join('\n')+([...flags].length?'\nFLAGS: '+[...flags].join(', '):'')+'\nTap Copy report and paste it to Claude.'
     :`${run?`${run.lap?'WARM':'COLD'} LAP ${Math.max(0,LAP-(now-run.from)/1000).toFixed(0)} s left\n`:MODE?(options.why?`LIGHT VERSION: ${options.why}.\nTap Copy report now, then reload to try the full one.\n`:'Tap Start to run the benchmark\n'):''}${env.renderer}, ${canvas.width}x${canvas.height}\n${s?`${(1000*d.length/3000).toFixed(0)} FPS, worst ${s.worst} ms`:'waiting'}\nscript ${na(stats(F.js.filter(x=>x[0]>from).map(x=>x[1]))?.median)} ms, graphics ${na(g?.median)}${g?' ms':''}\ndraws ${F.calls.at(-1)?.[1]??'-'}, triangles ${((F.tris.at(-1)?.[1]||0)/1e6).toFixed(2)}M\ngraphics memory ~${mb(gpuMem.total)} MB (peak ${mb(gpuMem.peak)})\ntextures per stage ${gpu?`${stage.textures} of ${env.limits.maxSampledTexturesPerShaderStage.enabled}`:'not counted'}\nKlein buildings ${klein.list.length?klein.list.map(b=>`${b.id} ${b.full?'full':'small'} ${Math.round(reach(b,player))} m`).join(', '):'none'+(gpu?'':' (needs WebGPU)')}\nbackground shaders ${kc.prepared?'done':'working'}`;}
  const finish=()=>{result=report();window.__kcBench=result;try{localStorage.setItem('kc-bench-'+MODE,JSON.stringify(result));}catch{}};
  const api={
    ready:async()=>{if(MODE)route=await fetch('./assets/bench-route.json').then(r=>r.json());},
    tick(now){if(lastRaf)F.raf.push([now,now-lastRaf]);lastRaf=now;},
    begin(now){js0=performance.now();info.reset();if(ext&&!open){open=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,open);}},
    end(now){
      if(ext&&open){gl.endQuery(ext.TIME_ELAPSED_EXT);waiting.push([now,open]);open=null;}
      F.js.push([now,performance.now()-js0]);if(lastDraw)F.draw.push([now,now-lastDraw]);const js=performance.now()-js0,moved=blocks?.stats.loaded||0,packed=blocks?.stats.packed||0;if(run&&lastDraw&&(now-lastDraw>70||js>60)&&(slow.length<60||now-lastDraw>slow[slow.length-1].sinceLastFrameMs))slow.push({lap:run.lap?'warm':'cold',s:+((now-run.from)/1000).toFixed(1),sinceLastFrameMs:Math.round(now-lastDraw),scriptMs:Math.round(js),made:Object.fromEntries(Object.entries(tally).map(([k,v])=>[k,Math.round(v-was[k])]).filter(x=>x[1])),picturesMoved:moved-was.moved,picturesPacked:packed-was.packed});if(slow.length>60){slow.sort((a,b)=>b.sinceLastFrameMs-a.sinceLastFrameMs);slow.length=60;}was={...tally,moved,packed};lastDraw=now;drawn++;const r=info.render;F.calls.push([now,gpu?r.drawCalls:r.calls]);F.tris.push([now,r.triangles]);
      if(now>=nextSize){nextSize=now+1000;sizes.push([now,canvas.width,canvas.height]);}askGPU();show(now);
      if(run&&(now-run.from)/1000>=LAP){const l=cut(run.from,run.from+LAP*1000);l.lap=run.lap?'warm':'cold';l.broken=run.broken||null;l.backgroundShadersDone=!!kc.prepared;laps.push(l);if(run.lap===0)run={from:now,lap:1};else{run=null;finish();}}
      if(!run)for(const k in F)if(F[k].length>20000)F[k].splice(0,5000);
    },
    // Where the walker is at this moment of the lap. Depends on the clock alone, never on how many frames were drawn.
    drive(now,active){
      if(!route||result)return null;if(!run){if(!active)return null;run={from:now,lap:0};}
      if(!active&&run)run.broken='paused';
      const s=Math.min(LAP,(now-run.from)/1000),P=route.points;if(s<route.turn)return {x:P[0][1],z:P[0][2],yaw:P[0][3]+(s/route.turn)*Math.PI*2};
      const t=s-route.turn;let a=0,b=P.length-1;while(b-a>1){const m=a+b>>1;P[m][0]<=t?a=m:b=m;}const p=P[a],q=P[b],k=Math.max(0,Math.min(1,(t-p[0])/(q[0]-p[0]||1)));return {x:p[1]+(q[1]-p[1])*k,z:p[2]+(q[2]-p[2])*k,yaw:p[3]+(q[3]-p[3])*k+Math.PI*2};
    },
    driving:()=>!!run,memory:()=>gpuMem.known?mb(gpuMem.total):null,place:()=>run?`${run.lap?'warm':'cold'} lap, ${Math.round((performance.now()-run.from)/1000)} s`:null,
    report,flag:x=>flags.add(x),mode:MODE};
  window.__kcDiag=api;return api;
}
