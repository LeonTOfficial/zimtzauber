import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {impact,profiles,readContacts,takes} from './treats.js';
import offsets from './contactOffsets.json' with {type:'json'};

const wav=readFileSync(new URL('./media/audio/deko.wav',import.meta.url));
test('All stereo slices address the PCM data exactly once',()=>{
 assert.equal(wav.toString('ascii',36,40),'data');
 assert.equal(wav.readUInt16LE(20),1);
 assert.equal(wav.readUInt16LE(22),2);
 assert.equal(wav.readUInt32LE(24),24000);
 assert.equal(wav.readUInt16LE(34),16);
 let frame=0;
 for(const marks of Object.values(offsets)){
  assert.equal(marks[0],frame);
  for(const end of marks.slice(1)){
   assert(end>frame);
   frame=end;
  }
 }
 assert.equal(44+frame*4,wav.length);
});

test('All decorations, sprinkles and tools have four different, bounded stereo gestures',()=>{
 const bank=readContacts(wav);
 const names='peppermint cane heart drop lentil star man flake pine pretzel choco mallow bow snow pearl window door wreath nonpareil berry domino ivory cat bear chimney sprinkles cream cut wood snap'.split(' ');
 for(let i=1;i<=24;i++)names.push('zw'+String(i).padStart(2,'0'));
 assert.equal(takes,4);
 for(const name of names){
  assert(Object.hasOwn(profiles,name),name);
  const variants=new Set();
  for(let take=0;take<takes;take++){
   const [l,r]=impact(name,32000,bank,take);
   assert.equal(l.length,r.length);
   assert(l.length>2400&&l.length<=32000,name);
   let energy=0,peak=0,stereo=0;
   for(let i=0;i<l.length;i++){
    energy+=l[i]**2+r[i]**2;
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
    stereo+=(l[i]-r[i])**2;
   }
   assert(stereo>0&&energy>.02&&peak<.18,name);
   assert(Math.max(Math.abs(l[0]),Math.abs(r[0]),Math.abs(l.at(-1)),Math.abs(r.at(-1)))<.0001,name);
   variants.add(energy);
  }
  assert.equal(variants.size,takes,name);
 }
});
