import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBlock,validateBlocks} from './freestyle.js';
import {connections,available,locked,release,bond,glueNew} from './contacts.js';
import {cutPlan} from './cuts.js';
import {footprints,designRoof,roofDefaults} from './roofs.js';
const part=(t,id,options={})=>({...createBlock(t,id),glued:false,...options});

test('A wall bonds to a floor and its neighbour. Releasing it clears both references.',()=>{
 const floor=part('floor',1),wall=part('wall',2,{y:.163}),other=part('wall',3,{a:-90,w:1.2,x:1.3,z:.6,y:.163});
 const bs=[floor,wall,other];
 const joins=available(wall,bs);
 assert.deepEqual(joins.map(j=>j.id),[1,3]);
 assert.ok(joins[1].line[1][1]===wall.h);
 bond(wall,joins);assert.deepEqual(available(other,bs).map(j=>j.id),[1]);
 assert.ok(bs.every(b=>locked(b,bs)));
 assert.ok(validateBlocks(JSON.parse(JSON.stringify(bs))));
 release(floor,bs);
 assert.equal(locked(floor,bs),false);assert.equal(locked(wall,bs),true);
 release(other,bs);assert.ok(bs.every(b=>!locked(b,bs)));
});
test('Floating pieces and projections past the floor edge get no glue',()=>{
 const floor=part('floor',1,{w:1.2}),b=part('wall',2,{y:.163});
 const [j]=connections(b,[floor,b]);
 assert.ok(Math.abs(j.line[1][0]-j.line[0][0])<1.25);
 b.y=.42;assert.deepEqual(connections(b,[floor,b]),[]);
 b.y=.163;b.z=1.8;glueNew([b],[floor,b],true);assert.ok(!locked(b,[floor,b]));
});
test('Open doors leave a gap between the two runs of icing',()=>{
 const door=part('port',1);
 const [a,b]=connections(door,[door]);
 assert.ok(a.line[1][0]<-.35&&b.line[0][0]>.35);
});
test('Saddle and tent roofs attach to the walls and adjacent roof panels',()=>{
 const walls=[part('wall',1,{w:3,z:-1}),part('wall',2,{x:1.5,a:90,w:2}),part('wall',3,{z:1,w:3}),part('wall',4,{x:-1.5,a:90,w:2})];
 const [plan]=footprints(walls);
 for(const kind of ['gable','tent']){
  const pieces=designRoof(plan,{...roofDefaults(plan),kind},walls);
  const blocks=[...walls,...pieces];glueNew(pieces,blocks,true);
  assert.ok(validateBlocks(blocks));assert.ok(pieces.every(b=>locked(b,blocks)));
  assert.ok(pieces.some(b=>b.joints.some(j=>j.id<=4)));
  assert.ok(pieces.some(b=>b.joints.some(j=>j.id>4)));
 }
});
test('Offcuts have the requested dimensions, including when both axes change',()=>{
 const floor=part('floor',1,{w:4.2,h:3.4});
 for(const w of [.75,1,2.4,3.8,4.19]){
  const result=cutPlan(floor,{...floor,w,h:2.6});
  assert.equal(result.paths.length,2);
  const area=result.paths.reduce((n,{polygon:p})=>n+Math.abs(p.reduce((a,[x,y],i)=>{
   const [u,v]=p[(i+1)%p.length];return a+x*v-y*u;
  },0)/2),0);
  assert.ok(Math.abs(area+w*2.6-floor.w*floor.h)<1e-6);
 }
 assert.equal(cutPlan(floor,floor).paths.length,0);
 assert.ok(cutPlan(floor,{...floor,w:5}).newBlank);
});
test('Imported attachments cannot refer to a missing part or invalid seam',()=>{
 const b=part('wall',1);bond(b,connections(b,[b]));
 assert.ok(validateBlocks([b]));b.joints[0].id=25;assert.ok(!validateBlocks([b]));
 b.joints[0].id=0;b.joints[0].line[0][0]=Infinity;assert.ok(!validateBlocks([b]));
});

