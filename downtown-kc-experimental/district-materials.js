import * as T from './vendor/three.module.js';

export function seeded(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
export function districtMaterials(drawMaps){
  const rand=seeded(7164);
  function texture(size,paint,repeat=true){
    if(!drawMaps)return null;
    const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
  }
  function grain(c,s,color,amount){
    c.fillStyle=color;c.fillRect(0,0,s,s);const img=c.getImageData(0,0,s,s);
    for(let i=0;i<img.data.length;i+=4){
      const d=(rand()+rand()-1)*amount;for(let k=0;k<3;k++)img.data[i+k]+=d;
    }c.putImageData(img,0,0);
  }
  function surface(color,paint,extra={}){
    const map=texture(256,paint);
    return new T.MeshStandardMaterial({color:map?0xffffff:color,map,roughness:.88,...extra});
  }
  const concrete=surface('#9a9893',(c,s)=>{
    grain(c,s,'#9a9893',9);c.fillStyle='#716f6b';c.fillRect(0,0,s,2);c.fillRect(0,0,2,s);
    c.fillStyle='#afada7';c.fillRect(2,2,s,1);c.fillRect(2,2,1,s);
  });
  const band=surface('#7a4a3a',(c,s)=>{
    grain(c,s,'#7a4a3a',16);for(let row=0;row<16;row++){
      const y=row*16;for(let x=-32+(row%2)*16;x<s;x+=32){
        c.fillStyle='rgba('+ (rand()>.5?'232,168,136':'47,25,20') +','+(.04+rand()*.17)+')';
        c.fillRect(x+1,y+1,30,14);c.fillStyle='#a28b79';c.fillRect(x,y,32,1.4);c.fillRect(x,y,1.4,16);
      }
    }
  });
  const asphalt=surface('#525251',(c,s)=>grain(c,s,'#525251',16));
  const curb=surface('#777570',(c,s)=>grain(c,s,'#777570',9));
  const leaves=texture(512,(c,s)=>{
    c.scale(2,2);
    c.clearRect(0,0,s,s);c.lineCap='round';
    for(let twig=0;twig<14;twig++){
      const bx=128+(rand()-.5)*105,by=200+rand()*34,tx=24+rand()*207,ty=20+rand()*75;
      c.strokeStyle='#677736';c.lineWidth=1.6;c.beginPath();c.moveTo(bx,by);c.lineTo(tx,ty);c.stroke();
      for(let j=0;j<9;j++){
        const v=(j+rand())/9,x=bx+(tx-bx)*v+(rand()-.5)*23,y=by+(ty-by)*v;
        c.save();c.translate(x,y);c.rotate((rand()-.5)*2);const r=5+rand()*8;
        c.fillStyle=['#7b9944','#97a954','#658143','#516937','#9cac60'][Math.floor(rand()*5)];
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.48,-r*.43,-r,-r*.6);
        c.quadraticCurveTo(-r*.87,-r*1.35,-r*.13,-r*1.2);c.lineTo(0,-r*.93);c.lineTo(r*.15,-r*1.22);
        c.quadraticCurveTo(r*.8,-r*1.3,r,-r*.64);c.quadraticCurveTo(r*.45,-r*.39,0,0);c.fill();
        c.strokeStyle='rgba(212,225,121,.60)';c.lineWidth=.7;
        for(const k of [-.55,-.2,.24,.58]){c.beginPath();c.moveTo(0,0);c.lineTo(r*k,-r);c.stroke();}c.restore();
      }
    }
  },false);
  // Power & Light planters are brushed aluminum with curved water-jet cutouts (Young+Dring / Zahner design, per district photos).
  const bronze=surface('#b7babd',(c,s)=>{
    grain(c,s,'#b7babd',6);c.save();c.globalCompositeOperation='destination-out';c.lineCap='round';c.lineWidth=3.2;
    for(let k=0;k<4;k++){
      const cx=(k%2?s*.78:s*.22),cy=(k<2?s*.5:s*1.25),dir=k%2?-1:1;
      for(let r=18;r<150;r+=11){c.beginPath();c.arc(cx,cy,r,Math.PI*(dir>0?1.05:1.55),Math.PI*(dir>0?1.45:1.95));c.stroke();}
    }c.restore();
  },{alphaTest:.5,side:T.DoubleSide,metalness:.34,roughness:.55,color:0xf1eee6});
  const solid=(color,props={})=>new T.MeshStandardMaterial({color,...props});
  return {concrete,band,asphalt,curb,bronze,leaf:solid(leaves?0xffffff:0x83ab38,{map:leaves,alphaTest:.5,side:T.DoubleSide,roughness:.92}),
    bark:surface('#776858',(c,s)=>{grain(c,s,'#776858',14);c.strokeStyle='#685e52';for(let i=0;i<90;i++){
      const x=rand()*s,y=rand()*s;c.beginPath();c.moveTo(x,y);c.lineTo(x+1,y+rand()*41);c.stroke();}}),
    soil:solid(0x3c3027),shrub:solid(0x849b57,{map:leaves,alphaTest:.38,side:T.DoubleSide}),frame:solid(0x363c3d,{metalness:.7,roughness:.42}),
    shop:solid(0x718d96,{roughness:.13,metalness:.34,envMapIntensity:1.25,transparent:true,opacity:.88,depthWrite:false}),
    white:solid(0xe6e5dd,{metalness:.45,roughness:.42}),paint:solid(0xd8d8d2,{roughness:.8,metalness:0,emissive:0x000000}),
    etfe:new T.MeshPhysicalMaterial({color:0xeff2f4,transmission:.60,roughness:.40,metalness:.04,thickness:.025,ior:1.36,side:T.DoubleSide}),
    lantern:solid(0xe1e6e4,{transparent:true,opacity:.81,emissive:0xfff5df,emissiveIntensity:.45}),
    led:surface('#173544',(c,s)=>{
      c.fillStyle='#152b37';c.fillRect(0,0,s,s);for(let x=-64;x<s;x+=52){c.fillStyle='#57afcb';c.beginPath();c.moveTo(x,0);c.lineTo(x+32,0);c.lineTo(x+117,s);c.lineTo(x+86,s);c.fill();}
      c.fillStyle='rgba(0,0,0,.4)';for(let y=0;y<s;y+=4)c.fillRect(0,y,s,1);
    },{emissive:0x387380,emissiveIntensity:.55})};
}
