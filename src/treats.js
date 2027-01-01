import offsets from './contactOffsets.json' with {type:'json'};

// Each gesture combines the body of the contact with quieter surface textures.
// Layers: recording family, relative gain, speed, delay (ms), decay time (ms).
const button=[['pat',.88,1.21],['bean',.25,.73,4],['snow',.17,1.11,4,91]];
const peppermint=[['puff',.69,1.16],['tap',.38,.79],['sugar',.12,.91,12,108]];
const candyCane=[['board',.48,1.22],['tap',.37,.76,3],['crumb',.24,.83,16,180]];
const jelly=[['pat',.76,1.09],['pull',.30,.88,0,145],['foam',.20,1.02,12,175]];
const gummy=[['puff',.80,.97],['mousse',.39,.76,2,188],['pull',.21,.79,27,178]];
const pearl=[['pat',.59,1.34],['tap',.27,1.03,2],['sugar',.18,.96,0,122]];
const crunch=[['board',.51,1.19],['biscuit',.30,.72],['crumb',.30,.88,22,185]];
const cookie=[['board',.64,.99],['flake',.18,.77,6],['crumb',.33,.80,6,205]];
const chocolate=[['pat',.86,.84],['snap',.26,.65],['mousse',.19,.76,9,142]];
const pretzel=[['puff',.61,1.19],['biscuit',.28,.86],['sugar',.24,.84,15,160]];
const glazed=[['pat',.66,1.08],['flake',.23,.90],['crumb',.24,.95,9,175]];
const tree=[['board',.55,.85],['snow',.44,.82,6,260],['brush',.23,1.01,21,220]];
const flakes=[['pat',.46,1.14],['snow',.30,.98,3,155],['sugar',.14,.93,19,151]];
const frame=[['board',.66,1.07],['tap',.18,.68,12],['crumb',.23,.76,4,162]];
const door=[['board',.78,.79],['biscuit',.14,.61,9],['snow',.28,.94,2,206]];
const hundreds=[['pat',.66,1.00],['sugar',.34,.79,5,228],['snap',.11,.79]];
export const profiles={
 lentil:button,peppermint,cane:candyCane,bear:gummy,drop:jelly,pearl,
 heart:[['puff',.77,1.03],['pull',.27,.94,3,150],['crumb',.20,.86,7,168]],
 berry:[['pat',.76,1.18],['mousse',.33,.81,1,143],['sugar',.21,.92,9,180]],
 mallow:[['puff',.74,.79],['snow',.5,.86,0,194],['foam',.30,.80,12,246]],
 star:crunch,man:cookie,choco:chocolate,pretzel,ivory:glazed,nonpareil:hundreds,
 domino:[['board',.66,.95],['snap',.21,.62,7],['mousse',.23,.81,0,163]],
 cat:[['puff',.66,.92],['snap',.24,.83,6],['crumb',.27,.81,18,190]],
 flake:flakes,pine:tree,window:frame,door,
 snow:[['puff',.64,.75],['snow',.46,1.00,0,230],['brush',.24,.90,8,232]],
 wreath:[['pat',.58,.84],['brush',.31,1.06,0,180],['sugar',.17,.91,5,220]],
 bow:[['puff',.44,1.15],['cream',.31,.91,2,164],['snow',.24,.98,13,185]],
 chimney:[['board',.82,.72],['flake',.15,.64,12],['crumb',.24,.76,9,201]],
 // The second set has its own mould sizes and coatings.
 zw01:[['pat',.62,1.14],['tap',.3,.91],['sugar',.14,.91,18,142]],
 zw02:[['puff',.68,1.22],['pull',.32,1,6,132],['foam',.2,.96,8,189]],
 zw03:[['pat',.56,1.38],['bean',.19,1,1],['sugar',.11,.96,4,126]],
 zw04:[['board',.52,1.13],['biscuit',.24,.81],['snow',.36,.98,9,180]],
 zw05:[['board',.56,.91],['snap',.15,.88,2],['crumb',.3,.87,13,170]],
 zw06:[['board',.49,.8],['brush',.36,.86,0,221],['snow',.32,.93,6,247]],
 zw07:[['puff',.74,.89],['snap',.24,.72,3],['cream',.13,.97,2,175]],
 zw08:[['board',.45,1.12],['tap',.39,.72,1],['sugar',.18,.81,4,168]],
 zw09:[['board',.51,1.24],['biscuit',.21,.69],['snap',.17,.84,10]],
 zw10:[['board',.65,.89],['flake',.18,.85,0],['crumb',.24,.91,5,170]],
 zw11:[['board',.61,1.1],['bean',.11,.75,3],['snow',.27,.91,8,152]],
 zw12:[['board',.72,.8],['biscuit',.16,.65],['crumb',.27,.89,16,152]],
 zw13:[['puff',.46,1.25],['snow',.29,1,4,149],['sugar',.14,.94,18,142]],
 zw14:[['pat',.58,1.22],['biscuit',.31,.82],['sugar',.18,.83,26,164]],
 zw15:[['pat',.59,1.08],['snow',.31,1.03,3,160],['flake',.16,.94,4]],
 zw16:[['pat',.73,1.24],['pull',.29,.87,0,140],['mousse',.18,.9,6,146]],
 zw17:[['puff',.72,1.32],['bean',.26,.78,3],['snow',.22,.96,0,123]],
 zw18:[['pat',.62,1.05],['sugar',.31,.91,3,221],['flake',.14,.83,6]],
 zw19:[['board',.55,1.14],['biscuit',.20,.74],['pull',.24,.75,28,187]],
 zw20:[['board',.64,1.03],['crumb',.35,.86,4,218],['biscuit',.14,.7,1]],
 zw21:[['puff',.59,1.04],['pull',.23,.92,0,157],['sugar',.23,.82,4,194]],
 zw22:[['pat',.64,1.14],['flake',.18,.86],['crumb',.28,.97,8,182]],
 zw23:[['puff',.78,.93],['pull',.29,.88,7,179],['mousse',.35,.78,0,175]],
 zw24:[['pat',.81,.87],['snap',.21,.72],['crumb',.19,.74,12,175]],
 sprinkles:[['sugar',.61,.87,0,261],['rain',.61,.87,39,240]],
 cream:[['cream',.49,.8,0,245],['foam',.55,.86,0,290]],
 wood:[['board',.78,.82],['crumb',.28,.65,7,210],['snow',.26,.85,0,214]],
 snap:[['pat',.56,1.04],['flake',.11,.77,0,85]],
 cut:[['biscuit',.19,.62],['crumb',.32,.70,35,328],['brush',.21,.77,0,318]]
};

