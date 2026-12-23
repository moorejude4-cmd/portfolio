// Phase 26. Seven everyday vehicle shapes built from curves: sedan, hatchback, crossover, large SUV,
// crew-cab pickup, minivan and cargo van. Sizes follow published dimensions for common models of each
// type (see PHASE_26.md). They are generic: no makes, badges, plate numbers or logos.
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';

// x runs from the front bumper (+) to the rear (-), y up, +z is the driver's right.
// edge: top edge of the lower body. roof: center line of the cabin from cowl to tail.
const SPEC={
  sedan:{L:4.90,W:1.84,base:2.83,fo:.95,r:.335,sill:.20,zf:.60,zr:.66,nose:.12,tail:.03,wb:.86,wr:.60,ends:[.15,-1.28],doors:[.98,-.06,-.98],
    edge:[[2.45,.66],[2.25,.74],[1.6,.865],[.95,.945],[0,.965],[-1.2,1.0],[-1.8,1.045],[-2.3,1.06],[-2.45,1.045]],roof:[[1.04,.945],[.6,1.17],[.15,1.375],[-.2,1.44],[-.6,1.45],[-1.0,1.41],[-1.28,1.335],[-1.65,1.18],[-1.98,1.05]]},
  hatchback:{L:4.32,W:1.79,base:2.64,fo:.88,r:.325,sill:.20,zf:.58,zr:.68,nose:.12,tail:.06,wb:.835,wr:.60,ends:[.1,-1.72],doors:[.85,-.12,-1.0],hatch:1,
    edge:[[2.16,.69],[1.95,.785],[1.4,.885],[.9,.955],[0,.985],[-1.2,1.03],[-1.9,1.06],[-2.16,1.05]],roof:[[1.0,.955],[.55,1.2],[.1,1.39],[-.3,1.46],[-.8,1.47],[-1.35,1.44],[-1.72,1.38],[-1.95,1.2],[-2.1,1.05]]},
  suv:{L:4.62,W:1.865,base:2.69,fo:.92,r:.36,sill:.25,zf:.64,zr:.72,nose:.07,tail:.04,wb:.875,wr:.66,ends:[.3,-1.86],doors:[.98,-.05,-1.02],hatch:1,clad:1,rails:1,
    edge:[[2.31,.83],[2.12,.93],[1.55,1.01],[1.0,1.06],[0,1.085],[-1.2,1.12],[-1.95,1.14],[-2.31,1.13]],roof:[[1.08,1.06],[.7,1.32],[.3,1.57],[-.05,1.665],[-.6,1.69],[-1.3,1.67],[-1.86,1.60],[-2.05,1.42],[-2.24,1.13]]},
  bigsuv:{L:5.15,W:2.02,base:3.05,fo:.93,r:.39,sill:.29,zf:.74,zr:.82,nose:.04,tail:.02,wb:.95,wr:.76,ends:[.58,-2.26],doors:[1.2,.12,-.95],hatch:1,rails:1,tall:1,
    edge:[[2.575,.97],[2.42,1.06],[1.8,1.125],[1.15,1.165],[0,1.185],[-1.5,1.2],[-2.3,1.21],[-2.575,1.20]],roof:[[1.24,1.165],[.9,1.45],[.58,1.71],[.25,1.81],[-.4,1.85],[-1.5,1.84],[-2.26,1.78],[-2.4,1.55],[-2.5,1.2]]},
  pickup:{L:5.90,W:2.03,base:3.69,fo:.95,r:.41,sill:.40,zf:.76,zr:.90,nose:.03,tail:0,wb:.955,wr:.75,ends:[.84,-.84],doors:[1.42,.38,-.62],bed:-1.06,tall:1,
    edge:[[2.95,1.08],[2.8,1.165],[2.1,1.215],[1.4,1.25],[0,1.275],[-1.0,1.29],[-1.08,1.34],[-2.7,1.35],[-2.95,1.35]],roof:[[1.5,1.25],[1.15,1.54],[.84,1.79],[.5,1.90],[0,1.945],[-.5,1.935],[-.84,1.88],[-.93,1.6],[-.99,1.29]]},
  van:{L:5.17,W:2.0,base:3.09,fo:.97,r:.365,sill:.22,zf:.66,zr:.80,nose:.10,tail:.03,wb:.94,wr:.72,ends:[.5,-2.3],doors:[1.28,.22,-1.12],hatch:1,rails:1,
    edge:[[2.585,.80],[2.38,.91],[1.8,1.02],[1.3,1.075],[0,1.095],[-1.5,1.12],[-2.3,1.14],[-2.585,1.13]],roof:[[1.5,1.075],[1.0,1.35],[.5,1.59],[.05,1.71],[-.6,1.755],[-1.6,1.74],[-2.3,1.67],[-2.42,1.45],[-2.52,1.13]]},
  cargo:{L:5.98,W:2.06,base:3.75,fo:1.02,r:.36,sill:.30,zf:.70,zr:.94,nose:.10,tail:0,wb:.985,wr:.86,ends:[1.36,-2.92],doors:[2.0,.86,.86],panel:1,tall:1,
    edge:[[2.99,.94],[2.82,1.06],[2.35,1.2],[1.95,1.27],[1.0,1.3],[-1.5,1.3],[-2.99,1.3]],roof:[[2.1,1.27],[1.75,1.68],[1.36,2.12],[1.0,2.39],[.6,2.48],[-1.5,2.52],[-2.92,2.49],[-2.95,2.47]]}
};
export const CAR_KINDS=Object.keys(SPEC);
export const carSize=k=>({len:SPEC[k].L,wide:SPEC[k].W,base:SPEC[k].base,r:SPEC[k].r,h:Math.max(...SPEC[k].roof.map(p=>p[1]))});

