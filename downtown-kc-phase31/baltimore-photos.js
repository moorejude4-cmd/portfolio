import * as T from './vendor/three.module.js';
import {repair} from './street-repairs.js';
import {radial} from './hybrid.js';

// Flat bands only. Coordinates follow Phase 11's unrotated grid.
// The first and last vertices follow the plane from the viewer's left to right.
export function collectBaltimore(owner,batches){
 const B=z=>-284.87-.054*z;
 function band(key,u,z0,z1,base,top,tiles,plane=z=>B(z)+u){
   const name='bal-'+key;
   const b=batches[name]??={owner,vertices:[],uv:[],colors:[]};
   const n=Math.ceil(Math.abs(z1-z0)*1.5);
   const pt=(i,y)=>{
     const f=i/n,z=z0+(z1-z0)*f;
     const stain=.75+.16*Math.sin(z*1.4)+.09*Math.sin(z*3.1);
     const value=(1-.54*stain*Math.exp(-Math.max(0,y-.22)*2.55))*(.975+.025*Math.sin(.93*z));
     b.vertices.push(plane(z),y,z);
     b.uv.push(f*tiles,(top-y)/(top-base));
     b.colors.push(value,value,value);
   };
   const cuts=[base,...[.36,.67,1.36].filter(h=>h>base&&h<top),top];
   for(let i=0;i<n;i++)for(let j=1;j<cuts.length;j++){
     const h=cuts[j],l=cuts[j-1];
     pt(i,h);pt(i,l);pt(i+1,l);pt(i,h);pt(i+1,l);pt(i+1,h);
   }
 }
 // Reuse the existing Main Street crack, asphalt repair and oil-stain atlas.
 function wear(a,b,width,offset,opacity=1){
   const g=new T.PlaneGeometry(width,b-a).rotateX(-Math.PI/2);
   const p=g.attributes.position,v=g.attributes.uv;
   for(let i=0;i<p.count;i++){
     const z=p.getZ(i)+(a+b)/2,x=p.getX(i);
     v.setXY(i,(x+offset)/31,z/31);
     p.setXYZ(i,B(z)+x,.078,z);
   }
   const m=new T.MeshBasicMaterial({map:repair,opacity,transparent:true,premultipliedAlpha:true,blending:T.MultiplyBlending,depthWrite:false,toneMapped:false});
   radial(m,'surface');
   const road=new T.Mesh(g,m);road.name='Baltimore • surface wear';road.renderOrder=3;owner.add(road);
 }
 // 12th–13th
 wear(-135,-6,6.84,14);
 for(const y of [5.28,8.82,12.36])band('garage',-8.13,-40,-126,y,y+3.14,11);
 for(let z=-77;z<=-45;z+=8)band('gate',-8.09,z+3.62,z-3.62,.23,4.12,1);
 band('stone',-8.06,-6,-38,.25,5.76,4);
 band('midland',7.735,-51.75,-6,.35,4.36,8);
 band('piers',7.64,-51.75,-6,5.07,10.6,7);
 band('granite',1,-129,-54,4.7,9.91,13,z=>-273.56-.01745*(z+130.52));
 // 13th–14th
 wear(12,148,8,17,.055);
 band('apt',-9.1,87,15,4.74,8.15,15,z=>-294.86-.05799*(z-13.59));
 band('tower',-9,146,107,.28,6.83,8,z=>-299.84-.0564*(z-106.84));
 band('store',8.57,60,96,.68,4.12,8);
 band('loft',9.14,60,96,4.74,10.12,7);
 band('hotel',9.1,108,147,.28,4.12,7);
 band('limestone',9.1,108,147,4.96,8.81,10);
 // 14th–Truman. The 1400KC podium follows its surveyed east face.
 wear(165,246,8,12);
 const podium=z=>-310.62-.0635*(z-172.37);
 band('service',-1,211,195,.22,3.48,2,podium);
 band('screen',-1,222.69,172.48,3.52,10.51,6,podium);
 // Cross streets. Endpoints follow the facade from the viewer's left.
 function face(key,x0,x1,zAt,lo,hi,repeats,canopy){
   const b=batches['bal-'+key]??={owner,vertices:[],uv:[],colors:[]};
   const len=Math.abs(x1-x0),n=Math.ceil(len*2);
   const rows=[0,.04,.15,.48,1,hi-lo-1,hi-lo-.35,hi-lo-.1,hi-lo].sort((a,b)=>a-b);
   function point(i,y){
     const f=i/n,x=x0+(x1-x0)*f,z=zAt(x),h=lo+y;
     const damp=.64+.19*Math.sin(.38*x+.2*z)+.17*Math.cos(.75*x-.13*z);
     const edge=Math.exp(-Math.min(f,1-f)*len*1.5);
     const ledge=Math.exp((h-hi)*2.4);
     const shadow=canopy&&x>=canopy[0]&&x<=canopy[1]? .54*Math.exp(-2.4*Math.abs(h-(canopy[2]??hi))):0;
     const light=(1-.51*damp*Math.exp(-2*(h-.22))-.26*damp*edge-.29*damp*ledge)*(1-shadow);
     b.vertices.push(x,h,z);b.colors.push(light,light,light);b.uv.push(f*repeats,1-y/(hi-lo));
   }
   for(let i=0;i<n;i++)for(let j=1;j<rows.length;j++){
     const l=rows[j-1],h=rows[j];
     point(i,h);point(i,l);point(i+1,l);point(i,h);point(i+1,l);point(i+1,h);
   }
 }
 function scuffs(x,z,width,length,slope,height,opacity){
   const g=new T.PlaneGeometry(length,width).rotateX(-Math.PI/2),p=g.attributes.position,v=g.attributes.uv;
   for(let i=0;i<p.count;i++){
     const u=p.getX(i),w=p.getZ(i);
     p.setXYZ(i,x+u,height,z+w+slope*u);v.setXY(i,(x+u)/34,(z+w)/34);
   }
   const m=new T.MeshBasicMaterial({map:repair,opacity,transparent:true,premultipliedAlpha:true,blending:T.MultiplyBlending,depthWrite:false,toneMapped:false});
   radial(m,'surface');const o=new T.Mesh(g,m);o.name='Cross street • worn paving';o.renderOrder=3;owner.add(o);
 }
 const th=x=>.058*(x+200);
 face('13-arches',-249.5,-202,x=>th(x)+.64,6.44,15.44,8);
 face('13-ashlar',-251.4,-201.6,x=>th(x)+.55,3.5,6.03,10);
 face('13-entry',-222.36,-209.22,x=>th(x)+.69,.25,3.07,3,[-222.36,-209.22]);
 face('13-brick',-202.2,-241.35,x=>18.07+.058*(x+200),4.38,9.85,9);
 scuffs(-238,7.396,9.75,75,.058,.077,.19);
 const hotel=x=>148.35+.054*(x+283.5);
 face('14-president',-283.4,-251.65,hotel,.23,4.81,7,[-283.4,-277.2,3.83]);
 face('14-relief',-283.4,-251.65,hotel,5.05,7.12,7);
 face('14-arch',-283.4,-251.65,hotel,7.13,11.58,7);
 const shop=x=>151.38+.055*(x+231);
 face('14-painted',-222.8,-216.5,shop,3.79,6.57,1);
 face('14-bays',-230.9,-223.21,shop,.25,3.88,2,[-231,-223]);
 face('14-course',-222,-251.9,x=>165.64+.07*(x+252),3.65,7.5,7);
 scuffs(-246.5,158.85,6.55,71,.059,.073,.12);
 const north=x=>-152.30+.01745*(x+295.75);
 face('12-shop',-273.4,-198.1,north,.29,4.94,19);
 face('12-spandrel',-273.4,-198.1,north,4.95,6.47,12);
 const south=x=>-130.61+.01745*(x+273.4);
 face('12-podium',-202.6,-273.25,south,.24,5.33,15);
 face('12-upper',-202.6,-273.25,south,5.6,9.88,15);
 scuffs(-236,-140.83,12.4,80,.01745,.079,.14);
}
