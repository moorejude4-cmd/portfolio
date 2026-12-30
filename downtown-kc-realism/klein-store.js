// All of Klein's pictures in two texture arrays, all the numbers of the walls in one table. A surface reads from these three things however many walls
// there are: more walls mean more rows and more used room, never more pictures at once, more materials or more shaders.
//   paint   sheets, reflections and their small far copies   desktop BC7, phones what their chip has (ASTC, ETC2), otherwise plain RGBA
//   guide   depth, light and tilt                             plain RGBA, not colour
//   numbers one row of STRIDE vec4 a wall                     storage buffer
import * as T from './vendor/three.module.js';
export const STRIDE=96,HEAD=15,MOST=(STRIDE-HEAD)/3|0,PAINT=4096,GUIDE=1024;
const MIPS=5,CELL=64,FINE=8; // five sizes of paint: a corner of a picture has to fall on a whole block in the smallest one
// Finds room for rectangles in the layers of an array. Everything in cells.
export class Room{
  constructor(n,layers){this.n=n;this.at=Array.from({length:layers},()=>new Uint8Array(n*n));this.used=0;this.peak=0;this.live=new Set();this.moved=0;}
  take(w,h,last=false){const n=this.n,N=this.at.length;if(w>n||h>n)return null; // last: far copies stay for the visit, they fill the last layers and keep out of the way
    for(let i=0;i<N;i++){const l=last?N-1-i:i,g=this.at[l],run=new Uint8Array(n*n);
      for(let y=0;y<n;y++)for(let x=n-1,r=0;x>=0;x--)run[y*n+x]=r=g[y*n+x]?0:r+1; // free cells to the right of each cell
      for(let x=0;x+w<=n;x++)for(let y=0,k=0;y<n;y++){k=run[y*n+x]>=w?k+1:0;if(k===h){const s={l,x,y:y-h+1,w,h,last};this.fill(s,1);this.live.add(s);this.used+=w*h;this.peak=Math.max(this.peak,this.used);return s;}}}
    return null;}
// Enough is free, but in pieces: the place that needs the least moving is cleared, what lies there goes to other layers. Gives [[slot, where it was], ...] or null
  shuffle(w,h){const n=this.n,cost=[];if(w>n||h>n||n*n*this.at.length-this.used<w*h)return null;const by=this.at.map(()=>[]);for(const s of this.live)by[s.l].push(s);
    for(let l=0;l<this.at.length;l++)for(let y=0;;y=Math.min(y+4,n-h)){for(let x=0;;x=Math.min(x+4,n-w)){let c=0;for(const s of by[l])if(s.x<x+w&&s.x+s.w>x&&s.y<y+h&&s.y+s.h>y)c+=s.w*s.h;cost.push([c,l,x,y]);if(x===n-w)break;}if(y===n-h)break;}
    cost.sort((a,b)=>a[0]-b[0]);
    for(const [,l,x,y] of cost.slice(0,24)){const go=by[l].filter(s=>s.x<x+w&&s.x+s.w>x&&s.y<y+h&&s.y+s.h>y).sort((a,b)=>b.w*b.h-a.w*a.h),keep=this.at[l].slice(),done=[];for(const s of go)this.fill(s,0);const grid=this.at[l];this.at[l]=new Uint8Array(n*n).fill(1); // nothing may land in the layer it comes from
      let ok=true;for(const s of go){const t=this.take(s.w,s.h,s.last);if(!t){ok=false;break;}this.live.delete(t);this.used-=t.w*t.h;done.push([s,{l:s.l,x:s.x,y:s.y},t]);}
      if(ok){this.at[l]=grid;for(const [s,,t] of done){s.l=t.l;s.x=t.x;s.y=t.y;}this.moved+=done.length;return done.map(d=>d.slice(0,2));}
      for(const [,,t] of done)this.fill(t,0);this.at[l]=keep;}
    return null;}
  fits(l,move){const got=[];for(const [w,h] of l){let s=this.take(w,h);if(!s&&move){const m=this.shuffle(w,h);if(m){move(m);s=this.take(w,h);}}if(!s)break;got.push(s);}for(const s of got)this.give(s);return got.length===l.length;} // asked before anything is downloaded
  fill(s,v){const n=this.n,g=this.at[s.l];for(let y=s.y;y<s.y+s.h;y++)g.fill(v,y*n+s.x,y*n+s.x+s.w);}
  give(s){this.live.delete(s);this.fill(s,0);this.used-=s.w*s.h;}
}
export async function makeStore(renderer,{walls,tones=0,paintLayers,guideLayers,pack=true,phone=null}){
  const G=await import('./vendor/three.webgpu.js'),be=renderer.backend,dev=be.device,queue=dev.queue,bc=pack&&!phone&&dev.features.has('texture-compression-bc');
  const format=phone||(bc?'bc7-rgba-unorm-srgb':'rgba8unorm-srgb'),block=phone||bc;
  const array=async(name,size,layers,format,mips,colour)=>{ // three makes a tiny array and the real one takes its place before anything has seen it
    layers=Math.max(2,Math.min(layers,dev.limits.maxTextureArrayLayers));const t=new T.DataArrayTexture(new Uint8Array(4*4*4*2),4,4,2);t.name=name;t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=mips>1?T.LinearMipmapLinearFilter:T.LinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;t.flipY=false;if(colour)t.anisotropy=phone?4:8;t.needsUpdate=true;
    renderer.initTexture(t);const d=be.get(t),old=d.texture;let real;for(;;){dev.pushErrorScope('out-of-memory');dev.pushErrorScope('validation');real=dev.createTexture({label:name,size:[size,size,layers],mipLevelCount:mips,format,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.COPY_SRC|(/^rgba8/.test(format)?GPUTextureUsage.RENDER_ATTACHMENT:0)});const bad=await dev.popErrorScope()||await dev.popErrorScope();if(!bad)break;real.destroy();if(layers<=2)throw Error('No memory for '+name);stats.shrunk++;layers=Math.max(2,Math.floor(layers*.7));} // a machine with less memory gets fewer layers, and streaming keeps to what fits
    d.texture=real;d.textureDescriptorGPU={...d.textureDescriptorGPU,format,mipLevelCount:mips,size:{width:size,height:size,depthOrArrayLayers:layers}};old.destroy();return {t,gpu:d.texture,layers};};
  const stats={shrunk:0},paint=await array('Klein pictures',PAINT,paintLayers,format,MIPS,true),guide=await array('Klein guides',GUIDE,guideLayers,'rgba8unorm',1,false);
  const roomP=new Room(PAINT/CELL,paint.layers),roomG=new Room(GUIDE/FINE,guide.layers),rows=walls+1,data=new Float32Array((rows*STRIDE+tones+1)*4),table=new G.StorageBufferAttribute(data,4);table.name='Klein numbers';
  const bytes=f=>/^rgba8/.test(f)?4:/etc2-rgb8unorm/.test(f)?.5:1,mb=(size,l,f,m)=>size*size*l*bytes(f)*(m?1.3320:1)/1048576;
  let squeeze=null;if(bc)squeeze=(await import('./squeeze.js')).squeezeInto(renderer);
  Object.assign(stats,{format,paintLayers:paint.layers,guideLayers:guide.layers,paintMB:+mb(PAINT,paint.layers,format,1).toFixed(1),guideMB:+mb(GUIDE,guide.layers,'rgba8unorm',0).toFixed(1),tableMB:+(data.byteLength/1048576).toFixed(2),uploads:0,refused:0,moved:0,quality:[]});
  // Row 0 belongs to no wall: a surface that was cut out of nothing reads it and stays as the game made it. Colour corrections follow after the last row
  data.set([0,1,0,1],8);data.set([0,0,1,1],16);data.set([1,1,0,0],20);for(const k of [7,8,9])data.set([0,0,1,1],k*4);data.set([0,-1,-1,0],40);data.set([1,1,1,0],rows*STRIDE*4);
  const toneAt=rows*STRIDE,put=(o,v)=>{data.set(v,o);const b=be.get(table).buffer;if(b)queue.writeBuffer(b,o*4,data,o,v.length);else table.needsUpdate=true;},tone=(i,v)=>put((toneAt+i)*4,v);
  const write=(i,k,...v)=>{const o=(i*STRIDE+k)*4;data.set(v,o);const b=be.get(table).buffer;if(b)queue.writeBuffer(b,o*4,data,o,v.length);else table.needsUpdate=true;};
  // A picture with a rim of its own colours around it, so its edges never mix with a neighbour's in the smaller sizes.
  const rimmed=(im,pad)=>{const W=Math.ceil((im.width+2*pad)/CELL)*CELL,H=Math.ceil((im.height+2*pad)/CELL)*CELL,c=new OffscreenCanvas(W,H),g=c.getContext('2d');g.drawImage(im,0,0,1,im.height,0,pad,pad,im.height);g.drawImage(im,im.width-1,0,1,im.height,pad+im.width,pad,W-pad-im.width,im.height);g.drawImage(im,0,0,im.width,1,pad,0,im.width,pad);g.drawImage(im,0,im.height-1,im.width,1,pad,pad+im.height,im.width,H-pad-im.height);
    for(const [sx,sy,x,y,w,h] of [[0,0,0,0,pad,pad],[im.width-1,0,pad+im.width,0,W-pad-im.width,pad],[0,im.height-1,0,pad+im.height,pad,H-pad-im.height],[im.width-1,im.height-1,pad+im.width,pad+im.height,W-pad-im.width,H-pad-im.height]])g.drawImage(im,sx,sy,1,1,x,y,w,h);
    g.drawImage(im,pad,pad);return c;};
  async function putPaint(im,pad=16,last=false){ // ImageBitmap, or a compressed picture from a KTX2 file. Gives {rect,free} or null when there is no room
    const zip=im.isCompressedTexture,w=zip?im.image.width:im.width,h=zip?im.image.height:im.height,W=Math.ceil((w+(zip?0:2*pad))/CELL),H=Math.ceil((h+(zip?0:2*pad))/CELL),s=roomP.take(W,H,last);if(!s){stats.refused++;return null;}
    const x=s.x*CELL,y=s.y*CELL;
    if(zip){const B=bytes(format)*16;for(let l=0;l<MIPS&&l<im.mipmaps.length;l++){const m=im.mipmaps[l],bw=Math.ceil(m.width/4),bh=Math.ceil(m.height/4);queue.writeTexture({texture:paint.gpu,mipLevel:l,origin:{x:x>>l,y:y>>l,z:s.l}},m.data,{bytesPerRow:bw*B,rowsPerImage:bh},{width:bw*4,height:bh*4});}pad=0;}
    else{const c=rimmed(im,pad),t=new T.Texture(c.transferToImageBitmap());c.width=c.height=1; // the canvas gives its memory back now, not whenever the browser tidies up
     t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.premultiplyAlpha=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.name='Klein on its way';t.needsUpdate=true;renderer.initTexture(t);const from=be.get(t).texture;
      if(bc){const q=await squeeze(from,paint.gpu,x,y,s.l,MIPS);if(w*h>5e5)stats.quality.push(+q.toFixed(1));}
      else{const e=dev.createCommandEncoder();for(let l=0;l<MIPS;l++)e.copyTextureToTexture({texture:from,mipLevel:l},{texture:paint.gpu,mipLevel:l,origin:{x:x>>l,y:y>>l,z:s.l}},[from.width>>l,from.height>>l]);queue.submit([e.finish()]);}
      t.image.close?.();t.dispose();await queue.onSubmittedWorkDone();} // the picture on its way keeps its memory until the card has caught up. Without waiting they pile up for as long as someone walks
    stats.uploads++;return {slot:s,get rect(){return [s.x*CELL+pad,s.y*CELL+pad,w,h];},get layer(){return s.l;},free:()=>roomP.give(s)};
  }
  function putGuide(im){const s=roomG.take(Math.ceil((im.width+2)/FINE),Math.ceil((im.height+2)/FINE));if(!s){stats.refused++;return null;}const x=s.x*FINE,y=s.y*FINE;queue.copyExternalImageToTexture({source:im,flipY:false},{texture:guide.gpu,origin:{x,y,z:s.l},premultipliedAlpha:false,colorSpace:'srgb'},[im.width,im.height]);stats.uploads++;return {rect:[x,y,im.width,im.height],layer:s.l,free:()=>roomG.give(s)};}
  const use=()=>({...stats,paintUsed:+(roomP.used/(roomP.n**2*paint.layers)).toFixed(3),paintPeak:+(roomP.peak/(roomP.n**2*paint.layers)).toFixed(3),guideUsed:+(roomG.used/(roomG.n**2*guide.layers)).toFixed(3)});
  const moved=m=>{const e=dev.createCommandEncoder();for(const [s,was] of m)for(let l=0;l<MIPS;l++)e.copyTextureToTexture({texture:paint.gpu,mipLevel:l,origin:{x:was.x*CELL>>l,y:was.y*CELL>>l,z:was.l}},{texture:paint.gpu,mipLevel:l,origin:{x:s.x*CELL>>l,y:s.y*CELL>>l,z:s.l}},[s.w*CELL>>l,s.h*CELL>>l]);queue.submit([e.finish()]);stats.moved+=m.length;api.moved?.(new Set(m.map(q=>q[0])));};
  const fits=l=>{const p=roomP.peak,ok=roomP.fits(l.map(([w,h,pad])=>[Math.ceil((w+2*pad)/CELL),Math.ceil((h+2*pad)/CELL)]),moved);roomP.peak=p;if(!ok)stats.refused++;return ok;};
  const api={fits,tone,toneAt,paint:paint.t,guide:guide.t,table,write,putPaint,putGuide,use,block};
  return api;
}
// The row of one wall. gpu.js reads it in the same order.
export function rowOf(b,time,warn){
  const {box}=b,o=[],e=box.main,f=box.fade||[0,0],r=box.reflect,late=box.claim>2,fr=box.front.filter(q=>!q.back),bk=box.front.filter(q=>q.back),n=(...v)=>o.push(...v.map(x=>+(x??0)));
  let all=[...fr.map(q=>[q,0]),...box.side.map(q=>[q,1]),...bk.map(q=>[q,2])];if(all.length>MOST){warn?.(b.id,all.length);all=all.slice(0,MOST);}const c=k=>all.filter(q=>q[1]===k).length;
  n(...box.frame[0],late?1:0);n(...box.frame[1],box.bare?1:0);n(e.u0,e.u1,e.y0,e.y1);n(e.v0,e.v1,box.gain*(box.hours?.[time]??1),r?.lift?.[time]??1);n(...e.rect);n(...box.size,c(0),c(1));n(c(2),f[0],f[1],0);
  n(0,0,1,1);n(0,0,1,1);n(0,0,1,1);n(0,-1,-1,r?.split??0); // where its pictures are: paint, guide, reflections, and their layers. -1: not here
  n(r?.top,r?.floor,r?.az??1,0);n(r?.el[0],r?.el[1]??1,r?.base[0],r?.base[1]);for(const i of [0,1])n(r?.rows[i].u,r?.rows[i].v,r?.rows[i].y,r?.far[i]??-20);
  for(const [q,k] of all){if(k===1){n(q.at,q.lean,q.sign,(q.wall?1:0)+(q.turn?2:0));n(q.y0,q.y1,q.v0,q.v1);}else{n(q.u0,q.u1,q.y0,q.y1);n(q.v0,q.v1,q.back,(q.turn?1:0)+(!late||q.u0<=e.u0+.1&&f[0]?2:0)+(!late||q.u1>=e.u1-.1&&f[1]?4:0));}n(...q.rect);}
  return o;
}