// Monotone curve through [x,y] points given from high x to low x.
function curve(p){
  p=[...p].sort((a,b)=>a[0]-b[0]);const n=p.length,d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]));
  for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];let i=0;while(x>p[i+1][0])i++;
    const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,a=t*t,b=a*t;return (2*b-3*a+1)*p[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*p[i+1][1]+(b-a)*h*m[i+1];};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,cache=new Map();

export function carModel(kind,near=true){
  const id=kind+near;if(cache.has(id))return cache.get(id);
  const S=SPEC[kind],hl=S.L/2,hw=S.W/2,edge=curve(S.edge),roof=curve(S.roof),fx=hl-S.fo,rx=fx-S.base,R=S.r+(S.clad||S.tall?.075:.05);
  const paint=[],glass=[],rest=[],col=new T.Color();
  const color=(g,hex)=>{col.set(hex);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([col.r,col.g,col.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g;};
  const strip=g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(k!=='position'&&k!=='normal'&&k!=='color')o.deleteAttribute(k);return o;};
  // rows[i][j] -> smooth patch, facing out.
  function patch(rows,out,hex,flip){
    const p=[],ix=[],n=rows[0].length;for(const r of rows)for(const q of r)p.push(...q);
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;ix.push(...(flip?[a,b,c,b,d,c]:[a,c,b,b,c,d]));}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
    const o=strip(g);if(hex!==undefined)color(o,hex);out.push(o);
  }
  const cube=(x,y,z,w,h,d,hex,ry=0,out=rest,rz=0)=>{const g=strip(new T.BoxGeometry(w,h,d).rotateZ(rz).rotateY(ry).translate(x,y,z));if(out===rest)color(g,hex);out.push(g);};

  // ---- Plan outline of the lower body, front center round the right side to rear center ----
  const cf=S.tall?.34:.62,cr=S.tall?.22:.42,bf=S.tall?.05:.13,br=S.tall?.02:.07,line=[];
  const zf=S.zf*hw/.92,zr=Math.min(hw-.05,S.zr*hw/.92);
  for(let i=0;i<=10;i++){const z=zf*i/10;line.push([hl-bf*(i/10)**2,z]);}
  for(let i=1;i<=14;i++){const a=i/14*Math.PI/2;line.push([hl-bf-(1-Math.cos(a))*cf,zf+(hw-zf)*Math.sin(a)]);}
  const x0=hl-bf-cf,x1=-hl+br+cr;for(let i=1;i<=30;i++)line.push([lerp(x0,x1,i/30),hw]);
  for(let i=1;i<=14;i++){const a=i/14*Math.PI/2;line.push([x1-Math.sin(a)*cr,zr+(hw-zr)*Math.cos(a)]);}
  for(let i=1;i<=10;i++){const t=1-i/10;line.push([-hl+br*t*t,zr*t]);}
  const run=[0];for(let i=1;i<line.length;i++)run.push(run[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  const total=run.at(-1),sSide=x=>zfLen+(x0-x),zfLen=run[24],sBack=total-run.at(-1)+run[54];
  function outline(s){s=clamp(s,0,total);let i=1;while(i<run.length-1&&run[i]<s)i++;const t=(s-run[i-1])/(run[i]-run[i-1]),a=line[i-1],b=line[i];
    const h=.05,q=u=>{u=clamp(u,0,total);let k=1;while(k<run.length-1&&run[k]<u)k++;const f=(u-run[k-1])/(run[k]-run[k-1]);return [lerp(line[k-1][0],line[k][0],f),lerp(line[k-1][1],line[k][1],f)];},c=q(s-h),d=q(s+h),dx=d[0]-c[0],dz=d[1]-c[1],l=Math.hypot(dx,dz);
    let n=[dz/l,-dx/l];if(s<h)n=[1,0];if(s>total-h)n=[-1,0];return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),n[0],n[1]];}
  const arch=x=>{for(const c of [fx,rx]){const d=Math.abs(x-c);if(d<R)return S.r+Math.sqrt(R*R-d*d)*(S.tall?.97:1);}return 0;};
  const low=(x)=>Math.max(S.sill+(x>fx+.3?.03*(x-fx-.3)/.5:x<rx-.3?.10*(rx-.3-x)/.7:0),arch(x));
  const round=S.panel?.012:S.tall?.05:.07,soft=S.panel?.25:1;
  function body(s,y,sg,off=0){
    const [x,z,nx,nz]=outline(s),t=edge(x),q=clamp(y/t,0,1);
    const I=(q<.45?.075*((.45-q)/.45)**1.6:q<.76?.016*Math.sin(Math.PI*(q-.45)/.31):.028*soft*(q-.76)/.18)+(q>.93?round*((q-.93)/.07)**2:0);
    const E=nx>0?(q<.28?.12*((.28-q)/.28)**1.4:q<.56?0:S.nose*((q-.56)/.44)**1.4)+(q>.92?.05*((q-.92)/.08)**2:0)
      :(q<.3?.15*((.3-q)/.3)**1.4:q<.55?0:.035+S.tail*(q-.55)/.45)+(q>.94?.04*((q-.94)/.06)**2:0);
    const k=off-(nx*nx*E+nz*nz*I);return [x+nx*k,y,(z+nz*k)*sg];
  }
  const span=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n));
  // Columns: dense at the corners and wheel arches.
  const cols=new Set();for(const v of span(0,run[10],near?4:2))cols.add(v);for(const v of span(run[10],run[24],near?7:3))cols.add(v);for(const v of span(run[54],run[68],near?6:3))cols.add(v);for(const v of span(run[68],total,near?4:2))cols.add(v);
  const na=near?14:6;for(const c of [fx,rx]){for(let i=0;i<=na;i++)cols.add(sSide(c+R*Math.cos(Math.PI*i/na)*.9995));cols.add(sSide(c+R+.004));cols.add(sSide(c-R-.004));}
  for(const v of span(x0,x1,near?16:6)){if(Math.abs(v-fx)>R+.05&&Math.abs(v-rx)>R+.05)cols.add(sSide(v));}
  const C=[...cols].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.002),V=near?[0,.14,.3,.46,.6,.74,.84,.92,.965,1]:[0,.35,.7,.93,1];
  for(const sg of [1,-1])patch(C.map(s=>{const x=outline(s)[0],a=low(x),b=edge(x);return V.map(v=>body(s,lerp(a,b,v),sg));}),paint,undefined,sg>0);
  // Top of hood and deck.
  const cowl=S.roof[0][0],tail=S.roof.at(-1)[0];
  const cap=(list)=>{const n=near?10:4;patch(list.map(s=>{const p=body(s,edge(outline(s)[0]),1),x=p[0],wide=p[2],c=.055*clamp((hl-x)/.5,0,1)*clamp((x+hl)/.3,0,1);return span(-1,1,n).map(u=>[x,p[1]+c*(1-u*u*u*u)*(S.tall?.75:1),wide*u]);}),paint,undefined,false);};
  cap(C.filter(s=>outline(s)[0]>cowl-.25));
  if(!S.bed)cap(C.filter(s=>outline(s)[0]<tail+.3));
  // Body patch by distance along the outline, both sides.
  function trim(s0,s1,y0,y1,hex,{off=.006,out=rest,n=near?6:2,m=1,sides=[1,-1]}={}){
    for(const sg of sides)patch(span(s0,s1,n).map((s,i)=>{const a=typeof y0==='function'?y0(outline(s)[0],i/n):y0,b=typeof y1==='function'?y1(outline(s)[0],i/n):y1;return span(a,b,m).map(y=>body(s,y,sg,off));}),out,hex,sg>0);
  }
  const DARK=0x141618,CLAD=0x26282a,CHROME=0xa9adb0,LENS=0xc9d2d8,RED=0x7d1013;

  // ---- Wheel wells, floor ----
  for(const c of [fx,rx])for(const sg of [1,-1]){const n=near?12:5,r=span(0,Math.PI,n).map(a=>[c+R*Math.cos(a),S.r+R*Math.sin(a)*(S.tall?.97:1)]);
    patch(r.map(([x,y])=>[[x,y,sg*(hw-.02)],[x,y,sg*(hw-.42)]]),rest,0x0b0c0d,sg<0);patch(r.map(([x,y])=>[[x,y,sg*(hw-.34)],[x,S.r-.06,sg*(hw-.34)]]),rest,0x0b0c0d,sg>0);}
  cube(0,S.sill+.03,0,S.L-.5,.05,S.W-.32,0x0c0d0e);

  // ---- Cabin ----
  const base=x=>edge(x)-.012,[xw,xr]=S.ends,wbase=x=>{let s=x>x0?run[17]:x<x1?run[60]:sSide(x);if(x>x0||x<x1){let a=x>x0?0:run[54],b=x>x0?run[24]:total;for(let i=0;i<24;i++){const m=(a+b)/2;(outline(m)[0]>x)?a=m:b=m;}s=a;}return Math.min(S.wb*hw/.92*.99,body(s,edge(outline(s)[0])*.985,1)[2]-.012);};
  function cabin(x,v,sg,off=0){
    // v: 0 at the belt, .5 where the side meets the roof, 1 on the center line.
    const b=base(x),h=Math.max(roof(x),b+.004),wb=wbase(x),tall=h-b,full=roof((xw+xr)/2)-b,f=clamp(tall/full,0,1),wr=lerp(wb,S.wr*hw/.92,Math.pow(f,1.05)),drop=.085*f*(S.panel?1.5:1);let y,z;
    if(v<.42){const t=v/.42;y=lerp(b,h-drop,t);z=lerp(wb,wr,Math.pow(t,1.22));}
    else if(v<.62){const t=(v-.42)/.2,e=wr-.17*f,a=1-t;y=a*a*(h-drop)+2*a*t*(h-.012)+t*t*(h-.006*f);z=a*a*wr+2*a*t*(wr-.022*f)+t*t*e;y=Math.max(y,b);}
    else{const t=(v-.62)/.38,e=wr-.17*f;z=e*(1-t);y=h-.006*f+.018*f*(1-(1-t)**2);}
    // Windshield and rear glass bow outward.
    const wf=clamp((x-xw)/(cowl-xw),0,1),wk=clamp((xr-x)/(xr-tail),0,1),u=z/wb,bow=(1-u*u);const px=x+(wf>0?.17*Math.sin(Math.min(1,wf*1.6)*Math.PI/2)*(bow-.35):0)-(wk>0?.07*wk*(bow-.35):0);
    return [px,y+off*.8,(z+off*(v<.62?1:.2))*sg];
  }
  const vs=near?[0,.14,.28,.42,.47,.52,.57,.62,.75,.88,1.014]:[0,.42,.52,.62,1.01];
  const xs=[...new Set([...span(cowl,xw,near?7:3),...span(xw,xr,near?9:4),...span(xr,tail,near?5:2)])];
  const shell=(xa,xb,v0,v1,out,hex,off,nx=near?6:2,nv=near?5:2)=>{for(const sg of [1,-1])patch(span(xa,xb,nx).map(x=>span(v0,v1,nv).map(v=>cabin(x,v,sg,off))),out,hex,sg>0);};
  for(const sg of [1,-1])patch(xs.map(x=>vs.map(v=>cabin(x,v,sg))),glass,undefined,sg>0);
  shell(xw+.01,xr-.01,.40,1.014,paint,undefined,.010,near?10:4,near?8:4);          // roof
  shell(cowl-.03,xw+.02,.385,.475,paint,undefined,.012,near?8:3,2);             // front pillars
  shell(xr+.02,tail+.02,S.hatch?.30:.36,S.hatch?.52:.545,paint,undefined,.011,near?6:2,2);
  const [d0,dB,dC]=S.doors;
  if(S.panel)shell(dB-.08,tail+.01,0,.42,paint,undefined,.010,near?12:4,near?4:1),patch(span(0,1,near?10:4).map(v=>[cabin(tail+.004,v,1,.012),cabin(tail+.004,v,-1,.012)]),paint,undefined,false),near&&[1,-1].forEach(q=>cube(-hl+.03,1.86,q*.40,.02,.52,.54,0x15191c));
  else if(S.bed)shell(xr+.13,tail+.01,0,.45,paint,undefined,.010,2,3);
  else shell(S.hatch?xr+.16:xr+.10,tail+.03,0,.42,paint,undefined,.010,near?4:2,near?3:1);
  if(near){
    // Belt molding, door posts, rear quarter divider.
    shell(cowl-.10,(S.panel?dB:tail)+.06,0,.035,rest,DARK,.013,14,1);
    if(!S.panel){shell(dB+.05,dB-.05,0,.41,rest,DARK,.007,1,3);shell(dC+.025,dC-.025,0,.41,rest,DARK,.007,1,3);if(S.L>4.55&&S.hatch&&!S.rails)shell(xr+.5,xr+.45,0,.41,rest,DARK,.007,1,3);}
    else for(const x of [-.6,-1.9])shell(x+.008,x-.008,.02,.40,rest,0x54585b,.012,1,3);
    // Door seams, handles, sills.
    const seam=(x,a,b)=>trim(sSide(x)-.006,sSide(x)+.006,a,b,DARK,{off:.007,n:1,m:9});
    for(const x of S.panel?[d0,dB]:[d0,dB,Math.max(dC,rx+R+.02)])seam(x,low(x)+.07,edge(x)-.012);
    trim(sSide(d0),sSide(Math.max(S.panel?dB:dC,rx+R+.02)),S.sill+.085,S.sill+.097,DARK,{off:.007,n:8});
    for(const x of S.panel?[dB]:[dB,Math.max(dC,rx+R+.02)]){const y=edge(x)-.13;for(const sg of [1,-1]){const p=body(sSide(x+.16),y,sg,.02);cube(p[0],p[1],p[2],.19,.028,.035,0,0,paint);}}
    // Mirrors.
    {const x=lerp(cowl,xw,.36)-.05,y=edge(x)+.11,k=S.tall?1.35:1;for(const sg of [1,-1]){const z=wbase(x)*sg;cube(x,y-.055,z+sg*.06,.06,.04,.16,DARK);const g=strip(new T.SphereGeometry(1,10,7).scale(.055*k,.078*k,.115*(S.tall?1.05:1)).translate(x+.01,y,z+sg*.20));paint.push(g);cube(x-.036*k,y,z+sg*.2,.012,.095*k,.165,0x59656b);}}
    // Hood and trunk lines, wipers.
    if(!S.bed&&!S.hatch&&!S.panel)trim(run[60],total,edge(-hl)-.33,edge(-hl)-.318,DARK,{off:.003});
    for(const z of [-.42,.18])cube(cowl+.05,edge(cowl)+.052,z,.022,.012,.56,DARK,.1,rest);
  }
  if(S.rails)for(const sg of [1,-1]){const n=near?8:3;patch(span(xw-.12,xr+.1,n).flatMap(x=>{const p=cabin(x,.5,sg,.03);return [[[p[0],p[1]+.012,p[2]+.014],[p[0],p[1]+.045,p[2]+.014],[p[0],p[1]+.045,p[2]-.016]]];}),rest,CLAD,sg<0);}
  // Dark lower cladding and wheel lips.
  if(S.clad||S.tall||S.rails){const a=S.clad?.075:S.panel?.10:.045;trim(sSide(fx+R+.10),sSide(rx-R-.10),x=>low(x)-.004,x=>low(x)+a,S.panel?0x35383a:CLAD,{off:.009,n:near?46:16});}

  // ---- Face ----
  const FX=body(0,edge(hl)*.6,1)[0],top=edge(hl),lampY=top-(S.tall?.17:.115),lh=S.tall?.21:.125;
  const G0=S.tall?top-.34:top-.27,G1=top-.07;
  trim(0,zf*(S.tall?.86:.80),G0,G1,DARK,{off:.012,n:5,m:3});                                   // grille
  trim(0,zf*1.05,S.sill+.10,S.sill+(S.tall?.24:.22),DARK,{off:.012,n:5,m:2});                 // lower intake
  if(S.tall&&!S.panel)trim(0,run[24]*.99,S.sill+.27,S.sill+.40,S.bed?CHROME:0x3a3d40,{off:.022,n:near?9:3}); // bumper bar
  const h0=run[10]*(S.tall?.90:.84),h1=run[10]+(S.tall?.16:.42);
  trim(h0,h1,(x,t)=>lampY-lh/2+t*.035,(x,t)=>Math.min(edge(x)-.03,lampY+lh/2+t*.03),0x3b4146,{off:.009});
  trim(lerp(h0,h1,.12),lerp(h0,h1,.62),lampY-lh*.18,lampY+lh*.30,LENS,{off:.014});
  if(near){
    for(let i=1;i<(S.tall?4:3);i++){const y=lerp(G0,G1,i/(S.tall?4:3));trim(0,zf*(S.tall?.84:.78),y-.008,y+.008,S.bed||kind==='bigsuv'?CHROME:0x5a5f63,{off:.019,n:5});}
    trim(0,.17,S.sill+.24,S.sill+.36,0xd9dcdc,{off:.03,n:1});                              // blank front plate
    for(const q of [1,-1]){const p=body(run[10]*1.06,S.sill+.16,q,.012);cube(p[0]-.005,p[1],p[2],.03,.06,.13,0xb9c0c4);}
  }
  // ---- Tail ----
  const bt=edge(-hl),tl=run[68],ty=S.panel?[.62,1.02]:S.bed?[bt-.42,bt-.05]:S.hatch?[bt-.25,bt-.03]:[bt-.22,bt-.07];
  if(S.panel||S.bed)trim(run[56],tl+.10,ty[0],ty[1],RED,{off:.016,n:near?6:3,m:2});
  else trim(run[54]-(S.hatch?.02:.06),tl+(S.hatch?.20:.34),(x,t)=>ty[0]+(S.hatch?0:t*.02),ty[1],RED,{off:.016,n:near?9:3,m:2});
  if(near&&!S.panel&&!S.bed)trim(tl-.02,tl+(S.hatch?.18:.26),lerp(ty[0],ty[1],.12),lerp(ty[0],ty[1],.34),0xb9b2ae,{off:.021,n:5});
  trim(run[60],total,S.sill+.10,S.sill+(S.bed?.24:.27),S.bed?CHROME:CLAD,{off:S.bed?.05:.010,n:near?7:3});
  trim(total-.17,total,S.bed?S.sill+.13:S.hatch||S.panel?S.sill+.42:S.sill+.44,S.bed?S.sill+.24:S.hatch||S.panel?S.sill+.54:S.sill+.56,0xd9dcdc,{off:S.bed?.06:.014,n:1});
  if(near&&(S.hatch||S.panel))trim(run[64],total,S.sill+.30,S.sill+.31,DARK,{off:.003,n:3});
  if(near&&S.panel){trim(total-.006,total,S.sill+.3,edge(-hl)-.01,DARK,{off:.004,n:1});cube(-hl+.02,1.9,0,.02,1.1,.012,DARK);}
  if(near&&!S.panel&&!S.bed)for(const q of [1,-1])cube(-hl+.10,S.sill+.05,q*hw*.55,.16,.05,.09,0x8d9194);
  if(S.bed){
    // Open bed: rails, liner, floor, tailgate line.
    const xa=S.bed,xb=-hl+.07,y=edge(-2),f=y-.52,zi=hw-.13,L=0x1f2123;
    for(const q of [1,-1]){patch([[[xa,y+.004,q*(hw-.045)],[xa,y+.004,q*zi]],[[xb,y+.004,q*(hw-.045)],[xb,y+.004,q*zi]]],rest,CLAD,q>0);patch([[[xa,y,q*zi],[xa,f,q*zi]],[[xb,y,q*zi],[xb,f,q*zi]]],rest,L,q>0);}
    patch([[[xa,f,zi],[xa,f,-zi]],[[xb,f,zi],[xb,f,-zi]]],rest,0x2a2c2e,true);patch([[[xb,y,zi],[xb,y,-zi]],[[xb,f,zi],[xb,f,-zi]]],rest,L,false);
    patch([[[-hl+.03,y+.004,hw-.05],[-hl+.03,y+.004,-hw+.05]],[[xb,y+.004,hw-.05],[xb,y+.004,-hw+.05]]],rest,CLAD,false);
    patch([[[xa+.03,y,hw-.06],[xa+.03,y,-hw+.06]],[[xa+.03,f,hw-.06],[xa+.03,f,-hw+.06]]],rest,L,true);
    if(near){trim(total-.26,total,y-.13,y-.09,DARK,{off:.006,n:1});trim(run[62],run[62]+.012,S.sill+.27,y-.01,DARK,{off:.004,n:1,m:4});trim(sSide(xa+.012),sSide(xa-.012),S.sill+.12,y,DARK,{off:.003,n:1,m:5});}
  }
  // Far version carries its own simple wheels.
  if(!near)for(const c of [fx,rx])for(const q of [1,-1]){const w=strip(new T.CylinderGeometry(S.r,S.r,.22,12).rotateX(Math.PI/2).translate(c,S.r,q*(hw-.13)));rest.push(color(w,0x17181a));const h=strip(new T.CylinderGeometry(S.r*.66,S.r*.66,.02,10).rotateX(Math.PI/2).translate(c,S.r,q*(hw-.012)));rest.push(color(h,0x8f9396));}
  const p=body(run[10]*1.02,lampY,1,.02),q=body(tl+.02,lerp(ty[0],ty[1],.62),1,.02),out={
    paint:mergeGeometries(paint),glass:mergeGeometries(glass),rest:mergeGeometries(rest),
    wheel:{front:fx,rear:rx,z:hw-.13,r:S.r},lamp:{front:p[0],fz:p[2]-.02,h:lampY,back:q[0],bz:q[2]-.05,t:q[1],high:[S.panel?-hl+.01:S.bed?xr-.12:S.hatch?xr-.03:lerp(xr,tail,.72),S.panel?roof(-2.8)-.06:S.bed||S.hatch?roof(xr)-.05:lerp(roof(xr),roof(tail),.72)]},
    hull:[[hl-.08,S.sill+.45,hw-.12],[-hl+.08,S.sill+.5,hw-.1],[xw-.1,roof(xw)+.02,S.wr*hw/.92],[xr+.05,roof(xr)+.02,S.wr*hw/.92]],size:carSize(kind)};
  cache.set(id,out);return out;
}

