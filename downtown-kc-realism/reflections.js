// Local probes generated with tools/review/build_probes.py from the game meshes alone.
import * as T from './vendor/three.module.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
export const probes=[];
function abrasion(){
  const r=seeded(614),c=document.createElement('canvas');c.width=c.height=1024;
  const ctx=c.getContext('2d'),data=ctx.createImageData(1024,1024);
  for(let i=0;i<data.data.length;i+=4){
    const v=179+96*(r()+r()-1);
    data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);
  for(let k=0;k<820;k++){
    const a=1+r()*5;ctx.fillStyle=r()<.5?'#f9f5dd50':'#27273260';
    ctx.beginPath();ctx.ellipse(r()*1024,r()*1024,a,a*.5,r()*Math.PI,0,6.284);ctx.fill();
  }
  function fracture(x,y,angle,len,depth){
    for(let n=0;n<len;n++){
      const b=angle+.98*(r()-.5),u=x+Math.cos(b)*4,v=y+Math.sin(b)*4;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=1+r()*depth*1.7;ctx.strokeStyle='#1a17168e';ctx.stroke();
      x=u;y=v;
      if(depth>1&&r()<.055)fracture(x,y,b+.75,6+r()*19,depth-1);
    }
  }
  for(let i=0;i<16;i++)fracture(110+r()*804,110+r()*804,r()*6.28,20+r()*57,2);
  for(let i=0;i<37;i++){
    const x=r()*1024,y=r()*1024,a=5+r()**3*76,g=ctx.createRadialGradient(x,y,0,x,y,a);
    g.addColorStop(0,'#30231c94');g.addColorStop(1,'#35312e00');ctx.fillStyle=g;ctx.fillRect(x-a,y-a,a*2,a*2);
  }
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
export const wear=abrasion();
export async function reflections(city,wet){
  if(!options.high)return;
  const loader=new T.TextureLoader();
  probes.push(...await Promise.all(['main','fourteenth','court'].map(async id=>{
    const t=await loader.loadAsync('./assets/probe-'+id+'.jpg');
    t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;return t;
  })));
  const street=await loader.loadAsync('./assets/probe-block14.jpg');street.colorSpace=T.SRGBColorSpace;street.wrapS=T.RepeatWrapping;probes.push(street);
  const seen=new Set();
  city.traverse(o=>{
    const m=o.material;if(!m?.isMeshStandardMaterial||seen.has(m)||o.name.startsWith('HD ')&&m.userData.finish!=='glass14')return;
    const f=m.userData.finish,road=m.userData.weatherSurface==='road';
    if(!road&&!['glass','green','clear','heritagePane','pane','warmPane','metal','glass14'].includes(f)&&
       !/^Parked cars .* (paint|glass)$/.test(o.name)&&!(m.transparent&&m.metalness>.2&&m.roughness<.25))return;
    seen.add(m);m.userData.probe=road?'road':'specular';
    const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-local-'+road;
    m.onBeforeCompile=(s,r)=>{
      previous(s,r);Object.assign(s.uniforms,{kcMain:{value:probes[0]},kcFourteen:{value:probes[1]},kcCourt:{value:probes[2]},kcBlock:{value:probes[3]},kcFilm:wet});
      s.fragmentShader='uniform sampler2D kcMain,kcFourteen,kcCourt,kcBlock;uniform float kcFilm;\n'+s.fragmentShader
        .replace('#include <opaque_fragment>',`
        vec3 krP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        vec3 krV=normalize(vViewPosition);
        vec3 krD=transpose(mat3(viewMatrix))*reflect(-krV,normal);
        vec2 krUV=vec2(atan(krD.z,krD.x)*.15915494+.5,asin(clamp(krD.y,-1.,1.))*.31830989+.5);
        float krLod=${road?'1.0+roughnessFactor*4.':'1.25'};
        vec3 krImage=mix(textureLod(kcMain,krUV,krLod).rgb,textureLod(kcFourteen,krUV,krLod).rgb,smoothstep(-55.,21.,krP.z));
        krImage=mix(krImage,textureLod(kcCourt,krUV,krLod).rgb,1.-smoothstep(18.,37.,distance(krP.xz,vec2(50.,-4.))));
        float krF=pow(1.-clamp(dot(krV,normal),0.,1.),3.);
        ${road?'':`// 14th, Main to Walnut: the panorama is projected onto the street's own walls, and the pane follows real
        // double glazing, about 8% straight on and near a mirror at a glance.
        if(krP.x>-90.&&krP.x<-1.&&krP.z>43.&&krP.z<80.){
          vec3 krB=clamp(krP,vec3(-92.4,.07,49.6),vec3(-4.1,25.9,72.4)),krW=normalize(krD+.007*vec3(sin(krP.y*2.9+krP.x*1.3),sin(krP.x*2.3+krP.z*2.1),cos(krP.y*2.2+krP.x*.9)));
          vec3 krT=max((vec3(-4.,26.,72.5)-krB)/krW,(vec3(-92.5,.06,49.5)-krB)/krW),krH=krB+krW*min(krT.x,min(krT.y,krT.z))-vec3(-48.4,3.2,61.1);
          vec3 krN=normalize(krH);krImage=textureLod(kcBlock,vec2(atan(krN.z,krN.x)*.15915494+.5,asin(clamp(krN.y,-1.,1.))*.31830989+.5),.6).rgb*1.55;
          krImage+=krImage*krImage*.5;float krS=.085+.80*pow(1.-clamp(dot(krV,normal),0.,1.),4.);
          outgoingLight=mix(outgoingLight,krImage*${look.probe.toFixed(3)},krS);
        }else`}
        outgoingLight=mix(outgoingLight,krImage*${look.probe.toFixed(3)}*${road?'.66':'.78'},${road?'waterKC*(.052+.48*krF)*(.29+.71*poolKC)': '(.125+.34*krF)'});
        #include <opaque_fragment>`);
    };
  });
}
