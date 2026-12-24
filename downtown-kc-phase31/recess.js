// Supplemental ambient visibility. Project authored geometry into the same local charts
// as tools/blender/bake_theaters.py. Never change the embedded color/normal/roughness maps.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
export async function theaterShading(city){
 if(!options.high)return;
 const loader=new T.TextureLoader();
 const maps=await Promise.all(['midland','mainstreet'].map(async name=>{
    const t=await loader.loadAsync('./assets/'+name+'-ao.png');
    t.channel=1;t.anisotropy=4;return t;
 }));
 city.traverse(o=>{
   if(!o.isMesh||!o.material?.isMeshStandardMaterial||o.material.aoMap)return;
   const label=o.material.name;
   const curved=label==='HD glazed terra cotta'||o.name==='Mainstreet corner entrance';
   if(!curved&&label!=='HD midland cream terra cotta'&&!/^Midland entrance/.test(o.name))return;
   const g=o.geometry,p=g.attributes.position,uv=new Float32Array(2*p.count);
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     uv[2*i]=curved?Math.atan2(171.96-z,x+214.79)/Math.PI:((x+200.5268)*.0579013-(z-.1)*.9983223)/50;
     uv[2*i+1]=y/(curved?25:26);
   }
   g.setAttribute('uv1',new T.BufferAttribute(uv,2));
   o.material.aoMap=maps[+curved];o.material.aoMapIntensity=.91;
 });
}