// One wheel, axle along Z, outer face at +Z, radius .34: tire, dark barrel, ten spokes, rim lip, hub.
export function alloyWheel(){
  const list=[],paint=(g,hex)=>{const c=new T.Color(hex),o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(k!=='position'&&k!=='normal')o.deleteAttribute(k);const n=o.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);o.setAttribute('color',new T.BufferAttribute(a,3));list.push(o);},W=.12;
  paint(new T.LatheGeometry([[.23,-W],[.315,-W],[.34,-W*.72],[.34,W*.72],[.315,W],[.25,W]].map(([r,y])=>new T.Vector2(r,y)),28).rotateX(Math.PI/2),0x17181a);
  paint(new T.CylinderGeometry(.25,.25,.02,24).rotateX(Math.PI/2).translate(0,0,W-.055),0x1b1d1f);
  paint(new T.TorusGeometry(.246,.013,6,28).translate(0,0,W-.004),0xc3c6c9);paint(new T.CylinderGeometry(.052,.06,.05,12).rotateX(Math.PI/2).translate(0,0,W-.025),0xb4b7ba);
  for(let i=0;i<10;i++){const a=(i/10)*Math.PI*2+(i%2?-.09:.09);paint(new T.BoxGeometry(.2,.026,.03).translate(.142,0,W-.026).rotateZ(a),0xb9bcbf);}
  return mergeGeometries(list);
}