export const takes=4;
const rate=24000;
export function readContacts(wav){
 // Our packed stereo PCM16 WAV uses a canonical 44-byte header.
 const bytes=new DataView(wav.buffer,wav.byteOffset,wav.byteLength);
 const bank={};
 for(const [name,marks] of Object.entries(offsets)){
  bank[name]=marks.slice(1).map((end,i)=>{
   const start=marks[i];
   const pair=[new Float32Array(end-start),new Float32Array(end-start)];
   let energy=0;
   for(let j=start;j<end;j++){
    for(let c=0;c<2;c++){
     const x=bytes.getInt16(44+4*j+2*c,true)/32768;
     pair[c][j-start]=x;
     energy+=x*x;
    }
   }
   const scale=Math.sqrt(rate*.4/energy);
   for(const channel of pair)for(let j=0;j<channel.length;j++)channel[j]*=scale;
   return pair;
  });
 }
 return bank;
}

export function impact(type,sampleRate,bank,take=0){
 const layers=profiles[type].map(([key,gain,speed,ms=0,decay=0],index)=>{
  const family=bank[key];
  const channels=family[(take+index)%family.length];
  const step=rate*speed*[1,.96,1.035,.989][(take+index)%takes]/sampleRate;
  const start=Math.round(ms*sampleRate/1000);
  const count=Math.floor((channels[0].length-1)/step);
  return {channels,start,count,step,gain,decay};
 });
 const length=Math.max(...layers.map(l=>l.start+l.count));
 const out=[new Float32Array(length),new Float32Array(length)];
 for(const {channels,start,count,step,gain,decay} of layers){
  const fall=decay?Math.exp(-1000/(decay*sampleRate)):1;
  let level=gain;
  for(let i=0;i<count;i++){
   const pos=i*step,j=Math.floor(pos),fraction=pos-j;
   for(let c=0;c<2;c++){
    const a=channels[c];
    out[c][start+i]+=level*(a[j]+(a[j+1]-a[j])*fraction);
   }
   level*=fall;
  }
 }
 // Round the very loudest peaks without magnifying the tail or background noise.
 const strength=Math.sqrt(layers.reduce((sum,l)=>sum+l.gain*l.gain,0));
 const scale=.023*Math.min(1,1/strength);
 let energy=0;
 for(const channel of out)for(let i=0;i<length;i++){
  const x=channel[i]*scale;
  const value=x/Math.sqrt(1+(x/.17)**2);
  channel[i]=value;
  energy+=value*value;
 }
 // Equalise short contacts by energy across both channels. Never boost quiet tails.
 const limit=.0116*Math.sqrt(.4*sampleRate/energy);
 if(limit<1)for(const channel of out)for(let i=0;i<length;i++)channel[i]*=limit;
 return out;
}

export function makeGesture(ctx,type,bank,take){
 const channels=impact(type,32000,bank,take);
 const clip=ctx.createBuffer(2,channels[0].length,32000);
 channels.forEach((samples,i)=>clip.copyToChannel(samples,i));
 return clip;
}