import {jambHit,jambPose,registerBlock} from './freestyle.js';
import {refine,perimeter,nearestBorder} from './piping.js';

test('Holding a stroke preserves the endpoints and distinguishes arcs, lines and loops',()=>{
 const f={width:1,height:1};
 assert.deepEqual(refine([[0,0],[.5,.04],[1,0]],f)[20],[.5,0]);
 assert.deepEqual(refine([[0,0],[.5,.29],[1,0]],f)[20],[.5,.29]);
 assert.equal(refine([[0,0],[.5,.1],[0,0]],f),undefined);
});
test('Door decorations follow both jambs and the arch after rotation',()=>{
 const b=part('port',1,{a:90}),ds={c:{blocks:[b]},faces:{}};
 registerBlock(ds,b);
 for(const y of [.12,.4,.5,.75,.9]){
  const pose=jambPose(ds.faces.i1,.25,y);
  assert.deepEqual(jambHit(ds,1,pose.pos),{s:'i1',x:.25,y});
 }
 const path=perimeter(ds,'f1');
 assert.deepEqual(path[0],path.at(-1));
 assert.ok(path.every(([x,y])=>Math.abs(x)>.2||y>.35));
 assert.deepEqual(nearestBorder(ds,{s:'i1',x:.65,y:.4}),[0,.4]);
});
test('Automatic icing uses the chosen diameter and validates saved values',()=>{
 const wall=part('wall',1);
 glueNew([wall],[wall],true,29);
 assert.equal(wall.glueWidth,29);
 assert.ok(validateBlocks([wall]));
 assert.ok(!validateBlocks([{...wall,glueWidth:50}]));
});

test('Either foot of a doorway can be glued first and the other survives reload',()=>{
 for(const y of [0,.163])for(const first of [0,1]){
  const floor=part('floor',1),door=part('port',2,{a:27,y});
  const bs=y?[floor,door]:[door];
  const joins=available(door,bs);
  assert.equal(joins.length,2);
  bond(door,[joins[first]]);
  const restored=JSON.parse(JSON.stringify(bs));
  const port=restored.at(-1),remaining=available(port,restored);
  assert.deepEqual(remaining,[joins[1-first]]);
  if(y)assert.equal(available(restored[0],restored).length,1);
  bond(port,remaining);
  assert.deepEqual(available(port,restored),[]);
  if(y)assert.deepEqual(available(restored[0],restored),[]);
  assert.ok(validateBlocks(restored));
 }
});
test('A hand-drawn circle or semicircle snaps in either direction on rectangular panels',()=>{
 const f={width:2,height:1};
 for(const full of [true,false])for(const sign of [-1,1]){
  const pts=Array.from({length:31},(_,i)=>{
   const a=.43+sign*i*(Math.PI*(full?2:1)-.13)/30,r=.31+.025*Math.sin(i*3);
   return [r*Math.cos(a)/2,.5+r*Math.sin(a)];
  });
  const clean=refine(pts,f);
  assert.equal(clean.length,full?81:41);
  const mid=40;
  const [a,b]=clean[0],[c,d]=clean[mid];
  for(const [x,y] of clean)assert.ok(Math.abs(Math.hypot(2*x-a-c,y-(b+d)/2)-.31)<.012);
  if(full)assert.deepEqual(clean[0],clean.at(-1));
 }
});

import {ridges,icingHeight} from './ridge.js';
import {completeGable} from './freestyle.js';
test('The ridge is level and centered for rotated gables and ignores lone slopes',()=>{
 for(const a of [0,37,90,-120]){
  const front=part('gable',1,{a});
  const blocks=completeGable(front,[front],false,2.4);
  const ds={free:true,c:{blocks},faces:{}};
  blocks.forEach(b=>registerBlock(ds,b));
  ridges(ds);
  const strips=Object.values(ds.faces).filter(f=>f.ridge&&f.active);
  assert.equal(strips.length,1);
  const f=strips[0];
  assert.equal(f.z.y,1);
  assert.ok(Math.abs(f.height-blocks[0].w)<.01);
  const middle=f.origin.clone().addScaledVector(f.y,f.height/2);
  assert.ok(Math.abs(middle.x-(blocks[0].x+blocks[1].x)/2)<.01);
  assert.ok(Math.abs(middle.z-(blocks[0].z+blocks[1].z)/2)<.01);
  blocks.pop();ridges(ds);
  assert.ok(!ds.faces['r'+blocks[0].id].active);
 }
});
test('A biscuit is raised only where there is icing under it',()=>{
 const parts=[{type:'pipe',s:'r3',size:.1,pts:[[0,.8],[0,.25]]}];
 assert.ok(icingHeight(parts,{s:'r3',y:.37})>.05);
 assert.equal(icingHeight(parts,{s:'r3',y:.9}),0);
 assert.equal(icingHeight(parts,{s:'r4',y:.37}),0);
});

