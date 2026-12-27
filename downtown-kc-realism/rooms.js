// A virtual layer of interior light through existing glazing. The existing roughness
// masks isolate the photograph's glass. Interior decor is illustrative, never survey data.
import {gi} from './gi14.js';
import * as T from './vendor/three.module.js';
import {seeded} from './district-materials.js';
import {look} from './hours.js';
import {options} from './options.js';

function interiors(){
 const c=document.createElement('canvas');c.width=1024;c.height=1024;
 const b=c.getContext('2d'),r=seeded(163);
 const rect=(x,y,w,h,color)=>{b.fillStyle=color;b.fillRect(x,y,w,h);};
 // Eight bays, street level at the bottom plus three floors of office blinds.
 for(let row=0;row<4;row++)for(let i=0;i<8;i++){
   b.save();b.translate(i*128,768-row*256);b.beginPath();b.rect(0,0,128,256);b.clip();
   const on=!row||r()<.35;
   rect(0,0,128,256,on?'#774e37':'#242628');
   rect(0,0,128,52,on?'#67412a':'#1c2228');
   rect(0,48,128,9,'#251a18');
   if(row){
     rect(0,51,128,7,on?'#ffe8b1':'#313333');
     rect(17,102,68,51,'#332c2a');rect(21,106,60,43,on?'#b9a389':'#212327');
     rect(0,182,128,74,'#17191b');
     for(let j=0;j<2;j++)rect(23+j*57,152,35,30,'#211f1e');
     const v=Math.floor(3+r()*18);
     for(let k=0;k<v;k++)rect(0,k*9,128,7,on?'#997e64':'#34383c');
    }else if(i===2||i===5){
     rect(0,0,128,256,i===2?'#211e1e':'#493129');
     rect(10,38,108,4,'#b58a65');
     for(let j=0;j<20;j++)rect(0,56+8*j,128,5,'#141414');
   }else if(i===0||i===6){
     rect(0,0,128,256,'#3a2822');rect(22,74,86,77,'#1c1716');
     rect(28,80,74,65,'#845a40');rect(38,90,54,46,'#2f2823');
     rect(0,174,128,82,'#38201c');rect(0,168,128,7,'#9c7046');
     for(let x of [14,114]){rect(x-4,65,8,42,'#ffe8a3');rect(x-5,108,10,3,'#100f0f');}
   }else{
     rect(0,62,128,118,'#2d2221');
     for(let j=0;j<3;j++){
       for(let x=4;x<124;x+=6+r()*8){
         const h=6+r()*17;
         rect(x,91+31*j-h,4+r()*4,h,['#8a542c','#ab844b','#46504a','#72402a'][Math.floor(r()*4)]);
       }
       rect(0,90+31*j,128,4,'#1b1716');rect(0,94+31*j,128,2,'#c98a4f');
     }
     rect(0,166,128,90,'#221916');rect(0,166,128,5,'#dfa863');
     for(let x=0;x<128;x+=25)rect(x,175,2,81,'#523320');
     const x=34+r()*60,y=49+r()*39;
     const flame=b.createRadialGradient(x,y,1,x,y,63);flame.addColorStop(0,'#ffd487');flame.addColorStop(1,'#ffa33b00');
     rect(0,0,128,172,flame);rect(x-1,0,2,y,'#271c1b');rect(x-10,y-7,20,8,'#332724');rect(x-8,y,16,6,'#fff0c3');
   }
   rect(0,0,5,256,'#171617');rect(119,0,9,256,'#191614');b.restore();
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
export const roomMap=interiors();
export function glazing(city){
 if(options.low)return;
 const seen=new Set();
 city.traverse(o=>{
   const m=o.material;
   if(!m?.isMeshStandardMaterial||seen.has(m))return;
   const photo=m.roughnessMap&&/photo windows|Yard House photo|14th Street (north|Main|Walnut)|entrance doors|corner entrance/.test(o.name);
   const shop=/Storefront glass|courtyard glazing|shop glazing/.test(o.name);
   const upper=['pane','glass','heritagePane','warmPane'].includes(m.userData.finish)||m.userData.interior;
   if(!photo&&!shop&&!upper)return;
   seen.add(m);
   m.userData.room=photo?'mask':shop?'shop':'office';
   const before=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-room-'+m.userData.room;
   m.onBeforeCompile=(s,r)=>{
     before(s,r);s.uniforms.roomTex={value:roomMap};
     s.vertexShader='varying vec3 roomP,roomN;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
       vec4 roomV=vec4(transformed,1.);
       vec3 rn=normal;
       #ifdef USE_INSTANCING
         roomV=instanceMatrix*roomV;rn=mat3(instanceMatrix)*rn;
       #endif
       roomP=(modelMatrix*roomV).xyz;roomN=normalize(mat3(modelMatrix)*rn);`);
     s.fragmentShader='varying vec3 roomP,roomN;uniform sampler2D roomTex;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 vR=normalize(cameraPosition-roomP);
       vec2 axisR=normalize(vec2(roomN.z,-roomN.x)+.00001);
       vec2 roomUV=vec2(dot(roomP.xz,axisR)/29.6,(roomP.y-.15)/14.32);
       vec2 deltaR=vec2(dot(vR.xz,axisR)/29.6,vR.y/14.32);
       vec3 rr=texture2D(roomTex,roomUV-deltaR*2.18).rgb;
       float shadeR=(.3+.7*smoothstep(.19,.76,abs(dot(vR,roomN))))*(1.-smoothstep(.2,.65,abs(roomN.y)));
       float maskR=${photo?'1.-smoothstep(.33,.54,roughnessFactor)':'1.'};
       float weightR=shadeR*maskR;
       outgoingLight=mix(outgoingLight,outgoingLight*.57+rr*${((gi.on?.15:.43)+look.dusk*1.05).toFixed(3)},weightR);
       #include <opaque_fragment>`);
   };
 });
}
