// Northbound Mapillary 325647632326773, lvl5. All decoration is geometry.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
export function visitKC(city,along,B){
 const white=0xf9f8ef,ink=0x244364;
 // Stroke outlines on a four by six grid, ordered from the bottom left.
 const glyph={
 A:'0026 2640 1232',C:'4636160501103041',F:'000646 0333',I:'0646 2620 0040',
 K:'0006 0246 1340',M:'0006234640',N:'00064046',O:'103041453616050110',
 R:'00063645443303 2340',S:'463616050413334241301000',T:'0646 2620',
 V:'062046',U:'060110304146'
 };
 function label(s,u,y,z,w,h,color,vertical=false){
   const step=w/(s.length*6-2);
   [...s].forEach((c,i)=>{
     if(c===' ')return;
     for(const line of glyph[c].split(' ')){
       const point=j=>{
         const a=(i*6+Number(line[j]))*step-w/2,b=(Number(line[j+1])/6-.5)*h;
         return vertical?[z-b,y+a]:[z+a,y+b];
       };
       for(let j=2;j<line.length;j+=2){
         const [a,b]=point(j-2),[c,d]=point(j),r=Math.min(.16*h,step*.91);
         const m=new T.Matrix4().makeRotationY(-.054).multiply(new T.Matrix4().makeRotationX(-Math.atan2(d-b,c-a)));
         m.scale(new T.Vector3(.032,r,Math.hypot(c-a,d-b)+r*.55));
         m.setPosition(B((a+c)/2)+u,(b+d)/2,(a+c)/2);
         bars.push([m,color]);
       }
     }
   });
 }
 const bars=[];
 along(8.98,7.39,72.5,.11,4.96,2.27,white);
 for(const y of [4.91,9.87])along(8.97,y,72.5,.145,.067,2.62,ink);
 label('VISITOR',8.90,7.45,72.09,2.98,.54,ink,true);
 label('INFORMATION',8.90,7.45,72.91,4.47,.54,ink,true);
 label('VISIT KC',8.84,5.83,65.5,6.72,1.02,white);
 // Trims and white vinyl strokes on the retained bal-store photo.
 along(8.76,.445,78,.66,.49,36,0x706561);
 along(8.69,2.20,74.2,.68,4.02,.63,0xc4ac94);
 for(let i=0;i<=24;i++)along(8.46,2.42,60+1.5*i,.09,3.5,.062,0xacb0a7);
 for(const y of [.7,3.48,4.14])along(8.46,y,78,.1,.075,36,0xaaa99e);
 for(const z of [67.5,81,90]){
   label('VISIT KC',8.415,3.08,z,2.75,.34,white);
   label('KC',8.415,1.92,z,2.36,1.52,white);
 }
 const letters=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),bars.length);
 bars.forEach(([m,c],i)=>{letters.setMatrixAt(i,m);letters.setColorAt(i,new T.Color(c))});
 function add(o,name){o.name='Visit KC • '+name;radial(o.material,'fixture');city.add(o)}
 add(letters,'lettering and window vinyl');
 // Feather both ends and fade out towards the curb and window sill.
 for(const wall of [true,false]){
   const g=new T.PlaneGeometry(1,1,40,12),p=g.attributes.position,colors=[];
   for(let i=0;i<p.count;i++){
     const t=p.getX(i)+.5,f=p.getY(i)+.5,z=59.5+37*t;
     p.setXYZ(i,B(z)+(wall?8.39:5.31+3.26*f),wall?.63+3.58*f:.239,z);
     colors.push(0,0,0,Math.min(1,t*20,(1-t)*20)*(wall?.55*f**2:.29*f*f));
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
   const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}));
   o.renderOrder=5;add(o,'canopy contact shade');
 }
 // Existing pole 9896579394, oriented towards northbound traffic.
 const pole=-282.45,zp=59.32;
 along(pole-B(zp)+.53,4.21,zp,.91,2.31,.045,0x24568e);
 for(const h of [3.03,5.39])along(pole-B(zp)+.54,h,zp,1.12,.055,.065,0x292931);
 along(pole-B(zp)-.41,3.67,zp,.87,.06,.075,0x292931);
 const buds=[];
 function bowl(x,y,z,s){
   const profile=[[0,0],[.34,0],[.54,.24],[.69,.58],[.72,.67],[.61,.67],[0,.62]];
   const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*s,b*s)),24);
   const tub=new T.Mesh(g,new T.MeshStandardMaterial({color:0x686970,roughness:.93}));
   tub.position.set(x,y,z);add(tub,'bowl');
   for(let i=0;i<92;i++){
     const a=i*2.4,r=.6*Math.sqrt(i/92),h=.69+.33*(1-r/.6),flower=i%3===0;
     buds.push([new T.Matrix4().makeScale(...(flower?[.071,.071,.071]:[.152,.134,.141]).map(q=>q*s))
       .setPosition(x+s*r*Math.sin(a),y+s*(h+(flower?.14:0)),z+s*r*Math.cos(a)),
       flower?(i%2?0xf4f1e3:0xa13f60):(r<.29?0x602a43:0x395333)]);
   }
 }
 bowl(B(70)+4.65,.224,70,1);
 bowl(pole-.75,2.54,zp,.64);
 along(pole-B(zp)-.75,3.34,zp,.027,.69,.027,0x25252b);
 const flowers=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial(),buds.length);
 buds.forEach(([m,c],i)=>{flowers.setMatrixAt(i,m);flowers.setColorAt(i,new T.Color(c))});
 add(flowers,'flowers');
}
