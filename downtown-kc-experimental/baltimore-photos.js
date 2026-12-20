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
}
