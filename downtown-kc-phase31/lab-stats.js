// Phase 31. On-screen numbers for testing on a real computer. Loaded only with ?labstats in the address.
import {options} from './options.js';
export function stats(renderer){
  const touch=options.mobile,box=document.createElement('div');box.style.cssText=(touch?'position:fixed;left:10px;top:calc(env(safe-area-inset-top,0px) + 74px);':'position:fixed;left:12px;bottom:40px;')+'z-index:9;background:#14242eee;color:#fff;font:'+(touch?'10.5px/1.35':'13px/1.45')+' ui-monospace,monospace;padding:9px 12px;border-radius:6px;white-space:pre';
  const text=document.createElement('div'),b=document.createElement('button');b.textContent='Copy numbers';b.style.cssText='margin-top:6px;font:inherit;padding:4px 9px;cursor:pointer';box.append(text,b);document.body.append(box);
  const name=[...options.lab].join(' + ')||'Phase 30 unchanged',T=[];let last=0,shown=0,saved=0,peak=0;const from=performance.now();let line='',card='';
  navigator.gpu?.requestAdapter().then(a=>{const i=a?.info||{};card=[i.vendor,i.architecture,i.description].filter(Boolean).join(' ');});
  b.onclick=e=>{e.stopPropagation();navigator.clipboard?.writeText(line).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy numbers',1200);});};
  renderer.info.autoReset=false;let calls=0;
  return ()=>{
    calls=renderer.info.render.drawCalls;renderer.info.reset();
    const now=performance.now();if(last&&now-last<5000)T.push(now-last);last=now;if(T.length>900)T.shift();
    if(now-shown<500||T.length<20)return;shown=now;
    const mb=renderer.info.memory.total/1048576;peak=Math.max(peak,mb);const sec=(now-from)/1000|0,clock=`${sec/60|0}:${String(sec%60).padStart(2,'0')}`;
    const s=[...T].sort((a,b)=>a-b),q=p=>s[Math.min(s.length-1,s.length*p|0)],c=document.getElementById('view');
    line=`${name}\n${clock} walking, ${options.time}, ${options.weather}, ${c.width}x${c.height}\nmiddle frame ${q(.5).toFixed(1)} ms (${(1000/q(.5)).toFixed(0)} FPS)\nslow frames  ${q(.95).toFixed(1)} ms\ndraw calls   ${calls}\ngraphics memory ${mb.toFixed(0)} MB, highest ${peak.toFixed(0)}\n${card}`;text.textContent=line;
    if(now-saved>3000){saved=now;try{localStorage.setItem('kc31-last',line);}catch{}}
  };
}
