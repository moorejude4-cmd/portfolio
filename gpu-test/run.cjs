const {chromium}=require('playwright-core'),out=process.argv[2];
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:false,args:['--enable-unsafe-webgpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  const p=await(await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1})).newPage();
  p.on('pageerror',e=>console.log('PAGE',String(e).slice(0,200)));p.on('console',m=>{if(m.type()==='error'||/WebGPU/.test(m.text()))console.log('LOG',m.text().slice(0,200))});
  const t=Date.now();
  await p.goto('https://moorejude4-cmd.github.io/portfolio/downtown-kc-experimental/?renderer=webgpu&quality=high&far=built&adaptive=off&sound=off&labstats=1',{timeout:120000});
  console.log('adapter',JSON.stringify(await p.evaluate(async()=>{const a=await navigator.gpu?.requestAdapter();return a?[a.info.vendor,a.info.architecture,a.info.description,a.info.isFallbackAdapter]:null})));
  for(let i=0;i<300;i++){if(await p.evaluate(()=>{const s=document.querySelector('#start');return !!s&&!s.disabled}))break;await new Promise(r=>setTimeout(r,1000));}
  console.log('ready after',Math.round((Date.now()-t)/1000),'s',p.url().split('?')[1]);
  console.log('frames',JSON.stringify(await p.evaluate(()=>new Promise(r=>{const T=[];let l=performance.now();const s=l;const f=()=>{const n=performance.now();T.push(n-l);l=n;n-s<20000?requestAnimationFrame(f):(T.sort((a,b)=>a-b),r({count:T.length,middle:Math.round(T[T.length>>1]),slow:Math.round(T[T.length*.95|0])}))};requestAnimationFrame(f)}))));
  await p.screenshot({path:out+'/shot.png',timeout:60000}).catch(e=>console.log('no shot',String(e).slice(0,150)));
  console.log(await p.evaluate(()=>document.body.innerText.slice(0,500)));await b.close();
})().catch(e=>{console.log('FAILED',e);process.exit(1)});
