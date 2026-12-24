// Phase 28. The towers around the district, seen over the street fronts.
// Survey grid before geo-frame alignment. Positions and top heights come from the
// solved street photos listed in PHASE_28.md, with listed heights as a cross check.
// Downtown climbs about 10 to 20 m from 14th to 11th and the game's ground is level,
// so towers up the hill carry that rise in their height.
// Visual only. With live imagery on, these hide past 170 m like every other fixture.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';

const TILT=.0573,PX=options.low?256:512;
export const towers=[];
export function buildSkyline(owner){
  const night=look.dusk,rnd=seeded(2800);
  const tex=(paint)=>{const c=document.createElement('canvas');c.width=c.height=PX;const g=c.getContext('2d');g.scale(PX/512,PX/512);paint(g);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=options.low?2:8;return t;};
  // One tile is eight bays by eight floors, so lit and dark windows don't line up.
  const N=8,C=512/N,mats={};
  const skin=(name,cell,lamp,o={},on=.32)=>{
    const seed=name.length*31+name.charCodeAt(0),each=(g,f,r)=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)f(g,x*C,y*C,r(),r(),x,y);};
    const map=tex(g=>each(g,cell,seeded(seed)));
    const glow=tex(g=>{g.fillStyle='#000';g.fillRect(0,0,512,512);each(g,(g,x,y,a,b)=>{if(b<on){const v=.42+.55*a;g.fillStyle=`rgb(${255*v|0},${(196+34*a)*v|0},${(120+80*a)*v|0})`;lamp(g,x,y);}},seeded(seed));});
    mats[name]=M({map,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:.012+.62*night,...o});};
  function M(o){const m=new T.MeshStandardMaterial({vertexColors:true,...o});
    // Haze for distant towers: lighter than street haze and capped on clear days, so they stay readable.
    m.customProgramCacheKey=()=>'kc-skyline';m.userData.port='skyline';m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
      float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.36);fogFactor=min(fogFactor,min(1.,.30+fogDensity*160.));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
      #endif`);};radial(m,'fixture');return m;}
  const G=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);},K=(r,gg,b,v)=>`rgb(${r+v|0},${gg+v|0},${b+v|0})`;
  // 1201 Walnut: navy glass, thin pale grid. 836163956986607, 474104443824335, 207954181141556.
  skin('grid',(g,x,y,a)=>{G(g,'#c3b697',x,y,C,C);G(g,K(25,34,50,a*14),x+3,y+3,C-3,C-3);G(g,K(32,43,62,a*16),x+3,y+3,C-3,34);G(g,'rgba(150,170,200,.13)',x+3,y+37,C-3,2);},(g,x,y)=>g.fillRect(x+4,y+6,C-6,28),{roughness:.16,metalness:.45,envMapIntensity:.9},.2);
  skin('band',(g,x,y,a)=>{G(g,K(26,34,48,a*8),x,y,C,C);G(g,K(32,43,60,a*12),x,y+4,C,34);G(g,'rgba(140,158,186,.20)',x,y,C,2);G(g,'rgba(8,12,20,.6)',x,y,2,C);},(g,x,y)=>g.fillRect(x+3,y+6,C-6,30),{roughness:.16,metalness:.45,envMapIntensity:.9},.16);
  // 1111 Main side bays: sea-green glass.
  skin('teal',(g,x,y,a)=>{G(g,K(88,122,114,a*10),x,y,C,C);G(g,K(98,140,131,a*14),x,y+3,C,40);G(g,'rgba(28,66,64,.42)',x,y,C,2);G(g,'rgba(28,66,64,.35)',x,y,2,C);},(g,x,y)=>g.fillRect(x+3,y+6,C-6,34),{roughness:.18,metalness:.42,envMapIntensity:.9},.2);
  // Square windows punched in masonry. The wall color comes from the tint.
  skin('punch',(g,x,y,a,b)=>{G(g,K(238,235,228,a*12-6),x,y,C,C);G(g,'rgba(60,50,40,.25)',x+13,y+48,38,3);G(g,a>.62?'#93a3ab':K(48,58,64,a*22),x+14,y+12,36,36);G(g,'rgba(235,232,222,.55)',x+31,y+12,2,36);if(b>.7)G(g,'rgba(226,220,204,.6)',x+14,y+12,36,12);},(g,x,y)=>g.fillRect(x+14,y+12,36,36),{roughness:.82,metalness:.04});
  // Square bright panes on dark stone: the center bays of 1111 Main.
  skin('stone',(g,x,y,a)=>{G(g,K(112,107,100,a*8),x,y,C,C);G(g,'rgba(60,56,52,.4)',x,y,C,2);G(g,K(150,160,160,a*56),x+13,y+13,38,38);},(g,x,y)=>g.fillRect(x+13,y+13,38,38),{roughness:.5,metalness:.18},.3);
  // Tall window slots between piers.
  skin('slot',(g,x,y,a)=>{G(g,K(236,232,222,a*8-4),x,y,C,C);G(g,'#77756c',x+18,y,28,C);G(g,K(42,52,58,a*26),x+20,y+7,24,42);},(g,x,y)=>g.fillRect(x+20,y+7,24,42),{roughness:.82,metalness:.04});
  // Pale floor bands with window strips.
  skin('rows',(g,x,y,a,b)=>{G(g,K(234,232,226,a*8-4),x,y,C,C);G(g,K(40,48,54,a*30),x+2,y+22,C-3,31);if(b>.45)G(g,'rgba(232,232,226,.8)',x+4,y+23,C-8,b>.75?27:15);G(g,'rgba(70,68,64,.5)',x,y+20,C,2);},(g,x,y)=>g.fillRect(x+4,y+23,C-8,28),{roughness:.7,metalness:.06});
  // Pale green-gray curtain wall: the convention center ballroom corner. 746122582746597.
  skin('glassy',(g,x,y,a)=>{G(g,'#b4b3a6',x,y,C,C);G(g,K(118,128,118,a*26),x+3,y+3,C-4,C-6);G(g,K(140,150,140,a*24),x+3,y+3,C-4,18);},(g,x,y)=>g.fillRect(x+4,y+4,C-6,C-8),{roughness:.25,metalness:.3},.25);
  mats.plain=M({roughness:.85});mats.steel=M({roughness:.45,metalness:.5});

  // ---- Geometry ----
  const bins=new Map();let group='N';
  const quad=(kind,p,n,uv,c)=>{const k=c.map(v=>v**1.6),id=group+'|'+kind;if(!bins.has(id))bins.set(id,{v:[],n:[],u:[],c:[]});const q=bins.get(id),e=(i,j)=>p[j].map((v,k)=>v-p[i][k]),a=e(0,1),b=e(0,2);
    const f=(a[1]*b[2]-a[2]*b[1])*n[0]+(a[2]*b[0]-a[0]*b[2])*n[1]+(a[0]*b[1]-a[1]*b[0])*n[2];
    for(const i of f>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){q.v.push(...p[i]);q.n.push(...n);q.u.push(...uv[i]);q.c.push(...k);}};
  const Z4=[[0,0],[0,0],[0,0],[0,0]];
  // Local frame on the street grid: u runs east, v runs south.
  const at=(o,u,v)=>[o[0]+u-v*TILT,o[1]+u*TILT+v];
  const rect=(w,d,ch=0,cu=0,cv=0)=>{const a=w/2,b=d/2;return (ch?[[-a+ch,-b],[a-ch,-b],[a,-b+ch],[a,b-ch],[a-ch,b],[-a+ch,b],[-a,b-ch],[-a,-b+ch]]:[[-a,-b],[a,-b],[a,b],[-a,b]]).map(([u,v])=>[u+cu,v+cv]);};
  // One wall face from A to B (grid points), with optional range along it and distance out.
  const face=(kind,A,B,y0,y1,{bw=3.4,fh=3.9,tint=[1,1,1],s0=0,s1,d=0,fit=true}={})=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1]),x=(B[0]-A[0])/l,z=(B[1]-A[1])/l,nx=z,nz=-x;s1??=l;
    const P=(s,y)=>[A[0]+x*s+nx*d,y,A[1]+z*s+nz*d],U=fit?Math.max(1,Math.round((s1-s0)/bw)):(s1-s0)/bw,W=(y1-y0)/fh,k=(rnd()*8|0)/8,j=(rnd()*8|0)/8;
    quad(kind,[P(s0,y0),P(s1,y0),P(s1,y1),P(s0,y1)],[nx,0,nz],[[k,j-W/8],[k+U/8,j-W/8],[k+U/8,j],[k,j]],tint);};
  const cap=(pts,y,c)=>{for(let i=1;i<pts.length-1;i+=2){const q=[pts[0],pts[i],pts[i+1],pts[Math.min(i+2,pts.length-1)]];quad('plain',q.map(([x,z])=>[x,y,z]),[0,1,0],Z4,c);}};
  const prism=(o,shape,y0,y1,kind,q={},roof=[.40,.40,.39])=>{const p=shape.map(([u,v])=>at(o,u,v));for(let i=0;i<p.length;i++)face(kind,p[i],p[(i+1)%p.length],y0,y1,q);if(roof)cap(p,y1,roof);return p;};
  const block=(o,w,h0,d,h1,c,cu=0,cv=0,kind='plain')=>prism(o,rect(w,d,0,cu,cv),h0,h1,kind,{tint:c},c);
  // Pyramid or frustum between two shapes with equal point counts.
  const slope=(o,A,B,y0,y1,c)=>{const n=A.length;for(let i=0;i<n;i++){const j=(i+1)%n,a=at(o,...A[i]),b=at(o,...A[j]),e=at(o,...B[j]),f=at(o,...B[i]),x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z),run=Math.hypot((a[0]+b[0]-e[0]-f[0])/2,(a[1]+b[1]-e[1]-f[1])/2),h=y1-y0,L=Math.hypot(run,h),up=Math.hypot(...B[i])>Math.hypot(...A[i])+.01?-1:1;
    quad('plain',[[a[0],y0,a[1]],[b[0],y0,b[1]],[e[0],y1,e[1]],[f[0],y1,f[1]]],[z/l*h/L,up*run/L,-x/l*h/L],Z4,c);}};
  const ngon=(r,n=10,cu=0,cv=0)=>Array.from({length:n},(_,i)=>{const t=i/n*6.2832;return [cu+Math.cos(t)*r,cv+Math.sin(t)*r];});
  const post=(o,cu,cv,y0,y1,w,c=[.5,.52,.54])=>prism(o,rect(w,w,0,cu,cv),y0,y1,'steel',{tint:c},null);
  const LIME=[.80,.76,.67],GRAY=[.45,.43,.41],TAN=[.72,.58,.40],BROWN=[.38,.31,.26],CREAM=[.86,.83,.75];
  const letters=(text,o,cu,cv,y,w,h,color,lit,yaw=-TILT)=>{const c=document.createElement('canvas');c.height=128;let g=c.getContext('2d');g.font='700 150px Arial';c.width=Math.ceil(g.measureText(text).width+16);g=c.getContext('2d');g.font='700 150px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,c.width/2,72);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const m=new T.MeshStandardMaterial({map:t,alphaTest:.3,roughness:.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:lit+.85*night});radial(m,'fixture');
    const p=at(o,cu,cv),s=new T.Mesh(new T.PlaneGeometry(w,h),m);s.position.set(p[0],y,p[1]);s.rotation.y=yaw;s.name='Skyline • '+text;owner.add(s);};

  walnut();townPavilion();cityCenter();cityHall();bryant();oakTower();grandTop();others();
  group='W';west();midland();fourteenthWest();pylons();beyond();group='S';south();oneLight();finish();

  // ---- 1201 Walnut above the lobby floors ----
  function walnut(){
    const o=[-56.7,-97.6],w=39.05,d=48.6,c=4.2,B=15.5,S=81.5,H=122.5;
    const dress=(p,y0,y1,wide,top)=>{for(let i=0;i<8;i++){const A=p[i],Z=p[(i+1)%8],l=Math.hypot(Z[0]-A[0],Z[1]-A[1]);face('band',A,Z,y0,y1,{bw:1.9,fh:4.05});if(i%2)continue;
      // Two tall framed panels a side, each with a narrower head, and a dark slot between them.
      const m=l/2,g=1.9;for(const q of [-1,1]){const n=Math.floor((m-2.6)/g)-(wide?0:1),a=q<0?m-1.5-n*g:m+1.5,b=a+n*g;face('grid',A,Z,y0+.1,top,{bw:g,fh:4.05,s0:a,s1:b,d:.3});if(!wide)face('grid',A,Z,top,top+8.1,{bw:g,fh:4.05,s0:a+g,s1:b-g,d:.3});}
      face('plain',A,Z,y0,y1,{s0:m-.55,s1:m+.55,d:.5,tint:[.035,.04,.05]});}};
    const lo=rect(w,d,c).map(q=>at(o,...q)),hi=rect(w-2,d-2,c).map(q=>at(o,...q));dress(lo,B,S,true,S-4);dress(hi,S,H,false,106);
    const line=[.55,.57,.61],rim=(sh,y,h)=>prism(o,sh,y,y+h,'plain',{tint:line},line);
    rim(rect(w+.3,d+.3,c),S-.1,.55);rim(rect(w-1.7,d-1.7,c),H,.6);
    prism(o,rect(w-6.5,d-6.5,5),H,H+5.2,'band',{bw:1.9,fh:4.05});rim(rect(w-6.2,d-6.2,5),H+5.2,.5);prism(o,rect(25,30,3),H+5.7,H+8.2,'band',{bw:1.9,fh:4.05});
    const s=[.10,.11,.13];block(o,27,H+7.2,.9,H+12.2,s,0,(d-13)/2);letters('STINSON',o,0,(d-13)/2+.55,H+9.8,23,3.4,'#eceef0',.22);
  }
  // ---- 1111 Main (Town Pavilion). 207954181141556, 474104443824335, 836163956986607. ----
  function townPavilion(){
    const o=[-133.6,-209],Y=12,H=152;const arm=(w,d)=>prism(o,rect(w,d),Y,H,'teal',{bw:1.55,fh:3.9},[.42,.44,.43]);
    const A=arm(37.2,48),B=arm(48,37.2);
    for(const [p,l] of [[A,0],[A,2],[B,1],[B,3]]){const P=p[l],Q=p[(l+1)%4],L=Math.hypot(Q[0]-P[0],Q[1]-P[1]),m=L/2,h=9.3;
      face('stone',P,Q,Y,H-9,{bw:2.35,fh:3.9,s0:m-h,s1:m+h,d:.6});
      for(let i=0;i<3;i++)face('plain',P,Q,H-8.4,H+1.2,{s0:m-h+1+i*5.9,s1:m-h+6.3+i*5.9,d:1,tint:[.55,.60,.60]});face('plain',P,Q,H-9,H+7.5,{s0:m-h,s1:m+h,d:.6,tint:GRAY});}
    const st=[.50,.475,.44];for(const [w,d] of [[18.6,49],[49,18.6]])prism(o,rect(w,d),H,H+7.5,'plain',{tint:st},st);
    prism(o,rect(35,35),H,H+5,'plain',{tint:[.60,.58,.54]},st);prism(o,rect(29,29),H+5,H+9,'plain',{tint:[.62,.60,.55]},st);
    const pale=[.64,.61,.54];slope(o,rect(29,29),rect(4.4,4.4),H+9,H+22.5,pale);prism(o,rect(4.4,4.4),H+22.5,H+25,'plain',{tint:pale},pale);slope(o,rect(4.4,4.4),rect(.3,.3),H+25,H+28,pale);post(o,0,0,H+27,H+38,.42);
  }
  // 1100 Main (City Center Square), over its modelled base.
  function cityCenter(){const p=prism([-229,-190],rect(47,38,5),14,124,'rows',{bw:3,fh:4.1,tint:[.50,.47,.44]});block([-229,-190],24,124,18,130,[.33,.31,.30]);}
  // City Hall, stepped limestone.
  function cityHall(){const o=[276,-190],T3=[1,.95,.85].map(v=>v*.86),q={bw:3.2,fh:4.3,tint:T3},r=T3.map(v=>v*.8);prism(o,rect(75,48),0,24,'slot',q,r);prism(o,rect(48,38),24,92,'slot',q,r);prism(o,rect(39,32),92,122,'slot',q,r);prism(o,rect(27,25),122,138,'slot',q,r);prism(o,rect(16,15),138,144,'plain',{tint:T3},r);
    for(const [a,b,y] of [[48.6,38.6,92],[39.6,32.6,122],[27.6,25.6,138]])prism(o,rect(a,b),y-1.1,y+.5,'plain',{tint:T3},r);}
  // ---- Bryant Building at 11th and Grand: brown brick below, pale terra cotta above. 474104443824335, 1072508317352555. ----
  function bryant(){
    const o=[-7.5,-239],b=[.46,.39,.34],w=[.84,.81,.75],r=[.42,.38,.34];
    prism(o,rect(34,46),0,74,'punch',{bw:3.1,fh:3.6,tint:b},r);
    for(const s of [-1,1])prism(o,rect(8,30,0,s*11,0),74,80,'slot',{bw:2.6,fh:3.6,tint:w},r);
    prism(o,rect(26,40),74,97,'punch',{bw:3.1,fh:3.6,tint:b},r);
    // Pale corner towers with tall slots.
    for(const u of [-7.2,7.2])for(const v of [-14,14])if(!(u<0&&v>0))prism(o,rect(12.2,12.8,0,u,v),62,99,'slot',{bw:3.05,fh:3.6,tint:w},r);
    // Fire stair down the brick on the south face.
    for(let i=0;i<26;i++){const y=6+i*3.5;block(o,2.6,y,1.1,y+.28,[.70,.69,.66],-6.4,(i*3.5+6<74?23:20)+.6);}
    prism(o,rect(16.4,26,1.8),97,109,'punch',{bw:3.2,fh:4,tint:w},r);for(let i=0;i<8;i++){const u=-6.6+i*1.9;for(const v of [-12.4,12.4])block(o,.8,108,1.4,111.2,w,u,v);}
    prism(o,rect(8,14,1.2),109,115,'slot',{bw:1.6,fh:6,tint:[.62,.63,.62]},r);
  }
  // ---- Oak Tower, 324 E 11th: white, stepped, arched windows near the top. 474104443824335. ----
  function oakTower(){
    const o=[199,-268],w=[.86,.82,.77],r=[.60,.57,.52],q={bw:2.9,fh:3.75,tint:w};
    prism(o,rect(48,44),0,58,'punch',q,r);prism(o,rect(41,38),58,98,'punch',q,r);prism(o,rect(37,34),98,111,'punch',q,r);prism(o,rect(32,30),111,129,'punch',q,r);prism(o,rect(27,25),129,139,'punch',q,r);
    for(const [a,b,y] of [[48.8,44.8,58],[41.6,38.6,98],[37.6,34.6,111],[32.7,30.7,129],[27.7,25.7,139]])prism(o,rect(a,b),y-.9,y+.5,'plain',{tint:w},r);
    for(const s of [-1,1])for(let i=0;i<4;i++){const u=-9+i*6;for(const f of [[u,s*15.15]]){const p=ngon(1.15,8,0,0);const a=at(o,f[0],f[1]);quad('plain',[[a[0]-1.1,120,a[1]-.063],[a[0]+1.1,120,a[1]+.063],[a[0]+1.1,126.6,a[1]+.063],[a[0]-1.1,126.6,a[1]-.063]],[0,0,s],Z4,[.20,.22,.24]);}}
    for(const [u,v] of [[-8,8],[-4,8],[-8,4],[-4,4],[8,-6]])post(o,u,v,139,146,.3);for(const y of [141.5,144,146])for(const v of [4,8])block(o,4.4,y,.3,y+.25,[.5,.52,.54],-6,v,'steel');
  }
  // The Grand's rooftop screen and mast. 474104443824335.
  function grandTop(){const o=[54,-146.5],c=[.62,.58,.53];block(o,34,86,11,91,c,-3,0);for(let i=0;i<9;i++)post(o,-19+i*4,5.6,91,92.6,.18);block(o,32,92.2,.2,92.5,[.6,.6,.6],-3,5.6,'steel');post(o,-22.6,4,86,103,.26,[.42,.44,.46]);}
  function others(){
    const fill=(o,w,d,h,k,tint,q={})=>{prism(o,rect(w,d),0,h,k,{bw:3.3,fh:3.8,tint,...q},tint.map(v=>v*.7));prism(o,rect(w+.6,d+.6),h-.8,h+.5,'plain',{tint:tint.map(v=>v*.9)},tint.map(v=>v*.7));};
    // Dark block with white floor bands between Walnut and Grand, and the tan one north up Walnut.
    prism([-58,-232],rect(37,36),0,94,'rows',{bw:3,fh:4,tint:[.86,.85,.82]});
    {const p=rect(37.2,36.2).map(q=>at([-58,-232],...q));face('plain',p[2],p[3],0,94.4,{d:.45,tint:[.12,.125,.135]});face('plain',p[0],p[1],0,94.4,{d:.45,tint:[.12,.125,.135]});block([-58,-232],16,94,14,98.5,[.17,.17,.18]);}
    prism([-112,-330],rect(28,34),0,86,'rows',{bw:3,fh:3.9,tint:[.62,.50,.40]});block([-112,-330],13,86,14,90,[.40,.33,.27]);
    // 925 Grand, limestone.
    fill([66,-420],38,48,108,'slot',LIME,{bw:3.6,fh:5.2});
    // 909 Walnut, twin-topped.
    {const o=[-88,-475],q={bw:3,fh:3.8,tint:CREAM},r=[.6,.57,.5];prism(o,rect(44,40),0,112,'slot',q,r);for(const u of [-12.5,12.5]){prism(o,rect(15,24,0,u,0),112,134,'slot',q,r);prism(o,rect(10,14,0,u,0),134,144,'slot',{...q,bw:2.4},r);slope(o,rect(10,14,0,u,0),rect(2,3,0,u,0),144,152,[.36,.46,.42]);}}
    // Commerce Tower and the block-scale neighbours that close the side streets.
    prism([-183,-478],rect(34,46),0,138,'rows',{bw:2.6,fh:4,tint:[.42,.43,.44]});
    fill([166,-203],76,58,38,'slot',[.74,.66,.55]);fill([-18.5,-191],31,38,47,'punch',[.76,.66,.53],{bw:4.4,fh:4.2});fill([339,-115],34,30,24,'slot',[.62,.50,.36]);
    fill([18+60,-262],36,56,44,'punch',[.60,.47,.36]);fill([-20,-330],36,44,66,'punch',[.44,.35,.29]);fill([-150,-300],44,60,42,'punch',CREAM);fill([-232,-300],46,50,54,'punch',[.58,.45,.36]);
  }
  // ---- West: 13th and 12th past Baltimore. 495229485134206, 306239994287799. ----
  function west(){
    // Crowne Plaza, 1301 Wyandotte: rows of pale windows, gray shafts, a rounded top lounge.
    const o=[-388,27],w=22,d=50,H=80,pale=[.74,.73,.70],gray=[.33,.325,.315];
    const p=prism(o,rect(w,d),12,H,'rows',{bw:3.05,fh:3.1,tint:pale});prism(o,rect(w+6,d+6),0,12,'punch',{bw:4.5,fh:4.4,tint:CREAM});
    prism(o,rect(w+.4,d+.4),H,H+6.4,'plain',{tint:[.50,.475,.45]},[.45,.43,.42]);for(const [a,b] of [[p[1],p[2]],[p[3],p[0]]]){for(let i=0;i<9;i++)face('plain',a,b,H+1.6,H+4.6,{s0:1.2+i*5.4,s1:5.8+i*5.4,d:.5,tint:[.19,.21,.23]});
      for(const [s,t,h] of [[13.2,18.2,H+7.6],[33.8,36.8,H+12.5]])face('plain',a,b,0,h,{s0:a===p[1]?s:50-t,s1:a===p[1]?t:50-s,d:.7,tint:gray});}
    const lounge=(s)=>Array.from({length:9},(_,i)=>{const t=i/8*Math.PI;return [s*(11+Math.sin(t)*3.2),-1-Math.cos(t)*7.5*s];});for(const s of [1,-1]){const l=lounge(s);prism(o,l,H+.4,H+2,'plain',{tint:[.56,.53,.5]},null);prism(o,l,H+2,H+4.6,'plain',{tint:[.24,.27,.29]},null);prism(o,l,H+4.6,H+7.2,'plain',{tint:[.56,.53,.5]},[.5,.48,.46]);}
    block(o,9,H+6,5,H+12.4,[.53,.50,.47],4,7.6);block(o,9,H+6,6,H+11.2,[.53,.50,.47],4,-16);block(o,9,H+6,5,H+8.5,[.53,.50,.47],4,21);
    // Kansas City Club building, 13th and Wyandotte: tan with a plain stone cornice.
    const k=[-352,-34],t=[.76,.66,.50];prism(k,rect(28,36),0,58,'punch',{bw:4.2,fh:4.1,tint:t});prism(k,rect(28.1,36.1),58,66,'slot',{bw:3.6,fh:4.1,tint:t});prism(k,rect(29.6,37.6),65,67.4,'plain',{tint:t},[.42,.4,.37]);
    // Marriott on 12th, Hotel Phillips, the Muehlebach and Mark Twain Tower.
    prism([-398,-160],rect(46,24),0,84,'rows',{bw:3.4,fh:3.3,tint:[.72,.66,.60]});block([-398,-160],20,84,12,89,[.5,.46,.42]);
    {const o=[-312,-178],q={bw:2.9,fh:3.5,tint:[.52,.40,.30]};prism(o,rect(24,30),0,64,'slot',q);prism(o,rect(17,22),64,75,'slot',q);prism(o,rect(10,13),75,82,'slot',q);}
    {const o=[-316,-97],t=[.58,.36,.27];prism(o,rect(38,44),0,44,'punch',{bw:3.6,fh:3.7,tint:t});prism(o,rect(39,45),44,45.4,'plain',{tint:CREAM},[.45,.43,.4]);}
    {const o=[-308,-262],t=[.70,.58,.44];prism(o,rect(28,34),0,88,'punch',{bw:3,fh:3.7,tint:t});prism(o,rect(30,36),88,90,'plain',{tint:t},t);}
  }
  // ---- Midland office building, 1927: tan brick, pale top floor, weathered copper cornice. 495229485134206, 306239994287799. ----
  function midland(){
    const o=[-263.5,-27.4],w=24.9,d=49.9,t=[.84,.70,.49],pale=[.90,.86,.77],cop=[.33,.56,.45];
    prism(o,rect(w,d),11.4,41.4,'punch',{bw:3.55,fh:3.75,tint:t},null);prism(o,rect(w+.15,d+.15),41.4,46.2,'punch',{bw:3.55,fh:4.8,tint:pale},null);
    for(const y of [41.2,45.6])prism(o,rect(w+.8,d+.8),y,y+.45,'plain',{tint:pale},pale);
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])prism(o,rect(1.7,1.7,0,u*(w/2-.75),v*(d/2-.75)),11.4,41.4,'plain',{tint:t.map(v=>v*.96)},null);
    prism(o,rect(w+.4,d+.4),46.2,48,'plain',{tint:[.24,.23,.21]},null);slope(o,rect(w+1,d+1),rect(w+3.2,d+3.2),47.6,48.5,[.18,.19,.18]);prism(o,rect(w+3.2,d+3.2),48.5,49.5,'plain',{tint:cop},cop.map(v=>v*.8));
    block(o,15,49.5,30,55,[.80,.72,.58],2,-3);prism(o,rect(16,31,0,2,-3),54.6,55.5,'plain',{tint:pale},[.5,.47,.42]);
  }
  // ---- 14th past Wyandotte: the auditorium wall, the ballroom's curved glass corner, the walkway over the street. 746122582746597. ----
  function fourteenthWest(){
    const lime=[.70,.64,.54];prism([-472,72],rect(92,96,6),0,37,'plain',{tint:lime},[.5,.48,.44]);prism([-472,72],rect(92.6,96.6,6),35.4,37.6,'plain',{tint:lime.map(v=>v*1.08)},[.5,.48,.44]);prism([-472,72],rect(92.4,96.4,6),9,10,'plain',{tint:lime.map(v=>v*.8)},null);
    const c=[[-446,216],[-446,187],[-449,175],[-456,166],[-467,160],[-481,157],[-508,155.6],[-510,216]];for(let i=0;i<c.length;i++){const a=c[(i+1)%c.length],b=c[i],g=i>0&&i<5;face(g?'glassy':'plain',a,b,g?4:0,g?29:34,{bw:2.2,fh:4.2,tint:g?[1,1,1]:[.66,.57,.45]});if(g){face('plain',a,b,29,34,{tint:[.62,.63,.62]});face('plain',a,b,0,4,{tint:[.62,.55,.45]});}}cap(c,34,[.52,.52,.50]);
    const b=[-521,140],k=[.25,.28,.31];prism(b,rect(11,62),8.5,19.5,'plain',{tint:k},[.45,.46,.47]);for(const s of [-1,1])for(let i=0;i<4;i++){const u=s*5.6,p=(v,y)=>{const q=at(b,u,v);return [q[0],y,q[1]];},v=-28+i*14,h=i%2?1:0;for(const [y0,y1] of [[9,18.8]]){const A=h?y1:y0,Z=h?y0:y1;quad('plain',[p(v,A-.35),p(v+14,Z-.35),p(v+14,Z+.35),p(v,A+.35)],[s,0,0],Z4,[.52,.55,.58]);}}for(const y of [8.5,19.2])prism(b,rect(11.5,62),y,y+.6,'plain',{tint:[.55,.58,.60]},[.45,.46,.47]);
  }
  // ---- Beyond the modelled map: level ground and plain low blocks, so the horizon isn't empty. Not surveyed. ----
  function beyond(){
    for(const [a,b,c,d] of [[-1500,-330,-1500,3300],[-330,700,530,3300],[398,1300,-1500,530],[-330,398,-1500,-250]])quad('plain',[[a,-.5,c],[b,-.5,c],[b,-.5,d],[a,-.5,d]],[0,1,0],Z4,[.36,.36,.33]);
    const r=seeded(2816),T0=[[.55,.36,.28],[.66,.56,.44],[.60,.58,.54],[.48,.34,.28],[.70,.67,.60]],put=(x,z,k)=>{if(r()<.22)return;const w=22+r()*26,d=20+r()*24,h=5+r()*r()*k,t=T0[r()*5|0];prism([x+(r()-.5)*16,z+(r()-.5)*14],rect(w,d),0,h,h>9?'punch':'plain',{bw:4.6,fh:4.2,tint:t},t.map(v=>v*.8));};
    group='S';for(let z=560;z<1160;z+=62)for(const x of [-390,-330,-262,-130,-84,42,96,170,240,320])put(x,z,z<800?20:15);
    group='W';for(let x=-1040;x<-430;x+=70)for(const z of [-420,-340,-250,-60,10,380,450,540])put(x,z,18);
    group='E';for(let x=430;x<1000;x+=76)for(let z=-420;z<520;z+=74)if(z<120||z>220)put(x,z,14);
  }
  // ---- Convention center hall and its four pylons. 746122582746597. ----
  function pylons(){
    const conc=[.60,.575,.53],tan=[.66,.58,.47],z=234;
    const o=[-617,z];block(o,250,0,150,25,tan,0,0);block(o,252,25,152,26,[.6,.59,.57],0,0);block(o,251.2,8.4,151.2,9.2,tan.map(v=>v*.8));prism(o,rect(251.2,151.2),16,21.5,'glassy',{bw:3.4,fh:5.5},null);
    [-555,-600,-636,-679].forEach((x,i)=>{const o=[x,z+(x+617)*TILT],H=93;prism(o,ngon(4.25,12),20,H-3,'plain',{tint:conc},null);slope(o,ngon(4.25,12),ngon(3.3,12),H-3,H,conc);cap(ngon(3.3,12).map(q=>at(o,...q)),H,conc);
      for(const y of [40,58,76])prism(o,ngon(4.32,12),y,y+.25,'plain',{tint:conc.map(v=>v*.7)},null);
      // Sky station: a square frame on outriggers, then a different crown on each pylon.
      const s=[.66,.68,.71];for(const v of [-7.6,7.6]){block(o,15.6,H+3.2,.45,H+3.65,s,0,v,'steel');block(o,.45,H+3.2,15.6,H+3.65,s,v,0,'steel');}
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])for(let k=0;k<4;k++){const r=3+k*1.3;block(o,a?1.4:.4,H+.4+k*.72,b?1.4:.4,H+1.1+k*.72,s,a*r,b*r,'steel');}
      const cone=(r0,r1,y0,y1)=>slope(o,ngon(r0,12),ngon(r1,12),H+y0,H+y1,s);
      if(i%2){cone(1.5,1.7,0,5);cone(1.7,3.4,5,9.6);prism(o,ngon(3.5,12),H+9.6,H+10.2,'steel',{tint:s},s);}
      else if(i){cone(1.4,1.4,0,4.6);cone(1.4,2.7,4.6,6.2);cone(2.7,2.2,6.2,8);cone(2.2,.6,8,9.4);prism(o,ngon(.35,6),H+9.4,H+12.4,'steel',{tint:s},s);}
      else for(let k=0;k<5;k++){const r=2.9-k*.28;prism(o,ngon(1,8),H+k*2.1,H+k*2.1+2.1,'steel',{tint:s},null);prism(o,ngon(r,12),H+1.4+k*2.1,H+1.9+k*2.1,'steel',{tint:s},s);}
    });
    // Roof cables.
    const v=[];for(const x of [-555,-600,-636,-679])for(const s of [-1,1])for(let k=1;k<=5;k++){const a=at([x,z+(x+617)*TILT],0,s*2),b=at([x,z+(x+617)*TILT],0,s*(16+k*11));v.push(a[0],90-k,a[1],b[0],26,b[1]);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));const m=new T.LineBasicMaterial({color:new T.Color(0x9a9c9c).multiplyScalar(1-.86*night),transparent:true,opacity:.55});radial(m,'fixture');const l=new T.LineSegments(g,m);l.name='Skyline • roof cables';owner.add(l);
  }
  // ---- Crown Center and the TV tower, far down Grand. 159320389472341, 157424253004487. ----
  function south(){
    const b=[.42,.47,.52],q={bw:4,fh:3.6,tint:b};
    {const o=[88,1526];prism(o,rect(66,26),0,132,'rows',q);block(o,18,132,16,142,b,18,0);block(o,26,142,26,147,b,18,0);}
    {const o=[-32,1500];prism(o,rect(44,34),0,117,'rows',q);block(o,20,117,16,122,b);}
    {const o=[-140,1690];prism(o,rect(50,40),0,99,'rows',q);prism(o,rect(40,34),99,103,'rows',q);prism(o,rect(24,40,0,38,0),0,86,'rows',q);}
    // The round rooftop frame on the old Western Auto building, left blank.
    {const o=[-58,1213],t=[.50,.42,.35];prism(o,rect(46,40),0,44,'punch',{bw:4,fh:3.8,tint:t});const n=28,R=11,c=[.30,.30,.31],P=(a,r)=>{const p=at(o,-4+Math.cos(a)*r,-14);return [p[0],60+Math.sin(a)*r,p[1]];};for(let i=0;i<n;i++){const a=i/n*6.2832,e=(i+1)/n*6.2832;for(const [r0,r1] of [[R,R-1.1],[R-4,R-4.6]])for(const s of [-1,1])quad('plain',[P(a,r0),P(e,r0),P(e,r1),P(a,r1)],[0,0,s],Z4,c);}for(const u of [-9,-1,1])post(o,u,-14,44,56,.7,c);}
    // KCTV tower: four legs drawing together, girts, then a mast.
    {const o=[-217,2964],c=[.52,.50,.50],Y=[36,96,156,212,258,300],W=[30,20,13,8,4.6,2.6];for(let i=0;i<5;i++)for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const s=(w,k)=>rect(k,k,0,a*w/2,b*w/2);slope(o,s(W[i],1.3),s(W[i+1],1.1),Y[i],Y[i+1],c);}
      for(let i=0;i<5;i++)for(let k=0;k<5;k++){const f=k/5,y=Y[i]+(Y[i+1]-Y[i])*f,w=W[i]+(W[i+1]-W[i])*f;for(const s of [-1,1]){block(o,w,y,.6,y+.7,c,0,s*w/2);block(o,.6,y,w,y+.7,c,s*w/2,0);}}post(o,0,0,300,354,2,c);}
  }
  // Rooftop letters on One Light's south side. 207954181141556.
  function oneLight(){const o=[-113.6,6.4];block(o,24.6,92.2,.3,92.7,[.45,.46,.47],0,0,'steel');for(let i=0;i<7;i++)post(o,-12+i*4,-.5,91.4,95.6,.16);letters('ONE LIGHT',o,0,.2,94.3,24.4,3.1,'#cda49d',.12);}

  function finish(){
    for(const [id,q] of bins){const [side,kind]=id.split('|'),g=new T.BufferGeometry();for(const [n,a,k] of [['position',q.v,3],['normal',q.n,3],['uv',q.u,2],['color',q.c,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,k));
      const o=new T.Mesh(g,mats[kind]);o.name='Skyline • '+kind+' '+side;o.castShadow=false;o.receiveShadow=false;owner.add(o);towers.push(o);}
  }
}
// The towers from earlier phases had no lights after dark. Room by room, only where the wall texture is window-dark.
// Called from game.js once every wall has its final material.
export function nightWindows(root){
    const night=look.dusk,done=new Map();if(night<.1)return;
    root.traverse(o=>{if(!o.isMesh)return;const t=/One Kansas City Place - glass$/.test(o.name)?[1.7,3.95,1,.30]:/One Light - tower glass$/.test(o.name)?[3.1,3.4,1,.33]:/HD (Two Light - glass( grid)?|Three Light - (dark|light) glass)$/.test(o.name)?[3.1,3.3,1,.33]:/^(HD )?H&R Block World Headquarters( - curtain wall)?$/.test(o.name)?[3,4.1,1,.34,25]:/(Hilton President Kansas City - (shaft|top|frieze)|Power and Light Building - (shaft|upper|west|stone))$/.test(o.name)?[2.4,3.6,0,.34]:null;
      if(!t||Array.isArray(o.material))return;const old=o.material,id=old.uuid+t.join();if(done.has(id)){o.material=done.get(id);return;}
      const prior=old.onBeforeCompile.bind(old),key=old.customProgramCacheKey(),m=old.clone();done.set(id,m);o.material=m;m.customProgramCacheKey=()=>key+'-kc-rooms-'+t.join();m.userData.nightRooms=t;
      m.onBeforeCompile=(s,x)=>{prior(s,x);s.vertexShader='varying vec3 roomP,roomN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroomP=(modelMatrix*vec4(position,1.)).xyz;roomN=mat3(modelMatrix)*normal;');
        s.fragmentShader='varying vec3 roomP,roomN;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          vec2 rt=normalize(vec2(roomN.z,-roomN.x)+vec2(1e-4)),rq=vec2(dot(roomP.xz,rt)/${t[0].toFixed(2)},roomP.y/${t[1].toFixed(2)}),rc=floor(rq),rf=fract(rq);
          float rh=fract(sin(dot(rc,vec2(12.99,78.23))+floor(rt.x*2.)*7.)*4375.5),rv=fract(rh*57.3);
          float room=step(rh,${t[3].toFixed(2)})*step(.08,rf.x)*step(rf.x,.92)*step(.12,rf.y)*step(rf.y,.80)*(1.-smoothstep(.3,.6,abs(roomN.y)))*step(${(t[4]||0).toFixed(1)},roomP.y);
          ${t[2]?'':'room*=1.-smoothstep(.06,.16,dot(diffuseColor.rgb,vec3(.3,.6,.1)));'}
          totalEmissiveRadiance+=room*(.35+.65*rv)*vec3(1.,.66+.16*rv,.36+.24*rv)*${(.35*night).toFixed(3)};`);};
      m.needsUpdate=true;});
  }
