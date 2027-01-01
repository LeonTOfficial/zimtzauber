// Short, non-musical impact sounds. Values are material, fundamental in Hz,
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

// Render once per type. A soft transient is followed by the damped
// resonances of the piece and a much lower sound from the biscuit below.
export function impact(type,sampleRate){
 const [material,hz,ms,brightness]=profiles[type];
 const samples=new Float32Array(Math.ceil(sampleRate*ms/1000));
 const grain={sugar:.08,shell:.19,wood:.38,jelly:.055,soft:.62,biscuit:.66,beads:.32}[material];
 const ring={sugar:2.73,shell:1.88,wood:2.12,jelly:1.52,soft:1.7,biscuit:2.51,beads:2.96}[material];
 let seed=hz,low=0;
 const pulses=material==='beads'?7:material==='biscuit'?3:material==='sugar'?2:1;
 for(let j=0;j<pulses;j++){
  const start=Math.floor(samples.length*j*.61/pulses),freq=hz*(1+(j%3)*.17);
  for(let i=start;i<samples.length;i++){
   const t=(i-start)/sampleRate,u=t*1000/ms;
   const amp=(1-Math.exp(-t*1350))*Math.exp(-u*(5.6+j*1.1))*Math.min(1,(samples.length-i)/120)/(1+j*.31);
   const phi=Math.PI*2*freq*(t+(material==='jelly'?.011:.0007)*(1-Math.exp(-t*105)));
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   low+=(seed/2147483648-1-low)*(material==='soft'?.085:.27);
   const body=Math.sin(phi)+brightness*Math.sin(phi*ring)*Math.exp(-u*10);
   const contact=low*grain*3.2+Math.sin(2*Math.PI*157*t)*.46;
   samples[i]+=amp*((1-grain)*body+contact)*.205;
  }
 }
 return samples;
}
