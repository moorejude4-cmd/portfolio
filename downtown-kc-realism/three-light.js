// Phase 26. Three Light's base on Main and Truman, checked against the architect's own project photo
// (hcmdesign.com, Two Light + Three Light), and the shops that opened in the district in 2025 and 2026.
// Generic storefronts and plain lettering. No logos. Evidence and limits are in PHASE_26.md.
import * as T from './vendor/three.module.js';
import {radial,eastDetail} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';

const W=[[-187.54,209.85],[-189.93,248.45]],S=[[-189.93,248.45],[-114.75,251.35]];
const D=.42,TOP=23.95;

export function buildThreeLight(K){
  const {front,wall,side,glazing,lettering,cull,canvas,owner}=K,low=options.low,yawOf=F=>Math.atan2(F.n[0],F.n[1]);
  const COAL=[.125,.127,.136],COAL2=0x2c2d31,PIER=[.17,.172,.18],FRAME=0x1c1e20,PALE=0xb7b8b6,ALU=0x8f979d;
  const F=front(...W,1),G=front(...S,1),near=(A,x,z)=>(x-A[0][0])*((A[1][1]-A[0][1])/F.len)-(z-A[0][1])*((A[1][0]-A[0][0])/F.len);
  const west=(x,z)=>z>209.2&&z<249.4&&x<-186.4,south=(x,z)=>x<-115.2&&z>246.9+(x+190)*.0386;
  // The old base, its fins and the brown strip above it. Collision stays with the old shell.
  cull(/^HD Three Light - (brass|ribbed|charcoal|darkalum|glass|interior|lightstone|mosaic|parking|words|canopy|soffit|tlentry|towerglass)$/,(x,y,z)=>y<23.75&&(west(x,z)||south(x,z)));
  cull(/^HD Three Light - (canopy|soffit|tlentry|parking|words)$/,(x,y,z)=>y<23.75);
  cull(/^Three Light - masonry base$/,()=>true);

  // Dark honed panels with real joints, a deep frame around each screen.
  const upper=(A,a,b,holes,seed)=>wall(A,'panel',a,b,5.75,TOP,D,COAL,{holes,ledges:[],seed,scale:5.2,step:2.4,reveal:.34});
  const s1=[1.0,36.6,7.35,21.9],s2=[35.4,73.6,7.0,21.6],bay=[21.9,33.2];
  upper(F,0,F.len+D,[s1],3);upper(G,-D,bay[0],[],8);upper(G,bay[1],G.len+D,[s2],12);
  for(const [A,a,b] of [[F,0,F.len+D],[G,-D,bay[0]],[G,bay[1],G.len+D]]){
    A.bar((a+b)/2,TOP+.08,D-.2,b-a,.16,.5,0x3a3b40,'metal');
    A.bar((a+b)/2,5.62,D+.02,b-a,.26,.14,COAL2,'metal');A.bar((a+b)/2,5.36,D-.02,b-a,.26,.2,PALE);A.bar((a+b)/2,5.2,D-.12,b-a,.07,.3,0xffe7c4,'glow');
  }
  side(F,'panel',0,.2,TOP,D,-1,COAL,-1);side(G,'panel',G.len+D,5.2,TOP,D,-1.2,COAL,1);
  screen(F,s1,[[.17,.075,.022],[.30,.14,.036],[.54,.275,.07],[.78,.44,.125]],2601,'Three Light - amber screen');
  screen(G,s2,[[.075,.05,.056],[.15,.105,.112],[.27,.21,.214],[.44,.385,.383]],2602,'Three Light - plum screen');

  // The tower's silver glass comes down through the base between the two dark blocks.
  glazing(G,bay[0],bay[1],5.75,TOP+.6,D+.3,6,8,ALU,{kind:'dull',tint:[.86,.92,.98],bar:.05});
  for(const [s,d] of [[bay[0],-1],[bay[1],1]])side(G,'panel',s,5.75,TOP+.6,D+.3,D-.1,[.4,.42,.45],d);
  G.bar((bay[0]+bay[1])/2,5.62,D+.2,bay[1]-bay[0],.3,.5,COAL2,'metal');

  ground(F,[[2.2,3.6,'door'],[4.6,10.2],[11,16.6],[17.4,23],[23.8,29.4],[30.2,35.6],[36.4,F.len-.5]],1);
  ground(G,[[.6,4.6],[5.1,9.6],[11.2,17.0,'garage'],[18.6,20.4,'lit'],[22.6,26.6,'lit'],[27.4,33.6,'lobby'],[36.2,41.6],[42.6,48],[49,54.4],[55.4,60.8],[61.8,67.2],[68.2,73.6]],2);
  banner();lobby();shops();

  function screen(A,[a,b,l,h],tone,seed,name){
    // Rectangular fields of thin horizontal planks, each field at its own shade and depth.
    A.bar((a+b)/2,(l+h)/2,D-.36,b-a,h-l,.04,0x120d0a);
    const r=seeded(seed),map=canvas(256,256,(g,q)=>{for(let y=0;y<16;y++){const v=150+r()*105|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y*16,q,16);for(let i=0;i<14;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},${.05+.09*r()})`;g.fillRect(r()*q,y*16+r()*15,30+r()*140,1);}g.fillStyle='rgba(0,0,0,.62)';g.fillRect(0,y*16+13,q,3);}});
    const mat=new T.MeshStandardMaterial({map,roughness:.5,metalness:.12});radial(mat,'fixture');
    const cols=Math.round((b-a)/2.95),rows=16,w=(b-a)/cols,t=(h-l)/rows,list=[],yaw=yawOf(A);
    let last=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let k=r()<.42&&last[i]!==undefined?last[i]:Math.min(3,Math.floor(Math.pow(r(),1.15)*4));last[i]=k;list.push([i,j,k,r()]);}
    const g=new T.BoxGeometry(1,1,1),u=g.attributes.uv,o=new T.InstancedMesh(g,mat,list.length),m=new T.Object3D(),c=new T.Color();
    for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)*.32);
    list.forEach(([i,j,k,q],n)=>{const p=A.at(a+(i+.5)*w,l+(j+.5)*t,D-.22+q*.07);m.position.set(...p);m.rotation.y=yaw;m.scale.set(w+.012,t+.006,.2);m.updateMatrix();o.setMatrixAt(n,m.matrix);const v=.86+.3*q;o.setColorAt(n,c.setRGB(...tone[k].map(e=>e*v*1.35)));});
    o.name=name;o.receiveShadow=true;owner.add(o);
  }

  function ground(A,list,seed){
    const e=A.len+D,start=A===F?0:-D,holes=list.map(([a,b,k])=>[a,b,.2,k==='garage'||k==='lobby'?4.7:4.95]);
    wall(A,'panel',start,e,.2,5.24,D,PIER,{holes,ledges:[5.2],seed:20+seed,scale:4.2,reveal:.5,step:1.6});
    for(const [a,b,k] of list){const m=(a+b)/2,w=b-a;
      if(k==='door'){A.bar(m,1.4,-.02,w,2.5,.08,0x2b2d30,'metal');A.bar(m,3.9,-.02,w,2.4,.06,0x34363a,'metal');continue;}
      if(k==='garage'){
        // Drive-in: dark lane, lit ceiling strips, plain sign.
        A.bar(m,2.4,-.42,w,4.7,.05,0x17181a);for(let i=0;i<4;i++)A.bar(m,3.95-i*.42,-.3+i*.004,w*(.86-i*.12),.05,.04,0xf6ead0,'glow');A.bar(m,.7,-.3,w,.9,.05,0x232527);
        const p=A.at(m,4.98,D+.06);lettering('PARKING',p[0],4.4,p[2],2.7,.52,yawOf(A),{bg:'#1b1d20',fg:'#f3f4f4',font:'Arial',lit:.7});A.bar(a-.55,4.45,D+.08,.66,.66,.12,0x2a56b8,'metal');
        continue;}
      if(k==='lobby')continue;
      const lit=k==='lit';glazing(A,a,b,.42,4.9,-.06,Math.max(1,Math.round(w/1.35)),[.68],FRAME,{kind:lit?'dining':'shop',bar:.06,tint:lit?[1.1,.95,.72]:[.95,.95,.93]});
      A.bar(m,.31,-.0,w,.24,.2,0x3b3d40);
      if(!lit&&w>4){for(let i=0;i<2;i++)A.bar(m+(i?1:-1)*w*.24,1.95,.0,1.0,1.25,.03,[0x2f66b4,0x3a78c2][i]);
        A.bar(b-.95,1.3,.03,.05,1.9,.07,0xb9bcbd,'metal');}
    }
  }

  function banner(){
    // Tall text banner beside the corner. City name only; the smaller lines are plain bars.
    const [a,b]=[4.3,12.5],y0=8.4,y1=24.7;
    const map=canvas(512,1024,(g,w,h)=>{const r=seeded(2605);g.fillStyle='#f1f0ec';g.fillRect(0,0,w,h);const bars=(y,x0,x1)=>{g.fillStyle='#1d1d1e';let x=x0;while(x<x1-24){const q=Math.min(26+r()*74,x1-x);g.fillRect(x,y,q-9,19);x+=q;}};
      g.textBaseline='alphabetic';g.font='900 92px Arial';const big=[[4,0],[13,190],[17,0]];
      for(let i=0;i<30;i++){const y=14+i*33.6,hit=big.find(([k])=>i>=k&&i<k+4);if(hit){const half=i-hit[0]<2;if(hit[1])bars(y,14,hit[1]-4);else bars(y,half?332:248,w-12);}else bars(y,14,w-12);}
      g.fillStyle='#c9252c';for(const [k,x] of big){const y=14+k*33.6;g.fillText('KANSAS',x+12,y+62,308);g.fillText('CITY',x?x+96:x+12,y+130,220);}});
    const m=new T.MeshStandardMaterial({map,roughness:.8,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.15*look.dusk});radial(m,'fixture');
    const p=G.at((a+b)/2,(y0+y1)/2,D+.34),o=new T.Mesh(new T.PlaneGeometry(b-a,y1-y0),m);o.position.set(...p);o.rotation.y=yawOf(G);o.name='Three Light - banner';owner.add(o);
    G.bar((a+b)/2,(y0+y1)/2,D+.17,b-a,y1-y0,.3,0x9b9c9c);
  }

  function lobby(){
    // Residents' lobby: warm wood wall, long flat canopy with the street number.
    const a=27.4,b=33.6,m=(a+b)/2;G.bar(m,2.6,-.7,b-a,4.8,.08,0x9a6b3f);for(let i=0;i<9;i++)G.bar(a+.4+i*.68,2.6,-.64,.06,4.8,.05,0x7d5430);
    G.bar(m,4.5,-.4,b-a,.05,.5,0xffe3b5,'glow');glazing(G,a+.1,b-.1,.24,4.6,-.12,5,[.62],FRAME,{kind:'dining',tint:[1.35,1.1,.78],bar:.06});
    G.bar(m-.4,4.72,D+1.5,b-a+6,.36,3,0x36383c,'metal');G.bar(m-.4,4.52,D+1.5,b-a+5.8,.05,2.8,0xa87a4c);for(let i=0;i<5;i++)G.bar(a-2+i*2.7,4.49,D+1.5,.2,.03,.2,0xffe6bd,'glow');
    const p=G.at(m-.4,5.12,D+2.96);lettering('1477 MAIN STREET',p[0],p[1],p[2],5.4,.42,yawOf(G),{bg:'#2a2c30',fg:'#f3f3f1',font:'Arial',lit:.55});
  }

  function shops(){
    // Shops that opened after the street photos were taken. Positions follow their street numbers.
    const put=(t,A,s,y,d,w,h,o)=>{const p=A.at(s,y,d);A.bar(s,y,d-.05,w+.1,h+.1,.08,0x17191b,'metal');lettering(t,p[0],p[1],p[2],w,h,yawOf(A),o);};
    const M=front([-209.28,162.0],[-206.55,115.0],1),B=front([-203.05,45.7],[-202.72,40.2],1),E=front([-183.31,128.3],[-184.32,143.2],1),N=front([-180,151.91],[-167,152.69],1),P=front([-66,180.38],[-41,182.05],-1);
    const A={font:'Arial',lit:.3},z=(F,v)=>(v-F.at(0,0,0)[2])/F.u[1];
    // 1360 Main: navy cafe front under the shared canopy.
    put('PARIS BAGUETTE',M,z(M,121),4.42,2.24,5.4,.62,{...A,bg:'#16233f',fg:'#f6f3ea'});
    put('THE RESIDENCE',M,z(M,146),4.42,2.24,4.8,.6,{...A,bg:'#1a1817',fg:'#e9dcc0',font:'Georgia'});
    put('CARDVAULT',B,2.4,4.42,2.5,3.6,.6,{...A,bg:'#101214',fg:'#f4f4f2'});
    put('MODERN MARKET',E,z(E,135),4.44,3.1,4.6,.56,{...A,bg:'#2b2d2a',fg:'#f3f0e6'});
    put('PALM TREE CLUB',N,8.6,4.42,2.72,5.2,.62,{...A,bg:'#0f3b3a',fg:'#fbe9d2'});
    put('MADE IN KC',P,14.5,4.42,2.32,3.7,.58,{...A,bg:'#22282c',fg:'#f3eee2'});
    put('RAINY DAY BOOKS',P,19.6,4.42,2.32,4.4,.58,{...A,bg:'#233a4d',fg:'#f3eee2'});
  }
}