import {crossing} from './edges.js';
test('The narrow edges cover real plate thickness and meet at the corners',()=>{
 const ds={faces:{}},wall=part('wall',1,{a:63});
 registerBlock(ds,wall);
 const a=ds.faces['edge:f1:0'],b=ds.faces['edge:f1:1'];
 assert.deepEqual(crossing(a,b),[1,0]);
 assert.deepEqual(crossing(b,a),[0,1]);
 assert.ok(a.origin.clone().addScaledVector(a.y,a.height).distanceTo(b.origin)<1e-6);
 assert.ok(Math.abs(a.width*2-.163)<1e-6);
 assert.ok(Math.abs(a.z.y+1)<.001);
 const port=part('port',2);
 registerBlock(ds,port);
 assert.ok(!ds.faces['edge:f2:1']);
 assert.equal(crossing(ds.faces['edge:f2:0'],ds.faces['edge:f2:2']),undefined);
});

import {nearestIcing} from './ridge.js';
import {readFileSync} from 'node:fs';
import {profiles,impact,readContacts,takes} from './treats.js';

test('Crooked rotated rectangle closes with four perpendicular corners',()=>{
 const pts=[];
 for(const [x,y,dx,dy] of [[-.5,.2,1,0],[.5,.2,0,.55],[.5,.75,-1,0],[-.5,.75,0,-.55]]){
  for(let i=0;i<17;i++){
   const a=x+i*dx/17+.009*Math.sin(i),b=y+i*dy/17+.006*Math.cos(i);
   pts.push([(.8*a-.6*b)/2,.6*a+.8*b]);
  }
 }
 const clean=refine(pts,{width:2,height:1});
 assert.equal(clean.length,65);
 assert.deepEqual(clean.at(-1),clean[0]);
 const [a,b,c]=[clean[0],clean[16],clean[32]];
 assert.ok(Math.abs((b[0]-a[0])*(c[0]-b[0])*4+(b[1]-a[1])*(c[1]-b[1]))<.002);
});
test('Candy sits on a diagonal icing stroke only where there is contact',()=>{
 const line={s:'front',pts:[[-.5,.1],[.5,.9]],type:'pipe',size:.12};
 const f={width:2,height:1};
 const point={s:'front',x:.25,y:.7};
 assert.ok(nearestIcing(line,point,f).distance<.0001);
 assert.ok(icingHeight([line],point,f)>.07);
 assert.equal(icingHeight([line],{...point,x:-.25},f),0);
 assert.equal(icingHeight([line],{...point,s:'back'},f),0);
});
test('All decorations have distinct, quiet, click-free takes on phone and desktop sample rates',()=>{
 const wav=readFileSync(new URL('./media/audio/deko.wav',import.meta.url));
 assert.equal(wav.readUInt32LE(40),wav.length-44);
 const bank=readContacts(wav);
 assert.equal(Object.values(bank).flat().reduce((n,pair)=>n+pair[0].length,0),(wav.length-44)/4);
 assert.equal(Object.keys(profiles).length,54);
 for(const rate of [32000,44100,48000]){
  const distinct=new Set();
  for(const name of Object.keys(profiles))for(let i=0;i<takes;i++){
   const channels=impact(name,rate,bank,i);
   assert.equal(channels.length,2);
   let power=0,peak=0;
   for(const a of channels){
    assert.ok(a[0]===0&&a.at(-1)===0);
    for(const x of a){
     peak=Math.max(peak,Math.abs(x));
     power+=x*x;
    }
   }
   assert.ok(peak>.04&&peak<.16,name+' '+peak);
   const energy=Math.sqrt(power/(channels.length*.2*rate));
   assert.ok(energy>.004&&energy<.012,name+' '+energy);
   distinct.add(channels[0].slice(0,120).join(','));
  }
  assert.equal(distinct.size,54*takes);
 }
});

