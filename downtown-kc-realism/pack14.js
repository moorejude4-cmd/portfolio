// Phones: 14th Street's pictures as KTX2, which stay compressed in graphics memory (a quarter of the size or less).
// Anything missing, or a device without a compressed format, falls back to the ordinary picture. Desktop packs its own (squeeze.js).
import * as T from './vendor/three.module.js';
import {options} from './options.js';
let basis=null,known=null;export const packed={ktx2:[],plain:[]};const plain=new T.TextureLoader();
export async function openPack(renderer){
  if(!options.mobile||!renderer||new URLSearchParams(location.search).has('noktx'))return;
  try{known=new Set(await fetch('./assets/ktx14/list.json').then(r=>r.json()));const {KTX2Loader}=await import('./vendor/tiles.js');basis=new KTX2Loader().setTranscoderPath('./vendor/basis/').setWorkerLimit(2).detectSupport(renderer);}catch(e){console.warn('Compressed pictures unavailable:',e);basis=null;}
}
export function closePack(){basis?.dispose();basis=null;}
export async function picture(url){
  const id=url.replace('./assets/','').replace('/phone/','/').replace(/\.\w+$/,'').replaceAll('/','_');
  if(basis&&known?.has(id))try{const t=await basis.loadAsync('./assets/ktx14/'+id+'.ktx2');t.name=id;packed.ktx2.push(id);return t;}catch(e){console.warn('Compressed picture failed, using the plain one:',id,e);}
  packed.plain.push(id);return plain.loadAsync(url);
}
