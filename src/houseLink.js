// The fragment carries a read-only snapshot. No upload, saved project name,
// sound settings or browser identifiers are part of it.
const site='https://leontofficial.github.io/zimtzauber/';
const prefix='#haus=1.',limit=8000,rawLimit=360000;
const bad=()=>{throw Error('Hauslink unvollständig')};
const codec=async(input,stream,max)=>{
 const reader=new Blob([input]).stream().pipeThrough(stream).getReader();
 const chunks=[];let total=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  total+=value.length;
  if(total>max){await reader.cancel();bad()}
  chunks.push(value);
 }
 return new Uint8Array(await new Blob(chunks).arrayBuffer());
};

// Reuse identical decorations from the frozen recipe in this link version.
// Individually placed sweets and icing are always stored with their positions.
export async function makeLink(state,pose,model){
 const c=state.cfg;
 if(c.step>=0)throw Error('Bausatz');
 const id=c.blocks?4:c.aframe?3:c.theme;
 const base=model(id),lookup=new Map(base.parts.map((p,i)=>[JSON.stringify(p),i]));
 const parts=state.parts.map(p=>{
  const key=JSON.stringify(p),index=lookup.get(key);
  lookup.delete(key);
  return index??p;
 });
 const cfg={};
 for(const [key,value] of Object.entries(c)){
  if(JSON.stringify(value)!==JSON.stringify(base.cfg[key]))cfg[key]=value;
 }
 const view=[pose.yaw%(2*Math.PI),pose.elev].map(n=>Number(n.toFixed(4)));
 const raw=JSON.stringify([id,cfg,parts,view]);
 if(raw.length>rawLimit)bad();
 const compressed=await codec(raw,new CompressionStream('gzip'),limit);
 const url=site+prefix+btoa(String.fromCharCode(...compressed)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 if(url.length>limit)bad();
 return url;
}
export async function readLink(hash,model,validate){
 if(!hash.startsWith(prefix)||hash.length>limit)bad();
 const data=hash.slice(prefix.length);
 if(!/^[A-Za-z0-9_-]+$/.test(data))bad();
 const bytes=Uint8Array.from(atob(data.replaceAll('-','+').replaceAll('_','/')),a=>a.charCodeAt(0));
 const out=await codec(bytes,new DecompressionStream('gzip'),rawLimit);
 const [id,delta,refs,view]=JSON.parse(new TextDecoder().decode(out));
 if(!Number.isInteger(id)||id<0||id>4||!delta||typeof delta!=='object'||Array.isArray(delta)||
    !Array.isArray(refs)||refs.length>360||!Array.isArray(view)||view.length!==2||
    !view.every(Number.isFinite)||Math.abs(view[0])>6.284||view[1]<.05||view[1]>1.5)bad();
 const base=model(id),cfg={...base.cfg,...delta};
 if(cfg.step!==-1)bad();
 const seen=new Set();
 const parts=refs.map(v=>{
  if(!Number.isInteger(v))return v;
  if(!base.parts[v]||seen.has(v))bad();
  seen.add(v);return base.parts[v];
 });
 const state=validate(JSON.stringify({name:'Lebkuchenhaus',cfg,parts}));
 return {state,view};
}
