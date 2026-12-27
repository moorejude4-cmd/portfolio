import {options} from './options.js';
// Art-directed light states. They don't predict the sun for a calendar date.
// West is negative X. Dusky keys represent residual sky / moon illumination.
const day={dir:[.553,.742,.376],sun:0xffe9d2,upper:0xc6ddff,lower:0xb29f8b,key:2.37,fill:.53,ibl:.72,ev:.89,
 haze:0xb7c5cd,rain:0x89969e,density:.00125,dusk:0,probe:1};
export const look=({
 day,
 overcast:{...day,sun:0xf7f8fa,upper:0xe3e8ef,lower:0x9d978e,key:.46,fill:1.01,ibl:.64,ev:.89,haze:0xc0c6ca,density:.0018,sky:true,low:[1.34,1.39,1.44],high:[.54,.61,.69],disk:[0,0,0]},
 golden:{...day,dir:[-.887,.273,.36],sun:0xffb56d,upper:0xbdd5ff,lower:0xd19c72,key:3.24,fill:.42,ibl:.52,ev:1,
 haze:0xe0ae89,rain:0x9a8c84,density:.0016,dusk:.25,probe:.65,sky:true,low:[1.52,.71,.35],high:[.17,.34,.59],disk:[4,1.95,.73]},
 blue:{...day,dir:[-.81,.29,.42],sun:0xafc7ff,upper:0x9ab8ff,lower:0xb79583,key:.22,fill:.27,ibl:.18,ev:1.02,
 haze:0x617396,rain:0x424f6a,density:.0020,dusk:.78,probe:.21,sky:true,low:[.38,.32,.39],high:[.032,.09,.26],disk:[.24,.09,.05]},
 night:{...day,dir:[.32,.67,-.48],sun:0xa2c0eb,upper:0x91b2e8,lower:0xbd9373,key:.095,fill:.16,ibl:.084,ev:1.15,
 haze:0x20283a,rain:0x282e39,density:.0022,dusk:1,probe:.078,sky:true,low:[.025,.029,.047],high:[.002,.005,.013],disk:[0,0,0]}
})[options.time];
