const q=new URLSearchParams(location.search);
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
// WebGPU is the default wherever it really works. Any choice in the address wins.
const crash='kc-webgpu-start',note={get(){try{return localStorage.getItem(crash);}catch{return null;}},set(v){try{v?localStorage.setItem(crash,v):localStorage.removeItem(crash);}catch{}}};
const asked=q.get('renderer'),fine=!q.get('quality')||['high','ultra'].includes(q.get('quality'));
let capable=false;
if(!asked&&fine&&navigator.gpu)try{
  const a=await Promise.race([navigator.gpu.requestAdapter({powerPreference:'high-performance'}),new Promise(r=>setTimeout(r,4000))]);
  capable=!!a&&!(a.info?.isFallbackAdapter??a.isFallbackAdapter);
}catch{}
// A phone that ran out of memory reloads the page without warning. Next time it starts in the lighter version.
// Only that once: the start after that tries the full version again.
let why=null;
if(mobile&&capable){if(note.get()){capable=false;why='the full version closed early last time';note.set(null);}}
else if(mobile&&!asked&&fine)why='this browser offered no usable WebGPU';
const gpu=asked==='webgpu'||capable;
// Being put in the background and closed there is not a crash, so the note is only up while the page is on screen.
if(mobile&&gpu&&!asked){const till=Date.now()+60000,up=()=>note.set(!document.hidden&&Date.now()<till?'1':null);up();setTimeout(up,60500);document.addEventListener('visibilitychange',up);addEventListener('pagehide',()=>note.set(null));}
const requested=['low','medium','high','ultra'].includes(q.get('quality'))?q.get('quality'):mobile&&!gpu?'low':'high';
const quality=mobile && requested==='ultra'?'high':requested;
export const options={time:['day','overcast','golden','blue','night'].includes(q.get('time'))?q.get('time'):'day',quality,mobile,gpu,why,low:quality==='low',
  high:['high','ultra'].includes(quality),ultra:quality==='ultra',adaptive:q.get('adaptive')!=='off',
  // Past 170 m: 'built' draws the modelled skyline, 'live' streams Google's city. Phones start on built to save memory.
  far:['built','live'].includes(q.get('far'))?q.get('far'):mobile?'built':'live',
  weather:['clear','rain','passing'].includes(q.get('weather'))?q.get('weather'):'clear',
  // GT-VBAO contact shading is on in WebGPU High, 14th Street block only. ?lab=off turns it off. See lab31.js.
  // The upscaler and VLAM stay off unless the address asks.
  lab:new Set(!gpu||quality==='low'||quality==='medium'?[]:(q.get('lab')??(quality==='high'?'gtvbao':'')).split(',').filter(x=>['gtvbao','fsr','splat'].includes(x))),
  labq:q.get('labq')==='ultra'?'ultra':'high',
  // Contact shading is worked out at half size on phones and widened along edges. ?ao=full or ?ao=half overrides, for comparison.
  aoHalf:q.get('ao')==='half'||mobile&&q.get('ao')!=='full',labratio:Math.min(3,Math.max(1,+q.get('labratio')||0))*(+q.get('labratio')>0),labview:q.get('labview'),labsplat:q.get('labsplat'),labstats:q.has('labstats'),
  pack:q.get('pack')!=='off', // Phase 33: BC7 pictures on desktop. See squeeze.js.
  solid:q.get('solid')!=='off', // desktop: fixed things go through the shadow and depth passes together, see solid.js
  cells:q.get('cells')==='off'?false:q.get('cells')||true, // Phase 32: draw and keep only what can be seen from here. See cells.js.
  cap:[30,60].includes(+q.get('cap'))?+q.get('cap'):0, // frames a second. 0: whatever the browser offers
  sound:q.get('sound')!=='off',ratio:Math.min(devicePixelRatio,mobile&&quality==='low'?1.4:mobile?1.5:quality==='low'?1:quality==='ultra'?2:1.5)};
export function retryGL(error){
  console.warn('WebGPU unavailable. Restarting with WebGL.',error?.message||error?.reason||'device lost');
  const url=new URL(location.href);url.searchParams.set('renderer','webgl');url.searchParams.set('fellback','1');location.replace(url);
}

export function graphicsPanel(audio){
  const panel=document.querySelector('#graphics'),form=panel.querySelector('form'),el=form.elements;
  el.time.value=options.time;el.quality.value=options.quality;el.far.value=options.far;el.renderer.value=options.gpu?'webgpu':'webgl';
  el.weather.value=options.weather;el.adaptive.checked=options.adaptive;el.sound.checked=options.sound;el.cap.value=options.cap||'native';
  const show=()=>{
    if(document.pointerLockElement)document.exitPointerLock();
    el.weather.value=options.weather;el.sound.checked=options.sound;el.adaptive.checked=options.adaptive;el.cap.value=options.cap||'native';
    el.time.value=options.time;el.quality.value=options.quality;el.renderer.value=options.gpu?'webgpu':'webgl';
    el.apply.textContent='Apply';
    panel.showModal();
  };
  document.querySelector('#tune').onclick=show;
  document.addEventListener('keydown',e=>{
    if(e.repeat||panel.open)return;
    if(e.code==='KeyG')show();
    if(e.code==='KeyM'){options.sound=!options.sound;el.sound.checked=options.sound;audio.unlock();}
    if(e.code==='KeyR'){options.weather=options.weather==='rain'?'clear':'rain';el.weather.value=options.weather;}
  });
  form.onchange=()=>{
    const restart=el.far.value!==options.far||el.time.value!==options.time||el.quality.value!==options.quality||el.renderer.value!==(options.gpu?'webgpu':'webgl');
    el.apply.textContent=restart?'Restart walk':'Apply';
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const url=new URL(location.href);
    for(const k of ['quality','renderer','weather','time','far','cap'])url.searchParams.set(k,el[k].value);
    for(const k of ['adaptive','sound'])url.searchParams.set(k,el[k].checked?'on':'off');
    if(el.far.value!==options.far||el.time.value!==options.time||el.quality.value!==options.quality||el.renderer.value!==(options.gpu?'webgpu':'webgl')){location.assign(url);return;}
    options.cap=+el.cap.value||0;options.weather=el.weather.value;options.sound=el.sound.checked;options.adaptive=el.adaptive.checked;
    history.replaceState(null,'',url);audio.unlock();panel.close();
  };
  panel.querySelector('[data-close]').onclick=()=>panel.close();
  return panel;
}
export function adaptiveResolution(renderer,resize){
  let seconds=0,frames=0,fast=0,initial=0;
  // `idle`: the game is drawing slowly on purpose to save battery. That says nothing about how hard the scene is.
  return (dt,idle=false)=>{
    if(idle){seconds=frames=fast=0;return;}
    if(!options.adaptive){
      if(renderer.getPixelRatio()!==options.ratio){renderer.setPixelRatio(options.ratio);resize();}
      return;
    }
    if(document.hidden||dt<=0||dt>2||++initial<16)return;
    seconds+=dt;frames++;
    if(seconds<2.2||frames<10)return;
    const fps=frames/seconds,goal=options.mobile?30:60,limit=options.cap?Math.min(goal,options.cap):goal,r=renderer.getPixelRatio();
    fast=fps>limit*.96?fast+1:0;
    const next=fps<.83*limit?Math.max(Math.min(options.ratio,options.mobile ? 1 : .72),r*.87):fast>=3?Math.min(options.ratio,r*1.075):r;
    if(Math.abs(next-r)>.015){renderer.setPixelRatio(next);resize();fast=0;}
    seconds=frames=0;
  };
}
