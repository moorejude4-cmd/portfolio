const {chromium}=require('playwright-core'),fs=require('fs'),out=process.argv[2],URL0=process.argv[3]||'https://moorejude4-cmd.github.io/portfolio/downtown-kc-experimental/',opt=process.argv[4]?JSON.parse(process.argv[4]):{channel:'chrome',headless:false};
const TR=`(()=>{const P=GPUDevice.prototype,ct=P.createTexture,cb=P.createBuffer,Q=GPUQueue.prototype;window.__live=new Map();window.__buf=0;window.__pipe=0;
P.createTexture=function(d){const t=ct.call(this,d);__live.set(t,{l:d.label||'',f:t.format,w:t.width,h:t.height,n:t.depthOrArrayLayers,m:t.mipLevelCount,s:t.sampleCount,src:''});const k=t.destroy.bind(t);t.destroy=()=>{__live.delete(t);k()};return t};
P.createBuffer=function(d){const t=cb.call(this,d);__buf+=d.size;const k=t.destroy.bind(t);let x=0;t.destroy=()=>{if(!x){x=1;__buf-=d.size}k()};return t};
for(const k of['createRenderPipeline','createRenderPipelineAsync']){const f=P[k];P[k]=function(d){__pipe++;return f.call(this,d)}}
const f=Q.copyExternalImageToTexture;Q.copyExternalImageToTexture=function(a,d,s){const i=a.source,r=__live.get(d.texture);if(r&&!r.src)r.src=(i.constructor.name+' '+(i.src||'').split('/').slice(-2).join('/')).slice(0,80);return f.call(this,a,d,s)}})()`;
const bp=f=>/^rgba32/.test(f)?16:/^(rgba16|rg32|depth32float-)/.test(f)?8:/^bc1|^etc2-rgb8unorm/.test(f)?.5:/^(bc|etc|astc|r8)/.test(f)?1:/^(r16|rg8|depth16)/.test(f)?2:4;
(async()=>{
  const b=await chromium.launch({...opt,args:['--enable-unsafe-webgpu','--ignore-gpu-blocklist',...(opt.args||[])]});
  const p=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5})).newPage();await p.addInitScript(TR);
  p.on('pageerror',e=>console.log('PAGE',String(e).slice(0,200)));
  const c=await p.context().newCDPSession(p);await c.send('Network.enable');await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:2000});await c.send('Profiler.start');
  const U={},N=[];c.on('Network.responseReceived',e=>U[e.requestId]=e.response.url);const t=Date.now();c.on('Network.loadingFinished',e=>N.push([e.encodedDataLength,Date.now()-t,(U[e.requestId]||'').split('/').slice(-3).join('/')]));
  await p.goto(URL0+'?renderer=webgpu&quality=high&far=built&adaptive=off&sound=off&labstats=1',{timeout:120000});
  let last='';for(let i=0;i<1200;i++){const [r,h]=await p.evaluate(()=>{const s=document.querySelector('#start');return[!!s&&!s.disabled,(s?.textContent||'')+'|'+document.querySelector('#hint')?.textContent]});if(h!==last){console.log('  ',((Date.now()-t)/1000).toFixed(1),h);last=h}if(r)break;await new Promise(r=>setTimeout(r,250));}
  console.log('READY',((Date.now()-t)/1000).toFixed(1),'s  download MB',(N.reduce((a,x)=>a+x[0],0)/1048576).toFixed(1),'files',N.length,'last file at',(Math.max(...N.map(x=>x[1]))/1000).toFixed(1));
  const pr=(await c.send('Profiler.stop')).profile,S=new Map(),dt=pr.timeDeltas,by=new Map(pr.nodes.map(n=>[n.id,n]));pr.samples.forEach((id,i)=>{const f=by.get(id).callFrame,k=f.functionName+' '+f.url.split('/').pop()+':'+f.lineNumber;S.set(k,(S.get(k)||0)+dt[i]/1e6)});
  const par=new Map();for(const n of pr.nodes)for(const k of n.children||[])par.set(k,n.id);const F=new Map();pr.samples.forEach((id,i)=>{const seen=new Set();for(let x=id;x;x=par.get(x)){const f=by.get(x).callFrame;if(!f.url||f.url.includes('vendor'))continue;const k=f.functionName+' '+f.url.split('/').pop()+':'+f.lineNumber;if(!seen.has(k)){seen.add(k);F.set(k,(F.get(k)||0)+dt[i]/1e6)}}});
  const top=(M,n)=>[...M].sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>'  '+x[1].toFixed(1)+' s  '+x[0]).join('\n');console.log('SELF\n'+top(S,22)+'\nINCLUSIVE (game code)\n'+top(F,40));
  await p.waitForTimeout(4000);const L=await p.evaluate(()=>[[...__live.values()],__buf,__pipe]);const Z=x=>{let s=0;for(let i=0;i<x.m;i++)s+=Math.max(1,x.w>>i)*Math.max(1,x.h>>i)*x.n;return s*bp(x.f)*x.s/1048576};
  const G={};for(const x of L[0]){const k=(x.src?'pic '+x.src.split(' ')[0]:x.m===1?'target/data':'pic other')+' '+x.f;G[k]??=[0,0];G[k][0]++;G[k][1]+=Z(x)}
  console.log('MEMORY textures',L[0].reduce((a,x)=>a+Z(x),0).toFixed(0),'buffers',(L[1]/1048576).toFixed(0),'pipelines',L[2]);for(const[k,v]of Object.entries(G).sort((a,b)=>b[1][1]-a[1][1]))console.log('  ',v[1].toFixed(1),v[0],k);
  console.log('BIGGEST');for(const x of L[0].sort((a,b)=>Z(b)-Z(a)).slice(0,60))console.log('  ',Z(x).toFixed(1),x.w+'x'+x.h+'x'+x.n,'m'+x.m,x.f,x.src,x.l);
  console.log('DOWNLOADS');for(const x of N.sort((a,b)=>b[0]-a[0]).slice(0,30))console.log('  ',(x[0]/1048576).toFixed(2),(x[1]/1000).toFixed(1)+'s',x[2]);
  await p.screenshot({path:out+'/shot.png',timeout:90000}).catch(()=>{});await b.close();
})().catch(e=>{console.log('FAILED',e);process.exit(1)});
