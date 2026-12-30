// Phase 32. Loads the street block by block.
// assets/cells.json says which fixed objects can be seen from each 12 m square of walkable street
// (made by tools/cells32/bake.py). Everything else is neither drawn nor kept in graphics memory.
const box={};
// A name plus where it stands. Load order changes between runs, position does not.
export function cellKey(o,T){
  if(!o.name)return null;if(o.userData.cellKey)return o.userData.cellKey;const B=box.b??=new T.Box3(),c=box.c??=new T.Vector3();
  if(o.isInstancedMesh){if(!o.count)return null;o.computeBoundingBox();B.copy(o.boundingBox);}
  else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();B.copy(o.geometry.boundingBox);}
  if(B.isEmpty()||!isFinite(B.min.x))return null;B.applyMatrix4(o.matrixWorld).getCenter(c);
  const s=[].concat(o.material)[0]?.name||'';
  return o.name+'|'+s+'|'+[c.x,c.y,c.z].map(v=>Math.round(v*2)).join();
}
export const moves=o=>{for(let q=o;q;q=q.parent)if(q.userData.moves)return true;return false;}; // the streetcar was on the list of things that stand still, and vanished on a clear street
export function hash(s){let h=2166136261;for(const c of new TextEncoder().encode(s)){h^=c;h=Math.imul(h,16777619);}return h>>>0;}

