// Phase 29. Keeps the phone version inside Safari's memory limit.
// Every painted or loaded picture is shrunk as it becomes a texture, and the
// full-size original is released right away. Loaded first, before any texture exists.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
// Largest picture kept on a phone, in pixels. Wide signs may be smaller than square walls.
// A canvas can ask for more with canvas.kcKeep, used by the shared sign sheet.
const WALL=512*512,SIGN=576*144,DETAIL=256*256;
// The 14th Street block ships its own phone-size pictures. Leave them as they are.
const KEEP=[[/textures\/phone\//,2048*768]];
const small=new WeakMap(),users=new Map();
export const slim={before:0,after:0};
export const fit=(w,h)=>options.mobile?Math.min(1,Math.sqrt((Math.max(w/h,h/w)>2.2?SIGN:WALL)/(w*h))):1;
export function shrink(im,limit){
  const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;if(!w||!h)return im;
  const src=im.currentSrc||im.src||'',cap=limit||im.kcKeep||KEEP.find(([k])=>k.test(src))?.[1]||(/-(normal|orm)\.jpg/.test(src)?DETAIL:Math.max(w/h,h/w)>2.2?SIGN:WALL);
  slim.before+=w*h*4;const k=Math.sqrt(cap/(w*h));if(k>=.95){slim.after+=w*h*4;return im;}
  const c=document.createElement('canvas');c.width=Math.max(4,Math.round(w*k));c.height=Math.max(4,Math.round(h*k));
  const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);slim.after+=c.width*c.height*4;return c;
}
if(options.mobile){
  const old=Object.getOwnPropertyDescriptor(T.Texture.prototype,'needsUpdate');
  Object.defineProperty(T.Texture.prototype,'needsUpdate',{configurable:true,get:old.get,set(v){
    const im=this.source?.data;
    if(v===true&&im&&!this.isCompressedTexture&&!this.isRenderTargetTexture&&!im.data&&(im instanceof HTMLCanvasElement||im instanceof HTMLImageElement||typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap)){
      let s=small.get(im);if(!s){s=shrink(im);small.set(im,s);if(s!==im){small.set(s,s);release(im);}}
      if(s!==im)this.source.data=s;
    }
    if(v===true&&this.source&&!this.isRenderTargetTexture){let u=users.get(this.source);if(!u)users.set(this.source,u=new Set());u.add(this);}
    old.set.call(this,v);
  }});
}
// Safari holds on to a canvas until its size is set to zero.
function release(im){if(im instanceof HTMLCanvasElement)im.width=im.height=0;else im.close?.();}
// Once the graphics chip holds a picture, the copy in main memory is only needed to
// upload it again. Checks every couple of seconds as new streets come into view.
export function freeUploaded(renderer){
  if(!options.mobile||!renderer.properties)return ()=>{};
  let next=4;
  return seconds=>{
    if(seconds<next)return;next=seconds+2;
    for(const [source,set] of users){
      let ready=true;for(const t of set){const p=renderer.properties.has(t)&&renderer.properties.get(t);if(!p||p.__version!==t.version){ready=false;break;}}
      if(!ready)continue;users.delete(source);
      for(const t of set)if(t.isCompressedTexture)for(const m of t.mipmaps)m.data=null;
      const im=source.data;if(im instanceof HTMLCanvasElement)im.width=im.height=0;else if(im?.close)im.close();
      else if(im instanceof HTMLImageElement)im.src='data:,';
    }
  };
}