import {Ray} from 'three';
import {fitGableRoof,frame,doorTarget} from './freestyle.js';
test('Refitting a loose roof on tall or wide gables meets the ridge and both glue lines',()=>{
 for(const [w,r,a] of [[3.26,2.1,0],[1.45,3.2,90],[4.5,1.1,32],[5,3.7,-90]]){
  const g=part('port',1,{w,r,a,h:2.4});
  const bs=[g,...completeGable(g,[g],true,2.4)];
  bs.forEach(b=>b.glued=false);
  const roof=bs.at(-1),other=bs.at(-2);
  Object.assign(roof,{h:1.75,pitch:32});
  const seat=fitGableRoof(roof,bs);
  assert.ok(seat);Object.assign(roof,seat);
  const upper=b=>{const f=frame(b);return f.origin.addScaledVector(f.y,f.height)};
  assert.ok(upper(roof).distanceTo(upper(other))<.004);
  assert.ok(Math.abs(roof.pitch-Math.atan2(r,w/2)*180/Math.PI)<.001);
  assert.ok([1,2].every(id=>available(roof,bs).some(j=>j.id===id)));
  assert.equal(fitGableRoof({...roof,id:8},bs,true),undefined);
  assert.ok(validateBlocks(bs));
 }
});
test('Doors snap to the front and back of rotated arches, never through an intervening panel',()=>{
 for(const a of [-90,0,42])for(const side of ['f','b']){
  const b=part('port',1,{a,w:1.6,x:.64,z:-1.25,y:.163});
  const ds={faces:{},c:{blocks:[b]}};
  registerBlock(ds,b);
  const f=ds.faces[side+1],{d,v}=ds.faces.i1.door;
  const ray=new Ray(f.origin.clone().addScaledVector(f.z,4).addScaledVector(f.x,d*.8).addScaledVector(f.y,.4),f.z.clone().negate());
  const {hit}=doorTarget(ds,ray,Infinity);
  assert.equal(hit.s,side+1);assert.equal(hit.x,0);assert.ok(hit.doorFit);
  assert.ok(Math.abs(hit.y*f.height-(d+v)/2)<1e-6);
  assert.equal(doorTarget(ds,ray,3),undefined);
  ray.origin.addScaledVector(f.x,.42);
  assert.equal(doorTarget(ds,ray,Infinity),undefined);
 }
});

import {makeLink,readLink} from './houseLink.js';
test('Shared houses preserve custom pieces, a repeated reference and camera angle but no personal settings',async()=>{
 const model=()=>({cfg:{step:-1,theme:0},parts:[{type:'lentil',x:.3}]});
 const original=model();
 original.name='Privat';original.settings={effects:37};
 original.cfg.night=true;original.parts.push({...original.parts[0]},{type:'door',doorFit:true});
 const link=await makeLink(original,{yaw:.23,elev:.72},model);
 const hash=new URL(link).hash;
 const {state,view}=await readLink(hash,model,JSON.parse);
 assert.deepEqual(view,[.23,.72]);assert.deepEqual(state.parts,original.parts);
 assert.deepEqual(state.cfg,original.cfg);
 assert.notEqual(state.name,original.name);assert.equal(state.settings,undefined);
 await assert.rejects(readLink(hash.slice(0,-6),model,JSON.parse));
 await assert.rejects(readLink('#haus=1.'+'a'.repeat(8001),model,JSON.parse));
 await assert.rejects(makeLink({...original,cfg:{step:4}},{yaw:0,elev:.1},model));
});
