// Short, non-musical impact sounds. Values are material, pitch reference in Hz,
// decay in milliseconds and contact brightness for each mould.
export const profiles={
 peppermint:['sugar',860,88,.56],cane:['sugar',735,104,.48],
 lentil:['shell',620,73,.56],heart:['jelly',340,125,.31],
 drop:['jelly',418,115,.38],star:['biscuit',412,76,.47],
 man:['biscuit',246,115,.62],flake:['sugar',1120,134,.32],
 pine:['soft',190,151,.42],snow:['soft',226,172,.35],
 nonpareil:['beads',550,111,.54],berry:['beads',438,96,.44],
 domino:['biscuit',302,89,.54],ivory:['shell',536,97,.59],
 cat:['shell',325,106,.35],bear:['jelly',313,136,.32],
 pretzel:['biscuit',385,95,.65],choco:['shell',356,91,.59],
 mallow:['soft',274,105,.27],window:['wood',485,100,.46],
 door:['wood',220,118,.55],wreath:['soft',363,151,.46],
 bow:['soft',455,97,.36],pearl:['sugar',1280,84,.34],
 zw01:['sugar',925,92,.53],zw02:['jelly',382,121,.34],
 zw03:['sugar',1350,73,.32],zw04:['biscuit',432,98,.64],
 zw05:['biscuit',326,84,.55],zw06:['soft',203,167,.47],
 zw07:['shell',386,82,.6],zw08:['sugar',690,108,.5],
 zw09:['wood',513,63,.51],zw10:['biscuit',264,119,.64],
 zw11:['wood',457,112,.41],zw12:['wood',241,143,.51],
 zw13:['sugar',1190,148,.31],zw14:['biscuit',401,93,.59],
 zw15:['soft',467,102,.4],zw16:['jelly',474,110,.39],
 zw17:['shell',674,67,.53],zw18:['beads',506,123,.48],
 zw19:['biscuit',348,91,.66],zw20:['biscuit',368,85,.51],
 zw21:['beads',472,116,.43],zw22:['shell',579,103,.5],
 zw23:['jelly',293,154,.38],zw24:['shell',335,100,.46],
 chimney:['wood',210,147,.58],
 sprinkles:['beads',773,172,.54]
};

// Fixed 24 kHz mono PCM16 atlas. Slice on the original sample grid so a device
// sample rate change never cuts into the next recording.
const starts={tap:0,plock:3576,crumb:7098,snap:11518,tack:18061,mint:22517,sugar:27800,grains:32222,wood:41560,end:46133};
export const takes=4;
export function readContacts(wav){
 const bytes=new DataView(wav.buffer,wav.byteOffset,wav.byteLength);
 const bank={};
 const names=Object.keys(starts);
 for(let i=0;i<names.length-1;i++){
  const name=names[i],start=starts[name],n=starts[names[i+1]]-start;
  bank[name]=Float32Array.from({length:n},(_,j)=>bytes.getInt16(44+2*(start+j),true)/32768);
 }
 return bank;
}

// Vary the onset, settling sound and scattered crumbs independently. Only
// prepare a take on its first use. Peak and energy limits also apply to layers.
export function impact(type,sampleRate,bank,take=0){
 const [material,hz,ms,brightness]=profiles[type];
 let seed=hz*711+take*9781;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const duration=(type==='sprinkles'?324:ms+105)/1000;
 const samples=new Float32Array(Math.ceil(sampleRate*duration));
 const speed=(.72+Math.sqrt(hz/700)*.38)*(.94+rand()*.12);
 const detail=.5+brightness;
 function layer(key,offset,level,rate,cutoff,decay,skip=0){
  const source=bank[key],step=24000*speed*rate/sampleRate;
  const start=Math.floor(offset*.001*sampleRate),alpha=1-Math.exp(-2*Math.PI*cutoff/sampleRate);
  const fade=Math.exp(-1000/(decay*sampleRate));
  let a=0,b=0,pos=skip*24;
  for(let i=start;i<samples.length&&pos<source.length-1;i++,pos+=step){
   const j=Math.floor(pos),x=source[j]+(source[j+1]-source[j])*(pos-j);
   a+=alpha*(x-a);b+=alpha*(a-b);
   samples[i]+=b*level*Math.min(1,(i-start)*1200/sampleRate);
   level*=fade;
  }
 }
 const settle=16+rand()*18;
 switch(material){
 case 'shell':
  layer(take%2?'plock':'mint',0,.82,1.31,2950,39);
  layer('snap',1,.48*detail,1.08,4580,19);
  layer('sugar',settle,.16,1.03,2900,42);
  break;
 case 'sugar':
  layer(take%2?'mint':'plock',0,.74,1.41,4680,28);
  layer('sugar',1,.55*detail,1.21,4760,37);
  layer('crumb',settle,.27,1.2,4700,18);
  break;
 case 'soft':
  layer(take%2?'tap':'tack',0,.72,.99,1210,43);
  layer('grains',2,.32*detail,.78,2420,48,rand()*70);
  break;
 case 'wood':
  layer('wood',0,.9,1.12,3100,60);
  layer('crumb',1,.48*detail,.81,3410,48);
  layer('tap',settle,.21,.92,1350,31);
  break;
 case 'jelly':
  layer(take%2?'tack':'tap',0,.84,1.15,2450,48);
  layer('plock',settle,.31,1.51,2100,24);
  layer('sugar',2,.25*detail,.8,2450,21);
  break;
 case 'biscuit':
  layer(take%2?'wood':'tap',0,.74,1.04,2480,46);
  layer('crumb',1,.87*detail,.86,4660,65);
  layer('snap',settle,.26,.79+rand()*.22,3530,33);
  break;
 case 'beads':{
  const loose=type==='sprinkles';
  if(!loose)layer('plock',0,.61,1.02,2650,43);
  layer('grains',0,.82,1.06,4690,loose?178:82,rand()*16);
  for(let i=0;i<(loose?9:4);i++){
   const time=i*(loose?25:14)+rand()*12;
   layer(i%2?'snap':'sugar',time,.32*detail/(1+i*.25),1.05+rand()*.51,4230,15);
  }
  break;
 }
 }
 // A gentle edge fade avoids clicks when a long crumb tail is truncated.
 let power=0,peak=0;
 for(let i=0;i<samples.length;i++){
  samples[i]*=Math.min(1,(samples.length-i-1)*65/sampleRate);
  peak=Math.max(peak,Math.abs(samples[i]));power+=samples[i]**2;
 }
 const target=material==='soft'?.0092:material==='beads'?.0094:.0115;
 const gain=Math.min(.157/peak,target*Math.sqrt(sampleRate*.2/power))*(.94+.06*rand());
 for(let i=0;i<samples.length;i++)samples[i]*=gain;
 return samples;
}
