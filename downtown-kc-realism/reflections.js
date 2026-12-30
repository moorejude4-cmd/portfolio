// Local probes generated with tools/review/build_probes.py from the game meshes alone.
import * as T from './vendor/three.module.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
export const probes=[];
// The same four views as one texture array, so a surface that mirrors the street takes one picture for them instead of three or four.
export const probeStack={map:null};
function stack(list){const w=list[0].image.width,h=list[0].image.height;if(list.some(t=>t.image.width!==w||t.image.height!==h))return null;const c=new OffscreenCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true}),d=new Uint8Array(w*h*4*list.length);list.forEach((t,i)=>{g.drawImage(t.image,0,0);d.set(g.getImageData(0,0,w,h).data,i*w*h*4);});
  const a=new T.DataArrayTexture(d,w,h,list.length);a.name='street views';a.colorSpace=T.SRGBColorSpace;a.wrapS=T.RepeatWrapping;a.wrapT=T.ClampToEdgeWrapping;a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter;a.generateMipmaps=true;a.flipY=false;a.needsUpdate=true;return a;}
export const probe14={map:null,at:[[-70.133, 1.75, 49.845], [-50.144, 1.75, 50.596], [-30.154, 1.75, 51.346], [-70.853, 1.75, 69.035], [-50.864, 1.75, 69.785], [-30.875, 1.75, 70.536]]}; // three along the north sidewalk, three along the south
import {gi} from './gi14.js';
import {picture} from './pack14.js';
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
  const street=await loader.loadAsync('./assets/probe-block14.jpg');street.colorSpace=T.SRGBColorSpace;street.wrapS=T.RepeatWrapping;probes.push(street);if(options.gpu)probeStack.map=stack(probes);
  // Three captures along 14th, stacked in one picture and stored as sqrt(radiance / 4): the block after its new light.
  if(gi.on)probe14.map=await picture('./assets/gi/'+(options.mobile?'phone/':'')+'reflect-'+options.time+'.webp').then(t=>{t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.name='14th reflections';gi.loaded.push('reflect-'+options.time);return t;}).catch(e=>{console.warn('Local reflections unavailable:',e);return null;});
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
      previous(s,r);Object.assign(s.uniforms,{kcMain:{value:probes[0]},kcFourteen:{value:probes[1]},kcCourt:{value:probes[2]},kcBlock:{value:probes[3]},kcFilm:wet,kr14:{value:probe14.map}});
      s.fragmentShader='uniform sampler2D kcMain,kcFourteen,kcCourt,kcBlock;uniform float kcFilm;\n'+(probe14.map?`uniform sampler2D kr14;
      vec3 krRow(vec3 b,vec3 w,float i,float south){vec3 c=vec3(-70.1330,1.7500,49.8450)+vec3(19.9890,0.0000,0.7510)*i+vec3(-0.7200,0.0000,19.1900)*south;
        float street=c.z+(south>.5?-4.6:4.6),wall=c.z+(south>.5?4.4:-4.4);vec3 lo=vec3(-92.5,.2,min(street,wall)),hi=vec3(-4.,26.,max(street,wall));b=clamp(b,lo+.05,hi-.05);
        vec3 t=max((hi-b)/w,(lo-b)/w),n=normalize(b+w*min(t.x,min(t.y,t.z))-c);vec3 s=textureLod(kr14,vec2(atan(n.z,n.x)*.15915494+.5,(i+3.*south+clamp(asin(clamp(n.y,-1.,1.))*.31830989+.5,.004,.996))/6.),.3).rgb;return s*s*4.;}
      vec3 krStreet(vec3 b,vec3 w){float south=step(60.19+(b.x+50.504)*.0375,b.z),k=clamp((b.x-(-70.1330))/20.,0.,1.999),i=floor(k);return mix(krRow(b,w,i,south),krRow(b,w,i+1.,south),smoothstep(.2,.8,k-i));}\n`:'')+s.fragmentShader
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
          ${probe14.map?`krImage=krStreet(krP,normalize(krD+.003*vec3(sin(krP.y*2.9+krP.x*1.3),sin(krP.x*2.3+krP.z*2.1),cos(krP.y*2.2+krP.x*.9))));
          float krS=.085+.80*pow(1.-clamp(dot(krV,normal),0.,1.),4.);${m.transparent?'float krA=1.-(1.-diffuseColor.a)*(1.-krS);outgoingLight=(outgoingLight*diffuseColor.a*(1.-krS)+krImage*krS)/max(krA,.001);diffuseColor.a=krA;':'outgoingLight=mix(outgoingLight,krImage,krS);'}`:`vec3 krT=max((vec3(-4.,26.,72.5)-krB)/krW,(vec3(-92.5,.06,49.5)-krB)/krW),krH=krB+krW*min(krT.x,min(krT.y,krT.z))-vec3(-48.4,3.2,61.1);
          vec3 krN=normalize(krH);krImage=textureLod(kcBlock,vec2(atan(krN.z,krN.x)*.15915494+.5,asin(clamp(krN.y,-1.,1.))*.31830989+.5),.6).rgb*1.55;
          krImage+=krImage*krImage*.5;float krS=.085+.80*pow(1.-clamp(dot(krV,normal),0.,1.),4.);
          outgoingLight=mix(outgoingLight,krImage*${look.probe.toFixed(3)},krS);`}
        }else`}
        outgoingLight=mix(outgoingLight,krImage*${look.probe.toFixed(3)}*${road?'.66':'.78'},${road?'waterKC*(.052+.48*krF)*(.29+.71*poolKC)': '(.125+.34*krF)'});
        #include <opaque_fragment>`);
    };
  });
}
