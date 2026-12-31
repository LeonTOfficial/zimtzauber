import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createBlock,segment,frame,validateBlocks,seamsFor,top} from './freestyle.js';
import {footprints,designRoof,roofDefaults,roofRange} from './roofs.js';

function loop(coords,start=1){
 const points=coords.map(([x,z])=>new Vector3(x,0,z));
 return points.map((p,i)=>segment(createBlock('wall',start+i),p,points[(i+1)%points.length],false));
}
const rectangle=()=>loop([[-1.6,-1.2],[1.6,-1.2],[1.6,1.2],[-1.6,1.2]]);

test('A level rectangle supports either ridge direction, and one roof per room',()=>{
 const bs=rectangle(),[plan]=footprints(bs);
 assert.ok(plan.rectangle);
 const settings=roofDefaults(plan);
 const a=designRoof(plan,settings,bs),b=designRoof(plan,{...settings,rotate:!settings.rotate},bs);
 for(const roof of [a,b]){
  assert.deepEqual(roof.map(o=>o.t),['triangle','triangle','roof','roof']);
  assert.ok(validateBlocks([...bs,...roof]));
  assert.equal(footprints([...bs,...roof]).length,0);
  assert.ok(Math.abs(top(roof[2])-plan.level-settings.rise)<.002);
 }
 assert.equal(Math.abs(a[2].a-b[2].a)%180,90);
});
test('Tent faces meet at the same peak on rotated and irregular plans',()=>{
 for(const n of [3,4,5,6,7,8]){
  const bs=loop(Array.from({length:n},(_,i)=>{
   const a=2*Math.PI*i/n+.16;
   return [1.73*Math.cos(a)+.21,1.24*Math.sin(a)-.31];
  }));
  const [plan]=footprints(bs.reverse());
  const roof=designRoof(plan,{kind:'tent',rise:1.55},bs,true);
  assert.equal(roof.length,n);assert.ok(validateBlocks([...bs,...roof]));
  for(const face of roof){
   const f=frame(face),peak=f.origin.clone().addScaledVector(f.x,face.tip*face.w).addScaledVector(f.y,face.h);
   assert.ok(peak.distanceTo(new Vector3(plan.center.x,plan.level+1.55,plan.center.y))<.004);
   assert.equal(seamsFor(face).length,3);assert.ok(face.glued);
  }
 }
});
test('No roofs over gaps, unequal heights, crossings or a deep U',()=>{
 const gap=rectangle();gap[0].w-=.6;
 const low=rectangle();low[0].h-=.25;
 const bow=loop([[-1,-1],[1,1],[-1,1],[1,-1]]);
 const u=loop([[-2,-2],[2,-2],[2,2],[1,2],[1,-1],[-1,-1],[-1,2],[-2,2]]);
 for(const bs of [gap,low,bow,u,rectangle().slice(1)])assert.equal(footprints(bs).length,0);
});
test('Split sides, small imprecisions, branches and a second building',()=>{
 const bs=loop([[-2,-1],[-1,-1],[0,-1],[0,1],[-2,1]]);
 bs[0].x+=.04;bs[3].a=0;
 bs.push({...createBlock('wall',6),w:.6,x:-.3,z:1,a:0});
 bs.push(...loop([[.5,-1],[2,0],[.5,1]],7));
 const plans=footprints(bs);
 assert.equal(plans.length,2);
 assert.ok(plans[0].rectangle);
 assert.equal(plans[0].ids.length,5);
 assert.equal(plans[1].sides.length,3);
});
test('Available heights fit both little and large houses',()=>{
 for(const width of [.45,.65,1,1.2,1.5,2.4,4,5.2,5.55]){
  const z=width/2,bs=loop([[-z,-z],[z,-z],[z,z],[-z,z]]);
  const [plan]=footprints(bs);
  for(const kind of ['tent','gable']){
   const cfg={kind,rotate:false},range=roofRange(plan,cfg,bs);
   if(kind==='tent')assert.ok(range);
   if(!range)continue;
   for(let h=range.min;h<=range.max;h+=3){
    const panels=designRoof(plan,{...cfg,rise:h/100},bs);
    assert.equal(panels.length,4);
    assert.ok(validateBlocks([...bs,...panels]));
   }
  }
 }
});
