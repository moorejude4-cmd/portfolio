// Original synthesized ambience. One listener in local game metres, no network audio.
import {Vector3} from './vendor/three.module.js';
import {options} from './options.js';
const dir=new Vector3();
export function soundscape(){
  let ac,master,wind,water,engines=[],crowd,step,steps=0;
  function setup(){
    ac=new AudioContext();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
    const buffer=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    function noise(freq,level,filter='lowpass',pan=null){
      const src=ac.createBufferSource(),eq=ac.createBiquadFilter(),amp=ac.createGain();
      src.buffer=buffer;src.loop=true;src.playbackRate.value=.92+Math.random()*.16;
      eq.type=filter;eq.Q.value=.84;eq.frequency.value=freq;amp.gain.value=level;
      src.connect(eq).connect(amp).connect(pan||master);src.start(0,Math.random()*4);
      return amp.gain;
    }
    function point(x,z,range){
      const p=ac.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';
      p.refDistance=range;p.rolloffFactor=2;p.setPosition(x,1.6,z);p.connect(master);return p;
    }
    wind=noise(180,.22);water=noise(4100,0,'highpass');
    // Three voices follow the nearest cars: engine and tire noise rise with speed.
    engines=[0,1,2].map(()=>{const at=point(0,-900,6);return {at,low:noise(210,0,'lowpass',at),tire:noise(950,0,'bandpass',at)};});
    crowd=point(49,-8,11);
    for(let j=0;j<6;j++){
      const gain=noise(235+j*88,.026,'bandpass',crowd);
      const lfo=ac.createOscillator(),depth=ac.createGain();depth.gain.value=.022;lfo.frequency.value=.24+j*.27;
      lfo.connect(depth).connect(gain);lfo.start();
    }
    step=noise(570,0,'lowpass');
  }
  function unlock(){
    try{if(options.sound&&!ac)setup();if(ac?.state==='suspended')ac.resume().catch(()=>{});}
    catch{options.sound=false;}
  }
  function update(cam,player,dist,rain,playing,near){
    if(!master)return;
    const t=ac.currentTime;
    master.gain.setTargetAtTime((playing&&options.sound&&!document.hidden) ? .42 : 0,t,.08);
    if(!playing||!options.sound)return;
    const l=ac.listener,p=cam.position;cam.getWorldDirection(dir);
    l.setPosition(p.x,p.y,p.z);l.setOrientation(dir.x,dir.y,dir.z,0,1,0);
    const close=[...(near||[])].sort((a,b)=>a.d-b.d);
    engines.forEach((e,i)=>{const c=close[i],v=c?Math.min(1,c.v/10):0,big=c?.kind==='bus'?1.7:1;
      if(c)e.at.setPosition(c.wx,.8,c.wz);
      e.low.setTargetAtTime(c?(.10+.26*v+.10*Math.max(0,c.a||0))*big:0,t,.18);e.tire.setTargetAtTime(c?.11*v*(1+1.4*rain):0,t,.18);});
    const under=player.x>38&&player.x<65&&player.z>-28&&player.z<21;
    water.setTargetAtTime(rain*(under?.018:.095),t,.3);
    wind.setTargetAtTime(.18+Math.sin(t*.4)*.04,t,.4);
    steps+=dist;
    if(player.grounded&&steps>.78){
      steps=0;step.cancelScheduledValues(t);step.setValueAtTime(.001,t);
      step.linearRampToValueAtTime(player.y<.15?.46:.36,t+.009);step.exponentialRampToValueAtTime(.0001,t+.129);
    }
  }
  document.addEventListener('visibilitychange',()=>{if(ac&&document.hidden)ac.suspend().catch(()=>{});});
  return {unlock,update};
}
