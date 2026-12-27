// Illustrative, deterministic asphalt maintenance over the Phase 2 field.
import * as T from './vendor/three.module.js';
import {seeded} from './district-materials.js';
const r=seeded(19639);
function make(paint){
  const c=document.createElement('canvas');c.width=c.height=paint?512:2048;
  const g=c.getContext('2d'),s=c.width;
  g.fillStyle=paint?'#e8e8e8':'#ffffff';g.fillRect(0,0,s,s);
  if(paint){
    for(let i=0;i<3600;i++){
      g.fillStyle=r()<.4?'#131313b0':'#64646462';
      g.fillRect(r()*s,r()*s,r()*6,r()*12);
    }
  }else{
    for(let i=0;i<17;i++){
      const x=180+r()*1680,y=180+r()*1680,w=32+r()*126,h=48+r()*200;
      g.save();g.translate(x,y);g.rotate((i%2)*1.57+r()*.1-.05);
      g.fillStyle=r()<.65?'#b7b7b7':'#d4d4d4';g.strokeStyle='#868686';g.lineWidth=2;
      g.beginPath();
      for(const [a,b,dx,dy] of [[0,0,w,0],[w,0,0,h],[w,h,-w,0],[0,h,0,-h]])
        for(let k=0;k<24;k++)g.lineTo(a+dx*k/24+r()*3,b+dy*k/24+r()*3);
      g.closePath();g.fill();g.stroke();g.restore();
    }
    function crack(x,y,a,n,major){
      g.beginPath();g.moveTo(x,y);
      const off=[];
      for(let j=0;j<n;j++){
        const b=a+r()*1.6-.8;x+=7*Math.cos(b);y+=7*Math.sin(b);g.lineTo(x,y);
        if(major&&r()<.09)off.push([x,y,b+1.2,6+r()*11,false]);
      }
      g.strokeStyle=major?'#424242ca':'#57575799';g.lineWidth=major?2.2:1;g.stroke();off.forEach(p=>crack(...p));
    }
    for(let i=0;i<43;i++)crack(220+r()*1600,220+r()*1600,r()*6.28,12+r()*36,true);
    for(let i=0;i<72;i++){
      const x=80+r()*1860,y=80+r()*1860;
      for(let k=0;k<13;k++){
        const a=x+r()*29,b=y+r()*53,d=3+r()**3*24;
        const t=g.createRadialGradient(a,b,0,a,b,d);
        t.addColorStop(0,'#221b17ac');t.addColorStop(1,'#241d1900');g.fillStyle=t;g.fillRect(a-d,b-d,2*d,2*d);
      }
    }
  }
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
export const repair=make(false),chipped=make(true);
