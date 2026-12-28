// FLUX.2 Klein views of the running game, projected back onto the real building they show. Made by tools/klein (one command per building).
// Paint: one sheet per building. The front is laid out along the street and height. Anything standing well in front of it, and every
// large side face, has a patch of its own, so each surface shows only what the cameras saw there.
// Guide: a small second picture. How deep the surface sits, how much more of the scene's own light it returns, and a slight tilt per pane.
// Light is a share of whatever light the game has at that moment, so it follows the time of day. It never glows by itself.
// Glass keeps moving reflections: Klein repainted what the panes look at, and the game mirrors it from wherever the camera is.
// ?klein=off shows the building without any of it.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
import {picture} from './pack14.js';
export const klein={on:new URLSearchParams(location.search).get('klein')!=='off',list:[],materials:0};
export async function klein14(city){
  if(!klein.on||!options.gpu||options.low)return;
  const names=await fetch('./assets/klein/buildings.json').then(r=>r.ok?r.json():[]).catch(()=>[]);
  for(const id of names)try{
    const dir='./assets/klein/'+id+'/',box=await fetch(dir+'building.json').then(r=>r.json());
    const [map,guide,view]=await Promise.all([picture(dir+'paint.webp'),new T.TextureLoader().loadAsync(dir+'guide.png'),picture(dir+'reflect-'+options.time+'.webp').catch(()=>null)]);
    map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=options.mobile?4:8;map.name='Klein '+id;
    guide.colorSpace=T.NoColorSpace;guide.flipY=false;guide.generateMipmaps=false;guide.minFilter=T.LinearFilter;guide.premultiplyAlpha=false;guide.name='Klein guide '+id;
    if(view){view.colorSpace=T.SRGBColorSpace;view.flipY=false;view.wrapS=view.wrapT=T.ClampToEdgeWrapping;view.name='Klein reflections '+id;}
    const b={id,box,map,guide,view,lift:box.reflect?.lift?.[options.time]??1};klein.list.push(b);
    const parts=new Set(box.parts),panes=new Set(box.glass);
    city.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial||m.userData.klein)continue;const key=o.name+'|'+m.name+'|'+(m.metalness>.8?'mirror':m.transparent?'clear':'solid');
      if(panes.has(key)){if(view){m.userData.klein=klein.list.length;m.userData.kleinGlass=1;klein.materials++;}}else if(parts.has(key)){m.userData.klein=klein.list.length;klein.materials++;}}});
  }catch(e){console.warn('Klein projection unavailable:',id,e);}
}
