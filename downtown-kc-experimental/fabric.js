// Red district and navy Grand banners from the lamp inventory. Original typographic stand-in.
// No change to poles, fabric dimensions, attachments or collision.
import * as T from './vendor/three.module.js';
export function fabric(o){
 const m=o.material,g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=[];
 if(!p||m.map)return;
 for(let i=0;i<p.count;i++){
   const z=p.getZ(i),a=n.getX(i)>0?-1:1;
   uv.push(.5+a*(z-Math.sign(z)*.42)/.66,(p.getY(i)-3)/2);
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const c=document.createElement('canvas');c.width=256;c.height=768;
 const b=c.getContext('2d'),grad=b.createLinearGradient(0,0,256,4);
 const navy=m.color.b>m.color.r,black=m.color.r+m.color.g+m.color.b<.01;
 for(const [v,col,alt] of [[0,'#891e29','#1d2f5c'],[.24,'#c23a39','#304572'],[.52,'#aa292e','#253861'],[.9,'#c43339','#2d4372'],[1,'#8b212a','#1d2f5c']])grad.addColorStop(v,navy?alt:col);
 b.fillStyle=grad;b.fillRect(0,0,256,768);
 b.strokeStyle='#ffe9d73d';b.lineWidth=4;
 for(let i=0;i<17;i++){b.beginPath();b.arc(248,640,50+i*17,0,6.29);b.stroke();}
 if(black){
   // Plain lettering in the arrangement of the 2018 to 2020 banners.
   b.fillStyle='#17181a';b.fillRect(0,0,256,768);b.fillStyle='#f2efe8';b.textAlign='center';
   b.font='600 21px sans-serif';b.fillText('KANSAS CITY',128,268);b.fillRect(96,282,64,2.5);
   b.font='bold 53px sans-serif';b.fillText('POWER',128,336);b.fillText('& LIGHT',128,388);
   b.fillRect(96,404,64,2.5);b.font='600 21px sans-serif';b.fillText('DISTRICT',128,434);
   m.color.set(0xffffff);m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=4;m.roughness=.93;m.needsUpdate=true;return;
 }
 b.fillStyle='#fff4e6';b.textAlign='center';b.font='bold 29px sans-serif';b.fillText('KANSAS CITY',128,86);
 b.translate(128,377);b.rotate(-Math.PI/2);b.font='bold 55px sans-serif';b.fillText('POWER & LIGHT',0,17,460);
 m.color.set(0xffffff);m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=4;m.roughness=.91;
}