const SIZE=12,HIDDEN=4,GONE=5;       // layer 4: out of sight but still casts its shadow. Layer 5: not drawn at all
const NEAR=30,KEEP_MS=6000;          // always draw what is this close; keep pictures this long after they leave view
export async function cells({T,scene,city,renderer,camera,sun,gpu,phone,stream=true}){ // stream: false on a computer, where only the drawing is cut down and every picture stays
 
  const file=await fetch('./assets/cells.json').then(r=>r.json()),rows=new Map(),index=new Map(file.keys.map((k,i)=>[k,i]));
  for(const [k,b] of Object.entries(file.cells)){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);rows.set(k,u);}
  scene.updateMatrixWorld(true);
  const fixed=[],free=[],known=new Set(),B=new T.Box3();
  city.traverse(o=>{if(!o.isMesh||moves(o))return;let i;try{const k=o.isSkinnedMesh?null:cellKey(o,T);i=k===null?undefined:index.get(hash(k));}catch{}
    if(i===undefined)return;
    if(o.isInstancedMesh)B.copy(o.boundingBox);else B.copy(o.geometry.boundingBox);B.applyMatrix4(o.matrixWorld);
    const cut=[].concat(o.material).some(m=>m.transparent||m.alphaTest>0);
    fixed.push({o,i,box:B.clone(),layer:o.layers.mask,away:cut?GONE:HIDDEN,seen:true,tex:[]});known.add(o);});
  const from=(x,z,r)=>{const out=new Uint8Array(Math.ceil(file.keys.length/8)),a=Math.round((x-file.x0)/SIZE),b=Math.round((z-file.z0)/SIZE);let n=0;
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const c=rows.get((a+i)+','+(b+j));if(c){n++;for(let k=0;k<out.length;k++)out[k]|=c[k];}}return n?out:null;};
  const far=(b,p)=>Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z));

  // How many times this surface repeats or crops its picture, as picture widths per metre. Taken from its own triangles.
  function grain(o,t){
    const g=o.geometry,P=g.attributes.position,U=g.attributes[t.channel?'uv'+t.channel:'uv'],ix=g.index;if(!U)return 0;
    const n=(ix?ix.count:P.count)/3|0,step=Math.max(1,n/60|0),A=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),out=[],sc=new T.Vector3().setFromMatrixScale(o.matrixWorld);let k=1;
    if(o.isInstancedMesh){const m=new T.Matrix4();o.getMatrixAt(0,m);k=new T.Vector3().setFromMatrixScale(m).x||1;}k*=Math.max(sc.x,sc.y,sc.z);
    for(let i=0;i<n;i+=step){const v=[0,1,2].map(j=>ix?ix.getX(i*3+j):i*3+j);A.fromBufferAttribute(P,v[0]);C.fromBufferAttribute(P,v[1]).sub(A);D.fromBufferAttribute(P,v[2]).sub(A);
      const area=C.cross(D).length()*k*k,u=v.map(j=>[U.getX(j)*t.repeat.x,U.getY(j)*t.repeat.y]),ua=Math.abs((u[1][0]-u[0][0])*(u[2][1]-u[0][1])-(u[2][0]-u[0][0])*(u[1][1]-u[0][1]));
      if(area>1e-6&&ua>1e-9)out.push(Math.sqrt(ua/area));}
    if(!out.length)return 0;out.sort((a,b)=>a-b);return out[out.length*.2|0];
  }
  // Pictures used only by fixed objects can come and go. Anything shared with moving things stays.
  const pics=new Map(),list=m=>Object.values(m).filter(t=>t?.isTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture);
  if(gpu&&stream){
    const pinned=new Set();
    scene.traverse(o=>{if(!o.material)return;for(const m of [].concat(o.material)){for(const t of Object.values(m.userData?.b14||{}))if(t?.isTexture)pinned.add(t);if(!known.has(o))for(const t of list(m))pinned.add(t);}});
    const kept=new Set();for(const t of pinned){kept.add(t.source);if(t.source.data)kept.add(t.source.data);} // the same image can sit behind several textures
    for(const e of fixed)for(const m of [].concat(e.o.material))for(const t of list(m)){if(pinned.has(t)||kept.has(t.source)||kept.has(t.source.data)||t.isCubeTexture||t.isDataTexture)continue;
      const im=t.source.data,w=t.isCompressedTexture?t.mipmaps[0]?.width:im?.naturalWidth||im?.width,h=t.isCompressedTexture?t.mipmaps[0]?.height:im?.naturalHeight||im?.height;if(!w||!h)continue;
      let p=pics.get(t);if(!p)pics.set(t,p={t,w,h,full:t.isCompressedTexture?t.mipmaps.slice():null,orig:t.isCompressedTexture?null:im,blob:null,want:0,need:0,have:-1,busy:false});
      e.tex.push([p,m.userData?.labelAtlas||m.userData?.b14?0:grain(e.o,t)*Math.sqrt(w*h)]);}
  }
  const blank=document.createElement('canvas');blank.width=blank.height=1;{const g=blank.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,1,1);}
  const top=p=>{if(p.top!==undefined)return p.top;let l=Math.max(0,Math.min(3,Math.floor(Math.log2(Math.min(p.w,p.h)/32))));
    // Compressed pictures must start at a size that divides by 4.
    if(p.full){let k=0;while(k<l&&p.full[k+1]&&p.full[k+1].width%4===0&&p.full[k+1].height%4===0)k++;l=k;}return p.top=l;};
  const size=(p,l)=>[Math.max(1,p.w>>l),Math.max(1,p.h>>l)];
  // Which size of a picture the screen can show: texels per metre on the wall against screen pixels per metre from here.
  const sizeFor=(p,texels,d,focal)=>{if(!texels)return 0;const spare=texels/(focal/Math.max(1,d-6));return Math.max(0,Math.min(top(p),Math.floor(Math.log2(spare/1.15))));};
  function set(p,l){ // Runs inside one task, so the old and the new picture swap without a gap.
    const t=p.t;
    if(p.full){const m=p.full.slice(l);t.mipmaps=m;t.image={...t.image,width:m[0].width,height:m[0].height};t.dispose();t.version++;renderer.initTexture(t);p.have=l;return;}
    throw Error('needs image');
  }
  async function bring(p,l){
    if(p.busy)return;p.busy=true;
    try{if(p.full)set(p,l);else{
      const [w,h]=size(p,l),t=p.t;let im,bmp=null;
      if(p.blob)im=bmp=await createImageBitmap(p.blob,{premultiplyAlpha:'none',colorSpaceConversion:'none',...(l?{resizeWidth:w,resizeHeight:h,resizeQuality:'high'}:{})});
      else if(l){im=document.createElement('canvas');im.width=w;im.height=h;const g=im.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(p.orig,0,0,w,h);}else im=p.orig;
      const was=t.source.data;t.source.data=im;t.dispose();t.version++;renderer.initTexture(t);p.have=l;
      t.source.data=phone||l?blank:im;if(bmp)bmp.close();else if(im!==p.orig)im.width=im.height=0;}
    }catch(e){console.warn('Picture reload failed',e);}
    p.busy=false;
  }
  function drop(p){if(p.busy||p.have<0)return false;p.t.dispose();p.have=-1;if(!p.full)p.t.source.data=blank;return true;}
  // On a phone the copy in main memory costs as much as the one on the graphics chip. Keep it packed as a PNG instead.
  const owners=new Map();for(const p of pics.values())if(p.orig){let a=owners.get(p.orig);if(!a)owners.set(p.orig,a=[]);a.push(p);}
  // Safari turns a canvas into a PNG on the thread the game runs on, and a 2048 px one froze an iPhone for over two seconds.
  // A worker does it instead. Without one, large pictures simply stay as they are.
  let clerk=null,ticket=0;const slips=new Map();
  try{if(phone&&typeof OffscreenCanvas==='function'&&OffscreenCanvas.prototype.convertToBlob&&typeof createImageBitmap==='function'){
    clerk=new Worker(URL.createObjectURL(new Blob([`onmessage=async({data:{id,bmp}})=>{try{const c=new OffscreenCanvas(bmp.width,bmp.height);c.getContext('2d').drawImage(bmp,0,0);bmp.close();const png=await c.convertToBlob({type:'image/png'});c.width=c.height=0;postMessage({id,png});}catch(e){postMessage({id,fault:String(e)});}}`],{type:'text/javascript'})));
    clerk.onmessage=({data:{id,png,fault}})=>{const s=slips.get(id);slips.delete(id);png?s?.[0](png):s?.[1](Error(fault));};clerk.onerror=e=>{e.preventDefault?.();clerk=null;for(const s of slips.values())s[1](Error('worker stopped'));slips.clear();};
  }}catch{clerk=null;}
  const png=async im=>{const bmp=await createImageBitmap(im);if(!clerk){bmp.close();throw Error('no worker');}return new Promise((yes,no)=>{const id=++ticket;slips.set(id,[yes,no]);clerk.postMessage({id,bmp},[bmp]);});};
  let packing=0;
  async function pack(p){const im=p.orig;if(!im||p.blob||p.packing)return;p.packing=true;packing++;
    try{let b=null;
      if(im instanceof HTMLImageElement&&/^http/.test(im.src))b=await fetch(im.currentSrc||im.src,{cache:'force-cache'}).then(r=>r.ok?r.blob():null);
      else if(clerk)b=await png(im);
      else if((im.naturalWidth||im.width)*(im.naturalHeight||im.height)<=65536){let c=im;if(!(im instanceof HTMLCanvasElement)){c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;c.getContext('2d').drawImage(im,0,0);}b=await new Promise(r=>c.toBlob(r,'image/png'));if(c!==im)c.width=c.height=0;}
      if(b){while(owners.get(im).some(q=>q.busy))await new Promise(r=>setTimeout(r,20));for(const q of owners.get(im)){q.blob=b;q.orig=null;if(q.t.source.data===im&&q.have>=0)q.t.source.data=blank;}} // The browser frees the unpacked copy once nothing else uses it. Clearing it here could blank a picture still in use.
    }catch(e){console.warn('Picture not packed',e);}packing--;}

  let at='',next=0,queue=[];const spot=new T.Vector3(1e9,0,0),mat=new T.Matrix4(),q3=new T.Vector3();
  const stats={fixed:fixed.length,drawn:0,pictures:pics.size,held:0,loaded:0,dropped:0,packed:0,waiting:0};
  const cell=p=>Math.round((p.x-file.x0)/SIZE)+','+Math.round((p.z-file.z0)/SIZE);
  const reach=(e,p)=>{const d=far(e.box,p),o=e.o;if(!o.isInstancedMesh||d>40||o.count>240)return d;let r=1e9;for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);q3.setFromMatrixPosition(mat).applyMatrix4(o.matrixWorld);r=Math.min(r,Math.hypot(q3.x-p.x,q3.z-p.z));}return Math.max(0,r-3);};
  function place(p,ms){
    const see=from(p.x,p.z,1),soon=from(p.x,p.z,2),focal=renderer.domElement.height/2/Math.tan(camera.fov*Math.PI/360),bit=(u,i)=>u[i>>3]>>(i&7)&1;stats.drawn=0;
    for(const q of pics.values()){q.need=9;q.view=false;}
    for(const e of fixed){const d=far(e.box,p),seen=!see||d<NEAR||!!bit(see,e.i);
      if(seen!==e.seen){e.seen=seen;if(seen)e.o.layers.mask=e.layer;else e.o.layers.set(e.away);}
      if(seen)stats.drawn++;
      e.soon=seen||!soon||!!bit(soon,e.i)||d<NEAR+SIZE;
      if(e.soon&&e.tex.length){const r=reach(e,p);for(const [q,texels] of e.tex){q.want=ms;q.view||=seen;q.need=Math.min(q.need,sizeFor(q,texels,r,focal));}}}
    at=cell(p);spot.copy(p);
    queue=[...pics.values()].filter(q=>q.want===ms&&(q.have<0||q.need<q.have||q.need>q.have)).sort((a,b)=>(a.have<0?a.view?-1:0:a.need<a.have?1:2)-(b.have<0?b.view?-1:0:b.need<b.have?1:2));
  }
  const shadowCams=()=>{const n=sun.shadow.shadowNode;for(const l of [sun,...(n?.lights||[])])l.shadow.camera.layers.enable(HIDDEN);};
  function step(n){while(n>0&&queue.length){const q=queue.shift();if(q.busy)continue;if(q.need!==q.have&&q.need<9){bring(q,q.need);stats.loaded++;n--;}}}
  function update(ms){
    const p=camera.position;if(gpu)shadowCams();
    if(cell(p)!==at||Math.hypot(p.x-spot.x,p.z-spot.z)>4)place(p,ms);
    else if(ms>next)for(const e of fixed)if(e.soon)for(const [q] of e.tex)q.want=ms;
    if(!gpu||!stream)return;
    step(queue[0]?.have<0&&queue[0].view?6:phone?2:4);stats.waiting=queue.length; // a few per frame, so walking never stalls
    if(ms>next){next=ms+400;let n=phone?12:20;stats.held=stats.packed=0;
      for(const q of pics.values()){if(q.have>=0)stats.held++;if(q.blob)stats.packed++;if(ms-q.want>KEEP_MS&&n&&drop(q)){n--;stats.dropped++;}}
    }
    if(phone&&packing<2)for(const q of pics.values())if(q.orig&&!q.packing&&!q.busy){pack(q);break;}
  }
  // Everything that can be seen from the start, nearest view first, a few at a time so the page stays responsive.
  async function ready(tick){const p=camera.position;place(p,1);while(queue.length){step(phone?10:24);await tick?.();}}
  // For shader preparation: pictures this object needs that streaming has not brought in, at their smallest size.
  // They go through the same loader and are let go again like any other picture nobody looks at.
  const byObject=new Map(fixed.map(e=>[e.o,e]));
  async function hold(o){const e=byObject.get(o);if(!e)return;for(const [q] of e.tex)if(q.have<0&&!q.busy){q.want=performance.now();await bring(q,top(q));}}
  // How far you must walk before each fixed object can come into view: [from inside the 14th Street block, from outside it].
  // The two are drawn with different shaders. A square and a half is taken off because neighbours are shown early.
  function sight(inside){
    const here=camera.position,near=file.keys.map(()=>[Infinity,Infinity]);
    for(const [k,u] of rows){const [a,b]=k.split(',').map(Number),x=file.x0+a*SIZE,z=file.z0+b*SIZE,d=Math.max(0,Math.hypot(x-here.x,z-here.z)-SIZE*1.5),w=inside({x,z})>0?0:1;
      for(let i=0;i<u.length;i++){let v=u[i];while(v){const bit=31-Math.clz32(v&-v);v&=v-1;const n=near[i*8+bit];if(n&&d<n[w])n[w]=d;}}}
    return new Map(fixed.map(e=>[e.o,near[e.i]]));
  }
  return {update,ready,hold,sight,stats,all(){for(const e of fixed){e.o.layers.mask=e.layer;e.seen=true;}at='';}};
}
