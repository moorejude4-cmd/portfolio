import {repair,chipped} from "./street-repairs.js";
import {look} from './hours.js';
import {fabric} from './fabric.js';
import {wear} from './reflections.js';
import * as T from './vendor/three.module.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
export const field=new T.TextureLoader().load('./assets/street-field.webp');
field.flipY=false;field.anisotropy=4;
export const wet={value:options.weather==='rain'?1:0},clock={value:0},panorama={value:null};
export function skyShader(sun){
  return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun:{value:sun},wet,panorama},
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:`uniform sampler2D panorama;uniform vec3 sun;uniform float wet;varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(d.y)*.31830989+.5);
      vec3 hdr=min(texture2D(panorama,uv).rgb,vec3(14.));
      float mu=dot(d,sun),air=1./max(.13,d.y+.13);
      vec3 ray=(1.-exp(-air*vec3(.038,.084,.17)))*(.4+.4*mu*mu);
      float mie=.005/pow(max(.06,1.64-1.6*mu),1.5);
      vec3 col=hdr*1.54+ray+vec3(1.,.78,.53)*mie;
      vec3 cloud=vec3(.57,.65,.73)*(.47+min(1.,dot(hdr,vec3(.24,.65,.11))));
      col=mix(col,cloud,wet);
      ${look.sky?('float bankKC=smoothstep(.0,.53,d.y);float sunKC=pow(max(0.,mu),9.);'+
        'col=(mix(vec3('+look.low+'),vec3('+look.high+'),bankKC)*(.76+.47*clamp(dot(hdr,vec3(.21,.72,.07)),0.,1.))+vec3('+look.disk+')*sunKC*(1.-wet))*mix(1.,.62,wet);'):''}
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}
// Continuous transition between broken clouds and a short rain shower.
export function climate(scene,sun,camera){
  const hemi=scene.children.find(o=>o.isHemisphereLight);
  const rain=new T.BufferGeometry(),count=options.low?380:1350,points=new Float32Array(count*6),rng=seeded(2904);
  const data=Float32Array.from({length:count*4},()=>rng());
  rain.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
  const lines=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xcad8e0,transparent:true,depthWrite:false,opacity:.2}));
  lines.name='Rain';lines.frustumCulled=false;scene.add(lines);
  const blue=new T.Color(look.haze),gray=new T.Color(look.rain);
  scene.fog=new T.FogExp2(0xb2c7d8,.0023);
  return t=>{
    clock.value=t;
    const target=options.weather==='passing'?T.MathUtils.smoothstep(-Math.cos(t*.057),-.55,.48):+(options.weather==='rain');
    wet.value+=T.MathUtils.clamp(target-wet.value,-.016,.016);
    const w=wet.value;
    sun.intensity=look.key*(1-.91*w);hemi.intensity=look.fill*(1+.47*w);
    scene.environmentIntensity=look.ibl*(1-.33*w);
    scene.fog.density=look.density+.0035*w;scene.fog.color.copy(blue).lerp(gray,w);
    const c=camera.position;
    const roof=c.x>38&&c.x<65&&c.z>-28&&c.z<21;
    lines.visible=w>.03&&!roof;
    if(!lines.visible)return;
    lines.material.opacity=(.185-.098*look.dusk)*w;
    for(let i=0,j=0;i<count;i++,j+=6){
      const k=4*i,h=(data[k+1]*16-t*(11+data[k+3]*4))%16;
      points[j]=c.x+(data[k]-.5)*24-.096*h;points[j+1]=c.y+10+h;points[j+2]=c.z+(data[k+2]-.5)*24;
      points[j+3]=points[j]+.024;points[j+4]=points[j+1]-.22;points[j+5]=points[j+2]+.009;
    }
    rain.attributes.position.needsUpdate=true;
  };
}
const roadKC=`float wearKC=texture2D(wear,site.xz*.1333).r;vec3 repairKC=texture2D(repair,site.xz/32.).rgb;float mainRoad=1.-smoothstep(7.,9.,abs(site.x+188.+site.z*.055));diffuseColor.rgb=(diffuseColor.rgb*(1.+mainRoad*1.1)+.122*mainRoad)*(.29+wearKC*.94)*repairKC;
        // Jointed gray concrete on 14th (Main to Grand) and Walnut (13th to Truman). lvl5 160914405983535, 836163956986607.
        float c14=site.z-164.45-(site.x+139.6)*.055,cWa=site.x+91.2+.063*site.z;
        float on14=(1.-smoothstep(8.6,9.3,abs(c14)))*step(-188.,site.x)*step(site.x,-16.);
        float onWa=(1.-smoothstep(8.2,8.9,abs(cWa)))*step(23.,site.z)*step(site.z,268.4);
        float slab=max(on14,onWa);
        vec2 jfw=fwidth(site.xz);
        if(slab>.001){
        float walnutFirst=step(on14,onWa-.001);
        vec2 jq=mix(vec2(site.x+c14*.055,c14),vec2(site.z-cWa*.063,cWa),walnutFirst);
        vec2 jg=vec2(jq.x/4.6,jq.y/3.45+.0),jd=abs(fract(jg+.5)-.5)*vec2(4.6,3.45),ja=max(jfw,vec2(.004));
        float joint=1.-min(smoothstep(.012,.02+ja.x,jd.x),smoothstep(.012,.02+ja.y,jd.y));
        float slabTone=fract(sin(dot(floor(jg+.5),vec2(12.99,78.23)))*43758.5);
        vec3 concrete=vec3(.232,.229,.215)*(.87+.17*slabTone)*(.60+.52*wearKC)*mix(vec3(1.),repairKC,.42);
        concrete*=1.-.42*joint*(1.-smoothstep(.05,.3,max(ja.x,ja.y)));
        concrete*=1.-.12*(1.-smoothstep(.0,.55,abs(abs(jq.y)-1.65)));
        diffuseColor.rgb=mix(diffuseColor.rgb,concrete,slab);
        }
        float road13=(1.-smoothstep(7.,8.,abs(site.z-12.6-(site.x+150.)*.054)))*step(-181.,site.x)*step(site.x,-101.);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.75+.045,road13*(1.-slab));
        // Weathered gray asphalt on Grand and 13th east of Walnut. 207954181141556, 474104443824335, 272410944608725.
        float grC=site.x-(7.4-.0573*(site.z-12.)),onGr=(1.-smoothstep(12.,13.,abs(grC)))*step(-140.,site.z)*step(site.z,262.);
        float on13=(1.-smoothstep(7.,8.,abs(site.z-20.8-(site.x+5.)*.056)))*step(-92.,site.x)*step(site.x,96.);
        float onOak=step(88.5,site.x);
        float on12=step(site.z,-104.)*step(-174.,site.x);
        float west=step(site.x,-184.4)*max(step(site.z,-120.),1.-step(6.,abs(site.z-5.2-(site.x+285.)*.055)));
        float grey=max(max(max(max(onGr,on13),onOak),on12),west);
        vec3 aged=vec3(.150,.149,.145)*(.62+.50*wearKC)*mix(vec3(1.),repairKC,.6);
        aged*=1.-.16*(1.-smoothstep(.1,.9,abs(abs(grC)-3.8)))*onGr;
        diffuseColor.rgb=mix(diffuseColor.rgb,aged,grey);`;
// Independent low-frequency patches over the existing, licensed metre-scale scans.
export function treatments(city){
  const seen=new Set();
  city.traverse(o=>{
    const m=o.material;if(!m||seen.has(m)||Array.isArray(m)||o.name.startsWith('HD '))return;
    seen.add(m);
    const id=m.userData.finish;
    if(o.name.startsWith('Ornamental streetlights lamp_banner'))fabric(o);
    if(!m.userData.real&&(o.name.startsWith('Ginkgo leaf')||o.name.startsWith('Street tree leaves')))m.color.set(o.name.startsWith('Street')?0xc4c98f:0xacc4ac);
    if(o.name.includes('lamp_glow'))m.emissiveIntensity=.035+2.55*look.dusk;
    if(id==='warmPane')m.emissiveIntensity=.04+.30*look.dusk;
    if(id==='asphalt'){m.color.set(0xbebdb9);m.normalScale.setScalar(.78);}
    if(id==='pavement'||id==='concrete'){m.color.set(0x969593);m.normalScale.setScalar(.61);}
    if(id==='metal'){m.roughness=.34;m.metalness=.72;}
    if(['glass','pane','green','heritagePane','warmPane'].includes(id)){m.roughness=.17;m.envMapIntensity=1.08;}
    if(o.name.includes('double yellow')||m.userData.paint||o.name==='District double-line crosswalks'){
      m.color.multiplyScalar(.63);
      m.map=chipped;m.alphaMap=chipped;m.alphaTest=.52;const pos=o.geometry.attributes.position,u=[];
      for(let i=0;i<pos.count;i++)u.push(pos.getX(i)*.22,pos.getZ(i)*.22);
      o.geometry.setAttribute('uv',new T.Float32BufferAttribute(u,2));
    }
    if(!['asphalt','pavement','concrete','brick','heritage','historic','district','dark'].includes(id)&&
       !['District brick intersections','District band','District curb','District curb face'].includes(o.name))return;
    const ground=['asphalt','pavement','concrete'].includes(id)||o.name.startsWith('District ');
    m.userData.weatherSurface=ground?'road':'masonry';
    const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-weather-'+ground;
    m.onBeforeCompile=(s,r)=>{
      previous(s,r);s.uniforms.streetField={value:field};s.uniforms.wet=wet;s.uniforms.sSeconds=clock;s.uniforms.repair={value:repair};s.uniforms.wear={value:wear};
      s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsite=position;');
      s.fragmentShader='uniform sampler2D streetField,repair,wear;varying vec3 site; uniform float wet;uniform float sSeconds;\n'+s.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 qKC=site.xz+site.y*vec2(.4,.62);
        vec3 sfKC=texture2D(streetField,(site.xz+vec2(350.,140.))*(5./2048.)).rgb;
        ${ground?'diffuseColor.rgb*=max(.22,1.+(sfKC.r-.69)*1.7)*(.58+.60*texture2D(wear,site.xz*.39).r);':''}
        ${ground&&look.dusk?'vec3 glowKC=sfKC.g*vec3(.54,.356,.175)+sfKC.b*vec3(.84,.46,.19);':''}
        float stainKC=sin(dot(qKC,vec2(.71,1.34))+.6*sin(qKC.y*3.3))*sin(qKC.y*.86+sin(qKC.x*2.11))*.5+.5;
        float poolKC=smoothstep(.38,.74,stainKC);
        float waterKC=wet*smoothstep(0.,1.5,max(abs(site.x+49.)-13.,abs(site.z-101.)-24.));
        ${id==='asphalt'?roadKC:''}
        diffuseColor.rgb*=(.77+.25*stainKC)*(1.-waterKC*${ground?'.42':'.13'});`)
        .replace('#include <opaque_fragment>',(ground&&look.dusk?'outgoingLight+=glowKC*(diffuseColor.rgb+.024)*'+look.dusk.toFixed(3)+';':'')+'\n#include <opaque_fragment>')
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.105,waterKC*${ground?'(.49+.47*poolKC)':'.17'});`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${ground?'vec2 rippleKC=vec2(texture2D(wear,site.xz*.27+sSeconds*.026).r,texture2D(wear,site.zx*.19-sSeconds*.013).r)-.7;normal=normalize(normal+waterKC*.042*vec3(rippleKC.x,0.,rippleKC.y));':''}`);
    };
  });
}
