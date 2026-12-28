// The city loads in steps, and each step used to ask for its files only once the step before had finished, so the
// connection sat half idle. This asks for the later steps' files early and side by side. The browser hands each one
// over when the game asks for it, so nothing is downloaded twice. The list is recorded from a real start (tools/overhaul/preload.py).
export const early={asked:0,done:0,failed:0};
// Not every browser hands over a file that is still on its way. Asks for one tiny file both ways at once and counts the downloads.
async function reuses(){
  try{
    const url=new URL('./assets/gi/probes.json?once='+Date.now().toString(36),location.href).href,l=document.createElement('link');l.rel='preload';l.as='fetch';l.crossOrigin='anonymous';l.href=url;
    const loaded=new Promise(r=>{l.onload=l.onerror=r;setTimeout(r,3000);});document.head.append(l);await Promise.all([loaded,fetch(url).then(r=>r.arrayBuffer())]);await new Promise(r=>setTimeout(r,0));l.remove();
    const n=performance.getEntriesByName(url).filter(e=>e.transferSize>0).length;return n===1; // 0 means the browser does not say: do without
  }catch{return false;}
}
export async function preload(options,at=10){
  if(!options.gpu||new URLSearchParams(location.search).has('nopreload'))return;
  const all=await fetch('./assets/preload.json').then(r=>r.ok?r.json():null).catch(()=>null),list=all?.[options.mobile?'phone':'desktop'];if(!list)return;
  if(!await reuses()){early.off='this browser fetches preloaded files twice';return;}
  const asked=new Set(performance.getEntriesByType('resource').map(e=>e.name));let i=0;
  const next=()=>{
    while(i<list.length){
      const [kind,file]=list[i++],url=new URL('./'+file.replace('{time}',options.time),location.href).href;if(asked.has(url))continue;asked.add(url);
      const l=document.createElement('link');l.rel='preload';l.as=kind;l.crossOrigin='anonymous';l.fetchPriority='low';l.href=url;
      const end=ok=>()=>{ok?early.done++:early.failed++;l.remove();next();};l.onload=end(true);l.onerror=end(false);early.asked++;document.head.append(l);return;
    }
  };
  for(let k=0;k<at;k++)next();
}
