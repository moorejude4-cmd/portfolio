// Measurement only. Injected before the page's own code, identical for every build that is compared.
performance.setResourceTimingBufferSize?.(4000);
(()=>{const M=window.__m={t0:performance.now(),long:[],sync:[],async:0,asyncDone:0,uploads:0,uploadBytes:0,upMs:0,nodeMs:0,frames:[],firstTex:null,start:null,submits:0,hint:[],heap:[]};
try{new PerformanceObserver(l=>{for(const e of l.getEntries())M.long.push([Math.round(e.startTime),Math.round(e.duration)]);}).observe({type:'longtask',buffered:true});}catch{M.long=null;}
const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){if(k!=='webgpu')return get.call(this,k,...a);if(this.__ctx)return this.__ctx;const cv=this;let c=null,t=null;
 return this.__ctx={canvas:cv,configure(x){c=x;t=null;wrap(x.device);},unconfigure(){c=null},getConfiguration(){return c},getCurrentTexture(){if(M.firstTex===null)M.firstTex=performance.now();if(!t||t.width!==cv.width||t.height!==cv.height){t=c.device.createTexture({size:[cv.width,cv.height],format:c.format,usage:(c.usage||16)|16|1|4});t.f=c.format;}cv.__tex=t;return t;}};};
function wrap(d){if(d.__w)return;d.__w=1;window.__dev=d;
 const p=d.createRenderPipeline.bind(d);d.createRenderPipeline=q=>{const a=performance.now(),r=p(q);M.sync.push([Math.round(a),+(performance.now()-a).toFixed(1),q.label||'']);return r;};
 const pa=d.createRenderPipelineAsync.bind(d);d.createRenderPipelineAsync=q=>{M.async++;return pa(q).finally(()=>{M.asyncDone++;});};
 const w=d.queue.writeTexture.bind(d.queue);d.queue.writeTexture=(a,b,c,s)=>{const t=performance.now();w(a,b,c,s);M.upMs+=performance.now()-t;M.uploads++;M.uploadBytes+=b.byteLength||0;};
 const e=d.queue.copyExternalImageToTexture.bind(d.queue);d.queue.copyExternalImageToTexture=(a,b,s)=>{const t=performance.now();e(a,b,s);M.upMs+=performance.now()-t;M.uploads++;M.uploadBytes+=(s.width||s[0])*(s.height||s[1])*4;};
 const s=d.queue.submit.bind(d.queue);d.queue.submit=x=>{M.submits++;return s(x);};}
addEventListener('DOMContentLoaded',()=>{const b=document.querySelector('#start'),h=document.querySelector('#hint');new MutationObserver(()=>{if(M.start===null&&!b.disabled){M.start=performance.now();}}).observe(b,{attributes:true});new MutationObserver(()=>M.hint.push([Math.round(performance.now()),h.textContent])).observe(h,{childList:true});});
let last=0;const tick=t=>{if(last)M.frames.push([Math.round(t),+(t-last).toFixed(1)]);last=t;requestAnimationFrame(tick);};requestAnimationFrame(tick);
setInterval(()=>{if(performance.memory)M.heap.push([Math.round(performance.now()),Math.round(performance.memory.usedJSHeapSize/1048576)]);},1000);
})();
